import type { Request, Response, NextFunction } from 'express';
import { db } from '../db/store.ts';
import { verifySessionToken } from '../services/authService.ts';
import type { UserDoc, UserRole } from '../types/domain.ts';

declare global {
  namespace Express {
    interface Request {
      user?: UserDoc;
    }
  }
}

function extractToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (req.cookies?.mltc_session) {
    return String(req.cookies.mltc_session);
  }
  return null;
}

export async function authenticateOptional(req: Request, _res: Response, next: NextFunction) {
  const token = extractToken(req);
  if (!token) return next();
  const payload = verifySessionToken(token);
  if (!payload) return next();
  const user = await db.findById('users', payload.sub);
  if (user && user.isActive) {
    req.user = user;
  }
  return next();
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = extractToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }
  const payload = verifySessionToken(token);
  if (!payload) {
    return res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
  }
  const user = await db.findById('users', payload.sub);
  if (!user || !user.isActive) {
    return res.status(401).json({ error: 'Account is inactive or unavailable.' });
  }
  req.user = user;
  return next();
}

export function requireRoles(...allowed: UserRole[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!allowed.includes(req.user.role)) {
      return res.status(403).json({ error: 'Forbidden: insufficient permissions for this action.' });
    }
    return next();
  };
}

export function requireVerifiedEmail(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  if (!req.user.emailVerified) {
    return res.status(403).json({
      error: 'Email verification is mandatory before enrolling or making course payments.',
      code: 'EMAIL_NOT_VERIFIED',
    });
  }
  return next();
}
