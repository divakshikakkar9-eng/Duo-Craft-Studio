import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/User.js";

const extractToken = (req) => req.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];

const hasValidTokenVersion = (payload, user) =>
    (payload.tv ?? 0) === (user.tokenVersion ?? 0);

export const requireAuth = async (req, res, next) => {
    const token = extractToken(req);

    if (!token) {
        return res.status(401).json({ success: false, message: "Please sign in to continue." });
    }

    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        if (mongoose.connection.readyState !== 1) {
            return res.status(503).json({
                success: false,
                status: "not-ready",
                message: "The database is unavailable."
            });
        }
        const user = await User.findById(payload.sub).select("_id name email phone company role isActive tokenVersion");

        if (!user || !user.isActive || !hasValidTokenVersion(payload, user)) {
            return res.status(401).json({ success: false, message: "Your session has expired. Please sign in again." });
        }

        req.user = user;
        return next();
    } catch (error) {
        if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
            return res.status(401).json({ success: false, message: "Your session has expired. Please sign in again." });
        }

        return next(error);
    }
};

export const optionalAuth = async (req, res, next) => {
    const token = extractToken(req);
    if (!token || mongoose.connection.readyState !== 1) return next();

    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(payload.sub).select("_id name email phone company role isActive tokenVersion");
        if (user && user.isActive && hasValidTokenVersion(payload, user)) req.user = user;
    } catch {
        // Ignore invalid optional tokens on public endpoints
    }

    return next();
};

export const requireRole = (...roles) => (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
        return res.status(403).json({ success: false, message: "You do not have permission to do that." });
    }

    return next();
};
