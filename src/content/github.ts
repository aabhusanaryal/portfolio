// The commit city on /contact: both github accounts (personal and work) merged into one year, at build time.
import personal from '../data/contributions/aabhusanaryal.json';
import work from '../data/contributions/intuji-aabhusan.json';
import type { CommitDay } from '../lib/commit-graph';

interface Calendar { user: string; total: number; days: CommitDay[] }
const calendars = [personal, work] as Calendar[];

// sum each day across accounts (the fetch script keeps both calendars on the same dates)
const byDate = new Map<string, CommitDay>();
for (const c of calendars) for (const d of c.days) {
  const m = byDate.get(d.date);
  if (m) m.count += d.count; else byDate.set(d.date, { ...d });
}
const days = [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));

// github-style levels: quartiles of the active days' counts
const active = days.filter((d) => d.count).map((d) => d.count).sort((a, b) => a - b);
const q = (p: number) => active[Math.min(active.length - 1, Math.floor(p * active.length))] ?? 1;
const cut = [q(0.25), q(0.5), q(0.75)];
for (const d of days) d.level = !d.count ? 0 : d.count <= cut[0]! ? 1 : d.count <= cut[1]! ? 2 : d.count <= cut[2]! ? 3 : 4;

const total = days.reduce((s, d) => s + d.count, 0);

export const contributions = {
  days,
  total,
  totalText: total.toLocaleString('en'),
  url: `https://github.com/${personal.user}`,
};
