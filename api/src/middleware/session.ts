import { createHmac, timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import type { StaffRole } from '@prisma/client';
import { isLoopbackOrigin, loadConfig } from '../config';
import { prisma } from '../db';
import { HttpError } from '../lib/http';
import { hasVerifiedContact } from '../lib/staff-status';

// VM-001 gates (research R-07). An account that must change its password after an emergency reset (FR-072), or that
// has no verified contact yet (existing staff, SET-14 item 2), reaches only the routes that resolve that, plus
// sign-out and the current-user route. This also holds sessions opened before the upgrade.
export type SessionMode = 'ACTIVE' | 'VERIFICATION_REQUIRED' | 'PASSWORD_CHANGE_REQUIRED';

export function sessionMode(user: { mustChangePassword: boolean; emailVerifiedAt: Date | null; phoneVerifiedAt: Date | null }): SessionMode {
  if (user.mustChangePassword) return 'PASSWORD_CHANGE_REQUIRED';
  return hasVerifiedContact(user) ? 'ACTIVE' : 'VERIFICATION_REQUIRED';
}

const ALWAYS_OPEN = ['/api/auth/me', '/api/auth/logout'];
const OPEN_BY_MODE: Record<Exclude<SessionMode, 'ACTIVE'>, string[]> = {
  VERIFICATION_REQUIRED: ['/api/auth/contacts', '/api/auth/contacts/verify', '/api/auth/contacts/resend'],
  PASSWORD_CHANGE_REQUIRED: ['/api/auth/password'],
};
const GATE_MESSAGES: Record<Exclude<SessionMode, 'ACTIVE'>, string> = {
  VERIFICATION_REQUIRED: 'Verify your email address or mobile number to continue. A verified contact keeps your account secure and lets you recover it.',
  PASSWORD_CHANGE_REQUIRED: 'Change your temporary password to continue.',
};

export const SESSION_COOKIE = 'sid';
const MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

export function signSession(id: string, secret: string): string {
  const mac = createHmac('sha256', secret).update(id).digest('base64url');
  return `${id}.${mac}`;
}

export function readSessionId(token: string, secret: string): string | null {
  const dot = token.lastIndexOf('.');
  if (dot <= 0) return null;
  const id = token.slice(0, dot);
  const mac = token.slice(dot + 1);
  const expected = createHmac('sha256', secret).update(id).digest('base64url');
  const left = Buffer.from(mac);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;
  return id;
}

export function sessionCookie(token: string, clear = false): string {
  const config = loadConfig();
  const parts = [`${SESSION_COOKIE}=${clear ? '' : token}`, 'Path=/', 'HttpOnly', 'SameSite=Lax'];
  parts.push(clear ? 'Max-Age=0' : `Max-Age=${MAX_AGE_SECONDS}`);
  if (!isLoopbackOrigin(config.WEB_ORIGIN)) parts.push('Secure');
  return parts.join('; ');
}

function cookieValue(header: string | undefined, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return decodeURIComponent(rest.join('='));
  }
  return undefined;
}

export async function sessionMiddleware(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const config = loadConfig();
    const token = cookieValue(req.headers.cookie, SESSION_COOKIE);
    if (!token) throw new HttpError(401, 'Sign in required.');
    const sessionId = readSessionId(token, config.SESSION_SECRET);
    if (!sessionId) throw new HttpError(401, 'Sign in required.');
    const session = await prisma.session.findUnique({
      where: { id: sessionId },
      include: { staffUser: true },
    });
    if (!session || session.revokedAt || session.expiresAt.getTime() <= Date.now() || session.staffUser.revokedAt) {
      throw new HttpError(401, 'Sign in required.');
    }
    const mode = sessionMode(session.staffUser);
    req.staff = {
      id: session.staffUser.id,
      name: session.staffUser.name,
      email: session.staffUser.email,
      role: session.staffUser.role,
      mode,
    };
    req.sessionId = session.id;
    if (mode !== 'ACTIVE' && !ALWAYS_OPEN.includes(req.path) && !OPEN_BY_MODE[mode].includes(req.path)) {
      throw new HttpError(403, GATE_MESSAGES[mode], { code: mode });
    }
    next();
  } catch (error) {
    next(error);
  }
}

export function requireRole(...roles: StaffRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.staff) {
      next(new HttpError(401, 'Sign in required.'));
      return;
    }
    if (roles.length > 0 && !roles.includes(req.staff.role)) {
      next(new HttpError(403, 'You cannot manage staff accounts.'));
      return;
    }
    next();
  };
}

declare module 'express-serve-static-core' {
  interface Request {
    staff?: { id: string; name: string; email: string | null; role: StaffRole; mode: SessionMode };
    sessionId?: string;
  }
}
