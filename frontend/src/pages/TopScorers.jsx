import { Leaders } from '../components/UI';
import { useState } from 'react';
export default function TopScorers() {
  const [b, set] = useState(location.search === '?tab=bowling');
  return (
    <>
      <h1>Rankings</h1>
      <section className="card">
        <div className="row">
          <h2>Top 100</h2>
          <div>
            {['Batting', 'Bowling'].map((s, i) => (
              <button key={s} aria-pressed={b === !!i} onClick={() => set(!!i)}>
                {s}
              </button>
            ))}
          </div>
        </div>
        <Leaders bowling={b} />
      </section>
    </>
  );
}
