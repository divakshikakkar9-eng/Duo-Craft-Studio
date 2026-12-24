import jwt from "jsonwebtoken";
import User from "../models/User.js";

const extractToken = (req) => req.get("authorization")?.match(/^Bearer\s+(.+)$/i)?.[1];

export const requireAuth = async (req, res, next) => {
    const token = extractToken(req);

    if (!token) {
        return res.status(401).json({ success: false, message: "Please sign in to continue." });
    }

    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(payload.sub).select("_id name email phone company role isActive");

        if (!user || !user.isActive) {
            return res.status(401).json({ success: false, message: "This account is unavailable. Please sign in again." });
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
    if (!token) return next();

    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        const user = await User.findById(payload.sub).select("_id name email phone company role isActive");
        if (user && user.isActive) req.user = user;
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
