import { Router } from "express";
import * as ctrl from "../controllers/calendarController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

router.get("/", ctrl.listCalendar);
router.post("/", requireRole("admin"), ctrl.createCalendarEvent);

export default router;
