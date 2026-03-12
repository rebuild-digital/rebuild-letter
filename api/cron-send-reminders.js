/**
 * Cron job: Send verification reminder emails
 * Runs daily to remind unverified users to verify their signature
 *
 * Vercel Cron setup required in vercel.json
 */

const { sendVerificationReminder } = require('./lib/email');
const { sql } = require('@vercel/postgres');

module.exports = async function handler(req, res) {
  // Verify this is called by Vercel Cron (security check)
  const authHeader = req.headers.authorization;
  const expectedToken = `Bearer ${process.env.CRON_SECRET}`;

  if (authHeader !== expectedToken) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    console.log('Starting verification reminder job...');

    // Find unverified signatures created 24+ hours ago that haven't received a reminder
    const signatures = await sql`
      SELECT id, name, email, verification_token, created_at
      FROM signatures
      WHERE verified_at IS NULL
        AND reminder_sent_at IS NULL
        AND created_at < NOW() - INTERVAL '24 hours'
        AND created_at > NOW() - INTERVAL '7 days'
      LIMIT 100
    `;

    console.log(`Found ${signatures.rows.length} unverified signatures to remind`);

    let successCount = 0;
    let errorCount = 0;

    for (const sig of signatures.rows) {
      try {
        // Send reminder email
        await sendVerificationReminder(sig.name, sig.email, sig.verification_token);

        // Mark reminder as sent
        await sql`
          UPDATE signatures
          SET reminder_sent_at = NOW()
          WHERE id = ${sig.id}
        `;

        successCount++;
        console.log(`Reminder sent to ${sig.email}`);
      } catch (err) {
        errorCount++;
        console.error(`Failed to send reminder to ${sig.email}:`, err.message);
      }
    }

    return res.json({
      success: true,
      total: signatures.rows.length,
      sent: successCount,
      failed: errorCount,
      message: `Sent ${successCount} reminder emails`,
    });

  } catch (err) {
    console.error('Reminder job error:', err);
    return res.status(500).json({
      error: 'Failed to process reminders',
      message: err.message
    });
  }
};
