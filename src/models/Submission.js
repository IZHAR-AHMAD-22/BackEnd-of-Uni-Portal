import mongoose from "mongoose";

const submissionSchema = new mongoose.Schema(
  {
    assignment: { type: mongoose.Schema.Types.ObjectId, ref: "Assignment", required: true },
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    submittedAt: Date,
    fileName: String,
    marks: { type: Number, default: null },
    feedback: { type: String, default: "" },
    status: { type: String, enum: ["pending", "submitted", "late", "graded"], default: "pending" },
  },
  { timestamps: true }
);

submissionSchema.index({ assignment: 1, student: 1 }, { unique: true });

export const Submission = mongoose.model("Submission", submissionSchema);
