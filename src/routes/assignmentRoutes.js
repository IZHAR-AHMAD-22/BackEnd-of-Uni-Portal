import { Router } from "express";
import * as ctrl from "../controllers/assignmentController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

router.get("/", ctrl.listAssignments);
router.post("/", requireRole("teacher", "admin"), ctrl.createAssignment);
router.get("/:id", ctrl.getAssignment);
router.put("/:id", requireRole("teacher", "admin"), ctrl.updateAssignment);
router.delete("/:id", requireRole("teacher", "admin"), ctrl.deleteAssignment);

router.get("/:id/submissions", requireRole("teacher", "admin"), ctrl.getSubmissions);
router.post("/:id/submit", requireRole("student"), ctrl.submitAssignment);
router.put("/submissions/:submissionId/grade", requireRole("teacher", "admin"), ctrl.gradeSubmission);

export default router;
