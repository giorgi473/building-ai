# IAM Service - API Documentation & Testing Guide

This guide provides comprehensive instructions for testing the IAM Service API endpoints using Postman and accessing Swagger documentation.

## Table of Contents

- [Swagger API Documentation](#swagger-api-documentation)
- [Prerequisites](#prerequisites)
- [Base Configuration](#base-configuration)
- [Authentication Flow](#authentication-flow)
- [Endpoints](#endpoints)
  - [Health & Ready](#health--ready)
  - [Authentication](#authentication)
  - [Organizations](#organizations)
  - [Invites](#invites)
  - [Members](#members)
  - [Lawyer Profile](#lawyer-profile)
- [Postman Setup Tips](#postman-setup-tips)

## Swagger API Documentation

The IAM Service includes comprehensive Swagger/OpenAPI documentation that provides interactive API exploration and testing capabilities.

### Accessing Swagger UI

Once the IAM service is running, access the Swagger UI at:

**URL**: `http://localhost:3001/api-docs`

### Features

- **Interactive API Explorer**: Test all endpoints directly from your browser
- **Request/Response Schemas**: View detailed request and response schemas
- **Authentication Support**: Test authenticated endpoints with Bearer tokens
- **Try It Out**: Execute API calls and see responses in real-time
- **Schema Validation**: Understand required fields and data types

### Using Swagger UI

1. **Start the IAM Service**:
   ```bash
   cd apps/iam-service
   pnpm dev
   ```

2. **Open Swagger UI**: Navigate to `http://localhost:3001/api-docs` in your browser

3. **Authenticate**:
   - Click the "Authorize" button at the top
   - Enter your Bearer token (obtained from login/register)
   - Click "Authorize" and "Close"

4. **Test Endpoints**:
   - Expand any endpoint section
   - Click "Try it out"
   - Fill in required parameters and request body
   - Click "Execute" to send the request
   - View the response below

### Swagger Documentation Includes

- ✅ All API endpoints with descriptions
- ✅ Request/response schemas
- ✅ Authentication requirements
- ✅ Parameter descriptions
- ✅ Error response formats
- ✅ Example values for all fields

### OpenAPI Specification

The OpenAPI specification is automatically generated from JSDoc comments in the route files. The spec can be accessed at:

**JSON**: `http://localhost:3001/api-docs/swagger.json`

This can be imported into:
- Postman (for collection generation)
- Insomnia
- Other API testing tools
- API documentation generators

---

## Prerequisites

- IAM Service running on `http://localhost:3001` (default port)
- Postman installed
- Database connection configured and migrations run

## Production Deployment

### Database Migrations

**IMPORTANT**: Before running the service in production, ensure migrations are applied:

```bash
# Production migration (applies pending migrations without prompts)
pnpm prisma migrate deploy

# Generate Prisma Client
pnpm prisma generate
```

**Note**: The `user_profile_settings` migration includes:
- Converting `User.language` from `TEXT` to `Language` enum (default: `ka`)
- Converting `User.name` from `TEXT NOT NULL` to `TEXT` (nullable)
- Creating `UserSettings` table

**Migration Safety**:
- Existing `language` values must be one of: `ka`, `en`, `ru`, or `NULL` (NULL becomes `ka`)
- If any users have invalid language values, the migration will fail
- Existing `name` values remain unchanged (column becomes nullable)

## Base Configuration

- **Base URL**: `http://localhost:3001`
- **Content-Type**: `application/json` (for POST/PUT/PATCH requests)

## Authentication Flow

The IAM service uses JWT tokens for authentication:

1. **Access Token**: Short-lived token (default: 15 minutes) sent in `Authorization: Bearer <token>` header
2. **Refresh Token**: Long-lived token (default: 7 days) stored in HttpOnly cookie

### Important Notes

- After login/register, save the `accessToken` from the response body
- The `refreshToken` is automatically stored in cookies (Postman handles this automatically)
- For authenticated requests, use: `Authorization: Bearer <accessToken>`
- For organization-scoped requests, include: `x-org-id: <orgId>` header

---

## Endpoints

### Health & Ready

#### Health Check
```
GET /health
```

**Headers**: None

**Expected Response** (200):
```json
{
  "status": "ok",
  "service": "iam"
}
```

#### Ready Check
```
GET /ready
```

**Headers**: None

**Expected Response** (200):
```json
{
  "status": "ready",
  "service": "iam",
  "checks": {
    "database": "ok"
  }
}
```

---

### Authentication

#### Register User
```
POST /auth/register
```

**Headers**:
```
Content-Type: application/json
```

**Body**:
```json
{
  "email": "user@example.com",
  "password": "password123",
  "name": "John Doe"
}
```

**Validation**:
- `email`: Valid email format
- `password`: Minimum 8 characters
- `name`: Required, non-empty

**Expected Response** (201):
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "name": "John Doe",
    "language": null,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  },
  "org": {
    "id": "uuid",
    "name": "John Doe's Personal Organization",
    "type": "individual",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

**Notes**:
- Automatically creates a personal organization for the user
- Sets `refreshToken` cookie (HttpOnly)
- Save the `accessToken` for subsequent requests

---

#### Login
```
POST /auth/login
```

**Headers**:
```
Content-Type: application/json
```

**Body**:
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Expected Response** (200):
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "name": "John Doe",
    "language": null,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

**Notes**:
- Sets `refreshToken` cookie (HttpOnly)
- Save the `accessToken` for subsequent requests

---

#### Refresh Token
```
POST /auth/refresh
```

**Headers**: None (uses cookie)

**Body**: None

**Expected Response** (200):
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Notes**:
- Requires `refreshToken` cookie from login/register
- Rotates the refresh token (new token issued)
- Postman automatically sends cookies if cookies are enabled

---

#### Logout
```
POST /auth/logout
```

**Headers**: None (uses cookie)

**Body**: None

**Expected Response** (200):
```json
{
  "message": "Logged out successfully"
}
```

**Notes**:
- Revokes the refresh token
- Clears the `refreshToken` cookie

---

#### Get Current User (Me)
```
GET /auth/me
```

**Headers**:
```
Authorization: Bearer <accessToken>
```

**Expected Response** (200):
```json
{
  "id": "uuid",
  "email": "user@example.com",
  "name": "John Doe",
  "language": null,
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

---

### Organizations

#### Create Organization
```
POST /orgs
```

**Headers**:
```
Authorization: Bearer <accessToken>
Content-Type: application/json
```

**Body**:
```json
{
  "name": "My Law Firm",
  "type": "law_firm"
}
```

**Validation**:
- `name`: Required, non-empty
- `type`: One of: `"law_firm"`, `"business"`, `"individual"`

**Expected Response** (201):
```json
{
  "org": {
    "id": "uuid",
    "name": "My Law Firm",
    "type": "law_firm",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  },
  "membership": {
    "id": "uuid",
    "userId": "uuid",
    "orgId": "uuid",
    "role": "owner",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

**Notes**:
- Creator automatically becomes `owner` of the organization
- Save the `org.id` for organization-scoped requests

---

#### Get My Organizations
```
GET /orgs/me
```

**Headers**:
```
Authorization: Bearer <accessToken>
```

**Expected Response** (200):
```json
[
  {
    "id": "uuid",
    "name": "My Law Firm",
    "type": "law_firm",
    "role": "owner",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
]
```

---

### Invites

#### Create Invite
```
POST /orgs/:orgId/invites
```

**Headers**:
```
Authorization: Bearer <accessToken>
x-org-id: <orgId>
Content-Type: application/json
```

**URL Parameters**:
- `orgId`: Organization UUID

**Body**:
```json
{
  "email": "invitee@example.com",
  "role": "lawyer",
  "expiresInDays": 7
}
```

**Validation**:
- `email`: Valid email format (automatically lowercased)
- `role`: One of: `"owner"`, `"lawyer"`, `"paralegal"`, `"staff"`, `"client"` (default: `"lawyer"`)
- `expiresInDays`: Integer between 1-30 (default: 7)

**Expected Response** (201):
```json
{
  "inviteId": "uuid",
  "email": "invitee@example.com",
  "role": "lawyer",
  "expiresAt": "2024-01-08T00:00:00.000Z",
  "inviteToken": "token-string"
}
```

**Notes**:
- Requires `owner` role in the organization
- `orgId` in URL must match `x-org-id` header
- Save the `inviteToken` for accepting the invite

---

#### Accept Invite
```
POST /orgs/invites/accept
```

**Headers**:
```
Authorization: Bearer <accessToken>
Content-Type: application/json
```

**Body**:
```json
{
  "token": "invite-token-from-create-invite-response"
}
```

**Expected Response** (200):
```json
{
  "membership": {
    "id": "uuid",
    "userId": "uuid",
    "orgId": "uuid",
    "role": "lawyer",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  },
  "org": {
    "id": "uuid",
    "name": "My Law Firm",
    "type": "law_firm",
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

**Notes**:
- User must be authenticated
- Token must be valid and not expired
- User must match the email the invite was sent to

---

#### List Invites
```
GET /orgs/:orgId/invites
```

**Headers**:
```
Authorization: Bearer <accessToken>
x-org-id: <orgId>
```

**URL Parameters**:
- `orgId`: Organization UUID

**Expected Response** (200):
```json
{
  "invites": [
    {
      "id": "uuid",
      "email": "invitee@example.com",
      "role": "lawyer",
      "expiresAt": "2024-01-08T00:00:00.000Z",
      "acceptedAt": null,
      "revokedAt": null,
      "createdAt": "2024-01-01T00:00:00.000Z",
      "status": "pending"
    }
  ]
}
```

**Notes**:
- Requires `owner` role in the organization
- `orgId` in URL must match `x-org-id` header
- Status can be: `"pending"`, `"accepted"`, `"revoked"`, `"expired"`

---

#### Revoke Invite
```
DELETE /orgs/:orgId/invites/:inviteId
```

**Headers**:
```
Authorization: Bearer <accessToken>
x-org-id: <orgId>
```

**URL Parameters**:
- `orgId`: Organization UUID
- `inviteId`: Invite UUID

**Body**: None

**Expected Response** (200):
```json
{
  "message": "Invite revoked successfully"
}
```

**Notes**:
- Requires `owner` role in the organization
- `orgId` in URL must match `x-org-id` header

---

### Members

#### List Members
```
GET /orgs/:orgId/members
```

**Headers**:
```
Authorization: Bearer <accessToken>
x-org-id: <orgId>
```

**URL Parameters**:
- `orgId`: Organization UUID

**Expected Response** (200):
```json
{
  "members": [
    {
      "userId": "uuid",
      "email": "user@example.com",
      "name": "John Doe",
      "role": "owner",
      "createdAt": "2024-01-01T00:00:00.000Z",
      "updatedAt": "2024-01-01T00:00:00.000Z"
    }
  ]
}
```

**Notes**:
- Requires `owner` role in the organization
- `orgId` in URL must match `x-org-id` header

---

#### Update Member Role
```
PATCH /orgs/:orgId/members/:userId
```

**Headers**:
```
Authorization: Bearer <accessToken>
x-org-id: <orgId>
Content-Type: application/json
```

**URL Parameters**:
- `orgId`: Organization UUID
- `userId`: User UUID

**Body**:
```json
{
  "role": "paralegal"
}
```

**Validation**:
- `role`: One of: `"owner"`, `"lawyer"`, `"paralegal"`, `"staff"`, `"client"`

**Expected Response** (200):
```json
{
  "userId": "uuid",
  "email": "user@example.com",
  "name": "John Doe",
  "role": "paralegal",
  "createdAt": "2024-01-01T00:00:00.000Z",
  "updatedAt": "2024-01-01T00:00:00.000Z"
}
```

**Notes**:
- Requires `owner` role in the organization
- `orgId` in URL must match `x-org-id` header
- Cannot change role if user is the last owner
- Cannot change your own role

---

#### Remove Member
```
DELETE /orgs/:orgId/members/:userId
```

**Headers**:
```
Authorization: Bearer <accessToken>
x-org-id: <orgId>
```

**URL Parameters**:
- `orgId`: Organization UUID
- `userId`: User UUID

**Body**: None

**Expected Response** (200):
```json
{
  "message": "Member removed successfully"
}
```

**Notes**:
- Requires `owner` role in the organization
- `orgId` in URL must match `x-org-id` header
- Cannot remove the last owner
- Cannot remove yourself

---

### Lawyer Profile

#### Create/Update Lawyer Profile
```
PUT /lawyer-profile/me
```

**Headers**:
```
Authorization: Bearer <accessToken>
x-org-id: <orgId>
Content-Type: application/json
```

**Body**:
```json
{
  "fields": ["civil", "administrative"]
}
```

**Validation**:
- `fields`: Array of 1-3 unique values from: `"civil"`, `"administrative"`, `"criminal"`

**Expected Response** (200):
```json
{
  "lawyerProfile": {
    "id": "uuid",
    "userId": "uuid",
    "orgId": "uuid",
    "fields": ["civil", "administrative"],
    "isActive": true,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

**Notes**:
- Requires `owner` or `lawyer` role in the organization
- Profile is scoped to user + organization combination
- Fields must be unique in the array

---

#### Get Lawyer Profile
```
GET /lawyer-profile/me
```

**Headers**:
```
Authorization: Bearer <accessToken>
x-org-id: <orgId>
```

**Expected Response** (200):
```json
{
  "lawyerProfile": {
    "id": "uuid",
    "userId": "uuid",
    "orgId": "uuid",
    "fields": ["civil", "administrative"],
    "isActive": true,
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

**Notes**:
- Requires `owner` or `lawyer` role in the organization
- Returns `null` if profile doesn't exist

---

## Postman Setup Tips

### 1. Environment Variables

Create a Postman environment with these variables:

- `baseUrl`: `http://localhost:3001`
- `accessToken`: (will be set after login/register)
- `orgId`: (will be set after creating/getting organizations)
- `userId`: (will be set after login/register)

### 2. Automatic Token Management

Create a **Pre-request Script** in your collection:

```javascript
// Set Authorization header if accessToken exists
if (pm.environment.get("accessToken")) {
    pm.request.headers.add({
        key: "Authorization",
        value: "Bearer " + pm.environment.get("accessToken")
    });
}
```

### 3. Save Tokens Automatically

Add a **Test Script** to login/register requests:

```javascript
// Save accessToken from response
if (pm.response.code === 200 || pm.response.code === 201) {
    const jsonData = pm.response.json();
    if (jsonData.accessToken) {
        pm.environment.set("accessToken", jsonData.accessToken);
    }
    if (jsonData.user && jsonData.user.id) {
        pm.environment.set("userId", jsonData.user.id);
    }
    if (jsonData.org && jsonData.org.id) {
        pm.environment.set("orgId", jsonData.org.id);
    }
}
```

### 4. Cookie Handling

- Postman automatically handles cookies if **"Send cookies"** is enabled in Settings
- Go to **Settings → General → Cookies** to enable automatic cookie handling
- Cookies are stored per domain automatically

### 5. Collection Structure

Organize your requests in folders:

```
IAM Service
├── Health
│   ├── Health Check
│   └── Ready Check
├── Auth
│   ├── Register
│   ├── Login
│   ├── Refresh Token
│   ├── Logout
│   └── Get Me
├── Organizations
│   ├── Create Organization
│   └── Get My Organizations
├── Invites
│   ├── Create Invite
│   ├── Accept Invite
│   ├── List Invites
│   └── Revoke Invite
├── Members
│   ├── List Members
│   ├── Update Member Role
│   └── Remove Member
└── Lawyer Profile
    ├── Create/Update Profile
    └── Get Profile
```

### 6. Testing Workflow Example

1. **Health Check**: `GET /health`
2. **Register**: `POST /auth/register` → Save `accessToken` and `orgId`
3. **Get Me**: `GET /auth/me` → Verify user data
4. **Create Organization**: `POST /orgs` → Save new `orgId`
5. **Create Invite**: `POST /orgs/:orgId/invites` → Save `inviteToken`
6. **Login as Invitee**: `POST /auth/login` → Use different user
7. **Accept Invite**: `POST /orgs/invites/accept` → Use saved `inviteToken`
8. **List Members**: `GET /orgs/:orgId/members` → Verify invitee is member
9. **Update Lawyer Profile**: `PUT /lawyer-profile/me` → Set fields
10. **Get Lawyer Profile**: `GET /lawyer-profile/me` → Verify profile

### 7. Error Handling

Common error responses:

**401 Unauthorized**:
```json
{
  "error": "Authentication required",
  "code": "UNAUTHORIZED"
}
```

**403 Forbidden**:
```json
{
  "error": "User is not a member of this organization",
  "code": "FORBIDDEN"
}
```

**400 Bad Request**:
```json
{
  "error": "Invalid email format",
  "code": "VALIDATION_ERROR",
  "details": [...]
}
```

**404 Not Found**:
```json
{
  "error": "Resource not found",
  "code": "NOT_FOUND"
}
```

---

## Troubleshooting

### Cookies Not Working

- Ensure **"Send cookies"** is enabled in Postman settings
- Check that cookies are being set in the response (View → Show Postman Console)
- Manually add cookies: **Cookies** button → Add cookie for `localhost`

### Token Expired

- Use `POST /auth/refresh` to get a new access token
- Or login again to get a fresh token

### Organization Context Issues

- Ensure `x-org-id` header matches the `orgId` in the URL
- Verify you're a member of the organization
- Check your role has required permissions (owner/lawyer)

### Validation Errors

- Check request body matches schema requirements
- Verify email format, password length, enum values
- Review error response `details` array for specific field errors

