import { Router } from "express";
import mongoose from "mongoose";
import Project from "../models/Project.js";
import Review from "../models/Review.js";
import { requireAuth, requireRole } from "../middleware/requireAuth.js";
import { requireDb } from "../middleware/requireDb.js";
import { notifyTeam, notifyUser } from "../lib/notify.js";

const router = Router();
const moderationStatuses = ["pending", "approved", "rejected"];

router.get("/reviews", requireDb, async (req, res) => {
    const [reviews, ratingStats] = await Promise.all([
        Review.find({ status: "approved" })
            .select("_id authorName company service rating title comment createdAt")
            .sort({ createdAt: -1 })
            .limit(12)
            .lean(),
        Review.aggregate([
            { $match: { status: "approved" } },
            { $group: { _id: null, count: { $sum: 1 }, average: { $avg: "$rating" } } }
        ])
    ]);

    const totalApproved = ratingStats[0]?.count || 0;
    const avgRating = ratingStats[0]?.average ? Math.round(ratingStats[0].average * 10) / 10 : null;

    res.json({ success: true, reviews, averageRating: avgRating, totalApproved });
});

router.get("/portal/reviews", requireAuth, async (req, res) => {
    const filter = req.user.role === "client" ? { client: req.user._id } : {};
    if (typeof req.query.status === "string" && moderationStatuses.includes(req.query.status)) {
        filter.status = req.query.status;
    }

    const reviews = await Review.find(filter)
        .populate({ path: "project", select: "title service status" })
        .sort({ createdAt: -1 })
        .limit(100)
        .lean();

    res.json({ success: true, reviews });
});

router.post("/portal/reviews", requireAuth, requireRole("client"), async (req, res) => {
    const { projectId, rating, title, comment } = req.body ?? {};
    const parsedRating = Number(rating);

    if (
        !mongoose.isValidObjectId(projectId) ||
        !Number.isInteger(parsedRating) ||
        parsedRating < 1 ||
        parsedRating > 5 ||
        typeof title !== "string" ||
        title.trim().length < 3 ||
        title.trim().length > 120 ||
        typeof comment !== "string" ||
        comment.trim().length < 10 ||
        comment.trim().length > 1200
    ) {
        return res.status(400).json({
            success: false,
            message: "Choose a rating from 1 to 5, a short headline, and a review of at least 10 characters."
        });
    }

    const project = await Project.findOne({ _id: projectId, client: req.user._id });
    if (!project) {
        return res.status(404).json({ success: false, message: "That project could not be found." });
    }
    if (project.status !== "completed") {
        return res.status(409).json({
            success: false,
            message: "Reviews can be submitted after a project is marked completed."
        });
    }
    if (await Review.exists({ project: project._id })) {
        return res.status(409).json({ success: false, message: "You have already submitted a review for this project." });
    }

    const review = await Review.create({
        project: project._id,
        client: req.user._id,
        authorName: req.user.name,
        company: req.user.company || "",
        service: project.service,
        rating: parsedRating,
        title: title.trim(),
        comment: comment.trim(),
        status: "pending"
    });

    void notifyTeam({
        type: "review",
        title: "New client review awaiting moderation",
        message: `${req.user.name} left a ${parsedRating}-star review for ${project.title}.`,
        link: "/portal"
    });

    return res.status(201).json({ success: true, review });
});

router.patch("/portal/reviews/:reviewId", requireAuth, requireRole("admin"), async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.reviewId) || !moderationStatuses.includes(req.body?.status)) {
        return res.status(400).json({ success: false, message: "Choose a valid moderation status." });
    }

    const review = await Review.findByIdAndUpdate(
        req.params.reviewId,
        {
            status: req.body.status,
            moderatedBy: req.user._id,
            moderatedAt: new Date()
        },
        { new: true, runValidators: true }
    ).populate({ path: "project", select: "title service status" });

    if (!review) {
        return res.status(404).json({ success: false, message: "That review could not be found." });
    }

    if (req.body.status === "approved") {
        void notifyUser({
            recipient: review.client,
            type: "review",
            title: "Your review is live",
            message: `Thank you! Your review "${review.title}" has been published on Duo Studio.`,
            link: "/"
        });
    }

    return res.json({ success: true, review });
});

router.delete("/portal/reviews/:reviewId", requireAuth, requireRole("admin"), async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.reviewId)) {
        return res.status(400).json({ success: false, message: "That review ID is invalid." });
    }

    const deleted = await Review.findByIdAndDelete(req.params.reviewId);
    if (!deleted) {
        return res.status(404).json({ success: false, message: "That review could not be found." });
    }

    return res.json({ success: true, message: "Review deleted." });
});

export default router;
