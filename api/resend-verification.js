/**
 * POST /api/resend-verification
 * Resend verification email for unverified signatures
 */

const {
  getSignatureByEmail,
  updateVerificationToken
} = require('./lib/db');
const {
  generateVerificationToken,
  sendVerificationEmail
} = require('./lib/email');

// Rate limiting
const rateLimitStore = new Map();
const RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000; // 5 minutes
const RATE_LIMIT_MAX = 2; // max 2 resends per IP per 5 minutes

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

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Rate limiting
  const ip = req.headers['x-forwarded-for'] || req.connection?.remoteAddress || 'unknown';
  if (!checkRateLimit(ip)) {
    return res.status(429).json({
      error: 'Too many requests. Please wait before requesting another email.'
    });
  }

  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ error: 'Email is required' });
  }

  try {
    // Find signature by email
    const signature = await getSignatureByEmail(email.trim().toLowerCase());

    if (!signature) {
      // Don't reveal if email exists (privacy)
      return res.json({
        message: 'If this email has an unverified signature, a new verification email has been sent.'
      });
    }

    // Check if already verified
    if (signature.verified_at) {
      return res.json({
        message: 'This signature has already been verified.'
      });
    }

    // Generate new verification token
    const newToken = generateVerificationToken(signature.id, signature.email);

    // Update token in database
    await updateVerificationToken(signature.id, newToken);

    // Send new verification email
    await sendVerificationEmail(signature.name, signature.email, newToken);

    return res.json({
      message: 'Verification email sent. Please check your inbox.'
    });
  } catch (err) {
    console.error('Resend verification error:', err);
    return res.status(500).json({
      error: 'Failed to resend verification email.'
    });
  }
};
