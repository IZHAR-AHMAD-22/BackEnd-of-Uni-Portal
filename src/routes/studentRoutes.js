import { Router } from "express";
import * as ctrl from "../controllers/studentController.js";
import { requireAuth, requireRole, requireSelfOrRole } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

router.get("/me", requireRole("student"), ctrl.getMe);
router.get("/", requireRole("teacher", "admin"), ctrl.listStudents);
router.post("/", requireRole("admin"), ctrl.createStudent);
router.get("/:id", requireRole("student", "teacher", "admin"), ctrl.getStudent);
router.put("/:id", requireRole("admin"), ctrl.updateStudent);
router.delete("/:id", requireRole("admin"), ctrl.deleteStudent);

router.get("/:id/transcript", ctrl.getTranscript);
router.get("/:id/grades", ctrl.getGrades);
router.get("/:id/attendance", ctrl.getAttendance);
router.get("/:id/assignments", ctrl.getStudentAssignments);

export default router;
