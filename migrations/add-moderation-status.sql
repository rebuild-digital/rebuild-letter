-- Add moderation_status column for suspicion-based name review
ALTER TABLE signatures ADD COLUMN IF NOT EXISTS moderation_status TEXT DEFAULT NULL;

-- Backfill: treat all existing verified signatures as auto-approved
UPDATE signatures SET moderation_status = 'auto_approved' WHERE verified_at IS NOT NULL AND moderation_status IS NULL;

-- Index for querying pending reviews
CREATE INDEX IF NOT EXISTS idx_signatures_moderation ON signatures(moderation_status);
