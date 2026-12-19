import { Link } from 'react-router-dom';
import { useState } from 'react';
import { Leaders, Status } from '../components/UI';
import { fmt, useData } from '../api/client';
import { ArrowUpRight } from 'lucide-react';
function Pitch() {
  return (
    <svg className="pitch" viewBox="0 0 410 260" aria-hidden="true">
      <defs>
        <pattern
          id="grass"
          width="50"
          height="30"
          patternUnits="userSpaceOnUse"
        >
          <rect width="25" height="30" fill="#ffffff" opacity=".045" />
        </pattern>
      </defs>
      <g transform="rotate(26 210 130)">
        <circle cx="210" cy="130" r="188" fill="url(#grass)" stroke="#84b59c" />
        <circle
          cx="210"
          cy="130"
          r="174"
          fill="none"
          stroke="#84b59c"
          strokeDasharray="3 5"
        />
        <rect
          x="122"
          y="-4"
          width="176"
          height="268"
          rx="88"
          fill="none"
          stroke="#b3d4ae"
          strokeDasharray="6 5"
        />
        <rect x="190" y="69" width="40" height="122" fill="#d7c794" />
        <path
          d="M185 82h50M185 177h50M190 75h40M190 185h40"
          stroke="white"
          strokeWidth="2"
        />
        {[
          [-12, 23],
          [95, 6],
          [300, 8],
          [378, 88],
          [380, 217],
          [238, 248],
          [100, 213],
          [127, 108],
        ].map(([x, y]) => (
          <g key={x}>
            <path d={'M210 80L' + x + ' ' + y} stroke="#d5fa71" opacity=".75" />
            <circle cx={x} cy={y} r="4" fill="#d5fa71" />
          </g>
        ))}
      </g>
    </svg>
  );
}
export default function Dashboard() {
  const { data, error } = useData('/dashboard/summary');
  const trend = useData('/stats/matches-by-month');
  const [season, set] = useState('');
  const year = season || data?.recent_seasons[0];
  const months = Array.from(
    { length: 12 },
    (_, i) =>
      trend.data?.find((m) => m.year == year && m.month_num === i + 1)
        ?.matches_played || 0,
  );
  return (
    <>
      <section className="hero">
        <Pitch />
        <small>CRICKET ANALYTICS</small>
        <h1>Match overview</h1>
        {data ? (
          <div className="metrics">
            {[
              [data.total_matches, 'Matches'],
              [data.total_players, 'Players'],
              [data.recent_seasons.length, 'Years'],
            ].map(([n, l]) => (
              <div key={l}>
                <strong>{fmt(n)}</strong>
                {l}
              </div>
            ))}
          </div>
        ) : (
          <Status error={error} />
        )}
      </section>
      <section className="card">
        <div className="row">
          <h2>Matches by month</h2>
          <select
            aria-label="Year"
            value={year || ''}
            onChange={(e) => set(e.target.value)}
          >
            {data?.recent_seasons.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </div>
        {trend.data?.length && year ? (
          <div className="chart">
            {months.map((n, i) => (
              <div key={i}>
                <b>{n}</b>
                <div
                  style={{ height: (100 * n) / Math.max(...months, 1) + 'px' }}
                  className={n === Math.max(...months) && n ? 'peak' : ''}
                />
                {
                  'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[
                    i
                  ]
                }
              </div>
            ))}
          </div>
        ) : (
          <Status error={trend.error} empty={trend.data} />
        )}
      </section>
      <div className="grid">
        {['Leading batters', 'Leading bowlers'].map((title, i) => (
          <section className="card" key={title}>
            <div className="row">
              <h2>{title}</h2>
              <Link
                aria-label={'More ' + title}
                to={i ? '/top-scorers?tab=bowling' : '/top-scorers'}
              >
                <ArrowUpRight />
              </Link>
            </div>
            <Leaders bowling={!!i} limit={5} />
          </section>
        ))}
      </div>
    </>
  );
}
