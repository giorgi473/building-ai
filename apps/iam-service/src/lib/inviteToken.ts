import { randomBytes, createHash } from "crypto";

/**
 * Generate a random invite token (32 bytes, base64 encoded)
 */
export function generateInviteToken(): string {
  const tokenBytes = randomBytes(32);
  return tokenBytes.toString("base64url");
}

/**
 * Hash an invite token using SHA-256
 * SHA-256 is faster than bcrypt for this use case and sufficient for invite tokens
 */
export async function hashInviteToken(token: string): Promise<string> {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * Verify an invite token against a stored hash
 */
export async function verifyInviteToken(
  token: string,
  hash: string
): Promise<boolean> {
  const tokenHash = await hashInviteToken(token);
  return tokenHash === hash;
}

