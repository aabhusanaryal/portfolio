import { defineConfig } from 'astro/config';

// PUBLIC_SITE_URL is the production origin (canonical URLs, Open Graph). Set it in .env / Vercel.
export default defineConfig({
  site: process.env.PUBLIC_SITE_URL || 'http://localhost:4321',
  trailingSlash: 'never',
  build: { format: 'file' },
});
