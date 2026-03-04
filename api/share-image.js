/**
 * GET /api/share-image?id=...
 * Generate and return shareable PNG with signature
 */

const { getSignatureById } = require('./lib/db');
const { generateShareImage } = require('./lib/image');

module.exports = async function handler(req, res) {
  const { id, template } = req.query;

  // Validate ID format
  if (!id || !/^[a-f0-9]{16}$/.test(id)) {
    return res.status(400).json({ error: 'Invalid signature ID' });
  }

  // Parse and validate template number (default to 1)
  const templateNumber = template ? parseInt(template, 10) : 1;

  try {
    // Fetch signature from database
    const signature = await getSignatureById(id);

    if (!signature || !signature.signature_blob_url) {
      return res.status(404).json({ error: 'Signature not found' });
    }

    // Generate share image with selected template
    const imageBuffer = await generateShareImage(signature.signature_blob_url, templateNumber);

    // Create safe filename
    const safeName = signature.name
      .replace(/[^a-z0-9]/gi, '-')
      .toLowerCase()
      .slice(0, 50);

    // Return as downloadable PNG
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', `attachment; filename="rebuild-letter-${safeName}.png"`);
    res.setHeader('Cache-Control', 'public, max-age=2592000'); // 30 days cache

    return res.send(imageBuffer);
  } catch (err) {
    console.error('Share image error:', err);
    return res.status(500).json({ error: 'Failed to generate share image' });
  }
};
