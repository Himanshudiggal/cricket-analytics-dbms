import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { pool } from '../src/db.js';
const folder = fileURLToPath(
  new URL('../../database/cricsheet/matches/', import.meta.url),
);
const credited = new Set([
  'bowled',
  'caught',
  'caught and bowled',
  'lbw',
  'stumped',
  'hit wicket',
]);
export function score({ info, innings }) {
  const roster = new Map(),
    bat = new Map(),
    bowl = new Map(),
    deliveries = [];
  function id(name) {
    const key = info.registry.people[name];
    if (!/^[0-9a-f]{8}$/i.test(key))
      throw Error('Missing player registry identifier');
    return parseInt(key, 16) + 1;
  }
  for (const [team, names] of Object.entries(info.players))
    for (const name of names) roster.set(id(name), [name, team]);
  function batter(pid) {
    if (!bat.has(pid))
      bat.set(pid, {
        runs: 0,
        balls: 0,
        fours: 0,
        sixes: 0,
        dismissal: null,
        outs: 0,
      });
    return bat.get(pid);
  }
  for (const [index, inning] of innings.entries()) {
    if (inning.super_over) continue;
    for (const over of inning.overs || [])
      for (const d of over.deliveries) {
        const a = id(d.batter),
          b = id(d.bowler),
          r = d.runs.batter,
          x = d.extras || {};
        const h = batter(a);
        h.runs += r;
        if (!x.wides) h.balls++;
        if (!d.runs.non_boundary && r === 4) h.fours++;
        if (!d.runs.non_boundary && r === 6) h.sixes++;
        if (!bowl.has(b)) bowl.set(b, { wickets: 0, balls: 0, runs: 0 });
        const v = bowl.get(b);
        if (!x.wides && !x.noballs) v.balls++;
        v.runs += r + (x.wides || 0) + (x.noballs || 0);
        let wickets = 0;
        for (const w of d.wickets || []) {
          if (
            ['retired hurt', 'retired not out', 'absent hurt'].includes(w.kind)
          )
            continue;
          const out = batter(id(w.player_out));
          out.outs++;
          out.dismissal = w.kind;
          if (credited.has(w.kind)) wickets++;
        }
        v.wickets += wickets;
        deliveries.push([
          deliveries.length + 1,
          index + 1,
          over.over,
          a,
          b,
          r,
          d.runs.extras,
          d.runs.total,
          wickets,
        ]);
      }
  }
  for (const pid of [...bat.keys(), ...bowl.keys()])
    if (!roster.has(pid)) {
      const name = Object.keys(info.registry.people).find((n) => id(n) === pid);
      roster.set(pid, [name, 'Substitute']);
    }
  return { roster, bat, bowl, deliveries };
}
async function insert(db, table, rows) {
  if (!rows.length) return;
  const group = '(' + rows[0].map(() => '?').join(',') + ')';
  await db.query(
    'INSERT INTO ' + table + ' VALUES ' + rows.map(() => group).join(','),
    rows.flat(),
  );
}
export async function load(limit = Infinity) {
  const db = await pool.getConnection();
  let count = 0;
  try {
    const existing = new Set(
      (await db.query('SELECT id FROM matches'))[0].map((r) => r.id),
    );
    const known = new Set(
      (await db.query('SELECT id FROM players'))[0].map((r) => r.id),
    );
    for (const file of readdirSync(folder)
      .filter((f) => /^\d+\.json$/.test(f))
      .sort()
      .slice(0, limit)) {
      const mid = Number(file.split('.')[0]);
      if (existing.has(mid)) continue;
      const data = JSON.parse(readFileSync(folder + file, 'utf8')),
        i = data.info;
      const { roster, bat, bowl, deliveries } = score(data);
      await db.beginTransaction();
      try {
        await insert(db, 'matches', [
          [
            mid,
            i.dates[0],
            Number(i.dates[0].slice(0, 4)),
            i.match_type,
            ...i.teams,
            i.venue || null,
          ],
        ]);
        await insert(
          db,
          'players',
          [...roster]
            .filter(([p]) => !known.has(p))
            .map(([p, [n]]) => [p, n, null]),
        );
        await insert(
          db,
          'player_match_map',
          [...roster].map(([p, [, team]]) => [mid, p, team]),
        );
        await insert(
          db,
          'batting_stats',
          [...bat].map(([p, h]) => [
            mid,
            p,
            h.runs,
            h.balls,
            h.fours,
            h.sixes,
            h.dismissal,
            null,
            h.outs,
          ]),
        );
        await insert(
          db,
          'bowling_stats',
          [...bowl].map(([p, v]) => [mid, p, v.wickets, v.balls, v.runs]),
        );
        for (let j = 0; j < deliveries.length; j += 80)
          await insert(
            db,
            'deliveries',
            deliveries.slice(j, j + 80).map((row) => [mid, ...row]),
          );
        await db.commit();
        for (const p of roster.keys()) known.add(p);
        count++;
      } catch (e) {
        await db.rollback();
        throw Error('Import failed for ' + file + ': ' + (e.code || e.name));
      }
    }
    console.log('Imported', count, 'matches;', known.size, 'players');
  } finally {
    db.release();
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    await load();
  } finally {
    await pool.end();
  }
}
