import jwt from "jsonwebtoken";
import { randomUUID } from "crypto";
import { env } from "../config/env";

export interface TokenPayload {
  userId: string;
  email: string;
}

export interface RefreshTokenPayload {
  userId: string;
  sessionId: string;
}

export function signAccessToken(payload: TokenPayload): string {
  const secret =
    env.JWT_ACCESS_SECRET ||
    env.JWT_SECRET ||
    "dev-access-secret-change-in-production";
  const expiresIn = env.JWT_ACCESS_EXPIRES_IN || "15m";

  return jwt.sign(payload, secret, { expiresIn } as jwt.SignOptions);
}

export function signRefreshToken(
  userId: string,
  sessionId: string = randomUUID()
): string {
  const secret =
    env.JWT_REFRESH_SECRET ||
    env.JWT_SECRET ||
    "dev-refresh-secret-change-in-production";
  const expiresIn = env.JWT_REFRESH_EXPIRES_IN || "7d";

  return jwt.sign({ userId, sessionId }, secret, {
    expiresIn,
  } as jwt.SignOptions);
}

export function verifyAccessToken(token: string): TokenPayload | null {
  try {
    const secret =
      env.JWT_ACCESS_SECRET ||
      env.JWT_SECRET ||
      "dev-access-secret-change-in-production";
    const decoded = jwt.verify(token, secret) as TokenPayload;
    return decoded;
  } catch (error) {
    return null;
  }
}

export function verifyRefreshToken(
  token: string
): RefreshTokenPayload | null {
  try {
    const secret =
      env.JWT_REFRESH_SECRET ||
      env.JWT_SECRET ||
      "dev-refresh-secret-change-in-production";
    const decoded = jwt.verify(token, secret) as RefreshTokenPayload;
    return decoded;
  } catch (error) {
    return null;
  }
}

// Legacy functions for backward compatibility
export function signToken(payload: TokenPayload): string {
  return signAccessToken(payload);
}

export function verifyToken(token: string): TokenPayload | null {
  return verifyAccessToken(token);
}
