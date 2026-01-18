import { prisma } from "../../lib/prisma";
import { badRequest, forbidden, notFound } from "@iauristi/shared";
import { ensureUserIsOwner, getOrgMembers, countOwners } from "../orgs/orgs.service";
import type { UpdateMemberRoleInput, MemberResponse } from "./members.schema";
import type { EventBus as EventsEventBus } from "@iauristi/shared";
import { publishEvent } from "../../lib/events";

export async function listMembers(
  orgId: string,
  actorUserId: string
): Promise<MemberResponse[]> {
  // Verify actor is owner
  await ensureUserIsOwner(actorUserId, orgId);

  return getOrgMembers(orgId);
}

export async function updateMemberRole(
  orgId: string,
  targetUserId: string,
  actorUserId: string,
  data: UpdateMemberRoleInput
): Promise<MemberResponse> {
  // Verify actor is owner
  await ensureUserIsOwner(actorUserId, orgId);

  // Check if target user is a member
  const membership = await prisma.membership.findUnique({
    where: {
      userId_orgId: {
        userId: targetUserId,
        orgId,
      },
    },
  });

  if (!membership) {
    throw notFound("Member not found");
  }

  // Prevent downgrading/removing last owner
  if (membership.role === "owner") {
    const ownerCount = await countOwners(orgId);
    if (ownerCount === 1 && data.role !== "owner") {
      throw badRequest(
        "Cannot change role of the last owner",
        "LAST_OWNER_PROTECTION"
      );
    }
  }

  // Update role
  const updated = await prisma.membership.update({
    where: {
      userId_orgId: {
        userId: targetUserId,
        orgId,
      },
    },
    data: {
      role: data.role,
    },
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

  return {
    userId: updated.userId,
    email: updated.user.email,
    name: updated.user.name,
    role: updated.role,
    createdAt: updated.createdAt,
    updatedAt: updated.updatedAt,
  };
}

export async function removeMember(
  orgId: string,
  targetUserId: string,
  actorUserId: string
): Promise<void> {
  // Verify actor is owner
  await ensureUserIsOwner(actorUserId, orgId);

  // Check if target user is a member
  const membership = await prisma.membership.findUnique({
    where: {
      userId_orgId: {
        userId: targetUserId,
        orgId,
      },
    },
  });

  if (!membership) {
    throw notFound("Member not found");
  }

  // Prevent removing last owner
  if (membership.role === "owner") {
    const ownerCount = await countOwners(orgId);
    if (ownerCount === 1) {
      throw badRequest(
        "Cannot remove the last owner from the organization",
        "LAST_OWNER_PROTECTION"
      );
    }
  }

  // Transaction: remove membership and optionally deactivate lawyer profile
  await prisma.$transaction(async (tx) => {
    // Remove membership
    await tx.membership.delete({
      where: {
        userId_orgId: {
          userId: targetUserId,
          orgId,
        },
      },
    });

    // Optionally set lawyer profile inactive
    await tx.lawyerProfile.updateMany({
      where: {
        userId: targetUserId,
        orgId,
      },
      data: {
        isActive: false,
      },
    });
  });
}

