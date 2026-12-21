// The shop: one page with a hash router (#/shop, #/product/…, #/build, #/checkout …) run by public/js/app.js.
import { storefrontHtml } from '@/lib/shell/index.js';

export const dynamic = 'force-static';

const ICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%23faf3e7'/%3E%3Cpath d='M32 50 14 32a10 10 0 0 1 18-12 10 10 0 0 1 18 12Z' fill='none' stroke='%23b39760' stroke-width='4'/%3E%3C/svg%3E";

export const metadata = {
  title: 'Handpicked by Harsha — Jewellery, hampers & thoughtful gifts',
  description: 'Jewellery, fragrance and handpicked gift hampers for every person and every occasion. Build your own gift box, add a note, and we wrap it with a little extra love.',
  icons: { icon: ICON },
  openGraph: {
    title: 'Handpicked by Harsha — A little something, a lot of love',
    description: 'Jewellery, fragrance and handpicked gift hampers. Build your own gift box.',
    images: ['https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=1200&h=630&fit=crop&q=75'],
    type: 'website'
  }
};

export default function Shop() {
  return (
    <>
      <link rel="stylesheet" precedence="default" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400;1,500&family=DM+Sans:wght@400;500;600;700&family=Allura&display=swap" />
      <link rel="stylesheet" precedence="default" href="/css/style.css?v=next1" />
      <div id="shell" style={{ display: 'contents' }} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: storefrontHtml() }} />
    </>
  );
}
