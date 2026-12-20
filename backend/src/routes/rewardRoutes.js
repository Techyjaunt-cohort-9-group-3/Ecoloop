import { Router } from "express";
import { getRewards, redeemReward } from "../controllers/rewardController.js";
import { protect, requireRole } from "../middleware/auth.js";

const router = Router();

// Suppliers earn points when collections are verified. Collectors can view
// their balance and redeem too; no rule awards them points yet.
router.use(protect, requireRole("supplier", "collector"));

router.get("/", getRewards);
router.post("/redeem", redeemReward);

export default router;
