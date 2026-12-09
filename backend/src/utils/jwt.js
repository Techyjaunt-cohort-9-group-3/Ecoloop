import jwt from "jsonwebtoken";
import { AppError } from "./AppError.js";

function getJwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new AppError("JWT_SECRET is not configured in backend/.env.", 500);
  }
  return secret;
}

/**
 * Sign a JWT for a user ID with standard or extended ("remember me") expiry.
 */
export function signToken(userId, rememberMe = false) {
  const expiresIn = rememberMe
    ? process.env.JWT_REMEMBER_EXPIRES_IN || "30d"
    : process.env.JWT_EXPIRES_IN || "7d";

  return jwt.sign({ id: userId }, getJwtSecret(), { expiresIn });
}

/**
 * Verify a bearer JWT and return its decoded payload.
 */
export function verifyToken(token) {
  return jwt.verify(token, getJwtSecret());
}

/**
 * Return public-safe user fields for API responses.
 */
export function sanitizeUser(user) {
  return {
    id: user._id,
    fullName: user.fullName,
    email: user.email,
    role: user.role,
    phone: user.phone,
    location: user.location,
    pointsBalance: user.pointsBalance,
    totalRecycledKg: user.totalRecycledKg,
    notificationsEnabled: user.notificationsEnabled,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}
