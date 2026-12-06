// Fetches public GitHub contribution calendars, one JSON per user.
// Runs at build time (no token needed): node scripts/fetch-contributions.ts [user ...]
// Writes one file per user: src/data/contributions/<user>.json
// The calendar HTML marks each day as <td data-date data-level id="contribution-day-component-W-D">,
// with the count in a matching <tool-tip for="...">N contributions on ...</tool-tip>.
import { writeFile, mkdir } from 'node:fs/promises';

export interface CommitDay {
  date: string;      // YYYY-MM-DD
  count: number;
  level: number;     // GitHub's 0..4 intensity bucket
  week: number;      // column, 0 = oldest
  weekday: number;   // row, 0 = Sunday
}

export interface Contributions {
  user: string;
  fetchedAt: string;
  total: number;
  days: CommitDay[];
}

const users = process.argv.slice(2).length ? process.argv.slice(2) : ['aabhusanaryal', 'intuji-aabhusan'];

for (const user of users) {

const res = await fetch(`https://github.com/users/${user}/contributions`, {
  headers: { 'User-Agent': 'Mozilla/5.0 (portfolio build)' },
});
if (!res.ok) throw new Error(`github returned ${res.status}`);
const html = await res.text();

const counts = new Map<string, number>();
for (const m of html.matchAll(/<tool-tip[^>]*for="(contribution-day-component-\d+-\d+)"[^>]*>([^<]*)<\/tool-tip>/g)) {
  const n = /^(\d[\d,]*) contribution/.exec(m[2].trim());
  counts.set(m[1], n ? Number(n[1].replace(/,/g, '')) : 0);
}

const days: CommitDay[] = [];
for (const m of html.matchAll(/<td[^>]*data-date="(\d{4}-\d{2}-\d{2})"[^>]*>/g)) {
  const tag = m[0];
  const id = /id="contribution-day-component-(\d+)-(\d+)"/.exec(tag);
  const level = /data-level="(\d)"/.exec(tag);
  if (!id || !level) continue;
  const weekday = Number(id[1]), week = Number(id[2]);
  days.push({ date: m[1], count: counts.get(`contribution-day-component-${weekday}-${week}`) ?? 0, level: Number(level[1]), week, weekday });
}
days.sort((a, b) => a.date.localeCompare(b.date));
if (!days.length) throw new Error('no calendar days found: the markup may have changed');

const out: Contributions = { user, fetchedAt: new Date().toISOString(), total: days.reduce((s, d) => s + d.count, 0), days };
await mkdir(new URL('../src/data/contributions/', import.meta.url), { recursive: true });
await writeFile(new URL(`../src/data/contributions/${user}.json`, import.meta.url), JSON.stringify(out));
console.log(`${user}: ${out.total} contributions over ${days.length} days (${days.at(-1)!.week + 1} weeks)`);
}
