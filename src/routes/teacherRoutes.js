import { Router } from "express";
import * as ctrl from "../controllers/teacherController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

router.get("/me", requireRole("teacher"), ctrl.getMe);
router.get("/", requireRole("admin"), ctrl.listTeachers);
router.post("/", requireRole("admin"), ctrl.createTeacher);
router.get("/:id", requireRole("teacher", "admin"), ctrl.getTeacher);
router.put("/:id", requireRole("admin"), ctrl.updateTeacher);
router.delete("/:id", requireRole("admin"), ctrl.deleteTeacher);

router.get("/:id/classes", requireRole("teacher", "admin"), ctrl.getTeacherClasses);
router.get("/:id/students", requireRole("teacher", "admin"), ctrl.getTeacherStudents);

router.post("/attendance", requireRole("teacher", "admin"), ctrl.submitAttendance);
router.post("/grades", requireRole("teacher", "admin"), ctrl.submitGrades);

export default router;
