import { Router } from "express";
import * as ctrl from "../controllers/complaintController.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

router.get("/", ctrl.listComplaints);
router.post("/", ctrl.submitComplaint);
router.put("/:id/status", requireRole("admin"), ctrl.updateComplaintStatus);

export default router;
