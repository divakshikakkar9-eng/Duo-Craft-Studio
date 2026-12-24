import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, trim: true, maxlength: 100 },
        email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254, unique: true },
        passwordHash: { type: String, required: true, select: false },
        phone: { type: String, trim: true, maxlength: 30, default: "" },
        company: { type: String, trim: true, maxlength: 120, default: "" },
        role: { type: String, enum: ["admin", "client"], required: true },
        isActive: { type: Boolean, default: true },
        tokenVersion: { type: Number, default: 0 }
    },
    { timestamps: true }
);

userSchema.index(
    { role: 1 },
    { name: "unique_single_admin", unique: true, partialFilterExpression: { role: "admin" } }
);
userSchema.index({ role: 1, createdAt: 1 });

export default mongoose.model("User", userSchema);
