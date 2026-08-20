import crypto from "crypto";
import bcrypt from "bcryptjs";
import { v4 as uuidv4 } from "uuid";
import { User } from "../models/User.js";
import { Student } from "../models/Student.js";
import { Teacher } from "../models/Teacher.js";
import { Department } from "../models/Department.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { ApiError } from "../utils/ApiError.js";
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "../utils/jwt.js";
import { sendEmail, verificationEmail, passwordResetEmail } from "../utils/email.js";
import { logAction } from "../utils/audit.js";
import { env } from "../config/env.js";

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function newRefreshRecord() {
  return { jti: uuidv4(), expiresAt: new Date(Date.now() + REFRESH_TTL_MS) };
}

async function issueSession(user, userAgent) {
  const record = { ...newRefreshRecord(), userAgent };
  user.refreshTokens.push(record);
  await user.save();
  return {
    accessToken: signAccessToken(user),
    refreshToken: signRefreshToken(user, record.jti),
  };
}

// POST /api/auth/register
export const register = asyncHandler(async (req, res) => {
  const { firstName, lastName, email, idNumber, dob, department, phone, password, role } = req.body;

  if (!["student", "teacher"].includes(role)) {
    throw ApiError.badRequest("Public registration only supports the student and teacher roles.");
  }
  if (!firstName || !lastName || !email || !idNumber || !password) {
    throw ApiError.unprocessable("Please fill in all required fields.");
  }
  if (password.length < 8) {
    throw ApiError.unprocessable("Password must be at least 8 characters.");
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) throw ApiError.conflict("An account with this email already exists.");

  const passwordHash = await bcrypt.hash(password, 10);
  const verificationToken = crypto.randomBytes(32).toString("hex");

  const user = await User.create({
    name: `${firstName} ${lastName}`,
    email: email.toLowerCase(),
    passwordHash,
    role,
    isVerified: false,
    status: "pending_verification",
    verification: { token: verificationToken, expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) },
  });

  if (role === "student") {
    const count = await Student.countDocuments();
    await Student.create({
      user: user._id,
      studentId: idNumber,
      rollNo: `R-${100 + count}`,
      firstName, lastName, phone,
      dob: dob ? new Date(dob) : undefined,
      program: "Undeclared",
      section: "A",
      semester: 1,
    });
  } else {
    let dept = null;
    if (department) dept = await Department.findById(department).catch(() => null);
    await Teacher.create({
      user: user._id,
      employeeId: idNumber,
      firstName, lastName, phone,
      department: dept?._id,
      designation: "Lecturer",
    });
  }

  const { subject, text } = verificationEmail(verificationToken);
  await sendEmail({ to: user.email, subject, text });
  await logAction({ user, action: "Registered account", resource: user.email });

  res.status(201).json({ user: user.toSafeJSON() });
});

// POST /api/auth/login
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw ApiError.unprocessable("Email and password are required.");

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    await logAction({ user: null, action: "Failed login attempt", resource: email, status: "failed" });
    throw ApiError.unauthorized("Invalid email or password.");
  }
  if (user.status === "suspended") {
    throw ApiError.forbidden("Your account has been suspended. Please contact administration.");
  }

  const { accessToken, refreshToken } = await issueSession(user, req.headers["user-agent"]);
  await logAction({ user, action: "Logged in", resource: user.email });

  res.json({ accessToken, refreshToken, user: user.toSafeJSON() });
});

// POST /api/auth/logout
export const logout = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  if (refreshToken) {
    try {
      const payload = verifyRefreshToken(refreshToken);
      const user = await User.findById(payload.sub);
      if (user) {
        user.refreshTokens = user.refreshTokens.filter((t) => t.jti !== payload.jti);
        await user.save();
      }
    } catch {
      // Already invalid/expired — nothing to revoke.
    }
  }
  res.json({ success: true });
});

// POST /api/auth/refresh
export const refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) throw ApiError.unauthorized("Session expired.");

  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch {
    throw ApiError.unauthorized("Session expired.");
  }

  const user = await User.findById(payload.sub);
  const stillValid = user?.refreshTokens.some((t) => t.jti === payload.jti && t.expiresAt > new Date());
  if (!user || !stillValid) throw ApiError.unauthorized("Session expired.");

  res.json({ accessToken: signAccessToken(user) });
});

// POST /api/auth/verify-email
export const verifyEmail = asyncHandler(async (req, res) => {
  const { token } = req.body;
  if (!token) throw ApiError.badRequest("Missing verification token.");

  const user = await User.findOne({ "verification.token": token });
  if (!user || !user.verification?.expiresAt || user.verification.expiresAt < new Date()) {
    throw ApiError.badRequest("This verification link is invalid or has expired.");
  }

  user.isVerified = true;
  user.status = "active";
  user.verification = undefined;
  await user.save();
  await logAction({ user, action: "Verified email", resource: user.email });

  res.json({ verified: true });
});

// POST /api/auth/resend-verification
export const resendVerification = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email: (email || "").toLowerCase() });
  // Always return success shape to avoid leaking which emails are registered.
  if (user && !user.isVerified) {
    const token = crypto.randomBytes(32).toString("hex");
    user.verification = { token, expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) };
    await user.save();
    const { subject, text } = verificationEmail(token);
    await sendEmail({ to: user.email, subject, text });
  }
  res.json({ sent: true, email });
});

// POST /api/auth/forgot-password
export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email: (email || "").toLowerCase() });
  if (user) {
    const token = crypto.randomBytes(32).toString("hex");
    user.passwordReset = { token, expiresAt: new Date(Date.now() + 60 * 60 * 1000) };
    await user.save();
    const { subject, text } = passwordResetEmail(token);
    await sendEmail({ to: user.email, subject, text });
  }
  res.json({ sent: true, email });
});

// POST /api/auth/reset-password
export const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  if (!token) throw ApiError.badRequest("Missing or expired reset token.");
  if (!password || password.length < 8) throw ApiError.unprocessable("Password must be at least 8 characters.");

  const user = await User.findOne({ "passwordReset.token": token });
  if (!user || !user.passwordReset?.expiresAt || user.passwordReset.expiresAt < new Date()) {
    throw ApiError.badRequest("This reset link is invalid or has expired.");
  }

  user.passwordHash = await bcrypt.hash(password, 10);
  user.passwordReset = undefined;
  user.refreshTokens = []; // force re-login everywhere after a password reset
  await user.save();
  await logAction({ user, action: "Reset password", resource: user.email });

  res.json({ success: true });
});

// GET /api/auth/me
export const me = asyncHandler(async (req, res) => {
  res.json(req.user.toSafeJSON ? req.user.toSafeJSON() : req.user);
});
