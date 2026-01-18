import { prisma } from "../../lib/prisma";
import { badRequest, AppError } from "@iauristi/shared";
import { env } from "../../config/env";
import { generateToken, hashToken, buildVerifyUrl } from "../../lib/emailVerifyToken";
import { sendEmail } from "../../lib/resend";
import { getVerifyEmailContent } from "../../emails/verifyEmail";

export async function requestVerification(userId: string): Promise<{ sent: boolean }> {
  // Load user (must exist)
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw new Error("User not found");
  }

  // If emailVerifiedAt already set → return success (idempotent)
  if (user.emailVerifiedAt) {
    return { sent: true };
  }

  // Enforce cooldown: check latest token createdAt
  const latestToken = await prisma.emailVerificationToken.findFirst({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });

  if (latestToken) {
    const cooldownMs = env.EMAIL_VERIFY_RESEND_COOLDOWN_SEC * 1000;
    const timeSinceLastRequest = Date.now() - latestToken.createdAt.getTime();

    if (timeSinceLastRequest < cooldownMs) {
      const secondsRemaining = Math.ceil(
        (cooldownMs - timeSinceLastRequest) / 1000
      );
      throw new AppError(
        `Please wait ${secondsRemaining} seconds before requesting another verification email`,
        429,
        "VERIFICATION_COOLDOWN"
      );
    }
  }

  // Enforce daily limit: count tokens created in last 24h
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const tokensInLast24h = await prisma.emailVerificationToken.count({
    where: {
      userId,
      createdAt: {
        gte: oneDayAgo,
      },
    },
  });

  if (tokensInLast24h >= env.EMAIL_VERIFY_MAX_DAILY) {
    throw new AppError(
      `Maximum ${env.EMAIL_VERIFY_MAX_DAILY} verification emails per day. Please try again tomorrow.`,
      429,
      "VERIFICATION_DAILY_LIMIT"
    );
  }

  // Create new token
  const plaintextToken = generateToken();
  const tokenHash = hashToken(plaintextToken);
  const expiresAt = new Date(
    Date.now() + env.EMAIL_VERIFY_TOKEN_EXPIRES_MIN * 60 * 1000
  );

  await prisma.emailVerificationToken.create({
    data: {
      userId,
      tokenHash,
      expiresAt,
    },
  });

  // Send email via Resend with verify link
  const verifyUrl = buildVerifyUrl(plaintextToken);
  const emailContent = getVerifyEmailContent({
    name: user.name,
    verifyUrl,
    expiresInMinutes: env.EMAIL_VERIFY_TOKEN_EXPIRES_MIN,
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
    console.error("Failed to send verification email:", error);
  }

  return { sent: true };
}

export async function confirmVerification(
  token: string
): Promise<{ verified: boolean }> {
  // Validate token format
  if (!token || token.length < 10) {
    throw badRequest("Invalid verification token", "INVALID_TOKEN");
  }

  // Compute tokenHash
  const tokenHash = hashToken(token);

  // Find token row where tokenHash matches, usedAt is null, and expiresAt > now
  const tokenRecord = await prisma.emailVerificationToken.findFirst({
    where: {
      tokenHash,
      usedAt: null,
      expiresAt: {
        gt: new Date(),
      },
    },
    include: {
      user: true,
    },
  });

  // If not found → throw generic error (don't reveal existence)
  if (!tokenRecord) {
    throw badRequest("Invalid or expired verification token", "INVALID_TOKEN");
  }

  // Transaction: set token usedAt, set user emailVerifiedAt, optionally delete other unused tokens
  await prisma.$transaction(async (tx) => {
    // Set token usedAt = now
    await tx.emailVerificationToken.update({
      where: { id: tokenRecord.id },
      data: { usedAt: new Date() },
    });

    // Set user emailVerifiedAt = now (if not already)
    if (!tokenRecord.user.emailVerifiedAt) {
      await tx.user.update({
        where: { id: tokenRecord.userId },
        data: { emailVerifiedAt: new Date() },
      });
    }

    // Optionally delete other unused tokens for same user
    await tx.emailVerificationToken.deleteMany({
      where: {
        userId: tokenRecord.userId,
        usedAt: null,
        id: {
          not: tokenRecord.id,
        },
      },
    });
  });

  return { verified: true };
}

