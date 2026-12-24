import mongoose from "mongoose";

const milestoneSchema = new mongoose.Schema(
    {
        title: { type: String, required: true, trim: true, maxlength: 120 },
        description: { type: String, trim: true, maxlength: 500, default: "" },
        dueDate: { type: Date, default: null },
        status: { type: String, enum: ["pending", "in-progress", "completed"], default: "pending" },
        completedAt: { type: Date, default: null }
    },
    { timestamps: true }
);

const projectSchema = new mongoose.Schema(
    {
        request: { type: mongoose.Schema.Types.ObjectId, ref: "ContactMessage", required: true, unique: true },
        client: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        assignedAdmin: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
        title: { type: String, required: true, trim: true, maxlength: 160 },
        service: { type: String, required: true, trim: true, maxlength: 120 },
        summary: { type: String, required: true, trim: true, maxlength: 2000 },
        status: {
            type: String,
            enum: ["planning", "in-progress", "on-hold", "completed", "cancelled"],
            default: "planning"
        },
        completedAt: { type: Date, default: null },
        milestones: { type: [milestoneSchema], default: [] }
    },
    { timestamps: true }
);

projectSchema.index({ client: 1, updatedAt: -1 });
projectSchema.index({ assignedAdmin: 1, status: 1, updatedAt: -1 });

export default mongoose.model("Project", projectSchema);
