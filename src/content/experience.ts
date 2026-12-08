// /experience copy. Approved verbatim; do not rephrase (see IMPLEMENTATION.md section 5).
// Bullets are trusted HTML (only <a> is used). `logo` and `stack` name shapes in src/content/shapes.ts.

export interface Role {
  slug: string;            // /experience/<slug>
  company: string;
  title?: string;          // shown under the company; omitted when a timeline is given
  dates?: string;          // the muted date line above the heading
  timeline?: { title: string; dates: string }[];   // promotions, newest first
  bullets: string[];
  stack?: string;          // the "stack:" line
  logo: string;
  fieldText?: string;      // words the logo is drawn with: the company name and a few keywords
  stackShapes: string[];
}

export const roles: Role[] = [
  {
    slug: 'intuji',
    company: 'intuji',
    timeline: [
      { title: 'senior software engineer', dates: 'jul 2026 – now' },
      { title: 'software engineer', dates: 'mar 2025 – jul 2026' },
    ],
    bullets: [
      'i lead client projects from the first call to production.',
      'built an etl pipeline for australian healthcare data. it anonymises patients at the source, so 1.6m records reach dev and staging shaped like production and safe to use.',
      'full-stack on a b2b ordering platform for a major australian manufacturer: 1,600+ distributors, 6,000+ products, connected to their erp and freight systems.',
      'helped build intujios, the platform intuji runs itself on.',
      "built mcp servers that connect intuji's internal systems to ai assistants.",
    ],
    stack: 'laravel · postgresql · node · nest.js · supabase · next.js · react',
    logo: 'intuji',
    fieldText: 'intuji etl healthcare data b2b ordering erp intujios mcp servers',
    stackShapes: ['laravel', 'postgresql', 'node', 'nest.js', 'supabase', 'next.js', 'react'],
  },
  {
    slug: 'global-coffee-brand',
    company: 'a global coffee brand',
    title: 'full-stack developer',
    dates: 'apr – jun 2026 · freelance',
    bullets: [
      'helped build its online store in thailand. three of us, nine weeks, a fixed launch date. it launched on the date.',
      'the store is headless: shopify runs the catalogue, checkout and payments. a next.js storefront sits in front of it.',
      'i worked across both sides: storefront pages in react and typescript, and a small prisma and postgresql service behind them.',
    ],
    stack: 'next.js · react · typescript · shopify · prisma · postgresql',
    logo: 'coffee',
    fieldText: 'a global coffee brand thailand headless shopify storefront nine weeks',
    stackShapes: ['next.js', 'react', 'typescript', 'shopify', 'prisma'],
  },
  {
    slug: '108-capital',
    company: '108 capital',
    title: 'software developer',
    dates: 'nov 2023 – may 2024',
    bullets: [
      "built a central key manager for the firm's wallets. the private keys live in one place, and it controls who can sign with which wallet.",
      "built the browser extension that goes with it. people log in with their own credentials and sign transactions, and the key is never on their computer.",
      "to defi apps the extension looks like any other wallet. it works as a proxy for the keys.",
      "also built apis over on-chain data, and research dashboards.",
    ],
    stack: 'node · express · react · next.js',
    logo: '108 capital',
    fieldText: '108 capital defi fundamental analysis on-chain data key manager wallets',
    stackShapes: ['node', 'express', 'react', 'next.js'],
  },
  {
    slug: 'leapfrog',
    company: 'leapfrog technology',
    title: 'student partner',
    dates: 'mar – dec 2022',
    bullets: [
      'first cohort of a nine-month student partner program.',
      "led a tweet tracker for #60daysoflearning: a node scraper that followed participants' posts through the twitter api.",
      'our team won revampthon, the closing hackathon.',
    ],
    logo: 'leapfrog',
    fieldText: 'leapfrog technology student partner #60daysoflearning tweet tracker revampthon',
    stackShapes: [],
  },
  {
    slug: 'hostman',
    company: 'hostman',
    title: 'social media marketer',
    dates: '2019 – 2020',
    bullets: ['brought in the first 120+ users in four months, from reddit.'],
    logo: 'hostman',
    fieldText: 'hostman reddit first users growth',
    stackShapes: [],
  },
];
