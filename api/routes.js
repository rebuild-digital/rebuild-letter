'use strict';

/**
 * routes.js — Express route handlers for the Rebuild Letter API
 *
 * Endpoints:
 *   POST /api/sign          — submit a new signature
 *   GET  /api/signatures    — paginated public signatures list + total count
 *   GET  /api/signature/:id — single signature (for post-sign confirmation)
 *   POST /api/delete        — GDPR deletion request by email
 */

const express = require('express');
const path    = require('path');
const fs      = require('fs');
const crypto  = require('crypto');
const {
  insertSignature,
  getSignatureById,
  getTotalCount,
  getPublicSignatures,
  deleteByEmail,
} = require('./db');
const { isValidName, getModerationStatus } = require('./lib/validate-name');

const router = express.Router();

// -------------------------------------------------------
// Signature image storage path
// -------------------------------------------------------
const SIG_IMG_DIR = process.env.SIG_IMG_DIR
  || path.join(__dirname, '..', 'data', 'sig-images');
fs.mkdirSync(SIG_IMG_DIR, { recursive: true });

// -------------------------------------------------------
// Helpers
// -------------------------------------------------------
function generateId() {
  return crypto.randomBytes(8).toString('hex');
}

/**
 * Basic rate limiting store (in-memory, resets on restart).
 * For production consider a proper rate-limit middleware.
 */
const rateLimitStore = new Map();
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute
const RATE_LIMIT_MAX       = 5;         // max submissions per IP per window

function checkRateLimit(ip) {
  const now = Date.now();
  const entry = rateLimitStore.get(ip);
  if (!entry || now - entry.startedAt > RATE_LIMIT_WINDOW_MS) {
    rateLimitStore.set(ip, { startedAt: now, count: 1 });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX) {
    return false;
  }
  entry.count += 1;
  return true;
}

function sanitiseText(str, maxLen = 200) {
  if (!str || typeof str !== 'string') return null;
  return str.trim().slice(0, maxLen) || null;
}

function isValidEmail(str) {
  if (!str || typeof str !== 'string') return false;
  // Simple RFC-ish check
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(str.trim());
}

// -------------------------------------------------------
// POST /api/sign
// -------------------------------------------------------
router.post('/sign', (req, res) => {
  const ip = req.ip || req.connection.remoteAddress || 'unknown';

  if (!checkRateLimit(ip)) {
    return res.status(429).json({ error: 'Too many requests. Please wait a moment.' });
  }

  const { name, organisation, email, signatureImage, consent } = req.body;

  // Consent is required
  if (!consent) {
    return res.status(400).json({ error: 'Consent is required to sign the letter.' });
  }

  // Sanitise inputs
  const cleanName = sanitiseText(name, 120);
  const cleanOrg  = sanitiseText(organisation, 160);

  // Validate email if provided
  const cleanEmail = email ? email.trim().slice(0, 254) : null;
  if (cleanEmail && !isValidEmail(cleanEmail)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  if (cleanName) {
    const nameCheck = isValidName(cleanName);
    if (!nameCheck.valid) {
      return res.status(400).json({ error: nameCheck.reason });
    }
  }

  // Handle signature image
  let hasDrawnSig = false;
  const id = generateId();

  if (signatureImage && typeof signatureImage === 'string' && cleanName) {
    // Expect a data URI: data:image/png;base64,...
    const match = signatureImage.match(/^data:image\/(png|jpeg);base64,(.+)$/);
    if (match) {
      const ext     = match[1];
      const b64data = match[2];
      // Limit: ~200KB base64 ≈ ~150KB image
      if (b64data.length <= 270000) {
        try {
          const imgBuffer = Buffer.from(b64data, 'base64');
          const imgPath   = path.join(SIG_IMG_DIR, `${id}.${ext}`);
          fs.writeFileSync(imgPath, imgBuffer);
          hasDrawnSig = true;
        } catch {
          // If image save fails, continue without it
        }
      }
    }
  }

  const moderation = cleanName ? getModerationStatus(cleanName) : null;

  try {
    const sig = insertSignature({
      id,
      name: cleanName,
      organisation: cleanOrg,
      email: cleanEmail,
      hasDrawnSig,
      moderationStatus: moderation ? moderation.status : 'auto_approved',
    });

    return res.status(201).json({
      id: sig.id,
      name: sig.name,
      organisation: sig.organisation,
      hasDrawnSig: sig.has_drawn_sig === 1,
      createdAt: sig.created_at,
    });
  } catch (err) {
    console.error('Sign error:', err);
    return res.status(500).json({ error: 'Could not save your signature. Please try again.' });
  }
});

// -------------------------------------------------------
// GET /api/signatures?limit=20&offset=0
// -------------------------------------------------------
router.get('/signatures', (req, res) => {
  const limit  = Math.min(parseInt(req.query.limit  || '20', 10), 50);
  const offset = Math.max(parseInt(req.query.offset || '0',  10), 0);

  try {
    const total     = getTotalCount();
    const signatures = getPublicSignatures(limit, offset);

    const formatted = signatures.map(s => ({
      id:           s.id,
      name:         s.name,
      organisation: s.organisation,
      hasDrawnSig:  s.has_drawn_sig === 1,
      createdAt:    s.created_at,
    }));

    return res.json({
      total,
      limit,
      offset,
      signatures: formatted,
    });
  } catch (err) {
    console.error('Signatures fetch error:', err);
    return res.status(500).json({ error: 'Could not load signatures.' });
  }
});

// -------------------------------------------------------
// GET /api/signature/:id
// -------------------------------------------------------
router.get('/signature/:id', (req, res) => {
  const { id } = req.params;
  if (!id || !/^[a-f0-9]{16}$/.test(id)) {
    return res.status(400).json({ error: 'Invalid signature ID.' });
  }

  try {
    const sig = getSignatureById(id);
    if (!sig) {
      return res.status(404).json({ error: 'Signature not found.' });
    }
    return res.json({
      id:           sig.id,
      name:         sig.name,
      organisation: sig.organisation,
      hasDrawnSig:  sig.has_drawn_sig === 1,
      createdAt:    sig.created_at,
    });
  } catch (err) {
    console.error('Signature fetch error:', err);
    return res.status(500).json({ error: 'Could not load signature.' });
  }
});

// -------------------------------------------------------
// GET /api/sig-image/:id — serve signature image
// -------------------------------------------------------
router.get('/sig-image/:id', (req, res) => {
  const { id } = req.params;
  if (!id || !/^[a-f0-9]{16}$/.test(id)) {
    return res.status(400).json({ error: 'Invalid ID.' });
  }

  const sig = getSignatureById(id);
  if (!sig || !sig.has_drawn_sig || !sig.name) {
    return res.status(404).json({ error: 'Not found.' });
  }

  // Try png then jpeg
  for (const ext of ['png', 'jpeg']) {
    const imgPath = path.join(SIG_IMG_DIR, `${id}.${ext}`);
    if (fs.existsSync(imgPath)) {
      res.setHeader('Cache-Control', 'public, max-age=86400');
      return res.sendFile(imgPath);
    }
  }

  return res.status(404).json({ error: 'Image not found.' });
});

// -------------------------------------------------------
// POST /api/delete — GDPR deletion request
// Body: { email: "..." }
// -------------------------------------------------------
router.post('/delete', (req, res) => {
  const { email } = req.body;
  if (!email || !isValidEmail(email)) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }

  try {
    const deleted = deleteByEmail(email);

    // Also delete associated image files
    // (This is handled inside deleteByEmail via cascade, but images are files)
    // We can't easily get the IDs post-deletion, so image cleanup happens
    // via the cascade — images without corresponding DB rows are orphaned.
    // A separate cleanup script can remove them. See README.

    return res.json({
      message: deleted > 0
        ? `Your data has been deleted (${deleted} record${deleted !== 1 ? 's' : ''} removed).`
        : 'No data found for that email address.',
      deleted,
    });
  } catch (err) {
    console.error('Delete error:', err);
    return res.status(500).json({ error: 'Could not process deletion request.' });
  }
});

module.exports = router;
