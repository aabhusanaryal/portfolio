// /whoami copy. Approved verbatim; do not rephrase (see IMPLEMENTATION.md section 5).
// `age` drives the portrait blend on hover: 0 = the kid, 1 = now.

export const name = 'aabhusan aryal';

export const headline = "i'm aabhusan, a software engineer who never stopped fiddling.";

export const paragraphs: { age: number; text: string }[] = [
  { age: 0, text: 'it started with crafts. in grade 7 i built a hydraulic dozer out of syringes, and a ball game in macromedia flash. a national newspaper ran a story on both. its last line says i want to be a software engineer.' },
  { age: 0.15, text: 'then it was computers. i broke my operating system more times than i can count, usually by changing a config to see what it did. fixing it was how i learned.' },
  { age: 0.5, text: "that took me to pulchowk campus for computer engineering. during the covid lockdown a friend and i built a covid tracker for nepal in flask. codecademy's ceo mentioned it in their ten-year letter. around then i also brought hostman its first 120 users, from reddit." },
  { age: 1, text: "today i'm a senior software engineer at intuji. i lead client projects, mostly in laravel, postgres and node, with next.js and react on the front." },
  { age: 1, text: 'most of my code is written with ai now. what to build, and what to throw away, is still my call. i think engineering comes from within. you have to be a curious soul.' },
];

export const email: string = import.meta.env.PUBLIC_CONTACT_EMAIL ?? '';

export const portraits = { kid: '/shapes/portrait-kid.png', now: '/shapes/portrait-now.png' };

export const links = [
  { label: 'github', href: 'https://github.com/aabhusanaryal' },
  { label: 'linkedin', href: 'https://www.linkedin.com/in/aabhusanaryal' },
];
