import mongoose from "mongoose";

const classSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  department: { type: mongoose.Schema.Types.ObjectId, ref: "Department", required: true },
  semester: { type: Number, required: true },
  academicYear: { type: String, required: true },
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher" },
  room: String,
  schedule: String,
});

export const Class = mongoose.model("Class", classSchema);
