#!/usr/bin/env node
'use strict';

try { require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') }); } catch {}

const { getSuspicionScore, getModerationStatus } = require('../api/lib/validate-name');

function getDb() {
  const { neon } = require('@neondatabase/serverless');
  if (!process.env.DATABASE_URL) {
    console.error('DATABASE_URL not set. Add it to .env or export it.');
    process.exit(1);
  }
  return neon(process.env.DATABASE_URL);
}

const [,, command, ...args] = process.argv;

async function list() {
  const sql = getDb();
  const rows = await sql`
    SELECT id, name, email, moderation_status, created_at, verified_at
    FROM signatures
    WHERE moderation_status = 'pending_review'
    ORDER BY created_at DESC
  `;

  if (rows.length === 0) {
    console.log('No signatures pending review.');
    return;
  }

  console.log(`\n${rows.length} signature(s) pending review:\n`);
  console.log('ID'.padEnd(20) + 'Name'.padEnd(30) + 'Email'.padEnd(35) + 'Verified'.padEnd(12) + 'Created');
  console.log('-'.repeat(110));

  for (const row of rows) {
    const verified = row.verified_at ? 'Yes' : 'No';
    console.log(
      row.id.padEnd(20) +
      (row.name || '').padEnd(30) +
      (row.email || '').padEnd(35) +
      verified.padEnd(12) +
      row.created_at
    );
  }
  console.log();
}

async function approve(id) {
  if (!id) {
    console.error('Usage: node scripts/moderate.js approve <id>');
    process.exit(1);
  }

  const sql = getDb();
  const result = await sql`
    UPDATE signatures
    SET moderation_status = 'approved'
    WHERE id = ${id}
    RETURNING id, name, moderation_status
  `;

  if (!result[0]) {
    console.error(`Signature ${id} not found.`);
    process.exit(1);
  }

  console.log(`Approved: ${result[0].name} (${result[0].id})`);
}

async function reject(id) {
  if (!id) {
    console.error('Usage: node scripts/moderate.js reject <id>');
    process.exit(1);
  }

  const sql = getDb();
  const result = await sql`
    UPDATE signatures
    SET moderation_status = 'rejected'
    WHERE id = ${id}
    RETURNING id, name, moderation_status
  `;

  if (!result[0]) {
    console.error(`Signature ${id} not found.`);
    process.exit(1);
  }

  console.log(`Rejected: ${result[0].name} (${result[0].id})`);
}

function score(name) {
  if (!name) {
    console.error('Usage: node scripts/moderate.js score "Some Name"');
    process.exit(1);
  }

  const { score: s, signals } = getSuspicionScore(name);
  const { status } = getModerationStatus(name);

  console.log(`\nName:    "${name}"`);
  console.log(`Score:   ${s}`);
  console.log(`Status:  ${status}`);
  console.log(`Signals: ${signals.length ? signals.join(', ') : '(none)'}`);
  console.log();
}

async function main() {
  switch (command) {
    case 'list':
      await list();
      break;
    case 'approve':
      await approve(args[0]);
      break;
    case 'reject':
      await reject(args[0]);
      break;
    case 'score':
      score(args.join(' '));
      break;
    default:
      console.log(`
Usage:
  node scripts/moderate.js list              List pending signatures
  node scripts/moderate.js approve <id>      Approve a signature
  node scripts/moderate.js reject <id>       Reject a signature
  node scripts/moderate.js score "name"      Check suspicion score for a name
`);
  }
}

main().catch(err => {
  console.error('Error:', err.message);
  process.exit(1);
});
