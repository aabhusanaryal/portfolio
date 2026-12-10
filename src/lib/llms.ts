// The site as plain markdown for language models (llmstxt.org), built from the same content as the page.
import { headline, paragraphs, email, links, name } from '../content/whoami';
import { roles } from '../content/experience';
import { views } from '../content/routes';
import { khaataReadme, kshetraReadme, margaReadme } from '../content/projects';

const text = (html: string) => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&');

/** the text without one underlined section */
function section(text: string, drop: string) {
  return text.replace(new RegExp(`\\n${drop}\\n-+\\n[\\s\\S]*?(?=\\n[a-z ]+\\n-+\\n|$)`), '\n');
}

export function llms(site: URL | undefined): string {
  const url = (p: string) => new URL(p, site).href;
  const role = (r: (typeof roles)[number]) => [
    `### ${r.company}`,
    ...(r.timeline ? r.timeline.map((t) => `- ${t.title}, ${t.dates}`) : [`- ${[r.title, r.dates].filter(Boolean).join(', ')}`]),
    '',
    ...r.bullets.map((b) => `- ${text(b)}`),
    ...(r.stack ? ['', `stack: ${r.stack}`] : []),
    '', `page: ${url(`/experience/${r.slug}`)}`,
  ].join('\n');
  return [
    `# ${name}`,
    '',
    `> ${headline}`,
    '',
    'The site is a terminal open on an old desktop. Everything below is also on the page.',
    '',
    '## whoami',
    '',
    ...paragraphs.map((p) => p.text + '\n'),
    '## experience',
    '',
    roles.map(role).join('\n\n'),
    '',
    '## projects',
    '',
    ...[['khaata', khaataReadme], ['marga', margaReadme], ['kshetra', kshetraReadme]].flatMap(([id, readme]) => [
      `### ${id}`,
      '',
      // the readme, with its underlined headings turned into markdown ones and the lines about this folder left out
      section(readme!, 'this folder').split('\n').slice(3)
        .map((l, i, all) => (/^-+$/.test(all[i + 1]?.trim() ?? '') && l.trim() ? `#### ${l}` : l))
        .filter((l) => !/^-+$/.test(l.trim()) && !l.startsWith(`open ${id}.exe`))
        .join('\n').replace(/\n{3,}/g, '\n\n').trim(),
      '',
      `demo: ${url(`/projects/${id}`)}`,
      '',
    ]),
    '## contact',
    '',
    ...(email ? [`- email: ${email}`] : []),
    ...links.map((l) => `- ${l.label}: ${l.href}`),
    `- cv: ${url('/cv.pdf')}`,
    '',
    '## pages',
    '',
    ...views.map((v) => `- [${v.title}](${url(v.path)}): ${v.description}`),
    '',
  ].join('\n');
}
