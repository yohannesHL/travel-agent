import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

for (const dir of ['.', 'apps/api', 'apps/web', 'apps/staff', 'apps/mobile', 'apps/cms']) {
  const target = `${dir}/.env`;
  if (existsSync(target)) continue;
  const example = readFileSync(`${dir}/.env.example`, 'utf8');
  writeFileSync(
    target,
    example.replace('GENERATE_WITH_BOOTSTRAP', randomBytes(32).toString('hex')),
    { mode: 0o600 },
  );
  console.log(`Created ${target}`);
}
