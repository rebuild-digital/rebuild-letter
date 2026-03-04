# Setup Checklist - The Rebuild Letter

Use this checklist to deploy step-by-step.

## Phase 1: Services Setup

### ☐ Neon Postgres Database
- [ ] Create account at https://console.neon.tech
- [ ] Create project: "rebuild-letter"
- [ ] Select region: **Europe (Frankfurt or London)**
- [ ] Copy connection string
- [ ] Run schema: `psql "CONNECTION_STRING" < api/lib/schema.sql`
- [ ] Verify table created: `SELECT * FROM signatures;`

### ☐ Resend Email Service
- [ ] Create account at https://resend.com
- [ ] Go to **Domains** → Add Domain
- [ ] Enter: `mail.rebuild.net` (important: use subdomain!)
- [ ] Note the 3 DNS records provided (verification, DKIM, SPF)
- [ ] Go to **API Keys** → Create API Key
- [ ] Copy API key (starts with `re_...`)

### ☐ JWT Secret
- [ ] Run: `openssl rand -hex 32`
- [ ] Copy output (64 character hex string)
- [ ] Save somewhere secure

## Phase 2: DNS Configuration

### ☐ Add Resend DNS Records (Cloudflare)

Login to Cloudflare → Select `rebuild.net` → DNS → Records

**Record 1: Verification**
- [ ] Type: `TXT`
- [ ] Name: `mail`
- [ ] Content: `"resend-verification=..."` (from Resend)
- [ ] Proxy: DNS only (gray cloud)

**Record 2: DKIM**
- [ ] Type: `TXT`
- [ ] Name: `resend._domainkey.mail`
- [ ] Content: `"v=DKIM1; k=rsa; p=..."` (from Resend)
- [ ] Proxy: DNS only (gray cloud)

**Record 3: SPF**
- [ ] Type: `TXT`
- [ ] Name: `mail`
- [ ] Content: `"v=spf1 include:resend.com ~all"`
- [ ] Proxy: DNS only (gray cloud)

**Record 4: Website**
- [ ] Type: `CNAME`
- [ ] Name: `letter`
- [ ] Content: `cname.vercel-dns.com`
- [ ] Proxy: Either (orange or gray cloud)

### ☐ Verify DNS Propagation
- [ ] Wait 5-10 minutes
- [ ] Check Resend dashboard for verification status
- [ ] (Optional) Run: `dig TXT mail.rebuild.net` to verify

## Phase 3: Upload Template Image

### ☐ Add Share Template
- [ ] Prepare 1200x630px PNG image
- [ ] Place at: `public/templates/share-template.png`
- [ ] Commit: `git add public/templates/share-template.png`
- [ ] (Will push in Phase 4)

## Phase 4: Deploy to Vercel

### ☐ Push to GitHub
- [ ] Commit changes: `git add .`
- [ ] Commit: `git commit -m "Ready for deployment"`
- [ ] Create repo on GitHub
- [ ] Add remote: `git remote add origin https://github.com/YOUR_USERNAME/rebuild-letter.git`
- [ ] Push: `git push -u origin vercel-rewrite`

### ☐ Import to Vercel
- [ ] Go to https://vercel.com/new
- [ ] Click "Import Git Repository"
- [ ] Select your GitHub repo
- [ ] Configure:
  - Framework Preset: `Other`
  - Root Directory: `./`
  - Build Command: `npm install`
  - Output Directory: `public`
  - Install Command: `npm install`

### ☐ Add Environment Variables

In Vercel → Project Settings → Environment Variables, add:

**Database**
- [ ] Key: `DATABASE_URL`
- [ ] Value: (Neon connection string from Phase 1)
- [ ] Environments: ✓ Production ✓ Preview ✓ Development

**Email**
- [ ] Key: `RESEND_API_KEY`
- [ ] Value: (API key from Resend)
- [ ] Environments: ✓ Production ✓ Preview ✓ Development

**Security**
- [ ] Key: `JWT_SECRET`
- [ ] Value: (Output from `openssl rand -hex 32`)
- [ ] Environments: ✓ Production ✓ Preview ✓ Development

**Site**
- [ ] Key: `SITE_URL`
- [ ] Value: `https://letter.rebuild.net`
- [ ] Environments: ✓ Production ✓ Preview ✓ Development

### ☐ Enable Vercel Blob Storage
- [ ] In Vercel project → **Storage** tab
- [ ] Click "Create Database" → "Blob"
- [ ] Name: `rebuild-signatures`
- [ ] Copy `BLOB_READ_WRITE_TOKEN` (auto-added to env vars)
- [ ] Verify it appears in Environment Variables

### ☐ Deploy
- [ ] Click "Deploy" button
- [ ] Wait ~2 minutes for build to complete
- [ ] Note the deployment URL (e.g., `rebuild-letter-xyz.vercel.app`)

## Phase 5: Configure Custom Domain

### ☐ Add Domain in Vercel
- [ ] Vercel → Project Settings → Domains
- [ ] Click "Add"
- [ ] Enter: `letter.rebuild.net`
- [ ] Verify DNS record added in Phase 2 (CNAME)
- [ ] Wait 5-10 minutes for SSL certificate

### ☐ Verify Website Loads
- [ ] Visit: https://letter.rebuild.net
- [ ] Check SSL certificate is valid (padlock icon)
- [ ] Verify page loads correctly

## Phase 6: Testing

### ☐ Test Full Flow
- [ ] Visit https://letter.rebuild.net
- [ ] Fill out form (use a real email you can access)
- [ ] Draw a signature
- [ ] Click "Sign the letter"
- [ ] Verify confirmation screen shows

### ☐ Test Email Verification
- [ ] Check inbox for email from `letter@mail.rebuild.net`
- [ ] Click verification link
- [ ] Verify redirect to `/?verified=success`
- [ ] Check signature appears in public list

### ☐ Test Share Image Download
- [ ] After signing, click "Download Your Share Image"
- [ ] Verify PNG downloads with your signature centered
- [ ] Check image is 1200x630px

### ☐ Test Deletion Flow
- [ ] Scroll to bottom of page
- [ ] Enter email in deletion form
- [ ] Submit
- [ ] Check inbox for deletion confirmation email
- [ ] Click link
- [ ] Verify redirect to `/?deleted=success`
- [ ] Verify signature removed from list

## Phase 7: Mark Co-Creators (Optional)

### ☐ Add Co-Creator Badge
- [ ] Connect to Neon: `psql "DATABASE_URL"`
- [ ] Run: `UPDATE signatures SET co_creator = TRUE WHERE email = 'vestager@example.com';`
- [ ] Refresh site
- [ ] Verify co-creator has blue badge and appears first

## Troubleshooting Checklist

If something doesn't work:

### Email not sending
- [ ] Resend domain shows "Verified" in dashboard
- [ ] DNS records propagated (wait 24-48h max)
- [ ] `RESEND_API_KEY` in Vercel env vars is correct
- [ ] Check Vercel function logs for errors

### Database errors
- [ ] `DATABASE_URL` includes `?sslmode=require`
- [ ] Neon database is in **Europe** region
- [ ] Schema was run successfully
- [ ] Check Neon dashboard for connection errors

### Share image not generating
- [ ] `public/templates/share-template.png` exists in repo
- [ ] Image is 1200x630px
- [ ] `BLOB_READ_WRITE_TOKEN` is set
- [ ] Check Vercel function logs

### Website not loading
- [ ] CNAME record: `letter → cname.vercel-dns.com`
- [ ] DNS propagated (5-10 minutes)
- [ ] SSL certificate issued (check Vercel dashboard)
- [ ] Try incognito/private window

## Success Criteria

Your deployment is complete when:

- ✅ Website loads at https://letter.rebuild.net
- ✅ Can sign the letter and receive verification email
- ✅ Email verification link works
- ✅ Signature appears on public wall after verification
- ✅ Can download personalized share image (1200x630 PNG)
- ✅ Deletion flow works with email confirmation
- ✅ Co-creators show badge and appear first in list

## Next Steps After Deployment

- Monitor Vercel dashboard for errors/logs
- Check Resend dashboard for email delivery stats
- Monitor Neon database usage
- Promote the letter on social media
- Share personalized signature images

---

**Need help?** See:
- [DNS_SETUP.md](DNS_SETUP.md) - Detailed DNS configuration
- [DEPLOYMENT.md](DEPLOYMENT.md) - Full deployment guide
- [QUICKSTART.md](QUICKSTART.md) - 15-minute quick start
- [MIGRATION_SUMMARY.md](MIGRATION_SUMMARY.md) - Technical details
