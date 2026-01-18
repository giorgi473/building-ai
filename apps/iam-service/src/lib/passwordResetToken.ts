import { randomBytes } from "crypto";
import { createHash } from "crypto";
import { env } from "../config/env";

/**
 * Generate a secure random token (32 bytes, base64url encoded)
 */
export function generateToken(): string {
  const bytes = randomBytes(32);
  // Convert to base64url (URL-safe base64)
  return bytes
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=/g, "");
}

/**
 * Hash a token using SHA256
 * Returns hex string for storage in database
 */
export function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * Build password reset URL with token
 */
export function buildResetUrl(token: string): string {
  return `${env.APP_PUBLIC_URL}/reset-password?token=${token}`;
}

