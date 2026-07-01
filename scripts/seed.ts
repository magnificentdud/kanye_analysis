/**
 * Import static Kanye dataset into SQLite.
 * Run: npm run seed
 */
import 'dotenv/config';
import { fullSync } from '../src/lib/sync';

async function main() {
  console.log('Importing curated Kanye dataset...');
  const result = await fullSync();
  console.log('Done:', result);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
