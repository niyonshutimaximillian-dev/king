const jwt    = require('jsonwebtoken');
const SECRET = process.env.JWT_SECRET || 'vuga-secret-2024';

module.exports = (req, res, next) => {
  const h = req.headers.authorization;
  if (!h?.startsWith('Bearer '))
    return res.status(401).json({ error: 'Injira muri konti yawe' });
  try {
    req.user = jwt.verify(h.slice(7), SECRET);
    next();
  } catch { res.status(401).json({ error: 'Session yarangiye. Injira nanone.' }); }
};
