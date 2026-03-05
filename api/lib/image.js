/**
 * image.js - Share image generation with Sharp
 * Composites drawn signatures onto 1200x630 template
 */

const sharp = require('sharp');
const path = require('path');
const fs = require('fs');
const { Resvg } = require('@resvg/resvg-js');

const TEMPLATES_DIR = path.join(process.cwd(), 'public', 'templates');
const TEMPLATE_PATH = path.join(TEMPLATES_DIR, 'share-template.png');

/**
 * Generate shareable PNG image (1200x900, 4:3 ratio) with signature
 * @param {string} signatureBlobUrl - Vercel Blob URL to signature image
 * @param {Date|string} signingDate - Date when the signature was created
 * @returns {Buffer} PNG image buffer
 */
async function generateShareImage(signatureBlobUrl, signingDate) {
  try {
    // Load template
    let template;

    if (fs.existsSync(TEMPLATE_PATH)) {
      template = sharp(TEMPLATE_PATH);
    } else {
      // Fallback: create a simple template
      template = sharp({
        create: {
          width: 1200,
          height: 900,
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

    // Get template dimensions first
    const templateMetadata = await sharp(data, {
      raw: { width: info.width, height: info.height, channels: 4 }
    }).metadata();

    // Create processed signature - much smaller size, max 600px width and 200px height
    const resizedSig = await sharp(data, {
      raw: { width: info.width, height: info.height, channels: 4 }
    })
      .resize(600, 200, {  // 50% of template width = 600px width, 200px max height
        fit: 'inside',
        withoutEnlargement: false,  // Allow enlargement for small signatures
        background: { r: 0, g: 0, b: 0, alpha: 0 }
      })
      .png()
      .toBuffer();

    // Get dimensions for positioning
    const sigMetadata = await sharp(resizedSig).metadata();
    const templateMeta = await sharp(TEMPLATE_PATH).metadata();

    // Position signature above the line, left-aligned
    // For 1200x900, move signature down to hover just above the line (0.15 = ~135px down from center)
    const verticalOffset = Math.floor(templateMeta.height * 0.15); // ~135px at 900 - positions signature above the line
    const left = Math.floor(templateMeta.width * 0.15); // Start at 15% from left edge (180px at 1200px width)
    const top = Math.floor((templateMeta.height - sigMetadata.height) / 2) + verticalOffset;

    // Generate date text overlay
    const dateBuffer = await generateDateOverlay(signingDate);

    // Composite signature and date onto template
    const output = await template
      .composite([
        {
          input: resizedSig,
          top,
          left
        },
        {
          input: dateBuffer,
          top: Math.floor(templateMeta.height * 0.82), // Position date near bottom (82% down)
          left: Math.floor(templateMeta.width * 0.1) // Left-aligned at 10% from left edge
        }
      ])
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
    // Load Knewave font
    const fontPath = path.join(__dirname, '../fonts/Knewave-Regular.ttf');
    const fontBuffer = fs.readFileSync(fontPath);
    const fontBase64 = fontBuffer.toString('base64');

    // Create SVG with embedded Knewave font
    const svgText = `
      <svg width="800" height="200" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <style type="text/css">
            @font-face {
              font-family: 'Knewave';
              src: url('data:font/truetype;charset=utf-8;base64,${fontBase64}') format('truetype');
              font-weight: normal;
              font-style: normal;
            }
            .signature-text {
              font-family: 'Knewave', cursive;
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
 * Generate date overlay as PNG
 * @param {Date|string} signingDate - Date when signature was created
 * @returns {Buffer} PNG buffer with date text
 */
async function generateDateOverlay(signingDate) {
  try {
    console.log('generateDateOverlay called with:', signingDate);

    // Format date as "DD.MM.YYYY"
    const date = new Date(signingDate);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    const formattedDate = `${day}.${month}.${year}`;

    console.log('Formatted date:', formattedDate);

    // Create SVG with date text (simple sans-serif, no custom font needed)
    const svgText = `
      <svg width="400" height="60" xmlns="http://www.w3.org/2000/svg">
        <text x="0" y="50%" dominant-baseline="middle" text-anchor="start"
              font-family="Arial, sans-serif" font-size="28" font-weight="400" fill="#1A3A5C">
          ${escapeXml(formattedDate)}
        </text>
      </svg>
    `;

    // Use resvg-js to render SVG to PNG
    const resvg = new Resvg(svgText, {
      font: {
        loadSystemFonts: true, // Use system fonts for simple date rendering
      },
    });

    const pngData = resvg.render();
    return pngData.asPng();
  } catch (err) {
    console.error('Date overlay generation error:', err);
    throw new Error('Failed to generate date overlay');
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
