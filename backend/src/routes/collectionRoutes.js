import { Router } from "express";
import {
  acceptListing,
  cancelCollection,
  getCollectionRequests,
  markCollected,
  markInProgress,
  verifyCollection,
} from "../controllers/collectionController.js";
import { protect, requireRole } from "../middleware/auth.js";

const router = Router();

router.use(protect);

router.get("/", getCollectionRequests);
router.post("/", requireRole("collector"), acceptListing);
router.patch("/:id/in-progress", requireRole("collector"), markInProgress);
router.patch("/:id/collect", requireRole("collector"), markCollected);
router.patch("/:id/verify", requireRole("supplier", "admin"), verifyCollection);
router.patch(
  "/:id/cancel",
  requireRole("collector", "supplier", "admin"),
  cancelCollection,
);

export default router;
