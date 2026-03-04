/**
 * GET /api/delete-confirm?token=...
 * Confirm and execute GDPR deletion
 */

const { del } = require('@vercel/blob');
const { verifyToken } = require('./lib/email');
const { deleteByEmail } = require('./lib/db');

module.exports = async function handler(req, res) {
  const { token } = req.query;

  if (!token) {
    return res.redirect('/?deleted=invalid');
  }

  try {
    // Verify deletion token
    const decoded = verifyToken(token);

    if (decoded.type !== 'delete') {
      return res.redirect('/?deleted=invalid');
    }

    const { email } = decoded;

    // Delete from database (returns deleted records with blob URLs)
    const deleted = await deleteByEmail(email);

    if (deleted.length === 0) {
      return res.redirect('/?deleted=notfound');
    }

    // Delete signature images from Blob storage
    for (const record of deleted) {
      if (record.signature_blob_url) {
        try {
          await del(record.signature_blob_url, {
            token: process.env.BLOB_READ_WRITE_TOKEN
          });
        } catch (err) {
          console.error('Blob deletion error:', err);
          // Continue even if blob deletion fails
        }
      }
    }

    // Success
    return res.redirect('/?deleted=success');
  } catch (err) {
    console.error('Delete confirm error:', err);
    return res.redirect('/?deleted=error');
  }
};
