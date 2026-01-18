import { z } from "zod";
import { memberRoleEnum } from "../orgs/orgs.schema";

export const createInviteSchema = z.object({
  email: z.string().email("Invalid email format").transform((val) => val.toLowerCase()),
  role: memberRoleEnum.default("lawyer"),
  expiresInDays: z.number().int().min(1).max(30).optional().default(7),
});

export const acceptInviteSchema = z.object({
  token: z.string().min(1, "Token is required"),
});

export const updateMemberRoleSchema = z.object({
  role: memberRoleEnum,
});

export const inviteResponseSchema = z.object({
  inviteId: z.string(),
  email: z.string(),
  role: z.string(),
  expiresAt: z.date(),
  inviteToken: z.string(),
});

export const inviteListResponseSchema = z.object({
  id: z.string(),
  email: z.string(),
  role: z.string(),
  expiresAt: z.date(),
  acceptedAt: z.date().nullable(),
  revokedAt: z.date().nullable(),
  createdAt: z.date(),
  status: z.enum(["pending", "accepted", "revoked", "expired"]),
});

export const memberResponseSchema = z.object({
  userId: z.string(),
  email: z.string(),
  name: z.string(),
  role: z.string(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const createInviteLinkSchema = z.object({
  email: z.string().email("Invalid email format").transform((val) => val.toLowerCase()),
  role: memberRoleEnum.default("lawyer"),
  expiresInDays: z.number().int().min(1).max(30).optional().default(7),
});

export const inviteLinkResponseSchema = z.object({
  inviteUrl: z.string().url(),
  expiresAt: z.string().datetime(),
});

export const invitePreviewResponseSchema = z.object({
  valid: z.boolean(),
  org: z
    .object({
      id: z.string(),
      name: z.string(),
      logoUrl: z.string().nullable(),
    })
    .optional(),
  role: z.string().optional(),
  expiresAt: z.string().datetime().optional(),
});

export type CreateInviteInput = z.infer<typeof createInviteSchema>;
export type AcceptInviteInput = z.infer<typeof acceptInviteSchema>;
export type UpdateMemberRoleInput = z.infer<typeof updateMemberRoleSchema>;
export type InviteResponse = z.infer<typeof inviteResponseSchema>;
export type InviteListResponse = z.infer<typeof inviteListResponseSchema>;
export type MemberResponse = z.infer<typeof memberResponseSchema>;
export type CreateInviteLinkInput = z.infer<typeof createInviteLinkSchema>;
export type InviteLinkResponse = z.infer<typeof inviteLinkResponseSchema>;
export type InvitePreviewResponse = z.infer<typeof invitePreviewResponseSchema>;

