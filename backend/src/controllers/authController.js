import crypto from "node:crypto";
import { OAuth2Client } from "google-auth-library";
import { PUBLIC_ROLES } from "../constants/materials.js";
import { User } from "../models/User.js";
import { AppError } from "../utils/AppError.js";
import { sendPasswordResetEmail } from "../utils/email.js";
import {
  sanitizeUser,
  signOAuthState,
  signToken,
  verifyOAuthState,
} from "../utils/jwt.js";

const RESET_TOKEN_TTL_MS = 15 * 60 * 1000;
const GENERIC_RESET_MESSAGE =
  "If an account with that email exists, a reset link has been sent.";

function getPrimaryClientUrl() {
  const raw = process.env.CLIENT_URL || "http://localhost:5173";
  return (
    raw
      .split(",")
      .map((origin) => origin.trim())
      .find(Boolean) || "http://localhost:5173"
  ).replace(/\/+$/, "");
}

function getGoogleOAuthClient({ requireClientSecret = true } = {}) {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri =
    process.env.GOOGLE_REDIRECT_URI ||
    `${(process.env.BACKEND_URL || "http://localhost:3000").replace(/\/+$/, "")}/api/v1/auth/oauth/google/callback`;

  if (!clientId || (requireClientSecret && !clientSecret)) {
    throw new AppError(
      "Google OAuth is not configured in backend/.env.",
      500,
    );
  }

  return {
    client: new OAuth2Client(clientId, clientSecret, redirectUri),
    clientId,
  };
}

async function upsertGoogleUser(payload) {
  const googleId = payload?.sub;
  const email = payload?.email?.trim().toLowerCase();
  const emailVerified = payload?.email_verified === true;
  const fullName = payload?.name?.trim();

  if (!googleId || !email) {
    throw new AppError(
      "Google account did not provide an email address.",
      400,
    );
  }
  if (!emailVerified) {
    throw new AppError("Google email address is not verified.", 400);
  }

  let user = await User.findOne({ googleId });

  if (!user) {
    user = await User.findOne({ email });

    if (user) {
      user.googleId = googleId;
      if (!user.authProviders.includes("google")) {
        user.authProviders.push("google");
      }
      await user.save();
    } else {
      user = await User.create({
        fullName: fullName || email.split("@")[0],
        email,
        googleId,
        authProviders: ["google"],
        role: null,
      });
    }
  }

  if (user.isActive === false) {
    throw new AppError(
      "This account has been deactivated. Contact an administrator.",
      403,
    );
  }

  return user;
}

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

  if (user && !user.password) {
    throw new AppError(
      "This account uses Google Sign-In. Please continue with Google or reset your password.",
      400,
    );
  }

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
 * POST /api/v1/auth/forgot-password
 */
export async function forgotPassword(req, res) {
  const { email } = req.body;
  if (!email || !String(email).trim()) {
    throw new AppError("Email address is required.", 400);
  }

  const user = await User.findOne({
    email: String(email).trim().toLowerCase(),
  });

  if (!user || user.isActive === false) {
    return res.json({
      success: true,
      message: GENERIC_RESET_MESSAGE,
    });
  }

  const rawToken = crypto.randomBytes(32).toString("hex");
  user.resetPasswordToken = crypto
    .createHash("sha256")
    .update(rawToken)
    .digest("hex");
  user.resetPasswordExpires = new Date(Date.now() + RESET_TOKEN_TTL_MS);
  await user.save({ validateBeforeSave: false });

  const resetUrl = `${getPrimaryClientUrl()}/reset-password?token=${rawToken}`;

  try {
    await sendPasswordResetEmail({
      to: user.email,
      fullName: user.fullName,
      resetUrl,
    });
  } catch (err) {
    user.resetPasswordToken = null;
    user.resetPasswordExpires = null;
    await user.save({ validateBeforeSave: false });

    if (err instanceof AppError) {
      throw err;
    }
    throw new AppError(
      "Could not send password reset email. Please try again later.",
      500,
    );
  }

  return res.json({
    success: true,
    message: GENERIC_RESET_MESSAGE,
  });
}

/**
 * POST /api/v1/auth/reset-password
 */
export async function resetPassword(req, res) {
  const token = req.body.token || req.params.token;
  const { password } = req.body;

  if (!token || typeof token !== "string") {
    throw new AppError("Password reset token is required.", 400);
  }
  if (!password || typeof password !== "string" || password.length < 6) {
    throw new AppError("Password must be at least 6 characters.", 400);
  }

  const hashedToken = crypto
    .createHash("sha256")
    .update(token.trim())
    .digest("hex");

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: new Date() },
  }).select("+password");

  if (!user) {
    throw new AppError("Reset token is invalid or has expired.", 400);
  }
  if (user.isActive === false) {
    throw new AppError(
      "This account has been deactivated. Contact an administrator.",
      403,
    );
  }

  user.password = password;
  user.resetPasswordToken = null;
  user.resetPasswordExpires = null;
  if (!user.authProviders.includes("local")) {
    user.authProviders.push("local");
  }
  await user.save();

  res.json({
    success: true,
    message: "Password has been reset successfully.",
  });
}

/**
 * GET /api/v1/auth/oauth/google
 */
export async function startGoogleOAuth(_req, res) {
  const { client } = getGoogleOAuthClient();
  const state = signOAuthState("google");

  const authUrl = client.generateAuthUrl({
    access_type: "online",
    scope: ["openid", "email", "profile"],
    prompt: "select_account",
    state,
  });

  res.redirect(authUrl);
}

/**
 * GET /api/v1/auth/oauth/google/callback
 */
export async function googleOAuthCallback(req, res) {
  const clientUrl = getPrimaryClientUrl();

  try {
    const { code, state, error } = req.query;
    if (error) {
      throw new AppError(`Google sign-in was cancelled (${error}).`, 400);
    }
    if (!code || typeof code !== "string") {
      throw new AppError("Missing Google authorization code.", 400);
    }

    verifyOAuthState(typeof state === "string" ? state : "", "google");

    const { client, clientId } = getGoogleOAuthClient();
    const { tokens } = await client.getToken(code);
    if (!tokens?.id_token) {
      throw new AppError("Google did not return an ID token.", 400);
    }

    const ticket = await client.verifyIdToken({
      idToken: tokens.id_token,
      audience: clientId,
    });

    const user = await upsertGoogleUser(ticket.getPayload());
    const token = signToken(user._id, true);

    return res.redirect(`${clientUrl}/auth/callback#token=${token}`);
  } catch (err) {
    const message = encodeURIComponent(
      err.message || "Google authentication failed.",
    );
    return res.redirect(`${clientUrl}/auth?error=${message}`);
  }
}

/**
 * POST /api/v1/auth/oauth/google
 * Verify a Google ID token sent directly by a client SDK.
 */
export async function googleTokenAuth(req, res) {
  const idToken = req.body.idToken || req.body.credential;
  if (!idToken || typeof idToken !== "string") {
    throw new AppError("Google idToken is required.", 400);
  }

  const { client, clientId } = getGoogleOAuthClient({
    requireClientSecret: false,
  });
  const ticket = await client.verifyIdToken({
    idToken,
    audience: clientId,
  });

  const user = await upsertGoogleUser(ticket.getPayload());
  const token = signToken(user._id, Boolean(req.body.rememberMe));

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
 * PATCH /api/v1/auth/password
 * Change the signed-in user's password. Accounts that already have a password
 * must confirm it; Google-only accounts can set a first password this way.
 */
export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;

  if (!newPassword || typeof newPassword !== "string" || newPassword.length < 6) {
    throw new AppError("New password must be at least 6 characters.", 400);
  }

  const user = await User.findById(req.user._id).select("+password");
  if (!user) {
    throw new AppError("User not found.", 404);
  }

  if (user.password) {
    if (!currentPassword || typeof currentPassword !== "string") {
      throw new AppError("Current password is required.", 400);
    }
    if (!(await user.comparePassword(currentPassword))) {
      throw new AppError("Current password is incorrect.", 400);
    }
    if (await user.comparePassword(newPassword)) {
      throw new AppError(
        "New password must be different from the current password.",
        400,
      );
    }
  }

  user.password = newPassword;
  if (!user.authProviders.includes("local")) {
    user.authProviders.push("local");
  }
  await user.save();

  res.json({
    success: true,
    message: "Password updated successfully.",
    user: sanitizeUser(user),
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
