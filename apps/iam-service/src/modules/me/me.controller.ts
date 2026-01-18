import { Request, Response, NextFunction } from "express";
import type { RequestWithId } from "@iauristi/shared";
import { unauthorized } from "@iauristi/shared";
import { patchProfileSchema, patchSettingsSchema } from "./me.schema";
import {
  getProfile,
  updateProfile,
  getSettings,
  updateSettings,
  deleteAvatar,
} from "./me.service";
import { publishEvent } from "../../lib/events";

export async function getProfileHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw unauthorized("Authentication required");
    }

    const profile = await getProfile(req.user.userId);
    res.json(profile);
  } catch (error) {
    next(error);
  }
}

export async function patchProfileHandler(
  req: RequestWithId,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw unauthorized("Authentication required");
    }

    const data = patchProfileSchema.parse(req.body);
    const updatedProfile = await updateProfile(req.user.userId, data);

    // Track changed fields for event
    const changed: string[] = [];
    if (data.name !== undefined) changed.push("name");
    if (data.phone !== undefined) changed.push("phone");
    if (data.avatarUrl !== undefined) changed.push("avatarUrl");
    if (data.avatarKey !== undefined) changed.push("avatarKey");
    if (data.language !== undefined) changed.push("language");
    if (data.timezone !== undefined) changed.push("timezone");
    if (data.accountType !== undefined) changed.push("accountType");

    // Publish events (non-blocking)
    const eventBus = req.app.locals.eventBus;
    if (eventBus && changed.length > 0) {
      // Publish general profile updated event
      publishEvent(
        eventBus,
        "user.profile.updated",
        {
          userId: req.user.userId,
          changed,
        },
        req.requestId,
        {
          userId: req.user.userId,
        }
      );

      // Publish avatar updated event if avatar fields changed
      if (data.avatarUrl !== undefined || data.avatarKey !== undefined) {
        publishEvent(
          eventBus,
          "user.avatar.updated",
          {
            userId: req.user.userId,
            avatarUrl: updatedProfile.avatarUrl,
            avatarKey: data.avatarKey || null,
          },
          req.requestId,
          {
            userId: req.user.userId,
          }
        );
      }
    }

    res.json(updatedProfile);
  } catch (error) {
    next(error);
  }
}

export async function getSettingsHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw unauthorized("Authentication required");
    }

    const settings = await getSettings(req.user.userId);
    res.json(settings);
  } catch (error) {
    next(error);
  }
}

export async function patchSettingsHandler(
  req: RequestWithId,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw unauthorized("Authentication required");
    }

    const data = patchSettingsSchema.parse(req.body);
    const updatedSettings = await updateSettings(req.user.userId, data);

    // Track changed fields for event
    const changed: string[] = [];
    if (data.notifications !== undefined) changed.push("notifications");
    if (data.defaultOrgId !== undefined) changed.push("defaultOrgId");
    if (data.preferences !== undefined) changed.push("preferences");

    // Publish event (non-blocking)
    const eventBus = req.app.locals.eventBus;
    if (eventBus && changed.length > 0) {
      publishEvent(
        eventBus,
        "user.settings.updated",
        {
          userId: req.user.userId,
          changed,
        },
        req.requestId,
        {
          userId: req.user.userId,
        }
      );
    }

    res.json(updatedSettings);
  } catch (error) {
    next(error);
  }
}

export async function deleteAvatarHandler(
  req: RequestWithId,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.user) {
      throw unauthorized("Authentication required");
    }

    const updatedProfile = await deleteAvatar(req.user.userId);

    // Publish avatar updated event
    const eventBus = req.app.locals.eventBus;
    if (eventBus) {
      publishEvent(
        eventBus,
        "user.avatar.updated",
        {
          userId: req.user.userId,
          avatarUrl: null,
          avatarKey: null,
        },
        req.requestId,
        {
          userId: req.user.userId,
        }
      );
    }

    res.json(updatedProfile);
  } catch (error) {
    next(error);
  }
}

