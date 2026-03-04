# Rebuild Letter - Vercel Migration Summary

## What Was Implemented

Complete rewrite of The Rebuild Letter for Vercel serverless deployment with modern best practices.

### New Features

1. **Email Verification Flow**
   - Users must verify email before signature appears publicly
   - JWT tokens with 48h expiration
   - Resend verification option if email not received

2. **Downloadable Share Images**
   - Personalized PNG (1200x630) with drawn signature
   - Composited onto provided template using Sharp
   - Downloadable after signing

3. **Co-Creator Badge System**
   - Database flag for special signatories
   - Visual badge (#6BA1CC background)
   - Co-creators appear first in public list

4. **Simplified Form**
   - Removed: organisation field
   - Required: name, email, signature, consent
   - Clearer UX with required labels

5. **Enhanced GDPR Compliance**
   - Email confirmation before deletion
   - Deletion form built into page
   - Status banners for user feedback

6. **Duplicate Email Prevention**
   - Database check before allowing signup
   - Clear error message if email already used

### Technical Stack Changes

| Before | After |
|--------|-------|
| SQLite (local file) | Neon Postgres (serverless) |
| Local file storage | Vercel Blob Storage |
| No email system | Resend (3k/month free) |
| Express monolith | Vercel Serverless Functions |
| No verification | JWT email verification |
| No image generation | Sharp PNG compositor |

### Architecture

```
Client (Browser)
    ↓
Vercel Edge Network
    ↓
Serverless Functions (/api/*)
    ├── /sign → Insert signature, send email
    ├── /verify → Verify email, publish signature
    ├── /resend-verification → Resend email
    ├── /share-image → Generate PNG download
    ├── /signatures → List verified signatures
    ├── /delete → Request deletion (send email)
    └── /delete-confirm → Execute deletion
    ↓
Neon Postgres (EU region)
Vercel Blob Storage
Resend Email API
```

## Files Created

### API Endpoints (Serverless Functions)
- `api/sign.js` - Submit signature
- `api/verify.js` - Email verification
- `api/resend-verification.js` - Resend verification email
- `api/share-image.js` - Generate/download PNG
- `api/signatures.js` - List verified signatures
- `api/delete.js` - Request deletion
- `api/delete-confirm.js` - Confirm deletion

### Libraries
- `api/lib/db.js` - Neon Postgres client
- `api/lib/email.js` - Resend + JWT tokens
- `api/lib/image.js` - Sharp image compositor
- `api/lib/schema.sql` - Database schema

### Configuration
- `vercel.json` - Vercel deployment config
- `.env.example` - Environment variables template
- `.gitignore` - Updated for Vercel

### Documentation
- `DEPLOYMENT.md` - Complete deployment guide
- `MIGRATION_SUMMARY.md` - This file

## Files Modified

### Frontend
- `index.html` - Removed org field, updated confirmation UI, added banner, added deletion form
- `public/app.js` - Complete rewrite with verification, download, deletion logic
- `style.css` - Added co-creator badge, banner, button styles, deletion form styles

### Package
- `package.json` - New dependencies, Vercel scripts

## Files to Add (User Action Required)

1. **Share Template Image**
   - Place your 1200x630px PNG at: `public/templates/share-template.png`
   - Signatures will be centered on this template

## Database Schema

```sql
CREATE TABLE signatures (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  signature_blob_url TEXT,
  verification_token TEXT UNIQUE,
  verified_at TIMESTAMP,  -- NULL until verified
  co_creator BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW(),
  consented BOOLEAN DEFAULT TRUE
);
```

## New User Flow

### 1. Sign Letter
```
User fills form (name, email, draw signature)
   ↓
POST /api/sign
   ↓
- Check duplicate email
- Upload signature to Blob
- Generate JWT token
- Insert into DB (verified_at = NULL)
- Send verification email
   ↓
Show confirmation: "Check your email"
```

### 2. Verify Email
```
User clicks link in email
   ↓
GET /api/verify?token=...
   ↓
- Validate JWT
- Update: verified_at = NOW()
   ↓
Redirect to: /?verified=success
   ↓
Signature now public
```

### 3. Download Share Image
```
User clicks "Download Your Share Image"
   ↓
GET /api/share-image?id=...
   ↓
- Load template (1200x630)
- Fetch signature from Blob
- Composite with Sharp
- Return PNG
```

### 4. Delete Data (GDPR)
```
User submits deletion form
   ↓
POST /api/delete
   ↓
- Generate JWT deletion token
- Send confirmation email
   ↓
User clicks link in email
   ↓
GET /api/delete-confirm?token=...
   ↓
- Delete from database
- Delete from Blob storage
   ↓
Redirect to: /?deleted=success
```

## Environment Variables Required

```bash
DATABASE_URL="postgres://..."        # Neon Postgres
RESEND_API_KEY="re_..."              # Resend
JWT_SECRET="..."                     # openssl rand -hex 32
BLOB_READ_WRITE_TOKEN="..."          # Vercel Blob
SITE_URL="https://letter.rebuild.net"
```

## Next Steps

### 1. Set Up Services

- [ ] Create Neon Postgres database (EU region)
- [ ] Create Resend account
- [ ] Verify domain `rebuild.net` in Resend
- [ ] Add DNS records for email (SPF, DKIM)
- [ ] Generate JWT secret

### 2. Deploy to Vercel

- [ ] Push code to GitHub
- [ ] Import to Vercel
- [ ] Add environment variables
- [ ] Enable Vercel Blob storage
- [ ] Deploy

### 3. Domain Configuration

- [ ] Add custom domain in Vercel
- [ ] Update DNS: `letter.rebuild.net` → Vercel
- [ ] Wait for SSL certificate

### 4. Upload Template

- [ ] Place 1200x630px PNG at `public/templates/share-template.png`
- [ ] Commit and push

### 5. Test

- [ ] Sign the letter (use real email)
- [ ] Verify email link works
- [ ] Check signature appears on wall
- [ ] Download share image
- [ ] Test deletion flow

### 6. Mark Co-Creators

```sql
UPDATE signatures
SET co_creator = TRUE
WHERE email IN ('vestager@example.com', 'other@example.com');
```

## Breaking Changes from Old Version

### What No Longer Works

1. **SQLite Database**
   - Old: `data/signatures.db`
   - New: Postgres on Neon
   - Migration: Export CSV, import to Postgres

2. **Local File Storage**
   - Old: `data/sig-images/*.png`
   - New: Vercel Blob Storage
   - Migration: Upload files to Blob

3. **Organisation Field**
   - Removed from form and database
   - Existing data: Ignore during migration

4. **Immediate Public Display**
   - Old: Signatures public immediately
   - New: Email verification required first

5. **Express Server**
   - Old: `npm run dev` (Express)
   - New: `npm run dev` (Vercel Dev)

## Cost Estimate

### Free Tier (sufficient for ~1,000 sigs/month)
- Vercel: 100GB bandwidth
- Neon: 0.5GB storage, 100 compute hours
- Resend: 3,000 emails
- Vercel Blob: 500MB storage

### If Scaled Beyond Free Tier
- Vercel Pro: $20/month
- Neon Scale: $19/month
- Resend Growth: $20/month
- **Total: ~$60/month**

## Security Improvements

1. **Email Verification**: Prevents spam/fake signatures
2. **JWT Tokens**: Secure, tamper-proof verification links
3. **Rate Limiting**: Prevents abuse (3 signs/min, 2 resends/5min)
4. **Duplicate Prevention**: One signature per email
5. **GDPR Compliance**: Email confirmation for deletion
6. **Serverless**: No long-running processes to attack
7. **Blob Storage**: Signed URLs, automatic CDN

## Performance Improvements

1. **Global CDN**: Vercel Edge Network
2. **Serverless Functions**: Auto-scaling, cold start <100ms
3. **Image Optimization**: Sharp (fast PNG composition)
4. **Database**: Neon Postgres (connection pooling)
5. **Caching**: 30-day cache on share images

## Questions Answered

1. **Duplicate emails**: ❌ Blocked
2. **Co-creator UI**: ✅ Blue badge with #6BA1CC
3. **Email re-send**: ✅ Available if expired
4. **Share image caching**: ✅ 30-day cache (cheaper)
5. **GDPR deletion**: ✅ Kept, with email confirmation

## Known Limitations

1. **Template Image**: Must manually upload (not dynamic)
2. **Co-Creator Management**: Manual SQL queries (no admin UI)
3. **Email Deliverability**: Depends on Resend domain reputation
4. **Cold Starts**: First request may be slower (~100-200ms)
5. **No Real-Time Features**: Removed PartyKit (live cursors)

## Rollback Plan

If issues arise, you can rollback to the old system:

```bash
# Switch back to main branch
git checkout main

# Or restore old files
git checkout main -- api/server.js api/routes.js api/db.js app.js
```

The old SQLite data is preserved in `data/` (not deleted).

## Support

- **Issues**: https://github.com/your-repo/issues
- **Vercel Docs**: https://vercel.com/docs
- **Neon Docs**: https://neon.tech/docs
- **Resend Docs**: https://resend.com/docs

---

*Implementation completed: March 4, 2026*
*Branch: `vercel-rewrite`*
