// Every shareable view, derived from the registry and the roles. Used by the pages, the client router and llms.txt.
import { roles } from './experience';
import { headline, name } from './whoami';

export interface View { path: string; section: string; role?: number; title: string; description: string }

const site = name;
export const views: View[] = [
  { path: '/', section: 'whoami', title: site, description: headline },
  { path: '/whoami', section: 'whoami', title: `/whoami · ${site}`, description: headline },
  { path: '/experience', section: 'experience', role: 0, title: `/experience · ${site}`, description: `where ${site} has worked: ${roles.map((r) => r.company).join(', ')}.` },
  ...roles.map((r, i) => ({
    path: `/experience/${r.slug}`, section: 'experience', role: i,
    title: `/experience: ${r.company} · ${site}`,
    description: r.bullets[0]!.replace(/<[^>]+>/g, ''),
  })),
  { path: '/contact', section: 'contact', title: `/contact · ${site}`, description: `interested in building together? get in touch with ${site}.` },
];

/** the address for a page in the log: section, and role inside /experience */
export function pathFor(section: string, role?: number): string {
  if (section === 'whoami') return '/whoami';
  if (section === 'experience' && role != null && roles[role]) return role === 0 ? '/experience' : `/experience/${roles[role]!.slug}`;
  return `/${section}`;
}
