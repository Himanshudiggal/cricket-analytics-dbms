import { useParams, Link } from 'react-router-dom';
import { useData, fmt } from '../api/client';
import { Status, Seasons } from '../components/UI';
export default function PlayerCareer() {
  const { id } = useParams();
  const { data, error } = useData('/stats/player/' + id + '/career');
  const yearly = useData('/players/' + id + '/season-summary');
  if (!data || !yearly.data) return <Status error={error || yearly.error} />;
  return (
    <>
      <Link to="/players">← Players</Link>
      <h1>{data.player_name}</h1>
      <section className="hero metrics">
        {[
          ['Runs', 'total_runs'],
          ['Batting average', 'batting_average'],
          ['Strike rate', 'strike_rate'],
          ['Wickets', 'wickets'],
          ['Economy', 'economy'],
        ].map(([label, key]) => (
          <div key={key}>
            <strong>{fmt(data[key])}</strong>
            {label}
          </div>
        ))}
      </section>
      <Seasons players={[{ ...yearly.data, name: data.player_name }]} />
    </>
  );
}
