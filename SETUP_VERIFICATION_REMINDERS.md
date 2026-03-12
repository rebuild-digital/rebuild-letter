# Setup Guide: Verification Reminders & Country Field

This guide walks you through setting up the new features:
1. 7-day verification expiry (was 48 hours)
2. Automated reminder emails after 24 hours
3. Country field in signature form

## Part 1: Database Migration

### Step 1: Add New Columns to Database

Go to your **Neon Postgres dashboard** and run these SQL commands:

```sql
-- Add country column
ALTER TABLE signatures
ADD COLUMN IF NOT EXISTS country TEXT;

-- Add reminder tracking column
ALTER TABLE signatures
ADD COLUMN IF NOT EXISTS reminder_sent_at TIMESTAMP;

-- Add display_order column (if not exists)
ALTER TABLE signatures
ADD COLUMN IF NOT EXISTS display_order INTEGER;

-- Add index for efficient reminder queries
CREATE INDEX IF NOT EXISTS idx_signatures_unverified
ON signatures(created_at, verified_at, reminder_sent_at)
WHERE verified_at IS NULL;
```

### Step 2: Verify the Columns Were Added

```sql
-- Check table structure
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'signatures';
```

You should see: `country`, `reminder_sent_at`, and `display_order` in the list.

---

## Part 2: Vercel Configuration

### Step 3: Add CRON_SECRET Environment Variable

1. Go to **Vercel Dashboard** → Your Project → **Settings** → **Environment Variables**

2. Add a new variable:
   - **Name**: `CRON_SECRET`
   - **Value**: Generate a random secret (at least 32 characters)
     - You can use: `openssl rand -base64 32`
     - Or any password generator
   - **Environments**: Select **Production**, **Preview**, and **Development**

3. Click **Save**

**Example:**
```
CRON_SECRET=your-super-secret-random-string-here-32-chars-min
```

⚠️ **Important**: Keep this secret safe! It prevents unauthorized access to your cron endpoint.

### Step 4: Enable Vercel Cron Jobs

1. In **Vercel Dashboard** → Your Project → **Settings** → **Cron Jobs**

2. You should see the cron job listed:
   - **Path**: `/api/cron-send-reminders`
   - **Schedule**: `0 10 * * *` (Daily at 10:00 AM UTC)

3. If it's not enabled, click **Enable Cron Jobs**

**What this schedule means:**
- `0 10 * * *` = Every day at 10:00 AM UTC
- You can change this in `vercel.json` if needed

---

## Part 3: Deploy and Test

### Step 5: Deploy Changes

```bash
git add .
git commit -m "Add verification reminders and country field"
git push
```

Vercel will automatically deploy the changes.

### Step 6: Test the Country Field

1. Go to https://letter.rebuild.net
2. Try signing the letter
3. Verify the country dropdown appears and is required
4. Complete a signature - check database to see country is stored

### Step 7: Test Reminder System (Manual Test)

You can manually trigger the cron job to test it:

```bash
curl -X POST https://letter.rebuild.net/api/cron-send-reminders \
  -H "Authorization: Bearer YOUR_CRON_SECRET_HERE"
```

Replace `YOUR_CRON_SECRET_HERE` with your actual CRON_SECRET.

**Expected response:**
```json
{
  "success": true,
  "total": 0,
  "sent": 0,
  "failed": 0,
  "message": "Sent 0 reminder emails"
}
```

(Will be 0 if no unverified signatures exist from 24+ hours ago)

---

## Part 4: Monitoring

### Check Cron Job Logs

1. Go to **Vercel Dashboard** → Your Project → **Logs**
2. Filter by `/api/cron-send-reminders`
3. Check that it runs daily at 10 AM UTC
4. Look for log messages like:
   - `Starting verification reminder job...`
   - `Found X unverified signatures to remind`
   - `Reminder sent to user@example.com`

### Check Email Delivery

1. Go to **Resend Dashboard** (https://resend.com/emails)
2. Look for emails with subject: "Reminder: Verify your signature on the rebuild letter"
3. Check delivery status

---

## Part 5: What Changed

### Verification Expiry
- **Before**: 48 hours
- **After**: 7 days
- Users now have a full week to verify their signature

### Reminder Emails
- Automatically sent 24 hours after signing (if not verified)
- Only sent once per user (tracked via `reminder_sent_at`)
- Runs daily at 10 AM UTC

### Database Schema
```
signatures table:
├── country (TEXT) - new field
├── reminder_sent_at (TIMESTAMP) - tracks when reminder was sent
└── display_order (INTEGER) - for custom ordering of co-creators
```

### Form Changes
- New required field: "Where are you based?"
- Dropdown with all countries
- Validated on client and server side

---

## Troubleshooting

### Cron job not running
- Check that `CRON_SECRET` environment variable is set
- Verify cron jobs are enabled in Vercel dashboard
- Check Vercel logs for errors

### Reminder emails not sending
- Check Resend dashboard for delivery errors
- Verify `RESEND_API_KEY` is set correctly
- Check database: `SELECT * FROM signatures WHERE reminder_sent_at IS NOT NULL;`

### Country field not showing
- Clear browser cache
- Check that `/countries.js` exists
- Verify JavaScript console for errors

### Database errors
- Ensure migrations were run successfully
- Check Neon dashboard for connection issues
- Verify SQL syntax in migration queries

---

## Next Steps

1. ✅ Run database migration
2. ✅ Add CRON_SECRET to Vercel
3. ✅ Deploy changes
4. ✅ Test country field
5. ✅ Test reminder system
6. ✅ Monitor cron logs
7. ✅ Check email delivery

Done! Your verification system is now set up with 7-day expiry and automated reminders. 🎉
