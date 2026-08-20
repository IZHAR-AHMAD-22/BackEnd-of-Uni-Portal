import { Router } from "express";
import * as ctrl from "../controllers/classController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

router.get("/", ctrl.listClasses);
router.post("/", requireRole("admin"), ctrl.createClass);
router.get("/:id", ctrl.getClass);
router.put("/:id", requireRole("admin"), ctrl.updateClass);
router.delete("/:id", requireRole("admin"), ctrl.deleteClass);
router.get("/:id/students", requireRole("teacher", "admin"), ctrl.getClassStudents);

export default router;
