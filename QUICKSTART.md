# The Rebuild Letter - Quick Start Guide

Get up and running in 15 minutes.

## Prerequisites

- Node.js 18+
- Git
- GitHub account
- Vercel account (free)

## Step 1: Set Up Services (10 min)

### A. Neon Postgres

1. Visit https://console.neon.tech
2. Create project: "rebuild-letter"
3. Select **Europe region** (Frankfurt/London)
4. Copy connection string
5. Run schema:

```bash
psql "YOUR_CONNECTION_STRING" < api/lib/schema.sql
```

### B. Resend Email

1. Visit https://resend.com
2. Sign up (free)
3. Go to **Domains** → Add Domain
4. Enter: `mail.rebuild.net` (subdomain to avoid Proton Mail conflict)
5. Create API key in **API Keys** section
6. Note: Domain verification takes 24-48h for DNS propagation

### C. JWT Secret

```bash
openssl rand -hex 32
```

Save this output.

## Step 2: Deploy to Vercel (5 min)

### A. Push to GitHub

```bash
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/YOUR_USERNAME/rebuild-letter.git
git push -u origin vercel-rewrite
```

### B. Import to Vercel

1. Visit https://vercel.com/new
2. Import your GitHub repo
3. Root Directory: `./`
4. Framework: Other

### C. Add Environment Variables

In Vercel → Settings → Environment Variables:

```
DATABASE_URL = postgres://...              (from Neon)
RESEND_API_KEY = re_...                    (from Resend)
JWT_SECRET = (output from openssl command)
SITE_URL = https://letter.rebuild.net
```

### D. Enable Blob Storage

1. Vercel project → Storage tab
2. Create → Blob → Name: "rebuild-signatures"
3. Token is auto-added to env vars

### E. Deploy

Click "Deploy". Wait ~2 minutes.

## Step 3: Configure Domain

1. Vercel → Settings → Domains
2. Add: `letter.rebuild.net`
3. Update DNS:

```
Type: CNAME
Name: letter
Value: cname.vercel-dns.com
```

4. Wait 5-10 minutes for SSL

## Step 4: Add Template Image

Place your 1200x630px PNG:

```bash
# Add your image here:
public/templates/share-template.png

# Commit and push
git add public/templates/share-template.png
git commit -m "Add share template"
git push
```

Auto-deploys in ~1 minute.

## Step 5: Test

1. Visit https://letter.rebuild.net
2. Sign the letter (use your real email)
3. Check email → click verification link
4. Confirm signature appears on site
5. Try downloading share image

## Done! 🎉

Your site is live.

## Domain Email Setup (Required for sending emails, 24-48h)

Emails will be sent from `letter@mail.rebuild.net` (subdomain avoids Proton Mail conflict).

**Already done in Step 1B**, but to verify DNS:

1. Resend → Domains → Check status of `mail.rebuild.net`
2. Add these DNS records if not done:

```
TXT  mail  "resend-verification=..." (from Resend)
TXT  resend._domainkey.mail  "v=DKIM1..." (from Resend)
TXT  mail  "v=spf1 include:resend.com ~all"
```

3. Wait for verification (check Resend dashboard status)

**Your Proton Mail on `rebuild.net` remains unchanged.**

## Mark Co-Creators

```bash
psql "YOUR_DATABASE_URL"
```

```sql
UPDATE signatures
SET co_creator = TRUE
WHERE email = 'vestager@example.com';
```

## Local Development

```bash
# Install
npm install

# Add .env (copy from Vercel)
cp .env.example .env
# Edit .env with real values

# Run
npm run dev
```

Visit http://localhost:3000

## Troubleshooting

### Email not sending
- Check Resend dashboard for errors
- Verify API key in Vercel env vars
- Domain verification may not be complete (24-48h)

### Database errors
- Verify DATABASE_URL includes `?sslmode=require`
- Check Neon dashboard for connection issues

### Image not generating
- Confirm `public/templates/share-template.png` exists
- Check Vercel function logs

## Next Steps

- Read [DEPLOYMENT.md](DEPLOYMENT.md) for detailed info
- Monitor Vercel dashboard for logs/analytics
- Set up domain email verification in Resend
- Review [MIGRATION_SUMMARY.md](MIGRATION_SUMMARY.md) for full details

## Support

- Vercel: https://vercel.com/support
- Neon: https://neon.tech/docs
- Resend: https://resend.com/support
