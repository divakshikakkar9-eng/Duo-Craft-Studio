import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import mongoose from "mongoose";
import ContactMessage from "../models/ContactMessage.js";
import Project from "../models/Project.js";
import ProjectUpdate from "../models/ProjectUpdate.js";
import { requireAuth, requireRole } from "../middleware/requireAuth.js";
import { notifyTeam, notifyUser } from "../lib/notify.js";

const router = Router();
const projectStatuses = ["planning", "in-progress", "on-hold", "completed", "cancelled"];
const milestoneStatuses = ["pending", "in-progress", "completed"];
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const updateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { success: false, message: "Too many project updates. Please wait before posting again." }
});
const projectPopulation = [
    { path: "client", select: "name email company" },
    { path: "assignedAdmin", select: "name email" }
];

router.use(requireAuth);

const isValidId = (id) => mongoose.isValidObjectId(id);
export const isValidDateOnly = (value) => {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const timestamp = Date.parse(`${value}T00:00:00.000Z`);
    return Number.isFinite(timestamp) && new Date(timestamp).toISOString().slice(0, 10) === value;
};

export const projectScopeFor = (user) => {
    if (user.role === "client") return { client: user._id };
    return {};
};

const projectFilterFor = (projectId, user) => ({ _id: projectId, ...projectScopeFor(user) });
const loadAccessibleProject = (projectId, user) => Project.findOne(projectFilterFor(projectId, user));
const loadPopulatedProject = (projectId) => Project.findById(projectId).populate(projectPopulation);

const assignAdminIfEmpty = (project, user) => {
    if (user.role === "admin" && !project.assignedAdmin) project.assignedAdmin = user._id;
};

router.get("/", async (req, res) => {
    const filter = { ...projectScopeFor(req.user) };

    if (typeof req.query.status === "string" && projectStatuses.includes(req.query.status)) {
        filter.status = req.query.status;
    }

    if (typeof req.query.search === "string" && req.query.search.trim()) {
        const regex = new RegExp(escapeRegex(req.query.search.trim().slice(0, 80)), "i");
        filter.$and = [
            ...(filter.$and || []),
            { $or: [{ title: regex }, { service: regex }, { summary: regex }] }
        ];
    }

    const projects = await Project.find(filter)
        .populate(projectPopulation)
        .sort({ updatedAt: -1 })
        .limit(200)
        .lean();
    res.json({ success: true, projects });
});

router.post("/", requireRole("admin"), async (req, res) => {
    const { requestId } = req.body ?? {};
    if (!isValidId(requestId)) {
        return res.status(400).json({ success: false, message: "Choose a valid client request to start a project." });
    }

    const existing = await Project.findOne({ request: requestId }).populate(projectPopulation);
    if (existing) return res.json({ success: true, project: existing });

    const request = await ContactMessage.findById(requestId);
    if (!request) {
        return res.status(404).json({ success: false, message: "That client request could not be found." });
    }
    if (!request.client) {
        return res.status(409).json({
            success: false,
            message: "Only requests linked to a client account can become tracked projects."
        });
    }
    if (["completed", "declined"].includes(request.status)) {
        return res.status(409).json({ success: false, message: "Closed requests cannot be converted into projects." });
    }

    let project;
    try {
        project = await Project.create({
            request: request._id,
            client: request.client,
            assignedAdmin: req.user._id,
            title: `${request.service || "Duo Studio"} project`.slice(0, 160),
            service: request.service || "Custom Digital Solutions",
            summary: request.message
        });
    } catch (error) {
        if (error.code === 11000 && (error.keyPattern?.request || error.keyValue?.request)) {
            const alreadyCreated = await Project.findOne({ request: request._id }).populate(projectPopulation);
            if (alreadyCreated) return res.json({ success: true, project: alreadyCreated });
        }
        throw error;
    }

    await ContactMessage.updateOne(
        { _id: request._id, status: { $in: ["new", "reviewing"] } },
        { $set: { status: "in-progress" } }
    );

    void notifyUser({
        recipient: request.client,
        type: "project",
        title: "Your project workspace is ready",
        message: `Duo Studio started tracking "${project.title}". Open it to follow milestones and updates.`,
        link: `/portal/projects/${project._id}`
    });

    const populatedProject = await loadPopulatedProject(project._id);
    return res.status(201).json({ success: true, project: populatedProject });
});

router.get("/:projectId", async (req, res) => {
    if (!isValidId(req.params.projectId)) {
        return res.status(400).json({ success: false, message: "That project ID is invalid." });
    }

    const project = await Project.findOne(projectFilterFor(req.params.projectId, req.user))
        .populate(projectPopulation)
        .lean();
    if (!project) {
        return res.status(404).json({ success: false, message: "That project could not be found." });
    }

    res.json({ success: true, project });
});

router.patch("/:projectId", requireRole("admin"), async (req, res) => {
    if (!isValidId(req.params.projectId)) {
        return res.status(400).json({ success: false, message: "That project ID is invalid." });
    }

    const allowedFields = ["status", "title", "summary"];
    if (Object.keys(req.body ?? {}).some((key) => !allowedFields.includes(key))) {
        return res.status(400).json({
            success: false,
            message: "Only project title, summary, and status can be updated here."
        });
    }

    const project = await loadAccessibleProject(req.params.projectId, req.user);
    if (!project) {
        return res.status(404).json({ success: false, message: "That project could not be found." });
    }

    const { status, title, summary } = req.body ?? {};
    if (title !== undefined) {
        if (typeof title !== "string" || title.trim().length < 2 || title.trim().length > 160) {
            return res.status(400).json({ success: false, message: "Project title must be 2 to 160 characters." });
        }
        project.title = title.trim();
    }
    if (summary !== undefined) {
        if (typeof summary !== "string" || summary.trim().length < 5 || summary.trim().length > 2000) {
            return res.status(400).json({ success: false, message: "Project summary must be 5 to 2,000 characters." });
        }
        project.summary = summary.trim();
    }

    const previousStatus = project.status;
    if (status !== undefined && !projectStatuses.includes(status)) {
        return res.status(400).json({ success: false, message: "Choose a valid project status." });
    }
    if (status !== undefined) {
        project.status = status;
        project.completedAt = status === "completed" ? new Date() : null;
    }

    assignAdminIfEmpty(project, req.user);
    await project.save();

    if (status !== undefined && status !== previousStatus) {
        void notifyUser({
            recipient: project.client,
            type: "project",
            title: "Project status updated",
            message: `"${project.title}" is now marked ${status.replace("-", " ")}.`,
            link: `/portal/projects/${project._id}`
        });
    }

    const populatedProject = await loadPopulatedProject(project._id);
    res.json({ success: true, project: populatedProject });
});

router.post("/:projectId/milestones", requireRole("admin"), async (req, res) => {
    if (!isValidId(req.params.projectId)) {
        return res.status(400).json({ success: false, message: "That project ID is invalid." });
    }

    const { title, description = "", dueDate } = req.body ?? {};
    if (
        typeof title !== "string" ||
        title.trim().length < 2 ||
        title.trim().length > 120 ||
        typeof description !== "string" ||
        description.trim().length > 500 ||
        (dueDate !== undefined && dueDate !== "" && dueDate !== null && !isValidDateOnly(dueDate))
    ) {
        return res.status(400).json({ success: false, message: "Enter a milestone title, description, and valid due date." });
    }

    const project = await loadAccessibleProject(req.params.projectId, req.user);
    if (!project) {
        return res.status(404).json({ success: false, message: "That project could not be found." });
    }
    if (project.milestones.length >= 50) {
        return res.status(409).json({ success: false, message: "A project can have up to 50 milestones." });
    }

    assignAdminIfEmpty(project, req.user);
    project.milestones.push({
        title: title.trim(),
        description: description.trim(),
        dueDate: dueDate ? new Date(dueDate) : null
    });
    await project.save();

    void notifyUser({
        recipient: project.client,
        type: "milestone",
        title: "New milestone added",
        message: `"${title.trim()}" was added to ${project.title}.`,
        link: `/portal/projects/${project._id}`
    });

    const populatedProject = await loadPopulatedProject(project._id);
    res.status(201).json({ success: true, project: populatedProject });
});

router.patch("/:projectId/milestones/:milestoneId", requireRole("admin"), async (req, res) => {
    if (!isValidId(req.params.projectId) || !isValidId(req.params.milestoneId)) {
        return res.status(400).json({ success: false, message: "That project or milestone ID is invalid." });
    }

    const { status, title, description, dueDate } = req.body ?? {};
    if (status !== undefined && !milestoneStatuses.includes(status)) {
        return res.status(400).json({ success: false, message: "Choose a valid milestone status." });
    }
    if (title !== undefined && (typeof title !== "string" || title.trim().length < 2 || title.trim().length > 120)) {
        return res.status(400).json({ success: false, message: "Milestone title must be 2 to 120 characters." });
    }
    if (description !== undefined && (typeof description !== "string" || description.trim().length > 500)) {
        return res.status(400).json({ success: false, message: "Milestone description must be 500 characters or fewer." });
    }
    if (dueDate !== undefined && dueDate !== "" && dueDate !== null && !isValidDateOnly(dueDate)) {
        return res.status(400).json({ success: false, message: "Choose a valid due date." });
    }

    const project = await loadAccessibleProject(req.params.projectId, req.user);
    if (!project) {
        return res.status(404).json({ success: false, message: "That project could not be found." });
    }
    const milestone = project.milestones.id(req.params.milestoneId);
    if (!milestone) {
        return res.status(404).json({ success: false, message: "That milestone could not be found." });
    }

    assignAdminIfEmpty(project, req.user);
    const previousStatus = milestone.status;
    if (title !== undefined) milestone.title = title.trim();
    if (description !== undefined) milestone.description = description.trim();
    if (dueDate !== undefined) milestone.dueDate = dueDate ? new Date(dueDate) : null;
    if (status !== undefined) {
        milestone.status = status;
        milestone.completedAt = status === "completed" ? new Date() : null;
    }
    await project.save();

    if (status === "completed" && previousStatus !== "completed") {
        void notifyUser({
            recipient: project.client,
            type: "milestone",
            title: "Milestone completed",
            message: `"${milestone.title}" is now complete in ${project.title}.`,
            link: `/portal/projects/${project._id}`
        });
    }

    const populatedProject = await loadPopulatedProject(project._id);
    res.json({ success: true, project: populatedProject });
});

router.delete("/:projectId/milestones/:milestoneId", requireRole("admin"), async (req, res) => {
    if (!isValidId(req.params.projectId) || !isValidId(req.params.milestoneId)) {
        return res.status(400).json({ success: false, message: "That project or milestone ID is invalid." });
    }

    const project = await loadAccessibleProject(req.params.projectId, req.user);
    if (!project) {
        return res.status(404).json({ success: false, message: "That project could not be found." });
    }
    const milestone = project.milestones.id(req.params.milestoneId);
    if (!milestone) {
        return res.status(404).json({ success: false, message: "That milestone could not be found." });
    }

    assignAdminIfEmpty(project, req.user);
    milestone.deleteOne();
    await project.save();

    const populatedProject = await loadPopulatedProject(project._id);
    res.json({ success: true, project: populatedProject });
});

router.get("/:projectId/updates", async (req, res) => {
    if (!isValidId(req.params.projectId)) {
        return res.status(400).json({ success: false, message: "That project ID is invalid." });
    }
    const project = await Project.findOne(projectFilterFor(req.params.projectId, req.user)).select("_id");
    if (!project) {
        return res.status(404).json({ success: false, message: "That project could not be found." });
    }

    const filter = { project: project._id };
    if (req.user.role === "client") filter.visibility = "client";
    const updates = await ProjectUpdate.find(filter).sort({ createdAt: -1 }).limit(100).lean();
    res.json({ success: true, updates: updates.reverse() });
});

router.post("/:projectId/updates", updateLimiter, async (req, res) => {
    if (!isValidId(req.params.projectId)) {
        return res.status(400).json({ success: false, message: "That project ID is invalid." });
    }

    const { message, visibility = "client" } = req.body ?? {};
    if (
        typeof message !== "string" ||
        message.trim().length < 1 ||
        message.trim().length > 1000 ||
        !["client", "team"].includes(visibility)
    ) {
        return res.status(400).json({ success: false, message: "Enter an update of up to 1,000 characters." });
    }
    if (req.user.role === "client" && visibility !== "client") {
        return res.status(403).json({ success: false, message: "Clients cannot post private notes." });
    }

    const project = await loadAccessibleProject(req.params.projectId, req.user);
    if (!project) {
        return res.status(404).json({ success: false, message: "That project could not be found." });
    }
    assignAdminIfEmpty(project, req.user);
    if (project.isModified("assignedAdmin")) await project.save();

    const update = await ProjectUpdate.create({
        project: project._id,
        author: req.user._id,
        authorName: req.user.name,
        authorRole: req.user.role,
        visibility,
        message: message.trim()
    });

    if (req.user.role === "client") {
        void notifyTeam({
            excludeUserId: req.user._id,
            type: "update",
            title: `New client message in ${project.title}`,
            message: `${req.user.name}: ${update.message.slice(0, 140)}`,
            link: `/portal/projects/${project._id}`
        });
    } else if (visibility === "client") {
        void notifyUser({
            recipient: project.client,
            type: "update",
            title: `Update on ${project.title}`,
            message: `${req.user.name}: ${update.message.slice(0, 140)}`,
            link: `/portal/projects/${project._id}`
        });
    }

    res.status(201).json({ success: true, update });
});

router.delete("/:projectId/updates/:updateId", async (req, res) => {
    if (!isValidId(req.params.projectId) || !isValidId(req.params.updateId)) {
        return res.status(400).json({ success: false, message: "That project or update ID is invalid." });
    }

    const project = await loadAccessibleProject(req.params.projectId, req.user);
    if (!project) {
        return res.status(404).json({ success: false, message: "That project could not be found." });
    }

    const update = await ProjectUpdate.findOne({ _id: req.params.updateId, project: project._id });
    if (!update) {
        return res.status(404).json({ success: false, message: "That update could not be found." });
    }

    const isOwner = update.author.toString() === req.user._id.toString();
    if (!isOwner && req.user.role !== "admin") {
        return res.status(403).json({ success: false, message: "You can only delete your own updates." });
    }

    await update.deleteOne();
    res.json({ success: true, message: "Update deleted." });
});

export default router;
