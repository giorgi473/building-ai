import { prisma } from "../../lib/prisma";
import type { CreateOrgInput, OrgWithMembership, UserOrgResponse } from "./orgs.schema";

export async function createOrg(
  userId: string,
  data: CreateOrgInput
): Promise<OrgWithMembership> {
  // Create org and membership in a transaction
  const result = await prisma.$transaction(async (tx) => {
    // Create organization
    const org = await tx.organization.create({
      data: {
        name: data.name,
        type: data.type,
      },
    });

    // Create membership with owner role
    const membership = await tx.membership.create({
      data: {
        userId,
        orgId: org.id,
        role: "owner",
      },
    });

    return { org, membership };
  });

  return result;
}

export async function getUserOrgs(userId: string): Promise<UserOrgResponse[]> {
  const memberships = await prisma.membership.findMany({
    where: { userId },
    include: {
      org: true,
    },
  });

  return memberships.map((membership) => ({
    id: membership.org.id,
    name: membership.org.name,
    type: membership.org.type,
    role: membership.role,
    createdAt: membership.org.createdAt,
    updatedAt: membership.org.updatedAt,
  }));
}

