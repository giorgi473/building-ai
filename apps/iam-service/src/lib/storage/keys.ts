import { randomUUID } from "crypto";

/**
 * Generate a random UUID for file keys
 */
export function randomId(): string {
  return randomUUID();
}

/**
 * Map MIME type to file extension
 */
export function extFromMime(mimeType: string): string {
  const mimeToExt: Record<string, string> = {
    "image/png": "png",
    "image/jpeg": "jpg",
    "image/jpg": "jpg",
    "image/webp": "webp",
    "application/pdf": "pdf", // Future support
  };

  const ext = mimeToExt[mimeType.toLowerCase()];
  if (!ext) {
    throw new Error(`Unsupported MIME type: ${mimeType}`);
  }

  return ext;
}

/**
 * Generate file key for user avatar
 * Format: users/{userId}/avatar/{uuid}.{ext}
 */
export function generateAvatarKey(userId: string, mimeType: string): string {
  const ext = extFromMime(mimeType);
  const id = randomId();
  return `users/${userId}/avatar/${id}.${ext}`;
}

/**
 * Generate file key for organization logo
 * Format: orgs/{orgId}/logo/{uuid}.{ext}
 */
export function generateOrgLogoKey(orgId: string, mimeType: string): string {
  const ext = extFromMime(mimeType);
  const id = randomId();
  return `orgs/${orgId}/logo/${id}.${ext}`;
}

