// The Khaata demo: one evening's bill, split by scanning the receipt, in five taps.
// Only the current target can be tapped. Left alone for four seconds, the demo taps it itself and moves on,
// so the story always finishes; at the end it waits and starts over.
import './demo.css';
import { BILL, FINAL, PEOPLE, type Person } from './data.ts';
import { shares, totalPaisa, npr } from './split.ts';
import * as S from './screens.ts';

export interface Khaata { goto(step: number): void; restart(): void; pause(): void; resume(): void; destroy(): void }

const EASE = 'cubic-bezier(0.23, 1, 0.32, 1)';
const IDLE = 4000, HOLD = 6000, SPENT = 1248000;
const CAPTIONS = [
  '',
  'A bank message arrives. Tap it.',
  'The payment is already on record. Tap "Split by receipt".',
  'The bill is on the desk. Tap the round button to photograph it.',
  'Nisan had the mocha, not an espresso lime. Untick Nisan on that row.',
  'Tap "Save split".',
  'Your spending went up by your share. The rest is owed to you.',
];

export function mountKhaata(host: HTMLElement, opts: { frame: boolean; onStep?: (n: number) => void }): Khaata {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  host.innerHTML = `<div class="kh" ${opts.frame ? 'data-frame' : ''}>
    <div class="kh-stage"><div class="kh-scene">
      <div class="kh-phone"><div class="kh-screen"><div class="kh-status" aria-hidden="true"><span>8:14</span><span>▂▄▆ ▮</span></div><div class="kh-view"></div></div></div>
      <div class="kh-bill" aria-label="A restaurant bill for NPR 4,972.00">${S.bill()}</div>
    </div></div>
    <div class="kh-foot"><p class="kh-cap" aria-live="polite"></p>
      <div class="kh-dots" role="group" aria-label="Steps">${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-dot="${n}" aria-label="Step ${n}"></button>`).join('')}</div>
      <button type="button" class="kh-again">Start again</button></div></div>`;
  const root = host.firstElementChild as HTMLElement, scene = root.querySelector<HTMLElement>('.kh-scene')!, stage = root.querySelector<HTMLElement>('.kh-stage')!;
  const screen = root.querySelector<HTMLElement>('.kh-screen')!, view = root.querySelector<HTMLElement>('.kh-view')!, cap = root.querySelector<HTMLElement>('.kh-cap')!;
  const paper = root.querySelector<HTMLElement>('.kh-bill')!;

  let step = 0, dead = false, paused = false, scanning = false;
  let had: Record<string, Person[]> = {};
  const timers = new Set<number>();
  const later = (fn: () => void, ms: number) => { const t = window.setTimeout(() => { timers.delete(t); if (!dead) fn(); }, ms); timers.add(t); return t; };
  const clear = () => { timers.forEach(clearTimeout); timers.clear(); };
  const all = () => Object.fromEntries(BILL.lines.map((l) => [l.id, [...PEOPLE]])) as Record<string, Person[]>;
  const share = () => shares(BILL, had);

  /* ---- size: the phone is drawn at 360 wide and scaled to fit ---- */
  const fit = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    if (opts.frame) {
      const k = Math.min(1.15, w / 720, h / 800);
      scene.style.transform = `translate(-50%, -50%) scale(${k})`;
    } else {
      const k = w / 360;
      scene.style.transform = `scale(${k})`; scene.style.height = `${h / k}px`;
    }
  };
  const ro = new ResizeObserver(fit); ro.observe(stage);

  /* ---- moving between screens ---- */
  function show(html: string, animate = true) {
    const stale = [...view.children] as HTMLElement[], old = stale.pop() ?? null, next = document.createElement('div');
    stale.forEach((p) => p.remove());               // pages still fading out from an earlier switch
    next.className = 'kh-page'; next.innerHTML = html;
    view.appendChild(next);
    if (old) {
      if (!animate || calm) old.remove();
      else { old.style.pointerEvents = 'none'; old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, easing: 'ease-out' }).onfinish = () => old.remove(); }
    }
    if (animate) next.animate(calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateX(16px)' }, { opacity: 1, transform: 'none' }], { duration: calm ? 150 : 220, easing: EASE });
    return next;
  }
  const target = () => view.querySelector<HTMLElement>('[data-target]') ?? screen.querySelector<HTMLElement>('.kh-notif[data-target]');
  const stagger = (els: Element[], gap = 60) => { if (!calm) els.forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 220, delay: i * gap, easing: EASE, fill: 'backwards' })); };
  function count(el: Element | null, from: number, to: number, ms: number, fmt: (n: number) => string) {
    if (!el) return;
    if (calm || from === to) { el.innerHTML = fmt(to); return; }
    const t0 = performance.now();
    const tick = (now: number) => { if (dead || !el.isConnected) return; const p = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - p, 3); el.innerHTML = fmt(Math.round(from + (to - from) * e)); if (p < 1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick);
  }

  /* ---- the demo taps for you when you don't ---- */
  let idle = 0;
  const arm = (ms = IDLE) => { clearTimeout(idle); timers.delete(idle); if (!paused && !dead && !document.hidden) idle = later(auto, ms); };
  function ripple(el: HTMLElement) {
    const r = el.getBoundingClientRect(), s = screen.getBoundingClientRect(), k = s.width / screen.offsetWidth || 1, dot = document.createElement('i');
    dot.className = 'kh-ghost'; dot.style.left = `${(r.left + r.width / 2 - s.left) / k}px`; dot.style.top = `${(r.top + r.height / 2 - s.top) / k}px`;
    screen.appendChild(dot);
    dot.animate([{ opacity: 0.55, transform: 'translate(-50%, -50%) scale(.4)' }, { opacity: 0, transform: 'translate(-50%, -50%) scale(1.6)' }], { duration: 360, easing: 'ease-out' }).onfinish = () => dot.remove();
  }
  function auto() {
    if (step === 6) { restart(); return; }
    const t = target(); if (!t) { arm(1000); return; }
    ripple(t); later(() => act(t), 240);
  }

  /* ---- the steps ---- */
  function act(t: HTMLElement) {
    if (dead || !t.isConnected || !t.hasAttribute('data-target')) return;
    if (step === 3) { scan(); return; }
    if (step === 4) { untick(t); return; }
    go(step + 1);
  }

  function go(n: number, animate = true) {
    clear(); scanning = false; step = n;
    screen.querySelector('.kh-notif')?.remove();
    root.dataset.step = String(n);
    cap.textContent = CAPTIONS[n] ?? '';
    root.querySelectorAll<HTMLElement>('[data-dot]').forEach((d) => { const k = +d.dataset.dot!; d.toggleAttribute('data-done', k < n); if (k === Math.min(n, 5)) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current'); });
    opts.onStep?.(n);
    if (n === 1) {
      had = all(); show(S.home(SPENT, false, false), animate);
      later(() => {
        screen.insertAdjacentHTML('beforeend', S.notification());
        const b = screen.querySelector<HTMLElement>('.kh-notif')!;
        b.animate(calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: 'translateY(-110%)' }, { transform: 'none' }], { duration: calm ? 150 : 400, easing: EASE });
      }, animate ? 700 : 0);
    } else if (n === 2) show(S.txn(), animate);
    else if (n === 3) show(S.viewfinder(), animate);
    else if (n === 4) { had = all(); enterWho(animate, false); }
    else if (n === 5) { had = { ...all(), ...FINAL }; enterWho(animate, true); }
    else if (n === 6) {
      had = { ...all(), ...FINAL };
      const page = show(S.result(share()), animate); stagger([...page.querySelectorAll('.kh-in')], 70);
      arm(HOLD); return;
    }
    arm();
  }

  /* step 3: the scan. a line sweeps the bill, each row is boxed as it passes, then the rows land in a list */
  function scan() {
    if (scanning) return; scanning = true; clearTimeout(idle);
    const page = view.lastElementChild as HTMLElement, rows = [...page.querySelectorAll<HTMLElement>('.kh-lens .kb-item')], sweep = page.querySelector<HTMLElement>('.kh-sweep')!;
    page.querySelector('.kh-shutter')!.removeAttribute('data-target');
    cap.textContent = 'Reading the bill on the phone...';
    const read = () => {
      if (step !== 3) return;
      const list = show(S.items()), ins = [...list.querySelectorAll('.kh-in')], total = list.querySelector('[data-total]'), match = list.querySelector<HTMLElement>('[data-match]')!;
      cap.textContent = 'Every line was read, and the total matches what the bank said.';
      stagger(ins);
      match.style.opacity = '0';
      const wait = calm ? 0 : ins.length * 60 + 160;
      later(() => count(total, 0, totalPaisa(BILL), 400, S.rs), wait);
      later(() => { match.style.opacity = ''; match.animate([{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: EASE }); }, wait + 420);
      later(() => go(4), wait + 2600);
    };
    if (calm) { read(); return; }
    const lens = page.querySelector<HTMLElement>('.kh-lens')!;
    lens.setAttribute('data-scanning', '');
    sweep.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${lens.clientHeight}px)` }], { duration: 900, easing: 'linear' });
    const top = lens.getBoundingClientRect().top, h = lens.getBoundingClientRect().height || 1;
    rows.forEach((r) => later(() => r.setAttribute('data-read', ''), Math.max(0, Math.min(1, (r.getBoundingClientRect().top - top) / h)) * 900));
    later(read, 980);
    // a tap anywhere on the phone skips to the finished list
    page.addEventListener('pointerdown', () => { if (scanning && step === 3 && view.lastElementChild === page) { timers.forEach(clearTimeout); timers.clear(); read(); } }, { once: true });
  }

  /* step 4: the app shows the move once (the mocha is Nisan's), then the visitor does the other one */
  function enterWho(animate: boolean, done: boolean) {
    const page = show(S.who(had, share(), done), animate);
    if (done) return;
    const cell = (line: string, p: Person) => page.querySelector<HTMLElement>(`.kh-tick[data-line="${line}"][data-person="${p}"]`)!;
    const others: Person[] = ['you', 'Prabigya', 'Aditya'];
    others.forEach((p, i) => later(() => { const c = cell('mocha', p); ripple(c); set('mocha', p, false, page); }, 700 + i * 170));
    later(() => { const c = cell('lime', 'Nisan'); c.setAttribute('data-target', ''); c.tabIndex = 0; arm(); }, 700 + others.length * 170 + 250);
    clearTimeout(idle);
  }
  function set(line: string, p: Person, on: boolean, page: HTMLElement) {
    const before = share();
    had[line] = on ? [...new Set([...(had[line] ?? []), p])] : (had[line] ?? []).filter((x) => x !== p);
    page.querySelector(`.kh-tick[data-line="${line}"][data-person="${p}"]`)?.setAttribute('aria-pressed', String(on));
    const after = share();
    PEOPLE.forEach((x) => count(page.querySelector(`[data-share="${x}"]`), before[x], after[x], 300, npr));
  }
  function untick(t: HTMLElement) {
    const page = view.lastElementChild as HTMLElement;
    t.removeAttribute('data-target'); t.tabIndex = -1;
    set('lime', 'Nisan', false, page);
    const save = page.querySelector<HTMLButtonElement>('[data-save]')!;
    save.disabled = false; save.setAttribute('data-target', '');
    step = 5; root.dataset.step = '5'; cap.textContent = CAPTIONS[5]!;
    root.querySelectorAll<HTMLElement>('[data-dot]').forEach((d) => { const k = +d.dataset.dot!; d.toggleAttribute('data-done', k < 5); if (k === 5) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current'); });
    opts.onStep?.(5);
    arm();
  }

  function restart() { go(1); }

  /* ---- input ---- */
  const onClick = (e: Event) => {
    const el = e.target as Element;
    const dot = el.closest<HTMLElement>('[data-dot]'); if (dot) { go(+dot.dataset.dot!, false); return; }
    if (el.closest('.kh-again')) { restart(); return; }
    const navBtn = el.closest<HTMLElement>('[data-nav]');
    if (navBtn && step === 6 && !navBtn.closest('[data-off]')) {
      show(navBtn.dataset.nav === 'people' ? S.people(share()) : S.home(SPENT + share().you, true, true), false);
      arm(HOLD * 2); return;
    }
    const t = el.closest<HTMLElement>('[data-target]'); if (t) act(t);
  };
  const onInput = () => { if (step === 6) arm(HOLD * 2); else if (!scanning && target()) arm(); };
  root.addEventListener('click', onClick);
  root.addEventListener('pointerdown', onInput); root.addEventListener('keydown', onInput);
  const onVis = () => { if (document.hidden) clearTimeout(idle); else if (!paused) arm(step === 6 ? HOLD : IDLE); };
  document.addEventListener('visibilitychange', onVis);

  fit(); go(1, false);
  return {
    goto: (n) => go(Math.max(1, Math.min(6, n)), false),
    restart,
    pause() { paused = true; clearTimeout(idle); },
    resume() { if (!paused) return; paused = false; arm(step === 6 ? HOLD : IDLE); },
    destroy() { dead = true; clear(); ro.disconnect(); document.removeEventListener('visibilitychange', onVis); host.innerHTML = ''; },
  };
}
