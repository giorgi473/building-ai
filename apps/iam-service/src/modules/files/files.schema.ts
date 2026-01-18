import { z } from "zod";

export const createUploadUrlSchema = z
  .object({
    kind: z.enum(["avatar", "org_logo"]),
    mimeType: z.string().min(1, "MIME type is required"),
    orgId: z.string().uuid().optional(),
  })
  .refine(
    (data) => {
      // orgId is required when kind is org_logo
      if (data.kind === "org_logo" && !data.orgId) {
        return false;
      }
      return true;
    },
    {
      message: "orgId is required when kind is org_logo",
      path: ["orgId"],
    }
  );

export const uploadUrlResponseSchema = z.object({
  uploadUrl: z.string().url(),
  fileUrl: z.string().url(),
  key: z.string(),
  expiresIn: z.number(),
  maxBytes: z.number(),
});

export const finalizeUploadRequestSchema = z.object({
  key: z.string().min(1, "Key is required"),
});

export const finalizeUploadResponseSchema = z.object({
  valid: z.boolean(),
  size: z.number().optional(),
  contentType: z.string().optional(),
  error: z.string().optional(),
});

export type CreateUploadUrlInput = z.infer<typeof createUploadUrlSchema>;
export type UploadUrlResponse = z.infer<typeof uploadUrlResponseSchema>;
export type FinalizeUploadRequest = z.infer<typeof finalizeUploadRequestSchema>;
export type FinalizeUploadResponse = z.infer<typeof finalizeUploadResponseSchema>;

