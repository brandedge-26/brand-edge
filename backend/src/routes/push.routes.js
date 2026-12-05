import { Router } from "express";
import { subscribe, unsubscribe, checkOverdueAndNotify } from "../controllers/push.controller.js";
import { authenticate } from "../middlewares/authenticate.js";

const router = Router();

router.post("/subscribe", authenticate, subscribe);
router.delete("/subscribe", authenticate, unsubscribe);
router.post("/check-overdue", checkOverdueAndNotify);

export default router;
