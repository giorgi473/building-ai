import { prisma } from "../../lib/prisma";
import { hashPassword, comparePassword } from "../../lib/password";
import { signRefreshToken, verifyRefreshToken } from "../../lib/jwt";
import { env } from "../../config/env";
import { randomUUID } from "crypto";

export interface RefreshTokenResult {
  token: string;
  tokenHash: string;
  id: string;
}

export async function createRefreshToken(
  userId: string,
  expiresAt: Date
): Promise<RefreshTokenResult> {
  const sessionId = randomUUID();
  const token = signRefreshToken(userId, sessionId);
  const tokenHash = await hashPassword(token);

  const refreshToken = await prisma.refreshToken.create({
    data: {
      userId,
      tokenHash,
      expiresAt,
    },
  });

  return {
    token,
    tokenHash: refreshToken.tokenHash,
    id: refreshToken.id,
  };
}

export async function findRefreshTokenByHash(
  tokenHash: string
): Promise<{ id: string; userId: string; tokenHash: string; expiresAt: Date; revokedAt: Date | null; createdAt: Date; rotatedFromTokenId: string | null } | null> {
  return prisma.refreshToken.findFirst({
    where: {
      tokenHash,
    },
  });
}

export async function revokeRefreshToken(tokenId: string): Promise<void> {
  await prisma.refreshToken.update({
    where: { id: tokenId },
    data: { revokedAt: new Date() },
  });
}

export async function revokeAllUserTokens(userId: string): Promise<void> {
  await prisma.refreshToken.updateMany({
    where: {
      userId,
      revokedAt: null,
    },
    data: {
      revokedAt: new Date(),
    },
  });
}

export async function rotateRefreshToken(
  oldTokenId: string,
  userId: string
): Promise<RefreshTokenResult> {
  // Revoke old token
  await revokeRefreshToken(oldTokenId);

  // Calculate new expiration
  const expiresIn = env.JWT_REFRESH_EXPIRES_IN || "7d";
  const expiresInMs = parseExpiresIn(expiresIn);
  const expiresAt = new Date(Date.now() + expiresInMs);

  // Create new token
  const sessionId = randomUUID();
  const token = signRefreshToken(userId, sessionId);
  const tokenHash = await hashPassword(token);

  const newToken = await prisma.refreshToken.create({
    data: {
      userId,
      tokenHash,
      expiresAt,
      rotatedFromTokenId: oldTokenId,
    },
  });

  return {
    token,
    tokenHash: newToken.tokenHash,
    id: newToken.id,
  };
}

export async function validateRefreshToken(
  token: string
): Promise<{ tokenRecord: { id: string; userId: string; tokenHash: string; expiresAt: Date; revokedAt: Date | null; createdAt: Date; rotatedFromTokenId: string | null }; userId: string; sessionId: string } | null> {
  // Verify JWT first
  const payload = verifyRefreshToken(token);
  if (!payload) {
    return null;
  }

  // Find token by userId and check all tokens (we need to compare hashes)
  const userTokens = await prisma.refreshToken.findMany({
    where: {
      userId: payload.userId,
      revokedAt: null,
    },
  });

  // Compare token hash with stored hashes using bcrypt.compare
  let tokenRecord = null;
  
  for (const record of userTokens) {
    // Use bcrypt.compare to check if token matches stored hash
    const matches = await comparePassword(token, record.tokenHash);
    if (matches) {
      tokenRecord = record;
      break;
    }
  }

  if (!tokenRecord) {
    return null;
  }

  // Check if expired
  if (tokenRecord.expiresAt < new Date()) {
    return null;
  }

  return {
    tokenRecord,
    userId: payload.userId,
    sessionId: payload.sessionId,
  };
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
