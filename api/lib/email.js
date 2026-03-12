/**
 * email.js - Email service using Resend + JWT tokens
 */

const { Resend } = require("resend");
const jwt = require("jsonwebtoken");

const resend = new Resend(process.env.RESEND_API_KEY);
const JWT_SECRET = process.env.JWT_SECRET;
const SITE_URL = process.env.SITE_URL || "https://letter.rebuild.net";

/**
 * Generate JWT verification token (expires in 7 days)
 */
function generateVerificationToken(signatureId, email) {
  return jwt.sign({ signatureId, email, type: "verify" }, JWT_SECRET, {
    expiresIn: "7d",
  });
}

/**
 * Verify and decode JWT token
 */
function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (err) {
    throw new Error("Invalid or expired token");
  }
}

/**
 * Send verification email
 */
async function sendVerificationEmail(name, email, token) {
  const verifyUrl = `${SITE_URL}/api/verify?token=${encodeURIComponent(token)}`;

  try {
    const result = await resend.emails.send({
      from: "The Rebuild Letter <letter@mail.rebuild.net>",
      to: email,
      subject: "Verify your signature on The Rebuild Letter",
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
      padding: 12px 28px;
      background: #ffffff;
      color: #22223E;
      text-decoration: none;
      border: 2px solid #22223E;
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
    .link-text {
      font-size: 0.75rem;
      word-break: break-all;
      color: #666;
    }
  </style>
</head>
<body>
  <div class="container">
    <h2>Hi ${escapeHtml(name)},</h2>

    <p>Thank you for signing <strong>the rebuild letter</strong>.</p>

    <p>Click the button below to verify your email address and publish your signature:</p>

    <a href="${verifyUrl}" class="button">Verify my signature</a>

    <p>Or copy this link into your browser:<br>
    <a href="${verifyUrl}" class="link-text">${verifyUrl}</a></p>

    <div class="footer">
      <p><strong>This link expires in 7 days.</strong></p>
      <p>If you didn't sign the rebuild letter, you can safely ignore this email.</p>
      <p><strong>Need to remove your signature?</strong><br>
      To request deletion of your data and signature, simply reply to this email with your request and we'll process it promptly.</p>
      <p>—<br>
      The Rebuild Team<br>
      <a href="https://rebuild.net">rebuild.net</a></p>
    </div>
  </div>
</body>
</html>
      `,
    });

    return result;
  } catch (err) {
    console.error("Email send error:", err);
    throw new Error("Failed to send verification email");
  }
}

/**
 * Send deletion confirmation email
 */
async function sendDeletionEmail(name, email, deleteToken) {
  const deleteUrl = `${SITE_URL}/api/delete-confirm?token=${encodeURIComponent(deleteToken)}`;

  try {
    const result = await resend.emails.send({
      from: "The Rebuild Letter <letter@mail.rebuild.net>",
      to: email,
      subject: "Confirm deletion of your signature",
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

    <p>We received the request to remove your signature from the rebuild letter.</p>

    <p>If you want to proceed with the removal, click the button below:</p>

    <a href="${deleteUrl}" class="button">Confirm removal</a>

    <p><strong>This will permanently remove and delete:</strong></p>
    <ul>
      <li>Your name</li>
      <li>Your email address</li>
      <li>Your drawn signature</li>
    </ul>

    <div class="footer">
      <p><strong>This link expires in 24 hours.</strong></p>
      <p>If you didn't request this email, you can safely ignore it. Your signature will remain on the letter.</p>
    </div>
  </div>
</body>
</html>
      `,
    });

    return result;
  } catch (err) {
    console.error("Deletion email error:", err);
    throw new Error("Failed to send deletion confirmation email");
  }
}

/**
 * Send verification reminder email (for unverified signatures after 24h)
 */
async function sendVerificationReminder(name, email, verificationToken) {
  const SITE_URL = process.env.SITE_URL || "https://letter.rebuild.net";
  const verifyUrl = `${SITE_URL}/api/verify?token=${verificationToken}`;

  try {
    const result = await resend.emails.send({
      from: "The Rebuild Letter <mail@rebuild.net>",
      to: email,
      subject: "Reminder: Verify your signature on the rebuild letter",
      html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif; line-height: 1.6; color: #22223e; background: #e8e8e8; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 40px auto; background: #ffffff; padding: 40px; border-radius: 4px; }
    h1 { font-size: 24px; margin: 0 0 24px 0; color: #22223e; font-weight: 700; }
    p { margin: 0 0 16px 0; color: #22223e; }
    .button { display: inline-block; padding: 14px 32px; background: #22223e; color: #ffffff !important; text-decoration: none; border-radius: 2px; font-weight: 600; margin: 24px 0; }
    .footer { margin-top: 40px; padding-top: 24px; border-top: 1px solid #d0d0d8; font-size: 14px; color: #5a5a78; }
    .footer a { color: #22223e; text-decoration: underline; }
  </style>
</head>
<body>
  <div class="container">
    <h1>Hi ${escapeHtml(name)},</h1>

    <p>This is a friendly reminder to verify your signature on the rebuild letter.</p>

    <p>We noticed you signed the letter but haven't verified your email yet. Your signature won't appear publicly until you click the verification link below.</p>

    <a href="${verifyUrl}" class="button">Verify Your Signature</a>

    <p>Or copy and paste this link into your browser:<br>
    ${verifyUrl}</p>

    <div class="footer">
      <p><strong>This link expires in 7 days.</strong></p>
      <p>If you didn't sign the rebuild letter, you can safely ignore this email.</p>
      <p><strong>Need to remove your signature?</strong><br>
      Visit <a href="${SITE_URL}">letter.rebuild.net</a> and use the deletion form at the bottom of the page.</p>
    </div>
  </div>
</body>
</html>
      `,
    });

    console.log("Verification reminder sent:", result.id);
    return result;
  } catch (err) {
    console.error("Reminder email error:", err);
    throw new Error("Failed to send verification reminder");
  }
}

/**
 * Generate deletion confirmation token (expires in 24h)
 */
function generateDeletionToken(email) {
  return jwt.sign({ email, type: "delete" }, JWT_SECRET, { expiresIn: "24h" });
}

/**
 * Escape HTML to prevent XSS in email templates
 */
function escapeHtml(text) {
  const map = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  };
  return text.replace(/[&<>"']/g, (m) => map[m]);
}

module.exports = {
  generateVerificationToken,
  verifyToken,
  sendVerificationEmail,
  sendVerificationReminder,
  sendDeletionEmail,
  generateDeletionToken,
};
