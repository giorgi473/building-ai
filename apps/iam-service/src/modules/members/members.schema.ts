import { z } from "zod";
import { memberRoleEnum } from "../orgs/orgs.schema";

export const updateMemberRoleSchema = z.object({
  role: memberRoleEnum,
});

export const memberResponseSchema = z.object({
  userId: z.string(),
  email: z.string(),
  name: z.string().nullable(),
  role: z.string(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type UpdateMemberRoleInput = z.infer<typeof updateMemberRoleSchema>;
export type MemberResponse = z.infer<typeof memberResponseSchema>;

