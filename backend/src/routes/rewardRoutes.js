import { Router } from "express";
import { getRewards, redeemReward } from "../controllers/rewardController.js";
import { protect, requireRole } from "../middleware/auth.js";

const router = Router();

router.use(protect, requireRole("supplier"));

router.get("/", getRewards);
router.post("/redeem", redeemReward);

export default router;
