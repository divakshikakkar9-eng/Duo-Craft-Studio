import express from "express";
import { rateLimit } from "express-rate-limit";
import ContactMessage from "../models/ContactMessage.js";
import { optionalAuth } from "../middleware/requireAuth.js";
import { requireDb } from "../middleware/requireDb.js";
import { notifyTeam } from "../lib/notify.js";

const router = express.Router();
const contactLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many messages were submitted. Please wait a little before trying again."
    }
});

router.post("/contact", contactLimiter, requireDb, optionalAuth, async (req, res) => {
    const { name, email, phone = "", service = "", message } = req.body ?? {};

    if (
        typeof name !== "string" ||
        typeof email !== "string" ||
        typeof phone !== "string" ||
        typeof service !== "string" ||
        typeof message !== "string"
    ) {
        return res.status(400).json({ success: false, message: "Please complete the form with valid details." });
    }

    const values = {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        service: service.trim(),
        message: message.trim(),
        client: req.user?.role === "client" ? req.user._id : null
    };

    const emailIsValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email);
    const phoneIsValid = !values.phone || /^[+\d().\-\s]{5,30}$/.test(values.phone);

    if (
        values.name.length < 2 ||
        values.name.length > 100 ||
        !emailIsValid ||
        values.email.length > 254 ||
        !phoneIsValid ||
        values.service.length > 120 ||
        values.message.length < 10 ||
        values.message.length > 2000
    ) {
        return res.status(400).json({
            success: false,
            message: "Please check your details. Your name, a valid email, and a message of at least 10 characters are required."
        });
    }

    await ContactMessage.create(values);
    void notifyTeam({
        type: "request",
        title: "New enquiry received",
        message: `${values.name} inquired about ${values.service || "a general project"}.`,
        link: "/portal"
    });

    return res.status(201).json({
        success: true,
        message: "Your message has been received."
    });
});

export default router;
