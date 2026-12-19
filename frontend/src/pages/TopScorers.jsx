import { Leaders } from '../components/UI';
import { useSearchParams } from 'react-router-dom';
export default function TopScorers() {
  const [params, change] = useSearchParams();
  const b = params.get('tab') === 'bowling';
  const set = (value) => change(value ? { tab: 'bowling' } : {});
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
