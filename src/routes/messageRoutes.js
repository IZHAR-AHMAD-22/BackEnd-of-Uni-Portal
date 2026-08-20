import { Router } from "express";
import * as ctrl from "../controllers/messageController.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();
router.use(requireAuth);

router.get("/conversations", ctrl.listConversations);
router.post("/conversations", ctrl.startConversation);
router.get("/conversations/:id", ctrl.getConversation);
router.post("/conversations/:id/messages", ctrl.sendMessage);

export default router;
