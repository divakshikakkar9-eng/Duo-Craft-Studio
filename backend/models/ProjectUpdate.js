import mongoose from "mongoose";

const projectUpdateSchema = new mongoose.Schema(
    {
        project: { type: mongoose.Schema.Types.ObjectId, ref: "Project", required: true },
        author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        authorName: { type: String, required: true, trim: true, maxlength: 100 },
        authorRole: { type: String, enum: ["admin", "client"], required: true },
        visibility: { type: String, enum: ["client", "team"], default: "client" },
        message: { type: String, required: true, trim: true, minlength: 1, maxlength: 1000 }
    },
    { timestamps: true }
);

projectUpdateSchema.index({ project: 1, createdAt: -1 });

export default mongoose.model("ProjectUpdate", projectUpdateSchema);
