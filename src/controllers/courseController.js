import { Subject } from "../models/Subject.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { logAction } from "../utils/audit.js";

export const listCourses = asyncHandler(async (req, res) => {
  const { search } = req.query;
  const filter = search ? { $or: [{ code: new RegExp(search, "i") }, { name: new RegExp(search, "i") }] } : {};
  const courses = await Subject.find(filter).populate("department").sort({ code: 1 });
  res.json(courses);
});

export const getCourse = asyncHandler(async (req, res) => {
  const course = await Subject.findById(req.params.id).populate("department");
  if (!course) throw ApiError.notFound("Course not found.");
  res.json(course);
});

export const createCourse = asyncHandler(async (req, res) => {
  const course = await Subject.create(req.body);
  await logAction({ user: req.user, action: "Created course", resource: course.code });
  res.status(201).json(course);
});

export const updateCourse = asyncHandler(async (req, res) => {
  const course = await Subject.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!course) throw ApiError.notFound("Course not found.");
  await logAction({ user: req.user, action: "Updated course", resource: course.code });
  res.json(course);
});

export const deleteCourse = asyncHandler(async (req, res) => {
  const course = await Subject.findByIdAndDelete(req.params.id);
  if (!course) throw ApiError.notFound("Course not found.");
  await logAction({ user: req.user, action: "Deleted course", resource: course.code });
  res.json({ success: true });
});
