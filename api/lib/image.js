/**
 * image.js - Share image generation with Sharp
 * Composites drawn signatures onto 1200x630 template
 */

const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

const TEMPLATE_PATH = path.join(process.cwd(), 'public', 'templates', 'share-template.png');

/**
 * Generate shareable PNG image (1200x630) with signature
 * @param {string} signatureBlobUrl - Vercel Blob URL to signature image
 * @returns {Buffer} PNG image buffer
 */
async function generateShareImage(signatureBlobUrl) {
  try {
    // Load base template
    let template;
    if (fs.existsSync(TEMPLATE_PATH)) {
      template = sharp(TEMPLATE_PATH);
    } else {
      // Fallback: create a simple blue template if user hasn't provided one yet
      template = sharp({
        create: {
          width: 1200,
          height: 630,
          channels: 4,
          background: { r: 107, g: 161, b: 204, alpha: 1 } // #6BA1CC
        }
      }).png();
    }

    // Fetch signature from Blob storage
    const sigResponse = await fetch(signatureBlobUrl);
    if (!sigResponse.ok) {
      throw new Error('Failed to fetch signature image');
    }
    const sigBuffer = Buffer.from(await sigResponse.arrayBuffer());

    // Resize signature to fit (max width 800px, max height 200px, maintain aspect ratio)
    const resizedSig = await sharp(sigBuffer)
      .resize(800, 200, {
        fit: 'inside',
        withoutEnlargement: true,
        background: { r: 0, g: 0, b: 0, alpha: 0 } // transparent background
      })
      .png()
      .toBuffer();

    // Get dimensions for centering
    const sigMetadata = await sharp(resizedSig).metadata();
    const templateMetadata = await template.metadata();

    // Calculate center position
    const left = Math.floor((templateMetadata.width - sigMetadata.width) / 2);
    const top = Math.floor((templateMetadata.height - sigMetadata.height) / 2);

    // Composite signature onto template
    const output = await template
      .composite([{
        input: resizedSig,
        top,
        left
      }])
      .png({ quality: 90 })
      .toBuffer();

    return output;
  } catch (err) {
    console.error('Share image generation error:', err);
    throw new Error('Failed to generate share image');
  }
}

/**
 * Validate signature image format
 */
function isValidSignatureDataUri(dataUri) {
  if (!dataUri || typeof dataUri !== 'string') {
    return false;
  }
  return /^data:image\/(png|jpeg);base64,/.test(dataUri);
}

/**
 * Extract buffer from data URI
 */
function dataUriToBuffer(dataUri) {
  const match = dataUri.match(/^data:image\/(png|jpeg);base64,(.+)$/);
  if (!match) {
    throw new Error('Invalid data URI format');
  }
  return Buffer.from(match[2], 'base64');
}

module.exports = {
  generateShareImage,
  isValidSignatureDataUri,
  dataUriToBuffer
};
