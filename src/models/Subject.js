import mongoose from "mongoose";

const subjectSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, uppercase: true },
  name: { type: String, required: true },
  department: { type: mongoose.Schema.Types.ObjectId, ref: "Department", required: true },
  credits: { type: Number, required: true, min: 1, max: 6 },
});

export const Subject = mongoose.model("Subject", subjectSchema);
