import { loadConfig, type AppConfig } from '../config';

// One delivery port for VM-001 one-time codes (FR-002; research R-01). `test` mode records messages and sends nothing;
// `provider` mode posts to the configured email or SMS provider with built-in fetch. Nothing here logs, and no error
// carries the code or the provider's response body.

export type Channel = 'EMAIL' | 'SMS';
export type CodePurpose = 'INVITATION' | 'CONTACT_VERIFICATION' | 'RECOVERY';
export type CodeMessage = { channel: Channel; to: string; purpose: CodePurpose; code: string };
export type SentMessage = CodeMessage & { text: string; sentAt: Date };
export type DeliverySettings = Pick<AppConfig, 'OTP_DELIVERY_MODE'> &
  Partial<Pick<AppConfig, 'OTP_EMAIL_PROVIDER_URL' | 'OTP_EMAIL_PROVIDER_KEY' | 'OTP_SMS_PROVIDER_URL' | 'OTP_SMS_PROVIDER_KEY'>>;

const PURPOSE_TEXT: Record<CodePurpose, string> = {
  INVITATION: 'Your ICON VM System invitation code is',
  CONTACT_VERIFICATION: 'Your ICON VM System verification code is',
  RECOVERY: 'Your ICON VM System password recovery code is',
};

// Test mode only, in this process's memory. The last 50 are kept, for tests and the development code reader (T049).
const RECORDED_LIMIT = 50;
const recorded: SentMessage[] = [];

// Test mode only: what would have been sent. Tests read codes from here.
export function sentMessages(): SentMessage[] {
  return [...recorded];
}

export function clearSentMessages(): void {
  recorded.length = 0;
}

function messageText({ purpose, code }: CodeMessage): string {
  return `${PURPOSE_TEXT[purpose]} ${code}. It expires in 5 minutes. Do not share it.`;
}

// shortcut: one generic JSON body ({ to, subject, text }) with a bearer key; adapt to the chosen provider's API once DEC-32 is decided.
export async function deliver(message: CodeMessage, settings: DeliverySettings = loadConfig()): Promise<void> {
  const text = messageText(message);
  if (settings.OTP_DELIVERY_MODE === 'test') {
    recorded.push({ ...message, text, sentAt: new Date() });
    if (recorded.length > RECORDED_LIMIT) recorded.splice(0, recorded.length - RECORDED_LIMIT);
    return;
  }
  const label = message.channel === 'EMAIL' ? 'Email' : 'SMS';
  const url = message.channel === 'EMAIL' ? settings.OTP_EMAIL_PROVIDER_URL : settings.OTP_SMS_PROVIDER_URL;
  const key = message.channel === 'EMAIL' ? settings.OTP_EMAIL_PROVIDER_KEY : settings.OTP_SMS_PROVIDER_KEY;
  if (!url || !key) throw new Error(`${label} delivery is not configured.`);
  let response: Response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
      body: JSON.stringify({ to: message.to, subject: 'ICON VM System code', text }),
    });
  } catch {
    // The underlying error may echo the request, so it is not attached.
    throw new Error(`${label} delivery failed.`);
  }
  if (!response.ok) throw new Error(`${label} delivery failed (HTTP ${response.status}).`);
}
