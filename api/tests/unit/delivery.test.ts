import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { clearSentMessages, deliver, sentMessages, type DeliverySettings } from '../../src/lib/delivery';

// VM-001 one-time code delivery port (FR-002; research R-01). Tests never reach a real provider.
const providers: DeliverySettings = {
  OTP_DELIVERY_MODE: 'provider',
  OTP_EMAIL_PROVIDER_URL: 'https://email.example.test/send',
  OTP_EMAIL_PROVIDER_KEY: 'email-key',
  OTP_SMS_PROVIDER_URL: 'https://sms.example.test/send',
  OTP_SMS_PROVIDER_KEY: 'sms-key',
};

let logged: string[];

beforeEach(() => {
  clearSentMessages();
  logged = [];
  for (const level of ['log', 'info', 'warn', 'error', 'debug'] as const) {
    vi.spyOn(console, level).mockImplementation((...args: unknown[]) => {
      logged.push(args.map(String).join(' '));
    });
  }
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('code delivery in test mode', () => {
  it('records the message and sends nothing', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    await deliver({ channel: 'EMAIL', to: 'asha@example.com', purpose: 'INVITATION', code: '123456' }, { OTP_DELIVERY_MODE: 'test' });
    await deliver({ channel: 'SMS', to: '+919000000001', purpose: 'RECOVERY', code: '654321' }, { OTP_DELIVERY_MODE: 'test' });
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(sentMessages()).toEqual([
      expect.objectContaining({ channel: 'EMAIL', to: 'asha@example.com', purpose: 'INVITATION', code: '123456' }),
      expect.objectContaining({ channel: 'SMS', to: '+919000000001', purpose: 'RECOVERY', code: '654321' }),
    ]);
    clearSentMessages();
    expect(sentMessages()).toEqual([]);
  });

  it('puts the code in the message text for every purpose', async () => {
    for (const purpose of ['INVITATION', 'CONTACT_VERIFICATION', 'RECOVERY'] as const) {
      await deliver({ channel: 'EMAIL', to: 'asha@example.com', purpose, code: '246810' }, { OTP_DELIVERY_MODE: 'test' });
    }
    for (const message of sentMessages()) expect(message.text).toContain('246810');
  });
});

describe('code delivery through providers', () => {
  it('sends email to the email provider and SMS to the SMS provider, each with its own key', async () => {
    const fetchSpy = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));
    vi.stubGlobal('fetch', fetchSpy);
    await deliver({ channel: 'EMAIL', to: 'asha@example.com', purpose: 'INVITATION', code: '123456' }, providers);
    await deliver({ channel: 'SMS', to: '+919000000001', purpose: 'RECOVERY', code: '654321' }, providers);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    const [emailUrl, emailInit] = fetchSpy.mock.calls[0];
    const [smsUrl, smsInit] = fetchSpy.mock.calls[1];
    expect(emailUrl).toBe('https://email.example.test/send');
    expect(emailInit.method).toBe('POST');
    expect(emailInit.headers.Authorization).toBe('Bearer email-key');
    expect(JSON.parse(emailInit.body)).toMatchObject({ to: 'asha@example.com' });
    expect(JSON.parse(emailInit.body).text).toContain('123456');
    expect(smsUrl).toBe('https://sms.example.test/send');
    expect(smsInit.headers.Authorization).toBe('Bearer sms-key');
    expect(sentMessages()).toEqual([]);
  });

  it('fails without revealing the code when the provider refuses', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('denied 123456', { status: 500 })));
    const attempt = deliver({ channel: 'SMS', to: '+919000000001', purpose: 'RECOVERY', code: '123456' }, providers);
    await expect(attempt).rejects.toThrow(/SMS delivery failed \(HTTP 500\)/);
    await attempt.catch((error: Error) => expect(error.message).not.toContain('123456'));
  });

  it('fails without revealing the code when the provider cannot be reached', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('connect ECONNREFUSED, body had 123456')));
    const attempt = deliver({ channel: 'EMAIL', to: 'asha@example.com', purpose: 'INVITATION', code: '123456' }, providers);
    await expect(attempt).rejects.toThrow('Email delivery failed.');
    await attempt.catch((error: Error) => {
      expect(error.message).not.toContain('123456');
      expect(String(error.cause ?? '')).not.toContain('123456');
    });
  });

  it('refuses to send through a channel whose provider is not configured', async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    await expect(deliver({ channel: 'SMS', to: '+919000000001', purpose: 'RECOVERY', code: '123456' }, { OTP_DELIVERY_MODE: 'provider' })).rejects.toThrow(
      'SMS delivery is not configured.',
    );
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe('no code in logs', () => {
  it('logs nothing containing the code in any mode or failure', async () => {
    await deliver({ channel: 'EMAIL', to: 'asha@example.com', purpose: 'INVITATION', code: '135790' }, { OTP_DELIVERY_MODE: 'test' });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 200 })));
    await deliver({ channel: 'EMAIL', to: 'asha@example.com', purpose: 'INVITATION', code: '135790' }, providers);
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 503 })));
    await deliver({ channel: 'SMS', to: '+919000000001', purpose: 'RECOVERY', code: '135790' }, providers).catch(() => undefined);
    expect(logged.join('\n')).not.toContain('135790');
  });
});
