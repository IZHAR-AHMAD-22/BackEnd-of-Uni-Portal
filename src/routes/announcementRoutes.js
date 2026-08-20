import { Router } from "express";
import * as ctrl from "../controllers/announcementController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

router.get("/", ctrl.listAnnouncements);
router.post("/", requireRole("teacher", "admin"), ctrl.createAnnouncement);
router.delete("/:id", requireRole("admin"), ctrl.deleteAnnouncement);

export default router;
