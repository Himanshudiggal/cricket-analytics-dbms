import { Router } from 'express';
import { pool } from '../db.js';
import { auth } from '../middleware/auth.js';

const router = Router();
const isId = (x) => typeof x === 'string' && /^[1-9]\d{0,9}$/.test(x);

/**
 * GET /api/players
 * Optional query: ?q=smith
 * Returns a list of players filtered by name dynamically
 */
router.get(
  '/',
  auth(['analyst', 'coach', 'manager', 'admin']),
  async (req, res) => {
    try {
      if (
        req.query.q !== undefined &&
        (typeof req.query.q !== 'string' || req.query.q.length > 100)
      )
        return res.status(400).json({ message: 'Invalid search' });
      const search = req.query.q ? req.query.q.trim() : '';

      let query = 'SELECT id, name, country FROM players';
      const params = [];

      // If the user typed something, apply a LIKE filter
      if (search) {
        query += ' WHERE name LIKE ?';
        params.push(`%${search}%`);
      }

      // Return more results to cover a broader search base
      query += ' ORDER BY name,id LIMIT 500';

      const [rows] = await pool.query(query, params);
      res.json(rows);
    } catch (err) {
      res.status(500).json({ message: 'Request failed' });
    }
  },
);

/**
 * GET /api/players/:id/season-summary
 * Returns batting and bowling summary per season for one player
 */
router.get(
  '/:id/season-summary',
  auth(['analyst', 'coach', 'manager', 'admin']),
  async (req, res) => {
    try {
      const id = Number(req.params.id);
      if (!isId(req.params.id))
        return res.status(400).json({ message: 'Invalid player' });

      const [bat] = await pool.query(
        'SELECT * FROM v_player_season_batting WHERE player_id = ? ORDER BY season',
        [id],
      );
      const [bowl] = await pool.query(
        'SELECT * FROM v_player_season_bowling WHERE player_id = ? ORDER BY season',
        [id],
      );

      res.json({ batting: bat, bowling: bowl });
    } catch (err) {
      res.status(500).json({ message: 'Request failed' });
    }
  },
);

/**
 * GET /api/players/compare?player1=1&player2=2
 * Returns batting and bowling summaries for both players
 */
router.get(
  '/compare',
  auth(['analyst', 'coach', 'manager', 'admin']),
  async (req, res) => {
    try {
      const { player1, player2 } = req.query;

      if (!isId(player1) || !isId(player2) || player1 === player2) {
        return res
          .status(400)
          .json({ message: 'Select two distinct player IDs' });
      }

      // Fetch player 1 stats
      const [p1bat] = await pool.query(
        'SELECT * FROM v_player_season_batting WHERE player_id = ? ORDER BY season',
        [player1],
      );
      const [p1bowl] = await pool.query(
        'SELECT * FROM v_player_season_bowling WHERE player_id = ? ORDER BY season',
        [player1],
      );

      // Fetch player 2 stats
      const [p2bat] = await pool.query(
        'SELECT * FROM v_player_season_batting WHERE player_id = ? ORDER BY season',
        [player2],
      );
      const [p2bowl] = await pool.query(
        'SELECT * FROM v_player_season_bowling WHERE player_id = ? ORDER BY season',
        [player2],
      );

      if (!(p1bat.length + p1bowl.length) || !(p2bat.length + p2bowl.length))
        return res
          .status(404)
          .json({ message: 'No performance data for one or both players' });
      res.json({
        player1: { batting: p1bat, bowling: p1bowl },
        player2: { batting: p2bat, bowling: p2bowl },
      });
    } catch (err) {
      res.status(500).json({ message: 'Request failed' });
    }
  },
);

export default router;
