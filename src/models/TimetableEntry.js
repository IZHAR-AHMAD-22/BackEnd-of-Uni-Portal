import mongoose from "mongoose";

const timetableEntrySchema = new mongoose.Schema({
  class: { type: mongoose.Schema.Types.ObjectId, ref: "Class", required: true },
  day: { type: String, enum: ["Mon", "Tue", "Wed", "Thu", "Fri"], required: true },
  time: { type: String, required: true }, // "08:00"
  subject: { type: mongoose.Schema.Types.ObjectId, ref: "Subject", default: null }, // null = break
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: "Teacher", default: null },
  room: String,
});

timetableEntrySchema.index({ class: 1, day: 1, time: 1 }, { unique: true });

export const TimetableEntry = mongoose.model("TimetableEntry", timetableEntrySchema);
