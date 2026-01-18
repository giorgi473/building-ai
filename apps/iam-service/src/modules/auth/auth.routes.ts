import { Router } from "express";
import { register, login, refresh, logout, getMe } from "./auth.controller";
import { requireAuth } from "../../middleware/requireAuth";
import { rateLimit } from "@iauristi/shared";
import { env } from "../../config/env";
import type { RequestWithId } from "@iauristi/shared";

const router = Router();

/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Register a new user
 *     description: Creates a new user account and automatically creates a personal organization
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RegisterRequest'
 *     responses:
 *       201:
 *         description: User registered successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/RegisterResponse'
 *         headers:
 *           Set-Cookie:
 *             description: Refresh token cookie (HttpOnly)
 *             schema:
 *               type: string
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       429:
 *         description: Too many requests (rate limit exceeded)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *         headers:
 *           Retry-After:
 *             description: Seconds to wait before retrying
 *             schema:
 *               type: integer
 */
router.post(
  "/register",
  rateLimit({
    name: "auth.register",
    limit: 5,
    windowSec: 3600, // 1 hour
    keyGenerator: (req) => `ip:${req.ip || "unknown"}`,
    enabled: env.RATE_LIMIT_ENABLED && env.REDIS_ENABLED,
  }),
  register
);

/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: Login user
 *     description: Authenticates a user and returns access token
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/LoginRequest'
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/LoginResponse'
 *         headers:
 *           Set-Cookie:
 *             description: Refresh token cookie (HttpOnly)
 *             schema:
 *               type: string
 *       401:
 *         description: Invalid credentials
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       429:
 *         description: Too many requests (rate limit exceeded)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *         headers:
 *           Retry-After:
 *             description: Seconds to wait before retrying
 *             schema:
 *               type: integer
 */
router.post(
  "/login",
  rateLimit({
    name: "auth.login",
    limit: 10,
    windowSec: 600, // 10 minutes
    keyGenerator: (req) => `ip:${req.ip || "unknown"}`,
    enabled: env.RATE_LIMIT_ENABLED && env.REDIS_ENABLED,
  }),
  login
);

/**
 * @swagger
 * /auth/refresh:
 *   post:
 *     summary: Refresh access token
 *     description: Uses refresh token cookie to get a new access token
 *     tags: [Authentication]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Token refreshed successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/RefreshResponse'
 *         headers:
 *           Set-Cookie:
 *             description: New refresh token cookie (HttpOnly)
 *             schema:
 *               type: string
 *       400:
 *         description: Missing refresh token
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       401:
 *         description: Invalid or expired refresh token
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       429:
 *         description: Too many requests (rate limit exceeded)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *         headers:
 *           Retry-After:
 *             description: Seconds to wait before retrying
 *             schema:
 *               type: integer
 */
router.post(
  "/refresh",
  rateLimit({
    name: "auth.refresh",
    limit: 60,
    windowSec: 600, // 10 minutes
    keyGenerator: (req) => `ip:${req.ip || "unknown"}`,
    enabled: env.RATE_LIMIT_ENABLED && env.REDIS_ENABLED,
  }),
  refresh
);

/**
 * @swagger
 * /auth/logout:
 *   post:
 *     summary: Logout user
 *     description: Revokes refresh token and clears cookie
 *     tags: [Authentication]
 *     security:
 *       - cookieAuth: []
 *     responses:
 *       200:
 *         description: Logout successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Logged out successfully
 *       429:
 *         description: Too many requests (rate limit exceeded)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *         headers:
 *           Retry-After:
 *             description: Seconds to wait before retrying
 *             schema:
 *               type: integer
 */
router.post(
  "/logout",
  rateLimit({
    name: "auth.logout",
    limit: 30,
    windowSec: 600, // 10 minutes
    keyGenerator: (req: RequestWithId) => {
      // Use userId if authenticated, otherwise IP
      if (req.user?.userId) {
        return `user:${req.user.userId}`;
      }
      return `ip:${req.ip || "unknown"}`;
    },
    enabled: env.RATE_LIMIT_ENABLED && env.REDIS_ENABLED,
  }),
  logout
);

/**
 * @swagger
 * /auth/me:
 *   get:
 *     summary: Get current user
 *     description: Returns the authenticated user's information
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User information
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/User'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */
router.get("/me", requireAuth, getMe);

export default router;

