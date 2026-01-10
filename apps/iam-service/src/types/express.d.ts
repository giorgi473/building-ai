declare global {
  namespace Express {
    interface Request {
      user?: { userId: string; email: string };
      org?: { orgId: string; role: string };
    }
  }
}

export {};

