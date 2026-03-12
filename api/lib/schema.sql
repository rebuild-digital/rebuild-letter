-- The Rebuild Letter - Database Schema
-- Run this once on your Neon Postgres database

CREATE TABLE IF NOT EXISTS signatures (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  signature_blob_url TEXT,
  verification_token TEXT UNIQUE,
  verified_at TIMESTAMP,
  co_creator BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW(),
  consented BOOLEAN DEFAULT TRUE
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_signatures_verified ON signatures(verified_at) WHERE verified_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_signatures_token ON signatures(verification_token);
CREATE INDEX IF NOT EXISTS idx_signatures_email ON signatures(email);
CREATE INDEX IF NOT EXISTS idx_co_creator ON signatures(co_creator) WHERE co_creator = TRUE;

-- Comments for documentation
COMMENT ON TABLE signatures IS 'Stores letter signatures with email verification';
COMMENT ON COLUMN signatures.verified_at IS 'NULL until user clicks verification email link';
COMMENT ON COLUMN signatures.co_creator IS 'Manually set TRUE for special signatories (e.g., Margrethe Vestager)';
COMMENT ON COLUMN signatures.signature_blob_url IS 'Vercel Blob storage URL for drawn signature PNG';
