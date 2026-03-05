-- ============================================================
--  KING — Video Platform Database Schema (MySQL)
-- ============================================================

CREATE DATABASE IF NOT EXISTS king CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE king;

-- ── Users ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  username     VARCHAR(40)  NOT NULL UNIQUE,
  display_name VARCHAR(80)  NOT NULL,
  email        VARCHAR(200) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  avatar_url   TEXT,
  bio          TEXT,
  is_verified  TINYINT(1)   DEFAULT 0,
  follower_count INT         DEFAULT 0,
  following_count INT        DEFAULT 0,
  video_count  INT           DEFAULT 0,
  created_at   DATETIME     DEFAULT CURRENT_TIMESTAMP
);

-- ── Videos ────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS videos (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  user_id      INT          NOT NULL,
  title        VARCHAR(200),
  description  TEXT,
  video_url    TEXT         NOT NULL,
  thumbnail_url TEXT,
  duration     INT          DEFAULT 0,   -- seconds
  like_count   INT          DEFAULT 0,
  comment_count INT         DEFAULT 0,
  share_count  INT          DEFAULT 0,
  view_count   INT          DEFAULT 0,
  is_published TINYINT(1)   DEFAULT 1,
  created_at   DATETIME     DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user (user_id),
  INDEX idx_created (created_at DESC)
);

-- ── Likes ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS likes (
  id        INT AUTO_INCREMENT PRIMARY KEY,
  user_id   INT NOT NULL,
  video_id  INT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_like (user_id, video_id),
  FOREIGN KEY (user_id)  REFERENCES users(id)  ON DELETE CASCADE,
  FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE CASCADE
);

-- ── Comments ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS comments (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT  NOT NULL,
  video_id   INT  NOT NULL,
  parent_id  INT  DEFAULT NULL,
  body       TEXT NOT NULL,
  like_count INT  DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id)  REFERENCES users(id)  ON DELETE CASCADE,
  FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE CASCADE,
  INDEX idx_video (video_id)
);

-- ── Follows ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS follows (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  follower_id INT NOT NULL,
  followed_id INT NOT NULL,
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_follow (follower_id, followed_id),
  FOREIGN KEY (follower_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (followed_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ── Notifications ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS notifications (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT  NOT NULL,           -- recipient
  actor_id   INT  NOT NULL,           -- who triggered
  type       ENUM('like','comment','follow','mention') NOT NULL,
  video_id   INT  DEFAULT NULL,
  message    TEXT,
  is_read    TINYINT(1) DEFAULT 0,
  created_at DATETIME  DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id)  REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX idx_user_unread (user_id, is_read)
);

-- ── Saved/Bookmarks ───────────────────────────────────────
CREATE TABLE IF NOT EXISTS saved_videos (
  id        INT AUTO_INCREMENT PRIMARY KEY,
  user_id   INT NOT NULL,
  video_id  INT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_save (user_id, video_id),
  FOREIGN KEY (user_id)  REFERENCES users(id)  ON DELETE CASCADE,
  FOREIGN KEY (video_id) REFERENCES videos(id) ON DELETE CASCADE
);
