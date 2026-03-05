/**
 * image.js - Share image generation with Sharp
 * Composites drawn signatures onto 1200x630 template
 */

const sharp = require('sharp');
const path = require('path');
const fs = require('fs');
const { Resvg } = require('@resvg/resvg-js');

const TEMPLATES_DIR = path.join(process.cwd(), 'public', 'templates');

/**
 * Get template file path for given template number
 * @param {number} templateNumber - Template number 1-4
 * @returns {string} Path to template file
 */
function getTemplatePath(templateNumber) {
  const validTemplate = [1, 2, 3, 4].includes(templateNumber) ? templateNumber : 1;
  return path.join(TEMPLATES_DIR, `share-template-${validTemplate}.png`);
}

/**
 * Generate shareable PNG image (1200x630) with signature
 * @param {string} signatureBlobUrl - Vercel Blob URL to signature image
 * @param {number} templateNumber - Template number 1-4 (default: 1)
 * @returns {Buffer} PNG image buffer
 */
async function generateShareImage(signatureBlobUrl, templateNumber = 1) {
  try {
    // Load selected template
    const templatePath = getTemplatePath(templateNumber);
    let template;

    if (fs.existsSync(templatePath)) {
      template = sharp(templatePath);
    } else {
      // Fallback to template-1 if selected template doesn't exist
      const fallbackPath = path.join(TEMPLATES_DIR, 'share-template-1.png');
      if (fs.existsSync(fallbackPath)) {
        template = sharp(fallbackPath);
      } else {
        // Ultimate fallback: create a simple blue template
        template = sharp({
          create: {
            width: 1200,
            height: 630,
            channels: 4,
            background: { r: 107, g: 161, b: 204, alpha: 1 } // #6BA1CC
          }
        }).png();
      }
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

    // Get template dimensions first
    const templateMetadata = await sharp(data, {
      raw: { width: info.width, height: info.height, channels: 4 }
    }).metadata();

    // Create processed signature - scale to nearly full template width, max 550px height
    const resizedSig = await sharp(data, {
      raw: { width: info.width, height: info.height, channels: 4 }
    })
      .resize(1180, 550, {  // 98% of 1200 = 1180px width, 550px max height
        fit: 'inside',
        withoutEnlargement: false,  // Allow enlargement for small signatures
        background: { r: 0, g: 0, b: 0, alpha: 0 }
      })
      .png()
      .toBuffer();

    // Get dimensions for positioning
    const sigMetadata = await sharp(resizedSig).metadata();
    const templateMeta = await sharp(templatePath).metadata();

    // Calculate center position with larger downward offset to position on the line
    const verticalOffset = Math.floor(templateMeta.height * 0.18); // ~113px at 630 - positions signature on the line
    const left = Math.floor((templateMeta.width - sigMetadata.width) / 2);
    const top = Math.floor((templateMeta.height - sigMetadata.height) / 2) + verticalOffset;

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
 * Generate text-based signature image from name
 * @param {string} name - User's name
 * @returns {Buffer} PNG image buffer of signature
 */
async function generateTextSignature(name) {
  try {
    // Load Allura font
    const fontPath = path.join(__dirname, '../fonts/Allura-Regular.ttf');
    const fontBuffer = fs.readFileSync(fontPath);
    const fontBase64 = fontBuffer.toString('base64');

    // Create SVG with embedded Allura font
    const svgText = `
      <svg width="800" height="200" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <style type="text/css">
            @font-face {
              font-family: 'Allura';
              src: url('data:font/truetype;charset=utf-8;base64,${fontBase64}') format('truetype');
              font-weight: normal;
              font-style: normal;
            }
            .signature-text {
              font-family: 'Allura', cursive;
              font-size: 72px;
              font-weight: 400;
              fill: #1A3A5C;
            }
          </style>
        </defs>
        <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" class="signature-text">${escapeXml(name)}</text>
      </svg>
    `;

    // Use resvg-js to render SVG with embedded fonts
    const resvg = new Resvg(svgText, {
      font: {
        loadSystemFonts: false,
        fontFiles: [fontPath],
      },
    });

    const pngData = resvg.render();
    const signatureBuffer = pngData.asPng();

    return signatureBuffer;
  } catch (err) {
    console.error('Text signature generation error:', err);
    throw new Error('Failed to generate text signature');
  }
}

/**
 * Escape XML special characters for SVG
 */
function escapeXml(text) {
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&apos;'
  };
  return text.replace(/[&<>"']/g, m => map[m]);
}

/**
 * Validate signature image format (legacy, for backward compatibility)
 */
function isValidSignatureDataUri(dataUri) {
  if (!dataUri || typeof dataUri !== 'string') {
    return false;
  }
  return /^data:image\/(png|jpeg);base64,/.test(dataUri);
}

/**
 * Extract buffer from data URI (legacy, for backward compatibility)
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
  generateTextSignature,
  isValidSignatureDataUri,
  dataUriToBuffer
};
