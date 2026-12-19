import { Router } from "express";
import {
  createListing,
  deleteListing,
  getListingById,
  getListings,
  getMyListings,
  updateListing,
} from "../controllers/listingController.js";
import { protect, requireRole } from "../middleware/auth.js";
import { uploadSingleImage } from "../middleware/upload.js";

const router = Router();

router.use(protect);

router.get("/my", requireRole("supplier"), getMyListings);
router.get("/", getListings);
router.post("/", requireRole("supplier"), uploadSingleImage, createListing);
router.get("/:id", getListingById);
router.patch("/:id", requireRole("supplier"), uploadSingleImage, updateListing);
router.delete("/:id", requireRole("supplier"), deleteListing);

export default router;
