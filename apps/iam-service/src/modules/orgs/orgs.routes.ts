import { Router } from "express";
import { create, getMe } from "./orgs.controller";
import { requireAuth } from "../../middleware/requireAuth";

const router = Router();

router.post("/", requireAuth, create);
router.get("/me", requireAuth, getMe);

export default router;

