const router = require('express').Router();
const db     = require('../utils/db');
const auth   = require('../middleware/auth');

// GET /users/:username
router.get('/:username', async (req, res) => {
  try {
    const [[u]] = await db.query(
      'SELECT id,username,display_name,avatar_url,bio,is_verified,follower_count,following_count,video_count,created_at FROM users WHERE username=?',
      [req.params.username]
    );
    if (!u) return res.status(404).json({ error: 'Umukoresha ntaboneka' });
    const [videos] = await db.query(
      'SELECT * FROM videos WHERE user_id=? AND is_published=1 ORDER BY created_at DESC', [u.id]
    );
    res.json({ ...u, videos });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// POST /users/:id/follow
router.post('/:id/follow', auth, async (req, res) => {
  const targetId = req.params.id;
  if (String(targetId) === String(req.user.id))
    return res.status(400).json({ error: "Ntushobora kwifuata" });
  try {
    const [[e]] = await db.query('SELECT id FROM follows WHERE follower_id=? AND followed_id=?', [req.user.id, targetId]);
    if (e) {
      await db.query('DELETE FROM follows WHERE follower_id=? AND followed_id=?', [req.user.id, targetId]);
      await db.query('UPDATE users SET follower_count=GREATEST(follower_count-1,0) WHERE id=?', [targetId]);
      await db.query('UPDATE users SET following_count=GREATEST(following_count-1,0) WHERE id=?', [req.user.id]);
      return res.json({ following: false });
    }
    await db.query('INSERT INTO follows (follower_id,followed_id) VALUES (?,?)', [req.user.id, targetId]);
    await db.query('UPDATE users SET follower_count=follower_count+1 WHERE id=?', [targetId]);
    await db.query('UPDATE users SET following_count=following_count+1 WHERE id=?', [req.user.id]);
    await db.query(
      'INSERT INTO notifications (user_id,actor_id,type,message) VALUES (?,?,?,?)',
      [targetId, req.user.id, 'follow', `@${req.user.username} akurikira`]
    );
    res.json({ following: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// GET /users/search?q=
router.get('/search/people', async (req, res) => {
  const q = `%${req.query.q || ''}%`;
  try {
    const [rows] = await db.query(
      'SELECT id,username,display_name,avatar_url,is_verified,follower_count FROM users WHERE username LIKE ? OR display_name LIKE ? LIMIT 20',
      [q, q]
    );
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
