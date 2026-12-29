import express from "express";
import cors from "cors";
import helmet from "helmet";
import mongoose from "mongoose";
import authRouter from "./routes/auth.js";
import assistantRouter from "./routes/assistant.js";
import contactRouter from "./routes/contact.js";
import invoicesRouter from "./routes/invoices.js";
import notificationsRouter from "./routes/notifications.js";
import projectsRouter from "./routes/projects.js";
import portalRouter from "./routes/portal.js";
import reviewsRouter from "./routes/reviews.js";
import servicesRouter from "./routes/services.js";

const resolveAllowedOrigins = () => {
    const configuredOrigins = (process.env.FRONTEND_URL || "http://localhost:5173")
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean);
    if (!configuredOrigins.includes("https://duo-craft-studio.vercel.app")) {
        configuredOrigins.push("https://duo-craft-studio.vercel.app");
    }

    return configuredOrigins.map((origin) => {
        let parsed;
        try {
            parsed = new URL(origin);
        } catch {
            throw new Error("FRONTEND_URL must contain comma-separated frontend origins.");
        }

        if (
            !["http:", "https:"].includes(parsed.protocol) ||
            parsed.pathname !== "/" ||
            parsed.search ||
            parsed.hash ||
            parsed.username ||
            parsed.password
        ) {
            throw new Error("FRONTEND_URL entries must be HTTP(S) origins without paths or credentials.");
        }

        return parsed.origin;
    });
};

const createErrorHandler = (logger) => (error, req, res, next) => {
    if (res.headersSent) return next(error);

    if (error.code === 11000) {
        if (error.keyPattern?.slug || error.keyValue?.slug) {
            return res.status(409).json({
                success: false,
                message: "A service with that slug already exists."
            });
        }
        if (error.keyPattern?.invoiceNumber || error.keyValue?.invoiceNumber) {
            return res.status(409).json({
                success: false,
                message: "Duplicate invoice number generated. Please retry."
            });
        }
        if (error.keyPattern?.email || error.keyValue?.email) {
            return res.status(409).json({
                success: false,
                message: "An account with that email already exists."
            });
        }
        return res.status(409).json({ success: false, message: "A record with that unique value already exists." });
    }

    if (error.type === "entity.too.large") {
        return res.status(413).json({ success: false, message: "The request is too large." });
    }

    if (error.type === "entity.parse.failed" || (error.name === "SyntaxError" && error.status === 400)) {
        return res.status(400).json({ success: false, message: "The request body must be valid JSON." });
    }

    if (error instanceof mongoose.Error.ValidationError || error instanceof mongoose.Error.CastError) {
        return res.status(400).json({ success: false, message: "Please check the request details and try again." });
    }

    logger.error("API request failed", {
        method: req.method,
        path: req.path,
        error: error.name || "Error"
    });
    return res.status(500).json({
        success: false,
        message: "We could not process your request right now. Please try again later."
    });
};

export function createApp({ logger = console, isReady = () => mongoose.connection.readyState === 1 } = {}) {
    const app = express();
    const allowedOrigins = resolveAllowedOrigins();

    app.set("trust proxy", 1);
    app.disable("x-powered-by");
    app.use(helmet());
    app.use(cors({
        origin(origin, callback) {
            callback(null, !origin || allowedOrigins.includes(origin));
        },
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization"],
        maxAge: 600
    }));
    app.use(express.json({ limit: "32kb", strict: true }));

    app.get("/api/health/live", (req, res) => {
        res.json({ success: true, status: "live" });
    });

    const readiness = (req, res) => {
        if (!isReady()) {
            return res.status(503).json({ success: false, status: "not-ready", message: "The API is not ready." });
        }
        return res.json({ success: true, status: "ready", message: "Duo Studio API is ready." });
    };

    app.get("/api/health", readiness);
    app.get("/api/health/ready", readiness);
    app.get("/", (req, res) => {
        res.json({ success: true, message: "Welcome to Duo Studio API", version: "2.0.0" });
    });

    app.use("/api", authRouter);
    app.use("/api", assistantRouter);
    app.use("/api", contactRouter);
    app.use("/api", servicesRouter);
    app.use("/api", reviewsRouter);
    app.use("/api/portal/projects", projectsRouter);
    app.use("/api/portal/invoices", invoicesRouter);
    app.use("/api/portal/notifications", notificationsRouter);
    app.use("/api/portal", portalRouter);

    app.use((req, res) => {
        res.status(404).json({ success: false, message: "The requested API route was not found." });
    });
    app.use(createErrorHandler(logger));

    return app;
}

export default createApp;
