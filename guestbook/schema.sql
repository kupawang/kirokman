-- 방명록 표. social(SNS 링크)과 ip_hash는 공개 API로 절대 나가지 않습니다.
CREATE TABLE IF NOT EXISTS entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL DEFAULT '익명',
  message TEXT NOT NULL,
  social TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',  -- pending | approved | hidden
  ip_hash TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);
CREATE INDEX IF NOT EXISTS entries_status ON entries (status, created_at);
