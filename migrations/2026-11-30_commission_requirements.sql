-- Run in Supabase SQL Editor
-- Per-person daily checkbox on the team daily log confirming that commission
-- requirements were completed for every sale that person made today. Appears
-- as a new column between "Axle follow-ups scheduled" and "Axle shift" on
-- the daily log grid. Column header has a ⓘ View requirements button that
-- opens the full 4-item checklist (credit card saved, welcome email sent,
-- added to New Guests & Outreach, 🆕 emoji added — members only).

ALTER TABLE daily_logs
  ADD COLUMN IF NOT EXISTS commission_requirements_done BOOLEAN NOT NULL DEFAULT FALSE;
