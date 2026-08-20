import { Router } from "express";
import * as ctrl from "../controllers/eventController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

router.get("/", ctrl.listEvents);
router.post("/", requireRole("admin"), ctrl.createEvent);

export default router;
