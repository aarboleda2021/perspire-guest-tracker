-- Run in Supabase SQL Editor
-- One-time cleanup: trim the __attendance-report-log and __member-report-log
-- rows so each type keeps only its 20 most-recent entries. These rows record
-- every CSV upload (timestamp + row count) and are only ever read as "latest
-- upload for this type", so older ones are dead weight pushing real events
-- past Supabase's 1000-row API cap. The daily-summary cron now prunes these
-- automatically going forward.
--
-- Real calendar events and __pending-member / __dismissed-member rows are
-- NOT touched by this.

DELETE FROM events
WHERE title IN ('__attendance-report-log', '__member-report-log')
  AND id NOT IN (
    SELECT id FROM (
      SELECT id,
             ROW_NUMBER() OVER (PARTITION BY title ORDER BY created_at DESC) AS rn
      FROM events
      WHERE title IN ('__attendance-report-log', '__member-report-log')
    ) ranked
    WHERE rn <= 20
  );
