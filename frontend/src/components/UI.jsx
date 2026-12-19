import { Link } from 'react-router-dom';
import { fmt, useData } from '../api/client';
import { useState } from 'react';
import { Search } from 'lucide-react';
export function Status({ error, empty }) {
  return (
    <p role="status">
      {error || (empty ? 'No records found.' : 'Loading…')}{' '}
      {error && <button onClick={() => location.reload()}>Retry</button>}
    </p>
  );
}
export function Leaders({ bowling = false, limit = 100 }) {
  const { data, error } = useData(
    bowling ? '/stats/bowling/top' : '/stats/batting/alltime',
  );
  const cols = bowling
    ? ['wickets', 'balls', 'economy']
    : ['total_runs', 'fours', 'sixes', 'strike_rate'];
  if (!data?.length) return <Status error={error} empty={data} />;
  return (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            <th>Player</th>
            {(bowling
              ? ['Wkts', 'Balls', 'Econ']
              : ['Runs', '4s', '6s', 'SR']
            ).map((c) => (
              <th key={c}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.slice(0, limit).map((p, i) => (
            <tr key={p.player_id}>
              <td>
                <span className="rank">{String(i + 1).padStart(2, '0')}</span>
                <Link to={'/player/' + p.player_id}>{p.player_name}</Link>
              </td>
              {cols.map((k) => (
                <td key={k}>{fmt(p[k])}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export function Finder({ label = 'Search players', select, chosen }) {
  const [query, set] = useState('');
  const { data, error } = useData(
    chosen ? null : '/players?q=' + encodeURIComponent(query),
    180,
  );
  if (chosen)
    return (
      <button
        className="choice"
        onClick={() => {
          set('');
          select(null);
        }}
      >
        {chosen.name} ×
      </button>
    );
  return (
    <div>
      <label className="search">
        <Search />
        <input
          value={query}
          aria-label={label}
          placeholder={label}
          maxLength={100}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      {!data?.length ? (
        <Status error={error} empty={data} />
      ) : (
        <div className={select ? 'options' : 'directory'}>
          {data.slice(0, select ? 100 : 500).map((p) =>
            select ? (
              <button key={p.id} onClick={() => select(p)}>
                {p.name}
              </button>
            ) : (
              <Link key={p.id} to={'/player/' + p.id}>
                {p.name} <span>↗</span>
              </Link>
            ),
          )}
        </div>
      )}
      {!select && data?.length === 500 && (
        <p>Showing the first 500 results. Narrow your search for more.</p>
      )}
    </div>
  );
}
export function Seasons({ players }) {
  const years = [
    ...new Set(
      players.flatMap((p) => [...p.batting, ...p.bowling].map((s) => s.season)),
    ),
  ].sort();
  return (
    <section className="card scroll">
      <h2>Yearly performance</h2>
      {!years.length ? (
        <Status empty />
      ) : (
        <table>
          <thead>
            <tr>
              {['Year', 'Player', 'Runs', 'Strike rate', 'Wickets'].map((k) => (
                <th key={k}>{k}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {years.map((y) =>
              players.map((p, i) => {
                const bat = p.batting.find((s) => s.season === y),
                  bowl = p.bowling.find((s) => s.season === y);
                return (
                  <tr key={y + '-' + i}>
                    <td>{y}</td>
                    <td>{p.name}</td>
                    <td>{fmt(bat?.total_runs)}</td>
                    <td>{fmt(bat?.strike_rate)}</td>
                    <td>{fmt(bowl?.wickets)}</td>
                  </tr>
                );
              }),
            )}
          </tbody>
        </table>
      )}
    </section>
  );
}
