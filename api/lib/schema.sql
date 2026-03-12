-- The Rebuild Letter - Database Schema
-- Run this once on your Neon Postgres database

CREATE TABLE IF NOT EXISTS signatures (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  country TEXT,
  signature_blob_url TEXT,
  verification_token TEXT UNIQUE,
  verified_at TIMESTAMP,
  reminder_sent_at TIMESTAMP,
  co_creator BOOLEAN DEFAULT FALSE,
  display_order INTEGER,
  created_at TIMESTAMP DEFAULT NOW(),
  consented BOOLEAN DEFAULT TRUE
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_signatures_verified ON signatures(verified_at) WHERE verified_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_signatures_token ON signatures(verification_token);
CREATE INDEX IF NOT EXISTS idx_signatures_email ON signatures(email);
CREATE INDEX IF NOT EXISTS idx_co_creator ON signatures(co_creator) WHERE co_creator = TRUE;
CREATE INDEX IF NOT EXISTS idx_signatures_unverified ON signatures(created_at, verified_at, reminder_sent_at) WHERE verified_at IS NULL;

-- Comments for documentation
COMMENT ON TABLE signatures IS 'Stores letter signatures with email verification';
COMMENT ON COLUMN signatures.verified_at IS 'NULL until user clicks verification email link';
COMMENT ON COLUMN signatures.reminder_sent_at IS 'Timestamp when reminder email was sent to unverified user';
COMMENT ON COLUMN signatures.country IS 'Country where signatory is based';
COMMENT ON COLUMN signatures.co_creator IS 'Manually set TRUE for special signatories (e.g., Margrethe Vestager)';
COMMENT ON COLUMN signatures.display_order IS 'Custom ordering for co-creators (lower numbers appear first)';
COMMENT ON COLUMN signatures.signature_blob_url IS 'Vercel Blob storage URL for drawn signature PNG';
