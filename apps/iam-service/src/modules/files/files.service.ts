import { badRequest } from "@iauristi/shared";
import { env } from "../../config/env";
import {
  getPresignedPutUrl,
  buildPublicUrl,
  validateMime,
  headObject,
} from "../../lib/storage/s3";
import {
  generateAvatarKey,
  generateOrgLogoKey,
} from "../../lib/storage/keys";
import { ensureUserIsOwner } from "../orgs/orgs.service";

export interface CreateUploadUrlParams {
  userId: string;
  kind: "avatar" | "org_logo";
  mimeType: string;
  orgId?: string;
}

export interface UploadUrlResult {
  uploadUrl: string;
  fileUrl: string;
  key: string;
  expiresIn: number;
  maxBytes: number;
}

export async function createUploadUrl(
  params: CreateUploadUrlParams
): Promise<UploadUrlResult> {
  const { userId, kind, mimeType, orgId } = params;

  // Validate MIME type
  if (!validateMime(kind, mimeType)) {
    const allowed = ["image/png", "image/jpeg", "image/jpg", "image/webp"];
    throw badRequest(
      `Invalid MIME type for ${kind}. Allowed types: ${allowed.join(", ")}`,
      "INVALID_MIME_TYPE"
    );
  }

  // Determine max bytes based on kind
  const maxBytes =
    kind === "avatar"
      ? env.UPLOAD_MAX_BYTES_AVATAR
      : env.UPLOAD_MAX_BYTES_ORG_LOGO;

  // If org_logo, verify user is owner of org
  if (kind === "org_logo") {
    if (!orgId) {
      throw badRequest("orgId is required for org_logo upload", "MISSING_ORG_ID");
    }
    await ensureUserIsOwner(userId, orgId);
  }

  // Generate file key
  const key =
    kind === "avatar"
      ? generateAvatarKey(userId, mimeType)
      : generateOrgLogoKey(orgId!, mimeType);

  // Create presigned PUT URL
  const uploadUrl = await getPresignedPutUrl({
    key,
    contentType: mimeType,
    expiresInSec: env.UPLOAD_URL_EXPIRES_SEC,
  });

  // Build public file URL
  const fileUrl = buildPublicUrl(key);

  return {
    uploadUrl,
    fileUrl,
    key,
    expiresIn: env.UPLOAD_URL_EXPIRES_SEC,
    maxBytes,
  };
}

export async function finalizeUpload(key: string): Promise<{
  valid: boolean;
  size?: number;
  contentType?: string;
  error?: string;
}> {
  // Check if object exists in S3
  const objectInfo = await headObject(key);

  if (!objectInfo.exists) {
    return {
      valid: false,
      error: "Object not found",
    };
  }

  // Determine file kind from key pattern
  let kind: "avatar" | "org_logo" | null = null;
  if (key.startsWith("users/") && key.includes("/avatar/")) {
    kind = "avatar";
  } else if (key.startsWith("orgs/") && key.includes("/logo/")) {
    kind = "org_logo";
  }

  if (!kind) {
    return {
      valid: false,
      error: "Invalid key pattern - must be avatar or org_logo",
    };
  }

  // Validate size against max bytes for the file kind
  const maxBytes =
    kind === "avatar"
      ? env.UPLOAD_MAX_BYTES_AVATAR
      : env.UPLOAD_MAX_BYTES_ORG_LOGO;

  if (objectInfo.size !== undefined && objectInfo.size > maxBytes) {
    return {
      valid: false,
      size: objectInfo.size,
      contentType: objectInfo.contentType,
      error: `File size (${objectInfo.size} bytes) exceeds maximum allowed size (${maxBytes} bytes)`,
    };
  }

  // Object exists and size is valid
  return {
    valid: true,
    size: objectInfo.size,
    contentType: objectInfo.contentType,
  };
}

