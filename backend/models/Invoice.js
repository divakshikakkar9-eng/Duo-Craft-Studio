import mongoose from "mongoose";

const lineItemSchema = new mongoose.Schema(
    {
        description: { type: String, required: true, trim: true, maxlength: 200 },
        quantity: { type: Number, required: true, min: 1, max: 10000 },
        unitPrice: { type: Number, required: true, min: 0, max: 1000000 }
    },
    { _id: true }
);

const invoiceSchema = new mongoose.Schema(
    {
        invoiceNumber: { type: String, required: true, unique: true, trim: true, maxlength: 32 },
        project: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true },
        client: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        title: { type: String, required: true, trim: true, maxlength: 160 },
        currency: { type: String, trim: true, uppercase: true, maxlength: 3, default: "USD" },
        lineItems: {
            type: [lineItemSchema],
            validate: [(items) => items.length >= 1 && items.length <= 25, "Invoices must have between 1 and 25 line items."]
        },
        subtotal: { type: Number, required: true, min: 0 },
        taxRate: { type: Number, min: 0, max: 50, default: 0 },
        taxAmount: { type: Number, required: true, min: 0 },
        total: { type: Number, required: true, min: 0 },
        status: {
            type: String,
            enum: ["draft", "sent", "approved", "paid", "cancelled"],
            default: "draft"
        },
        dueDate: { type: Date, default: null },
        notes: { type: String, trim: true, maxlength: 1000, default: "" },
        approvedAt: { type: Date, default: null },
        paidAt: { type: Date, default: null }
    },
    { timestamps: true }
);

invoiceSchema.index({ project: 1, createdAt: -1 });
invoiceSchema.index({ client: 1, status: 1, createdAt: -1 });
invoiceSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model("Invoice", invoiceSchema);
