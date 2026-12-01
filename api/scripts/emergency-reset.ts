// VM-001 emergency recovery, run only by the designated deployment operator after the recovery custodian has approved
// the recovery and the identity checks are recorded in the Emergency Account Recovery Register (DEC-25, DEC-26).
//
//   npx tsx api/scripts/emergency-reset.ts --account <email or id> --action password \
//     --reason "<why>" --authorised-by "<custodian>"
//   npx tsx api/scripts/emergency-reset.ts --account <email or id> --action contact --kind EMAIL|MOBILE --value <new> \
//     --reason "<why>" --authorised-by "<custodian>"
//
// It prints nothing secret except the temporary password, which must be delivered in person or through an encrypted
// one-time secret-sharing service with short expiry, never by ordinary chat or to an unverified email (DEC-26.2).
import { prisma } from '../src/db';
import { emergencyContactCorrection, emergencyPasswordReset } from '../src/lib/emergency-recovery';

export type EmergencyArgs =
  | { action: 'password'; account: string; reason: string; authorisedBy: string }
  | { action: 'contact'; account: string; reason: string; authorisedBy: string; kind: 'EMAIL' | 'MOBILE'; value: string };

export function parseEmergencyArgs(argv: string[]): EmergencyArgs {
  const values = new Map<string, string>();
  for (let i = 0; i < argv.length; i += 2) {
    if (!argv[i].startsWith('--') || argv[i + 1] === undefined) throw new Error(`Unexpected argument: ${argv[i]}`);
    values.set(argv[i], argv[i + 1]);
  }
  const need = (name: string) => {
    const value = values.get(name)?.trim();
    if (!value) throw new Error(`${name} is required.`);
    return value;
  };
  const base = { account: need('--account'), reason: need('--reason'), authorisedBy: need('--authorised-by') };
  const action = need('--action');
  if (action === 'password') return { action, ...base };
  if (action === 'contact') {
    const kind = need('--kind').toUpperCase();
    if (kind !== 'EMAIL' && kind !== 'MOBILE') throw new Error('--kind must be EMAIL or MOBILE.');
    return { action, ...base, kind, value: need('--value') };
  }
  throw new Error('--action must be password or contact.');
}

async function main(): Promise<void> {
  const args = parseEmergencyArgs(process.argv.slice(2));
  if (args.action === 'password') {
    const { temporaryPassword } = await emergencyPasswordReset(prisma, args);
    console.log('Emergency password reset recorded. Every session has ended; the password must be changed at the next sign-in.');
    console.log(`Temporary password (deliver securely, DEC-26.2): ${temporaryPassword}`);
  } else {
    await emergencyContactCorrection(prisma, args);
    console.log('Emergency contact correction recorded. A code was sent to the new contact; it stays unverified until the Administrator enters it.');
  }
}

if (require.main === module) {
  main()
    .catch((error: unknown) => {
      console.error(error instanceof Error ? error.message : 'Emergency recovery failed.');
      process.exitCode = 1;
    })
    .finally(() => prisma.$disconnect());
}
