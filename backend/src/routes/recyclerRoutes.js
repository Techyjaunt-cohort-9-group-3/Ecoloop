import { Router } from "express";
import {
  expressInterest,
  getInterests,
  getVerifiedBatches,
  updateInterest,
} from "../controllers/recyclerController.js";
import { protect, requireRole } from "../middleware/auth.js";

const router = Router();

router.use(protect);

router.get("/batches", requireRole("recycler", "admin"), getVerifiedBatches);
router.get("/interests", requireRole("recycler", "admin"), getInterests);
router.post("/interests", requireRole("recycler"), expressInterest);
router.patch("/interests/:id", requireRole("recycler", "admin"), updateInterest);

export default router;
