import { app } from './app.js';
import { pool, demo } from './db.js';
const port = Number(process.env.PORT || 5001);
await pool.query('SELECT 1');
const server = app.listen(
  port,
  demo ? '127.0.0.1' : process.env.HOST || '127.0.0.1',
  () => console.log('Cricify on port', port),
);
for (const signal of ['SIGINT', 'SIGTERM'])
  process.once(signal, () => server.close(() => pool.end()));
