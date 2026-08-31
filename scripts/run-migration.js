/**
 * Simple migration runner script
 * Usage: node scripts/run-migration.js migrations/add-display-order.sql
 */

try { require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') }); } catch {}

const { neon } = require('@neondatabase/serverless');
const fs = require('fs');
const path = require('path');

async function runMigration(sqlFilePath) {
  // Check if DATABASE_URL is set
  if (!process.env.DATABASE_URL) {
    console.error('❌ Error: DATABASE_URL environment variable not set');
    console.log('Set it in your .env file or run: export DATABASE_URL="postgres://..."');
    process.exit(1);
  }

  // Initialize database client
  const sql = neon(process.env.DATABASE_URL);

  // Read SQL file
  const fullPath = path.join(process.cwd(), sqlFilePath);

  if (!fs.existsSync(fullPath)) {
    console.error(`❌ Error: Migration file not found: ${fullPath}`);
    process.exit(1);
  }

  const sqlContent = fs.readFileSync(fullPath, 'utf8');

  // Remove comments and split into individual statements
  const statements = sqlContent
    .split('\n')
    .filter(line => !line.trim().startsWith('--') && line.trim().length > 0)
    .join('\n')
    .split(';')
    .map(s => s.trim())
    .filter(s => s.length > 0);

  console.log(`📄 Running migration: ${sqlFilePath}`);
  console.log(`📊 Found ${statements.length} SQL statements\n`);

  try {
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      console.log(`⏳ Executing statement ${i + 1}/${statements.length}...`);
      console.log(`   ${statement.substring(0, 60)}${statement.length > 60 ? '...' : ''}`);

      await sql(statement);

      console.log(`✅ Statement ${i + 1} completed\n`);
    }

    console.log('🎉 Migration completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error.message);
    console.error('\nFull error:', error);
    process.exit(1);
  }
}

// Get migration file path from command line argument
const migrationFile = process.argv[2];

if (!migrationFile) {
  console.error('Usage: node scripts/run-migration.js <path-to-sql-file>');
  console.error('Example: node scripts/run-migration.js migrations/add-display-order.sql');
  process.exit(1);
}

runMigration(migrationFile);
