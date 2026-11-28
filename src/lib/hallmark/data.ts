export interface ThemeIndexItem {
  name: string;
  slug: string;
  genre: 'editorial' | 'modern-minimal' | 'atmospheric' | 'playful';
  posture: string;
  paper: {
    band: 'light' | 'mid' | 'dark';
    L: number;
    hue: number;
  };
  display: {
    class: string;
    face: string;
  };
  accent: {
    band: string;
    hue: number;
  };
  keywords: string[];
  material: string;
  file: string;
  photo: string;
  pictured: string;
  picture: string;
}

export interface MadeShowcaseItem {
  slug: string;
  title: string;
  themeLabel: string;
  category: string;
  previewImage: string;
  href: string;
}

export const COMPARISON_PAIRS = [
  {
    id: 'closewise',
    title: 'Closewise — Bank Reconciliation',
    prompt: 'Build a landing page for Closewise, automated daily bank reconciliation for multi-entity finance teams.',
    theme: 'dusk',
    themeName: 'Dusk',
    bareImage: '/assets/cmp/closewise-bare-full.webp',
    hallmarkImage: '/assets/cmp/closewise-hallmark-full.webp',
    thumb: '/assets/cmp/closewise-thumb.webp',
  },
  {
    id: 'relay',
    title: 'Relay — Webhook Delivery API',
    prompt: 'Build a landing page for Relay, a reliable webhook delivery & replay API for engineering teams.',
    theme: 'cobalt',
    themeName: 'Cobalt',
    bareImage: '/assets/cmp/relay-bare-full.webp',
    hallmarkImage: '/assets/cmp/relay-hallmark-full.webp',
    thumb: '/assets/cmp/relay-thumb.webp',
  },
  {
    id: 'fieldbook',
    title: 'Fieldbook — Farm Records',
    prompt: 'Build a landing page for Fieldbook, spray logs and field records built for working farms.',
    theme: 'furrow',
    themeName: 'Furrow',
    bareImage: '/assets/cmp/fieldbook-bare-full.webp',
    hallmarkImage: '/assets/cmp/fieldbook-hallmark-full.webp',
    thumb: '/assets/cmp/fieldbook-thumb.webp',
  },
];

export const MADE_SHOWCASE: MadeShowcaseItem[] = [
  {
    slug: 'atelier-architect',
    title: 'Studio Kessel — Residential Architecture',
    themeLabel: 'Atelier',
    category: 'Portfolio & Inquiry',
    previewImage: '/assets/ex/atelier-architect.webp',
    href: '/made/atelier-architect/',
  },
  {
    slug: 'cobalt-database-client',
    title: 'Quarrel — Postgres Desktop Client',
    themeLabel: 'Cobalt',
    category: 'Developer Tool',
    previewImage: '/assets/ex/cobalt-database-client.webp',
    href: '/made/cobalt-database-client/',
  },
  {
    slug: 'kiln-pottery-school',
    title: 'Vesterbro Wheelhouse — Pottery Classes',
    themeLabel: 'Kiln',
    category: 'Local Studio & Booking',
    previewImage: '/assets/ex/kiln-pottery-school.webp',
    href: '/made/kiln-pottery-school/',
  },
  {
    slug: 'darkroom-photographer',
    title: 'Maren Lindqvist — Editorial Portraiture',
    themeLabel: 'Darkroom',
    category: 'Photography Monograph',
    previewImage: '/assets/ex/darkroom-photographer.webp',
    href: '/made/darkroom-photographer/',
  },
  {
    slug: 'midnight-jazz-club',
    title: 'Downstairs at Nine — Late Jazz Room',
    themeLabel: 'Midnight',
    category: 'Venue & Tickets',
    previewImage: '/assets/ex/midnight-jazz-club.webp',
    href: '/made/midnight-jazz-club/',
  },
  {
    slug: 'hedgerow-dog-walking',
    title: 'Bracken & Lead — Pack Walks',
    themeLabel: 'Hedgerow',
    category: 'Local Service',
    previewImage: '/assets/ex/hedgerow-dog-walking.webp',
    href: '/made/hedgerow-dog-walking/',
  },
  {
    slug: 'custom-ramen-counter',
    title: 'Menya Hachi — 12-Seat Broth Counter',
    themeLabel: 'Custom',
    category: 'Hospitality',
    previewImage: '/assets/ex/custom-ramen-counter.webp',
    href: '/made/custom-ramen-counter/',
  },
  {
    slug: 'ribbon-meditation-app',
    title: 'Lull — Quiet Breath & Sleep Timer',
    themeLabel: 'Ribbon',
    category: 'Consumer App',
    previewImage: '/assets/ex/ribbon-meditation-app.webp',
    href: '/made/ribbon-meditation-app/',
  },
];
