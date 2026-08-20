import { Router } from "express";
import * as ctrl from "../controllers/notificationController.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

router.get("/", ctrl.listNotifications);
router.put("/:id/read", ctrl.markRead);
router.put("/read-all", ctrl.markAllRead);

export default router;
