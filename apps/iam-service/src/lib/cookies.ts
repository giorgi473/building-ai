import { Response } from "express";
import { env } from "../config/env";

export function setRefreshTokenCookie(
  res: Response,
  token: string,
  expiresIn: string
): void {
  // Parse expiresIn (e.g., "7d", "15m") to milliseconds
  const expiresInMs = parseExpiresIn(expiresIn);
  const expiresDate = new Date(Date.now() + expiresInMs);

  res.cookie("refreshToken", token, {
    httpOnly: true,
    secure: env.COOKIE_SECURE ?? process.env.NODE_ENV === "production",
    sameSite: env.COOKIE_SAME_SITE || "lax",
    path: "/auth/refresh",
    expires: expiresDate,
  });
}

export function clearRefreshTokenCookie(res: Response): void {
  res.clearCookie("refreshToken", {
    httpOnly: true,
    secure: env.COOKIE_SECURE ?? process.env.NODE_ENV === "production",
    sameSite: env.COOKIE_SAME_SITE || "lax",
    path: "/auth/refresh",
  });
}

function parseExpiresIn(expiresIn: string): number {
  const match = expiresIn.match(/^(\d+)([smhd])$/);
  if (!match) {
    // Default to 7 days if format is invalid
    return 7 * 24 * 60 * 60 * 1000;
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

