import { z } from "zod";

export const orgTypeEnum = z.enum(["law_firm", "business", "individual"]);

export const createOrgSchema = z.object({
  name: z.string().min(1, "Organization name is required"),
  type: orgTypeEnum,
});

export const patchOrgSchema = z.object({
  name: z.string().min(1).optional(),
  logoUrl: z.string().url().optional(),
  logoKey: z.string().optional(),
});

export const memberRoleEnum = z.enum([
  "owner",
  "lawyer",
  "paralegal",
  "staff",
  "client",
]);

export const orgResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.string(),
  logoUrl: z.string().nullable(),
  logoKey: z.string().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const membershipResponseSchema = z.object({
  id: z.string(),
  userId: z.string(),
  orgId: z.string(),
  role: z.string(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const orgWithMembershipSchema = z.object({
  org: orgResponseSchema,
  membership: membershipResponseSchema,
});

export const userOrgResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.string(),
  role: z.string(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type CreateOrgInput = z.infer<typeof createOrgSchema>;
export type PatchOrgInput = z.infer<typeof patchOrgSchema>;
export type OrgResponse = z.infer<typeof orgResponseSchema>;
export type MembershipResponse = z.infer<typeof membershipResponseSchema>;
export type OrgWithMembership = z.infer<typeof orgWithMembershipSchema>;
export type UserOrgResponse = z.infer<typeof userOrgResponseSchema>;

