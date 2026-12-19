import { randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
process.env.CRICIFY_MODE = 'demo';
process.env.JWT_SECRET = randomBytes(32).toString('hex');
const { pool } = await import('../src/db.js');
const { load } = await import('./importCricsheet.js');
for (const file of ['schema', 'seed', 'views'])
  pool.exec(
    readFileSync(
      new URL('../../database/' + file + '.sql', import.meta.url),
      'utf8',
    ),
  );
await load(Number(process.env.DEMO_LIMIT || Infinity));
if (process.env.CHECK_ONLY) await pool.end();
else await import('../src/server.js');
