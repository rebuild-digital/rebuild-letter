'use strict';

/**
 * server.js — Express entry point for The Rebuild Letter API
 *
 * Serves:
 *   - Static files from /  (index.html, style.css, app.js)
 *   - REST API at /api/*
 */

require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const express = require('express');
const path    = require('path');
const fs      = require('fs');

const routes = require('./routes');

const app  = express();
const PORT = process.env.PORT || 3000;

// -------------------------------------------------------
// Security headers
// -------------------------------------------------------
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '0'); // CSP handles this now
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "connect-src 'self'",
      "frame-ancestors 'none'",
    ].join('; ')
  );
  next();
});

// -------------------------------------------------------
// Body parsing — limit payload to 512KB
// -------------------------------------------------------
app.use(express.json({ limit: '512kb' }));
app.use(express.urlencoded({ extended: false, limit: '512kb' }));

// -------------------------------------------------------
// Trust proxy (for IP-based rate limiting behind nginx/Coolify)
// -------------------------------------------------------
app.set('trust proxy', 1);

// -------------------------------------------------------
// API routes
// -------------------------------------------------------
app.use('/api', routes);

// -------------------------------------------------------
// Serve index.html
// -------------------------------------------------------
const STATIC_ROOT = path.join(__dirname, '..');

function serveIndex(req, res) {
  const indexPath = path.join(STATIC_ROOT, 'index.html');
  let html;
  try {
    html = fs.readFileSync(indexPath, 'utf8');
  } catch {
    return res.status(500).send('Could not read index.html');
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(html);
}

// Index route with injection
app.get('/', serveIndex);

// -------------------------------------------------------
// Static files — serve style.css, app.js, etc
// -------------------------------------------------------
app.use(express.static(STATIC_ROOT, {
  dotfiles: 'deny',
  index: false, // don't serve index.html via static — we handle it above
}));

// SPA fallback — serve index.html for any unmatched route
app.get('*', (req, res) => {
  // Don't fallback for /api routes
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'Not found.' });
  }
  serveIndex(req, res);
});

// -------------------------------------------------------
// Error handler
// -------------------------------------------------------
app.use((err, req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error.' });
});

// -------------------------------------------------------
// Start
// -------------------------------------------------------
app.listen(PORT, () => {
  console.log(`Rebuild Letter API running on http://localhost:${PORT}`);
  console.log(`DB path: ${process.env.DB_PATH || './data/signatures.db'}`);
});

module.exports = app;
