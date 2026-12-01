import { execSync } from 'node:child_process';
import readline from 'node:readline/promises';
import { checkSeedTarget, confirmationMatches } from './db-target.mjs';
process.loadEnvFile('.env');

// `npm run seed [-- --target=host:port/database]`: the only supported way to load sample data.
const requested = process.argv
  .find((arg) => arg.startsWith('--target='))
  ?.slice('--target='.length);

let checked;
try {
  checked = checkSeedTarget(process.env.DATABASE_URL, requested);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
const { target, override } = checked;
console.log(
  `Seed target: ${target.host}:${target.port}, database ${target.database}`,
);

if (override) {
  console.warn(
    `WARNING: ${target.label} is not the local development database. Seeding adds fictional staff, vendors, ` +
      'projects and client advances. It reuses any project or vendor with a sample name or phone number, and ' +
      'client financial records cannot be removed afterwards. Use this only for an isolated pilot or ' +
      'sample-data database, never for real data.',
  );
  if (!process.stdin.isTTY) {
    console.error(
      'Refusing to seed: confirmation must be typed in an interactive terminal.',
    );
    process.exit(1);
  }
  const prompt = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  const answer = await prompt.question(
    `Type the database name (${target.database}) to seed it: `,
  );
  prompt.close();
  if (!confirmationMatches(answer, target)) {
    console.error('Refusing to seed: the name did not match.');
    process.exit(1);
  }
}

// The seed's command-line entry refuses to run unless this matches DATABASE_URL (api/prisma/seed.ts).
try {
  execSync('npm run prisma:seed -w api', {
    stdio: 'inherit',
    env: {
      ...process.env,
      SEED_CHECKED_DATABASE_URL: process.env.DATABASE_URL,
    },
  });
} catch {
  process.exit(1);
}
