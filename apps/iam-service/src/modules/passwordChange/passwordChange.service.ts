import { prisma } from "../../lib/prisma";
import { badRequest, unauthorized } from "@iauristi/shared";
import { hashPassword, comparePassword } from "../../lib/password";
import { revokeAllUserTokens } from "../auth/refreshToken.service";

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string
): Promise<{ changed: true; changedAt: Date }> {
  // Load user by id
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      passwordHash: true,
    },
  });

  // User should exist (we have userId from auth), but check anyway
  if (!user) {
    throw unauthorized("User not found", "USER_NOT_FOUND");
  }

  // Check if user has passwordHash (for OAuth users who might not have a password)
  if (!user.passwordHash) {
    throw badRequest("Password not set for this account", "PASSWORD_NOT_SET");
  }

  // Verify current password
  const isCurrentPasswordValid = await comparePassword(
    currentPassword,
    user.passwordHash
  );

  if (!isCurrentPasswordValid) {
    // Generic error message to prevent information leakage
    throw unauthorized("Invalid credentials", "INVALID_CREDENTIALS");
  }

  // Hash new password
  const newPasswordHash = await hashPassword(newPassword);

  // Transaction: update password and passwordChangedAt
  const updatedUser = await prisma.$transaction(async (tx) => {
    const updated = await tx.user.update({
      where: { id: userId },
      data: {
        passwordHash: newPasswordHash,
        passwordChangedAt: new Date(),
      },
      select: {
        passwordChangedAt: true,
      },
    });

    return updated;
  });

  // Revoke all refresh tokens (forces re-login everywhere)
  try {
    await revokeAllUserTokens(userId);
  } catch (error) {
    // Log error but don't fail - password change succeeded
    console.error("Failed to revoke refresh tokens after password change:", error);
  }

  return {
    changed: true,
    changedAt: updatedUser.passwordChangedAt!,
  };
}

