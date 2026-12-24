import mongoose from "mongoose";

const serviceSchema = new mongoose.Schema(
    {
        slug: {
            type: String,
            required: true,
            unique: true,
            trim: true,
            lowercase: true,
            maxlength: 80,
            match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/
        },
        title: { type: String, required: true, trim: true, maxlength: 120 },
        category: {
            type: String,
            required: true,
            trim: true,
            enum: ["Development", "Design", "Growth", "Support", "Operations", "Strategy"]
        },
        iconName: { type: String, trim: true, maxlength: 40, default: "Sparkles" },
        description: { type: String, required: true, trim: true, maxlength: 320 },
        detail: { type: String, required: true, trim: true, maxlength: 2000 },
        features: {
            type: [{ type: String, trim: true, maxlength: 120 }],
            default: [],
            validate: [(list) => list.length <= 12, "Up to 12 features are allowed per service."]
        },
        startingPrice: { type: Number, min: 0, default: null },
        currency: { type: String, trim: true, uppercase: true, maxlength: 3, default: "USD" },
        deliveryEstimate: { type: String, trim: true, maxlength: 60, default: "" },
        isFeatured: { type: Boolean, default: false },
        isActive: { type: Boolean, default: true },
        order: { type: Number, default: 0 }
    },
    { timestamps: true }
);

serviceSchema.index({ isActive: 1, order: 1, title: 1 });
serviceSchema.index({ category: 1, isActive: 1 });

export default mongoose.model("Service", serviceSchema);
