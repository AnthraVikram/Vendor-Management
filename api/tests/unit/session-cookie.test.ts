import { afterEach, describe, expect, it } from 'vitest';
import { resetConfigForTests } from '../../src/config';
import { sessionCookie } from '../../src/middleware/session';

// The session cookie is Secure everywhere except exact loopback hosts (VM-001-FR-017). Look-alike hostnames are hosted.
const providers = {
  OTP_DELIVERY_MODE: 'provider',
  OTP_EMAIL_PROVIDER_URL: 'https://email.example.test/send',
  OTP_EMAIL_PROVIDER_KEY: 'email-key',
  OTP_SMS_PROVIDER_URL: 'https://sms.example.test/send',
  OTP_SMS_PROVIDER_KEY: 'sms-key',
};

const saved = process.env;

afterEach(() => {
  process.env = saved;
  resetConfigForTests();
});

function cookieParts(origin: string, hosted: boolean, clear = false): string[] {
  process.env = { ...saved, WEB_ORIGIN: origin, ...(hosted ? providers : {}) };
  resetConfigForTests();
  return sessionCookie('token', clear).split('; ');
}

describe('session cookie Secure flag', () => {
  it.each(['http://localhost:5173', 'http://127.0.0.1:5173', 'http://[::1]:5173'])('is not Secure on the loopback origin %s', (origin) => {
    const parts = cookieParts(origin, false);
    expect(parts).not.toContain('Secure');
    expect(parts).toEqual(expect.arrayContaining(['HttpOnly', 'SameSite=Lax', 'Path=/']));
  });

  it.each(['https://vm.example.com', 'https://localhost.example.com', 'http://127.0.0.1.nip.io:5173'])('is Secure on the hosted origin %s', (origin) => {
    expect(cookieParts(origin, true)).toEqual(expect.arrayContaining(['Secure', 'HttpOnly', 'SameSite=Lax']));
    expect(cookieParts(origin, true, true)).toEqual(expect.arrayContaining(['Secure', 'Max-Age=0']));
  });
});
