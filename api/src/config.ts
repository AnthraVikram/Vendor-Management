import { z } from 'zod';

// An empty line such as `OTP_SMS_PROVIDER_URL=` in .env means "not set".
const optional = <T extends z.ZodTypeAny>(type: T) => z.preprocess((value) => (value === '' ? undefined : value), type.optional());

// Exact loopback hostnames only; any other hostname, including look-alikes such as localhost.example.com, is hosted.
// URL keeps the brackets on an IPv6 host ("[::1]"), so they are removed before comparing.
const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '::1']);

export function isLoopbackOrigin(origin: string): boolean {
  try {
    return LOOPBACK_HOSTS.has(new URL(origin).hostname.replace(/^\[(.*)\]$/, '$1'));
  } catch {
    return false; // a malformed origin is already refused by its own check; never treat it as local
  }
}

const OTP_PROVIDER_SETTINGS = ['OTP_EMAIL_PROVIDER_URL', 'OTP_EMAIL_PROVIDER_KEY', 'OTP_SMS_PROVIDER_URL', 'OTP_SMS_PROVIDER_KEY'] as const;

const fields = z.object({
  DATABASE_URL: z.string().min(1),
  SESSION_SECRET: z.string().min(16),
  FILE_STORAGE_DIR: z.string().min(1),
  WEB_ORIGIN: z.string().url(),
  API_PORT: z.coerce.number().default(4000),
  WEB_PORT: z.coerce.number().default(5173),
  SEED_ADMIN_PASSWORD: z.string().min(8).optional(),
  SEED_OFFICE_PASSWORD: z.string().min(8).optional(),
  SEED_ACCOUNTANT_PASSWORD: z.string().min(8).optional(),
  // VM-001 one-time codes (research R-01). `test` records messages and sends nothing; `provider` calls the URLs below.
  // Which providers are used stays open (DEC-32).
  OTP_DELIVERY_MODE: z.enum(['test', 'provider']).default('test'),
  OTP_EMAIL_PROVIDER_URL: optional(z.string().url()),
  OTP_EMAIL_PROVIDER_KEY: optional(z.string()),
  OTP_SMS_PROVIDER_URL: optional(z.string().url()),
  OTP_SMS_PROVIDER_KEY: optional(z.string()),
});

// In production, or when hosted, codes must really be sent: no `test` mode and no missing provider setting, so the API
// refuses to start (T002, verification.md note P1). Messages name settings, never their values.
const schema = fields.superRefine((config, ctx) => {
  if (process.env.NODE_ENV !== 'production' && isLoopbackOrigin(config.WEB_ORIGIN)) return;
  if (config.OTP_DELIVERY_MODE !== 'provider') {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['OTP_DELIVERY_MODE'],
      message: 'OTP_DELIVERY_MODE must be "provider" in production or when hosted; test mode sends no codes.',
    });
  }
  for (const setting of OTP_PROVIDER_SETTINGS) {
    if (!config[setting]) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: [setting], message: `${setting} is required in production or when hosted.` });
    }
  }
});

export type AppConfig = z.infer<typeof schema>;

let cached: AppConfig | undefined;

export function loadConfig(): AppConfig {
  if (!cached) cached = schema.parse(process.env);
  return cached;
}

export function resetConfigForTests(): void {
  cached = undefined;
}
