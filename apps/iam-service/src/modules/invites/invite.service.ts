import { prisma } from "../../lib/prisma";
import { badRequest, forbidden, notFound } from "@iauristi/shared";
import { ensureUserIsOwner } from "../orgs/orgs.service";
import {
  generateInviteToken,
  hashInviteToken,
  verifyInviteToken,
} from "../../lib/inviteToken";
import { env } from "../../config/env";
import type {
  CreateInviteInput,
  AcceptInviteInput,
  CreateInviteLinkInput,
} from "./invite.schema";

export interface CreateInviteResult {
  inviteId: string;
  email: string;
  role: string;
  expiresAt: Date;
  inviteToken: string;
}

export interface AcceptInviteResult {
  org: {
    id: string;
    name: string;
    type: string;
    createdAt: Date;
    updatedAt: Date;
  };
  membership: {
    id: string;
    userId: string;
    orgId: string;
    role: string;
    createdAt: Date;
    updatedAt: Date;
  };
}

export async function createInvite(
  orgId: string,
  createdByUserId: string,
  data: CreateInviteInput
): Promise<CreateInviteResult> {
  // Verify creator is owner
  await ensureUserIsOwner(createdByUserId, orgId);

  // Ensure org exists
  const org = await prisma.organization.findUnique({
    where: { id: orgId },
  });

  if (!org) {
    throw notFound("Organization not found");
  }

  const email = data.email.toLowerCase();
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + data.expiresInDays);

  // Check for existing invite
  const existingInvite = await prisma.orgInvite.findUnique({
    where: {
      orgId_email: {
        orgId,
        email,
      },
    },
  });

  // Generate new token
  const inviteToken = generateInviteToken();
  const tokenHash = await hashInviteToken(inviteToken);

  let invite;
  if (existingInvite) {
    // Always update existing invite (allows re-invite after accepted/revoked/expired)
    // The unique constraint prevents duplicates, so we update the existing record
    invite = await prisma.orgInvite.update({
      where: { id: existingInvite.id },
      data: {
        tokenHash,
        expiresAt,
        role: data.role,
        acceptedAt: null, // Reset if was accepted (re-invite)
        revokedAt: null, // Reset if was revoked
        createdByUserId, // Update creator (in case different owner re-invites)
      },
    });
  } else {
    // Create new invite only if none exists
    invite = await prisma.orgInvite.create({
      data: {
        orgId,
        email,
        role: data.role,
        tokenHash,
        expiresAt,
        createdByUserId,
      },
    });
  }

  return {
    inviteId: invite.id,
    email: invite.email,
    role: invite.role,
    expiresAt: invite.expiresAt,
    inviteToken, // Return plaintext token only once
  };
}

export async function acceptInvite(
  userId: string,
  token: string
): Promise<AcceptInviteResult> {
  // Get user first to check email
  const user = await prisma.user.findUnique({
    where: { id: userId },
  });

  if (!user) {
    throw notFound("User not found");
  }

  // Find invites for this email (not yet accepted/revoked)
  const invites = await prisma.orgInvite.findMany({
    where: {
      email: user.email.toLowerCase(),
      acceptedAt: null,
      revokedAt: null,
    },
    include: {
      org: true,
    },
  });

  // Verify token against each invite's hash
  let invite = null;
  for (const inv of invites) {
    // Check expiration first
    if (inv.expiresAt < new Date()) {
      continue; // Skip expired invites
    }
    
    const isValid = await verifyInviteToken(token, inv.tokenHash);
    if (isValid) {
      invite = inv;
      break;
    }
  }

  if (!invite) {
    throw badRequest("Invalid invite token", "INVALID_INVITE_TOKEN");
  }

  // Validate invite status (double-check)
  if (invite.acceptedAt) {
    throw badRequest("Invite has already been accepted", "INVITE_ALREADY_ACCEPTED");
  }

  if (invite.revokedAt) {
    throw badRequest("Invite has been revoked", "INVITE_REVOKED");
  }

  if (invite.expiresAt < new Date()) {
    throw badRequest("Invite has expired", "INVITE_EXPIRED");
  }

  // Transaction: create membership and mark invite accepted
  const result = await prisma.$transaction(async (tx) => {
    // Check if membership already exists (idempotent)
    let membership = await tx.membership.findUnique({
      where: {
        userId_orgId: {
          userId,
          orgId: invite.orgId,
        },
      },
    });

    if (!membership) {
      // Create membership
      membership = await tx.membership.create({
        data: {
          userId,
          orgId: invite.orgId,
          role: invite.role,
        },
      });
    }

    // Mark invite as accepted
    await tx.orgInvite.update({
      where: { id: invite.id },
      data: { acceptedAt: new Date() },
    });

    return membership;
  });

  return {
    org: {
      id: invite.org.id,
      name: invite.org.name,
      type: invite.org.type,
      createdAt: invite.org.createdAt,
      updatedAt: invite.org.updatedAt,
    },
    membership: {
      id: result.id,
      userId: result.userId,
      orgId: result.orgId,
      role: result.role,
      createdAt: result.createdAt,
      updatedAt: result.updatedAt,
    },
  };
}

export async function revokeInvite(
  orgId: string,
  inviteId: string,
  actorUserId: string
): Promise<void> {
  // Verify actor is owner
  await ensureUserIsOwner(actorUserId, orgId);

  // Find invite
  const invite = await prisma.orgInvite.findFirst({
    where: {
      id: inviteId,
      orgId,
    },
  });

  if (!invite) {
    throw notFound("Invite not found");
  }

  if (invite.revokedAt) {
    throw badRequest("Invite is already revoked", "INVITE_ALREADY_REVOKED");
  }

  // Revoke invite
  await prisma.orgInvite.update({
    where: { id: inviteId },
    data: { revokedAt: new Date() },
  });
}

export async function listInvites(
  orgId: string,
  actorUserId: string
): Promise<Array<{
  id: string;
  email: string;
  role: string;
  expiresAt: Date;
  acceptedAt: Date | null;
  revokedAt: Date | null;
  createdAt: Date;
  status: "pending" | "accepted" | "revoked" | "expired";
}>> {
  // Verify actor is owner
  await ensureUserIsOwner(actorUserId, orgId);

  const invites = await prisma.orgInvite.findMany({
    where: { orgId },
    orderBy: { createdAt: "desc" },
  });

  return invites.map((invite) => {
    let status: "pending" | "accepted" | "revoked" | "expired";
    if (invite.acceptedAt) {
      status = "accepted";
    } else if (invite.revokedAt) {
      status = "revoked";
    } else if (invite.expiresAt < new Date()) {
      status = "expired";
    } else {
      status = "pending";
    }

    return {
      id: invite.id,
      email: invite.email,
      role: invite.role,
      expiresAt: invite.expiresAt,
      acceptedAt: invite.acceptedAt,
      revokedAt: invite.revokedAt,
      createdAt: invite.createdAt,
      status,
    };
  });
}

export async function createInviteLink(
  orgId: string,
  createdByUserId: string,
  data: CreateInviteLinkInput
): Promise<{
  inviteId: string;
  inviteUrl: string;
  expiresAt: Date;
}> {
  // Reuse existing createInvite logic
  const result = await createInvite(orgId, createdByUserId, {
    email: data.email,
    role: data.role,
    expiresInDays: data.expiresInDays,
  });

  // Build invite URL (never log the token)
  const inviteUrl = `${env.APP_PUBLIC_URL}/invite?token=${result.inviteToken}`;

  return {
    inviteId: result.inviteId,
    inviteUrl,
    expiresAt: result.expiresAt,
  };
}

export async function previewInvite(token: string): Promise<{
  valid: boolean;
  org?: {
    id: string;
    name: string;
    logoUrl: string | null;
  };
  role?: string;
  expiresAt?: Date;
}> {
  // Find all invites that are not yet accepted/revoked
  const invites = await prisma.orgInvite.findMany({
    where: {
      acceptedAt: null,
      revokedAt: null,
    },
    include: {
      org: {
        select: {
          id: true,
          name: true,
          logoUrl: true,
        },
      },
    },
  });

  // Verify token against each invite's hash
  let invite = null;
  for (const inv of invites) {
    // Check expiration first
    if (inv.expiresAt < new Date()) {
      continue; // Skip expired invites
    }

    const isValid = await verifyInviteToken(token, inv.tokenHash);
    if (isValid) {
      invite = inv;
      break;
    }
  }

  // If no valid invite found, return generic invalid response
  if (!invite) {
    return { valid: false };
  }

  // Return minimal org info
  return {
    valid: true,
    org: {
      id: invite.org.id,
      name: invite.org.name,
      logoUrl: invite.org.logoUrl,
    },
    role: invite.role,
    expiresAt: invite.expiresAt,
  };
}
