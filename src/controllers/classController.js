import { Class } from "../models/Class.js";
import { Student } from "../models/Student.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { logAction } from "../utils/audit.js";
import { withEmailMany } from "../utils/serialize.js";

export const listClasses = asyncHandler(async (req, res) => {
  const classes = await Class.find().populate(["department", "teacher"]).sort({ name: 1 });
  res.json(classes);
});

export const getClass = asyncHandler(async (req, res) => {
  const cls = await Class.findById(req.params.id).populate(["department", "teacher"]);
  if (!cls) throw ApiError.notFound("Class not found.");
  res.json(cls);
});

export const getClassStudents = asyncHandler(async (req, res) => {
  const students = await Student.find({ class: req.params.id }).populate(["department", "class", { path: "user", select: "email" }]);
  res.json(withEmailMany(students));
});

export const createClass = asyncHandler(async (req, res) => {
  const cls = await Class.create(req.body);
  await logAction({ user: req.user, action: "Created class", resource: cls.name });
  res.status(201).json(cls);
});

export const updateClass = asyncHandler(async (req, res) => {
  const cls = await Class.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!cls) throw ApiError.notFound("Class not found.");
  await logAction({ user: req.user, action: "Updated class", resource: cls.name });
  res.json(cls);
});

export const deleteClass = asyncHandler(async (req, res) => {
  const cls = await Class.findByIdAndDelete(req.params.id);
  if (!cls) throw ApiError.notFound("Class not found.");
  await logAction({ user: req.user, action: "Deleted class", resource: cls.name });
  res.json({ success: true });
});
