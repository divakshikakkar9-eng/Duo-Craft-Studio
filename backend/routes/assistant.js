import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import mongoose from "mongoose";
import Service from "../models/Service.js";
import { defaultServices } from "../data/defaultServices.js";

const router = Router();
const assistantLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 12,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { success: false, message: "The AI guide is getting a lot of requests. Please try again shortly." }
});

const getServiceNames = async () => {
    if (mongoose.connection.readyState === 1) {
        try {
            const dbServices = await Service.find({ isActive: true }).select("title").sort({ order: 1, title: 1 }).lean();
            if (dbServices.length > 0) return dbServices.map((s) => s.title);
        } catch {
            // Fall back to default list below
        }
    }
    return defaultServices.map((s) => s.title);
};

router.post("/assistant", assistantLimiter, async (req, res) => {
    if (!process.env.OPENAI_API_KEY) {
        return res.status(503).json({
            success: false,
            message: "The AI guide is not configured yet. Please contact our team for help."
        });
    }

    const { messages } = req.body ?? {};
    const validMessages = Array.isArray(messages) &&
        messages.length > 0 &&
        messages.length <= 8 &&
        messages.every((item) =>
            item &&
            ["user", "assistant"].includes(item.role) &&
            typeof item.content === "string" &&
            item.content.trim().length > 0 &&
            item.content.length <= 1000
        ) &&
        messages[messages.length - 1].role === "user";

    if (!validMessages) {
        return res.status(400).json({
            success: false,
            message: "Send a message of up to 1,000 characters to start a conversation."
        });
    }

    const serviceNames = await getServiceNames();
    const instructions = `You are Duo Studio's friendly AI service guide. Help visitors understand our services and turn their goals into a useful next step. Our services are: ${serviceNames.join(", ")}. Ask one concise follow-up question if the project is unclear. Recommend only services from this list, never invent prices, guarantees, client results, or company facts. Keep answers professional, warm, and brief. For quotes, timelines, or anything requiring a commitment, explain that the Duo Studio team will confirm after reviewing the project. Do not request passwords, payment details, or sensitive personal information.`;

    let response;
    try {
        response = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
                Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                model: process.env.OPENAI_MODEL || "gpt-4o-mini",
                messages: [{ role: "system", content: instructions }, ...messages],
                max_tokens: 350,
                temperature: 0.4
            }),
            signal: AbortSignal.timeout(20000)
        });
    } catch (error) {
        if (error.name === "TimeoutError") {
            return res.status(504).json({ success: false, message: "The AI guide took too long to respond. Please try again." });
        }

        console.error("AI provider connection failed:", error.message);
        return res.status(502).json({ success: false, message: "The AI guide is temporarily unavailable. Please try again shortly." });
    }

    if (!response.ok) {
        console.error("AI provider request failed with status:", response.status);
        return res.status(502).json({ success: false, message: "The AI guide is temporarily unavailable. Please try again shortly." });
    }

    const result = await response.json().catch(() => null);
    const answer = result?.choices?.[0]?.message?.content;
    if (typeof answer !== "string" || !answer.trim()) {
        console.error("AI provider returned an empty response.");
        return res.status(502).json({ success: false, message: "The AI guide could not form a reply. Please try again." });
    }

    return res.json({ success: true, reply: answer.trim() });
});

export default router;
