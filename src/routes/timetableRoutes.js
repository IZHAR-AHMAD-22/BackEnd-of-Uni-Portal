import { Router } from "express";
import * as ctrl from "../controllers/timetableController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

router.get("/:classId", ctrl.getClassTimetable);
router.post("/", requireRole("admin"), ctrl.createEntry);
router.put("/:id", requireRole("admin"), ctrl.updateEntry);
router.delete("/:id", requireRole("admin"), ctrl.deleteEntry);

export default router;
