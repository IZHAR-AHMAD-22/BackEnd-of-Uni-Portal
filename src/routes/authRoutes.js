import { Router } from "express";
import * as auth from "../controllers/authController.js";
import { requireAuth } from "../middleware/auth.js";
import { authLimiter } from "../middleware/rateLimit.js";

const router = Router();

router.post("/register", authLimiter, auth.register);
router.post("/login", authLimiter, auth.login);
router.post("/logout", auth.logout);
router.post("/refresh", auth.refresh);
router.post("/verify-email", auth.verifyEmail);
router.post("/resend-verification", authLimiter, auth.resendVerification);
router.post("/forgot-password", authLimiter, auth.forgotPassword);
router.post("/reset-password", authLimiter, auth.resetPassword);
router.get("/me", requireAuth, auth.me);

export default router;
