import mongoose from "mongoose";

const contactMessageSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true, maxlength: 100 },
        email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254 },
        phone: { type: String, trim: true, maxlength: 30, default: "" },
        service: { type: String, trim: true, maxlength: 120, default: "" },
        message: { type: String, required: true, trim: true, minlength: 10, maxlength: 2000 },
        client: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
        status: {
            type: String,
            enum: ["new", "reviewing", "in-progress", "completed", "declined"],
            default: "new"
        }
    },
    { timestamps: true }
);

contactMessageSchema.index({ createdAt: -1 });
contactMessageSchema.index({ client: 1, createdAt: -1 });
contactMessageSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model("ContactMessage", contactMessageSchema);
