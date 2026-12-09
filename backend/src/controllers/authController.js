import { PUBLIC_ROLES } from "../constants/materials.js";
import { User } from "../models/User.js";
import { AppError } from "../utils/AppError.js";
import { sanitizeUser, signToken } from "../utils/jwt.js";

/**
 * POST /api/v1/auth/register
 */
export async function register(req, res) {
  const { fullName, email, password, role, rememberMe } = req.body;

  if (!fullName || !email || !password) {
    throw new AppError(
      "fullName, email, and password are required.",
      400,
    );
  }

  if (role && !PUBLIC_ROLES.includes(role)) {
    throw new AppError(
      `Invalid role. Allowed roles: ${PUBLIC_ROLES.join(", ")}.`,
      400,
    );
  }

  const normalizedEmail = email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError("An account with this email already exists.", 409);
  }

  const user = await User.create({
    fullName,
    email: normalizedEmail,
    password,
    role: role || null,
  });

  const token = signToken(user._id, Boolean(rememberMe));
  res.status(201).json({
    success: true,
    token,
    user: sanitizeUser(user),
  });
}

/**
 * POST /api/v1/auth/login
 */
export async function login(req, res) {
  const { email, password, rememberMe } = req.body;

  if (!email || !password) {
    throw new AppError("Email and password are required.", 400);
  }

  const user = await User.findOne({
    email: email.trim().toLowerCase(),
  }).select("+password");

  if (!user || !(await user.comparePassword(password))) {
    throw new AppError("Invalid email or password.", 401);
  }
  if (user.isActive === false) {
    throw new AppError(
      "This account has been deactivated. Contact an administrator.",
      403,
    );
  }

  const token = signToken(user._id, Boolean(rememberMe));
  res.json({
    success: true,
    token,
    user: sanitizeUser(user),
  });
}

/**
 * GET /api/v1/auth/me
 */
export async function getMe(req, res) {
  res.json({
    success: true,
    user: sanitizeUser(req.user),
  });
}

/**
 * PATCH /api/v1/auth/role
 */
export async function selectRole(req, res) {
  const { role } = req.body;
  if (!role || !PUBLIC_ROLES.includes(role)) {
    throw new AppError(
      `Invalid role. Choose one of: ${PUBLIC_ROLES.join(", ")}.`,
      400,
    );
  }

  req.user.role = role;
  await req.user.save();

  res.json({
    success: true,
    user: sanitizeUser(req.user),
  });
}

/**
 * PATCH /api/v1/auth/profile
 */
export async function updateProfile(req, res) {
  const { fullName, phone, location, notificationsEnabled } = req.body;

  if (fullName !== undefined) req.user.fullName = fullName;
  if (phone !== undefined) req.user.phone = phone;
  if (location !== undefined) req.user.location = location;
  if (typeof notificationsEnabled === "boolean") {
    req.user.notificationsEnabled = notificationsEnabled;
  }

  await req.user.save();

  res.json({
    success: true,
    user: sanitizeUser(req.user),
  });
}

/**
 * POST /api/v1/auth/logout
 */
export async function logout(_req, res) {
  res.json({
    success: true,
    message: "Logged out successfully.",
  });
}
