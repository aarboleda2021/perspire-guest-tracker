-- Run in Supabase SQL Editor
-- Leadership announcements can now carry multiple links instead of just one.
-- Stored as a JSONB array of {url, label}. The legacy single link_url /
-- link_label columns remain and stay in sync with the first link in the
-- array, so older clients and the cron summary keep working unchanged.

ALTER TABLE announcements
  ADD COLUMN IF NOT EXISTS links JSONB NOT NULL DEFAULT '[]'::jsonb;
