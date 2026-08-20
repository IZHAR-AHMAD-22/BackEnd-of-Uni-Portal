import rateLimit from "express-rate-limit";

// Applied to auth routes only — generous enough for normal use and testing,
// tight enough to blunt credential-stuffing / brute force attempts.
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 50,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many requests. Please wait a moment and try again.", status: 429 },
});
