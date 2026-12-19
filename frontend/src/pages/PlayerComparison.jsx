import { useState } from 'react';
import { useData, fmt } from '../api/client';
import { Finder, Status, Seasons } from '../components/UI';
export default function PlayerComparison() {
  const [a, setA] = useState(null),
    [b, setB] = useState(null);
  const path =
    a && b && '/players/compare?player1=' + a.id + '&player2=' + b.id;
  const { data, error } = useData(path);
  const players = data && [
    { ...data.player1, name: a.name },
    { ...data.player2, name: b.name },
  ];
  return (
    <>
      <h1>Compare players</h1>
      <section className="card grid">
        <Finder label="First player" chosen={a} select={setA} />
        <Finder label="Second player" chosen={b} select={setB} />
      </section>
      {path &&
        (players ? (
          <>
            <section className="card">
              <h2>Head to head</h2>
              {['total_runs', 'fours', 'sixes', 'wickets'].map((key) => {
                const [left, right] = players.map((p) =>
                  p[key === 'wickets' ? 'bowling' : 'batting'].reduce(
                    (sum, r) => sum + Number(r[key]),
                    0,
                  ),
                );
                return (
                  <div key={key} className="duel">
                    <div className="row">
                      <b>{fmt(left)}</b>
                      {key.replace('_', ' ')}
                      <b>{fmt(right)}</b>
                    </div>
                    <div>
                      <div
                        style={{
                          width:
                            (left + right
                              ? (100 * left) / (left + right)
                              : 50) + '%',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </section>
            <Seasons players={players} />
          </>
        ) : (
          <Status error={error} />
        ))}
    </>
  );
}
