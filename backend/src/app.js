import express from 'express';
import helmet from 'helmet';
import { rateLimit } from 'express-rate-limit';
import { pool, demo } from './db.js';
import auth from './routes/auth.routes.js';
import players from './routes/players.routes.js';
import stats from './routes/stats.routes.js';
import admin from './routes/admin.routes.js';
import dashboard from './routes/dashboard.routes.js';
import { fileURLToPath } from 'node:url';
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)
  throw Error('Set JWT_SECRET to a random value of at least 32 characters');
export const app = express();
app.use(helmet(), express.json({ limit: '16kb' }));
app.get(['/health', '/api/health'], async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', demo });
  } catch {
    res.status(503).json({ status: 'unavailable' });
  }
});
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
app.use(
  '/api/auth',
  rateLimit({
    windowMs: 60000,
    limit: 20,
    skipSuccessfulRequests: true,
    message: { message: 'Too many attempts. Wait a minute.' },
  }),
  auth,
);
app.use('/api/players', players);
app.use('/api/stats', stats);
app.use('/api/admin', admin);
app.use('/api/dashboard', dashboard);
app.use('/api', (req, res) =>
  res.status(404).json({ message: 'Unknown endpoint' }),
);
const dist = fileURLToPath(new URL('../../frontend/dist/', import.meta.url));
app.use(express.static(dist));
app.get('*', (req, res) => res.sendFile(dist + 'index.html'));
app.use((err, req, res, next) => {
  const status = err.status === 400 ? 400 : err.status === 413 ? 413 : 500;
  res
    .status(status)
    .json({ message: status === 500 ? 'Request failed' : 'Invalid request' });
});
