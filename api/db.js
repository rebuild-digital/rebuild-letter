'use strict';

/**
 * db.js — SQLite schema and query helpers
 *
 * GDPR design:
 *  - Emails stored in a separate table (signature_emails), linked only by id
 *  - Drawn signatures stored only for named signatories
 *  - No session cookies, no tracking
 */

const Database = require('better-sqlite3');
const path = require('path');
const fs   = require('fs');

const DB_PATH = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'signatures.db');

// Ensure data directory exists
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new Database(DB_PATH);

// Enable WAL mode for better concurrent read performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// -------------------------------------------------------
// Schema
// -------------------------------------------------------
db.exec(`
  CREATE TABLE IF NOT EXISTS signatures (
    id          TEXT PRIMARY KEY,
    name        TEXT,             -- NULL if signer chose to be anonymous
    organisation TEXT,
    has_drawn_sig INTEGER DEFAULT 0,
    moderation_status TEXT DEFAULT NULL,
    created_at  TEXT DEFAULT (datetime('now')),
    consented   INTEGER DEFAULT 1
  );

  CREATE TABLE IF NOT EXISTS signature_emails (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    sig_id      TEXT NOT NULL REFERENCES signatures(id) ON DELETE CASCADE,
    email       TEXT NOT NULL,
    created_at  TEXT DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_signatures_created   ON signatures(created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_sig_emails_sig_id    ON signature_emails(sig_id);
  CREATE INDEX IF NOT EXISTS idx_sig_emails_email     ON signature_emails(email);
`);

// -------------------------------------------------------
// Queries
// -------------------------------------------------------

/**
 * Insert a new signature. Returns the created row.
 * @param {object} opts
 * @param {string} opts.id
 * @param {string|null} opts.name
 * @param {string|null} opts.organisation
 * @param {string|null} opts.email
 * @param {boolean} opts.hasDrawnSig  — only stored if name is present
 */
function insertSignature({ id, name, organisation, email, hasDrawnSig, moderationStatus }) {
  const storeDrawnSig = hasDrawnSig && !!name;

  const insert = db.prepare(`
    INSERT INTO signatures (id, name, organisation, has_drawn_sig, moderation_status)
    VALUES (?, ?, ?, ?, ?)
  `);

  const insertEmail = db.prepare(`
    INSERT INTO signature_emails (sig_id, email) VALUES (?, ?)
  `);

  const run = db.transaction(() => {
    insert.run(id, name || null, organisation || null, storeDrawnSig ? 1 : 0, moderationStatus || null);
    if (email) {
      insertEmail.run(id, email.toLowerCase().trim());
    }
  });

  run();

  return getSignatureById(id);
}

/**
 * Get a single signature by ID (public fields only).
 */
function getSignatureById(id) {
  return db.prepare(`
    SELECT id, name, organisation, has_drawn_sig, created_at
    FROM signatures
    WHERE id = ?
  `).get(id);
}

/**
 * Get total signature count (all signatories, including anonymous).
 */
function getTotalCount() {
  const row = db.prepare('SELECT COUNT(*) AS count FROM signatures').get();
  return row.count;
}

/**
 * Get paginated public signatures (named only), most recent first.
 * @param {number} limit
 * @param {number} offset
 */
function getPublicSignatures(limit = 20, offset = 0) {
  return db.prepare(`
    SELECT id, name, organisation, has_drawn_sig, created_at
    FROM signatures
    WHERE name IS NOT NULL AND name != ''
      AND (moderation_status IN ('auto_approved', 'approved') OR moderation_status IS NULL)
    ORDER BY created_at DESC
    LIMIT ? OFFSET ?
  `).all(limit, offset);
}

/**
 * Count named (public) signatures.
 */
function getNamedCount() {
  const row = db.prepare(`
    SELECT COUNT(*) AS count FROM signatures
    WHERE name IS NOT NULL AND name != ''
      AND (moderation_status IN ('auto_approved', 'approved') OR moderation_status IS NULL)
  `).get();
  return row.count;
}

/**
 * Delete all data associated with an email (GDPR deletion).
 * Returns the number of signatures deleted.
 */
function deleteByEmail(email) {
  const normalised = email.toLowerCase().trim();

  // Find all sig_ids associated with this email
  const emailRows = db.prepare(`
    SELECT sig_id FROM signature_emails WHERE email = ?
  `).all(normalised);

  if (emailRows.length === 0) return 0;

  const sigIds = emailRows.map(r => r.sig_id);

  const deleteAll = db.transaction(() => {
    for (const sigId of sigIds) {
      db.prepare('DELETE FROM signature_emails WHERE sig_id = ?').run(sigId);
      db.prepare('DELETE FROM signatures WHERE id = ?').run(sigId);
    }
  });

  deleteAll();
  return sigIds.length;
}

module.exports = {
  db,
  insertSignature,
  getSignatureById,
  getTotalCount,
  getPublicSignatures,
  getNamedCount,
  deleteByEmail,
};
