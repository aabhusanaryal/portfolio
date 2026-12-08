// A small window manager: drag, focus order, minimise to the taskbar, maximise (FLIP), close.
// Motion follows DESKTOP.md section 5: no animation on focus, drag or keyboard; reduced motion is opacity only.

export interface Win {
  id: string;
  el: HTMLElement;
  title: string;
  icon: string;
  x: number; y: number; w: number; h: number;
  max: boolean; min: boolean;
  closable: boolean;
  fixed: boolean;              // dialogs: no minimise/maximise, no taskbar button
  task?: HTMLButtonElement;
  onClose?: () => void;
  onShow?: () => void;         // restored or opened
  onHide?: () => void;         // minimised
}

export const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const phone = () => matchMedia('(max-width: 760px)').matches;
const EASE = 'cubic-bezier(0.23, 1, 0.32, 1)', EASE_IO = 'cubic-bezier(0.77, 0, 0.175, 1)';

export const icon = (n: string, s: 16 | 32 = 32, cls = '') =>
  `<img src="/icons/${n}-${s}.png" srcset="/icons/${n}-${s * 2}.png 2x" width="${s}" height="${s}" alt=""${cls ? ` class="${cls}"` : ''}>`;
const SVG = {
  min: '<svg viewBox="0 0 11 11" aria-hidden="true"><rect x="2" y="8" width="6" height="2" fill="#fff"/></svg>',
  max: '<svg viewBox="0 0 11 11" aria-hidden="true"><rect x="1.5" y="1.5" width="8" height="8" fill="none" stroke="#fff" stroke-width="1.4"/><rect x="1.5" y="1.5" width="8" height="2.2" fill="#fff"/></svg>',
  res: '<svg viewBox="0 0 11 11" aria-hidden="true"><rect x="3.5" y="1" width="6.5" height="6" fill="none" stroke="#fff" stroke-width="1.2"/><rect x="1" y="4" width="6.5" height="6" fill="#2263d5" stroke="#fff" stroke-width="1.2"/></svg>',
  x: '<svg viewBox="0 0 11 11" aria-hidden="true"><path d="M2 2l7 7M9 2l-7 7" stroke="#fff" stroke-width="2"/></svg>',
};
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

let desk: HTMLElement, layer: HTMLElement, tasks: HTMLElement;
let z = 10;
export const wins: Win[] = [];

export function initWM(root: HTMLElement) {
  desk = root; layer = root.querySelector('#wins')!; tasks = root.querySelector('#tasks')!;
  window.addEventListener('resize', () => wins.forEach((w) => { clampInto(w); place(w); }));
}

export const area = () => ({ w: desk.clientWidth, h: desk.clientHeight - 30 });
function clampInto(w: Win) {
  const a = area();
  w.w = Math.min(w.w, a.w); w.h = Math.min(w.h, a.h);
  w.x = Math.max(-w.w + 80, Math.min(a.w - 80, w.x)); w.y = Math.max(0, Math.min(a.h - 29, w.y));
}
export function centred(width: number, height: number) {
  const a = area(), w = Math.min(width, a.w - 16), h = Math.min(height, a.h - 16);
  return { x: Math.round((a.w - w) / 2), y: Math.max(0, Math.round((a.h - h) / 2.4)), w, h };
}
/** next cascade slot for ordinary windows */
export function cascade(width: number, height: number) {
  const n = wins.filter((x) => !x.fixed && x.id !== 'terminal' && !x.min).length, a = area();
  const w = Math.min(width, a.w - 16), h = Math.min(height, a.h - 16);
  return { x: Math.max(8, Math.min(a.w - w - 8, 110 + n * 26)), y: Math.max(0, Math.min(a.h - h - 8, 24 + n * 26)), w, h };
}

export function place(w: Win) {
  const a = area(), r = w.max ? { x: 0, y: 0, w: a.w, h: a.h } : w;
  Object.assign(w.el.style, { left: `${r.x}px`, top: `${r.y}px`, width: `${r.w}px`, height: `${r.h}px` });
  w.el.toggleAttribute('data-max', w.max);
  const mb = w.el.querySelector<HTMLElement>('[data-a="max"]');
  if (mb) { mb.innerHTML = w.max ? SVG.res : SVG.max; mb.setAttribute('aria-label', w.max ? 'Restore' : 'Maximise'); }
}

export function focus(w: Win) {
  if (w.min) return;
  w.el.style.zIndex = String(++z);
  wins.forEach((x) => { x.el.toggleAttribute('data-active', x === w); x.task?.setAttribute('aria-pressed', String(x === w)); });
  if (!w.el.contains(document.activeElement)) w.el.focus({ preventScroll: true });
}
const topWin = () => wins.filter((x) => !x.min).sort((a, b) => +b.el.style.zIndex - +a.el.style.zIndex)[0];
function refocus() {
  const n = topWin();
  if (n) focus(n);
  else wins.forEach((x) => { x.el.removeAttribute('data-active'); x.task?.setAttribute('aria-pressed', 'false'); });
}

function toTask(w: Win) {
  const r = w.task!.getBoundingClientRect(), wr = w.el.getBoundingClientRect();
  return `translate(${r.left + r.width / 2 - (wr.left + wr.width / 2)}px, ${r.top + r.height / 2 - (wr.top + wr.height / 2)}px) scale(${Math.max(0.08, r.width / wr.width)}, ${Math.max(0.05, r.height / wr.height)})`;
}
export function minimize(w: Win) {
  if (w.min || w.fixed) return;
  w.min = true;
  const done = () => { w.el.setAttribute('data-min', ''); w.onHide?.(); refocus(); };
  if (reduce() || !w.task) { w.el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120 }).onfinish = done; return; }
  w.el.style.transformOrigin = 'center';
  const t = toTask(w);
  w.el.animate([{ transform: 'none', opacity: 1 }, { transform: t, opacity: 1, offset: 0.66 }, { transform: t, opacity: 0 }], { duration: 220, easing: EASE_IO }).onfinish = done;
}
export function restore(w: Win) {
  w.min = false; w.el.removeAttribute('data-min'); w.onShow?.(); focus(w);
  if (reduce() || !w.task) { w.el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120 }); return; }
  w.el.style.transformOrigin = 'center';
  const t = toTask(w);
  w.el.animate([{ transform: t, opacity: 0 }, { transform: t, opacity: 1, offset: 0.2 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: EASE });
}
export function toggleMax(w: Win) {
  if (w.fixed || phone()) return;
  const before = w.el.getBoundingClientRect();
  w.max = !w.max; place(w); focus(w);
  if (reduce()) return;
  const after = w.el.getBoundingClientRect();
  w.el.style.transformOrigin = '0 0';
  w.el.animate([{ transform: `translate(${before.left - after.left}px, ${before.top - after.top}px) scale(${before.width / after.width}, ${before.height / after.height})` }, { transform: 'none' }], { duration: 220, easing: EASE_IO });
}
const closing = new WeakSet<Win>();
export function close(w: Win) {
  if (!w.closable) return minimize(w);
  if (closing.has(w)) return;                    // already on its way out; a second close would drop another window from the list
  closing.add(w);
  const done = () => { w.el.remove(); w.task?.remove(); wins.splice(wins.indexOf(w), 1); w.onClose?.(); refocus(); };
  if (reduce()) { done(); return; }
  w.el.style.transformOrigin = 'center';
  w.el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.98)' }], { duration: 140, easing: EASE }).onfinish = done;
}

function startDrag(e: PointerEvent, w: Win) {
  if ((e.target as HTMLElement).closest('.tb-btn') || w.max || e.button !== 0 || phone()) return;
  const bar = e.currentTarget as HTMLElement; bar.setPointerCapture(e.pointerId);
  const sx = e.clientX, sy = e.clientY, x0 = w.x, y0 = w.y, a = area();
  const move = (ev: PointerEvent) => {
    w.x = Math.round(Math.max(-w.w + 80, Math.min(a.w - 80, x0 + ev.clientX - sx)));
    w.y = Math.round(Math.max(0, Math.min(a.h - 29, y0 + ev.clientY - sy)));
    w.el.style.left = `${w.x}px`; w.el.style.top = `${w.y}px`;
  };
  const up = () => { bar.removeEventListener('pointermove', move); bar.removeEventListener('pointerup', up); bar.removeEventListener('pointercancel', up); };
  bar.addEventListener('pointermove', move); bar.addEventListener('pointerup', up); bar.addEventListener('pointercancel', up);
}

function addTask(w: Win) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'task'; b.setAttribute('aria-pressed', 'false');
  b.innerHTML = `${icon(w.icon, 16)}<span>${esc(w.title)}</span>`;
  b.addEventListener('click', () => { if (w.min) restore(w); else if (w.el.hasAttribute('data-active')) minimize(w); else focus(w); });
  tasks.appendChild(b); w.task = b;
}

function wire(w: Win) {
  const bar = w.el.querySelector<HTMLElement>('.tbar')!;
  bar.addEventListener('pointerdown', (e) => startDrag(e, w));
  bar.addEventListener('dblclick', (e) => { if (!(e.target as HTMLElement).closest('.tb-btn')) toggleMax(w); });
  w.el.addEventListener('pointerdown', () => { if (!w.el.hasAttribute('data-active')) focus(w); });
  w.el.addEventListener('focusin', () => { if (!w.el.hasAttribute('data-active')) focus(w); });
  w.el.querySelectorAll<HTMLElement>('.tbar .tb-btn').forEach((b) => b.addEventListener('click', (e) => {
    e.stopPropagation();
    ({ min: minimize, max: toggleMax, close } as Record<string, (w: Win) => void>)[b.dataset.a!]!(w);
  }));
  // Esc closes ordinary windows; the terminal keeps Esc for its own prompt
  if (w.closable) w.el.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(w); } });
  if (!w.fixed) addTask(w);
}

/** the terminal window is in the page already; give it the same behaviour */
export function adopt(el: HTMLElement, init: Partial<Win>): Win {
  const w: Win = { id: el.dataset.id!, el, title: 'window', icon: 'terminal', x: 0, y: 0, w: 800, h: 600, max: false, min: false, closable: false, fixed: false, ...init };
  wins.push(w); wire(w); place(w);
  return w;
}

export interface OpenOpts { from?: Element | null; instant?: boolean; slow?: boolean }

export function open(def: Pick<Win, 'id' | 'title' | 'icon'> & Partial<Win> & { body: (b: HTMLElement, w: Win) => void }, geom: { x: number; y: number; w: number; h: number }, o: OpenOpts = {}): Win {
  const el = document.createElement('section');
  el.className = 'win'; el.tabIndex = -1; el.dataset.id = def.id;
  el.setAttribute('role', def.fixed ? 'alertdialog' : 'dialog'); el.setAttribute('aria-label', def.title);
  el.innerHTML = `<div class="tbar">${icon(def.icon, 16)}<span class="tt">${esc(def.title)}</span>
    ${def.fixed ? '' : `<button type="button" class="tb-btn" data-a="min" aria-label="Minimise">${SVG.min}</button><button type="button" class="tb-btn" data-a="max" aria-label="Maximise">${SVG.max}</button>`}
    ${def.closable !== false ? `<button type="button" class="tb-btn x" data-a="close" aria-label="Close">${SVG.x}</button>` : ''}</div><div class="wbody"></div>`;
  const w: Win = { max: false, min: false, closable: true, fixed: false, ...def, ...geom, el };
  layer.appendChild(el); wins.push(w);
  place(w); wire(w);
  def.body(el.querySelector('.wbody')!, w);
  focus(w);
  if (o.instant) return w;
  if (reduce()) { el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150 }); return w; }
  const src = o.from;
  if (src) { const r = src.getBoundingClientRect(), wr = el.getBoundingClientRect(); el.style.transformOrigin = `${r.left + r.width / 2 - wr.left}px ${r.top + r.height / 2 - wr.top}px`; }
  else el.style.transformOrigin = 'center';
  el.animate([{ opacity: 0, transform: `scale(${o.slow ? 0.94 : 0.97})` }, { opacity: 1, transform: 'none' }], { duration: o.slow ? 320 : 180, easing: EASE });
  return w;
}

export function setTitle(w: Win, t: string) {
  w.title = t; w.el.querySelector('.tt')!.textContent = t; w.el.setAttribute('aria-label', t);
  const s = w.task?.querySelector('span'); if (s) s.textContent = t;
}
export function resizeTo(w: Win, width: number, height: number) { Object.assign(w, centred(width, height)); place(w); }
export const find = (id: string) => wins.find((w) => w.id === id);
