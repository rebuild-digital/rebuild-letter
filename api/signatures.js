/**
 * GET /api/signatures?limit=20&offset=0
 * Get paginated list of verified signatures
 */

const {
  getVerifiedSignatures,
  getVerifiedCount
} = require('./lib/db');

module.exports = async function handler(req, res) {
  const limit = Math.min(parseInt(req.query.limit || '20', 10), 100);
  const offset = Math.max(parseInt(req.query.offset || '0', 10), 0);

  try {
    // Fetch verified signatures (co-creators first)
    const signatures = await getVerifiedSignatures(limit, offset);
    const total = await getVerifiedCount();

    // Format response
    const formatted = signatures.map(sig => ({
      id: sig.id,
      name: sig.name,
      signatureBlobUrl: sig.signature_blob_url,
      coCreator: sig.co_creator || false,
      createdAt: sig.created_at
    }));

    return res.json({
      total,
      limit,
      offset,
      signatures: formatted
    });
  } catch (err) {
    console.error('Signatures fetch error:', err);
    return res.status(500).json({ error: 'Failed to load signatures' });
  }
};
