/**
 * email.js - Email service using Resend + JWT tokens
 */

const { Resend } = require('resend');
const jwt = require('jsonwebtoken');

const resend = new Resend(process.env.RESEND_API_KEY);
const JWT_SECRET = process.env.JWT_SECRET;
const SITE_URL = process.env.SITE_URL || 'https://letter.rebuild.net';

/**
 * Generate JWT verification token (expires in 48h)
 */
function generateVerificationToken(signatureId, email) {
  return jwt.sign(
    { signatureId, email, type: 'verify' },
    JWT_SECRET,
    { expiresIn: '48h' }
  );
}

/**
 * Verify and decode JWT token
 */
function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (err) {
    throw new Error('Invalid or expired token');
  }
}

/**
 * Send verification email
 */
async function sendVerificationEmail(name, email, token) {
  const verifyUrl = `${SITE_URL}/api/verify?token=${encodeURIComponent(token)}`;

  try {
    const result = await resend.emails.send({
      from: 'The Rebuild Letter <letter@mail.rebuild.net>',
      to: email,
      subject: 'Verify your signature on The Rebuild Letter',
      html: `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body {
      font-family: 'Courier New', Courier, monospace;
      line-height: 1.6;
      color: #22223E;
      max-width: 600px;
      margin: 0 auto;
      padding: 20px;
      background: #f5f5f5;
    }
    .container {
      background: white;
      padding: 40px;
      border-radius: 2px;
    }
    h2 {
      color: #22223E;
      margin-bottom: 20px;
    }
    .button {
      display: inline-block;
      padding: 14px 32px;
      background: #22223E;
      color: white;
      text-decoration: none;
      border-radius: 2px;
      margin: 20px 0;
      font-weight: 600;
    }
    .footer {
      color: #666;
      font-size: 0.875rem;
      margin-top: 30px;
      padding-top: 20px;
      border-top: 1px solid #eee;
    }
  </style>
</head>
<body>
  <div class="container">
    <h2>Hi ${escapeHtml(name)},</h2>

    <p>Thank you for signing <strong>The Rebuild Letter</strong>.</p>

    <p>Click the button below to verify your email address and publish your signature:</p>

    <a href="${verifyUrl}" class="button">Verify My Signature</a>

    <p>Or copy this link into your browser:<br>
    <a href="${verifyUrl}">${verifyUrl}</a></p>

    <div class="footer">
      <p><strong>This link expires in 48 hours.</strong></p>
      <p>If you didn't sign The Rebuild Letter, you can safely ignore this email.</p>
      <p>—<br>
      The Rebuild<br>
      <a href="https://rebuild.net">rebuild.net</a></p>
    </div>
  </div>
</body>
</html>
      `
    });

    return result;
  } catch (err) {
    console.error('Email send error:', err);
    throw new Error('Failed to send verification email');
  }
}

/**
 * Send deletion confirmation email
 */
async function sendDeletionEmail(name, email, deleteToken) {
  const deleteUrl = `${SITE_URL}/api/delete-confirm?token=${encodeURIComponent(deleteToken)}`;

  try {
    const result = await resend.emails.send({
      from: 'The Rebuild Letter <letter@mail.rebuild.net>',
      to: email,
      subject: 'Confirm deletion of your signature',
      html: `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body {
      font-family: 'Courier New', Courier, monospace;
      line-height: 1.6;
      color: #22223E;
      max-width: 600px;
      margin: 0 auto;
      padding: 20px;
      background: #f5f5f5;
    }
    .container {
      background: white;
      padding: 40px;
      border-radius: 2px;
    }
    h2 {
      color: #22223E;
      margin-bottom: 20px;
    }
    .button {
      display: inline-block;
      padding: 14px 32px;
      background: #b00020;
      color: white;
      text-decoration: none;
      border-radius: 2px;
      margin: 20px 0;
      font-weight: 600;
    }
    .footer {
      color: #666;
      font-size: 0.875rem;
      margin-top: 30px;
      padding-top: 20px;
      border-top: 1px solid #eee;
    }
  </style>
</head>
<body>
  <div class="container">
    <h2>Hi ${escapeHtml(name)},</h2>

    <p>We received a request to delete your signature from The Rebuild Letter.</p>

    <p>If you want to proceed with deletion, click the button below:</p>

    <a href="${deleteUrl}" class="button">Confirm Deletion</a>

    <p><strong>This will permanently delete:</strong></p>
    <ul>
      <li>Your name</li>
      <li>Your email address</li>
      <li>Your drawn signature</li>
    </ul>

    <div class="footer">
      <p><strong>This link expires in 24 hours.</strong></p>
      <p>If you didn't request this deletion, you can safely ignore this email. Your signature will remain on the letter.</p>
    </div>
  </div>
</body>
</html>
      `
    });

    return result;
  } catch (err) {
    console.error('Deletion email error:', err);
    throw new Error('Failed to send deletion confirmation email');
  }
}

/**
 * Generate deletion confirmation token (expires in 24h)
 */
function generateDeletionToken(email) {
  return jwt.sign(
    { email, type: 'delete' },
    JWT_SECRET,
    { expiresIn: '24h' }
  );
}

/**
 * Escape HTML to prevent XSS in email templates
 */
function escapeHtml(text) {
  const map = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#039;'
  };
  return text.replace(/[&<>"']/g, m => map[m]);
}

module.exports = {
  generateVerificationToken,
  verifyToken,
  sendVerificationEmail,
  sendDeletionEmail,
  generateDeletionToken
};
