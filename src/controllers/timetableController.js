import { TimetableEntry } from "../models/TimetableEntry.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { logAction } from "../utils/audit.js";

// GET /api/timetable/:classId
export const getClassTimetable = asyncHandler(async (req, res) => {
  const entries = await TimetableEntry.find({ class: req.params.classId }).populate(["subject", "teacher"]);
  res.json(entries);
});

export const createEntry = asyncHandler(async (req, res) => {
  const entry = await TimetableEntry.create(req.body);
  await logAction({ user: req.user, action: "Added timetable entry", resource: `${entry.day} ${entry.time}` });
  res.status(201).json(entry);
});

export const updateEntry = asyncHandler(async (req, res) => {
  const entry = await TimetableEntry.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!entry) throw ApiError.notFound("Timetable entry not found.");
  await logAction({ user: req.user, action: "Updated timetable entry", resource: entry._id.toString() });
  res.json(entry);
});

export const deleteEntry = asyncHandler(async (req, res) => {
  const entry = await TimetableEntry.findByIdAndDelete(req.params.id);
  if (!entry) throw ApiError.notFound("Timetable entry not found.");
  await logAction({ user: req.user, action: "Removed timetable entry", resource: entry._id.toString() });
  res.json({ success: true });
});
