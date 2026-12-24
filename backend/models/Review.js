import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
    {
        project: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true, unique: true },
        client: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        authorName: { type: String, required: true, trim: true, maxlength: 100 },
        company: { type: String, trim: true, maxlength: 120, default: "" },
        service: { type: String, trim: true, maxlength: 120, default: "" },
        rating: { type: Number, required: true, min: 1, max: 5 },
        title: { type: String, required: true, trim: true, maxlength: 120 },
        comment: { type: String, required: true, trim: true, minlength: 10, maxlength: 1200 },
        status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
        moderatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
        moderatedAt: { type: Date, default: null }
    },
    { timestamps: true }
);

reviewSchema.index({ status: 1, createdAt: -1 });
reviewSchema.index({ client: 1, createdAt: -1 });

export default mongoose.model("Review", reviewSchema);
