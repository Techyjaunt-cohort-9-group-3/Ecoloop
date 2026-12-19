import { Router } from "express";
import {
  getAdminCollections,
  getAdminListings,
  getAdminOverview,
  getAdminRewards,
  getAdminUsers,
  moderateListing,
  updateUserStatus,
} from "../controllers/adminController.js";
import { protect, requireRole } from "../middleware/auth.js";

const router = Router();

router.use(protect, requireRole("admin"));

router.get("/overview", getAdminOverview);
router.get("/users", getAdminUsers);
router.patch("/users/:id/status", updateUserStatus);
router.get("/listings", getAdminListings);
router.patch("/listings/:id/flag", moderateListing);
router.get("/collections", getAdminCollections);
router.get("/rewards", getAdminRewards);

export default router;
