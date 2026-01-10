import { Router } from "express";
import { upsert, getMe } from "./lawyerProfile.controller";
import { requireAuth } from "../../middleware/requireAuth";
import { requireOrg } from "../../middleware/requireOrg";

const router = Router();

router.put("/me", requireAuth, requireOrg, upsert);
router.get("/me", requireAuth, requireOrg, getMe);

export default router;

