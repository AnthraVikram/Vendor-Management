import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { loadConfig, resetConfigForTests } from '../../src/config';

// VM-001 T002, note P1 (approved 2026-12-02): outside local development, one-time codes must really be sent.
const base = {
  DATABASE_URL: 'postgresql://unused@127.0.0.1:1/none',
  SESSION_SECRET: 'a-session-secret-of-enough-length',
  FILE_STORAGE_DIR: '.',
};
const providers = {
  OTP_DELIVERY_MODE: 'provider',
  OTP_EMAIL_PROVIDER_URL: 'https://email.example.test/send',
  OTP_EMAIL_PROVIDER_KEY: 'email-key-SECRET-111',
  OTP_SMS_PROVIDER_URL: 'https://sms.example.test/send',
  OTP_SMS_PROVIDER_KEY: 'sms-key-SECRET-222',
};

let saved: NodeJS.ProcessEnv;

function useEnv(values: Record<string, string>) {
  process.env = { ...base, ...values } as NodeJS.ProcessEnv;
  resetConfigForTests();
}

function refusal(values: Record<string, string>): string {
  useEnv(values);
  try {
    loadConfig();
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
  throw new Error('expected the configuration to be refused');
}

beforeEach(() => {
  saved = process.env;
});

afterEach(() => {
  process.env = saved;
  resetConfigForTests();
});

describe('one-time code delivery configuration (T002, note P1)', () => {
  it('1: defaults to test mode for local development on localhost, 127.0.0.1 and ::1', () => {
    for (const origin of ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://[::1]:5173']) {
      useEnv({ NODE_ENV: 'development', WEB_ORIGIN: origin });
      expect(loadConfig().OTP_DELIVERY_MODE).toBe('test');
    }
  });

  it('2: refuses production when no delivery mode is set, naming the setting', () => {
    const message = refusal({ NODE_ENV: 'production', WEB_ORIGIN: 'http://localhost:5173' });
    expect(message).toContain('OTP_DELIVERY_MODE');
  });

  it('3: refuses production in test mode, even on localhost', () => {
    const message = refusal({ NODE_ENV: 'production', WEB_ORIGIN: 'http://localhost:5173', OTP_DELIVERY_MODE: 'test' });
    expect(message).toContain('OTP_DELIVERY_MODE');
  });

  it('4: refuses test mode when hosted on any other hostname, including look-alikes of localhost', () => {
    for (const origin of ['https://vm.example.com', 'https://localhost.example.com', 'http://127.0.0.1.nip.io:5173', 'http://my-localhost:5173', 'http://10.0.0.5:5173']) {
      const message = refusal({ NODE_ENV: 'development', WEB_ORIGIN: origin, OTP_DELIVERY_MODE: 'test' });
      expect(message).toContain('OTP_DELIVERY_MODE');
    }
  });

  it('5: refuses provider mode with a missing or invalid setting, naming it and never showing any value', () => {
    const { OTP_SMS_PROVIDER_URL: _missing, ...withoutSmsUrl } = providers;
    const missing = refusal({ NODE_ENV: 'production', WEB_ORIGIN: 'https://vm.example.com', ...withoutSmsUrl });
    expect(missing).toContain('OTP_SMS_PROVIDER_URL');
    const invalid = refusal({
      NODE_ENV: 'production',
      WEB_ORIGIN: 'https://vm.example.com',
      ...providers,
      OTP_EMAIL_PROVIDER_URL: 'not-a-url-SECRET-333',
    });
    expect(invalid).toContain('OTP_EMAIL_PROVIDER_URL');
    const badOrigin = refusal({ NODE_ENV: 'development', WEB_ORIGIN: 'not-an-origin-SECRET-444', OTP_DELIVERY_MODE: 'test' });
    expect(badOrigin).toContain('WEB_ORIGIN');
    expect(badOrigin).toContain('OTP_DELIVERY_MODE');
    expect(badOrigin).not.toContain('SECRET-444');
    for (const message of [missing, invalid]) {
      for (const secret of ['email-key-SECRET-111', 'sms-key-SECRET-222', 'SECRET-333', base.SESSION_SECRET, base.DATABASE_URL]) {
        expect(message).not.toContain(secret);
      }
    }
  });

  it('6: loads production with provider mode and all four settings', () => {
    useEnv({ NODE_ENV: 'production', WEB_ORIGIN: 'https://vm.example.com', ...providers });
    expect(loadConfig()).toMatchObject({ OTP_DELIVERY_MODE: 'provider', OTP_SMS_PROVIDER_URL: 'https://sms.example.test/send' });
  });

  it('7: stops the API from being created in production test mode', () => {
    useEnv({ NODE_ENV: 'production', WEB_ORIGIN: 'http://localhost:5173', OTP_DELIVERY_MODE: 'test' });
    expect(() => createApp()).toThrow(/OTP_DELIVERY_MODE/);
  });
});
