import { Teacher } from "../models/Teacher.js";
import { Class } from "../models/Class.js";
import { Student } from "../models/Student.js";
import { Attendance } from "../models/Attendance.js";
import { Grade } from "../models/Grade.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { logAction } from "../utils/audit.js";
import { withEmail, withEmailMany } from "../utils/serialize.js";

const POPULATE = ["department", "courses", "classes", { path: "user", select: "email" }];

// GET /api/teachers/me
export const getMe = asyncHandler(async (req, res) => {
  const teacher = await Teacher.findOne({ user: req.user._id }).populate(POPULATE);
  if (!teacher) throw ApiError.notFound("Teacher profile not found.");
  res.json(withEmail(teacher));
});

// GET /api/teachers?search=
export const listTeachers = asyncHandler(async (req, res) => {
  const { search } = req.query;
  const filter = {};
  if (search) {
    filter.$or = [
      { firstName: new RegExp(search, "i") },
      { lastName: new RegExp(search, "i") },
      { employeeId: new RegExp(search, "i") },
    ];
  }
  const teachers = await Teacher.find(filter).populate(POPULATE).sort({ createdAt: -1 });
  res.json(withEmailMany(teachers));
});

// GET /api/teachers/:id
export const getTeacher = asyncHandler(async (req, res) => {
  const teacher = await Teacher.findById(req.params.id).populate(POPULATE);
  if (!teacher) throw ApiError.notFound("Teacher not found.");
  res.json(withEmail(teacher));
});

// POST /api/teachers (admin)
export const createTeacher = asyncHandler(async (req, res) => {
  const teacher = await Teacher.create(req.body);
  await logAction({ user: req.user, action: "Created teacher record", resource: teacher.employeeId });
  res.status(201).json(teacher);
});

// PUT /api/teachers/:id (admin)
export const updateTeacher = asyncHandler(async (req, res) => {
  const teacher = await Teacher.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!teacher) throw ApiError.notFound("Teacher not found.");
  await logAction({ user: req.user, action: "Updated teacher record", resource: teacher.employeeId });
  res.json(teacher);
});

// DELETE /api/teachers/:id (admin)
export const deleteTeacher = asyncHandler(async (req, res) => {
  const teacher = await Teacher.findByIdAndDelete(req.params.id);
  if (!teacher) throw ApiError.notFound("Teacher not found.");
  await logAction({ user: req.user, action: "Deleted teacher record", resource: teacher.employeeId });
  res.json({ success: true });
});

// GET /api/teachers/:id/classes
export const getTeacherClasses = asyncHandler(async (req, res) => {
  const classes = await Class.find({ teacher: req.params.id }).populate("department");
  res.json(classes);
});

// GET /api/teachers/:id/students  — full roster across the teacher's classes
export const getTeacherStudents = asyncHandler(async (req, res) => {
  const teacher = await Teacher.findById(req.params.id);
  if (!teacher) throw ApiError.notFound("Teacher not found.");
  const students = await Student.find({ class: { $in: teacher.classes } }).populate(["department", "class", { path: "user", select: "email" }]);
  res.json(withEmailMany(students));
});

// POST /api/teachers/attendance  { classId, subjectId, date, records: [{studentId, status}] }
export const submitAttendance = asyncHandler(async (req, res) => {
  const { classId, subjectId, date, records } = req.body;
  if (!classId || !subjectId || !date || !Array.isArray(records)) {
    throw ApiError.badRequest("classId, subjectId, date, and records are required.");
  }

  const day = new Date(date);
  const ops = records.map(({ studentId, status }) => ({
    updateOne: {
      filter: { student: studentId, subject: subjectId, date: day },
      update: { $set: { class: classId, status } },
      upsert: true,
    },
  }));
  if (ops.length) await Attendance.bulkWrite(ops);

  // Refresh each student's cached overall attendance percentage.
  for (const { studentId } of records) {
    const all = await Attendance.find({ student: studentId, status: { $ne: "holiday" } });
    const present = all.filter((a) => a.status === "present" || a.status === "late").length;
    const pct = all.length ? Math.round((present / all.length) * 100) : 100;
    await Student.findByIdAndUpdate(studentId, { attendance: pct });
  }

  await logAction({ user: req.user, action: "Submitted attendance", resource: `${records.length} students` });
  res.json({ success: true, saved: records.length });
});

// POST /api/teachers/grades  { classId, subjectId, assessment, records: [{studentId, marks}] }
export const submitGrades = asyncHandler(async (req, res) => {
  const { classId, subjectId, assessment = "Final Result", records } = req.body;
  if (!classId || !subjectId || !Array.isArray(records)) {
    throw ApiError.badRequest("classId, subjectId, and records are required.");
  }

  const gradeFor = (marks) => (marks >= 90 ? "A" : marks >= 80 ? "B+" : marks >= 70 ? "B" : marks >= 60 ? "C" : "D");

  const ops = records.map(({ studentId, marks }) => ({
    updateOne: {
      filter: { student: studentId, subject: subjectId, assessment },
      update: { $set: { class: classId, total: marks, grade: gradeFor(marks), gpa: Number((marks / 25).toFixed(2)) } },
      upsert: true,
    },
  }));
  if (ops.length) await Grade.bulkWrite(ops);

  // Refresh each student's cached GPA (average across their recorded grades).
  for (const { studentId } of records) {
    const grades = await Grade.find({ student: studentId });
    const avgGpa = grades.length ? grades.reduce((a, g) => a + (g.gpa || 0), 0) / grades.length : 0;
    await Student.findByIdAndUpdate(studentId, { gpa: Number(avgGpa.toFixed(2)) });
  }

  await logAction({ user: req.user, action: "Submitted grades", resource: `${assessment} · ${records.length} students` });
  res.json({ success: true, saved: records.length });
});
