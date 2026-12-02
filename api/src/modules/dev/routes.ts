import { Router } from 'express';
import { isLoopbackOrigin, type AppConfig } from '../../config';
import { sentMessages } from '../../lib/delivery';

// VM-001 T049 (approved 2026-12-02): a development-only way to read the one-time codes that the `test` delivery mode
// records instead of sending. Codes exist only in this process's memory (the database keeps an HMAC), so this is the
// only place a developer can see them. It is mounted only when codes are not really sent: `test` mode, not production,
// served from this machine. Note P1 already refuses to start in `test` mode in production or when hosted. Each request
// must also come from this machine. Nothing here is logged.

export function devCodesEnabled(config: Pick<AppConfig, 'OTP_DELIVERY_MODE' | 'WEB_ORIGIN'>): boolean {
  return config.OTP_DELIVERY_MODE === 'test' && process.env.NODE_ENV !== 'production' && isLoopbackOrigin(config.WEB_ORIGIN);
}

const LOOPBACK_ADDRESSES = new Set(['127.0.0.1', '::1', '::ffff:127.0.0.1']);

export function isLoopbackAddress(address: string | undefined): boolean {
  return address !== undefined && LOOPBACK_ADDRESSES.has(address);
}

export const devRouter = Router();

devRouter.get('/otp-codes', (req, res) => {
  // The socket address, not a forwarded header, so a proxied or remote request cannot claim to be local.
  if (!isLoopbackAddress(req.socket.remoteAddress)) {
    res.status(404).json({ message: 'Not found.' });
    return;
  }
  res.setHeader('Cache-Control', 'no-store');
  const codes = sentMessages()
    .reverse()
    .map((message) => ({ channel: message.channel, to: message.to, purpose: message.purpose, code: message.code, sent_at: message.sentAt.toISOString() }));
  res.json({ codes });
});
