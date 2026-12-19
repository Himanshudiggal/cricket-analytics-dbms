// CI uses an isolated, newly provisioned service database.
import { pool, demo } from '../src/db.js';
import { app } from '../src/app.js';
import request from 'supertest';
import assert from 'node:assert/strict';
import { load } from './importCricsheet.js';
if (demo || process.env.DB_NAME !== 'cricify_ci' || process.env.CI !== 'true')
  throw Error('Requires isolated CI database');
try {
  await load(5);
  await load(5);
  const api = request(app);
  await api.post('/api/auth/demo').expect(404);
  const { body } = await api
    .post('/api/auth/login')
    .send({ email: process.env.EMAIL, password: process.env.USER_PASSWORD })
    .expect(200);
  const token = 'Bearer ' + body.token;
  const get = (path) =>
    api
      .get('/api/' + path)
      .set('Authorization', token)
      .expect(200);
  assert.equal((await get('dashboard/summary')).body.total_matches, 5);
  const [p, q] = (await get('stats/batting/alltime')).body;
  for (const path of [
    'dashboard/top-performers',
    'stats/bowling/top',
    'stats/matches-by-month',
    'stats/form-trend/' + p.player_id,
    'stats/batting/yearly/' + p.player_id,
    'stats/player/' + p.player_id + '/career',
    'players/compare?player1=' + p.player_id + '&player2=' + q.player_id,
  ])
    await get(path);
  const [[row]] = await pool.query(
    'SELECT match_id,player_id FROM batting_stats LIMIT 1',
  );
  await api
    .post('/api/admin/upsert-batting')
    .set('Authorization', token)
    .send({ ...row, runs: 1, balls: 1 })
    .expect(200);
  console.log('MySQL smoke checks passed');
} finally {
  await pool.end();
}
