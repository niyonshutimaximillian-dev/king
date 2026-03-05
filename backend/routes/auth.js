const router  = require('express').Router();
const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const db      = require('../utils/db');
const SECRET  = process.env.JWT_SECRET || 'vuga-secret-2024';

// Register
router.post('/register', async (req, res) => {
  const { username, display_name, email, password } = req.body;
  if (!username || !email || !password)
    return res.status(400).json({ error: 'Uzuza amakuru yose' });
  try {
    const hash = await bcrypt.hash(password, 12);
    const [r] = await db.query(
      'INSERT INTO users (username,display_name,email,password_hash) VALUES (?,?,?,?)',
      [username.toLowerCase(), display_name || username, email, hash]
    );
    const token = jwt.sign({ id: r.insertId, username }, SECRET, { expiresIn: '30d' });
    res.status(201).json({ token, user: { id: r.insertId, username, display_name: display_name || username } });
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY')
      return res.status(409).json({ error: 'Username cyangwa email isanzwe ikoreshwa' });
    res.status(500).json({ error: e.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const [[user]] = await db.query('SELECT * FROM users WHERE email=?', [email]);
    if (!user) return res.status(401).json({ error: 'Email cyangwa password ntiboneye' });
    const ok = await bcrypt.compare(password, user.password_hash);
    if (!ok) return res.status(401).json({ error: 'Email cyangwa password ntiboneye' });
    const token = jwt.sign({ id: user.id, username: user.username }, SECRET, { expiresIn: '30d' });
    const { password_hash, ...safe } = user;
    res.json({ token, user: safe });
  } catch (e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
