import { Router } from 'express';
import { pool, demo } from '../db.js';
import { auth } from '../middleware/auth.js';
import { upsertBattingSchema } from '../utils/validators.js';

const router = Router();

router.post('/upsert-batting', auth(['analyst', 'admin']), async (req, res) => {
  const { error, value } = upsertBattingSchema.validate(req.body);
  if (error) return res.status(400).json({ message: error.message });
  const {
    match_id,
    player_id,
    runs,
    balls,
    fours,
    sixes,
    dismissal,
    batting_position,
  } = value;
  try {
    const values = [
      runs,
      balls,
      fours,
      sixes,
      dismissal || null,
      batting_position || null,
      dismissal && !['retired hurt', 'not out'].includes(dismissal) ? 1 : 0,
    ];
    const conflict = demo
      ? 'ON CONFLICT(match_id,player_id) DO UPDATE SET'
      : 'ON DUPLICATE KEY UPDATE';
    await pool.query(
      'INSERT INTO batting_stats(match_id,player_id,runs,balls,fours,sixes,dismissal,batting_position,outs) VALUES(?,?,?,?,?,?,?,?,?) ' +
        conflict +
        ' runs=?,balls=?,fours=?,sixes=?,dismissal=?,batting_position=?,outs=?',
      [match_id, player_id, ...values, ...values],
    );
    res.json({ message: 'Upserted' });
  } catch (e) {
    if (['ER_NO_REFERENCED_ROW_2', 'ERR_SQLITE_ERROR'].includes(e.code))
      return res.status(400).json({ message: 'Invalid match or player' });
    res.status(500).json({ message: 'Request failed' });
  }
});

export default router;
