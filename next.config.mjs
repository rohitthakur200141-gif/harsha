/** @type {import('next').NextConfig} */
const SECURITY = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' }
];
export default {
  reactStrictMode: true,
  poweredByHeader: false,
  async headers() {
    return [
      { source: '/:path*', headers: SECURITY },
      // the storefront scripts and styles: always check for a newer copy, so edits show on a normal refresh
      { source: '/(js|css|admin)/:path*', headers: [{ key: 'Cache-Control', value: 'no-cache' }] }
    ];
  }
};
