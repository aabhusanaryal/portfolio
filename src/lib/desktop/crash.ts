// What deleting system32 does: a progress bar that gets to about 5%, the screen tearing while the sound sticks,
// a blue screen in our own words, and a restart. Runs once at a time; every timer goes through one list.
import { open, close, centred, wins, icon, reduce, type Win } from './wm';
import { play, stutter } from './sound';
import { fs, leaveGhost } from './apps';

let desk: HTMLElement, restart: () => void;
let running = false;
const SLOW = typeof location !== 'undefined' && new URLSearchParams(location.search).has('slow') ? 3 : 1;   // ?slow: watch it at a third of the speed

export function initCrash(root: HTMLElement, onRestart: () => void) {
  desk = root; restart = onRestart;
  document.addEventListener('desk:crash', () => crash());
}

const FILTER = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="xp-tear" x="-5%" y="0" width="110%" height="100%" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="0.0001 0.06" numOctaves="1" seed="1"/>
  <feComponentTransfer result="bands"><feFuncR type="discrete" tableValues="0.5 0.5 0.5 0.2 0.5 0.5 0.85 0.5 0.5 0.35 0.5 0.5 0.7 0.5"/><feFuncG type="discrete" tableValues="0.5"/></feComponentTransfer>
  <feDisplacementMap in="SourceGraphic" in2="bands" scale="0" xChannelSelector="R" yChannelSelector="G" result="torn"/>
  <feColorMatrix in="torn" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"/><feOffset dx="0" result="red"/>
  <feColorMatrix in="torn" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 1 0"/><feOffset dx="0" result="cyan"/>
  <feBlend in="red" in2="cyan" mode="screen"/>
</filter></svg>`;
const BLOCKS = '▒▓█░▚▞';

export function crash() {
  if (running) return;
  running = true;
  const timers: number[] = [];
  const at = (ms: number, fn: () => void) => { timers.push(window.setTimeout(fn, ms * SLOW)); };
  const calm = reduce();
  const names = fs.children('system32').map((x) => x.label);

  // 0: the delete starts, and gets nowhere
  let dlg: Win | null = open({ id: 'deleting', title: 'Deleting...', icon: 'trash', fixed: true, closable: false, body: (b) => {
    b.innerHTML = `<div class="dlg deleting"><div class="row">${icon('trash')}<div><p class="f">Deleting system32</p><p class="from">From 'WINDOWS'</p></div></div><div class="bar" aria-hidden="true"><i></i></div></div>`;
  } }, centred(380, 130));
  const fileLine = dlg.el.querySelector<HTMLElement>('.f')!, bar = dlg.el.querySelector<HTMLElement>('.bar')!;
  let k = 0;
  const cycle = window.setInterval(() => { fileLine.textContent = `Deleting ${names[k++ % Math.max(1, names.length)] ?? 'system32'}`; }, 120 * SLOW);
  at(700, () => { bar.innerHTML = '<i></i>'; });

  // 1400: it catches
  at(1400, () => { clearInterval(cycle); play('stop'); desk.style.cursor = 'wait'; desk.setAttribute('data-frozen', ''); });

  // 1500 to 3300: the picture tears and the sound sticks
  let hang: { stop(): void } | null = null, tick = 0, holder: HTMLElement | null = null;
  const scrambled = new Map<Element, string>();
  if (!calm) at(1500, () => {
    hang = stutter(1.8 * SLOW);
    holder = document.createElement('div'); holder.innerHTML = FILTER; document.body.appendChild(holder);
    const turb = holder.querySelector('feTurbulence')!, disp = holder.querySelector('feDisplacementMap')!, offs = holder.querySelectorAll('feOffset');
    const labels = [...desk.querySelectorAll('.ico .lbl, .tbar .tt, .tasks button span, .tile b')];
    const t0 = performance.now(), total = 1500 * SLOW;
    desk.style.filter = 'url(#xp-tear)';
    tick = window.setInterval(() => {
      const p = Math.min(1, (performance.now() - t0) / total);   // the last 300 ms hold a frozen frame
      if (p >= 1) { clearInterval(tick); return; }
      turb.setAttribute('seed', String(1 + Math.floor(Math.random() * 90)));
      turb.setAttribute('baseFrequency', `0.0001 ${(0.02 + Math.random() * 0.12).toFixed(3)}`);
      disp.setAttribute('scale', String(Math.round(40 + p * 260)));
      offs[0]!.setAttribute('dx', String(Math.round(-2 - p * 7))); offs[1]!.setAttribute('dx', String(Math.round(2 + p * 7)));
      desk.style.transform = Math.random() < 0.25 + p * 0.3 ? `translate(${Math.round((Math.random() - 0.5) * 14 * p)}px, ${Math.round((Math.random() - 0.5) * 6 * p)}px)` : '';
      for (const el of labels) if (Math.random() < 0.08 + p * 0.25) {
        if (!scrambled.has(el)) scrambled.set(el, el.textContent ?? '');
        const s = [...(el.textContent ?? '')]; const i = Math.floor(Math.random() * s.length);
        if (s.length) { s[i] = BLOCKS[Math.floor(Math.random() * BLOCKS.length)]!; el.textContent = s.join(''); }
      }
    }, 90);
  });

  // 3300: silence, and the blue screen
  let blue: HTMLElement | null = null, count = 0, finished = false;
  const end = () => {
    if (finished) return; finished = true;
    timers.forEach(clearTimeout); clearInterval(count); clearInterval(tick); clearInterval(cycle);
    document.removeEventListener('keydown', skip, true); document.removeEventListener('pointerdown', skip, true);
    hang?.stop(); holder?.remove();
    scrambled.forEach((text, el) => { el.textContent = text; });
    desk.style.filter = ''; desk.style.transform = ''; desk.style.cursor = ''; desk.removeAttribute('data-frozen');
    [...wins].forEach((w) => { if (w.id !== 'terminal') { w.closable = true; close(w); } });
    dlg = null;
    fs.restoreAll(); leaveGhost('system32');
    const black = document.createElement('div'); black.className = 'bsod off'; desk.appendChild(black);
    blue?.remove();
    window.setTimeout(() => { black.remove(); running = false; restart(); }, 400);
  };
  const skip = (e: Event) => { if (blue) { e.preventDefault(); e.stopPropagation(); end(); } };
  at(calm ? 1700 : 3300, () => {
    hang?.stop(); clearInterval(tick);
    desk.style.filter = ''; desk.style.transform = '';   // a clean cut: the blue screen itself does not tear
    blue = document.createElement('div');
    blue.className = 'bsod'; blue.setAttribute('role', 'alertdialog'); blue.setAttribute('aria-label', 'The computer has crashed'); blue.tabIndex = -1;
    blue.innerHTML = `<div><p>aabhusan-pc has stopped.</p>
      <p>system32 could not be found. It was there a minute ago.</p>
      <p>If this is the first time you have seen this screen, do not delete system32 again.</p>
      <p>Writing down what happened: <span class="n">0</span>%</p><p class="k">Press any key to start again.</p></div>`;
    desk.appendChild(blue); blue.focus({ preventScroll: true });
    if (calm) blue.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
    const n = blue.querySelector('.n')!; let v = 0;
    count = window.setInterval(() => { v = Math.min(100, v + 1 + Math.floor(Math.random() * 4)); n.textContent = String(v); if (v >= 100) clearInterval(count); }, 70 * SLOW);
    window.setTimeout(() => { document.addEventListener('keydown', skip, true); document.addEventListener('pointerdown', skip, true); }, 500);
  });
  at((calm ? 1700 : 3300) + 3500, end);
}
