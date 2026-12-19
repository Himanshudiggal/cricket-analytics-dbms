import { Router } from 'express';
import { pool } from '../db.js';
import { auth } from '../middleware/auth.js';

const router = Router();
for (const key of ['playerId', 'id'])
  router.param(key, (req, res, next, id) =>
    /^[1-9]\d{0,9}$/.test(id)
      ? next()
      : res.status(400).json({ message: 'Invalid player' }),
  );

/**
 * GET /api/stats/form-trend/:playerId
 * Last n batting appearances
 * Role-restricted to analyst/coach/manager/admin
 */
router.get(
  '/form-trend/:playerId',
  auth(['analyst', 'coach', 'manager', 'admin']),
  async (req, res) => {
    try {
      const playerId = Number(req.params.playerId);
      const n = Number(req.query.n || 5);
      if (!Number.isInteger(n) || n < 1 || n > 100)
        return res.status(400).json({ message: 'Invalid sample size' });
      const [rows] = await pool.query(
        'SELECT m.match_date,b.runs,AVG(b.runs) OVER (ORDER BY m.match_date,m.id ROWS BETWEEN ' +
          (n - 1) +
          ' PRECEDING AND CURRENT ROW) rolling_avg_runs FROM batting_stats b JOIN matches m ON m.id=b.match_id WHERE b.player_id=? ORDER BY m.match_date DESC,m.id DESC LIMIT ?',
        [playerId, n],
      );
      res.json(rows);
    } catch (err) {
      res.status(500).json({ message: 'Request failed' });
    }
  },
);

/**
 * GET /api/stats/batting/alltime
 * Returns top batting career stats (runs, average, SR)
 */
router.get(
  '/batting/alltime',
  auth(['analyst', 'coach', 'manager', 'admin']),
  async (req, res) => {
    try {
      const [rows] = await pool.query(
        'SELECT * FROM view_top_scorers ORDER BY total_runs DESC,player_id LIMIT 100',
      );
      res.json(rows);
    } catch (err) {
      res.status(500).json({ message: 'Request failed' });
    }
  },
);

/**
 * GET /api/stats/bowling/top
 * Returns top wicket takers
 */
router.get(
  '/bowling/top',
  auth(['analyst', 'coach', 'manager', 'admin']),
  async (req, res) => {
    try {
      const [rows] = await pool.query(
        'SELECT * FROM view_top_wicket_takers ORDER BY wickets DESC,player_id LIMIT 100',
      );
      res.json(rows);
    } catch (err) {
      res.status(500).json({ message: 'Request failed' });
    }
  },
);

/**
 * GET /api/stats/batting/yearly/:playerId
 * Returns per-year batting stats for a specific player
 */
router.get(
  '/batting/yearly/:playerId',
  auth(['analyst', 'coach', 'manager', 'admin']),
  async (req, res) => {
    try {
      const { playerId } = req.params;
      const [rows] = await pool.query(
        'SELECT season AS year,total_runs AS runs FROM v_player_season_batting WHERE player_id = ? ORDER BY season DESC',
        [playerId],
      );
      res.json(rows);
    } catch (err) {
      res.status(500).json({ message: 'Request failed' });
    }
  },
);

/**
 * GET /api/stats/player/:id/career
 * Returns lifetime career stats for one player
 */
router.get(
  '/player/:id/career',
  auth(['analyst', 'coach', 'manager', 'admin']),
  async (req, res) => {
    try {
      const { id } = req.params;
      const [rows] = await pool.query(
        'SELECT p.name player_name,p.id player_id,t.total_runs,t.batting_average,t.strike_rate,w.wickets,w.economy FROM players p LEFT JOIN view_top_scorers t ON t.player_id=p.id LEFT JOIN view_top_wicket_takers w ON w.player_id=p.id WHERE p.id=?',
        [id],
      );
      if (!rows.length)
        return res.status(404).json({ message: 'Player not found' });
      res.json(rows[0]);
    } catch (err) {
      res.status(500).json({ message: 'Request failed' });
    }
  },
);

/**
 * ✅ NEW: GET /api/stats/matches-by-month
 * Returns total matches played per month (grouped by year and month)
 */
router.get(
  '/matches-by-month',
  auth(['analyst', 'coach', 'manager', 'admin']),
  async (req, res) => {
    try {
      const [rows] = await pool.query(
        'SELECT season_year AS year,SUBSTR(match_date,6,2) month_num,COUNT(*) matches_played FROM matches GROUP BY season_year,SUBSTR(match_date,6,2) ORDER BY season_year,month_num',
      );
      res.json(
        rows.map((r) => ({
          ...r,
          month_num: Number(r.month_num),
          month: new Date(
            Date.UTC(2000, Number(r.month_num) - 1, 1),
          ).toLocaleString('en', { month: 'long', timeZone: 'UTC' }),
        })),
      );
    } catch {
      res.status(500).json({ message: 'Request failed' });
    }
  },
);
export default router;
