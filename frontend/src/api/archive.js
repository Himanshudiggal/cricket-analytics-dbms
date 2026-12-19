// Pages serves a static snapshot. Keep the same response shapes as the API.
let snapshot;
export async function readArchive(path) {
  snapshot ??= fetch(import.meta.env.BASE_URL + 'archive.json').then(
    (response) => {
      if (!response.ok) throw Error('Archive unavailable');
      return response.json();
    },
  );
  const { summary, months, batting, bowling, players, seasons } =
    await snapshot;
  const { pathname, searchParams } = new URL(path, location.origin);
  const id = Number(pathname.split('/').at(-2));
  switch (pathname) {
    case '/dashboard/summary':
      return summary;
    case '/stats/matches-by-month':
      return months;
    case '/stats/batting/alltime':
      return batting.slice(0, 100);
    case '/stats/bowling/top':
      return bowling.slice(0, 100);
    case '/players': {
      const query = (searchParams.get('q') || '').trim().toLowerCase();
      return players
        .filter((p) => p.name.toLowerCase().includes(query))
        .slice(0, 500);
    }
    case '/players/compare': {
      const a = Number(searchParams.get('player1')),
        b = Number(searchParams.get('player2'));
      if (a === b) throw Error('Select two different players.');
      if (seasons[a] && seasons[b])
        return { player1: seasons[a], player2: seasons[b] };
      break;
    }
    case '/players/' + id + '/season-summary':
      if (seasons[id]) return seasons[id];
      break;
    case '/stats/player/' + id + '/career': {
      const player = players.find((p) => p.id === id);
      if (player)
        return {
          player_name: player.name,
          ...batting.find((p) => p.player_id === id),
          ...bowling.find((p) => p.player_id === id),
        };
      break;
    }
  }
  throw Error('Player not found.');
}
