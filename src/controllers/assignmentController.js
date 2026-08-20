import { Assignment } from "../models/Assignment.js";
import { Submission } from "../models/Submission.js";
import { Student } from "../models/Student.js";
import { Teacher } from "../models/Teacher.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { logAction } from "../utils/audit.js";

const POPULATE = ["subject", "class", "teacher"];

// GET /api/assignments?classId=&teacherId=
export const listAssignments = asyncHandler(async (req, res) => {
  const { classId, teacherId } = req.query;
  const filter = {};
  if (classId) filter.class = classId;
  if (teacherId) filter.teacher = teacherId;

  // Students only see assignments for their own class.
  if (req.user.role === "student") {
    const student = await Student.findOne({ user: req.user._id });
    filter.class = student.class;
  }
  // Teachers default to their own assignments unless targeting a specific class they own.
  if (req.user.role === "teacher" && !teacherId) {
    const teacher = await Teacher.findOne({ user: req.user._id });
    filter.teacher = teacher._id;
  }

  const assignments = await Assignment.find(filter).populate(POPULATE).sort({ dueDate: 1 });

  if (req.user.role === "student") {
    const student = await Student.findOne({ user: req.user._id });
    const submissions = await Submission.find({ student: student._id, assignment: { $in: assignments.map((a) => a._id) } });
    return res.json(assignments.map((a) => ({
      ...a.toObject(),
      submission: submissions.find((s) => s.assignment.toString() === a._id.toString()) || null,
    })));
  }

  res.json(assignments);
});

// GET /api/assignments/:id
export const getAssignment = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findById(req.params.id).populate(POPULATE);
  if (!assignment) throw ApiError.notFound("Assignment not found.");
  res.json(assignment);
});

// POST /api/assignments (teacher/admin)
export const createAssignment = asyncHandler(async (req, res) => {
  let teacherId = req.body.teacher;
  if (req.user.role === "teacher") {
    const teacher = await Teacher.findOne({ user: req.user._id });
    teacherId = teacher._id;
  }
  const assignment = await Assignment.create({ ...req.body, teacher: teacherId });
  await logAction({ user: req.user, action: "Created assignment", resource: assignment.title });
  res.status(201).json(assignment);
});

// PUT /api/assignments/:id
export const updateAssignment = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!assignment) throw ApiError.notFound("Assignment not found.");
  await logAction({ user: req.user, action: "Updated assignment", resource: assignment.title });
  res.json(assignment);
});

// DELETE /api/assignments/:id
export const deleteAssignment = asyncHandler(async (req, res) => {
  const assignment = await Assignment.findByIdAndDelete(req.params.id);
  if (!assignment) throw ApiError.notFound("Assignment not found.");
  await Submission.deleteMany({ assignment: assignment._id });
  await logAction({ user: req.user, action: "Deleted assignment", resource: assignment.title });
  res.json({ success: true });
});

// GET /api/assignments/:id/submissions (teacher/admin)
export const getSubmissions = asyncHandler(async (req, res) => {
  const submissions = await Submission.find({ assignment: req.params.id }).populate("student");
  res.json(submissions);
});

// POST /api/assignments/:id/submit (student)
export const submitAssignment = asyncHandler(async (req, res) => {
  const student = await Student.findOne({ user: req.user._id });
  if (!student) throw ApiError.forbidden();

  const assignment = await Assignment.findById(req.params.id);
  if (!assignment) throw ApiError.notFound("Assignment not found.");

  const isLate = new Date() > assignment.dueDate;
  const submission = await Submission.findOneAndUpdate(
    { assignment: assignment._id, student: student._id },
    { submittedAt: new Date(), fileName: req.body.fileName || "submission.pdf", status: isLate ? "late" : "submitted" },
    { new: true, upsert: true }
  );

  await logAction({ user: req.user, action: "Submitted assignment", resource: assignment.title });
  res.json(submission);
});

// PUT /api/assignments/submissions/:submissionId/grade (teacher/admin)  { marks, feedback }
export const gradeSubmission = asyncHandler(async (req, res) => {
  const { marks, feedback } = req.body;
  const submission = await Submission.findByIdAndUpdate(
    req.params.submissionId,
    { marks, feedback, status: "graded" },
    { new: true }
  );
  if (!submission) throw ApiError.notFound("Submission not found.");
  await logAction({ user: req.user, action: "Graded submission", resource: submission._id.toString() });
  res.json(submission);
});
