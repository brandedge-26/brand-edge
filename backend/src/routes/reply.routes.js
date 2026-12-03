import { Router } from "express";
import { getReplies, getUnreadReplyCount, markAllRepliesRead, updateReplyReadStatus } from "../controllers/reply.controller.js";
import { authenticate } from "../middlewares/authenticate.js";

const router = Router();

router.get("/", authenticate, getReplies);
router.get("/unread-count", authenticate, getUnreadReplyCount);
router.patch("/mark-all-read", authenticate, markAllRepliesRead);
router.patch("/:id", authenticate, updateReplyReadStatus);

export default router;
