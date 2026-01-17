import { prisma } from "../../lib/prisma";
import { forbidden } from "@iauristi/shared";
import type { CreateOrgInput, PatchOrgInput, OrgWithMembership, UserOrgResponse, OrgResponse } from "./orgs.schema";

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

export async function ensureUserIsOwner(
  userId: string,
  orgId: string
): Promise<void> {
  const membership = await prisma.membership.findUnique({
    where: {
      userId_orgId: {
        userId,
        orgId,
      },
    },
  });

  if (!membership || membership.role !== "owner") {
    throw forbidden("Only organization owners can perform this action");
  }
}

export async function getOrgMembers(orgId: string) {
  const memberships = await prisma.membership.findMany({
    where: { orgId },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          createdAt: true,
        },
      },
    },
  });

  return memberships.map((membership) => ({
    userId: membership.userId,
    email: membership.user.email,
    name: membership.user.name,
    role: membership.role,
    createdAt: membership.createdAt,
    updatedAt: membership.updatedAt,
  }));
}

export async function countOwners(orgId: string): Promise<number> {
  return prisma.membership.count({
    where: {
      orgId,
      role: "owner",
    },
  });
}

export async function updateOrg(
  userId: string,
  orgId: string,
  data: PatchOrgInput
): Promise<OrgResponse> {
  // Verify user is owner
  await ensureUserIsOwner(userId, orgId);

  // Build update data
  const updateData: {
    name?: string;
    logoUrl?: string | null;
    logoKey?: string | null;
  } = {};

  if (data.name !== undefined) {
    updateData.name = data.name;
  }
  if (data.logoUrl !== undefined) {
    updateData.logoUrl = data.logoUrl || null;
  }
  if (data.logoKey !== undefined) {
    updateData.logoKey = data.logoKey || null;
  }

  // Update organization
  const org = await prisma.organization.update({
    where: { id: orgId },
    data: updateData,
    select: {
      id: true,
      name: true,
      type: true,
      logoUrl: true,
      logoKey: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  return org;
}

