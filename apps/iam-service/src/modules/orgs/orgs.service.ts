import { prisma } from "../../lib/prisma";
import { forbidden, badRequest } from "@iauristi/shared";
import type { CreateOrgInput, PatchOrgInput, OrgWithMembership, UserOrgResponse, OrgResponse } from "./orgs.schema";
import { validateUrlDomain, deleteObject } from "../../lib/storage/s3";
import { logger } from "@iauristi/shared";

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
    if (data.logoUrl && !validateUrlDomain(data.logoUrl)) {
      throw badRequest(
        "logoUrl must be from configured S3 domain",
        "INVALID_LOGO_URL_DOMAIN"
      );
    }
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

export async function deleteLogo(
  userId: string,
  orgId: string
): Promise<OrgResponse> {
  // Verify user is owner
  await ensureUserIsOwner(userId, orgId);

  // Load org to get current logoKey
  const org = await prisma.organization.findUnique({
    where: { id: orgId },
    select: { logoKey: true },
  });

  if (!org) {
    throw new Error("Organization not found");
  }

  // Delete from S3 if logoKey exists
  if (org.logoKey) {
    try {
      await deleteObject(org.logoKey);
    } catch (error) {
      // Log error but continue - object might not exist
      logger.warn(
        {
          error: error instanceof Error ? error.message : String(error),
          userId,
          orgId,
          logoKey: org.logoKey,
        },
        "Failed to delete logo from S3, continuing with database update"
      );
    }
  }

  // Update org: clear logoUrl and logoKey
  const updatedOrg = await prisma.organization.update({
    where: { id: orgId },
    data: {
      logoUrl: null,
      logoKey: null,
    },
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

  return updatedOrg;
}

