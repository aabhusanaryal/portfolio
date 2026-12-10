// Every shareable view, derived from the registry and the roles. Used by the pages, the client router and llms.txt.
import { roles } from './experience';
import { headline, name } from './whoami';

export interface View { path: string; section: string; role?: number; title: string; description: string; open?: string; image?: string }   // image: link preview, default /og/home.png   // open: a desktop item shown on arrival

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
  { path: '/projects/khaata', section: 'whoami', open: 'khaata-demo', image: '/og/khaata.png', title: `khaata · ${site}`, description: 'khaata turns bank messages into a record of what you spent. try splitting a restaurant bill by scanning the receipt.' },
  { path: '/projects/marga', section: 'whoami', open: 'marga-demo', title: `marga · ${site}`, description: 'marga finds the buses that connect two stops in the kathmandu valley. try the app in your browser.' },
  { path: '/projects/kshetra', section: 'whoami', open: 'kshetra-demo', title: `kshetra · ${site}`, description: 'kshetra plots 2d vector fields. type a function, or move two charges and watch the field change.' },
  { path: '/contact', section: 'contact', title: `/contact · ${site}`, description: `interested in building together? get in touch with ${site}.` },
];

/** the address for a page in the log: section, and role inside /experience */
export function pathFor(section: string, role?: number): string {
  if (section === 'whoami') return '/whoami';
  if (section === 'experience' && role != null && roles[role]) return role === 0 ? '/experience' : `/experience/${roles[role]!.slug}`;
  return `/${section}`;
}
