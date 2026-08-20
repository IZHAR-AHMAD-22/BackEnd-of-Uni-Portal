import { verifyAccessToken } from "../utils/jwt.js";
import { ApiError } from "../utils/ApiError.js";
import { User } from "../models/User.js";
import { asyncHandler } from "../utils/asyncHandler.js";

// Verifies the Bearer access token and attaches req.user (lean, no password).
export const requireAuth = asyncHandler(async (req, res, next) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) throw ApiError.unauthorized();

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch {
    throw ApiError.unauthorized();
  }

  const user = await User.findById(payload.sub).select("-passwordHash -refreshTokens");
  if (!user) throw ApiError.unauthorized();
  if (user.status === "suspended") throw ApiError.forbidden("Your account has been suspended. Please contact administration.");

  req.user = user;
  next();
});

// Usage: requireRole("admin") or requireRole("teacher", "admin")
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(ApiError.unauthorized());
    if (!roles.includes(req.user.role)) return next(ApiError.forbidden());
    next();
  };
}

// Allows a student/teacher to act on their own resource, OR an admin to act on anyone's.
export function requireSelfOrRole(paramName, ...roles) {
  return (req, res, next) => {
    if (!req.user) return next(ApiError.unauthorized());
    const isSelf = req.params[paramName] === req.user._id.toString();
    if (isSelf || roles.includes(req.user.role)) return next();
    return next(ApiError.forbidden());
  };
}
