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
  stackShapes: string[];
}

export const roles: Role[] = [
  {
    slug: 'intuji',
    company: 'intuji',
    timeline: [
      { title: 'senior software engineer', dates: 'jul 2026 – now' },
      { title: 'software engineer, backend & ai', dates: 'mar 2025 – jul 2026' },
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
    stackShapes: ['laravel', 'postgresql', 'node', 'nest.js', 'supabase', 'next.js', 'react'],
  },
  {
    slug: 'nescafe-dolce-gusto',
    company: 'nescafé dolce gusto thailand',
    title: 'full-stack developer',
    dates: 'apr – jun 2026 · freelance',
    bullets: [
      'helped build <a href="https://www.dolce-gusto.co.th/en">dolce-gusto.co.th</a>, a headless shopify store. four of us, nine weeks, a fixed launch date. it launched on the date.',
      'i built the promotions engine: buy-x-get-y, stacked discounts, once-per-customer rules, with cart totals reconciled against the payment charge.',
      'also the subscription builder, member pages, flash sales, and the thai and english versions.',
    ],
    stack: 'next.js · react · typescript · shopify · prisma · postgresql',
    logo: 'coffee',
    stackShapes: ['next.js', 'react', 'typescript', 'shopify', 'prisma'],
  },
  {
    slug: '108-capital',
    company: '108 capital',
    title: 'software developer',
    dates: 'nov 2023 – may 2024',
    bullets: [
      'the firm ran many wallets, and many people needed to use them. sharing private keys would have put the funds at risk.',
      'i built one place to hold the keys and manage who can use which wallet, and a browser extension people sign in to. defi apps see it as an ordinary wallet.',
      'also apis over on-chain data, and research dashboards.',
    ],
    stack: 'react · next.js',
    logo: '108 capital',
    stackShapes: ['react', 'next.js'],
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
    stackShapes: [],
  },
  {
    slug: 'hostman',
    company: 'hostman',
    title: 'social media marketer',
    dates: '2019 – 2020',
    bullets: ['brought in the first 120+ users in four months, from reddit.'],
    logo: 'hostman',
    stackShapes: [],
  },
];
