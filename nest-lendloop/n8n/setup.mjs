// Loads the credentials and workflows into the running n8n container.
// Run from the repo root: node --env-file=.env nest-lendloop/n8n/setup.mjs
// Safe to run again. It overwrites the same credentials and workflows.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

// The IDs are fixed because the workflow files refer to them.
const credentials = [
  ['lendloopConvexToN8n', 'LendLoop: Convex to n8n', 'CONVEX_TO_N8N_SECRET'],
  ['lendloopN8nToConvex', 'LendLoop: n8n to Convex', 'N8N_TO_CONVEX_SECRET'],
  ['lendloopN8nToNest', 'LendLoop: n8n to NestJS', 'N8N_TO_NEST_SECRET'],
].map(([id, name, variable]) => {
  const hmacSecret = process.env[variable];
  if (!hmacSecret) throw new Error(`${variable} is missing from .env`);
  return { id, name, type: 'crypto', data: { hmacSecret } };
});

// The workflow files point to Convex on this computer. A server needs the cloud address.
const LOCAL_CONVEX = 'http://host.docker.internal:3211';
const convexUrl = process.env.CONVEX_SITE_URL || LOCAL_CONVEX;

const folder = join(import.meta.dirname, 'workflows');
const workflows = readdirSync(folder).map((file) =>
  JSON.parse(
    readFileSync(join(folder, file), 'utf8').replaceAll(LOCAL_CONVEX, convexUrl),
  ),
);

/** Runs a shell command in the n8n container, with data on standard input. */
function inN8n(command, data = '') {
  execFileSync(
    'docker',
    ['compose', 'exec', '-T', 'n8n', 'sh', '-c', command],
    { input: data, stdio: ['pipe', 'inherit', 'inherit'] },
  );
}

// Secrets travel over standard input and the file is removed right away, so they
// never show up in a command line. n8n encrypts them when it saves them.
const importFile = (type) =>
  `umask 077; cat > /tmp/import.json; n8n import:${type} --input=/tmp/import.json; code=$?; rm /tmp/import.json; exit $code`;

inN8n(importFile('credentials'), JSON.stringify(credentials));
inN8n(importFile('workflow'), JSON.stringify(workflows));
for (const { id } of workflows) inN8n(`n8n publish:workflow --id=${id}`);
