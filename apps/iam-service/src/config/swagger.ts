import swaggerJsdoc from "swagger-jsdoc";
import { env } from "./env";

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "IAM Service API",
      version: "1.0.0",
      description: "Identity and Access Management Service API Documentation",
      contact: {
        name: "Iauristi Team",
      },
    },
    servers: [
      {
        url: `http://localhost:${env.PORT}`,
        description: "Development server",
      },
    ],
    
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "JWT access token",
        },
        cookieAuth: {
          type: "apiKey",
          in: "cookie",
          name: "refreshToken",
          description: "Refresh token stored in HttpOnly cookie",
        },
      },
      schemas: {
        Error: {
          type: "object",
          properties: {
            error: {
              type: "string",
              description: "Error message",
            },
            code: {
              type: "string",
              description: "Error code",
            },
            details: {
              type: "array",
              items: {
                type: "object",
              },
              description: "Validation error details",
            },
          },
        },
        User: {
          type: "object",
          properties: {
            id: {
              type: "string",
              format: "uuid",
            },
            email: {
              type: "string",
              format: "email",
            },
            name: {
              type: "string",
            },
            language: {
              type: "string",
              nullable: true,
            },
            createdAt: {
              type: "string",
              format: "date-time",
            },
            updatedAt: {
              type: "string",
              format: "date-time",
            },
          },
        },
        Organization: {
          type: "object",
          properties: {
            id: {
              type: "string",
              format: "uuid",
            },
            name: {
              type: "string",
            },
            type: {
              type: "string",
              enum: ["law_firm", "business", "individual"],
            },
            createdAt: {
              type: "string",
              format: "date-time",
            },
            updatedAt: {
              type: "string",
              format: "date-time",
            },
          },
        },
        Membership: {
          type: "object",
          properties: {
            id: {
              type: "string",
              format: "uuid",
            },
            userId: {
              type: "string",
              format: "uuid",
            },
            orgId: {
              type: "string",
              format: "uuid",
            },
            role: {
              type: "string",
              enum: ["owner", "lawyer", "paralegal", "staff", "client"],
            },
            createdAt: {
              type: "string",
              format: "date-time",
            },
            updatedAt: {
              type: "string",
              format: "date-time",
            },
          },
        },
        RegisterRequest: {
          type: "object",
          required: ["email", "password", "name"],
          properties: {
            email: {
              type: "string",
              format: "email",
              example: "user@example.com",
            },
            password: {
              type: "string",
              minLength: 8,
              example: "password123",
            },
            name: {
              type: "string",
              example: "John Doe",
            },
          },
        },
        LoginRequest: {
          type: "object",
          required: ["email", "password"],
          properties: {
            email: {
              type: "string",
              format: "email",
              example: "user@example.com",
            },
            password: {
              type: "string",
              example: "password123",
            },
          },
        },
        RegisterResponse: {
          type: "object",
          properties: {
            accessToken: {
              type: "string",
            },
            user: {
              $ref: "#/components/schemas/User",
            },
            org: {
              $ref: "#/components/schemas/Organization",
            },
          },
        },
        LoginResponse: {
          type: "object",
          properties: {
            accessToken: {
              type: "string",
            },
            user: {
              $ref: "#/components/schemas/User",
            },
          },
        },
        RefreshResponse: {
          type: "object",
          properties: {
            accessToken: {
              type: "string",
            },
          },
        },
        CreateOrgRequest: {
          type: "object",
          required: ["name", "type"],
          properties: {
            name: {
              type: "string",
              example: "My Law Firm",
            },
            type: {
              type: "string",
              enum: ["law_firm", "business", "individual"],
              example: "law_firm",
            },
          },
        },
        CreateOrgResponse: {
          type: "object",
          properties: {
            org: {
              $ref: "#/components/schemas/Organization",
            },
            membership: {
              $ref: "#/components/schemas/Membership",
            },
          },
        },
        UserOrgResponse: {
          type: "object",
          properties: {
            id: {
              type: "string",
              format: "uuid",
            },
            name: {
              type: "string",
            },
            type: {
              type: "string",
            },
            role: {
              type: "string",
            },
            createdAt: {
              type: "string",
              format: "date-time",
            },
            updatedAt: {
              type: "string",
              format: "date-time",
            },
          },
        },
        CreateInviteRequest: {
          type: "object",
          required: ["email"],
          properties: {
            email: {
              type: "string",
              format: "email",
              example: "invitee@example.com",
            },
            role: {
              type: "string",
              enum: ["owner", "lawyer", "paralegal", "staff", "client"],
              default: "lawyer",
              example: "lawyer",
            },
            expiresInDays: {
              type: "integer",
              minimum: 1,
              maximum: 30,
              default: 7,
              example: 7,
            },
          },
        },
        CreateInviteResponse: {
          type: "object",
          properties: {
            inviteId: {
              type: "string",
              format: "uuid",
            },
            email: {
              type: "string",
            },
            role: {
              type: "string",
            },
            expiresAt: {
              type: "string",
              format: "date-time",
            },
            inviteToken: {
              type: "string",
            },
          },
        },
        AcceptInviteRequest: {
          type: "object",
          required: ["token"],
          properties: {
            token: {
              type: "string",
              example: "invite-token-string",
            },
          },
        },
        AcceptInviteResponse: {
          type: "object",
          properties: {
            membership: {
              $ref: "#/components/schemas/Membership",
            },
            org: {
              $ref: "#/components/schemas/Organization",
            },
          },
        },
        Invite: {
          type: "object",
          properties: {
            id: {
              type: "string",
              format: "uuid",
            },
            email: {
              type: "string",
            },
            role: {
              type: "string",
            },
            expiresAt: {
              type: "string",
              format: "date-time",
            },
            acceptedAt: {
              type: "string",
              format: "date-time",
              nullable: true,
            },
            revokedAt: {
              type: "string",
              format: "date-time",
              nullable: true,
            },
            createdAt: {
              type: "string",
              format: "date-time",
            },
            status: {
              type: "string",
              enum: ["pending", "accepted", "revoked", "expired"],
            },
          },
        },
        Member: {
          type: "object",
          properties: {
            userId: {
              type: "string",
              format: "uuid",
            },
            email: {
              type: "string",
            },
            name: {
              type: "string",
            },
            role: {
              type: "string",
            },
            createdAt: {
              type: "string",
              format: "date-time",
            },
            updatedAt: {
              type: "string",
              format: "date-time",
            },
          },
        },
        UpdateMemberRoleRequest: {
          type: "object",
          required: ["role"],
          properties: {
            role: {
              type: "string",
              enum: ["owner", "lawyer", "paralegal", "staff", "client"],
              example: "paralegal",
            },
          },
        },
        LawyerProfile: {
          type: "object",
          properties: {
            id: {
              type: "string",
              format: "uuid",
            },
            userId: {
              type: "string",
              format: "uuid",
            },
            orgId: {
              type: "string",
              format: "uuid",
            },
            fields: {
              type: "array",
              items: {
                type: "string",
                enum: ["civil", "administrative", "criminal"],
              },
              minItems: 1,
              maxItems: 3,
            },
            isActive: {
              type: "boolean",
            },
            createdAt: {
              type: "string",
              format: "date-time",
            },
            updatedAt: {
              type: "string",
              format: "date-time",
            },
          },
        },
        UpsertLawyerProfileRequest: {
          type: "object",
          required: ["fields"],
          properties: {
            fields: {
              type: "array",
              items: {
                type: "string",
                enum: ["civil", "administrative", "criminal"],
              },
              minItems: 1,
              maxItems: 3,
              example: ["civil", "administrative"],
            },
          },
        },
        HealthResponse: {
          type: "object",
          properties: {
            status: {
              type: "string",
              example: "ok",
            },
            service: {
              type: "string",
              example: "iam",
            },
          },
        },
        ReadyResponse: {
          type: "object",
          properties: {
            status: {
              type: "string",
              example: "ready",
            },
            service: {
              type: "string",
              example: "iam",
            },
            checks: {
              type: "object",
              properties: {
                database: {
                  type: "string",
                  example: "ok",
                },
              },
            },
          },
        },
        ProfileResponse: {
          type: "object",
          properties: {
            id: {
              type: "string",
              format: "uuid",
            },
            email: {
              type: "string",
              format: "email",
            },
            name: {
              type: "string",
              nullable: true,
            },
            phone: {
              type: "string",
              nullable: true,
            },
            avatarUrl: {
              type: "string",
              format: "uri",
              nullable: true,
            },
            language: {
              type: "string",
              enum: ["ka", "en", "ru"],
            },
            timezone: {
              type: "string",
            },
            accountType: {
              type: "string",
              enum: ["person", "lawyer", "business_owner"],
            },
            createdAt: {
              type: "string",
              format: "date-time",
            },
          },
        },
        SettingsResponse: {
          type: "object",
          properties: {
            notifications: {
              type: "object",
              description: "Notification preferences",
            },
            preferences: {
              type: "object",
              description: "User preferences",
            },
            defaultOrgId: {
              type: "string",
              format: "uuid",
              nullable: true,
            },
          },
        },
        PatchSettingsRequest: {
          type: "object",
          properties: {
            notifications: {
              type: "object",
              description: "Notification preferences to update",
            },
            preferences: {
              type: "object",
              description: "User preferences to update",
            },
            defaultOrgId: {
              type: "string",
              format: "uuid",
              nullable: true,
              description: "Default organization ID (must be an org the user is a member of)",
            },
          },
        },
      },
    },
    tags: [
      {
        name: "Health",
        description: "Health check endpoints",
      },
      {
        name: "Authentication",
        description: "User authentication and authorization",
      },
      {
        name: "Email Verification",
        description: "Email verification management",
      },
      {
        name: "Password Reset",
        description: "Password reset functionality",
      },
      {
        name: "User Profile",
        description: "User profile management",
      },
      {
        name: "User Settings",
        description: "User settings management",
      },
      {
        name: "Files",
        description: "File upload and management",
      },
      {
        name: "Organizations",
        description: "Organization management",
      },
      {
        name: "Invites",
        description: "Organization invitation management",
      },
      {
        name: "Members",
        description: "Organization member management",
      },
      {
        name: "Lawyer Profile",
        description: "Lawyer profile management",
      },
    ],
  },
  apis: [
    "./src/routes/*.ts",
    "./src/modules/**/*.routes.ts",
  ],
};

export const swaggerSpec = swaggerJsdoc(options);

