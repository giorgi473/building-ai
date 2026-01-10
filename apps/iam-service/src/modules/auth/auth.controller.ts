import { Request, Response, NextFunction } from "express";
import { registerSchema, loginSchema } from "./auth.schema";
import {
  registerUser,
  loginUser,
  getUserById,
} from "./auth.service";
import { signAccessToken } from "../../lib/jwt";
import { unauthorized, badRequest } from "@iauristi/shared";
import { setRefreshTokenCookie, clearRefreshTokenCookie } from "../../lib/cookies";
import {
  createRefreshToken,
  validateRefreshToken,
  rotateRefreshToken,
  revokeRefreshToken,
} from "./refreshToken.service";
import { env } from "../../config/env";

export async function register(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = registerSchema.parse(req.body);
    const { user, org } = await registerUser(data);

    // Generate access token
    const accessToken = signAccessToken({ userId: user.id, email: user.email });

    // Create refresh token
    const expiresIn = env.JWT_REFRESH_EXPIRES_IN || "7d";
    const expiresInMs = parseExpiresIn(expiresIn);
    const expiresAt = new Date(Date.now() + expiresInMs);
    const { token: refreshToken } = await createRefreshToken(user.id, expiresAt);

    // Set refresh cookie
    setRefreshTokenCookie(res, refreshToken, expiresIn);

    res.status(201).json({
      accessToken,
      user,
      org,
    });
  } catch (error) {
    next(error);
  }
}

export async function login(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = loginSchema.parse(req.body);
    const user = await loginUser(data.email, data.password);

    if (!user) {
      throw unauthorized("Invalid email or password", "INVALID_CREDENTIALS");
    }

    // Generate access token
    const accessToken = signAccessToken({ userId: user.id, email: user.email });

    // Create refresh token
    const expiresIn = env.JWT_REFRESH_EXPIRES_IN || "7d";
    const expiresInMs = parseExpiresIn(expiresIn);
    const expiresAt = new Date(Date.now() + expiresInMs);
    const { token: refreshToken } = await createRefreshToken(user.id, expiresAt);

    // Set refresh cookie
    setRefreshTokenCookie(res, refreshToken, expiresIn);

    res.json({
      accessToken,
      user,
    });
  } catch (error) {
    next(error);
  }
}

export async function refresh(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const refreshToken = req.cookies?.refreshToken;

    if (!refreshToken) {
      throw badRequest("Refresh token missing", "MISSING_REFRESH_TOKEN");
    }

    // Validate refresh token
    const validation = await validateRefreshToken(refreshToken);

    if (!validation) {
      throw unauthorized("Invalid or expired refresh token", "INVALID_REFRESH_TOKEN");
    }

    // Rotate refresh token
    const { token: newRefreshToken } = await rotateRefreshToken(
      validation.tokenRecord.id,
      validation.userId
    );

    // Get user for access token
    const user = await getUserById(validation.userId);
    if (!user) {
      throw unauthorized("User not found", "USER_NOT_FOUND");
    }

    // Generate new access token
    const accessToken = signAccessToken({
      userId: user.id,
      email: user.email,
    });

    // Set new refresh cookie
    const expiresIn = env.JWT_REFRESH_EXPIRES_IN || "7d";
    setRefreshTokenCookie(res, newRefreshToken, expiresIn);

    res.json({
      accessToken,
    });
  } catch (error) {
    next(error);
  }
}

export async function logout(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const refreshToken = req.cookies?.refreshToken;

    if (refreshToken) {
      // Validate and revoke token
      const validation = await validateRefreshToken(refreshToken);
      if (validation) {
        await revokeRefreshToken(validation.tokenRecord.id);
      }
    }

    // Clear refresh cookie
    clearRefreshTokenCookie(res);

    res.json({
      message: "Logged out successfully",
    });
  } catch (error) {
    next(error);
  }
}

export async function getMe(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw unauthorized("Authentication required");
    }

    const user = await getUserById(req.user.userId);

    if (!user) {
      throw unauthorized("User not found");
    }

    res.json(user);
  } catch (error) {
    next(error);
  }
}

function parseExpiresIn(expiresIn: string): number {
  const match = expiresIn.match(/^(\d+)([smhd])$/);
  if (!match) {
    return 7 * 24 * 60 * 60 * 1000; // Default 7 days
  }

  const value = parseInt(match[1], 10);
  const unit = match[2];

  switch (unit) {
    case "s":
      return value * 1000;
    case "m":
      return value * 60 * 1000;
    case "h":
      return value * 60 * 60 * 1000;
    case "d":
      return value * 24 * 60 * 60 * 1000;
    default:
      return 7 * 24 * 60 * 60 * 1000;
  }
}
