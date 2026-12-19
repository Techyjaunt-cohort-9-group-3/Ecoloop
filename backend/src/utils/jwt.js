import crypto from "node:crypto";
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
    ? process.env.JWT_REMEMBER_EXPIRES_IN || "7d"
    : process.env.JWT_EXPIRES_IN || "1h";

  return jwt.sign({ id: userId }, getJwtSecret(), { expiresIn });
}

/**
 * Verify a bearer JWT and return its decoded payload.
 */
export function verifyToken(token) {
  return jwt.verify(token, getJwtSecret());
}

/**
 * Sign a short-lived CSRF state token for OAuth redirects.
 */
export function signOAuthState(provider) {
  return jwt.sign(
    { provider, nonce: crypto.randomBytes(16).toString("hex") },
    getJwtSecret(),
    { expiresIn: "10m" },
  );
}

/**
 * Verify an OAuth CSRF state token and ensure it matches the expected provider.
 */
export function verifyOAuthState(state, expectedProvider) {
  if (!state) {
    throw new AppError("Missing OAuth state parameter.", 400);
  }
  const decoded = jwt.verify(state, getJwtSecret());
  if (decoded.provider !== expectedProvider) {
    throw new AppError("Invalid OAuth state parameter.", 400);
  }
  return decoded;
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
    authProviders: user.authProviders,
    phone: user.phone,
    location: user.location,
    pointsBalance: user.pointsBalance,
    totalRecycledKg: user.totalRecycledKg,
    notificationsEnabled: user.notificationsEnabled,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}
