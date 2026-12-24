import { Router } from "express";
import mongoose from "mongoose";
import ContactMessage from "../models/ContactMessage.js";
import Invoice from "../models/Invoice.js";
import Notification from "../models/Notification.js";
import Project from "../models/Project.js";
import Review from "../models/Review.js";
import Service from "../models/Service.js";
import User from "../models/User.js";
import { requireAuth, requireRole } from "../middleware/requireAuth.js";
import { notifyTeam, notifyUser } from "../lib/notify.js";

const router = Router();
const requestStatuses = ["new", "reviewing", "in-progress", "completed", "declined"];
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

router.use(requireAuth);

router.get("/requests", async (req, res) => {
    const filter = req.user.role === "client" ? { client: req.user._id } : {};

    if (typeof req.query.status === "string" && requestStatuses.includes(req.query.status)) {
        filter.status = req.query.status;
    }

    if (typeof req.query.search === "string" && req.query.search.trim()) {
        const regex = new RegExp(escapeRegex(req.query.search.trim().slice(0, 80)), "i");
        filter.$or = [{ name: regex }, { email: regex }, { service: regex }, { message: regex }];
    }

    const requests = await ContactMessage.find(filter).sort({ createdAt: -1 }).limit(200).lean();
    res.json({ success: true, requests });
});

router.get("/stats", async (req, res) => {
    const isClient = req.user.role === "client";
    const filter = isClient ? { client: req.user._id } : {};
    const projectFilter = isClient ? { client: req.user._id } : {};
    const invoiceFilter = isClient ? { client: req.user._id, status: { $ne: "draft" } } : {};

    const [
        total,
        newRequests,
        inProgress,
        completed,
        clients,
        projects,
        activeProjects,
        unreadNotifications,
        pendingReviews,
        paidRevenueResult
    ] = await Promise.all([
        ContactMessage.countDocuments(filter),
        ContactMessage.countDocuments({ ...filter, status: "new" }),
        ContactMessage.countDocuments({ ...filter, status: "in-progress" }),
        ContactMessage.countDocuments({ ...filter, status: "completed" }),
        isClient ? Promise.resolve(0) : User.countDocuments({ role: "client", isActive: true }),
        Project.countDocuments(projectFilter),
        Project.countDocuments({ ...projectFilter, status: { $nin: ["completed", "cancelled"] } }),
        Notification.countDocuments({ recipient: req.user._id, isRead: false }),
        isClient ? Promise.resolve(0) : Review.countDocuments({ status: "pending" }),
        Invoice.aggregate([
            { $match: { ...invoiceFilter, status: "paid" } },
            {
                $group: {
                    _id: { $ifNull: ["$currency", "USD"] },
                    totalPaid: { $sum: "$total" },
                    count: { $sum: 1 }
                }
            },
            { $sort: { _id: 1 } }
        ])
    ]);

    const paidByCurrency = paidRevenueResult.map((row) => ({
        currency: row._id,
        amount: Math.round((row.totalPaid || 0) * 100) / 100,
        count: row.count
    }));
    const primaryPaid = paidByCurrency.find((row) => row.currency === "USD") ?? paidByCurrency[0];

    res.json({
        success: true,
        stats: {
            total,
            new: newRequests,
            inProgress,
            completed,
            clients,
            projects,
            activeProjects,
            unreadNotifications,
            pendingReviews,
            totalPaid: primaryPaid?.amount || 0,
            paidByCurrency
        }
    });
});

router.get("/analytics", requireRole("admin"), async (req, res) => {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setUTCDate(1);
    sixMonthsAgo.setUTCHours(0, 0, 0, 0);
    sixMonthsAgo.setUTCMonth(sixMonthsAgo.getUTCMonth() - 5);

    const [
        requestsByStatus,
        projectsByStatus,
        topServices,
        monthlyRequests,
        invoiceSummary,
        invoiceSummaryByCurrency,
        activeServicesCount,
        approvedReviewsCount,
        avgRatingResult
    ] = await Promise.all([
        ContactMessage.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
        Project.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
        ContactMessage.aggregate([
            { $match: { service: { $ne: "" } } },
            { $group: { _id: "$service", count: { $sum: 1 } } },
            { $sort: { count: -1 } },
            { $limit: 6 }
        ]),
        ContactMessage.aggregate([
            { $match: { createdAt: { $gte: sixMonthsAgo } } },
            {
                $group: {
                    _id: {
                        year: { $year: "$createdAt" },
                        month: { $month: "$createdAt" }
                    },
                    count: { $sum: 1 }
                }
            },
            { $sort: { "_id.year": 1, "_id.month": 1 } }
        ]),
        Invoice.aggregate([
            {
                $group: {
                    _id: "$status",
                    count: { $sum: 1 },
                    amount: { $sum: "$total" }
                }
            }
        ]),
        Invoice.aggregate([
            {
                $group: {
                    _id: {
                        status: "$status",
                        currency: { $ifNull: ["$currency", "USD"] }
                    },
                    count: { $sum: 1 },
                    amount: { $sum: "$total" }
                }
            },
            { $sort: { "_id.status": 1, "_id.currency": 1 } }
        ]),
        Service.countDocuments({ isActive: true }),
        Review.countDocuments({ status: "approved" }),
        Review.aggregate([
            { $match: { status: "approved" } },
            { $group: { _id: null, average: { $avg: "$rating" } } }
        ])
    ]);

    const monthlySeries = [];
    for (let i = 0; i < 6; i += 1) {
        const d = new Date(sixMonthsAgo);
        d.setUTCMonth(sixMonthsAgo.getUTCMonth() + i);
        const year = d.getUTCFullYear();
        const month = d.getUTCMonth() + 1;
        const match = monthlyRequests.find((row) => row._id.year === year && row._id.month === month);
        monthlySeries.push({
            label: d.toLocaleString("en-US", { month: "short", timeZone: "UTC" }),
            year,
            count: match?.count || 0
        });
    }

    res.json({
        success: true,
        analytics: {
            requestsByStatus,
            projectsByStatus,
            topServices,
            monthlyRequests: monthlySeries,
            invoiceSummary,
            invoiceSummaryByCurrency: invoiceSummaryByCurrency.map((row) => ({
                status: row._id.status,
                currency: row._id.currency,
                count: row.count,
                amount: Math.round((row.amount || 0) * 100) / 100
            })),
            activeServicesCount,
            approvedReviewsCount,
            averageRating: avgRatingResult[0]?.average ? Math.round(avgRatingResult[0].average * 10) / 10 : null
        }
    });
});

router.get("/clients", requireRole("admin"), async (req, res) => {
    const clients = await User.find({ role: "client" })
        .select("_id name email phone company isActive createdAt")
        .sort({ createdAt: -1 })
        .limit(200)
        .lean();

    const [requestCounts, projectCounts] = await Promise.all([
        ContactMessage.aggregate([
            { $match: { client: { $ne: null } } },
            { $group: { _id: "$client", count: { $sum: 1 } } }
        ]),
        Project.aggregate([
            { $group: { _id: "$client", count: { $sum: 1 } } }
        ])
    ]);

    const reqMap = new Map(requestCounts.map((r) => [r._id.toString(), r.count]));
    const projMap = new Map(projectCounts.map((p) => [p._id.toString(), p.count]));

    res.json({
        success: true,
        clients: clients.map((client) => ({
            ...client,
            requestCount: reqMap.get(client._id.toString()) || 0,
            projectCount: projMap.get(client._id.toString()) || 0
        }))
    });
});

router.post("/requests", requireRole("client"), async (req, res) => {
    const { service, message } = req.body ?? {};

    if (
        typeof service !== "string" ||
        service.trim().length < 2 ||
        service.trim().length > 120 ||
        typeof message !== "string" ||
        message.trim().length < 10 ||
        message.trim().length > 2000
    ) {
        return res.status(400).json({
            success: false,
            message: "Choose a service and describe your project in 10 to 2,000 characters."
        });
    }

    const request = await ContactMessage.create({
        name: req.user.name,
        email: req.user.email,
        phone: req.user.phone || "",
        service: service.trim(),
        message: message.trim(),
        client: req.user._id
    });

    void notifyTeam({
        type: "request",
        title: "New client project request",
        message: `${req.user.name} requested ${request.service}.`,
        link: "/portal"
    });

    res.status(201).json({ success: true, request });
});

router.patch("/requests/:requestId", requireRole("admin"), async (req, res) => {
    const { status } = req.body ?? {};
    if (!mongoose.isValidObjectId(req.params.requestId) || !requestStatuses.includes(status)) {
        return res.status(400).json({ success: false, message: "Choose a valid request status." });
    }

    const request = await ContactMessage.findByIdAndUpdate(
        req.params.requestId,
        { status },
        { new: true, runValidators: true }
    );

    if (!request) {
        return res.status(404).json({ success: false, message: "That request could not be found." });
    }

    if (request.client) {
        void notifyUser({
            recipient: request.client,
            type: "request",
            title: "Request status updated",
            message: `Your ${request.service || "project"} request is now "${status.replace("-", " ")}".`,
            link: "/portal"
        });
    }

    res.json({ success: true, request });
});

router.delete("/requests/:requestId", async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.requestId)) {
        return res.status(400).json({ success: false, message: "That request ID is invalid." });
    }

    const request = await ContactMessage.findById(req.params.requestId);
    if (!request) {
        return res.status(404).json({ success: false, message: "That request could not be found." });
    }

    if (req.user.role === "client") {
        if (!request.client || request.client.toString() !== req.user._id.toString()) {
            return res.status(404).json({ success: false, message: "That request could not be found." });
        }
        if (request.status !== "new") {
            return res.status(409).json({ success: false, message: "Only new requests can be withdrawn." });
        }
    }

    if (await Project.exists({ request: request._id })) {
        return res.status(409).json({ success: false, message: "Requests linked to a project workspace cannot be deleted." });
    }

    await request.deleteOne();
    return res.json({ success: true, message: "Request deleted." });
});

export default router;
