import { Router } from "express";
import {
  changePassword,
  forgotPassword,
  getMe,
  googleOAuthCallback,
  googleTokenAuth,
  login,
  logout,
  register,
  resetPassword,
  selectRole,
  startGoogleOAuth,
  updateProfile,
} from "../controllers/authController.js";
import { protect } from "../middleware/auth.js";

const router = Router();

router.post("/register", register);
router.post("/login", login);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);
router.get("/oauth/google", startGoogleOAuth);
router.get("/oauth/google/callback", googleOAuthCallback);
router.post("/oauth/google", googleTokenAuth);
router.post("/logout", protect, logout);
router.get("/me", protect, getMe);
router.patch("/role", protect, selectRole);
router.patch("/profile", protect, updateProfile);
router.patch("/password", protect, changePassword);

export default router;
