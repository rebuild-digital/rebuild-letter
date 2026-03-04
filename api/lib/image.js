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

    // Process signature: remove white background and resize
    const { data, info } = await sharp(sigBuffer)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    // Replace white/near-white pixels with transparency
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      // If pixel is white or near-white (threshold 240), make it transparent
      if (r > 240 && g > 240 && b > 240) {
        data[i + 3] = 0; // Set alpha to 0 (fully transparent)
      }
    }

    // Create processed signature and resize
    const resizedSig = await sharp(data, {
      raw: { width: info.width, height: info.height, channels: 4 }
    })
      .resize(800, 200, {
        fit: 'inside',
        withoutEnlargement: true,
        background: { r: 0, g: 0, b: 0, alpha: 0 }
      })
      .png()
      .toBuffer();

    // Get dimensions for positioning (40px down from center)
    const sigMetadata = await sharp(resizedSig).metadata();
    const templateMetadata = await template.metadata();

    // Calculate center position with 40px downward offset
    const left = Math.floor((templateMetadata.width - sigMetadata.width) / 2);
    const top = Math.floor((templateMetadata.height - sigMetadata.height) / 2) + 40;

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
