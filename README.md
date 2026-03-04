# The Rebuild Letter (V2)

A campaign signature page for _The Rebuild Letter_ — a manifesto from Europe's first Rebuild gathering. Now.

Hosted at [letter.rebuild.net](https://letter.rebuild.net). A companion to [rebuild.net](https://rebuild.net).

---

## Stack

- **Frontend**: Vanilla HTML/CSS/JS — no build step, no framework
- **Backend**: Node.js + Express
- **Database**: SQLite via `better-sqlite3`
- **Live presence**: PartyKit (cursors with country flags)
- **Signature pad**: `signature_pad.js` via CDN

---

## Local Setup

**Requirements**: Node.js 18+

```bash
# 1. Clone and install
git clone https://github.com/your-org/rebuild-letter
cd rebuild-letter
npm install

# 2. Configure environment
cp .env.example .env
# Edit .env — at minimum set PARTYKIT_HOST once you've deployed PartyKit

# 3. Start the server
npm run dev
# → http://localhost:3000
```

The `data/` directory is created automatically on first run. It is gitignored.

---

## How to Update the Letter Text

The full letter text is in [`index.html`](index.html), inside `<article class="letter">`.

Each section corresponds to an anchor:

| Section    | Element                     | Anchor        |
| ---------- | --------------------------- | ------------- |
| Context    | `<section id="context">`    | `#context`    |
| Today      | `<section id="today">`      | `#today`      |
| Commitment | `<section id="commitment">` | `#commitment` |

To add or rename a section:

1. Add a new `<section id="your-id">` inside `.letter-body` in `index.html`
2. The anchor-copy behaviour is automatic for any `.anchor-link` element

---

## Deploying the API to a VPS

### Prerequisites

- Ubuntu/Debian VPS with Node.js 18+ installed
- nginx (recommended as reverse proxy)

### Steps

```bash
# On your VPS
git clone https://github.com/your-org/rebuild-letter /opt/rebuild-letter
cd /opt/rebuild-letter
npm install --production

cp .env.example .env
nano .env   # set SITE_URL, PARTYKIT_HOST, PORT, DB_PATH
```

### systemd service

Create `/etc/systemd/system/rebuild-letter.service`:

```ini
[Unit]
Description=The Rebuild Letter
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/opt/rebuild-letter
ExecStart=/usr/bin/node api/server.js
Restart=on-failure
RestartSec=5
Environment=NODE_ENV=production
EnvironmentFile=/opt/rebuild-letter/.env

# Security hardening
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ReadWritePaths=/opt/rebuild-letter/data

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable rebuild-letter
sudo systemctl start rebuild-letter
sudo systemctl status rebuild-letter
```

### nginx reverse proxy

```nginx
server {
    listen 443 ssl http2;
    server_name letter.rebuild.net;

    # SSL — use certbot/Let's Encrypt
    ssl_certificate     /etc/letsencrypt/live/letter.rebuild.net/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/letter.rebuild.net/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### Coolify deployment

In Coolify, set the build pack to **Dockerfile** or **Node.js**, point it at this repository, and set the start command to `node api/server.js`. Mount a persistent volume to `/opt/rebuild-letter/data`.

---

## Deploying PartyKit

```bash
# Install partykit CLI (already in devDependencies)
npx partykit login

# Test locally
npm run partykit:dev

# Deploy to Partykit's edge network
npm run partykit:deploy
# → outputs your host, e.g. rebuild-letter.your-username.partykit.dev
```

Then update `PARTYKIT_HOST` in your `.env` and in `index.html` (the `window.__PARTYKIT_HOST__` variable, or pass it via a server-rendered template).

**Setting the host in index.html dynamically:**

In `api/server.js`, when serving `index.html`, inject the host:

```js
// Simple approach: add a <script> tag before </head>
app.get("/", (req, res) => {
  const html = fs.readFileSync(path.join(STATIC_ROOT, "index.html"), "utf8");
  const injected = html.replace(
    "</head>",
    `<script>window.__PARTYKIT_HOST__ = "${process.env.PARTYKIT_HOST}";</script></head>`,
  );
  res.send(injected);
});
```

---

## GDPR Checklist

### What is stored

| Data                  | Table                      | Visibility                | Notes                                       |
| --------------------- | -------------------------- | ------------------------- | ------------------------------------------- |
| Name                  | `signatures`               | Public (if consent given) | Displayed on signatures wall                |
| Organisation          | `signatures`               | Public (if consent given) | Displayed on signatures wall                |
| Email                 | `signature_emails`         | Never public              | Stored in separate table, linked by ID only |
| Drawn signature image | `data/sig-images/{id}.png` | Public only if named      | Only saved for named signatories            |
| IP address            | —                          | Never stored              | Rate limiting is in-memory only             |
| Cookies               | —                          | None                      | No cookies are set                          |

### Where it is stored

- SQLite database: `data/signatures.db` (path set by `DB_PATH` in `.env`)
- Signature images: `data/sig-images/` (path set by `SIG_IMG_DIR` in `.env`)

**IMPORTANT**: All data must be stored on European infrastructure to comply with GDPR. Do not host this on US-based infrastructure (AWS us-east, Vercel, etc.). Use:

- Hetzner (Germany/Finland)
- OVHcloud (France)
- Scaleway (France)
- Coolify on any of the above

### How to delete a record

**Via the API endpoint** (for deletion requests):

```bash
curl -X POST https://letter.rebuild.net/api/delete \
  -H "Content-Type: application/json" \
  -d '{"email": "person@example.com"}'
```

This deletes all records from `signatures` and `signature_emails` associated with that email.

**Note on image cleanup**: Signature images are named by signature ID. After DB deletion, the corresponding image file becomes orphaned. Run this cleanup periodically:

```bash
# Remove orphaned signature images
node -e "
const db = require('./api/db').db;
const fs = require('fs');
const path = require('path');
const imgDir = process.env.SIG_IMG_DIR || './data/sig-images';
const files = fs.readdirSync(imgDir);
files.forEach(f => {
  const id = f.replace(/\.(png|jpeg)$/, '');
  const sig = db.prepare('SELECT id FROM signatures WHERE id = ?').get(id);
  if (!sig) {
    fs.unlinkSync(path.join(imgDir, f));
    console.log('Deleted orphan:', f);
  }
});
"
```

### Data retention

There is no automatic retention limit. To implement one, add a scheduled job:

```bash
# Remove signatures older than 5 years (example)
sqlite3 data/signatures.db "DELETE FROM signatures WHERE created_at < datetime('now', '-5 years')"
```

### EU infrastructure requirement

**This project must be hosted on EU infrastructure.** GDPR Article 44 restricts transferring personal data to non-EU countries unless specific safeguards are in place. Running on US-based infrastructure (Vercel, AWS us-east, GCP us-central, etc.) without explicit Standard Contractual Clauses creates GDPR liability.

Recommended hosts:

- [Hetzner Cloud](https://www.hetzner.com/cloud) — Germany, Finland
- [OVHcloud](https://www.ovhcloud.com) — France
- [Scaleway](https://www.scaleway.com) — France
- [Exoscale](https://www.exoscale.com) — Switzerland/Austria

---

## File Structure

```
/
├── index.html          — full letter + form + wall + confirmation
├── style.css           — dark editorial design, system fonts only
├── app.js              — client JS: form, wall, PartyKit cursors
├── party/
│   └── index.ts        — PartyKit WebSocket server
├── partykit.json       — PartyKit config
├── api/
│   ├── server.js       — Express entry point + static serving
│   ├── db.js           — SQLite schema + query helpers
│   └── routes.js       — REST endpoints
├── data/               — .gitignored; created at runtime
│   ├── signatures.db
│   └── sig-images/
├── .env.example        — environment variable template
├── .gitignore
└── README.md
```

---

## License

Content © Margrethe Vestager and the Rebuild gathering. Code: MIT.
