// Entry for the desktop: the terminal window, icons, start menu, clock, the landing, and the idle easter egg.
import { initWM, adopt, centred, focus, restore, minimize, reduce, phone, icon, type Win } from './wm';
import { initApps, openItem, requestDelete, itemMenu, onBin, setFatal, fs, type DeskBoot } from './apps';
import { initCrash, crash } from './crash';
import { muted, setMuted } from './sound';

const boot = JSON.parse(document.getElementById('desk-boot')!.textContent!) as DeskBoot;
const desk = document.getElementById('desk')!;
const EASE = 'cubic-bezier(0.23, 1, 0.32, 1)';
initWM(desk); initApps(boot);

/* ---------- the terminal window (holds the session) ---------- */
const termEl = document.getElementById('win-terminal')!;
const restoredGeom = () => centred(Math.min(1260, desk.clientWidth * 0.88), Math.min(800, (desk.clientHeight - 30) * 0.9));
const term: Win = adopt(termEl, { title: "aabhusan's terminal", icon: 'terminal', ...restoredGeom(), max: termEl.hasAttribute('data-max'), closable: false });
// the restored size follows the screen until the visitor drags it
window.addEventListener('resize', () => { if (!term.max) { Object.assign(term, restoredGeom()); } });
focus(term);

/* ---------- desktop icons ---------- */
const icons = [...desk.querySelectorAll<HTMLButtonElement>('.ico')];
const select = (b: HTMLElement | null) => icons.forEach((x) => x.setAttribute('aria-selected', String(x === b)));
const openIcon = (b: HTMLElement) => { select(null); openItem(b.dataset.id!, b); if (b.dataset.id === 'terminal') { if (term.min) restore(term); else focus(term); } };
const coarse = matchMedia('(pointer: coarse)');
icons.forEach((b) => {
  b.addEventListener('click', () => (coarse.matches ? openIcon(b) : select(b)));
  b.addEventListener('dblclick', () => openIcon(b));
  b.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') { e.preventDefault(); openIcon(b); return; }
    if (e.key === 'Delete') { e.preventDefault(); requestDelete(b.dataset.id!, b); return; }
    const live = icons.filter((x) => x.isConnected), k = live.indexOf(b);
    const d = ({ ArrowDown: 1, ArrowUp: -1, ArrowRight: phone() ? 1 : 0, ArrowLeft: phone() ? -1 : 0 } as Record<string, number>)[e.key];
    if (d) { e.preventDefault(); const n = live[Math.max(0, Math.min(live.length - 1, k + d))]!; n.focus(); select(n); }
  });
});

// right-click, or a long press on touch, opens the item's menu
let pressT = 0, pressed = false;
icons.forEach((b) => {
  b.addEventListener('contextmenu', (e) => { e.preventDefault(); select(b); itemMenu(b.dataset.id!, e.clientX, e.clientY, b); });
  b.addEventListener('pointerdown', (e) => {
    pressed = false; clearTimeout(pressT);
    if (e.pointerType !== 'mouse') pressT = window.setTimeout(() => { pressed = true; select(b); itemMenu(b.dataset.id!, e.clientX, e.clientY, b); }, 500);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((n) => b.addEventListener(n, () => clearTimeout(pressT)));
  b.addEventListener('click', (e) => { if (pressed) { pressed = false; e.stopImmediatePropagation(); } }, true);
});
// what has been deleted leaves the desktop; the bin fills up
onBin(() => {
  icons.forEach((b) => { b.parentElement!.hidden = !fs.has(b.dataset.id!); });
  const img = desk.querySelector<HTMLImageElement>('.ico[data-id="bin"] img'), n = fs.get('bin')!.icon;
  if (img && !img.src.includes(`/${n}-32`)) { img.src = `/icons/${n}-32.png`; img.srcset = `/icons/${n}-64.png 2x`; }
});

/* ---------- start menu ---------- */
const startBtn = document.getElementById('start')!, menu = document.getElementById('startmenu')!;
const setStart = (openIt: boolean) => { menu.toggleAttribute('data-closed', !openIt); startBtn.setAttribute('aria-expanded', String(openIt)); if (openIt) menu.querySelector<HTMLElement>('[role="menuitem"]')?.focus(); };
startBtn.addEventListener('click', () => setStart(menu.hasAttribute('data-closed')));
menu.querySelectorAll<HTMLElement>('button[data-id]').forEach((b) => b.addEventListener('click', () => {
  setStart(false);
  const id = b.dataset.id!;
  if (id === 'terminal') { if (term.min) restore(term); else focus(term); } else openItem(id, startBtn);
}));
menu.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setStart(false)));
menu.addEventListener('keydown', (e) => {
  const list = [...menu.querySelectorAll<HTMLElement>('[role="menuitem"]')], k = list.indexOf(document.activeElement as HTMLElement);
  if (e.key === 'Escape') { setStart(false); startBtn.focus(); }
  const d = ({ ArrowDown: 1, ArrowUp: -1 } as Record<string, number>)[e.key];
  if (d) { e.preventDefault(); list[(k + d + list.length) % list.length]!.focus(); }
});
desk.addEventListener('pointerdown', (e) => {
  const t = e.target as HTMLElement;
  if (!t.closest('#startmenu, #start')) setStart(false);
  if (!t.closest('.ico')) select(null);
});

/* ---------- wifi: borrowed, and barely there ---------- */
const wifi = document.getElementById('wifi')!;
wifi.addEventListener('click', () => balloon(`${wifi.querySelector('svg')!.outerHTML}Wireless Network Connection`, "Connected to: Neighbour's WiFi<br>Speed: 1.0 Mbps<br>Signal Strength: Very Low"));

/* ---------- e-mail links in the terminal open the New Message window (modified clicks still go straight to mailto) ---------- */
termEl.addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('a[href^="mailto:"]');
  if (!a || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault(); openItem('mail', a);
});

/* ---------- clock ---------- */
const clock = document.getElementById('clock')!;
const tick = () => { clock.textContent = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }); };
tick(); setInterval(tick, 15000);

/* ---------- landing: desktop, icons, then the terminal types its welcome ---------- */
const welcome = document.getElementById('welcome');
const root = document.documentElement;
function typeWelcome() {
  if (!welcome || reduce()) return;
  const text = boot.welcome;
  welcome.innerHTML = '<span></span><i class="cur" aria-hidden="true"></i>';
  const span = welcome.firstElementChild!;
  document.documentElement.setAttribute('data-welcome', '');   // one caret at a time: the prompt's waits for the welcome line
  let k = 0;
  const step = () => {
    span.textContent = text.slice(0, ++k);
    if (k < text.length) { setTimeout(step, 34); return; }
    setTimeout(() => { welcome.textContent = text; document.documentElement.removeAttribute('data-welcome'); }, 380);
  };
  setTimeout(step, 360);
}

/* ---------- scrolling over the right pane: light up the left pane's scrollbar for a moment ---------- */
const log = document.getElementById('log'), stagePane = termEl.querySelector('.stage');
let hintT = 0;
stagePane?.addEventListener('wheel', () => {
  if (!log || root.hasAttribute('data-intro')) return;
  log.setAttribute('data-hint', ''); clearTimeout(hintT); hintT = window.setTimeout(() => log.removeAttribute('data-hint'), 1400);
}, { passive: true });

/* ---------- intro: the first interaction in the terminal runs /whoami ---------- */
function armIntro() {
  let done = false;
  const reveal = (typed: boolean) => {
    if (done) return; done = true;
    ['keydown', 'pointerdown', 'wheel', 'touchstart'].forEach((t) => document.removeEventListener(t, onAny, true));
    const cmd = document.getElementById('whoami-cmd'), arg = cmd?.querySelector<HTMLElement>('.arg');
    const show = () => {
      root.removeAttribute('data-intro');
      if (reduce()) return;
      const parts = [...document.querySelectorAll<HTMLElement>('#whoami > :not(.welcome, .cmd, .anykey, .look), .promptbar')];
      const delays = [0, 60, 100, 135, 165, 190, 215, 240];
      parts.forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
        { duration: 280, delay: delays[i] ?? 240 + i * 20, easing: EASE, fill: 'backwards' }));
    };
    if (!typed || reduce() || !arg) { show(); return; }
    // type the command where the caret was, then show its output
    const text = arg.textContent ?? '';
    arg.textContent = ''; root.setAttribute('data-typing', '');
    let k = 0;
    const step = () => {
      arg.textContent = text.slice(0, ++k);
      if (k < text.length) { setTimeout(step, 28); return; }
      setTimeout(() => { root.removeAttribute('data-typing'); show(); }, 90);
    };
    step();
  };
  // keys that move or open something skip the typing, so they act at once
  const instant = new Set(['j', 'k', 'ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', '/', 'g', 'x', '3', 't', 'Tab']);
  function onAny(e: Event) {
    const t = e.target as HTMLElement;
    if (e.type === 'keydown') {
      const ke = e as KeyboardEvent;
      if (['Shift', 'Control', 'Alt', 'Meta'].includes(ke.key) || !termEl.hasAttribute('data-active') || termEl.hasAttribute('data-min')) return;
      if (t.closest('.win') && !termEl.contains(t) || t.closest('#startmenu, .icons, .taskbar')) return;
      reveal(!instant.has(ke.key));
      return;
    }
    if (!t.closest('#win-terminal .wbody')) return;
    reveal(e.type !== 'wheel');
  }
  ['keydown', 'pointerdown', 'wheel', 'touchstart'].forEach((t) => document.addEventListener(t, onAny, { capture: true, passive: true }));
}
if (root.hasAttribute('data-intro')) armIntro();
// /clear: the screen goes back to the welcome line until the next key
// phrases in the terminal that open a desktop item (the clipping, the game)
const plink = (e: Event) => (e.target as Element | null)?.closest<HTMLElement>('.plink[data-open]');
document.addEventListener('click', (e) => { const b = plink(e); if (b) openItem(b.dataset.open!, b); });
document.addEventListener('keydown', (e) => { const b = plink(e); if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); openItem(b.dataset.open!, b); } }, true);
document.addEventListener('tty:clear', () => {
  if (root.hasAttribute('data-intro')) return;
  const lg = document.getElementById('log');
  if (lg) lg.scrollTo({ top: 0, behavior: 'instant' });
  root.setAttribute('data-intro', '');
  setTimeout(armIntro, 0);   // after the Enter that ran /clear has finished
});

const seen = (() => { try { return sessionStorage.getItem('xp-landed') === '1'; } catch { return true; } })();
function land() {
  termEl.style.visibility = 'hidden';
  desk.querySelector('.wall')!.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' });
  const delays = [0, 40, 70, 110, 140, 190, 220, 260, 290, 320];
  icons.forEach((ic, k) => ic.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay: 180 + (delays[k] ?? 320 + k * 30), easing: EASE, fill: 'backwards' }));
  setTimeout(() => {
    termEl.style.visibility = '';
    const tb = term.task?.getBoundingClientRect(), wr = termEl.getBoundingClientRect();
    termEl.style.transformOrigin = tb ? `${tb.left + tb.width / 2 - wr.left}px ${tb.top - wr.top}px` : 'center';
    termEl.animate([{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: EASE });
    typeWelcome();
  }, 620);
}
if (boot.landing && !seen && !reduce()) {
  try { sessionStorage.setItem('xp-landed', '1'); } catch { /* private mode */ }
  land();
}

// a deep link to something on the desktop: the terminal steps aside and it opens
if (boot.open) { minimize(term); openItem(boot.open, null, { instant: true }); }

/* ---------- system32: deleting it crashes the desktop, which then starts again from the welcome line ---------- */
initCrash(desk, () => {
  if (term.min) restore(term);
  focus(term); select(null); setStart(false);
  document.getElementById('log')?.scrollTo({ top: 0, behavior: 'instant' });
  if (!root.hasAttribute('data-intro')) { root.setAttribute('data-intro', ''); armIntro(); }
  if (!reduce()) land();
});
setFatal(crash);

/* ---------- volume: the tray speaker mutes the few sounds there are ---------- */
const vol = document.getElementById('vol');
if (vol) {
  const paint = () => {
    const off = muted(), n = off ? 'volume-muted' : 'volume', img = vol.querySelector('img')!;
    img.src = `/icons/${n}-16.png`; img.srcset = `/icons/${n}-32.png 2x`;
    vol.setAttribute('aria-pressed', String(off)); vol.title = off ? 'Volume (muted)' : 'Volume';
  };
  vol.addEventListener('click', () => { setMuted(!muted()); paint(); });
  paint();
}

/* ---------- idle easter egg: "Installing Updates" ---------- */
let idleT = 0, showing = false;
const arm = () => { clearTimeout(idleT); idleT = window.setTimeout(showUpdate, boot.idleMinutes * 60_000); };
['pointermove', 'pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'].forEach((t) => document.addEventListener(t, () => { if (!showing) arm(); }, { passive: true, capture: true }));
document.addEventListener('visibilitychange', () => { if (document.hidden) clearTimeout(idleT); else if (!showing) arm(); });
arm();

function showUpdate() {
  if (showing || document.hidden) return;
  showing = true; setStart(false);
  const u = document.createElement('div');
  u.className = 'upd'; u.setAttribute('role', 'alertdialog'); u.setAttribute('aria-label', 'Installing updates'); u.tabIndex = -1;
  u.innerHTML = `<div class="band t"></div><div class="mid"><h2>Installing Updates...</h2><p class="n">Installing update 1 of 12...</p><div class="prog" aria-hidden="true"></div>
    <p>Do not turn off or unplug your computer.<br>Your computer will restart automatically.</p></div><div class="band b"></div>`;
  desk.appendChild(u); u.focus({ preventScroll: true });
  if (!reduce()) u.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, easing: 'ease' });
  const prog = u.querySelector('.prog')!, n = u.querySelector('.n')!;
  let k = 0, upd = 1, t = 0;
  const step = () => {
    k = (k + 1) % 22; prog.innerHTML = '<i></i>'.repeat(k);
    if (k === 0 && upd < 12) n.textContent = `Installing update ${++upd} of 12...`;
    t = window.setTimeout(step, 160 + (k % 5) * 90);
  };
  step();
  const end = () => {
    ['pointermove', 'pointerdown', 'keydown', 'touchstart'].forEach((e) => document.removeEventListener(e, end, true));
    clearTimeout(t);
    const fin = () => { u.remove(); showing = false; balloon(); arm(); };
    if (reduce()) fin(); else u.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, easing: 'ease-out' }).onfinish = fin;
  };
  setTimeout(() => ['pointermove', 'pointerdown', 'keydown', 'touchstart'].forEach((e) => document.addEventListener(e, end, true)), 700);
}
function balloon(head = `${icon('update', 16)}Updates postponed`, body = "It's 2008. They would have taken all night anyway.") {
  desk.querySelector('.balloon')?.remove();
  const b = document.createElement('div');
  b.className = 'balloon'; b.setAttribute('role', 'status');
  b.innerHTML = `<b>${head}</b>${body}<button type="button" class="bx" aria-label="Close">✕</button>`;
  desk.appendChild(b);
  if (!reduce()) b.animate([{ opacity: 0, transform: 'scale(.96) translateY(4px)' }, { opacity: 1, transform: 'none' }], { duration: 200, easing: EASE });
  const go = () => { if (!b.isConnected) return; if (reduce()) b.remove(); else b.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150 }).onfinish = () => b.remove(); };
  b.querySelector('.bx')!.addEventListener('click', go); setTimeout(go, 6000);
}

