import { prisma } from "../../lib/prisma";
import { forbidden } from "@iauristi/shared";
import type {
  UpsertProfileInput,
  LawyerProfileResponse,
} from "./lawyerProfile.schema";

export async function upsertProfile(
  userId: string,
  orgId: string,
  role: string,
  data: UpsertProfileInput
): Promise<LawyerProfileResponse> {
  // Validate role
  if (role !== "owner" && role !== "lawyer") {
    throw forbidden(
      "Only owners and lawyers can manage lawyer profiles",
      "INSUFFICIENT_ROLE"
    );
  }

  // Upsert profile
  const profile = await prisma.lawyerProfile.upsert({
    where: {
      userId_orgId: {
        userId,
        orgId,
      },
    },
    create: {
      userId,
      orgId,
      fields: data.fields,
      isActive: true,
    },
    update: {
      fields: data.fields,
    },
  });

  return profile;
}

export async function getProfile(
  userId: string,
  orgId: string
): Promise<LawyerProfileResponse | null> {
  const profile = await prisma.lawyerProfile.findUnique({
    where: {
      userId_orgId: {
        userId,
        orgId,
      },
    },
  });

  return profile;
}

