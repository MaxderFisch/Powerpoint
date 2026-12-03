-- The worker creates these tables by itself on the first request.
-- This file is only here for reference (or: npx wrangler d1 execute terror-vote --remote --file=schema.sql)

CREATE TABLE IF NOT EXISTS votes (
  poll   TEXT NOT NULL,
  voter  TEXT NOT NULL,
  option TEXT NOT NULL,
  ts     INTEGER NOT NULL,
  PRIMARY KEY (poll, voter)          -- one vote per phone per question
);

CREATE TABLE IF NOT EXISTS state (k TEXT PRIMARY KEY, v TEXT);   -- k = 'active' → open question
CREATE TABLE IF NOT EXISTS seen  (voter TEXT PRIMARY KEY, ts INTEGER NOT NULL);  -- heartbeats → "jurors online"
