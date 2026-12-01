-- Run this SQL in Cloudflare D1 Console (or let the backend auto-create it on first request)
CREATE TABLE IF NOT EXISTS jxstbeyond_state (
  id TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
