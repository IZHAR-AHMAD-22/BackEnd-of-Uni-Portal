import mongoose from "mongoose";

const updateSchema = new mongoose.Schema({ date: { type: Date, default: Date.now }, note: String }, { _id: false });

const complaintSchema = new mongoose.Schema(
  {
    refId: { type: String, required: true, unique: true },
    subject: { type: String, required: true },
    category: { type: String, enum: ["academic", "fees", "teacher", "technical", "facilities", "examination", "other"], required: true },
    priority: { type: String, enum: ["low", "medium", "high"], default: "medium" },
    description: { type: String, required: true },
    submittedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    role: { type: String, enum: ["student", "teacher"], required: true },
    status: { type: String, enum: ["submitted", "under_review", "in_progress", "resolved", "closed"], default: "submitted" },
    updates: { type: [updateSchema], default: [] },
  },
  { timestamps: true }
);

export const Complaint = mongoose.model("Complaint", complaintSchema);
