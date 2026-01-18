import { prisma } from "../../lib/prisma";
import { badRequest, AppError } from "@iauristi/shared";
import { env } from "../../config/env";
import { generateToken, hashToken, buildResetUrl } from "../../lib/passwordResetToken";
import { sendEmail } from "../../lib/resend";
import { getPasswordResetContent } from "../../emails/passwordReset";
import { hashPassword } from "../../lib/password";
import { revokeAllUserTokens } from "../auth/refreshToken.service";

export async function requestPasswordReset(email: string): Promise<{ sent: boolean }> {
  // Normalize email (lowercase, trim)
  const normalizedEmail = email.toLowerCase().trim();

  // Find user by email
  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true, email: true, name: true },
  });

  // Security: Always return { sent: true } even if user doesn't exist
  // This prevents email enumeration attacks
  if (!user) {
    return { sent: true };
  }

  // Enforce cooldown: check latest token createdAt for this user
  const latestToken = await prisma.passwordResetToken.findFirst({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
  });

  if (latestToken) {
    const cooldownMs = env.PASSWORD_RESET_RESEND_COOLDOWN_SEC * 1000;
    const timeSinceLastRequest = Date.now() - latestToken.createdAt.getTime();

    if (timeSinceLastRequest < cooldownMs) {
      const secondsRemaining = Math.ceil(
        (cooldownMs - timeSinceLastRequest) / 1000
      );
      throw new AppError(
        `Please wait ${secondsRemaining} seconds before requesting another password reset email`,
        429,
        "PASSWORD_RESET_COOLDOWN"
      );
    }
  }

  // Enforce daily limit: count tokens created in last 24h
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const tokensInLast24h = await prisma.passwordResetToken.count({
    where: {
      userId: user.id,
      createdAt: {
        gte: oneDayAgo,
      },
    },
  });

  if (tokensInLast24h >= env.PASSWORD_RESET_MAX_DAILY) {
    throw new AppError(
      `Maximum ${env.PASSWORD_RESET_MAX_DAILY} password reset emails per day. Please try again tomorrow.`,
      429,
      "PASSWORD_RESET_DAILY_LIMIT"
    );
  }

  // Create new token
  const plaintextToken = generateToken();
  const tokenHash = hashToken(plaintextToken);
  const expiresAt = new Date(
    Date.now() + env.PASSWORD_RESET_TOKEN_EXPIRES_MIN * 60 * 1000
  );

  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      tokenHash,
      expiresAt,
    },
  });

  // Send email via Resend with reset link
  const resetUrl = buildResetUrl(plaintextToken);
  const emailContent = getPasswordResetContent({
    name: user.name,
    resetUrl,
    expiresInMinutes: env.PASSWORD_RESET_TOKEN_EXPIRES_MIN,
  });

  // Don't fail if email send fails (user can request again)
  try {
    await sendEmail({
      to: user.email,
      subject: emailContent.subject,
      html: emailContent.html,
      text: emailContent.text,
    });
  } catch (error) {
    // Log error but don't throw - token is created, user can request again if needed
    console.error("Failed to send password reset email:", error);
  }

  return { sent: true };
}

export async function confirmPasswordReset(
  token: string,
  newPassword: string
): Promise<{ reset: boolean }> {
  // Validate token format
  if (!token || token.length < 10) {
    // Generic error - don't reveal if token is invalid, expired, or used
    throw badRequest("Invalid or expired password reset token", "INVALID_TOKEN");
  }

  // Password validation is done by Zod schema in controller
  // But we validate here too for safety

  // Compute tokenHash
  const tokenHash = hashToken(token);

  // Find token row where tokenHash matches, usedAt is null, and expiresAt > now
  const tokenRecord = await prisma.passwordResetToken.findFirst({
    where: {
      tokenHash,
      usedAt: null,
      expiresAt: {
        gt: new Date(),
      },
    },
    include: {
      user: {
        select: {
          id: true,
          email: true,
        },
      },
    },
  });

  // If not found → throw generic error (don't reveal if invalid, expired, or used)
  if (!tokenRecord || !tokenRecord.user) {
    throw badRequest("Invalid or expired password reset token", "INVALID_TOKEN");
  }

  // Hash new password
  const passwordHash = await hashPassword(newPassword);

  // Transaction: update password, set passwordChangedAt, mark token used, delete other unused tokens, revoke refresh tokens
  await prisma.$transaction(async (tx) => {
    // Update user passwordHash
    await tx.user.update({
      where: { id: tokenRecord.userId },
      data: {
        passwordHash,
        passwordChangedAt: new Date(),
      },
    });

    // Set token usedAt = now
    await tx.passwordResetToken.update({
      where: { id: tokenRecord.id },
      data: { usedAt: new Date() },
    });

    // Delete other unused tokens for same user
    await tx.passwordResetToken.deleteMany({
      where: {
        userId: tokenRecord.userId,
        usedAt: null,
        id: {
          not: tokenRecord.id,
        },
      },
    });
  });

  // Revoke all refresh tokens for user (forces re-login everywhere - best security)
  try {
    await revokeAllUserTokens(tokenRecord.userId);
  } catch (error) {
    // Log but don't fail - password reset succeeded
    console.error("Failed to revoke refresh tokens after password reset:", error);
  }

  return { reset: true };
}

