// One-time start-up work, done on the first API request: fill a new database and make sure an owner account exists.
import { seedIfEmpty } from './db.js';
import { ensureAdmin } from './auth.js';

export function boot() {
  const G = globalThis;
  if (G.__hbhBooted) return;
  G.__hbhBooted = true;
  if (seedIfEmpty()) console.log('  Database created and filled from public/js/data.js  (data/harsha.db)');
  const admin = ensureAdmin();
  if (admin?.password) {
    console.log('\n  Owner dashboard sign-in (shown once — set ADMIN_EMAIL / ADMIN_PASSWORD in .env.local to choose your own):');
    console.log(`    email:    ${admin.email}`);
    console.log(`    password: ${admin.password}\n`);
  }
}
