import crypto from "node:crypto";
import { Router } from "express";
import mongoose from "mongoose";
import Invoice from "../models/Invoice.js";
import Project from "../models/Project.js";
import { requireAuth, requireRole } from "../middleware/requireAuth.js";
import { isValidDateOnly, projectScopeFor } from "./projects.js";
import { notifyTeam, notifyUser } from "../lib/notify.js";

const router = Router();
const invoiceStatuses = ["draft", "sent", "approved", "paid", "cancelled"];
export const allowedInvoiceTransitions = {
    draft: ["draft", "sent", "cancelled"],
    sent: ["sent", "draft", "approved", "paid", "cancelled"],
    approved: ["approved", "paid", "cancelled"],
    paid: ["paid"],
    cancelled: ["cancelled", "draft"]
};

export const canTransitionInvoiceStatus = (fromStatus, toStatus) =>
    Boolean(allowedInvoiceTransitions[fromStatus]?.includes(toStatus));

router.use(requireAuth);

const generateInvoiceNumber = () => {
    const year = new Date().getFullYear();
    const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
    return `DS-${year}-${suffix}`;
};

const roundMoney = (value) => Math.round(value * 100) / 100;

const calculateTotals = (items, taxRate = 0) => {
    const subtotal = roundMoney(items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0));
    const taxAmount = roundMoney((subtotal * taxRate) / 100);
    const total = roundMoney(subtotal + taxAmount);
    return { subtotal, taxAmount, total };
};

router.get("/", async (req, res) => {
    const filter = {};
    if (req.user.role === "client") {
        filter.client = req.user._id;
        filter.status = { $ne: "draft" };
    }
    if (req.query.projectId && mongoose.isValidObjectId(req.query.projectId)) {
        filter.project = req.query.projectId;
    }
    if (typeof req.query.status === "string" && invoiceStatuses.includes(req.query.status)) {
        if (req.user.role === "client" && req.query.status === "draft") {
            return res.json({ success: true, invoices: [] });
        }
        filter.status = req.query.status;
    }

    const invoices = await Invoice.find(filter)
        .populate({ path: "project", select: "title service status" })
        .populate({ path: "client", select: "name email company" })
        .sort({ createdAt: -1 })
        .limit(100)
        .lean();

    res.json({ success: true, invoices });
});

router.post("/", requireRole("admin"), async (req, res) => {
    const { projectId, title, lineItems, taxRate = 0, currency = "USD", dueDate, notes = "", sendImmediately = false } = req.body ?? {};

    if (!mongoose.isValidObjectId(projectId)) {
        return res.status(400).json({ success: false, message: "Choose a valid project for this invoice." });
    }
    if (typeof title !== "string" || title.trim().length < 2 || title.trim().length > 160) {
        return res.status(400).json({ success: false, message: "Enter an invoice title between 2 and 160 characters." });
    }
    if (!Array.isArray(lineItems) || lineItems.length < 1 || lineItems.length > 25) {
        return res.status(400).json({ success: false, message: "Add between 1 and 25 line items." });
    }
    const cleanItems = [];
    for (const item of lineItems) {
        const desc = typeof item?.description === "string" ? item.description.trim() : "";
        const qty = Number(item?.quantity);
        const price = Number(item?.unitPrice);
        if (!desc || desc.length > 200 || !Number.isFinite(qty) || qty < 1 || qty > 10000 || !Number.isFinite(price) || price < 0 || price > 1000000) {
            return res.status(400).json({ success: false, message: "Each line item needs a description, quantity (1+), and valid unit price." });
        }
        cleanItems.push({ description: desc, quantity: roundMoney(qty), unitPrice: roundMoney(price) });
    }

    const parsedTax = Number(taxRate);
    if (!Number.isFinite(parsedTax) || parsedTax < 0 || parsedTax > 50) {
        return res.status(400).json({ success: false, message: "Tax rate must be between 0 and 50 percent." });
    }
    const normalizedCurrency = String(currency).trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(normalizedCurrency)) {
        return res.status(400).json({ success: false, message: "Currency must be a 3-letter ISO code." });
    }
    if (dueDate !== undefined && dueDate !== "" && dueDate !== null && !isValidDateOnly(dueDate)) {
        return res.status(400).json({ success: false, message: "Choose a valid due date." });
    }
    if (typeof notes !== "string" || notes.trim().length > 1000) {
        return res.status(400).json({ success: false, message: "Notes must be 1,000 characters or fewer." });
    }

    const project = await Project.findOne({ _id: projectId, ...projectScopeFor(req.user) });
    if (!project) {
        return res.status(404).json({ success: false, message: "That project could not be found." });
    }

    const { subtotal, taxAmount, total } = calculateTotals(cleanItems, parsedTax);
    const status = sendImmediately ? "sent" : "draft";

    const invoice = await Invoice.create({
        invoiceNumber: generateInvoiceNumber(),
        project: project._id,
        client: project.client,
        createdBy: req.user._id,
        title: title.trim(),
        currency: normalizedCurrency,
        lineItems: cleanItems,
        subtotal,
        taxRate: roundMoney(parsedTax),
        taxAmount,
        total,
        status,
        dueDate: dueDate ? new Date(dueDate) : null,
        notes: notes.trim()
    });

    const populated = await Invoice.findById(invoice._id)
        .populate({ path: "project", select: "title service status" })
        .populate({ path: "client", select: "name email company" });

    if (status === "sent") {
        void notifyUser({
            recipient: project.client,
            type: "invoice",
            title: `New quote/invoice: ${invoice.invoiceNumber}`,
            message: `${invoice.title} (${normalizedCurrency} ${total.toFixed(2)}) is ready for your review.`,
            link: `/portal/projects/${project._id}`
        });
    }

    return res.status(201).json({ success: true, invoice: populated });
});

router.patch("/:invoiceId", async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.invoiceId)) {
        return res.status(400).json({ success: false, message: "That invoice ID is invalid." });
    }
    const { status } = req.body ?? {};
    if (!invoiceStatuses.includes(status)) {
        return res.status(400).json({ success: false, message: "Choose a valid invoice status." });
    }

    const invoice = await Invoice.findById(req.params.invoiceId);
    if (!invoice) {
        return res.status(404).json({ success: false, message: "That invoice could not be found." });
    }

    if (req.user.role === "client") {
        if (invoice.client.toString() !== req.user._id.toString()) {
            return res.status(404).json({ success: false, message: "That invoice could not be found." });
        }
        if (status !== "approved" || invoice.status !== "sent") {
            return res.status(403).json({ success: false, message: "Clients can only approve sent quotes." });
        }
        invoice.status = "approved";
        invoice.approvedAt = new Date();
        await invoice.save();

        void notifyTeam({
            type: "invoice",
            title: `Quote approved: ${invoice.invoiceNumber}`,
            message: `${req.user.name} approved "${invoice.title}" (${invoice.currency} ${invoice.total.toFixed(2)}).`,
            link: `/portal/projects/${invoice.project}`
        });
    } else {
        const project = await Project.findOne({ _id: invoice.project, ...projectScopeFor(req.user) }).select("_id");
        if (!project) {
            return res.status(404).json({ success: false, message: "That invoice could not be found." });
        }
        if (!canTransitionInvoiceStatus(invoice.status, status)) {
            return res.status(409).json({
                success: false,
                message: `Cannot change an invoice from "${invoice.status}" to "${status}".`
            });
        }
        invoice.status = status;
        if (status === "approved" && !invoice.approvedAt) invoice.approvedAt = new Date();
        if (status === "paid") invoice.paidAt = new Date();
        if (status !== "paid") invoice.paidAt = null;
        await invoice.save();

        if (status === "sent" || status === "paid") {
            void notifyUser({
                recipient: invoice.client,
                type: "invoice",
                title: status === "paid" ? `Payment recorded: ${invoice.invoiceNumber}` : `Invoice sent: ${invoice.invoiceNumber}`,
                message: `${invoice.title} (${invoice.currency} ${invoice.total.toFixed(2)}) is now marked ${status}.`,
                link: `/portal/projects/${invoice.project}`
            });
        }
    }

    const populated = await Invoice.findById(invoice._id)
        .populate({ path: "project", select: "title service status" })
        .populate({ path: "client", select: "name email company" });

    return res.json({ success: true, invoice: populated });
});

router.delete("/:invoiceId", requireRole("admin"), async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.invoiceId)) {
        return res.status(400).json({ success: false, message: "That invoice ID is invalid." });
    }

    const invoice = await Invoice.findById(req.params.invoiceId);
    if (!invoice) {
        return res.status(404).json({ success: false, message: "That invoice could not be found." });
    }

    await invoice.deleteOne();
    return res.json({ success: true, message: "Invoice deleted." });
});

export default router;
