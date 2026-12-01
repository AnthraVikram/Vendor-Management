import request from 'supertest';
import { afterEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { resetConfigForTests } from '../../src/config';
import { app } from '../helpers';

// VM-001-FR-069 on API responses (T009). Web-page headers depend on how the built web app is served: a pilot-hosting
// requirement (verification.md, note U4).
const expected = {
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'same-origin',
};

function expectProtections(headers: Record<string, string>) {
  expect(headers).toMatchObject(expected);
  const csp = headers['content-security-policy'];
  expect(csp).toContain("default-src 'self'");
  expect(csp).toContain("frame-ancestors 'none'");
  expect(csp).not.toMatch(/unsafe-inline|unsafe-eval|\*/);
}

describe('security headers on API responses (FR-069)', () => {
  afterEach(() => {
    resetConfigForTests();
  });

  it('are on a public route, a refused protected route and a validation error', async () => {
    const health = await request(app).get('/api/health');
    expect(health.status).toBe(200);
    expectProtections(health.headers);

    const signedOut = await request(app).get('/api/vendors');
    expect(signedOut.status).toBe(401);
    expectProtections(signedOut.headers);

    const login = await request(app).post('/api/auth/login').send({});
    expect(login.status).toBe(400);
    expectProtections(login.headers);
  });

  // Exact loopback hosts only get no HSTS; any other host, including look-alikes, is hosted. A hosted origin must also have
  // real code delivery configured, or the API refuses to start (T002, note P1).
  it.each([
    ['http://localhost:5173', false],
    ['http://127.0.0.1:5173', false],
    ['http://[::1]:5173', false],
    ['https://vm.example.com', true],
    ['https://localhost.example.com', true],
    ['http://127.0.0.1.nip.io:5173', true],
  ])('with WEB_ORIGIN %s, sends HSTS: %s', async (origin, hosted) => {
    const before = process.env;
    try {
      process.env = {
        ...before,
        WEB_ORIGIN: origin,
        ...(hosted
          ? {
              OTP_DELIVERY_MODE: 'provider',
              OTP_EMAIL_PROVIDER_URL: 'https://email.example.test/send',
              OTP_EMAIL_PROVIDER_KEY: 'email-key',
              OTP_SMS_PROVIDER_URL: 'https://sms.example.test/send',
              OTP_SMS_PROVIDER_KEY: 'sms-key',
            }
          : {}),
      };
      resetConfigForTests();
      const response = await request(createApp()).get('/api/health');
      expect(response.headers['strict-transport-security']).toBe(hosted ? 'max-age=31536000' : undefined);
      expectProtections(response.headers);
    } finally {
      process.env = before;
    }
  });
});
