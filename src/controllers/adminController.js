import { Student } from "../models/Student.js";
import { Teacher } from "../models/Teacher.js";
import { Class } from "../models/Class.js";
import { Subject } from "../models/Subject.js";
import { Complaint } from "../models/Complaint.js";
import { User } from "../models/User.js";
import { AuditLog } from "../models/AuditLog.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import bcrypt from "bcryptjs";
import { ApiError } from "../utils/ApiError.js";
import { logAction } from "../utils/audit.js";

// GET /api/admin/dashboard-stats
export const getDashboardStats = asyncHandler(async (req, res) => {
  const [studentCount, teacherCount, classCount, courseCount, activeStudents, pendingComplaints, students] = await Promise.all([
    Student.countDocuments(),
    Teacher.countDocuments(),
    Class.countDocuments(),
    Subject.countDocuments(),
    Student.countDocuments({ status: "active" }),
    Complaint.countDocuments({ status: { $nin: ["resolved", "closed"] } }),
    Student.find().select("attendance gpa"),
  ]);

  const avgAttendance = students.length ? Math.round(students.reduce((a, s) => a + s.attendance, 0) / students.length) : 0;
  const avgGpa = students.length ? (students.reduce((a, s) => a + s.gpa, 0) / students.length).toFixed(2) : "0.00";

  res.json({
    students: studentCount,
    teachers: teacherCount,
    classes: classCount,
    courses: courseCount,
    activeUsers: activeStudents + teacherCount,
    avgAttendance,
    avgGpa,
    pendingComplaints,
  });
});

// GET /api/admin/users?role=&search=
export const listUsers = asyncHandler(async (req, res) => {
  const { role, search } = req.query;
  const filter = {};
  if (role) filter.role = role;
  if (search) filter.name = new RegExp(search, "i");
  const users = await User.find(filter).select("-passwordHash -refreshTokens").sort({ createdAt: -1 });
  res.json(users);
});

// POST /api/admin/users  — admin-created account (e.g. another admin), pre-verified
export const createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password || !role) throw ApiError.unprocessable("All fields are required.");

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) throw ApiError.conflict("An account with this email already exists.");

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email: email.toLowerCase(), passwordHash, role, isVerified: true, status: "active" });

  await logAction({ user: req.user, action: "Created user account", resource: user.email });
  res.status(201).json(user.toSafeJSON());
});

// PUT /api/admin/users/:id/status  { status }
export const updateUserStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const valid = ["active", "inactive", "suspended", "pending_verification"];
  if (!valid.includes(status)) throw ApiError.badRequest("Invalid status.");

  const user = await User.findByIdAndUpdate(req.params.id, { status }, { new: true }).select("-passwordHash -refreshTokens");
  if (!user) throw ApiError.notFound("User not found.");

  await logAction({ user: req.user, action: "Updated user status", resource: `${user.email} → ${status}` });
  res.json(user);
});

// GET /api/admin/audit-logs
export const getAuditLogs = asyncHandler(async (req, res) => {
  const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(200);
  res.json(logs);
});
