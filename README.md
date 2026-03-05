# 👑 KING — Video Platform
### by KING DESIGN CO.LTD

Platform ya video nka TikTok yubatswe na React + Node.js + MySQL.

---

## 🚀 Gutangira (Setup)

### 1. Database — XAMPP

**phpMyAdmin (Byoroheje):**
1. Fungura http://localhost/phpmyadmin
2. Kanda **"New"** → Andika: `king` → **"Create"**
3. Kanda **"king"** → **"Import"** → Hitamo `database/schema.sql` → **"Go"**

**Command Line:**
```bash
cd C:\xampp\mysql\bin
mysql -u root -p -e "CREATE DATABASE king;"
mysql -u root -p king < schema.sql
```

---

### 2. Backend

```bash
cd king/backend
npm install
```

Kora `.env` muri `backend/`:
```
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=
DB_NAME=king
JWT_SECRET=king-design-2024
PORT=5000
```

```bash
npm run dev   # → http://localhost:5000
```

---

### 3. Frontend (terminal nshya)

```bash
cd king/frontend
npm install
npm start   # → http://localhost:3000
```

---

## ✨ Features

- 👑 **KING Watermark** — amasagenda 3 mbere ya video yose
- 🎬 **Video Feed** — vertical scroll, autoplay, swipe
- 📤 **Upload** — ikora nta backend (blob URL)
- 🗑 **Siba Video** — siba yawe gusa, confirm dialog
- 👤 **Follow/Unfollow** — kurikira abantu
- ✉️ **DM Chat** — ubutumwa hagati yabantu
- 🔍 **Shakisha** — videos + abantu
- 🔔 **Impanuka** — notifications
- 💬 **Comments** — kuri buri video
- ❤️ **Likes & Save** — bookmarks

---

*KING DESIGN CO.LTD © 2024* 👑
