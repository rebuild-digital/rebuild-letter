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
    console.log('Template dimensions:', templateMeta.width, 'x', templateMeta.height);
    console.log('Signature dimensions:', sigMetadata.width, 'x', sigMetadata.height);

    // Position signature above the line, left-aligned
    // For 1200x900, move signature down to hover just above the line (0.15 = ~135px down from center)
    const verticalOffset = Math.floor(templateMeta.height * 0.15); // ~135px at 900 - positions signature above the line
    const left = Math.floor(templateMeta.width * 0.06); // Start at 6% from left edge (~72px at 1200px width)
    const top = Math.floor((templateMeta.height - sigMetadata.height) / 2) + verticalOffset;

    // Generate date text overlay
    let dateBuffer;
    try {
      dateBuffer = await generateDateOverlay(signingDate);
      console.log('Date buffer generated successfully, size:', dateBuffer.length);
    } catch (dateErr) {
      console.error('Failed to generate date overlay:', dateErr);
      // Continue without date overlay if it fails
      dateBuffer = null;
    }

    // Composite signature and date onto template
    const compositeInputs = [
      {
        input: resizedSig,
        top,
        left
      }
    ];

    // Add date overlay if it was generated successfully
    if (dateBuffer) {
      const dateMetadata = await sharp(dateBuffer).metadata();
      const dateTop = Math.floor(templateMeta.height * 0.12); // Top-left positioning - 12% from top edge
      const dateLeft = Math.floor(templateMeta.width * 0.07); // 7% from left edge (1% right of signature)
      console.log('Date overlay dimensions:', dateMetadata.width, 'x', dateMetadata.height);
      console.log('Adding date overlay at top:', dateTop, 'left:', dateLeft);
      console.log('Template bounds check - within width:', (dateLeft + dateMetadata.width) <= templateMeta.width, 'within height:', (dateTop + dateMetadata.height) <= templateMeta.height);
      compositeInputs.push({
        input: dateBuffer,
        top: dateTop,
        left: dateLeft,
        blend: 'over' // Explicitly set blend mode to ensure it's on top
      });
    }

    const output = await template
      .composite(compositeInputs)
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

    // Dynamic font sizing based on name length
    const nameLength = name.length;
    let fontSize = 72; // Default size

    if (nameLength > 32) {
      fontSize = 40; // Extra long names
    } else if (nameLength > 24) {
      fontSize = 48; // Long names
    }

    console.log(`Signature for "${name}" (${nameLength} chars): using font-size ${fontSize}px`);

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
              font-size: ${fontSize}px;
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
    console.log('generateDateOverlay called with:', signingDate, 'type:', typeof signingDate);

    // Format date as "9th March, 2026"
    const date = new Date(signingDate);
    console.log('Date object created:', date, 'valid:', !isNaN(date.getTime()));

    const day = date.getDate();
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                        'July', 'August', 'September', 'October', 'November', 'December'];
    const monthName = monthNames[date.getMonth()];
    const year = date.getFullYear();

    // Add ordinal suffix (st, nd, rd, th)
    const getOrdinalSuffix = (day) => {
      if (day > 3 && day < 21) return 'th';
      switch (day % 10) {
        case 1: return 'st';
        case 2: return 'nd';
        case 3: return 'rd';
        default: return 'th';
      }
    };

    const formattedDate = `${day}${getOrdinalSuffix(day)} ${monthName}, ${year}`;

    console.log('Formatted date:', formattedDate);

    // Use embedded font file (same approach as signature text)
    const fontPath = path.join(__dirname, '../fonts/Roboto-Regular.ttf');

    if (!fs.existsSync(fontPath)) {
      throw new Error(`Font file not found: ${fontPath}`);
    }

    // Create SVG with Roboto font
    const svgText = `
      <svg width="300" height="40" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <style>
            .date-text {
              font-family: 'Roboto', sans-serif;
              font-size: 18px;
              font-weight: 400;
              fill: #22223E;
            }
          </style>
        </defs>
        <text x="0" y="28" class="date-text">${escapeXml(formattedDate)}</text>
      </svg>
    `;

    console.log('SVG created for date:', formattedDate);

    // Use resvg-js with embedded font file (same as signature rendering)
    const resvg = new Resvg(svgText, {
      font: {
        loadSystemFonts: false, // Don't rely on system fonts
        fontFiles: [fontPath],   // Use embedded Roboto font
      },
    });

    const pngData = resvg.render();
    const buffer = pngData.asPng();

    console.log('PNG rendered successfully with embedded font, buffer size:', buffer.length);

    const metadata = await sharp(buffer).metadata();
    console.log('Date overlay metadata:', metadata);

    return buffer;
  } catch (err) {
    console.error('Date overlay generation error:', err);
    console.error('Error stack:', err.stack);
    throw new Error('Failed to generate date overlay: ' + err.message);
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
