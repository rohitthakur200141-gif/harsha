// The storefront and dashboard markup. Their scripts (public/js/app.js, public/admin/admin.js) take over this
// markup in the browser, so React renders it once as-is and never touches it again.
import { readFileSync } from 'node:fs';
import path from 'node:path';

const read = name => readFileSync(path.join(process.cwd(), 'lib', 'shell', name), 'utf8');
export const storefrontHtml = () => read('storefront.html');
export const adminHtml = () => read('admin.html');
