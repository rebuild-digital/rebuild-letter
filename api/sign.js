/**
 * POST /api/sign
 * Submit a new signature with email verification
 */

const crypto = require('crypto');
const { put } = require('@vercel/blob');
const {
  insertSignature,
  emailExists
} = require('./lib/db');
const {
  generateVerificationToken,
  sendVerificationEmail
} = require('./lib/email');
const {
  generateTextSignature
} = require('./lib/image');
const {
  addSubscriber
} = require('./lib/mailerlite');

// Rate limiting store (in-memory, resets on cold start)
const rateLimitStore = new Map();
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute
const RATE_LIMIT_MAX = 3; // max submissions per IP per window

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

function isValidEmail(email) {
  // RFC 5322 compliant email regex (strict)
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

  // Additional checks
  if (!emailRegex.test(email)) return false;

  // No consecutive dots
  if (email.includes('..')) return false;

  // No dots at start or end of local part
  const [local, domain] = email.split('@');
  if (local.startsWith('.') || local.endsWith('.')) return false;

  // Domain must have at least one dot and valid TLD
  if (!domain.includes('.')) return false;

  return true;
}

function isValidName(name) {
  // Allow letters (including accented), spaces, hyphens, apostrophes, dots
  // Block numbers, special characters, emojis
  const nameRegex = /^[\p{L}\s'.-]+$/u;

  if (!nameRegex.test(name)) return false;

  // Must be at least 2 characters
  if (name.trim().length < 2) return false;

  // No more than 3 consecutive same characters
  if (/(.)\1{3,}/.test(name)) return false;

  return true;
}

module.exports = async function handler(req, res) {
  // Only POST allowed
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Rate limiting
  const ip = req.headers['x-forwarded-for'] || req.connection?.remoteAddress || 'unknown';
  if (!checkRateLimit(ip)) {
    return res.status(429).json({ error: 'Too many requests. Please wait a moment.' });
  }

  const { name, email, country, consent } = req.body;

  // Validation - all fields required
  if (!name || !email || !country || !consent) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  // Validate email format
  if (!isValidEmail(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address' });
  }

  // Sanitize name, email, and country
  const cleanName = name.trim().slice(0, 120);
  const cleanEmail = email.trim().toLowerCase().slice(0, 254);
  const cleanCountry = country.trim().slice(0, 100);

  if (!cleanName) {
    return res.status(400).json({ error: 'Please enter your name' });
  }

  if (!cleanCountry) {
    return res.status(400).json({ error: 'Please select your country' });
  }

  // Validate name format
  if (!isValidName(cleanName)) {
    return res.status(400).json({
      error: 'Please enter a valid name (letters, spaces, hyphens, apostrophes, and dots only)'
    });
  }

  try {
    // Check for duplicate email
    const exists = await emailExists(cleanEmail);
    if (exists) {
      return res.status(400).json({
        error: 'This email has already been used to sign the letter.'
      });
    }

    // Generate unique ID
    const id = crypto.randomBytes(8).toString('hex');

    // Generate text-based signature from name
    const signatureBuffer = await generateTextSignature(cleanName);

    // Upload signature to Vercel Blob
    const { url } = await put(`signatures/${id}.png`, signatureBuffer, {
      access: 'public',
      contentType: 'image/png'
    });

    // Generate verification token
    const verificationToken = generateVerificationToken(id, cleanEmail);

    // Insert into database (unverified)
    await insertSignature({
      id,
      name: cleanName,
      email: cleanEmail,
      country: cleanCountry,
      blobUrl: url,
      verificationToken
    });

    // Send verification email
    await sendVerificationEmail(cleanName, cleanEmail, verificationToken);

    // Add to Mailerlite newsletter (non-blocking, consent already given)
    addSubscriber(cleanEmail, cleanName).catch(err => {
      console.error('Newsletter subscription failed:', err);
    });

    // Return success
    return res.status(201).json({
      id,
      name: cleanName,
      message: 'Signature submitted. Please check your email to verify.'
    });
  } catch (err) {
    console.error('Sign error:', err);
    return res.status(500).json({
      error: 'Failed to save signature. Please try again.'
    });
  }
};
