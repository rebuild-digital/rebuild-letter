/**
 * db.js - Database layer using Neon Postgres
 * Serverless-compatible Postgres client for Vercel
 */

const { neon } = require('@neondatabase/serverless');

// Initialize database client
const sql = neon(process.env.DATABASE_URL);

/**
 * Insert a new signature (unverified)
 */
async function insertSignature({ id, name, email, blobUrl, verificationToken, moderationStatus }) {
  const result = await sql`
    INSERT INTO signatures (id, name, email, signature_blob_url, verification_token, verified_at, consented, moderation_status)
    VALUES (${id}, ${name}, ${email}, ${blobUrl}, ${verificationToken}, NULL, TRUE, ${moderationStatus || 'auto_approved'})
    RETURNING id, name, email, created_at
  `;
  return result[0];
}

/**
 * Check if email already exists
 */
async function emailExists(email) {
  const result = await sql`
    SELECT id FROM signatures WHERE LOWER(email) = LOWER(${email}) LIMIT 1
  `;
  return result.length > 0;
}

/**
 * Get verified signatures for public display (pinned co-creators first, then others)
 */
async function getVerifiedSignatures(limit = 20, offset = 0) {
  return await sql`
    SELECT
      id,
      name,
      signature_blob_url,
      co_creator,
      created_at
    FROM signatures
    WHERE verified_at IS NOT NULL
      AND (moderation_status IN ('auto_approved', 'approved') OR moderation_status IS NULL)
    ORDER BY
      CASE WHEN display_order IS NOT NULL THEN 0 ELSE 1 END,
      display_order ASC NULLS LAST,
      co_creator DESC,
      created_at DESC
    LIMIT ${limit} OFFSET ${offset}
  `;
}

/**
 * Get total count of verified signatures
 */
async function getVerifiedCount() {
  const result = await sql`
    SELECT COUNT(*) as count FROM signatures
    WHERE verified_at IS NOT NULL
      AND (moderation_status IN ('auto_approved', 'approved') OR moderation_status IS NULL)
  `;
  return parseInt(result[0].count, 10);
}

/**
 * Get signature by ID (including unverified)
 */
async function getSignatureById(id) {
  const result = await sql`
    SELECT id, name, email, signature_blob_url, verified_at, co_creator, created_at
    FROM signatures
    WHERE id = ${id}
    LIMIT 1
  `;
  return result[0] || null;
}

/**
 * Verify signature by token
 * Idempotent - returns success even if already verified (handles email client prefetching)
 */
async function verifySignature(token) {
  // Check if signature exists with this token
  const existing = await sql`
    SELECT id, name, email, verified_at, moderation_status
    FROM signatures
    WHERE verification_token = ${token}
    LIMIT 1
  `;

  if (!existing[0]) {
    return null; // Token doesn't exist
  }

  // If already verified, return success anyway (handles prefetch)
  if (existing[0].verified_at) {
    return existing[0];
  }

  // Not yet verified - mark as verified
  const result = await sql`
    UPDATE signatures
    SET verified_at = NOW()
    WHERE verification_token = ${token} AND verified_at IS NULL
    RETURNING id, name, email, moderation_status
  `;

  return result[0] || existing[0];
}

/**
 * Get signature by email for resending verification
 */
async function getSignatureByEmail(email) {
  const result = await sql`
    SELECT id, name, email, verification_token, verified_at
    FROM signatures
    WHERE LOWER(email) = LOWER(${email})
    ORDER BY created_at DESC
    LIMIT 1
  `;
  return result[0] || null;
}

/**
 * Update verification token (for resend)
 */
async function updateVerificationToken(id, newToken) {
  const result = await sql`
    UPDATE signatures
    SET verification_token = ${newToken}
    WHERE id = ${id}
    RETURNING id
  `;
  return result[0] || null;
}

/**
 * Delete signature by email (GDPR deletion)
 */
async function deleteByEmail(email) {
  const result = await sql`
    DELETE FROM signatures
    WHERE LOWER(email) = LOWER(${email})
    RETURNING id, signature_blob_url
  `;
  return result;
}

async function getPendingSignatures() {
  return await sql`
    SELECT id, name, email, moderation_status, created_at, verified_at
    FROM signatures
    WHERE moderation_status = 'pending_review'
    ORDER BY created_at DESC
  `;
}

async function updateModerationStatus(id, status) {
  const result = await sql`
    UPDATE signatures
    SET moderation_status = ${status}
    WHERE id = ${id}
    RETURNING id, name, moderation_status
  `;
  return result[0] || null;
}

module.exports = {
  insertSignature,
  emailExists,
  getVerifiedSignatures,
  getVerifiedCount,
  getSignatureById,
  verifySignature,
  getSignatureByEmail,
  updateVerificationToken,
  deleteByEmail,
  getPendingSignatures,
  updateModerationStatus,
};
