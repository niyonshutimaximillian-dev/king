// VUGA — Express.js Backend
const express    = require('express');
const cors       = require('cors');
const path       = require('path');
const authRoutes  = require('./routes/auth');
const videoRoutes = require('./routes/videos');
const userRoutes  = require('./routes/users');
const notifRoutes = require('./routes/notifications');

const app = express();

app.use(cors({ origin: 'http://localhost:3000', credentials: true }));
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use('/api/auth',          authRoutes);
app.use('/api/videos',        videoRoutes);
app.use('/api/users',         userRoutes);
app.use('/api/notifications', notifRoutes);

app.get('/',  (_, res) => res.json({ message: 'VUGA API ✅' }));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`VUGA backend → http://localhost:${PORT}`));
