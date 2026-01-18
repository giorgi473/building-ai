import { Request, Response, NextFunction } from "express";
import type { RequestWithId } from "@iauristi/shared";
import { unauthorized } from "@iauristi/shared";
import { createUploadUrlSchema, finalizeUploadRequestSchema } from "./files.schema";
import { createUploadUrl, finalizeUpload } from "./files.service";
import { publishEvent } from "../../lib/events";

export async function createUploadUrlHandler(
  req: RequestWithId,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    // Require authentication
    if (!req.user) {
      throw unauthorized("Authentication required");
    }

    // Parse and validate request body
    const data = createUploadUrlSchema.parse(req.body);

    // Create upload URL
    const result = await createUploadUrl({
      userId: req.user.userId,
      kind: data.kind,
      mimeType: data.mimeType,
      orgId: data.orgId,
    });

    // Publish event (non-blocking, optional)
    const eventBus = req.app.locals.eventBus;
    if (eventBus) {
      publishEvent(
        eventBus,
        "file.upload_url.issued",
        {
          userId: req.user.userId,
          kind: data.kind,
          key: result.key,
        },
        req.requestId,
        {
          userId: req.user.userId,
        }
      );
    }

    res.json(result);
  } catch (error) {
    next(error);
  }
}

export async function finalizeUploadHandler(
  req: RequestWithId,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    // Require authentication
    if (!req.user) {
      throw unauthorized("Authentication required");
    }

    // Parse and validate request body
    const data = finalizeUploadRequestSchema.parse(req.body);

    // Finalize upload (validate object exists and size)
    const result = await finalizeUpload(data.key);

    res.json(result);
  } catch (error) {
    next(error);
  }
}

