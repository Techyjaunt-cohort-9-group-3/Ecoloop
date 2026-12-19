import { User } from "../models/User.js";
import { AppError } from "../utils/AppError.js";
import { verifyToken } from "../utils/jwt.js";

/**
 * Authenticate incoming requests using a Bearer JWT.
 */
export async function protect(req, _res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new AppError("Authentication required. Please log in.", 401);
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new AppError("Authentication token is missing.", 401);
  }

  const decoded = verifyToken(token);
  const user = await User.findById(decoded.id);
  if (!user) {
    throw new AppError("User belonging to this token no longer exists.", 401);
  }
  if (user.isActive === false) {
    throw new AppError(
      "This account has been deactivated. Contact an administrator.",
      403,
    );
  }

  req.user = user;
  next();
}

/**
 * Restrict route access to users with one of the specified roles.
 */
export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      throw new AppError("Authentication required.", 401);
    }
    if (!req.user.role) {
      throw new AppError(
        "Please select a role before accessing this workspace.",
        403,
      );
    }
    if (!allowedRoles.includes(req.user.role)) {
      throw new AppError(
        `Access denied. Allowed roles: ${allowedRoles.join(", ")}.`,
        403,
      );
    }
    next();
  };
}
