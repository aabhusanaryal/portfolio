// /whoami copy. Approved verbatim; do not rephrase (see IMPLEMENTATION.md section 5).
// `age` drives the portrait blend on hover: 0 = the kid, 1 = now.

export const name = 'aabhusan aryal';

export const headline = "i'm aabhusan, a software engineer who never stopped tinkering.";

// `links`: phrases inside the text that open something on the desktop (an item id in src/content/desktop.ts)
export const paragraphs: { age: number; text: string; links?: { phrase: string; open: string }[] }[] = [
  { age: 0, text: 'it started with crafts. in grade 7 i built a hydraulic dozer out of syringes, and a ball game in macromedia flash. a national newspaper ran a story on both. its last line says i want to be a software engineer.',
    links: [{ phrase: 'a ball game in macromedia flash', open: 'game' }, { phrase: 'a national newspaper ran a story on both', open: 'clipping' }] },
  { age: 0.5, text: "today i'm a senior software engineer at intuji. i lead client projects, mostly in laravel, postgres and node, with next.js and react on the front." },
  { age: 1, text: 'most of my code is written with ai now. what to build, and what to throw away, is still my call. i think good engineering starts with a curious mind.' },
];

// a nudge under the paragraphs: the terminal is one window on a desktop worth exploring
export const aside = 'this terminal is one window on an old desktop. minimise it and look around: most things open, and anything can be deleted.';

export const email: string = import.meta.env.PUBLIC_CONTACT_EMAIL ?? '';
// a word hidden once among the portrait's letters; PUBLIC_PORTRAIT_WORD, empty for none
export const portraitWord: string = (import.meta.env.PUBLIC_PORTRAIT_WORD ?? '').trim();

export const portraits = { kid: '/shapes/portrait-kid.png', now: '/shapes/portrait-now.png' };

export const links = [
  { label: 'github', href: 'https://github.com/aabhusanaryal' },
  { label: 'linkedin', href: 'https://www.linkedin.com/in/aabhusanaryal' },
];
