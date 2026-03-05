const router  = require('express').Router();
const multer  = require('multer');
const path    = require('path');
const fs      = require('fs');
const db      = require('../utils/db');
const auth    = require('../middleware/auth');

// ── Multer storage ────────────────────────────────────────
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = file.mimetype.startsWith('video') ? 'uploads/videos' : 'uploads/thumbnails';
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${path.extname(file.originalname)}`);
  },
});
const upload = multer({
  storage,
  limits: { fileSize: 200 * 1024 * 1024 }, // 200MB
  fileFilter: (_, file, cb) => {
    const ok = file.mimetype.startsWith('video/') || file.mimetype.startsWith('image/');
    cb(ok ? null : new Error('Kohereza video cyangwa ifoto gusa'), ok);
  },
});

// ── GET /feed  (for-you scroll feed) ─────────────────────
router.get('/feed', async (req, res) => {
  const userId = req.headers.authorization ? (() => {
    try { const jwt = require('jsonwebtoken');
      return jwt.verify(req.headers.authorization.slice(7), process.env.JWT_SECRET || 'vuga-secret-2024').id;
    } catch { return null; } })() : null;

  const page  = parseInt(req.query.page  || 1);
  const limit = parseInt(req.query.limit || 10);
  const offset = (page - 1) * limit;

  try {
    const [videos] = await db.query(`
      SELECT v.*, u.username, u.display_name, u.avatar_url, u.is_verified
        ${userId ? ', IF(l.id IS NOT NULL,1,0) AS liked_by_me, IF(s.id IS NOT NULL,1,0) AS saved_by_me' : ', 0 AS liked_by_me, 0 AS saved_by_me'}
      FROM videos v
      JOIN users u ON u.id = v.user_id
      ${userId ? `LEFT JOIN likes l ON l.video_id=v.id AND l.user_id=${db.escape ? db.escape(userId) : userId}
                  LEFT JOIN saved_videos s ON s.video_id=v.id AND s.user_id=${userId}` : ''}
      WHERE v.is_published=1
      ORDER BY v.created_at DESC
      LIMIT ? OFFSET ?`, [limit, offset]);
    res.json(videos);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ── GET /search ───────────────────────────────────────────
router.get('/search', async (req, res) => {
  const q = `%${req.query.q || ''}%`;
  try {
    const [rows] = await db.query(`
      SELECT v.*, u.username, u.display_name, u.avatar_url
      FROM videos v JOIN users u ON u.id=v.user_id
      WHERE v.is_published=1 AND (v.title LIKE ? OR v.description LIKE ? OR u.username LIKE ?)
      ORDER BY v.view_count DESC LIMIT 30`, [q, q, q]);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ── POST /upload ──────────────────────────────────────────
router.post('/upload', auth, upload.fields([
  { name: 'video', maxCount: 1 },
  { name: 'thumbnail', maxCount: 1 },
]), async (req, res) => {
  if (!req.files?.video) return res.status(400).json({ error: 'Shyiramo video' });
  const { title, description } = req.body;
  const videoUrl     = `/${req.files.video[0].path}`;
  const thumbnailUrl = req.files.thumbnail ? `/${req.files.thumbnail[0].path}` : null;
  try {
    const [r] = await db.query(
      'INSERT INTO videos (user_id,title,description,video_url,thumbnail_url) VALUES (?,?,?,?,?)',
      [req.user.id, title || '', description || '', videoUrl, thumbnailUrl]
    );
    await db.query('UPDATE users SET video_count=video_count+1 WHERE id=?', [req.user.id]);
    res.status(201).json({ id: r.insertId, video_url: videoUrl, message: 'Video yawe yoherejwe!' });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ── POST /:id/like ────────────────────────────────────────
router.post('/:id/like', auth, async (req, res) => {
  const vid = req.params.id;
  try {
    const [[existing]] = await db.query('SELECT id FROM likes WHERE user_id=? AND video_id=?', [req.user.id, vid]);
    if (existing) {
      await db.query('DELETE FROM likes WHERE user_id=? AND video_id=?', [req.user.id, vid]);
      await db.query('UPDATE videos SET like_count=GREATEST(like_count-1,0) WHERE id=?', [vid]);
      return res.json({ liked: false });
    }
    await db.query('INSERT INTO likes (user_id,video_id) VALUES (?,?)', [req.user.id, vid]);
    await db.query('UPDATE videos SET like_count=like_count+1 WHERE id=?', [vid]);
    // Notification
    const [[video]] = await db.query('SELECT user_id FROM videos WHERE id=?', [vid]);
    if (video && video.user_id !== req.user.id) {
      await db.query(
        'INSERT INTO notifications (user_id,actor_id,type,video_id,message) VALUES (?,?,?,?,?)',
        [video.user_id, req.user.id, 'like', vid, `@${req.user.username} yifuza video yawe`]
      );
    }
    res.json({ liked: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ── GET /:id/comments ─────────────────────────────────────
router.get('/:id/comments', async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT c.*, u.username, u.display_name, u.avatar_url
      FROM comments c JOIN users u ON u.id=c.user_id
      WHERE c.video_id=? AND c.parent_id IS NULL
      ORDER BY c.created_at DESC LIMIT 50`, [req.params.id]);
    res.json(rows);
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ── POST /:id/comments ────────────────────────────────────
router.post('/:id/comments', auth, async (req, res) => {
  const { body } = req.body;
  if (!body?.trim()) return res.status(400).json({ error: 'Andika igitekerezo' });
  const vid = req.params.id;
  try {
    const [r] = await db.query(
      'INSERT INTO comments (user_id,video_id,body) VALUES (?,?,?)',
      [req.user.id, vid, body]
    );
    await db.query('UPDATE videos SET comment_count=comment_count+1 WHERE id=?', [vid]);
    const [[video]] = await db.query('SELECT user_id FROM videos WHERE id=?', [vid]);
    if (video && video.user_id !== req.user.id) {
      await db.query(
        'INSERT INTO notifications (user_id,actor_id,type,video_id,message) VALUES (?,?,?,?,?)',
        [video.user_id, req.user.id, 'comment', vid, `@${req.user.username} yatanze igitekerezo`]
      );
    }
    res.status(201).json({ id: r.insertId, body, username: req.user.username });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

// ── POST /:id/view ────────────────────────────────────────
router.post('/:id/view', async (req, res) => {
  await db.query('UPDATE videos SET view_count=view_count+1 WHERE id=?', [req.params.id])
    .catch(() => {});
  res.json({ ok: true });
});

// ── POST /:id/save ────────────────────────────────────────
router.post('/:id/save', auth, async (req, res) => {
  const vid = req.params.id;
  try {
    const [[e]] = await db.query('SELECT id FROM saved_videos WHERE user_id=? AND video_id=?', [req.user.id, vid]);
    if (e) {
      await db.query('DELETE FROM saved_videos WHERE user_id=? AND video_id=?', [req.user.id, vid]);
      return res.json({ saved: false });
    }
    await db.query('INSERT INTO saved_videos (user_id,video_id) VALUES (?,?)', [req.user.id, vid]);
    res.json({ saved: true });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
