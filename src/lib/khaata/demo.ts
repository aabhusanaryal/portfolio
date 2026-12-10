// The Khaata demo, on Khaata's own screens. Two ways to use it:
// - the walkthrough: one evening's bill, split by photographing the receipt. One thing pulses at a time;
//   left alone for four seconds, the demo taps it itself, so the story always finishes.
// - exploring: tap anything that leads somewhere and the walkthrough steps aside. Every screen of the
//   app opens, reports included. "Start again", or "Split by receipt", brings the walkthrough back.
import './app.css';
import './demo.css';
import { BILL, FINAL, PEOPLE, type Person } from './data.ts';
import { shares } from './split.ts';
import * as S from './screens.ts';
import { SCREENS } from './design.ts';
import { handle, prepare, toast } from './proto.ts';

export interface Khaata { goto(stage: number): void; restart(): void; pause(): void; resume(): void; destroy(): void }

const EASE = 'cubic-bezier(0.23, 1, 0.32, 1)';
const IDLE = 4000, HOLD = 9000;
const EXPLORE = 'Exploring Khaata. Every screen opens; Money has the reports. "Start again" brings back the walkthrough.';

/** one state of the phone in the walkthrough. stage is its step dot, 1 to 5 */
interface Scene {
  stage: number;
  screen: string;           // which app screen it is, so Back and exploring know where they are
  caption: string;
  enter(): void;
  target?: string;          // the one thing to tap, by data-k
  tap?(el: HTMLElement): void;
  bill?: boolean;           // the paper bill lies beside the phone
  end?: boolean;
}

/** buttons in the design that lead somewhere but carry no link of their own: [screen, selector, text, goes to] */
const EXTRA: [string, string, RegExp, string][] = [
  ['Activity', '.round', /./, 'AddPayment'],
  ['Money', '.line', /^Scheduled/, 'Scheduled'],
  ['Money', '.round', /./, 'CardSetup'],
  ['NeedsYou', '.line', /Sunrise Card/, 'CardStatement'],
  ['NeedsYou', '.line', /NIC Asia/, 'Account'],
  ['NeedsYou', '.line', /came in/, 'Reconcile'],
  ['Trends', '.line', /^\s*Food/, 'CategoryMonth'],
  ['Person', '.line', /Link money/, 'Reconcile'],
  ['Account', '.line', /Statement|Sunrise/, 'CardStatement'],
];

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

  let at = 0, dead = false, paused = false, guided = true, touched = false, saved = false;
  let here = 'Main';
  const trail: string[] = [];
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

  /* ---- moving between screens: forward slides in from the right, back from the left ---- */
  const page = () => view.lastElementChild as HTMLElement;
  function show(html: string, how: 'push' | 'back' | 'none' = 'push') {
    const stale = [...view.children] as HTMLElement[], old = stale.pop() ?? null;
    stale.forEach((p) => p.remove());
    view.insertAdjacentHTML('beforeend', html);
    const next = page();
    prepare(next);
    const dx = how === 'back' ? -1 : 1;
    if (old) {
      if (how === 'none' || calm) old.remove();
      else { old.style.pointerEvents = 'none'; old.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translateX(${-24 * dx}px)` }], { duration: 200, easing: EASE }).onfinish = () => old.remove(); }
    }
    if (old && how !== 'none') next.animate(calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ opacity: 0, transform: `translateX(${28 * dx}px)` }, { opacity: 1, transform: 'none' }], { duration: calm ? 150 : 260, easing: EASE });
    return next;
  }
  const stagger = (els: Element[], gap = 60, delay = 0) => { if (!calm) els.forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 240, delay: delay + i * gap, easing: EASE, fill: 'backwards' })); };

  /* ---- exploring: any screen of the app, by name ---- */
  /** the payment screen is the design's own, with the walkthrough's two taps marked */
  const payment = () => SCREENS.Classify!
    .replace('data-open="people"', 'data-open="people" data-k="people"')
    .replace('<button class="line">Split by receipt', '<button class="line" data-k="split" data-go="SplitStart">Split by receipt');
  function render(id: string): string | undefined {
    const [name, who] = id.split(':') as [string, Person | undefined];
    if (name === 'Main') return S.home(saved ? share().you : null);
    if (name === 'Classify') return payment();
    if (name === 'People') return saved ? S.people(share()) : SCREENS.People;
    if (name === 'Person' && who && saved && who !== 'you') return S.person(SCREENS.Person!, who, share()[who], count()[who]);
    return SCREENS[name];
  }
  function open(id: string) {
    if (id.startsWith('Split')) { startAt(SCENES.findIndex((s) => s.screen === 'SplitStart')); return; }   // the split flow is the walkthrough
    const html = render(id);
    if (!html) { toast(page(), 'Not in this preview'); return; }
    if (id !== here) trail.push(here);
    here = id; show(html);
    cap.textContent = EXPLORE;
    if (id === 'Classify') root.setAttribute('data-bill', '');
    else root.removeAttribute('data-bill');
  }
  function back(fallback?: string) {
    const to = trail.pop() ?? fallback ?? 'Main', html = render(to);
    if (!html) return;
    here = to; show(html, 'back');
    root.toggleAttribute('data-bill', to === 'Classify');
  }
  function explore() {
    if (!guided) return;
    guided = false; clear();
    root.dataset.mode = 'explore';
    aim(undefined);
    root.removeAttribute('data-camera');
    cap.textContent = EXPLORE;
    root.querySelectorAll('[data-dot]').forEach((d) => d.removeAttribute('aria-current'));
  }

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
    if (SCENES[at]!.end || !guided) { if (!touched) restart(); return; }
    const t = screen.querySelector<HTMLElement>('[data-target]');
    if (!t) { arm(1000); return; }
    ripple(t); later(() => press(t), 240);
  }
  let onTap: ((el: HTMLElement) => void) | null = null;   // a scene's own tap, replaced when one scene has two taps
  function press(t: HTMLElement) {
    if (dead || !t.isConnected) return;
    t.removeAttribute('data-target');
    clearTimeout(idle);
    if (onTap) onTap(t); else go(at + 1);
  }

  /* ---- the evening, scene by scene ---- */
  const guessed = new Set<string>(['lime']);
  function retick(p: HTMLElement) {
    const tmp = document.createElement('div'); tmp.innerHTML = S.assign('Nisan', had, guessed);
    p.querySelector('.card')!.replaceWith(tmp.querySelector('.card')!);
    p.querySelector('.head')!.replaceWith(tmp.querySelector('.head')!);
  }
  /** a tap on any item row on Nisan's screen ticks or unticks him on it */
  function tickRow(row: HTMLElement) {
    const id = row.dataset.line!, on = had[id]?.includes('Nisan');
    had = { ...had, [id]: on ? had[id]!.filter((p) => p !== 'Nisan') : [...(had[id] ?? []), 'Nisan'] };
    guessed.delete(id);
    retick(page());
    cap.textContent = 'Tap "Confirm" when Nisan\'s items are right.';
    onTap = () => go(at + 1);
    aim('confirm'); arm();
  }
  const SCENES: Scene[] = [
    { stage: 1, screen: 'Main', caption: 'A bank message arrives. Tap it.', target: 'notif',
      enter() {
        show(S.home(null), 'none');
        later(() => {
          screen.insertAdjacentHTML('beforeend', S.notification());
          const b = screen.querySelector<HTMLElement>('.kh-notif')!;
          b.animate(calm ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: 'translateY(-120%)' }, { transform: 'none' }], { duration: calm ? 150 : 420, easing: EASE });
          aim('notif'); arm();
        }, 700);
      } },
    { stage: 1, screen: 'Classify', bill: true, caption: 'The payment is already in, read from the message. Tap "With people".', target: 'people', enter() { show(payment()); } },
    { stage: 1, screen: 'Classify', bill: true, caption: 'Tap "Split by receipt".', target: 'split',
      enter() { const p = page(); p.classList.add('sheeted'); p.querySelector('#people')!.classList.add('open'); } },
    { stage: 2, screen: 'SplitStart', bill: true, caption: 'Tap "Take photo".', target: 'photo', enter() { show(S.addBill()); } },
    { stage: 2, screen: 'SplitStart', bill: true, caption: 'The bill is on the table. Take the photo.', target: 'shutter',
      enter() { show(S.camera(S.bill())); root.setAttribute('data-camera', ''); },
      tap() { scan(); } },
    { stage: 2, screen: 'SplitReading', bill: true, caption: 'Reading the bill, on the phone.', enter() { readBill(); } },
    { stage: 3, screen: 'SplitItems', bill: true, caption: 'Every line was read, and it adds up to what the bank said. Tap "Next".', target: 'next',
      enter() { const p = show(S.items()); stagger([...p.querySelectorAll('.kh-in')], 60, 120); } },
    { stage: 3, screen: 'SplitPeople', caption: 'Prabigya, Aditya and Nisan were there. Tap "Tick by hand".', target: 'byhand', enter() { show(S.whoWasThere()); } },
    { stage: 4, screen: 'SplitAssign', caption: 'You, Prabigya and Aditya are done. Nisan had the mocha, not an espresso lime: untick it.', target: 'lime',
      enter() {
        had = { ...all(), mocha: ['Nisan'] }; guessed.clear(); guessed.add('lime');
        show(S.assign('Nisan', had, guessed));
        page().querySelector('[data-line="lime"]')!.setAttribute('data-k', 'lime');
      },
      tap(el) { tickRow(el); } },
    { stage: 5, screen: 'SplitResult', caption: 'Your share is what you spent. The rest is owed to you. Tap "Save".', target: 'save',
      enter() { const p = show(S.shares(share(), count())); stagger([...p.querySelectorAll('.kh-in')], 70, 120); } },
    { stage: 5, screen: 'People', caption: 'Saved. Now look around: Home counts only your share, and Money has the reports.', end: true,
      enter() { saved = true; const p = show(S.people(share())); stagger([...p.querySelectorAll('.kh-in')], 70, 120); } },
  ];

  /* the shutter: a line sweeps the bill in the camera, boxing each row it passes */
  function scan() {
    const p = page(), lens = p.querySelector<HTMLElement>('.kh-lens')!, sweep = p.querySelector<HTMLElement>('.kh-sweep')!;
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
    if (sc.screen !== here) trail.push(here);
    here = sc.screen;
    onTap = sc.tap ?? null;
    root.toggleAttribute('data-bill', !!sc.bill);
    root.dataset.stage = String(sc.stage);
    cap.textContent = sc.caption;
    root.querySelectorAll<HTMLElement>('[data-dot]').forEach((d) => { const k = +d.dataset.dot!; d.toggleAttribute('data-done', k < sc.stage); if (k === sc.stage) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current'); });
    opts.onStep?.(sc.stage);
    sc.enter();
    if (at === 0) return;                  // the notification arms itself once it has dropped in
    if (sc.end) { guided = false; root.dataset.mode = 'explore'; arm(HOLD); }
    else if (sc.target) { aim(sc.target); arm(); }
  }
  /** back into the walkthrough at scene n */
  function startAt(n: number) {
    guided = true; delete root.dataset.mode;
    if (n <= SCENES.findIndex((s) => s.stage === 4)) had = all();
    go(n);
  }
  function restart() { saved = false; trail.length = 0; here = 'Main'; guided = true; delete root.dataset.mode; had = all(); go(0); }
  const toStage = (n: number) => { saved = false; trail.length = 0; startAt(SCENES.findIndex((s) => s.stage === Math.max(1, Math.min(5, n)))); };

  /* ---- input ---- */
  const onClick = (e: Event) => {
    const el = e.target as HTMLElement;
    const dot = el.closest<HTMLElement>('[data-dot]'); if (dot) { touched = true; toStage(+dot.dataset.dot!); return; }
    if (el.closest('.kh-again')) { touched = true; restart(); return; }
    if (!el.closest('.kh-screen')) return;
    const hit = el.closest<HTMLElement>('button, a, [data-toggle], label, input, .kh-notif');
    if (!hit) return;
    e.preventDefault();
    touched = true;
    // the walkthrough's own taps
    const t = el.closest<HTMLElement>('[data-target]');
    if (guided && t) { press(t); return; }
    if (guided && SCENES[at]!.screen === 'SplitAssign') { const row = el.closest<HTMLElement>('[data-line]'); if (row) { tickRow(row); return; } }
    if (guided && el.closest('[data-k="photo"], .second') && SCENES[at]!.target === 'photo') { go(at + 1); return; }   // Choose photo works like Take photo
    // anything that leads somewhere: the walkthrough steps aside
    const to = el.closest<HTMLElement>('[data-go]'), link = el.closest<HTMLAnchorElement>('a[href$=".dc.html"]');
    const backBtn = el.closest('[data-back], [aria-label="Back"]');
    const extra = EXTRA.find(([s, sel, text]) => s === here.split(':')[0] && text.test(el.closest(sel)?.textContent ?? ''));
    if (to || link || backBtn || extra) {
      explore();
      if (backBtn) { const href = backBtn.getAttribute('href'); back(href ? href.replace('.dc.html', '') : undefined); return; }
      if (extra) { open(extra[3]); return; }
      if (to) { open(to.dataset.go!); return; }
      open(link!.getAttribute('href')!.replace('.dc.html', '')); return;
    }
    // everything else does what it does in the app: sheets, pills, switches
    if (handle(el)) return;
    toast(page(), guided ? 'Follow the pulsing button, or tap a tab to look around.' : 'Not in this preview');
  };
  const onKey = (e: KeyboardEvent) => {
    const t = (e.target as Element).closest?.<HTMLElement>('[data-target]');
    if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); touched = true; press(t); }
  };
  const onInput = () => { if (guided && screen.querySelector('[data-target]')) arm(); };
  root.addEventListener('click', onClick);
  root.addEventListener('keydown', onKey);
  root.addEventListener('pointerdown', onInput);
  const onVis = () => { if (document.hidden) clearTimeout(idle); else if (!paused && guided) arm(); };
  document.addEventListener('visibilitychange', onVis);

  fit(); restart();
  return {
    goto: toStage,
    restart,
    pause() { paused = true; clearTimeout(idle); },
    resume() { if (!paused) return; paused = false; if (guided) arm(); else if (SCENES[at]!.end && !touched) arm(HOLD); },
    destroy() { dead = true; clear(); ro.disconnect(); document.removeEventListener('visibilitychange', onVis); host.innerHTML = ''; },
  };
}
