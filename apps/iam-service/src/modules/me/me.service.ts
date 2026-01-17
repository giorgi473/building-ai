import { prisma } from "../../lib/prisma";
import { forbidden } from "@iauristi/shared";
import type { PatchProfileInput, PatchSettingsInput } from "./me.schema";
import type { ProfileResponse, SettingsResponse } from "./me.schema";
import { DEFAULT_NOTIFICATIONS, DEFAULT_PREFERENCES } from "./me.types";
import type { Prisma } from "../../../generated/prisma/client";

export async function getProfile(userId: string): Promise<ProfileResponse> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      avatarUrl: true,
      language: true,
      timezone: true,
      accountType: true,
      createdAt: true,
    },
  });

  if (!user) {
    throw new Error("User not found");
  }

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone,
    avatarUrl: user.avatarUrl,
    language: user.language,
    timezone: user.timezone,
    accountType: user.accountType,
    createdAt: user.createdAt,
  };
}

export async function updateProfile(
  userId: string,
  data: PatchProfileInput
): Promise<ProfileResponse> {
  const updateData: {
    name?: string | null;
    phone?: string | null;
    avatarUrl?: string | null;
    avatarKey?: string | null;
    language?: "ka" | "en" | "ru";
    timezone?: string;
    accountType?: "person" | "lawyer" | "business_owner";
  } = {};

  if (data.name !== undefined) {
    const trimmed = data.name.trim();
    updateData.name = trimmed || null;
  }
  if (data.phone !== undefined) {
    updateData.phone = data.phone;
  }
  if (data.avatarUrl !== undefined) {
    updateData.avatarUrl = data.avatarUrl;
  }
  if (data.avatarKey !== undefined) {
    updateData.avatarKey = data.avatarKey || null;
  }
  if (data.language !== undefined) {
    updateData.language = data.language;
  }
  if (data.timezone !== undefined) {
    updateData.timezone = data.timezone;
  }
  if (data.accountType !== undefined) {
    updateData.accountType = data.accountType;
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data: updateData,
    select: {
      id: true,
      email: true,
      name: true,
      phone: true,
      avatarUrl: true,
      language: true,
      timezone: true,
      accountType: true,
      createdAt: true,
    },
  });

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone,
    avatarUrl: user.avatarUrl,
    language: user.language,
    timezone: user.timezone,
    accountType: user.accountType,
    createdAt: user.createdAt,
  };
}

export async function ensureSettings(userId: string): Promise<void> {
  const existing = await prisma.userSettings.findUnique({
    where: { userId },
  });

  if (!existing) {
    await prisma.userSettings.create({
      data: {
        userId,
        notifications: DEFAULT_NOTIFICATIONS,
        preferences: DEFAULT_PREFERENCES,
        defaultOrgId: null,
      },
    });
  }
}

export async function getSettings(userId: string): Promise<SettingsResponse> {
  await ensureSettings(userId);

  const settings = await prisma.userSettings.findUnique({
    where: { userId },
  });

  if (!settings) {
    throw new Error("Settings not found after ensure");
  }

  return {
    notifications: settings.notifications as Record<string, boolean>,
    preferences: settings.preferences as Record<string, unknown>,
    defaultOrgId: settings.defaultOrgId,
  };
}

export async function updateSettings(
  userId: string,
  patch: PatchSettingsInput
): Promise<SettingsResponse> {
  await ensureSettings(userId);

  const currentSettings = await prisma.userSettings.findUnique({
    where: { userId },
  });

  if (!currentSettings) {
    throw new Error("Settings not found after ensure");
  }

  const updateData: Prisma.UserSettingsUpdateInput = {};

  // Merge notifications (shallow merge)
  if (patch.notifications !== undefined) {
    const currentNotifications = currentSettings.notifications as Record<
      string,
      boolean
    >;
    updateData.notifications = {
      ...currentNotifications,
      ...patch.notifications,
    };
  }

  // Merge preferences (shallow merge)
  if (patch.preferences !== undefined) {
    const currentPreferences = currentSettings.preferences as Record<
      string,
      unknown
    >;
    updateData.preferences = {
      ...currentPreferences,
      ...patch.preferences,
    } as Prisma.InputJsonValue;
  }

  // Handle defaultOrgId
  if (patch.defaultOrgId !== undefined) {
    if (patch.defaultOrgId === null) {
      updateData.defaultOrg = { disconnect: true };
    } else {
      // Verify membership exists
      const membership = await prisma.membership.findUnique({
        where: {
          userId_orgId: {
            userId,
            orgId: patch.defaultOrgId,
          },
        },
      });

      if (!membership) {
        throw forbidden(
          "User is not a member of the specified organization"
        );
      }

      updateData.defaultOrg = { connect: { id: patch.defaultOrgId } };
    }
  }

  const updated = await prisma.userSettings.update({
    where: { userId },
    data: updateData,
  });

  return {
    notifications: updated.notifications as Record<string, boolean>,
    preferences: updated.preferences as Record<string, unknown>,
    defaultOrgId: updated.defaultOrgId,
  };
}

