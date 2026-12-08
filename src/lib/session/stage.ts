// The right pane: one layer per section. whoami = portrait letterfield, experience = logo letterfield,
// contact = one commit-graph city (both accounts merged). Ported from the board's componentDidMount / activate / mountCity.
import { mount as mountLetterfield, type Letterfield } from '../letterfield.js';
import { mountCommitGraph, type CommitGraph } from '../commit-graph';
import { state, on, emit, $, currentTheme, type Boot } from './state';
import { initGyro } from './gyro';

let who: Letterfield | null = null;
let exp: Letterfield | null = null;
let city: CommitGraph | null = null;
let sky: Letterfield | null = null;   // the field behind the city, so /contact matches the other pages
let ids: Record<string, number> | null = null;
let cycle = 0;

const plural = (n: number, w: string) => `${n.toLocaleString('en')} ${w}${n === 1 ? '' : 's'}`;
const fmt = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).toLowerCase();

function glOk(): boolean {
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
}

export function activeLetterfield(): Letterfield | null {
  return state.section === 'whoami' ? who : state.section === 'experience' ? exp : null;
}

/** what the experience stage draws a shape with: a logo uses that role's fieldText or its own words, an icon its own name */
function roleText(i: number, boot?: Boot): string {
  const own = boot?.roles[i]?.fieldText; if (own) return own;
  const el = document.querySelector<HTMLElement>(`.job[data-i="${i}"]`);
  if (!el) return '';
  return `${el.querySelector('h2')?.textContent ?? ''} ${el.querySelector('ul')?.textContent ?? ''}`.replace(/\s+/g, ' ').trim();
}

function showShape(name: string, cfg: { text?: string }) {
  if (!ids || !exp || ids[name] == null) return;
  exp.show(ids[name]!, cfg);
  $('shape-label').textContent = name;
}

/** a role's logo, then its stack icons one by one, back to the logo; stops when /experience is left */
function activate(boot: Boot, i: number) {
  clearTimeout(cycle);
  const r = boot.roles[i]; if (!r) return;
  showShape(r.logo, { text: roleText(i, boot) });
  if (!r.stack.length) return;
  const seq = [...r.stack, r.logo]; let k = 0;
  const step = () => {
    if (state.section !== 'experience' || state.role !== i) return;
    const name = seq[k]!, isLogo = k === seq.length - 1;
    showShape(name, { text: isLogo ? roleText(i, boot) : `${name} </> ` });
    k = (k + 1) % seq.length;
    cycle = window.setTimeout(step, k === 0 ? 2600 : 1500);
  };
  cycle = window.setTimeout(step, 2400);
}

function mountCity(boot: Boot) {
  const cv = $<HTMLCanvasElement>('cv-city'), tip = $('tip'), T = currentTheme(boot);
  city = mountCommitGraph(cv, boot.city.days, {
    palette: T.pal, bg: T.bg, hot: T.hot, interaction: ['light'], view: state.pinned ? '3d' : '2d', hover3d: true, motion: 'ripple',
    onHover: (day, x, y) => {
      if (!day) { delete tip.dataset.on; return; }
      const [count, date] = tip.querySelectorAll('p');
      count!.textContent = plural(day.count, 'contribution'); date!.textContent = fmt(day.date);
      tip.style.left = `${x}px`; tip.style.top = `${y - 8}px`; tip.dataset.on = '';
    },
  });
}

export function initStage(boot: Boot) {
  if (!glOk()) { document.documentElement.setAttribute('data-nogl', ''); return; }
  const T = currentTheme(boot);
  const base = { variant: 3, mode: 1, bg: T.bg, bg2: T.panel, palette: T.pal, hoverTilt: true, textCrawl: false,
    onEffect: (n: string | null) => { state.effect = n as typeof state.effect; } };
  try {
    who = mountLetterfield($<HTMLCanvasElement>('cv-whoami'), { ...base, portraits: boot.portraits,
      box: [0.04, 0.064, 0.92, 0.8716], cell: [8, 12], fade: 1, wave: 0.35, sprinkle: { rate: 0.2, word: boot.portraitWord }, host: document.querySelector<HTMLElement>('[data-layer="whoami"]')! });
    exp = mountLetterfield($<HTMLCanvasElement>('cv-experience'), { ...base, autoplay: false,
      box: [0.08, 0.17, 0.84, 0.64], cell: [10, 15], fade: 1, wave: 0.6, morphMs: 650, host: document.querySelector<HTMLElement>('[data-layer="experience"]')! });
    exp.loadShapes(boot.shapes.map((s) => (s.draw ? { draw: s.draw } : { url: s.url!, pad: 0.72 }))).then((list) => {
      ids = {}; boot.shapes.forEach((s, i) => { ids![s.name] = list[i]!; });
      if (state.section === 'experience') activate(boot, state.role); else showShape(boot.roles[0]!.logo, { text: roleText(0, boot) });
    });
    sky = mountLetterfield($<HTMLCanvasElement>('cv-contact'), { ...base, hoverTilt: false, autoplay: false, blank: true,
      cell: [10, 15], fade: 1, wave: 0.6, host: document.querySelector<HTMLElement>('[data-layer="contact"]')! });
    mountCity(boot);
  } catch (err) {
    console.error('stage failed, falling back to text only', err);
    document.documentElement.setAttribute('data-nogl', '');
    return;
  }

  // portrait follows the paragraph being read
  document.querySelectorAll<HTMLElement>('.p[data-age]').forEach((p) =>
    p.addEventListener('pointerenter', () => who?.blendTo(parseFloat(p.dataset.age!))));

  on('section', (sec: string, prev: string) => {
    document.querySelectorAll<HTMLElement>('.layer').forEach((l) => l.toggleAttribute('data-on', l.dataset.layer === sec));
    if (prev && prev !== sec && state.effect) { (prev === 'whoami' ? who : exp)?.effect(null); state.effect = null; }
    if (sec === 'experience') activate(boot, state.role); else clearTimeout(cycle);
  });
  on('role', (i: number) => { if (state.section === 'experience') activate(boot, i); });
  on('paint', () => {
    const t = currentTheme(boot);
    who?.setColors({ palette: t.pal, bg: t.bg, bg2: t.panel });
    exp?.setColors({ palette: t.pal, bg: t.bg, bg2: t.panel });
    sky?.setColors({ palette: t.pal, bg: t.bg, bg2: t.panel });
    city?.setColors({ palette: t.pal, bg: t.bg, hot: t.hot });
  });
  on('pin', (onOff: boolean) => city?.set3D(onOff));
  initGyro([who, exp].filter((f): f is Letterfield => !!f), activeLetterfield);
  emit('stage-ready');
}
