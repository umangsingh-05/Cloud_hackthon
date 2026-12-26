import fs from 'node:fs';
import path from 'node:path';
import { neon } from '@neondatabase/serverless';

const databaseUrl = process.env.DATABASE_URL?.trim();
if (!databaseUrl) {
  console.error('Missing DATABASE_URL environment variable.');
  process.exit(1);
}

const schemaPath = path.resolve(process.cwd(), 'db/schema.sql');
const rawSchema = fs.readFileSync(schemaPath, 'utf8');

const statements = rawSchema
  .split(';')
  .map((chunk) =>
    chunk
      .split('\n')
      .filter((line) => !line.trim().startsWith('--'))
      .join('\n')
      .trim()
  )
  .filter(Boolean);

const sql = neon(databaseUrl);

async function main() {
  for (const stmt of statements) {
    await sql.query(stmt);
  }
  const tables = await sql.query(
    "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'scenarios'"
  );
  console.log('Schema applied successfully. Verified table:', tables);
}

main().catch((err) => {
  console.error('Failed to apply schema:', err?.message ?? err);
  process.exit(1);
});
