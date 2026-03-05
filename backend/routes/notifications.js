const router = require('express').Router();
const db     = require('../utils/db');
const auth   = require('../middleware/auth');

router.get('/', auth, async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT n.*, u.username AS actor_username, u.display_name AS actor_name, u.avatar_url AS actor_avatar
      FROM notifications n JOIN users u ON u.id=n.actor_id
      WHERE n.user_id=? ORDER BY n.created_at DESC LIMIT 50`, [req.user.id]);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

router.post('/read-all', auth, async (req, res) => {
  await db.query('UPDATE notifications SET is_read=1 WHERE user_id=?', [req.user.id]);
  res.json({ ok: true });
});

module.exports = router;
