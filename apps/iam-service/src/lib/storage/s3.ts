import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { env } from "../../config/env";
import { logger } from "@iauristi/shared";

let s3Client: S3Client | null = null;

/**
 * Get or create S3 client instance
 */
function getS3Client(): S3Client | null {
  if (!env.S3_BUCKET || !env.S3_ACCESS_KEY_ID || !env.S3_SECRET_ACCESS_KEY) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("S3 configuration is required in production");
    }
    // In development, allow missing config (service can boot but uploads won't work)
    logger.warn("S3 configuration missing - file uploads will not work");
    return null;
  }

  if (!s3Client) {
    const config: {
      region: string;
      credentials: {
        accessKeyId: string;
        secretAccessKey: string;
      };
      endpoint?: string;
      forcePathStyle?: boolean;
    } = {
      region: env.S3_REGION,
      credentials: {
        accessKeyId: env.S3_ACCESS_KEY_ID,
        secretAccessKey: env.S3_SECRET_ACCESS_KEY,
      },
    };

    // Add endpoint for R2/MinIO
    if (env.S3_ENDPOINT) {
      config.endpoint = env.S3_ENDPOINT;
    }

    // Force path-style for MinIO
    if (env.S3_FORCE_PATH_STYLE) {
      config.forcePathStyle = true;
    }

    s3Client = new S3Client(config);
  }

  return s3Client;
}

/**
 * MIME type whitelist by file kind
 */
const MIME_WHITELIST: Record<string, string[]> = {
  avatar: ["image/png", "image/jpeg", "image/jpg", "image/webp"],
  org_logo: ["image/png", "image/jpeg", "image/jpg", "image/webp"],
  // Future: pdf: ["application/pdf"],
};

/**
 * Validate MIME type for a given file kind
 */
export function validateMime(kind: string, mimeType: string): boolean {
  const allowed = MIME_WHITELIST[kind];
  if (!allowed) {
    return false;
  }
  return allowed.includes(mimeType.toLowerCase());
}

/**
 * Get allowed MIME types for a file kind
 */
export function getAllowedMimeTypes(kind: string): string[] {
  return MIME_WHITELIST[kind] || [];
}

/**
 * Generate presigned PUT URL for file upload
 */
export async function getPresignedPutUrl({
  key,
  contentType,
  expiresInSec,
}: {
  key: string;
  contentType: string;
  expiresInSec: number;
}): Promise<string> {
  const client = getS3Client();
  if (!client) {
    throw new Error("S3 client not configured");
  }

  if (!env.S3_BUCKET) {
    throw new Error("S3_BUCKET is not configured");
  }

  const command = new PutObjectCommand({
    Bucket: env.S3_BUCKET,
    Key: key,
    ContentType: contentType,
  });

  const url = await getSignedUrl(client, command, {
    expiresIn: expiresInSec,
  });

  return url;
}

/**
 * Build public URL for a file key
 * Uses S3_PUBLIC_BASE_URL and ensures no double slashes
 */
export function buildPublicUrl(key: string): string {
  if (!env.S3_PUBLIC_BASE_URL) {
    throw new Error("S3_PUBLIC_BASE_URL is not configured");
  }

  // Remove trailing slash from base URL if present
  const baseUrl = env.S3_PUBLIC_BASE_URL.replace(/\/$/, "");
  // Remove leading slash from key if present
  const cleanKey = key.replace(/^\//, "");

  return `${baseUrl}/${cleanKey}`;
}

