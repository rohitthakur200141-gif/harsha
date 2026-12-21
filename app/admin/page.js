// The owner's dashboard: run by public/admin/admin.js, talking to /api/admin/*.
import { adminHtml } from '@/lib/shell/index.js';

export const dynamic = 'force-static';
export const metadata = { title: 'Dashboard · Handpicked by Harsha', robots: { index: false, follow: false } };

export default function Admin() {
  return (
    <>
      <link rel="stylesheet" precedence="default" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=DM+Sans:wght@400;500;600;700&family=Allura&display=swap" />
      <link rel="stylesheet" precedence="default" href="/admin/admin.css?v=next1" />
      <div id="shell" style={{ display: 'contents' }} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: adminHtml() }} />
    </>
  );
}
