import { Router } from "express";
import mongoose from "mongoose";
import Notification from "../models/Notification.js";
import { requireAuth } from "../middleware/requireAuth.js";

const router = Router();
router.use(requireAuth);

router.get("/", async (req, res) => {
    const [notifications, unreadCount] = await Promise.all([
        Notification.find({ recipient: req.user._id }).sort({ createdAt: -1 }).limit(30).lean(),
        Notification.countDocuments({ recipient: req.user._id, isRead: false })
    ]);
    res.json({ success: true, notifications, unreadCount });
});

router.patch("/read-all", async (req, res) => {
    await Notification.updateMany({ recipient: req.user._id, isRead: false }, { $set: { isRead: true } });
    res.json({ success: true, unreadCount: 0 });
});

router.patch("/:notificationId/read", async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.notificationId)) {
        return res.status(400).json({ success: false, message: "Invalid notification ID." });
    }
    const notification = await Notification.findOneAndUpdate(
        { _id: req.params.notificationId, recipient: req.user._id },
        { $set: { isRead: true } },
        { new: true }
    );
    if (!notification) {
        return res.status(404).json({ success: false, message: "Notification not found." });
    }
    const unreadCount = await Notification.countDocuments({ recipient: req.user._id, isRead: false });
    res.json({ success: true, notification, unreadCount });
});

export default router;
