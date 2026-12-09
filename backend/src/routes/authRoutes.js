import { Router } from "express";
import {
  getMe,
  login,
  logout,
  register,
  selectRole,
  updateProfile,
} from "../controllers/authController.js";
import { protect } from "../middleware/auth.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.post("/logout", protect, logout);
router.get("/me", protect, getMe);
router.patch("/role", protect, selectRole);
router.patch("/profile", protect, updateProfile);

export default router;
