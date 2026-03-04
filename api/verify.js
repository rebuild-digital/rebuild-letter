/**
 * GET /api/verify?token=...
 * Verify email and publish signature
 */

const { verifyToken } = require('./lib/email');
const { verifySignature } = require('./lib/db');

module.exports = async function handler(req, res) {
  const { token } = req.query;

  if (!token) {
    return res.redirect('/?verified=invalid');
  }

  try {
    // Validate JWT token
    const decoded = verifyToken(token);

    if (decoded.type !== 'verify') {
      return res.redirect('/?verified=invalid');
    }

    // Mark signature as verified in database
    const result = await verifySignature(token);

    if (!result) {
      // Token already used or expired
      return res.redirect('/?verified=expired');
    }

    // Success - redirect to homepage with success banner
    return res.redirect('/?verified=success');
  } catch (err) {
    console.error('Verification error:', err);
    return res.redirect('/?verified=error');
  }
};
