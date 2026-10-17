import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

if (existsSync('apps/cms/.env')) process.loadEnvFile('apps/cms/.env');
const cmsUrl = process.env.CMS_URL ?? 'http://localhost:3001';
const port = new URL(cmsUrl).port || '3001';
const server = spawn(
  process.execPath,
  ['../../node_modules/next/dist/bin/next', 'start', '--port', port],
  {
    cwd: fileURLToPath(new URL('../apps/cms', import.meta.url)),
    env: { ...process.env, NODE_ENV: 'production' },
    stdio: 'inherit',
  },
);
const serverExit = once(server, 'exit');
try {
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    if (server.exitCode !== null) throw new Error('CMS exited before becoming ready.');
    try {
      ready = (
        await fetch(`${cmsUrl}/api/destinations?limit=1`, { signal: AbortSignal.timeout(1500) })
      ).ok;
    } catch {
      /* Wait for readiness. */
    }
    if (ready) break;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  if (!ready) throw new Error('CMS did not become ready.');
  const smoke = spawn(process.execPath, ['scripts/smoke-cms.mjs'], {
    env: { ...process.env, CMS_URL: cmsUrl },
    stdio: 'inherit',
  });
  const [code] = await once(smoke, 'exit');
  if (code !== 0) throw new Error('CMS smoke checks failed.');
} finally {
  server.kill('SIGTERM');
  await serverExit;
}
