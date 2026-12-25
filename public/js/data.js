/* ------------------------------------------------------------------
   Handpicked by Harsha — store data
   Edit this file to change products, prices, photos, offers and contact details.
   Photos: Unsplash photo ids (free to use, unsplash.com/license).
   Videos: Mixkit free stock videos (mixkit.co/license).
   To use your own photo, put the file in /assets and write its path instead,
   e.g. img: 'assets/my-necklace.jpg'
   ------------------------------------------------------------------ */

window.STORE = {
  name: 'Handpicked by Harsha',
  // WhatsApp number with country code, digits only, e.g. '919876543210'.
  // Left empty, orders open WhatsApp's "choose a chat" screen instead.
  whatsapp: '',
  instagram: '',            // e.g. 'https://instagram.com/handpickedbyharsha'
  email: '',
  legalName: '',            // business name shown in the Terms, e.g. 'Handpicked by Harsha'
  address: '',              // business address shown on the policy pages
  // Google sign-in: paste your OAuth Client ID from Google Cloud Console (see README),
  // e.g. '1234567890-abc123.apps.googleusercontent.com'. Left empty, customers sign in with email.
  googleClientId: '',                // e.g. 'hello@handpickedbyharsha.in'
  freeShippingAt: 1000,
  shippingFee: 100,
  freeGiftAt: 1499,
  freeGiftId: 'satin-set',
  giftWrapFee: 49,
  tiers: [
    { qty: 3, off: 10, label: 'Buy 3, get 10% off' },
    { qty: 2, off: 5, label: 'Buy 2, get 5% off' }
  ],
  coupons: {
    WELCOME10: { type: 'pct', value: 10, min: 0, note: '10% off your first order' },
    SMILE15: { type: 'pct', value: 15, min: 1499, note: '15% off above ₹1,499, unwrapped from the gift box' },
    LOVE200: { type: 'flat', value: 200, min: 1999, note: '₹200 off above ₹1,999' }
  }
};

/* Page photos (Unsplash ids) */
window.PHOTOS = {
  hero: 'photo-1515562141207-7a88fb7ce338',
  heroAlt: 'photo-1592903297149-37fb25202dfa',
  arrives: 'photo-1592903297149-37fb25202dfa',
  story1: 'photo-1575384043001-f37f48835528',
  story2: 'photo-1625552186152-668cd2f0b707',
  corporate: 'photo-1608755727748-dfa2e44f255b',
  mehendi: 'photo-1621801306185-8c0ccf9c8eb8',
  welcome: 'photo-1592903297149-37fb25202dfa',
  mega: 'photo-1769286145156-70a40fff80ec',
  closing: 'photo-1713496736683-ffb12c754c27'
};

/* Looping videos ("living GIFs") */
window.VIDEOS = {
  unbox: { src: 'https://assets.mixkit.co/videos/51649/51649-720.mp4', title: 'The moment they open it', link: '#/shop?cat=jewellery' },
  couple: { src: 'https://assets.mixkit.co/videos/46278/46278-720.mp4', title: 'A gift, a smile, a forever', link: '#/shop?for=wife' },
  giving: { src: 'https://assets.mixkit.co/videos/14839/14839-720.mp4', title: 'A little something, handed over', link: '#/shop?cat=hampers' },
  ribbons: { src: 'https://assets.mixkit.co/active_storage/video_items/100621/1730161153/100621-video-720.mp4', title: 'Wrapped with a little extra love', link: '#/build' },
  bracelet: { src: 'https://assets.mixkit.co/videos/34611/34611-720.mp4', title: 'A little sparkle', link: '#/shop?cat=jewellery' },
  perfume: { src: 'https://assets.mixkit.co/videos/20766/20766-720.mp4', title: 'Beautiful memories', link: '#/shop?cat=perfume' },
  bride: { src: 'https://assets.mixkit.co/videos/5223/5223-720.mp4', title: 'For the yes', link: '#/shop?occ=wedding' },
  ring: { src: 'https://assets.mixkit.co/videos/51651/51651-720.mp4', title: 'Forever, in a little box', link: '#/shop?cat=jewellery' },
  diamond: { src: 'https://assets.mixkit.co/videos/20877/20877-720.mp4', title: 'Every angle tells a story', link: '#/shop?cat=jewellery' }
};

window.CATEGORIES = [
  { id: 'jewellery', name: 'Jewellery', line: 'Little treasures', img: 'photo-1786052337650-9e1c0dd01f5e' },
  { id: 'cosmetics', name: 'Makeup', line: 'A touch of pretty', img: 'photo-1773372238338-f26460145162' },
  { id: 'jewellery', name: 'Jewellery', line: 'Little treasures', img: 'photo-1786052337650-9e1c0dd01f5e' },
  { id: 'bags', name: 'Bags & wallets', line: 'Everyday lovely', img: 'photo-1691480150204-66dd1eb77391' },
  { id: 'build', name: 'Create your own', line: 'Build your own box', img: 'photo-1592903297149-37fb25202dfa', link: '#/build' },
  { id: 'hampers', name: 'Hampers', line: 'All wrapped in love', img: 'photo-1592903297149-37fb25202dfa' },
  { id: 'perfume', name: 'Perfumes & Fragrances', line: 'Beautiful memories', img: 'photo-1622618991746-fe6004db3a47' },
  { id: 'cosmetics', name: 'Cosmetics & Makeup', line: 'A touch of pretty', img: 'photo-1773372238338-f26460145162' },
  { id: 'accessories', name: 'Accessories', line: 'Finishing touches', img: 'photo-1788079961873-e1663ddf5ec0' },
  { id: 'soft-toys', name: 'Soft toys', line: 'Little cuddle friends', img: 'photo-1652501595862-1d06fe543544' },
  { id: 'candles', name: 'Candles', line: 'A warm little glow', img: 'photo-1612293905607-b003de9e54fb' },
  { id: 'add-ons', name: 'Cute add-ons', line: 'Cards, posies & boxes', img: 'photo-1786907516173-4528b9c70881' }
];

window.SUBCATEGORIES = {
  jewellery: [
    { name: 'Necklaces' },
    { name: 'Daily wear Chains' },
    { name: 'Rings' },
    { name: 'Earrings', children: ['Daily Wear Earrings', 'Western Earrings', 'Traditional Earrings', 'Party Wear Earrings'] },
    { name: 'Ear Cuffs' },
    { name: 'Mangalsutra', children: ['Long Mangalsutra', 'Short Mangalsutra'] },
    { name: 'Nath (Traditional Nose Rings)' },
    { name: 'Anklets' },
    { name: 'Bracelets and Kada' },
    { name: 'Bangles' },
    { name: 'Kamarbelts' },
    { name: 'Other Fashion Jewellery' },
    { name: 'Sari Pin' }
  ],
  cosmetics: [
    { name: 'Eye Makeup', children: ['Kajal', 'Eyeliners', 'Mascara', 'Eyeshadow Palettes', 'Eyebrow Pencil', 'Eye Makeup Essentials'] },
    { name: 'Lip Makeup', children: ['Lipsticks Matt', 'Liquid Lipsticks', 'Lip Gloss', 'Lip Liners', 'Lip Balm'] },
    { name: 'Face Makeup', children: ['Foundations', 'BB Cream', 'Strobe Cream', 'Compact Powders', 'Blush', 'Highlighters', 'Primers', 'Makeup Setting Sprays'] },
    { name: 'Nail Care & Nail Art', children: ['Nail Paints', 'Press-on Nails'] },
    { name: 'Skincare', children: ['Sunscreens', 'Face Creams', 'Moisturisers', 'Face Serums', 'Face Wash', 'Skincare Essentials', 'Moisturer'] }
  ],
  perfume: [
    { name: 'Perfumes' },
    { name: 'Deo' },
    { name: 'Body Wash' },
    { name: 'Mini Perfume Sets' }
  ]
};

window.RECIPIENTS = [
  { id: 'girlfriend', name: 'Girlfriend', img: 'photo-1768289222368-62cbdfe7d5f5' },
  { id: 'boyfriend', name: 'Boyfriend', img: 'photo-1728234167039-dba3cf55b479' },
  { id: 'wife', name: 'Wife', img: 'photo-1716504627981-22728cb2d2e2' },
  { id: 'husband', name: 'Husband', img: 'photo-1748950413337-5cfdb6b59321' },
  { id: 'sister', name: 'Sister', img: 'photo-1770838447151-05a876cdee3d' },
  { id: 'brother', name: 'Brother', img: 'photo-1649433658557-54cf58577c68' },
  { id: 'mother', name: 'Mother', img: 'photo-1547212371-eb5e6a4b590c' },
  { id: 'father', name: 'Father', img: 'photo-1769876363422-12dda0a1c47f' },
  { id: 'friend-f', name: 'Female friend', img: 'photo-1610189586156-6296fdaed6f1' },
  { id: 'friend-m', name: 'Male friend', img: 'photo-1600480881565-3ad8c5a4039a' },
  { id: 'kids', name: 'Kids', img: 'photo-1503454537195-1dcabb73ffb9' }
];

/* "Customise a hamper for…" tiles near the top of the homepage → open the gift builder for that person */
window.CUSTOMISE = [
  { id: 'her', name: 'For Her', line: 'For every woman you love', img: 'assets/people/bride.jpg', options: [
    { name: 'Girlfriend', for: 'girlfriend' }, { name: 'Wife', for: 'wife' }, { name: 'Best friend', for: 'friend-f' },
    { name: 'Female friend', for: 'friend-f' }, { name: 'Sister', for: 'sister' }, { name: 'Mother', for: 'mother' },
    { name: 'Bride', for: 'bride', occ: 'wedding' }, { name: 'Bridesmaid', for: 'bridesmaid', occ: 'wedding' }, { name: 'Myself', for: 'self' }
  ] },
  { id: 'him', name: 'For Him', line: 'For the men who matter', img: 'assets/people/groom.jpg', options: [
    { name: 'Boyfriend', for: 'boyfriend' }, { name: 'Husband', for: 'husband' }, { name: 'Best friend', for: 'friend-m' },
    { name: 'Male friend', for: 'friend-m' }, { name: 'Brother', for: 'brother' }, { name: 'Father', for: 'father' },
    { name: 'Groom', for: 'groom', occ: 'wedding' }, { name: 'Myself', for: 'self' }
  ] },
  { id: 'kids', name: 'Kids', line: 'Little joys for little ones', img: 'photo-1503454537195-1dcabb73ffb9', options: [
    { name: 'Daughter', for: 'kids' }, { name: 'Son', for: 'kids' }, { name: 'Niece', for: 'kids' }, { name: 'Nephew', for: 'kids' },
    { name: 'Baby', for: 'kids' }, { name: 'Little friend', for: 'kids' }
  ] },
  { id: 'couple', name: 'Couple', line: 'For two hearts together', img: 'assets/people/couple.jpg', options: [
    { name: 'Newlyweds', for: 'couple', occ: 'wedding' }, { name: 'Engaged couple', for: 'pair', occ: 'wedding' },
    { name: 'Anniversary', for: 'pair', occ: 'anniversary' }, { name: 'Parents', for: 'pair' }, { name: 'Friends who are a couple', for: 'pair' }
  ] },
  { id: 'corporate', name: 'Corporate', line: 'For teams and clients', img: 'photo-1608755727748-dfa2e44f255b', options: [
    { name: 'My team', for: 'team', occ: 'corporate' }, { name: 'Clients', for: 'corporate', occ: 'corporate' },
    { name: 'Boss / manager', for: 'corporate', occ: 'corporate' }, { name: 'Colleague', for: 'team', occ: 'corporate' },
    { name: 'Bulk & event orders', href: '#/corporate' }
  ] }
];

window.WEDDING = [
  { id: 'bride', name: 'For the bride', line: 'Her beautiful beginning', img: 'photo-1654764746225-e63f5e90facd' },
  { id: 'groom', name: 'For the groom', line: 'His next chapter', img: 'photo-1759906766080-82b785c61f51' },
  { id: 'bridesmaid', name: 'For the bridesmaid', line: 'The ones by her side', img: 'photo-1760461805241-dba33224ac20' }
];

window.OCCASIONS = [
  { id: 'birthday', name: 'Birthdays', line: 'Another lovely year', icon: '✧' },
  { id: 'wedding', name: 'Weddings & engagements', line: 'A beautiful beginning', icon: '♧' },
  { id: 'anniversary', name: 'Anniversaries', line: 'Still choosing you', icon: '♡' },
  { id: 'festive', name: 'Festive celebrations', line: 'Diwali, Rakhi & more', icon: '✺' },
  { id: 'just-because', name: 'Just because', line: 'No reason needed', icon: '❋' },
  { id: 'corporate', name: 'Corporate & team', line: 'Thank you, beautifully', icon: '◇' }
];

window.BUDGETS = [
  { id: 'u499', name: 'Under ₹499', max: 499 },
  { id: 'u999', name: 'Under ₹999', max: 999 },
  { id: 'u1499', name: 'Under ₹1,499', max: 1499 },
  { id: 'u2499', name: 'Under ₹2,499', max: 2499 },
  { id: 'premium', name: '₹2,500 & above', min: 2500 }
];

const HER = ['girlfriend', 'wife', 'sister', 'mother', 'friend-f', 'self'];
const HIM = ['boyfriend', 'husband', 'brother', 'father', 'friend-m', 'groom'];

/* img / alt: photo ids · for: who it suits · occ: occasions · badge: new | best | limited */
window.PRODUCTS = [
  // ---------- Jewellery ----------
  { id: 'pearl-pendant', name: 'The Pearl Pendant', cat: 'jewellery', sub: 'Necklaces', img: 'photo-1786052337650-9e1c0dd01f5e', alt: 'photo-1785744556873-bfa4e74ff7e0',
    price: 799, mrp: 999, badge: 'best', tag: 'The signature edit', stock: 14,
    for: [...HER, 'bride', 'bridesmaid'], occ: ['birthday', 'anniversary', 'just-because', 'festive'],
    desc: 'A single baroque pearl on a fine gold-tone chain. Quiet, glowing and easy to wear every day — the kind of piece she reaches for without thinking.',
    details: ['Freshwater-style baroque pearl', '18" gold-tone chain with 2" extender', 'Anti-tarnish coated, nickel free', 'Arrives in an ivory keepsake box'] },
  { id: 'pearl-strand', name: 'Classic Pearl Strand', cat: 'jewellery', sub: 'Necklaces', img: 'photo-1595345705177-ffe090eb0784', alt: 'photo-1654699991520-aaaf4dd2608b',
    price: 1299, mrp: 1699, badge: null, tag: 'Timeless', stock: 9,
    for: ['wife', 'mother', 'bride', 'sister'], occ: ['anniversary', 'wedding', 'festive'],
    desc: 'A full strand of evenly matched, softly lustrous pearls with a gold-tone clasp. Made to be worn for decades.',
    details: ['7–8 mm shell pearls', '17" length, box clasp', 'Hand-knotted between pearls', 'Velvet pouch + gift box'] },
  { id: 'heart-charm', name: 'Heart Charm Necklace', cat: 'jewellery', sub: 'Necklaces', img: 'photo-1761210875101-1273b9ae5600',
    price: 699, mrp: 899, badge: 'new', tag: 'Little love note', stock: 20,
    for: ['girlfriend', 'wife', 'sister', 'friend-f', 'kids', 'self'], occ: ['birthday', 'just-because'],
    desc: 'A polished gold-tone heart with tiny charm beads. Sweet, playful and made for everyday layering.',
    details: ['Gold-tone brass', '16" chain + 2" extender', 'Heart 1.6 cm', 'Gift boxed'] },
  { id: 'rose-solitaire', name: 'Rose Gold Solitaire Pendant', cat: 'jewellery', sub: 'Necklaces', img: 'photo-1763256614589-199db7a3bd51',
    price: 899, mrp: 1199, badge: null, tag: 'A little sparkle', stock: 11,
    for: ['girlfriend', 'wife', 'bride', 'bridesmaid'], occ: ['anniversary', 'wedding', 'birthday'],
    desc: 'A single clear stone floating on a whisper-thin rose gold chain. Minimal, luminous, unforgettable.',
    details: ['Cubic zirconia, 6 mm', 'Rose gold plated', '18" chain', 'Gift boxed'] },
  { id: 'pearl-studs', name: 'Pearl Stud Earrings', cat: 'jewellery', sub: 'Earrings', img: 'photo-1682822749969-61a63203c501', alt: 'photo-1763628212781-7d52844cf358',
    price: 549, mrp: 699, badge: 'best', tag: 'For your everyday', stock: 30,
    for: [...HER, 'bridesmaid'], occ: ['birthday', 'just-because', 'festive'],
    desc: 'Round pearls on gold-tone posts. The one pair of earrings that goes with absolutely everything.',
    details: ['8 mm pearls', 'Push-back closure', 'Hypoallergenic posts', 'Gift boxed'] },
  { id: 'pearl-drops', name: 'Seashell Pearl Drops', cat: 'jewellery', sub: 'Earrings', img: 'photo-1748679451184-97ddab571605', alt: 'photo-1623303179820-de8ec58b03dc',
    price: 649, mrp: 849, badge: 'new', tag: 'Ocean-kissed', stock: 12,
    for: ['girlfriend', 'wife', 'sister', 'friend-f', 'bridesmaid', 'self'], occ: ['birthday', 'wedding', 'just-because'],
    desc: 'Sculpted gold-tone drops finished with a lustrous pearl. Light enough for all day, pretty enough for every photo.',
    details: ['Length 3.5 cm', 'Push-back closure', 'Hypoallergenic', 'Gift boxed'] },
  { id: 'star-earrings', name: 'Starlight Earrings', cat: 'jewellery', sub: 'Earrings', img: 'photo-1583167616102-d8d4b7d02c6c',
    price: 599, mrp: 799, badge: null, tag: 'Playful shine', stock: 16,
    for: ['girlfriend', 'wife', 'sister', 'friend-f', 'kids', 'self'], occ: ['birthday', 'just-because'],
    desc: 'Star and diamond-shaped outlines in polished gold tone, finished with tiny pearls.',
    details: ['Gold-tone alloy', 'Hook closure', 'Lightweight', 'Gift boxed'] },
  { id: 'golden-curve', name: 'Golden Curve Bangle', cat: 'jewellery', sub: 'Bangles & bracelets', img: 'photo-1655707063092-5c4509de41b8', alt: 'photo-1740567177735-b3a751eb3891',
    price: 899, mrp: 1199, badge: null, tag: 'Stackable', stock: 18,
    for: [...HER], occ: ['birthday', 'anniversary', 'just-because'],
    desc: 'A smooth polished gold-tone bangle. Slips on easily and stacks beautifully with a watch.',
    details: ['Inner diameter 6.2 cm', 'Polished gold-tone finish', 'Anti-tarnish', 'Gift boxed'] },
  { id: 'bangle-stack', name: 'Festive Bangle Stack', cat: 'jewellery', sub: 'Bangles & bracelets', img: 'photo-1758995116383-f51775896add',
    price: 1199, mrp: 1499, badge: 'best', tag: 'Set of 6', stock: 8,
    for: ['wife', 'mother', 'sister', 'bride', 'bridesmaid'], occ: ['festive', 'wedding'],
    desc: 'Six ornate gold-tone bangles with fine engraving — made for Diwali, Karwa Chauth and every sangeet.',
    details: ['Set of 6', 'Sizes 2.4, 2.6, 2.8', 'Engraved finish', 'Velvet box'] },
  { id: 'kundan-bracelet', name: 'Kundan Gold Bracelet', cat: 'jewellery', sub: 'Bangles & bracelets', img: 'photo-1611598935678-c88dca238fce',
    price: 1499, mrp: 1999, badge: 'limited', tag: 'Heirloom feel', stock: 3,
    for: ['bride', 'wife', 'mother'], occ: ['wedding', 'festive', 'anniversary'],
    desc: 'Kundan stones set in a rich gold-tone bracelet with a ruby accent. A little bit of heirloom for her big day.',
    details: ['Kundan & ruby-red stones', 'Adjustable screw clasp', 'Gold-tone plated', 'Velvet box'] },
  { id: 'pearl-bracelet', name: 'Pearl & Gold Clasp Bracelet', cat: 'jewellery', sub: 'Bangles & bracelets', img: 'photo-1704957205218-d436eac4c607',
    price: 749, mrp: 999, badge: null, tag: 'Soft glow', stock: 15,
    for: [...HER, 'bridesmaid'], occ: ['birthday', 'wedding', 'just-because'],
    desc: 'A single row of pearls finished with a gold-tone clasp. Delicate on its own, lovely with bangles.',
    details: ['6 mm pearls', '7" with extender', 'Lobster clasp', 'Gift boxed'] },
  { id: 'promise-ring', name: 'The Promise Ring', cat: 'jewellery', sub: 'Rings', img: 'photo-1512163143273-bde0e3cc7407', alt: 'photo-1729751291840-3da5d4b56e6c',
    price: 1299, mrp: 1699, badge: 'best', tag: 'Say it with a ring', stock: 10,
    for: ['girlfriend', 'wife', 'bride'], occ: ['anniversary', 'wedding', 'just-because'],
    desc: 'A classic four-prong solitaire on a slim band, presented in a velvet ring box. Ready for the question.',
    details: ['AAA cubic zirconia, 7 mm', '925 sterling silver, rhodium plated', 'Sizes 5–9 (tell us on WhatsApp)', 'Velvet ring box'] },
  { id: 'stacking-rings', name: 'Stacking Ring Set', cat: 'jewellery', sub: 'Rings', img: 'photo-1684616289806-caa847f47f0e',
    price: 799, mrp: 999, badge: null, tag: 'Set of 3', stock: 12,
    for: ['girlfriend', 'wife', 'sister', 'friend-f', 'self'], occ: ['birthday', 'just-because'],
    desc: 'Three slim rings — plain, twisted and stone-set — to wear together or apart.',
    details: ['Set of 3', 'Gold-tone & silver-tone', 'Sizes 6, 7, 8', 'Gift pouch'] },

  // ---------- Perfume ----------
  { id: 'amber-bloom', name: 'Amber Bloom Eau de Parfum', cat: 'perfume', sub: '50 ml · for her', img: 'photo-1622618991746-fe6004db3a47', alt: 'photo-1784183972601-17a1b00ea05e',
    price: 1099, mrp: 1399, badge: 'best', tag: 'Beautiful memories', stock: 22,
    for: [...HER, 'team'], occ: ['birthday', 'anniversary', 'festive', 'just-because', 'corporate'],
    desc: 'Warm amber, soft vanilla and a whisper of white florals. A comforting, long-lasting scent that feels like a hug.',
    details: ['50 ml eau de parfum', 'Top: bergamot · Heart: jasmine · Base: amber, vanilla', 'Lasts 6–8 hours', 'Made in India'] },
  { id: 'white-musk', name: 'White Musk Eau de Parfum', cat: 'perfume', sub: '50 ml · unisex', img: 'photo-1760920250029-36af9369a0bb', alt: 'photo-1761659760494-32b921a2449f',
    price: 999, mrp: 1299, badge: null, tag: 'Clean & soft', stock: 17,
    for: [...HER, ...HIM, 'team'], occ: ['birthday', 'just-because', 'corporate'],
    desc: 'Fresh linen, white musk and a hint of pear. Clean, quiet and loved by everyone.',
    details: ['50 ml eau de parfum', 'Top: pear · Heart: iris · Base: white musk', 'Lasts 5–7 hours', 'Made in India'] },
  { id: 'midnight-oud', name: 'Midnight Oud Eau de Parfum', cat: 'perfume', sub: '50 ml · for him', img: 'photo-1774682060967-15d73fd5e1b5',
    price: 1299, mrp: 1599, badge: 'new', tag: 'Deep & woody', stock: 13,
    for: [...HIM, 'team'], occ: ['birthday', 'anniversary', 'festive', 'corporate'],
    desc: 'Smoky oud, cardamom and leather. A confident evening scent with real staying power.',
    details: ['50 ml eau de parfum', 'Top: cardamom · Heart: saffron · Base: oud, leather', 'Lasts 8–10 hours', 'Made in India'] },

  // ---------- Bags & wallets ----------
  { id: 'cognac-handbag', name: 'Cognac Leather Handbag', cat: 'bags', sub: 'Handbags', img: 'photo-1691480150204-66dd1eb77391', alt: 'photo-1691480250099-a63081ecfcb8',
    price: 1899, mrp: 2499, badge: 'limited', tag: 'Everyday lovely', stock: 4,
    for: ['wife', 'sister', 'mother', 'girlfriend', 'self'], occ: ['birthday', 'anniversary', 'festive'],
    desc: 'Structured vegan leather in a rich cognac shade with top handles and a detachable strap. Fits a tablet, a diary and everything in between.',
    details: ['Vegan leather', '30 × 22 × 12 cm', 'Detachable shoulder strap', 'Zip top, two inner pockets'] },
  { id: 'blush-mini', name: 'Blush Mini Bag', cat: 'bags', sub: 'Mini bags', img: 'photo-1681747685985-a401c271156c',
    price: 1299, mrp: 1699, badge: 'new', tag: 'Pretty in pink', stock: 9,
    for: ['girlfriend', 'wife', 'sister', 'friend-f', 'self'], occ: ['birthday', 'just-because'],
    desc: 'A soft blush mini bag with a gold-tone clasp — just big enough for a phone, keys and a lipstick.',
    details: ['Vegan leather', '19 × 13 × 7 cm', 'Crossbody strap', 'Magnetic clasp'] },
  { id: 'heritage-wallet', name: 'Heritage Leather Wallet', cat: 'bags', sub: 'Wallets · for him', img: 'photo-1624538000860-24716b9050f2', alt: 'photo-1620109176813-e91290f6c795',
    price: 799, mrp: 999, badge: 'best', tag: 'For him', stock: 25,
    for: [...HIM, 'team'], occ: ['birthday', 'anniversary', 'festive', 'corporate'],
    desc: 'A slim bifold in tan genuine leather that ages beautifully. Add his initials for a personal touch.',
    details: ['Genuine leather', '8 card slots, 2 note sections', 'RFID-safe lining', 'Free initials on request'] },

  // ---------- Cosmetics ----------
  { id: 'petal-lip-trio', name: 'Petal Lip Trio', cat: 'cosmetics', sub: 'Lipsticks', img: 'photo-1773372238338-f26460145162',
    price: 649, mrp: 849, badge: 'new', tag: 'A touch of pretty', stock: 19,
    for: ['girlfriend', 'sister', 'friend-f', 'wife', 'self'], occ: ['birthday', 'just-because', 'festive'],
    desc: 'Three satin lipsticks in Petal Nude, Rose Tea and Berry Kiss. One for every mood.',
    details: ['3 × 3.5 g', 'Satin finish', 'Cruelty free', 'Vitamin E enriched'] },
  { id: 'glow-compact', name: 'Golden Glow Compact', cat: 'cosmetics', sub: 'Highlighter', img: 'photo-1737015601064-9fa5d860ccb8',
    price: 549, mrp: 699, badge: null, tag: 'Lit from within', stock: 21,
    for: ['girlfriend', 'wife', 'sister', 'friend-f', 'bridesmaid', 'self'], occ: ['birthday', 'wedding', 'just-because'],
    desc: 'A finely milled champagne highlighter in a mirrored compact. A sweep on the cheekbones and you glow.',
    details: ['8 g', 'Shade: Champagne', 'Mirror inside', 'Cruelty free'] },
  { id: 'brush-set', name: 'Rose Brush Set', cat: 'cosmetics', sub: 'Tools', img: 'photo-1596462502278-27bfdc403348',
    price: 899, mrp: 1199, badge: null, tag: 'Soft as a petal', stock: 10,
    for: ['girlfriend', 'wife', 'sister', 'friend-f', 'bride', 'self'], occ: ['birthday', 'wedding'],
    desc: 'Seven ultra-soft synthetic brushes with rose-gold ferrules, from foundation to liner.',
    details: ['7 brushes', 'Vegan bristles', 'Rose-gold ferrules', 'Travel pouch'] },

  // ---------- Accessories ----------
  { id: 'satin-set', name: 'Gold Satin Scrunchie Set', cat: 'accessories', sub: 'Hair', img: 'photo-1788079961873-e1663ddf5ec0', alt: 'photo-1788079962935-56e2bbebaabb',
    price: 349, mrp: 449, badge: null, tag: 'Finishing touches', stock: 40,
    for: ['girlfriend', 'wife', 'sister', 'friend-f', 'bridesmaid', 'self', 'kids'], occ: ['birthday', 'just-because', 'wedding'],
    desc: 'Plump gold satin scrunchies — one plain, one with tiny sparkles. Gentle on hair, pretty in every photo.',
    details: ['Set of 2', 'Satin with soft elastic', 'No-crease hold', 'Free with orders above ₹1,499'] },

  // ---------- Soft toys ----------
  { id: 'olive-teddy', name: 'Olive the Teddy', cat: 'soft-toys', sub: 'Cuddle friends', img: 'photo-1652501595862-1d06fe543544',
    price: 699, mrp: 899, badge: 'best', tag: 'Little cuddle friend', stock: 14,
    for: ['girlfriend', 'wife', 'kids', 'sister', 'friend-f'], occ: ['birthday', 'just-because'],
    desc: 'A super-soft caramel teddy with an olive satin bow. Ready for hugs from day one.',
    details: ['Height 30 cm', 'Ultra-soft plush', 'Safe for ages 3+', 'Surface washable'] },
  { id: 'cocoa-bear', name: 'Cocoa Bear', cat: 'soft-toys', sub: 'Cuddle friends', img: 'photo-1556012018-50c5c0da73bf',
    price: 899, mrp: 1099, badge: null, tag: 'Big hugs', stock: 8,
    for: ['girlfriend', 'kids', 'wife'], occ: ['birthday', 'anniversary', 'just-because'],
    desc: 'A plush cocoa-brown bear with a red satin bow — Valentine’s, birthdays or just because.',
    details: ['Height 40 cm', 'Ultra-soft plush', 'Safe for ages 3+', 'Surface washable'] },
  { id: 'cloud-bunny', name: 'Cloud Bunny', cat: 'soft-toys', sub: 'Cuddle friends', img: 'photo-1652636347412-46f47856f540',
    price: 749, mrp: 949, badge: 'new', tag: 'Softest friend', stock: 11,
    for: ['kids', 'girlfriend', 'wife', 'sister'], occ: ['birthday', 'just-because'],
    desc: 'A cloud-soft ivory bunny with floppy ears. The softest thing you will hold today.',
    details: ['Height 32 cm', 'Ultra-soft plush', 'Safe for ages 0+', 'Machine washable (gentle)'] },

  // ---------- Candles ----------
  { id: 'amber-candle', name: 'Amber Glow Soy Candle', cat: 'candles', sub: 'Home', img: 'photo-1612293905607-b003de9e54fb',
    price: 499, mrp: 649, badge: null, tag: 'A warm little glow', stock: 24,
    for: [...HER, ...HIM, 'couple', 'team'], occ: ['festive', 'just-because', 'corporate', 'anniversary'],
    desc: 'Hand-poured soy wax in an amber glass jar, scented with sandalwood and vanilla.',
    details: ['200 g, 40-hour burn', 'Soy wax, cotton wick', 'Sandalwood & vanilla', 'Reusable jar'] },
  { id: 'calm-candle', name: 'Quiet Evenings Candle', cat: 'candles', sub: 'Home', img: 'photo-1758077223826-74f8ec22ebfd',
    price: 449, mrp: 599, badge: null, tag: 'Slow down', stock: 20,
    for: [...HER, 'couple', 'team'], occ: ['just-because', 'festive', 'corporate'],
    desc: 'Lavender, chamomile and cedar in a textured ceramic vessel. For slow evenings at home.',
    details: ['180 g, 35-hour burn', 'Soy wax, cotton wick', 'Lavender & cedar', 'Ceramic vessel'] },

  // ---------- Hampers ----------
  { id: 'pearl-promise-box', name: 'The Pearl Promise Box', cat: 'hampers', sub: 'Ready to gift', img: 'photo-1515562141207-7a88fb7ce338',
    price: 1799, mrp: 2199, badge: 'best', tag: 'Wrapped in love', stock: 7,
    for: ['girlfriend', 'wife', 'mother', 'bride'], occ: ['anniversary', 'wedding', 'birthday'],
    desc: 'A pearl necklace presented in a satin-lined box with a handwritten card. Simple, elegant, unforgettable.',
    includes: ['Pearl necklace with pendant', 'Satin-lined presentation box', 'Handwritten note card', 'Olive satin ribbon'] },
  { id: 'jewellery-symphony', name: 'The Jewellery Symphony', cat: 'hampers', sub: 'For her', img: 'photo-1592903297149-37fb25202dfa',
    price: 2299, mrp: 2799, badge: 'best', tag: 'For her',  stock: 6,
    for: ['girlfriend', 'wife', 'sister', 'mother', 'friend-f'], occ: ['birthday', 'anniversary', 'festive', 'just-because'],
    desc: 'Our most-loved jewellery hamper: a delicate necklace, matching earrings and a signature fragrance, wrapped in floral paper and satin.',
    includes: ['Pearl pendant necklace', 'Pearl stud earrings', 'Amber Bloom 50 ml', 'Floral wrap & note card'] },
  { id: 'gentlemans-edit', name: 'The Gentleman’s Edit', cat: 'hampers', sub: 'For him', img: 'photo-1608755727748-dfa2e44f255b',
    price: 1999, mrp: 2399, badge: null, tag: 'For him', stock: 9,
    for: [...HIM, 'team'], occ: ['birthday', 'anniversary', 'wedding', 'festive', 'corporate'],
    desc: 'A woody fragrance, a slim leather wallet and a scented candle, packed in a black box tied with jute.',
    includes: ['Midnight Oud 50 ml', 'Heritage leather wallet', 'Amber Glow candle', 'Black box & jute twine'] },
  { id: 'better-together', name: 'Better Together', cat: 'hampers', sub: 'For the couple', img: 'photo-1769286145156-70a40fff80ec',
    price: 3299, mrp: 3899, badge: null, tag: 'For the couple', stock: 5,
    for: ['couple', 'wife', 'husband'], occ: ['wedding', 'anniversary', 'festive'],
    desc: 'A woven basket filled for two: a candle, a keepsake journal, two fragrances and a card — tied with a satin bow.',
    includes: ['Woven gift basket', 'Amber Glow candle', 'Keepsake journal', 'Amber Bloom & White Musk minis', 'Satin bow & card'] },
  { id: 'her-wedding-morning', name: 'Her Wedding Morning', cat: 'hampers', sub: 'For the bride', img: 'photo-1625552186152-668cd2f0b707',
    price: 2999, mrp: 3599, badge: 'new', tag: 'For the bride', stock: 4,
    for: ['bride'], occ: ['wedding'],
    desc: 'Blush boxes with dried roses holding everything for the getting-ready hours: pearl earrings, a highlighter, a scrunchie and a note from her people.',
    includes: ['Pearl stud earrings', 'Golden Glow compact', 'Satin scrunchie', 'Dried rose bouquet', 'Two blush keepsake boxes'] },
  { id: 'celebration-crate', name: 'The Celebration Crate', cat: 'hampers', sub: 'Festive & big days', img: 'photo-1773450970959-cef81e9b1053',
    price: 3499, mrp: 4199, badge: 'limited', tag: 'Go big', stock: 3,
    for: ['couple', 'mother', 'father', 'team'], occ: ['festive', 'anniversary', 'corporate'],
    desc: 'A wooden crate overflowing with fresh flowers, gourmet treats, a candle and sparkling juice. For the celebrations that deserve a little more.',
    includes: ['Reusable wooden crate', 'Seasonal flowers', 'Gourmet treats', 'Sparkling juice', 'Soy candle'] },
  { id: 'birthday-wish', name: 'A Birthday Wish', cat: 'hampers', sub: 'Birthday joy', img: 'photo-1646182504823-a02b768e28b5',
    price: 1799, mrp: 2199, badge: 'best', tag: 'Birthday joy', stock: 12,
    for: ['girlfriend', 'sister', 'friend-f', 'wife', 'mother'], occ: ['birthday'],
    desc: 'A teddy, a scented candle, pearl earrings and a fragrance mist, wrapped in blush paper with a pink ribbon.',
    includes: ['Olive the Teddy', 'Amber Glow candle', 'Pearl stud earrings', 'Fragrance mist', 'Birthday card'] },
  { id: 'signature-keepsake', name: 'The Signature Keepsake', cat: 'hampers', sub: 'Luxe', img: 'photo-1759563871375-d5b140f6646e',
    price: 2699, mrp: 3199, badge: null, tag: 'Sealed with love', stock: 6,
    for: ['wife', 'bride', 'bridesmaid', 'mother'], occ: ['wedding', 'anniversary'],
    desc: 'A dove-grey rigid box sealed with wax: a pearl bracelet, a rose solitaire pendant and White Musk perfume inside.',
    includes: ['Pearl & gold clasp bracelet', 'Rose gold solitaire pendant', 'White Musk 50 ml', 'Wax-sealed rigid box'] },
  { id: 'blush-ribbon-box', name: 'The Blush Ribbon Box', cat: 'hampers', sub: 'Just because', img: 'photo-1513201099705-a9746e1e201f',
    price: 1299, mrp: 1599, badge: null, tag: 'Little & lovely', stock: 15,
    for: ['girlfriend', 'wife', 'sister', 'friend-f', 'mother'], occ: ['just-because', 'birthday'],
    desc: 'A kraft box with a pink ribbon holding a lip trio, a satin scrunchie set and a small candle.',
    includes: ['Petal Lip Trio', 'Gold satin scrunchie set', 'Mini candle', 'Kraft box & ribbon'] },

  // ---------- Add-ons ----------
  { id: 'wish-card', name: 'Handwritten Wishing Card', cat: 'add-ons', sub: 'Add-on', img: 'photo-1786907516173-4528b9c70881', price: 49, mrp: 79, tag: 'Cute add-on', for: [], occ: [], desc: 'Your message, handwritten by us on thick ivory card.', addon: true },
  { id: 'keepsake-upgrade', name: 'Signature Box Upgrade', cat: 'add-ons', sub: 'Add-on', img: 'photo-1545844568-98bb15133ec0', price: 149, mrp: 199, tag: 'Cute add-on', for: [], occ: [], desc: 'Upgrade to a rigid ivory box with a magnetic lid and satin ribbon.', addon: true },
  { id: 'babys-breath', name: 'Baby’s Breath Posy', cat: 'add-ons', sub: 'Add-on', img: 'photo-1648170037882-dbc37e0789e4', price: 199, mrp: 249, tag: 'Cute add-on', for: [], occ: [], desc: 'A small dried posy of baby’s breath tucked into the box.', addon: true },
  { id: 'polaroids', name: 'Mini Polaroid Prints (set of 6)', cat: 'add-ons', sub: 'Add-on', img: 'photo-1764072363099-01c9145a5371', price: 149, mrp: 199, tag: 'Cute add-on', for: [], occ: [], desc: 'Send us six photos on WhatsApp after ordering and we will print and tuck them in.', addon: true }
];

/* Reviews & Instagram reels come from the shop server (Dashboard → Reviews / Instagram reels).
   Without the server you can list reel links here: { kind: 'reel', code: 'C8xYz123abc', caption: '' } */
window.REELS = window.REELS || [];
window.REVIEWS = window.REVIEWS || { count: 0, average: 0, list: [] };

window.FAQS = [
  ['How do I place an order?', 'Add what you love to your bag and go to checkout. Your order is sent to us on WhatsApp, where we confirm stock, delivery date and payment (UPI, card link or cash on delivery).'],
  ['Can I choose what goes inside my hamper?', 'Yes. Use “Create your own” to pick the person, the occasion, your budget, the items and the packaging. We will put it together by hand.'],
  ['Do you add a personal message?', 'Every order can include a free gift note. You can also add a handwritten wishing card or mini polaroids from the cute add-ons.'],
  ['How long does delivery take?', 'Ready-to-gift items ship in 1–2 days. Delivery usually takes 2–4 days in metro cities and 4–7 days elsewhere. Check your pincode on any product page.'],
  ['What are the shipping charges?', 'Shipping is free above ₹799. Below that a flat ₹79 applies. Orders above ₹1,499 also get a free satin scrunchie set.'],
  ['Can I order gifts for a team or an event?', 'Yes — corporate, return gifts and wedding favours are welcome. Use the group gifting form and we will send a quote.'],
  ['What about returns?', 'Because gifts are packed to order, we accept returns only for damaged or wrong items reported within 48 hours of delivery with an unboxing video.']
];

/* Shop policies. {contact} is filled in from the store's WhatsApp / email / address in Admin → Settings.
   These are a sensible starting point for a small Indian gift shop — have them checked before launch. */
window.POLICIES_UPDATED = '8 December 2026';
window.POLICIES = [
  { id: 'shipping', name: 'Shipping Policy', short: 'Shipping', intro: 'How and when your gifts reach you.', sections: [
    ['Where we deliver', 'We deliver across India through trusted courier partners. You can check delivery to your pincode on any product page before you order.'],
    ['When your order ships', 'Ready-to-gift items are packed by hand and shipped within 1–2 working days after your order is confirmed. Custom hampers and personalised pieces can take 2–4 working days to put together — we will tell you the date when we confirm your order on WhatsApp.'],
    ['Delivery time', 'Once shipped, delivery usually takes 2–4 days in metro cities and 4–7 days elsewhere. Remote areas can take longer. Courier delays caused by weather, festivals or strikes are outside our control, but we will always help you follow up.'],
    ['Shipping charges', 'Shipping is free on orders of {freeShippingAt} and above. Below that a flat {shippingFee} is added at checkout. Group, corporate and international orders are quoted separately.'],
    ['Tracking', 'When your order ships we share the courier name and tracking number on WhatsApp. You can also follow your order from “My orders” in your account or from the link on your order page.'],
    ['Sending to someone else', 'You can send a gift straight to the person it is for. We never put a price or invoice inside a gift parcel. Please make sure the address and phone number are correct — we can’t be responsible for parcels lost because of a wrong address.'],
    ['Delayed or missing parcels', 'If your parcel hasn’t arrived within 10 days of shipping, message us and we will chase the courier and, if it is lost, send a replacement or a full refund.']
  ] },
  { id: 'returns', name: 'Returns & Refund Policy', short: 'Returns & refunds', intro: 'Because every gift is packed to order, here is how returns work.', sections: [
    ['Damaged, wrong or missing items', 'If anything arrives damaged, wrong or missing, tell us within 48 hours of delivery on WhatsApp with photos and an unboxing video. We will send a replacement or give a full refund — your choice.'],
    ['What we can’t take back', 'For hygiene and because they are made to order, we can’t accept returns on opened perfumes and cosmetics, earrings, personalised or engraved items, custom hampers, or food items — unless they arrived damaged or wrong.'],
    ['Change of mind', 'Because every gift is packed to order, we can’t take returns if you simply change your mind. If you are unsure about a piece, message us before ordering — we are happy to send more photos or a video.'],
    ['Cancelling an order', 'You can cancel for free any time before your order is packed — just message us. Once it has shipped it can’t be cancelled, but the return rules above still apply.'],
    ['How refunds are paid', 'Approved refunds are paid back the way you paid: UPI or bank transfer for UPI and cash-on-delivery orders, and back to your card for card payments. Refunds are sent within 5–7 working days of approval; your bank may take a few more days to show it.']
  ] },
  { id: 'privacy', name: 'Privacy Policy', short: 'Privacy', intro: 'What we collect, why, and how we look after it.', sections: [
    ['What we collect', 'When you order or make an account we collect your name, phone number, email, delivery address, and the gift recipient’s name, phone and address if you send a gift. We also keep your order history, wishlist and bag so you can pick up where you left off. If you sign in with Google we receive your name, email and profile picture from Google.'],
    ['Why we use it', 'Only to run the shop: to pack and deliver your orders, contact you on WhatsApp about them, keep your account working, and answer your questions. If you join our letter we send you occasional emails about new pieces — you can leave any time.'],
    ['Payments', 'We do not store card or bank details. Payments happen through UPI, a secure payment link from our payment provider, or cash on delivery.'],
    ['Who we share it with', 'Only with the courier who delivers your parcel and, when you pay online, the payment provider. We never sell or rent your details to anyone.'],
    ['Cookies', 'We use one small cookie to keep you signed in, and your browser’s storage to remember your bag and wishlist. We do not use advertising cookies.'],
    ['How long we keep it', 'We keep order records for as long as the law requires for tax and accounts. You can ask us to delete your account and personal details at any time; we will remove everything we are not legally required to keep.'],
    ['Your choices', 'You can see and update your details in “My account”, and ask us for a copy of your data or to delete it by messaging us.'],
    ['Keeping it safe', 'Passwords are stored scrambled (hashed) and are never visible to us. Only the shop owner can see order details.'],
    ['Grievance officer', 'Under India’s IT Rules, our grievance officer is Harsha. Contact: {contact}. We reply within 48 hours and resolve complaints within 30 days.']
  ] },
  { id: 'terms', name: 'Terms & Conditions', short: 'Terms', intro: 'The simple rules for shopping with us.', sections: [
    ['About us', 'This website is run by {legalName}{address}. By using the site or placing an order you agree to these terms.'],
    ['Products and photos', 'Every piece is chosen by hand, so small differences in colour, size or finish from the photos are normal and not a defect. Hampers may use a similar item of equal or higher value if something goes out of stock — we will always check with you first.'],
    ['Prices', 'All prices are in Indian rupees and include applicable taxes. Shipping, gift wrap and discounts are shown at checkout. If a price is shown wrongly by mistake, we will contact you before confirming the order.'],
    ['How an order is confirmed', 'Placing an order on the website sends it to us. The order is confirmed once we reply on WhatsApp confirming stock, delivery date and payment. We may decline an order — for example if an item has sold out — and will refund any amount already paid.'],
    ['Payment', 'You can pay by UPI, card or net-banking link, or cash on delivery where available. We may ask for advance payment for custom hampers, bulk or corporate orders.'],
    ['Offers and coupons', 'Coupons and offers can’t be exchanged for cash, can’t be combined unless stated, and may end without notice. We can cancel discounts used in a way that breaks their conditions.'],
    ['Your account', 'Please keep your password private. You are responsible for orders placed from your account. Tell us straight away if you think someone else has used it.'],
    ['Reviews and content', 'Reviews you send must be honest and your own. We may edit them for length or remove anything offensive. Photos, text and designs on this site belong to Handpicked by Harsha and can’t be copied without permission.'],
    ['Liability', 'We are responsible for delivering what you ordered in good condition. We are not responsible for delays caused by couriers or events outside our control, and our liability is limited to the value of your order.'],
    ['Disputes', 'These terms are governed by the laws of India. If something goes wrong, please talk to us first — most things are sorted with one message. Contact: {contact}.']
  ] }
];
