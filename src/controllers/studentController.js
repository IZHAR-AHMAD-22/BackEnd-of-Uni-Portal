import { Student } from "../models/Student.js";
import { Grade } from "../models/Grade.js";
import { Attendance } from "../models/Attendance.js";
import { Assignment } from "../models/Assignment.js";
import { Submission } from "../models/Submission.js";
import { Teacher } from "../models/Teacher.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { paginate, paginatedResult } from "../utils/pagination.js";
import { logAction } from "../utils/audit.js";
import { withEmail, withEmailMany } from "../utils/serialize.js";

const POPULATE = ["department", "class", { path: "user", select: "email" }];

// A student may only read their own sub-resources; teachers/admins may read any.
// (Mirrors the frontend's ProtectedRoute philosophy: UI hiding isn't security —
// this is the actual enforcement point.)
async function assertCanAccessStudent(req, studentId) {
  if (req.user.role !== "student") return;
  const student = await Student.findById(studentId).select("user");
  if (!student || student.user.toString() !== req.user._id.toString()) {
    throw ApiError.forbidden();
  }
}

// GET /api/students/me
export const getMe = asyncHandler(async (req, res) => {
  const student = await Student.findOne({ user: req.user._id }).populate(POPULATE);
  if (!student) throw ApiError.notFound("Student profile not found.");
  res.json(withEmail(student));
});

// GET /api/students?search=&classId=&status=&page=&limit=
export const listStudents = asyncHandler(async (req, res) => {
  const { search, classId, status } = req.query;
  const { page, limit, skip } = paginate(req.query);

  // Teachers may only browse students within their own classes.
  const filter = {};
  if (req.user.role === "teacher") {
    const teacher = await Teacher.findOne({ user: req.user._id });
    const allowed = (teacher?.classes || []).map(String);
    if (classId) {
      if (!allowed.includes(classId)) throw ApiError.forbidden();
      filter.class = classId;
    } else {
      filter.class = { $in: allowed };
    }
  } else if (classId) {
    filter.class = classId;
  }
  if (status) filter.status = status;
  if (search) {
    filter.$or = [
      { firstName: new RegExp(search, "i") },
      { lastName: new RegExp(search, "i") },
      { studentId: new RegExp(search, "i") },
      { rollNo: new RegExp(search, "i") },
    ];
  }

  const [data, total] = await Promise.all([
    Student.find(filter).populate(POPULATE).skip(skip).limit(limit).sort({ createdAt: -1 }),
    Student.countDocuments(filter),
  ]);

  res.json(paginatedResult({ data: withEmailMany(data), total, page, limit }));
});

// GET /api/students/:id
export const getStudent = asyncHandler(async (req, res) => {
  await assertCanAccessStudent(req, req.params.id);
  const student = await Student.findById(req.params.id).populate(POPULATE);
  if (!student) throw ApiError.notFound("Student not found.");
  res.json(withEmail(student));
});

// POST /api/students (admin)
export const createStudent = asyncHandler(async (req, res) => {
  const student = await Student.create(req.body);
  await logAction({ user: req.user, action: "Created student record", resource: student.studentId });
  res.status(201).json(student);
});

// PUT /api/students/:id (admin)
export const updateStudent = asyncHandler(async (req, res) => {
  const student = await Student.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!student) throw ApiError.notFound("Student not found.");
  await logAction({ user: req.user, action: "Updated student record", resource: student.studentId });
  res.json(student);
});

// DELETE /api/students/:id (admin)
export const deleteStudent = asyncHandler(async (req, res) => {
  const student = await Student.findByIdAndDelete(req.params.id);
  if (!student) throw ApiError.notFound("Student not found.");
  await logAction({ user: req.user, action: "Deleted student record", resource: student.studentId });
  res.json({ success: true });
});

// GET /api/students/:id/transcript
export const getTranscript = asyncHandler(async (req, res) => {
  await assertCanAccessStudent(req, req.params.id);
  const grades = await Grade.find({ student: req.params.id }).populate("subject");
  res.json(grades);
});

// GET /api/students/:id/grades  (alias of transcript, kept separate for the frontend's mental model)
export const getGrades = getTranscript;

// GET /api/students/:id/attendance
export const getAttendance = asyncHandler(async (req, res) => {
  await assertCanAccessStudent(req, req.params.id);
  const records = await Attendance.find({ student: req.params.id }).populate("subject").sort({ date: 1 });

  const bySubject = {};
  for (const r of records) {
    const key = r.subject._id.toString();
    bySubject[key] ??= { subjectId: key, present: 0, total: 0 };
    if (r.status !== "holiday") bySubject[key].total += 1;
    if (r.status === "present" || r.status === "late") bySubject[key].present += 1;
  }
  const summary = Object.values(bySubject).map((s) => ({
    subjectId: s.subjectId,
    percentage: s.total ? Math.round((s.present / s.total) * 100) : 100,
  }));

  res.json({
    bySubject: summary,
    calendar: records.map((r) => ({ date: r.date.toISOString().slice(0, 10), status: r.status })),
  });
});

// GET /api/students/:id/assignments?classId=
export const getStudentAssignments = asyncHandler(async (req, res) => {
  await assertCanAccessStudent(req, req.params.id);
  const { classId } = req.query;
  if (!classId) throw ApiError.badRequest("classId is required.");

  const assignments = await Assignment.find({ class: classId }).populate(["subject", "teacher"]);
  const submissions = await Submission.find({ student: req.params.id, assignment: { $in: assignments.map((a) => a._id) } });

  const withSubmission = assignments.map((a) => ({
    ...a.toObject(),
    submission: submissions.find((s) => s.assignment.toString() === a._id.toString()) || null,
  }));

  res.json(withSubmission);
});
