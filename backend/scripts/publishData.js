// Only public cricket statistics leave the temporary in-memory database.
import { writeFileSync } from 'node:fs';
import { readFileSync } from 'node:fs';
process.env.CRICIFY_MODE = 'demo';
const { pool } = await import('../src/db.js');
const { load } = await import('./importCricsheet.js');
for (const file of ['schema', 'views'])
  pool.exec(
    readFileSync(
      new URL('../../database/' + file + '.sql', import.meta.url),
      'utf8',
    ),
  );
await load();
const rows = async (sql) => (await pool.query(sql))[0];
const players = await rows('SELECT id,name FROM players ORDER BY name,id');
const months = await rows(
  'SELECT season_year year, CAST(SUBSTR(match_date,6,2) AS INTEGER) month_num, COUNT(*) matches_played FROM matches GROUP BY year,month_num ORDER BY year,month_num',
);
const batting = await rows(
  'SELECT * FROM view_top_scorers ORDER BY total_runs DESC,player_id',
);
const bowling = await rows(
  'SELECT * FROM view_top_wicket_takers ORDER BY wickets DESC,player_id',
);
const seasons = Object.fromEntries(
  players.map(({ id }) => [id, { batting: [], bowling: [] }]),
);
for (const type of ['batting', 'bowling']) {
  for (const { player_id, player_name, ...line } of await rows(
    'SELECT * FROM v_player_season_' + type + ' ORDER BY season',
  ))
    seasons[player_id][type].push(line);
}
const summary = {
  total_matches: months.reduce((sum, r) => sum + r.matches_played, 0),
  total_players: players.length,
  recent_seasons: [...new Set(months.map((m) => m.year))].reverse(),
};
if (
  !summary.total_matches ||
  !players.length ||
  !batting.length ||
  !bowling.length
)
  throw Error('Empty archive');
writeFileSync(
  new URL('../../frontend/dist/archive.json', import.meta.url),
  JSON.stringify({ players, months, batting, bowling, seasons, summary }),
);
await pool.end();
