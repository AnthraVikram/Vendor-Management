import { spawn, execSync } from 'node:child_process';
import net from 'node:net';
import fs from 'node:fs';
import { checkHeldMigrations, checkMigrateTarget } from './db-target.mjs';
process.loadEnvFile('.env');

// Held migrations stop here, before Docker or Prisma (VM-002; scripts/held-migrations.json).
try {
  const { held } = JSON.parse(fs.readFileSync(new URL('./held-migrations.json', import.meta.url), 'utf8'));
  const names = fs.readdirSync(new URL('../api/prisma/migrations/', import.meta.url), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
  checkHeldMigrations(names, held);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}

// Migrations run only against the local development database; anything else stops here, before Docker or Prisma.
let target;
try {
  target = checkMigrateTarget(process.env.DATABASE_URL);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
console.log(
  `Development database: ${target.host}:${target.port}, database ${target.database}`,
);

function waitForPort(port, host = '127.0.0.1') {
  return new Promise((resolve, reject) => {
    const started = Date.now();
    const attempt = () => {
      const socket = net.connect(port, host);
      socket.once('connect', () => {
        socket.end();
        resolve();
      });
      socket.once('error', () => {
        socket.destroy();
        if (Date.now() - started > 60000) {
          reject(new Error(`PostgreSQL did not accept connections on ${port}`));
          return;
        }
        setTimeout(attempt, 500);
      });
    };
    attempt();
  });
}

execSync('docker compose up -d', { stdio: 'inherit' });
await waitForPort(5432);
execSync('npm run prisma:deploy -w api', { stdio: 'inherit' });
// Sample data is never loaded on start (constitution, Principle II); use `npm run seed`.

// One command string: with shell: true, Node joins separate args without quoting them.
const child = spawn(
  'npm exec -- concurrently -n api,web "npm run dev -w api" "npm run dev -w web"',
  { stdio: 'inherit', shell: true },
);

child.on('exit', (code) => process.exit(code ?? 0));
