# The Rebuild Letter - Deployment Guide

Complete guide for deploying to Vercel with Neon Postgres, Resend email, and Vercel Blob storage.

## Prerequisites

- Node.js 18+ installed locally
- Vercel account (free tier works)
- GitHub account (for deployment)
- Domain: `letter.rebuild.net`

## 1. Database Setup (Neon Postgres)

### Create Neon Database

1. Go to https://console.neon.tech
2. Sign up/login
3. Create new project: "rebuild-letter"
4. Select region: **Europe** (for GDPR compliance - choose Frankfurt or London)
5. Copy connection string (starts with `postgres://...`)

### Run Schema

1. Connect to your database using the Neon SQL Editor or `psql`
2. Run the schema from `api/lib/schema.sql`:

```bash
psql "postgres://user:password@host.neon.tech/dbname?sslmode=require" < api/lib/schema.sql
```

Or copy/paste the SQL from `api/lib/schema.sql` into Neon's SQL Editor.

### Verify Tables

```sql
SELECT table_name FROM information_schema.tables
WHERE table_schema = 'public';
```

You should see: `signatures`

## 2. Email Setup (Resend)

### Create Resend Account

1. Go to https://resend.com
2. Sign up (free tier: 3,000 emails/month)
3. Go to **API Keys** → Create API Key
4. Copy the API key (starts with `re_...`)

### Configure Email Domain (Using Subdomain)

To send from `letter@mail.rebuild.net` (avoids conflict with your Proton Mail):

1. In Resend dashboard, go to **Domains**
2. Click **Add Domain**
3. Enter: `mail.rebuild.net` (subdomain)
4. Resend will provide DNS records to add

**Why subdomain?** Your main domain `rebuild.net` uses Proton Mail for receiving emails. Using `mail.rebuild.net` for sending avoids SPF record conflicts.

### DNS Records for mail.rebuild.net

Add these records to your DNS (exact values from Resend):

```
Type: TXT
Name: mail
Value: "resend-verification=abc123..." (from Resend)

Type: TXT
Name: resend._domainkey.mail
Value: "v=DKIM1; k=rsa; p=MIG..." (from Resend)

Type: TXT
Name: mail
Value: "v=spf1 include:resend.com ~all"
```

**DNS propagation takes 24-48 hours.** You can check status in Resend dashboard.

**Note**: Your Proton Mail setup remains unchanged. Emails will be sent from `letter@mail.rebuild.net` but can have a Reply-To of any address you want.

### Test Email (Optional)

Once verified, send a test email from Resend dashboard to confirm delivery.

## 3. Generate JWT Secret

Generate a secure random secret for JWT tokens:

```bash
openssl rand -hex 32
```

Copy the output (64 characters). This will be your `JWT_SECRET`.

## 4. Deploy to Vercel

### Push to GitHub

```bash
# Initialize git if not done
git init
git add .
git commit -m "Vercel rewrite complete"

# Create GitHub repo and push
git remote add origin https://github.com/your-username/rebuild-letter.git
git branch -M main
git push -u origin main
```

### Import to Vercel

1. Go to https://vercel.com/dashboard
2. Click **Add New** → **Project**
3. Import your GitHub repository
4. Configure project:
   - **Framework Preset**: Other
   - **Root Directory**: `./`
   - **Build Command**: `npm install`
   - **Output Directory**: `public`
   - **Install Command**: `npm install`

### Add Environment Variables

In Vercel project settings → **Environment Variables**, add:

| Key | Value | Notes |
|-----|-------|-------|
| `DATABASE_URL` | `postgres://user:pass@...` | From Neon |
| `RESEND_API_KEY` | `re_...` | From Resend |
| `JWT_SECRET` | (64 char hex string) | From `openssl rand -hex 32` |
| `SITE_URL` | `https://letter.rebuild.net` | Your domain |
| `BLOB_READ_WRITE_TOKEN` | (auto-generated) | See below |

**For all environments**: Production, Preview, Development

### Enable Vercel Blob Storage

1. In Vercel project → **Storage** tab
2. Click **Create Database** → **Blob**
3. Name it: `rebuild-signatures`
4. Copy the `BLOB_READ_WRITE_TOKEN` that's generated
5. Add it to environment variables

### Deploy

Click **Deploy**. Vercel will build and deploy your app.

## 5. Domain Configuration

### Add Custom Domain

1. In Vercel project → **Settings** → **Domains**
2. Add domain: `letter.rebuild.net`
3. Vercel will provide DNS records

### DNS Configuration

Add these records to `rebuild.net` DNS:

```
Type: CNAME
Name: letter
Value: cname.vercel-dns.com
```

Or if using Vercel nameservers, point your domain there.

### SSL Certificate

Vercel automatically provisions Let's Encrypt SSL. Wait a few minutes for activation.

## 6. Verify Deployment

### Test Endpoints

```bash
# Health check
curl https://letter.rebuild.net

# API test
curl https://letter.rebuild.net/api/signatures
```

### Test Full Flow

1. Visit https://letter.rebuild.net
2. Sign the letter (use a real email you can access)
3. Check email for verification link
4. Click verify link
5. Check signature appears on public wall

## 7. Add Share Template Image

You need to upload the 1200x630px share template:

### Via Git

```bash
# Place your image at:
public/templates/share-template.png

# Commit and push
git add public/templates/share-template.png
git commit -m "Add share template"
git push
```

Vercel will auto-deploy.

### Via Vercel Dashboard

Alternatively, upload via Vercel's file browser (if available) or use the Vercel CLI.

## 8. Test Share Image Download

1. Sign the letter
2. Click "Download Your Share Image"
3. Verify your signature appears centered on the template

## 9. Mark Co-Creators (Optional)

To mark special signatories (e.g., Margrethe Vestager) as co-creators:

```bash
# Connect to Neon database
psql "postgres://..."

# Mark as co-creator
UPDATE signatures
SET co_creator = TRUE
WHERE email = 'vestager@example.com';
```

Co-creators will appear first in the public list with a blue badge.

## 10. Monitoring

### Vercel Dashboard

- **Logs**: View function logs in real-time
- **Analytics**: Track page views, function invocations
- **Errors**: Monitor runtime errors

### Neon Dashboard

- **Query performance**: Monitor slow queries
- **Storage usage**: Track database size
- **Connection pool**: Monitor active connections

### Resend Dashboard

- **Email delivery**: Track sent/delivered/bounced
- **Domain health**: Check SPF/DKIM status

## Local Development

### Setup

```bash
# Install dependencies
npm install

# Copy environment variables
cp .env.example .env

# Edit .env with your credentials
nano .env

# Run Vercel dev server
npm run dev
```

Visit: http://localhost:3000

### Local Database

For local development, you can:
- Use the same Neon database (development branch)
- Or set up local Postgres

### Local Blob Storage

Vercel Blob works locally via the `BLOB_READ_WRITE_TOKEN`.

## Troubleshooting

### Email not sending

- Check Resend dashboard for errors
- Verify domain DNS records are correct
- Check Resend API key is valid
- Check `RESEND_API_KEY` env var in Vercel

### Database connection errors

- Verify `DATABASE_URL` is correct
- Check Neon dashboard for connection limits
- Ensure SSL mode is included: `?sslmode=require`

### Share image not generating

- Check Sharp dependency installed correctly
- Verify `share-template.png` exists in `public/templates/`
- Check Vercel function logs for errors

### Signature not appearing after verification

- Check database: `SELECT * FROM signatures WHERE verified_at IS NOT NULL;`
- Verify JWT_SECRET is consistent
- Check verification token hasn't expired (48h limit)

## Security Checklist

- [ ] JWT_SECRET is random and secret (not committed to git)
- [ ] Database uses SSL (`?sslmode=require`)
- [ ] CORS not enabled (API same-origin only)
- [ ] Rate limiting active on sign/resend endpoints
- [ ] Email verification required before public display
- [ ] GDPR deletion endpoint working
- [ ] No sensitive data in logs
- [ ] Environment variables encrypted in Vercel

## Maintenance

### Check Email Deliverability

Run monthly:
1. Check Resend domain health score
2. Review bounce/complaint rates
3. Update SPF/DKIM if DNS changed

### Database Backup

Neon provides automatic backups. Check retention policy.

### Co-Creator Management

```sql
-- List all co-creators
SELECT name, email, created_at
FROM signatures
WHERE co_creator = TRUE;

-- Add co-creator
UPDATE signatures
SET co_creator = TRUE
WHERE email = 'new@example.com';

-- Remove co-creator status
UPDATE signatures
SET co_creator = FALSE
WHERE email = 'old@example.com';
```

### Monitor Signature Count

```sql
-- Total signatures
SELECT COUNT(*) FROM signatures;

-- Verified signatures
SELECT COUNT(*) FROM signatures WHERE verified_at IS NOT NULL;

-- Pending verification
SELECT COUNT(*) FROM signatures WHERE verified_at IS NULL;

-- Signatures last 7 days
SELECT COUNT(*) FROM signatures
WHERE created_at > NOW() - INTERVAL '7 days';
```

## Cost Estimates

### Free Tier Usage

- **Vercel**: 100GB bandwidth/month, unlimited function invocations
- **Neon**: 0.5 GB storage, 100 compute hours/month
- **Resend**: 3,000 emails/month
- **Vercel Blob**: 500MB storage

Should handle **~1,000 signatures/month** on free tier.

### Scaling

If you exceed free tier:
- **Vercel Pro**: $20/month (includes 1TB bandwidth)
- **Neon Scale**: $19/month (starts at 10GB storage)
- **Resend Growth**: $20/month (50,000 emails)
- **Vercel Blob**: $0.10/GB/month

## Support

- **Vercel**: https://vercel.com/support
- **Neon**: https://neon.tech/docs
- **Resend**: https://resend.com/support

---

*Last updated: March 2026*
