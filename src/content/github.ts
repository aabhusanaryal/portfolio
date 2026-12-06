// /github: two accounts, stats computed at build time from the fetched calendars.
import personal from '../data/contributions/aabhusanaryal.json';
import work from '../data/contributions/intuji-aabhusan.json';
import type { CommitDay } from '../lib/commit-graph';

interface Calendar { user: string; total: number; days: CommitDay[] }

const fmt = (date: string) =>
  new Date(date + 'T00:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).toLowerCase();

function stats(c: Calendar) {
  let longest = 0, run = 0, best = c.days[0]!;
  for (const d of c.days) { run = d.count ? run + 1 : 0; longest = Math.max(longest, run); if (d.count > best.count) best = d; }
  return {
    total: c.total.toLocaleString('en'),
    busiest: `${best.count}, ${fmt(best.date)}`,
    active: `${c.days.filter((d) => d.count).length} of ${c.days.length}`,
    longest: `${longest} day${longest === 1 ? '' : 's'}`,
  };
}

export const accounts = ([[personal, 'personal'], [work, 'work']] as [Calendar, string][]).map(([c, role]) => ({
  user: c.user, role, url: `https://github.com/${c.user}`, days: c.days, total: c.total, stats: stats(c),
}));

export const grandTotal = accounts.reduce((s, a) => s + a.total, 0).toLocaleString('en');
