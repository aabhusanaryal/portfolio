// The Khaata demo: one evening's bill, split by photographing the receipt, on Khaata's own screens.
// One thing pulses at a time and only that can be tapped. Left alone for four seconds, the demo taps it
// itself, so the story always finishes; at the end it waits, then starts over.
import './app.css';
import './demo.css';
import { BILL, FINAL, PEOPLE, type Person } from './data.ts';
import { shares } from './split.ts';
import * as S from './screens.ts';

export interface Khaata { goto(stage: number): void; restart(): void; pause(): void; resume(): void; destroy(): void }

const EASE = 'cubic-bezier(0.23, 1, 0.32, 1)';
const IDLE = 4000, HOLD = 7000;

/** one state of the phone. stage is the step dot it belongs to, 1 to 5 */
interface Scene {
  stage: number;
  caption: string;
  enter(): void;
  target?: string;          // the one thing to tap, by data-k
  tap?(): void;             // what tapping it does; default: the next scene
  end?: boolean;
}

const FONTS = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Plus+Jakarta+Sans:wght@700;800&display=swap';
function loadFonts() {
  if (document.querySelector(`link[href="${FONTS}"]`)) return;
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = FONTS; document.head.appendChild(l);
}

export function mountKhaata(host: HTMLElement, opts: { frame: boolean; onStep?: (n: number) => void }): Khaata {
  loadFonts();
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  host.innerHTML = `<div class="kh" ${opts.frame ? 'data-frame' : ''}>
    <div class="kh-stage"><div class="kh-scene">
      <div class="kh-phone"><div class="kh-screen kh-app"><div class="kh-status" aria-hidden="true"><span>8:14</span><span class="kh-sig"><i></i><i></i><i></i><i></i><b></b></span></div><div class="kh-view"></div></div></div>
      <div class="kh-bill" aria-label="A restaurant bill for NPR 4,972.00">${S.bill()}</div>
    </div></div>
    <div class="kh-foot"><p class="kh-cap" aria-live="polite"></p>
      <div class="kh-dots" role="group" aria-label="Steps">${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-dot="${n}" aria-label="Step ${n}"></button>`).join('')}</div>
      <button type="button" class="kh-again">Start again</button></div></div>`;
  const root = host.firstElementChild as HTMLElement, scene = root.querySelector<HTMLElement>('.kh-scene')!, stage = root.querySelector<HTMLElement>('.kh-stage')!;
  const screen = root.querySelector<HTMLElement>('.kh-screen')!, view = root.querySelector<HTMLElement>('.kh-view')!, cap = root.querySelector<HTMLElement>('.kh-cap')!;

  let at = 0, dead = false, paused = false;
  let had: Record<string, Person[]> = {};
  const timers = new Set<number>();
  const later = (fn: () => void, ms: number) => { const t = window.setTimeout(() => { timers.delete(t); if (!dead) fn(); }, ms); timers.add(t); return t; };
  const clear = () => { timers.forEach(clearTimeout); timers.clear(); };
  const all = () => Object.fromEntries(BILL.lines.map((l) => [l.id, [...PEOPLE]])) as Record<string, Person[]>;
  const share = () => shares(BILL, had);
  const count = () => Object.fromEntries(PEOPLE.map((p) => [p, BILL.lines.filter((l) => had[l.id]?.includes(p)).length])) as Record<Person, number>;

  /* ---- size: the phone is drawn at 390 x 780 and scaled to fit ---- */
  const fit = () => {
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    if (opts.frame) scene.style.transform = `translate(-50%, -50%) scale(${Math.min(1.1, w / 760, h / 830)})`;
    else { const k = w / 390; scene.style.transform = `scale(${k})`; scene.style.height = `${h / k}px`; }
  };
  const ro = new ResizeObserver(fit); ro.observe(stage);

  /* ---- moving between screens: forward slides in from the right, as in the app ---- */
  const page = () => view.lastElementChild as HTMLElement | null;
  function show(html: string, animate = true) {
    const stale = [...view.children] as HTMLElement[], old = stale.pop() ?? null;
    stale.forEach((p) => p.remove());
    view.insertAdjacentHTML('beforeend', html);
    const next = page()!;
    if (old) {
      if (!animate || calm) old.remove();
      else { old.style.pointerEvents = 'none'; old.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(-24px)' }], { duration: 200, easing: EASE }).onfinish = () => old.remove(); }
    }
    if (animate && old) next.animate(calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: 'translateX(28px)' }, { opacity: 1, transform: 'none' }], { duration: calm ? 150 : 260, easing: EASE });
    return next;
  }
  const stagger = (els: Element[], gap = 60, delay = 0) => { if (!calm) els.forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 240, delay: delay + i * gap, easing: EASE, fill: 'backwards' })); };

  /* ---- the one thing to tap ---- */
  function aim(k: string | undefined) {
    root.querySelectorAll<HTMLElement>('[data-target]').forEach((e) => { e.removeAttribute('data-target'); e.tabIndex = -1; });
    if (!k) return;
    const el = screen.querySelector<HTMLElement>(`[data-k="${k}"]`);
    if (!el) return;
    el.setAttribute('data-target', ''); el.tabIndex = 0; (el as HTMLButtonElement).disabled = false;
    reveal(el, 600);
  }
  /** scroll the screen, and only the screen, until el is in view with some room below it */
  function reveal(el: HTMLElement, wait = 0) {
    const box = el.closest<HTMLElement>('.scroll'); if (!box) return;
    later(() => {
      const r = el.getBoundingClientRect(), b = box.getBoundingClientRect(), k = b.height / box.clientHeight || 1;
      const over = (r.bottom - b.bottom) / k + 24;
      if (over > 0) box.scrollTo({ top: box.scrollTop + over, behavior: calm ? 'auto' : 'smooth' });
    }, wait);
  }
  let idle = 0;
  const arm = (ms = IDLE) => { clearTimeout(idle); timers.delete(idle); if (!paused && !dead && !document.hidden) idle = later(auto, ms); };
  function ripple(el: Element) {
    const r = el.getBoundingClientRect(), s = screen.getBoundingClientRect(), k = s.width / screen.offsetWidth || 1, dot = document.createElement('i');
    dot.className = 'kh-ghost'; dot.style.left = `${(r.left + r.width / 2 - s.left) / k}px`; dot.style.top = `${(r.top + r.height / 2 - s.top) / k}px`;
    screen.appendChild(dot);
    dot.animate([{ opacity: 0.5, transform: 'translate(-50%, -50%) scale(.4)' }, { opacity: 0, transform: 'translate(-50%, -50%) scale(1.6)' }], { duration: 380, easing: 'ease-out' }).onfinish = () => dot.remove();
  }
  function auto() {
    if (SCENES[at]!.end) { restart(); return; }
    const t = screen.querySelector<HTMLElement>('[data-target]');
    if (!t) { arm(1000); return; }
    ripple(t); later(() => press(t), 240);
  }
  let onTap: (() => void) | null = null;   // a scene's own tap, replaced when one scene has two taps
  function press(t: HTMLElement) {
    if (dead || !t.isConnected || !t.hasAttribute('data-target')) return;
    t.removeAttribute('data-target');
    clearTimeout(idle);
    if (onTap) onTap(); else go(at + 1);
  }

  /* ---- the evening, scene by scene ---- */
  const guessed = new Set<string>(['lime']);
  const SCENES: Scene[] = [
    { stage: 1, caption: 'A bank message arrives. Tap it.', target: 'notif',
      enter() {
        show(S.home(null, false), false);
        later(() => {
          screen.insertAdjacentHTML('beforeend', S.notification());
          const b = screen.querySelector<HTMLElement>('.kh-notif')!;
          b.animate(calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: 'translateY(-120%)' }, { transform: 'none' }], { duration: calm ? 150 : 420, easing: EASE });
          aim('notif'); arm();
        }, 700);
      } },
    { stage: 1, caption: 'The payment is already in, read from the message. Tap "With people".', target: 'people', enter() { show(S.payment()); } },
    { stage: 1, caption: 'Tap "Split by receipt".', target: 'split',
      enter() { const p = page()!; p.classList.add('sheeted'); p.querySelector('.sheet')!.classList.add('open'); } },
    { stage: 2, caption: 'Tap "Take photo".', target: 'photo', enter() { show(S.addBill()); } },
    { stage: 2, caption: 'The bill is on the table. Take the photo.', target: 'shutter',
      enter() { show(S.camera(S.bill())); root.setAttribute('data-camera', ''); },
      tap() { scan(); } },
    { stage: 2, caption: 'Reading the bill, on the phone.', enter() { readBill(); } },
    { stage: 3, caption: 'Every line was read, and it adds up to what the bank said. Tap "Next".', target: 'next',
      enter() { const p = show(S.items()); stagger([...p.querySelectorAll('.kh-in')], 60, 120); } },  // aim() scrolls Next into view
    { stage: 3, caption: 'Prabigya, Aditya and Nisan were there. Tap "Tick by hand".', target: 'byhand', enter() { show(S.whoWasThere()); } },
    { stage: 4, caption: 'You, Prabigya and Aditya are done. Nisan had the mocha, not an espresso lime: untick it.', target: 'lime',
      enter() {
        had = { ...all(), mocha: ['Nisan'] };
        show(S.assign('Nisan', had, guessed));
        page()!.querySelector('[data-line="lime"]')!.setAttribute('data-k', 'lime');
      },
      tap() {
        had = { ...had, ...FINAL };
        const p = page()!, tmp = document.createElement('div');
        tmp.innerHTML = S.assign('Nisan', had, guessed);
        p.querySelector('.card')!.replaceWith(tmp.querySelector('.card')!);
        p.querySelector('.head')!.replaceWith(tmp.querySelector('.head')!);
        cap.textContent = 'Tap "Confirm".';
        onTap = null;
        aim('confirm'); arm();
      } },
    { stage: 5, caption: 'Your share is what you spent. The rest is owed to you. Tap "Save".', target: 'save',
      enter() { had = { ...all(), ...FINAL }; const p = show(S.shares(share(), count())); stagger([...p.querySelectorAll('.kh-in')], 70, 120); } },
    { stage: 5, caption: 'Saved. Home and People below now show it.', end: true,
      enter() { const p = show(S.people(share())); stagger([...p.querySelectorAll('.kh-in')], 70, 120); } },
  ];

  /* the shutter: a line sweeps the bill in the camera, boxing each row it passes */
  function scan() {
    const p = page()!, lens = p.querySelector<HTMLElement>('.kh-lens')!, sweep = p.querySelector<HTMLElement>('.kh-sweep')!;
    if (calm) { go(at + 1); return; }
    lens.animate([{ opacity: 1 }, { opacity: 0.35 }, { opacity: 1 }], { duration: 160 });
    lens.setAttribute('data-scanning', '');
    sweep.animate([{ transform: 'translateY(0)' }, { transform: `translateY(${lens.clientHeight}px)` }], { duration: 900, easing: 'linear' });
    const box = lens.getBoundingClientRect();
    p.querySelectorAll<HTMLElement>('.kb-item').forEach((r) => later(() => r.setAttribute('data-read', ''), Math.max(0, Math.min(1, (r.getBoundingClientRect().top - box.top) / (box.height || 1))) * 900));
    later(() => go(at + 1), 1050);
  }
  /* Reading: the three checks tick over, then the items come up */
  function readBill() {
    const p = show(S.reading()), rows = [...p.querySelectorAll<HTMLElement>('[data-r]')];
    const tick = (i: number) => {
      rows[i]!.classList.remove('wait'); rows[i]!.querySelector('.val')!.innerHTML = S.readTick;
      const n = rows[i + 1]; if (n) { n.classList.remove('wait'); n.querySelector('.val')!.innerHTML = '<i class="spin"></i>'; }
    };
    const gap = calm ? 250 : 550;
    [0, 1, 2].forEach((i) => later(() => tick(i), gap * (i + 1)));
    later(() => go(at + 1), gap * 4 + 150);
  }

  function go(n: number) {
    clear(); at = Math.max(0, Math.min(SCENES.length - 1, n));
    screen.querySelector('.kh-notif')?.remove();
    root.removeAttribute('data-camera');
    const sc = SCENES[at]!;
    onTap = sc.tap ?? null;
    root.dataset.stage = String(sc.stage);
    cap.textContent = sc.caption;
    root.querySelectorAll<HTMLElement>('[data-dot]').forEach((d) => { const k = +d.dataset.dot!; d.toggleAttribute('data-done', k < sc.stage); if (k === sc.stage) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current'); });
    opts.onStep?.(sc.stage);
    sc.enter();
    if (at === 0) return;                  // the notification arms itself once it has dropped in
    if (sc.end) arm(HOLD);
    else if (sc.target) { aim(sc.target); arm(); }
  }
  function restart() { had = all(); go(0); }
  const toStage = (n: number) => { had = all(); go(SCENES.findIndex((s) => s.stage === Math.max(1, Math.min(5, n)))); };

  /* ---- input ---- */
  const onClick = (e: Event) => {
    const el = e.target as Element;
    const dot = el.closest<HTMLElement>('[data-dot]'); if (dot) { toStage(+dot.dataset.dot!); return; }
    if (el.closest('.kh-again')) { restart(); return; }
    const navBtn = el.closest<HTMLElement>('[data-nav]');
    if (navBtn && SCENES[at]!.end) {
      show(navBtn.dataset.nav === 'people' ? S.people(share()) : S.home(share().you, true), false);
      arm(HOLD * 2); return;
    }
    const t = el.closest<HTMLElement>('[data-target]'); if (t) press(t);
  };
  const onKey = (e: KeyboardEvent) => {
    const t = (e.target as Element).closest?.<HTMLElement>('[data-target]');
    if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); press(t); }
  };
  const onInput = () => { if (SCENES[at]!.end) arm(HOLD * 2); else if (screen.querySelector('[data-target]')) arm(); };
  root.addEventListener('click', onClick);
  root.addEventListener('keydown', onKey);
  root.addEventListener('pointerdown', onInput);
  const onVis = () => { if (document.hidden) clearTimeout(idle); else if (!paused) arm(SCENES[at]!.end ? HOLD : IDLE); };
  document.addEventListener('visibilitychange', onVis);

  fit(); restart();
  return {
    goto: toStage,
    restart,
    pause() { paused = true; clearTimeout(idle); },
    resume() { if (!paused) return; paused = false; arm(SCENES[at]!.end ? HOLD : IDLE); },
    destroy() { dead = true; clear(); ro.disconnect(); document.removeEventListener('visibilitychange', onVis); host.innerHTML = ''; },
  };
}
