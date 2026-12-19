import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { readFileSync } from 'node:fs';
process.env.CRICIFY_MODE = 'demo';
process.env.JWT_SECRET = randomBytes(32).toString('hex');
const { app } = await import('../src/app.js');
const { pool } = await import('../src/db.js');
const { load, score } = await import('../scripts/importCricsheet.js');
after(() => pool.end());
for (const f of ['schema', 'seed', 'views'])
  pool.exec(
    readFileSync(
      new URL('../../database/' + f + '.sql', import.meta.url),
      'utf8',
    ),
  );
const password = randomBytes(20).toString('hex'),
  email = 'test@example.com';
await pool.query('INSERT INTO users VALUES(?,?,?,?,?)', [
  1,
  email,
  await bcrypt.hash(password, 4),
  'Tester',
  1,
]);
const api = request(app);
const login = () => api.post('/api/auth/login');
const guest =
  'Bearer ' + (await api.post('/api/auth/demo').expect(200)).body.token;
const get = (path) => api.get('/api/' + path).set('Authorization', guest);
const write = (token) =>
  api.post('/api/admin/upsert-batting').set('Authorization', token);
test('rejects invalid email', async () => {
  await login().send({ email: 'no', password }).expect(400);
});
test('rejects incorrect password', async () => {
  await login().send({ email, password: 'bad-password' }).expect(401);
});
test('rejects missing or invalid session', async () => {
  await api.get('/api/stats/matches-by-month').expect(401);
  await write('Bearer invalid').send({}).expect(401);
});
test('coach cannot edit results', async () => {
  await write(guest).send({}).expect(403);
});
test('empty result and missing player', async () => {
  await get('players').expect(200, []);
  await get('stats/player/1/career').expect(404);
});
test('rejects malformed query parameters', async () => {
  for (const p of [
    'players/compare?player1=1&player2=1',
    'players?q=a&q=b',
    'players/abc/season-summary',
    'stats/form-trend/1?n=999',
  ])
    await get(p).expect(400);
});
test('wide, run out and caught are scored separately', () => {
  const ball = {
    batter: 'a',
    bowler: 'b',
    runs: { batter: 0, total: 0, extras: 0 },
  };
  const s = score({
    info: {
      players: { A: ['a'], B: ['b'] },
      registry: { people: { a: '00000001', b: '00000002' } },
    },
    innings: [
      {
        overs: [
          {
            over: 0,
            deliveries: [
              {
                ...ball,
                extras: { wides: 1 },
                wickets: [{ kind: 'run out', player_out: 'a' }],
              },
              { ...ball, wickets: [{ kind: 'caught', player_out: 'a' }] },
            ],
          },
        ],
      },
    ],
  });
  assert.equal(s.bat.get(2).balls, 1);
  assert.deepEqual(s.bowl.get(3), { wickets: 1, balls: 1, runs: 1 });
});
test('import twice without duplicating matches', async () => {
  await load(3);
  await load(3);
  assert.equal((await get('dashboard/summary')).body.total_matches, 3);
});
test('all analytics read routes return real rows', async () => {
  const [p, q] = (await get('stats/batting/alltime').expect(200)).body;
  for (const path of [
    'dashboard/top-performers',
    'dashboard/match-trend',
    'stats/bowling/top',
    'stats/matches-by-month',
    'stats/form-trend/' + p.player_id,
    'stats/batting/yearly/' + p.player_id,
    'stats/player/' + p.player_id + '/career',
    'players/' + p.player_id + '/season-summary',
  ])
    assert.ok(Object.keys((await get(path).expect(200)).body).length, path);
  const result = (
    await get(
      'players/compare?player1=' + p.player_id + '&player2=' + q.player_id,
    ).expect(200)
  ).body;
  assert.equal(result.player1.batting[0].player_id, p.player_id);
  assert.equal(result.player2.batting[0].player_id, q.player_id);
});
test('analyst login, validation and batting correction', async () => {
  const { body } = await login().send({ email, password }).expect(200);
  assert.equal(body.role, 'analyst');
  assert.ok(!body.password_hash);
  const token = 'Bearer ' + body.token;
  const [[row]] = await pool.query(
    'SELECT match_id,player_id FROM batting_stats LIMIT 1',
  );
  await write(token)
    .send({ ...row, runs: -1, balls: 5 })
    .expect(400);
  await write(token)
    .send({ ...row, runs: 7, balls: 5 })
    .expect(200);
  const [[updated]] = await pool.query(
    'SELECT runs FROM batting_stats WHERE match_id=? AND player_id=?',
    [row.match_id, row.player_id],
  );
  assert.equal(updated.runs, 7);
});
test('database failure hides internals', async () => {
  pool.exec('DROP VIEW view_top_scorers');
  await get('stats/batting/alltime').expect(500, { message: 'Request failed' });
});
test('malformed JSON produces a clean 400', async () => {
  await login()
    .type('json')
    .send('{')
    .expect(400, { message: 'Invalid request' });
});
test('demo reports healthy without credentials', async () => {
  await api.get('/api/health').expect(200, { status: 'ok', demo: true });
});
