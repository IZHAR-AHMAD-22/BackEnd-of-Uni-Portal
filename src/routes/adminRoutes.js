import { Router } from "express";
import * as ctrl from "../controllers/adminController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth, requireRole("admin"));

router.get("/dashboard-stats", ctrl.getDashboardStats);
router.get("/users", ctrl.listUsers);
router.post("/users", ctrl.createUser);
router.put("/users/:id/status", ctrl.updateUserStatus);
router.get("/audit-logs", ctrl.getAuditLogs);

export default router;
