import { prisma } from "../../lib/prisma";
import { hashPassword, comparePassword } from "../../lib/password";
import { badRequest, unauthorized } from "@iauristi/shared";
import type { RegisterInput, LoginInput, UserResponse } from "./auth.schema";
import { requestVerification } from "../emailVerification/emailVerification.service";

export interface RegisterResult {
  user: UserResponse;
  org: {
    id: string;
    name: string;
    type: string;
    createdAt: Date;
    updatedAt: Date;
  };
}

async function createPersonalOrg(
  userId: string,
  userName: string
): Promise<{
  id: string;
  name: string;
  type: string;
  createdAt: Date;
  updatedAt: Date;
}> {
  const orgName = `${userName}'s Workspace`;

  const result = await prisma.$transaction(async (tx) => {
    // Create organization
    const org = await tx.organization.create({
      data: {
        name: orgName,
        type: "individual",
      },
    });

    // Create membership with owner role
    await tx.membership.create({
      data: {
        userId,
        orgId: org.id,
        role: "owner",
      },
    });

    return org;
  });

  return {
    id: result.id,
    name: result.name,
    type: result.type,
    createdAt: result.createdAt,
    updatedAt: result.updatedAt,
  };
}

export async function registerUser(
  data: RegisterInput
): Promise<RegisterResult> {
  // Check if email already exists
  const existingUser = await prisma.user.findUnique({
    where: { email: data.email },
  });

  if (existingUser) {
    throw badRequest("Email already registered", "EMAIL_EXISTS");
  }

  // Hash password
  const passwordHash = await hashPassword(data.password);

  // Create user and personal org in transaction
  const result = await prisma.$transaction(async (tx) => {
    // Create user
    const user = await tx.user.create({
      data: {
        email: data.email,
        passwordHash,
        name: data.name,
      },
    });

    // Create personal org
    const org = await tx.organization.create({
      data: {
        name: `${data.name}'s Workspace`,
        type: "individual",
      },
    });

    // Create membership
    await tx.membership.create({
      data: {
        userId: user.id,
        orgId: org.id,
        role: "owner",
      },
    });

    // Return user without passwordHash
    const { passwordHash: _, ...userResponse } = user;
    return {
      user: {
        id: userResponse.id,
        email: userResponse.email,
        name: userResponse.name,
        language: userResponse.language,
        emailVerifiedAt: userResponse.emailVerifiedAt,
        isEmailVerified: !!userResponse.emailVerifiedAt,
        createdAt: userResponse.createdAt,
        updatedAt: userResponse.updatedAt,
      },
      org: {
        id: org.id,
        name: org.name,
        type: org.type,
        createdAt: org.createdAt,
        updatedAt: org.updatedAt,
      },
      userId: user.id, // Store userId for verification request
    };
  });

  // Request verification email (non-blocking - don't fail registration if email send fails)
  try {
    await requestVerification(result.userId);
  } catch (error) {
    // Log error but don't throw - registration succeeded, user can request verification later
    console.error("Failed to send verification email during registration:", error);
  }

  // Remove userId from result before returning
  const { userId: _, ...finalResult } = result as typeof result & { userId: string };
  return finalResult;
}

export async function loginUser(
  email: string,
  password: string
): Promise<UserResponse | null> {
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    return null;
  }

  const isValid = await comparePassword(password, user.passwordHash);

  if (!isValid) {
    return null;
  }

  // Return user without passwordHash
  const { passwordHash: _, ...userResponse } = user;
  return {
    id: userResponse.id,
    email: userResponse.email,
    name: userResponse.name,
    language: userResponse.language,
    emailVerifiedAt: userResponse.emailVerifiedAt,
    isEmailVerified: !!userResponse.emailVerifiedAt,
    createdAt: userResponse.createdAt,
    updatedAt: userResponse.updatedAt,
  };
}

export async function getUserById(userId: string): Promise<UserResponse | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      email: true,
      name: true,
      language: true,
      emailVerifiedAt: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!user) {
    return null;
  }

  return {
    ...user,
    isEmailVerified: !!user.emailVerifiedAt,
  };
}

