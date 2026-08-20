import { Router } from "express";
import * as ctrl from "../controllers/courseController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

router.get("/", ctrl.listCourses);
router.post("/", requireRole("admin"), ctrl.createCourse);
router.get("/:id", ctrl.getCourse);
router.put("/:id", requireRole("admin"), ctrl.updateCourse);
router.delete("/:id", requireRole("admin"), ctrl.deleteCourse);

export default router;
