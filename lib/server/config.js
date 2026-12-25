// Settings read from the environment (Next.js loads .env / .env.local automatically).
import path from 'node:path';

const root = process.cwd();
export const config = {
  siteRoot: path.join(/*turbopackIgnore: true*/ root, 'public'),          // js/data.js is read from here to fill a new database
  dataDir: path.resolve(/*turbopackIgnore: true*/ root, process.env.DATA_DIR || 'data'),
  adminEmail: (process.env.ADMIN_EMAIL || '').trim().toLowerCase(),
  adminPassword: process.env.ADMIN_PASSWORD || '',
  // set to true behind HTTPS so cookies are marked Secure
  secureCookies: process.env.SECURE_COOKIES === 'true',
  sessionDays: Number(process.env.SESSION_DAYS || 30),
  razorpayKeyId: (process.env.RAZOR_API_KEY || process.env.RAZORPAY_KEY_ID || process.env.TEST_API_KEY || '').trim(),
  razorpayKeySecret: (process.env.RAZOR_SECRET_KEY || process.env.RAZORPAY_KEY_SECRET || process.env.TEST_SECRET_KEY || '').trim()
};
