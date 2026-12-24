import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import createApp from "./app.js";
import connectDB from "./config/db.js";
import { defaultServices } from "./data/defaultServices.js";
import ContactMessage from "./models/ContactMessage.js";
import Invoice from "./models/Invoice.js";
import Notification from "./models/Notification.js";
import Project from "./models/Project.js";
import ProjectUpdate from "./models/ProjectUpdate.js";
import Review from "./models/Review.js";
import Service from "./models/Service.js";
import User from "./models/User.js";

const validatePort = () => {
    const port = Number(process.env.PORT || 5000);
    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error("PORT must be a whole number between 1 and 65535.");
    }

    return port;
};

const validateRuntimeConfig = () => {
    if (!process.env.JWT_SECRET || Buffer.byteLength(process.env.JWT_SECRET) < 32) {
        throw new Error("JWT_SECRET must be configured and contain at least 32 bytes.");
    }
};

const seedDefaultServicesIfEmpty = async () => {
    const existingCount = await Service.countDocuments();
    if (existingCount > 0) return;

    await Service.insertMany(defaultServices, { ordered: false });
    console.info(`Seeded ${defaultServices.length} default services.`);
};

const createInitialAdmin = async () => {
    if (await User.exists({ role: "admin" })) return;

    const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
    if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
        throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD before first startup.");
    }
    if (ADMIN_PASSWORD.length < 12 || ADMIN_PASSWORD.length > 128) {
        throw new Error("ADMIN_PASSWORD must contain between 12 and 128 characters.");
    }

    const email = ADMIN_EMAIL.trim().toLowerCase();
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        throw new Error("ADMIN_EMAIL must be a valid email address.");
    }
    if (await User.exists({ email })) {
        throw new Error("ADMIN_EMAIL is already assigned to another account.");
    }

    const name = (ADMIN_NAME?.trim() || "Duo Studio Admin").slice(0, 100);
    try {
        await User.create({
            name,
            email,
            passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12),
            role: "admin"
        });
    } catch (error) {
        if (error.code === 11000 && await User.exists({ role: "admin" })) return;
        throw error;
    }

    console.info("Initial admin account created.");
};

const initializeDatabase = async () => {
    await Promise.all([
        User.createIndexes(),
        ContactMessage.createIndexes(),
        Project.createIndexes(),
        ProjectUpdate.createIndexes(),
        Service.createIndexes(),
        Invoice.createIndexes(),
        Review.createIndexes(),
        Notification.createIndexes()
    ]);
    await ContactMessage.updateMany({ status: { $exists: false } }, { $set: { status: "new" } });
    await seedDefaultServicesIfEmpty();
    await createInitialAdmin();
};

const logStartupFailure = (logger, error) => {
    logger.error("Duo Studio API startup failed:", error.message);
    const cause = error.cause;
    if (cause?.code || cause?.syscall) {
        logger.error("Duo Studio API startup diagnostic:", {
            code: cause.code || null,
            syscall: cause.syscall || null
        });
    }
};

const closeServer = (server, logger) => new Promise((resolveClose) => {
    const forceClose = setTimeout(() => {
        logger.error("Forcing remaining HTTP connections closed during shutdown.");
        server.closeAllConnections();
    }, 10000);
    forceClose.unref();

    server.close(async (error) => {
        clearTimeout(forceClose);
        if (error) {
            logger.error("HTTP server shutdown failed:", error.name);
            process.exitCode = 1;
        }

        try {
            await mongoose.disconnect();
        } catch (disconnectError) {
            logger.error("MongoDB shutdown failed:", disconnectError.name);
            process.exitCode = 1;
        }

        resolveClose();
    });
});

export async function startServer({
    logger = console,
    connect = connectDB,
    initialize = initializeDatabase,
    retryDelayMs = 5000,
    port: portOverride
} = {}) {
    const port = portOverride !== undefined ? Number(portOverride) : validatePort();
    if (!Number.isInteger(port) || port < 0 || port > 65535) {
        throw new Error("PORT must be a whole number between 0 and 65535.");
    }
    let ready = false;
    const app = createApp({ logger, isReady: () => ready && mongoose.connection.readyState === 1 });
    const server = app.listen(port, "0.0.0.0");
    server.headersTimeout = 10000;
    server.requestTimeout = 30000;
    server.keepAliveTimeout = 5000;
    await once(server, "listening");
    logger.info(`Duo Studio API listening on port ${server.address().port}.`);

    let shuttingDown = false;
    let retryTimer;
    let resolveRetry;
    const onSigint = () => shutdown("SIGINT");
    const onSigterm = () => shutdown("SIGTERM");
    const shutdown = (signal) => {
        if (shuttingDown) return;
        shuttingDown = true;
        process.off("SIGINT", onSigint);
        process.off("SIGTERM", onSigterm);
        if (retryTimer) {
            clearTimeout(retryTimer);
            retryTimer = undefined;
        }
        if (resolveRetry) {
            resolveRetry();
            resolveRetry = undefined;
        }
        logger.info(`Received ${signal}; shutting down gracefully.`);
        void closeServer(server, logger);
    };

    process.once("SIGINT", onSigint);
    process.once("SIGTERM", onSigterm);

    const connectAndInitialize = async () => {
        try {
            validateRuntimeConfig();
        } catch (error) {
            process.exitCode = 1;
            logStartupFailure(logger, error);
            shutdown("startup failure");
            return;
        }

        while (!shuttingDown) {
            try {
                await connect();
                break;
            } catch (error) {
                logStartupFailure(logger, error);
                if (shuttingDown) return;
                logger.info(`Retrying MongoDB connection in ${retryDelayMs / 1000} seconds.`);
                await new Promise((resolve) => {
                    resolveRetry = resolve;
                    retryTimer = setTimeout(() => {
                        retryTimer = undefined;
                        resolveRetry = undefined;
                        resolve();
                    }, retryDelayMs);
                    retryTimer.unref();
                });
            }
        }
        if (shuttingDown) return;

        try {
            await initialize();
            if (shuttingDown) return;
            ready = true;
            logger.info("Duo Studio API is ready.");
        } catch (error) {
            process.exitCode = 1;
            logStartupFailure(logger, error);
            shutdown("startup failure");
        }
    };

    const startupPromise = connectAndInitialize();
    server.startupPromise = startupPromise;
    server.shutdown = shutdown;
    return server;
}

const isEntrypoint = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isEntrypoint) {
    startServer().catch(async (error) => {
        logStartupFailure(console, error);
        try {
            await mongoose.disconnect();
        } catch (disconnectError) {
            console.error("MongoDB cleanup after startup failure failed:", disconnectError.name);
        }
        process.exitCode = 1;
    });
}
