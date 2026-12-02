import type { NextFunction, Request, Response } from 'express';
import { isLoopbackOrigin, loadConfig } from '../config';

// Browser protections on every API response (VM-001-FR-069; research R-04). Files are sent as downloads, so a strict
// policy breaks nothing. The web page's own headers belong to how the built web app is served (verification.md, U4).
const CONTENT_SECURITY_POLICY = "default-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'";

export function securityHeaders(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('Content-Security-Policy', CONTENT_SECURITY_POLICY);
  // Same exact loopback check as the session cookie's Secure flag. No includeSubDomains: other ICON hosts are not ours to bind.
  if (!isLoopbackOrigin(loadConfig().WEB_ORIGIN)) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000');
  }
  next();
}
