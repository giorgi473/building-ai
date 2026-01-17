import { z } from "zod";

// Profile response schema
export const profileResponseSchema = z.object({
  id: z.string(),
  email: z.string(),
  name: z.string().nullable(),
  phone: z.string().nullable(),
  avatarUrl: z.string().nullable(),
  language: z.enum(["ka", "en", "ru"]),
  timezone: z.string(),
  accountType: z.enum(["person", "lawyer", "business_owner"]),
  createdAt: z.date(),
});

// PATCH profile body schema
export const patchProfileSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  phone: z.string().min(5).max(30).optional(),
  avatarUrl: z.string().url().optional(),
  avatarKey: z.string().optional(),
  language: z.enum(["ka", "en", "ru"]).optional(),
  timezone: z.string().min(3).max(64).optional(),
  accountType: z.enum(["person", "lawyer", "business_owner"]).optional(),
});

// Notifications schema (for validation)
export const notificationsSchema = z.object({
  productUpdates: z.boolean().optional(),
  security: z.boolean().optional(),
  caseReminders: z.boolean().optional(),
  agentResults: z.boolean().optional(),
  marketing: z.boolean().optional(),
});

// Settings response schema
export const settingsResponseSchema = z.object({
  notifications: z.record(z.string(), z.boolean()),
  preferences: z.record(z.string(), z.unknown()),
  defaultOrgId: z.string().nullable(),
});

// PATCH settings body schema
export const patchSettingsSchema = z.object({
  notifications: notificationsSchema.optional(),
  defaultOrgId: z.string().uuid().nullable().optional(),
  preferences: z.record(z.string(), z.unknown()).optional(),
});

export type ProfileResponse = z.infer<typeof profileResponseSchema>;
export type PatchProfileInput = z.infer<typeof patchProfileSchema>;
export type SettingsResponse = z.infer<typeof settingsResponseSchema>;
export type PatchSettingsInput = z.infer<typeof patchSettingsSchema>;
export type NotificationsInput = z.infer<typeof notificationsSchema>;

