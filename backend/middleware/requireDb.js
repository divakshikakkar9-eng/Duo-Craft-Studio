import mongoose from "mongoose";

export const requireDb = (req, res, next) => {
    if (mongoose.connection.readyState !== 1) {
        return res.status(503).json({
            success: false,
            status: "not-ready",
            message: "The database is unavailable."
        });
    }
    return next();
};

export default requireDb;
