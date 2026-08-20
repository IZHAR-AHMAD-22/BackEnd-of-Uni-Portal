import mongoose from "mongoose";

const gradeSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
    subject: { type: mongoose.Schema.Types.ObjectId, ref: "Subject", required: true },
    class: { type: mongoose.Schema.Types.ObjectId, ref: "Class" },
    semester: Number,
    assessment: { type: String, default: "Final Result" },
    midterm: Number,
    final: Number,
    total: Number,
    grade: String,
    gpa: Number,
  },
  { timestamps: true }
);

gradeSchema.index({ student: 1, subject: 1, assessment: 1 }, { unique: true });

export const Grade = mongoose.model("Grade", gradeSchema);
