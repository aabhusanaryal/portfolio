// Prints cv/cv.html to public/cv.pdf (and public/cv.png for the desktop's pdf reader) with headless Chrome.
// The contact email comes from PUBLIC_CONTACT_EMAIL (env or .env); nothing personal is stored in the source.
import { readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const envFile = join(root, '.env');
const env = { ...(existsSync(envFile) ? Object.fromEntries(readFileSync(envFile, 'utf8').split('\n').filter((l) => /^\s*[A-Z_]+=/.test(l)).map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; })) : {}), ...process.env };
const email = env.PUBLIC_CONTACT_EMAIL;
if (!email) { console.error('PUBLIC_CONTACT_EMAIL is not set'); process.exit(1); }

const chrome = env.CHROME_PATH || ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);
if (!chrome) { console.error('Chrome not found; set CHROME_PATH'); process.exit(1); }

const src = join(root, 'cv', 'cv.html'), tmp = join(root, 'cv', '.cv.build.html'), out = join(root, 'public', 'cv.pdf'), png = join(root, 'public', 'cv.png');
writeFileSync(tmp, readFileSync(src, 'utf8').replaceAll('{{EMAIL}}', email));
try {
  execFileSync(chrome, ['--headless=new', '--disable-gpu', '--no-pdf-header-footer', '--run-all-compositor-stages-before-draw', '--virtual-time-budget=3000', `--print-to-pdf=${out}`, `file://${tmp}`], { stdio: 'ignore' });
  // the desktop's pdf reader shows the page as a picture: A4 at 96 dpi, drawn at 2x
  execFileSync(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=2', '--window-size=794,1123', '--virtual-time-budget=3000', `--screenshot=${png}`, `file://${tmp}`], { stdio: 'ignore' });
} finally { rmSync(tmp, { force: true }); }
console.log('wrote', out, 'and', png);
