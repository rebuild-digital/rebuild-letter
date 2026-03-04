/**
 * POST /api/delete
 * Request GDPR deletion (sends confirmation email)
 */

const { getSignatureByEmail } = require('./lib/db');
const {
  generateDeletionToken,
  sendDeletionEmail
} = require('./lib/email');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { email } = req.body;

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: 'Please provide a valid email address' });
  }

  try {
    const cleanEmail = email.trim().toLowerCase();

    // Find signature
    const signature = await getSignatureByEmail(cleanEmail);

    if (!signature) {
      // Don't reveal if email exists (privacy)
      return res.json({
        message: 'If an account exists with this email, a deletion confirmation has been sent.'
      });
    }

    // Generate deletion token
    const deleteToken = generateDeletionToken(cleanEmail);

    // Send confirmation email
    await sendDeletionEmail(signature.name, cleanEmail, deleteToken);

    return res.json({
      message: 'Please check your email to confirm deletion.'
    });
  } catch (err) {
    console.error('Delete request error:', err);
    return res.status(500).json({ error: 'Failed to process deletion request' });
  }
};
