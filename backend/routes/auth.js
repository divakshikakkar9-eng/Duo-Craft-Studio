import { Router } from "express";
import bcrypt from "bcryptjs";
import { rateLimit } from "express-rate-limit";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { requireDb } from "../middleware/requireDb.js";

const router = Router();
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { success: false, message: "Too many sign-in attempts. Please wait and try again." }
});

const publicUser = (user) => ({
    id: user._id,
    _id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone || "",
    company: user.company || "",
    role: user.role
});

const issueSession = (user, res, statusCode = 200, message) => {
    const token = jwt.sign(
        { sub: user._id.toString(), tv: user.tokenVersion ?? 0 },
        process.env.JWT_SECRET,
        { expiresIn: "12h" }
    );
    const payload = { success: true, token, user: publicUser(user) };
    if (message) payload.message = message;
    return res.status(statusCode).json(payload);
};

router.post("/auth/register", authLimiter, requireDb, async (req, res) => {
    const { name, email, password, phone = "", company = "" } = req.body ?? {};

    if (
        typeof name !== "string" ||
        typeof email !== "string" ||
        typeof password !== "string" ||
        typeof phone !== "string" ||
        typeof company !== "string" ||
        name.trim().length < 2 ||
        name.trim().length > 100 ||
        email.trim().length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
        password.length < 8 ||
        password.length > 128 ||
        phone.trim().length > 30 ||
        company.trim().length > 120
    ) {
        return res.status(400).json({
            success: false,
            message: "Enter a valid name and email address, and choose a password with at least 8 characters."
        });
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (await User.exists({ email: normalizedEmail })) {
        return res.status(409).json({ success: false, message: "An account with that email already exists." });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
        name: name.trim(),
        email: normalizedEmail,
        phone: phone.trim(),
        company: company.trim(),
        passwordHash,
        role: "client"
    });
    return issueSession(user, res, 201);
});

router.post("/auth/login", authLimiter, requireDb, async (req, res) => {
    const { email, password } = req.body ?? {};

    if (typeof email !== "string" || typeof password !== "string" || email.length > 254 || password.length > 128) {
        return res.status(400).json({ success: false, message: "Enter your email and password." });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+passwordHash");
    if (!user || !user.isActive || !(await bcrypt.compare(password, user.passwordHash))) {
        return res.status(401).json({ success: false, message: "Email or password is incorrect." });
    }

    return issueSession(user, res);
});

router.get("/auth/me", requireAuth, (req, res) => {
    res.json({ success: true, user: publicUser(req.user) });
});

router.patch("/auth/profile", requireAuth, async (req, res) => {
    const { name, phone = "", company = "" } = req.body ?? {};
    if (
        typeof name !== "string" ||
        typeof phone !== "string" ||
        typeof company !== "string" ||
        name.trim().length < 2 ||
        name.trim().length > 100 ||
        phone.trim().length > 30 ||
        (phone.trim() && !/^[+\d().\-\s]{5,30}$/.test(phone.trim())) ||
        company.trim().length > 120
    ) {
        return res.status(400).json({
            success: false,
            message: "Enter a valid name (2–100 chars), optional phone number, and company name."
        });
    }

    const updated = await User.findByIdAndUpdate(
        req.user._id,
        {
            name: name.trim(),
            phone: phone.trim(),
            company: company.trim()
        },
        { new: true, runValidators: true }
    ).select("_id name email phone company role isActive");

    return res.json({ success: true, user: publicUser(updated), message: "Profile updated." });
});

router.patch("/auth/password", requireAuth, authLimiter, async (req, res) => {
    const { currentPassword, newPassword } = req.body ?? {};
    const minLength = req.user.role === "client" ? 8 : 12;

    if (
        typeof currentPassword !== "string" ||
        typeof newPassword !== "string" ||
        currentPassword.length === 0 ||
        newPassword.length < minLength ||
        newPassword.length > 128
    ) {
        return res.status(400).json({
            success: false,
            message: `Enter your current password and a new password with at least ${minLength} characters.`
        });
    }

    const user = await User.findById(req.user._id).select("+passwordHash");
    if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
        return res.status(401).json({ success: false, message: "Your current password is incorrect." });
    }

    user.passwordHash = await bcrypt.hash(newPassword, 12);
    user.tokenVersion = (user.tokenVersion ?? 0) + 1;
    await user.save();
    return issueSession(user, res, 200, "Password changed successfully.");
});

export default router;
