import { Router } from "express";
import mongoose from "mongoose";
import Service from "../models/Service.js";
import { optionalAuth, requireAuth, requireRole } from "../middleware/requireAuth.js";
import { requireDb } from "../middleware/requireDb.js";

const router = Router();
const allowedCategories = ["Development", "Design", "Growth", "Support", "Operations", "Strategy"];
const allowedIcons = [
    "Code2", "Blocks", "Workflow", "BarChart3", "Image",
    "Search", "ShoppingBag", "LifeBuoy", "FileText", "Sparkles",
    "Globe", "ShieldCheck", "Cpu", "Layers", "Megaphone"
];

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const slugify = (text) =>
    text
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 80);

export const shouldIncludeInactiveServices = (req) =>
    req.query?.includeInactive === "true" && req.user?.role === "admin";

export const parseServicePayload = (body = {}, { partial = false } = {}) => {
    const data = {};

    if (!partial || body.title !== undefined) {
        if (typeof body.title !== "string" || body.title.trim().length < 2 || body.title.trim().length > 120) {
            return { error: "Service title must be 2 to 120 characters." };
        }
        data.title = body.title.trim();
    }

    if (!partial || body.slug !== undefined) {
        const requestedSlug = body.slug === undefined ? "" : String(body.slug).trim();
        const rawSlug = requestedSlug || data.title || "";
        const normalizedSlug = slugify(rawSlug);
        if (!normalizedSlug || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(normalizedSlug)) {
            return { error: "Service slug must use letters, numbers, and hyphens only." };
        }
        data.slug = normalizedSlug;
    }

    if (!partial || body.category !== undefined) {
        if (!allowedCategories.includes(body.category)) {
            return { error: `Choose a valid category: ${allowedCategories.join(", ")}.` };
        }
        data.category = body.category;
    }

    if (!partial || body.description !== undefined) {
        if (typeof body.description !== "string" || body.description.trim().length < 10 || body.description.trim().length > 320) {
            return { error: "Short description must be 10 to 320 characters." };
        }
        data.description = body.description.trim();
    }

    if (!partial || body.detail !== undefined) {
        if (typeof body.detail !== "string" || body.detail.trim().length < 15 || body.detail.trim().length > 2000) {
            return { error: "Detailed description must be 15 to 2,000 characters." };
        }
        data.detail = body.detail.trim();
    }

    if (body.iconName !== undefined) {
        if (!allowedIcons.includes(body.iconName)) {
            return { error: "Choose a supported service icon." };
        }
        data.iconName = body.iconName;
    }

    if (body.features !== undefined) {
        const rawList = Array.isArray(body.features)
            ? body.features
            : typeof body.features === "string"
                ? body.features.split(/\n|,/)
                : null;
        if (!rawList) return { error: "Features must be a list of short bullet points." };
        const clean = rawList.map((item) => String(item).trim()).filter(Boolean).slice(0, 12);
        if (clean.some((item) => item.length > 120)) {
            return { error: "Each feature must be 120 characters or fewer." };
        }
        data.features = clean;
    }

    if (body.startingPrice !== undefined) {
        if (body.startingPrice === null || body.startingPrice === "") {
            data.startingPrice = null;
        } else {
            const num = Number(body.startingPrice);
            if (!Number.isFinite(num) || num < 0 || num > 1000000) {
                return { error: "Starting price must be a non-negative number." };
            }
            data.startingPrice = Math.round(num * 100) / 100;
        }
    }

    if (body.currency !== undefined) {
        const curr = String(body.currency).trim().toUpperCase();
        if (!/^[A-Z]{3}$/.test(curr)) {
            return { error: "Currency must be a 3-letter ISO code (e.g. USD, INR)." };
        }
        data.currency = curr;
    }

    if (body.deliveryEstimate !== undefined) {
        if (typeof body.deliveryEstimate !== "string" || body.deliveryEstimate.trim().length > 60) {
            return { error: "Delivery estimate must be 60 characters or fewer." };
        }
        data.deliveryEstimate = body.deliveryEstimate.trim();
    }

    if (body.isFeatured !== undefined) data.isFeatured = Boolean(body.isFeatured);
    if (body.isActive !== undefined) data.isActive = Boolean(body.isActive);
    if (body.order !== undefined) {
        const orderNum = Number(body.order);
        if (!Number.isInteger(orderNum) || orderNum < 0 || orderNum > 9999) {
            return { error: "Order must be a whole number between 0 and 9999." };
        }
        data.order = orderNum;
    }

    return { data };
};

router.get("/services", requireDb, optionalAuth, async (req, res) => {
    const filter = {};
    if (!shouldIncludeInactiveServices(req)) {
        filter.isActive = true;
    }

    if (typeof req.query.category === "string" && req.query.category.trim() && req.query.category !== "All") {
        filter.category = req.query.category.trim();
    }

    if (req.query.featured === "true") {
        filter.isFeatured = true;
    }

    if (typeof req.query.search === "string" && req.query.search.trim()) {
        const regex = new RegExp(escapeRegex(req.query.search.trim().slice(0, 80)), "i");
        filter.$or = [{ title: regex }, { description: regex }, { category: regex }, { features: regex }];
    }

    const services = await Service.find(filter).sort({ order: 1, title: 1 }).lean();
    res.json({ success: true, services, categories: allowedCategories });
});

router.get("/services/:slug", requireDb, async (req, res) => {
    const slug = String(req.params.slug || "").trim().toLowerCase();
    const service = await Service.findOne({ slug, isActive: true }).lean();
    if (!service) {
        return res.status(404).json({ success: false, message: "That service could not be found." });
    }
    res.json({ success: true, service });
});

router.post("/services", requireAuth, requireRole("admin"), requireDb, async (req, res) => {
    const { data, error } = parseServicePayload(req.body);
    if (error) return res.status(400).json({ success: false, message: error });

    if (await Service.exists({ slug: data.slug })) {
        return res.status(409).json({ success: false, message: "A service with that slug already exists." });
    }

    const service = await Service.create(data);
    return res.status(201).json({ success: true, service });
});

router.patch("/services/:serviceId", requireAuth, requireRole("admin"), requireDb, async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.serviceId)) {
        return res.status(400).json({ success: false, message: "That service ID is invalid." });
    }

    const { data, error } = parseServicePayload(req.body, { partial: true });
    if (error) return res.status(400).json({ success: false, message: error });

    if (data.slug) {
        const duplicate = await Service.exists({ slug: data.slug, _id: { $ne: req.params.serviceId } });
        if (duplicate) {
            return res.status(409).json({ success: false, message: "Another service already uses that slug." });
        }
    }

    const service = await Service.findByIdAndUpdate(req.params.serviceId, data, { new: true, runValidators: true });
    if (!service) {
        return res.status(404).json({ success: false, message: "That service could not be found." });
    }

    return res.json({ success: true, service });
});

router.delete("/services/:serviceId", requireAuth, requireRole("admin"), requireDb, async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.serviceId)) {
        return res.status(400).json({ success: false, message: "That service ID is invalid." });
    }

    const deleted = await Service.findByIdAndDelete(req.params.serviceId);
    if (!deleted) {
        return res.status(404).json({ success: false, message: "That service could not be found." });
    }

    return res.json({ success: true, message: "Service removed." });
});

export default router;
