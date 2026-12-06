// Copies every variable from .env.devnet into your linked Vercel project (production).
// Run after `npx vercel link`. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to .env.devnet first.
import fs from 'fs';
import { spawnSync } from 'child_process';

const file = process.argv[2] || '.env.devnet';
if (!fs.existsSync(file)) { console.error(`${file} not found. Run npm run setup:devnet first.`); process.exit(1); }
const vars = fs.readFileSync(file, 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => {
  const i = l.indexOf('=');
  return [l.slice(0, i), l.slice(i + 1)];
});
const missing = ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'].filter((k) => !vars.find(([n, v]) => n === k && v));
if (missing.length) { console.error(`Add ${missing.join(' and ')} to ${file} first (Supabase > Project Settings > API).`); process.exit(1); }

for (const [name, value] of vars) {
  spawnSync('npx', ['vercel', 'env', 'rm', name, 'production', '-y'], { stdio: 'ignore' });
  const r = spawnSync('npx', ['vercel', 'env', 'add', name, 'production'], { input: value, stdio: ['pipe', 'inherit', 'inherit'] });
  console.log(`${r.status === 0 ? '✓' : '✗'} ${name}`);
}
console.log('\nDone. Now run: npx vercel --prod');
