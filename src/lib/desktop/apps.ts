// What each desktop item opens: explorer, Notepad, System Properties, picture viewer, pdf reader, the ball game,
// the shortcuts that point at games that were never copied over, and plain message boxes. Deleting lives here too.
import type { DesktopItem } from '../../content/desktop';
import { open, find, focus, restore, close, centred, cascade, setTitle, resizeTo, icon, reduce, type Win, type OpenOpts } from './wm';
import { createFs, link, holds, type Fs } from './fs';
import { play } from './sound';

export interface DeskBoot {
  root: DesktopItem;
  system: { os: string[]; owner: string; maker: string[]; computerName: string; workgroup: string; disk: { label: string; freeGB: number; totalGB: number } };
  startLinks: { label: string; href: string }[];
  idleMinutes: number;
  welcome: string;
  mail: { to: string; subject: string; body: string };
  landing: boolean;
  open?: string;      // an item to open on arrival (a deep link such as /projects/khaata)
}

let B: DeskBoot;
const timers = new Set<number>();
const later = (fn: () => void, ms: number) => { const t = window.setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export let fs: Fs;
export function initApps(boot: DeskBoot) {
  B = boot; fs = createFs(link(boot.root), ['bin']);
  fs.onChange(() => { fs.get('bin')!.icon = fs.binned().length || ghosts.length ? 'trash-full' : 'trash'; explorers.forEach(render); });
}
const item = (id: string) => fs.get(id);
const coarse = () => matchMedia('(pointer: coarse)').matches;
/** set by the crash module: what happens when the thing being deleted holds system32 */
let onFatal: (() => void) | null = null;
export const setFatal = (fn: () => void) => { onFatal = fn; };
/** shown in the bin without being in the tree (what a crash leaves behind) */
const ghosts: { id: string; label: string; icon: string }[] = [];
export function leaveGhost(label: string, ic = 'folder') { if (!ghosts.some((g) => g.label === label)) ghosts.push({ id: `ghost-${label}`, label, icon: ic }); fs.get('bin')!.icon = 'trash-full'; explorers.forEach(render); binChanged?.(); }
let binChanged: (() => void) | null = null;
export const onBin = (fn: () => void) => { binChanged = fn; fs.onChange(fn); };

/** open (or bring back) whatever lives at `id` */
export function openItem(id: string, from?: Element | null, o: OpenOpts = {}): Win | undefined {
  const existing = find(id);
  if (existing) { if (existing.min) restore(existing); else focus(existing); return existing; }
  const it = item(id), opts = { ...o, from: from ?? o.from };
  if (id === 'props') return sysProps(opts);
  if (!it || !fs.has(id)) return;
  if (id === 'dvd') return message('dvd', 'D:\\ is not accessible', 'Please insert a disc into drive D:.', 'warning', opts);
  switch (it.kind) {
    case 'computer': case 'folder': case 'drive': return browse(id, opts);
    case 'text': return notepad(it, opts);
    case 'swf': return message(`err-${id}`, it.label, `Cannot play '${it.label}'. The plug-in that ran it was switched off for good in 2020.`, 'warning', opts);
    case 'app': return it.app === 'khaata' ? khaata(it, opts) : it.app === 'kshetra' ? kshetra(it, opts) : it.app === 'marga' ? marga(it, opts) : undefined;
    case 'sysfile': return message(`err-${id}`, it.label, `Windows cannot open '${it.label}'. It is a file the system uses.`, 'warning', opts);
    case 'image': return picture(it, opts);
    case 'pdf': return pdf(it, opts);
    case 'game': return game(it, opts);
    case 'shortcut': return shortcut(it, opts);
    case 'mail': return mail(it, opts);
    default: return;
  }
}

/* ---------- explorer: one window walks the tree in place ---------- */
interface Ex { w: Win; cur: string; back: string[]; sel: string | null }
const explorers = new Map<string, Ex>();
let exN = 0;

const TYPES: Partial<Record<DesktopItem['kind'], string>> = {
  folder: 'File Folder', drive: 'Local Disk', computer: 'System Folder', text: 'Text Document', image: 'JPEG Image', pdf: 'PDF Document',
  swf: 'Flash Movie', game: 'Flash Movie', shortcut: 'Shortcut', mail: 'Shortcut', terminal: 'Shortcut', app: 'Application', sysfile: 'System file',
};
const typeOf = (it: DesktopItem) => it.type ?? TYPES[it.kind] ?? 'File';
const isDir = (it: DesktopItem) => it.kind === 'folder' || it.kind === 'drive' || it.kind === 'computer';

/** open a folder: in the explorer the click came from, else in a window already showing it, else in a new one */
function browse(id: string, o: OpenOpts) {
  const here = o.from instanceof Element ? o.from.closest<HTMLElement>('.win')?.dataset.id : undefined;
  const mine = here ? explorers.get(here) : undefined;
  if (mine) { go(mine, id); return mine.w; }
  const same = [...explorers.values()].find((e) => e.cur === id);
  if (same) { if (same.w.min) restore(same.w); else focus(same.w); return same.w; }
  const it = item(id)!, wid = `ex${++exN}`;
  const w = open({ id: wid, title: it.label, icon: it.icon, onClose: () => explorers.delete(wid), body: (b, w) => {
    const ex: Ex = { w, cur: id, back: [], sel: null };
    explorers.set(wid, ex); wireExplorer(b, ex); render(ex);
  } }, cascade(id === 'computer' ? 720 : 680, 470), o);
  return w;
}
function go(ex: Ex, id: string, record = true) {
  if (id === ex.cur || !fs.has(id)) return;
  if (record) ex.back.push(ex.cur);
  ex.cur = id; ex.sel = null; render(ex);
  ex.w.el.querySelector<HTMLElement>('.tile')?.focus({ preventScroll: true });
}

const tile = (id: string, ic: string, label: string, small: string, extra = '') =>
  `<button type="button" class="tile" data-id="${esc(id)}" aria-selected="false">${icon(ic)}<span><b>${esc(label)}</b><small>${esc(small)}</small>${extra}</span></button>`;

function listing(ex: Ex): { html: string; count: number } {
  const files = fs.children(ex.cur), grid = (t: string) => `<div class="ex-grid">${t}</div>`;
  if (ex.cur === 'bin') {
    const gone = [...fs.binned().map((x) => ({ id: x.id, label: x.label, icon: x.icon, type: typeOf(x) })), ...ghosts.map((g) => ({ ...g, type: 'File Folder' }))];
    return { count: gone.length, html: gone.length ? grid(gone.map((x) => tile(x.id, x.icon, x.label, x.type)).join('')) : '<div class="empty">The Recycle Bin is empty.</div>' };
  }
  if (ex.cur === 'computer') {
    const d = B.system.disk, used = Math.round((1 - d.freeGB / d.totalGB) * 100);
    const part = (h: string, list: DesktopItem[], small: (x: DesktopItem) => string, extra = '') => list.length ? `<h5>${h}</h5>${grid(list.map((x) => tile(x.id, x.icon, x.label, small(x), extra)).join(''))}` : '';
    return { count: files.length, html:
      part('Files Stored on This Computer', files.filter((x) => x.kind === 'folder'), () => 'File Folder')
      + part('Hard Disk Drives', files.filter((x) => x.kind === 'drive' && x.id !== 'dvd'), () => `${d.freeGB} GB free of ${d.totalGB} GB`, `<i class="disk"><i style="width:${used}%"></i></i>`)
      + part('Devices with Removable Storage', files.filter((x) => x.id === 'dvd'), typeOf) };
  }
  return { count: files.length, html: files.length ? grid(files.map((x) => tile(x.id, x.icon, x.label, typeOf(x))).join('')) : '<div class="empty">This folder is empty.</div>' };
}

function pane(ex: Ex) {
  const cur = item(ex.cur)!, inBin = ex.cur === 'bin';
  const sel = ex.sel ? (inBin ? [...fs.binned(), ...ghosts].find((x) => x.id === ex.sel) : item(ex.sel)) : undefined;
  const group = (h: string, body: string) => body ? `<div class="tp-group"><h4>${h}</h4><div>${body}</div></div>` : '';
  const place = (id: string, ic: string, label: string) => ex.cur !== id && fs.has(id) ? `<button type="button" data-go="${id}">${icon(ic, 16)}${label}</button>` : '';
  const tasks = sel
    ? inBin ? `<button type="button" data-act="restore">${icon('undo', 16)}Restore this item</button>`
      : sel.id === 'bin' ? '' : `<button type="button" data-act="delete">${icon('trash', 16)}Delete this ${'kind' in sel && isDir(sel as DesktopItem) ? 'folder' : 'file'}</button>`
    : '';
  return group(ex.cur === 'computer' ? 'System Tasks' : 'File and Folder Tasks', (ex.cur === 'computer' ? `<button type="button" data-go="props">${icon('info', 16)}View system information</button>` : '') + tasks)
    + group('Other Places', place('computer', 'computer', 'My Computer') + place('docs', 'home', 'My Documents') + place('shared', 'folder-shared', 'Shared Documents') + place('desktop', 'folder', 'Desktop'))
    + group('Details', `<p><b>${esc(sel ? sel.label : cur.label)}</b></p><p>${esc(sel ? ('kind' in sel ? typeOf(sel as DesktopItem) : 'File Folder') : typeOf(cur))}</p>`);
}

function render(ex: Ex) {
  if (!fs.has(ex.cur)) { close(ex.w); return; }
  const b = ex.w.el.querySelector<HTMLElement>('.wbody')!, cur = item(ex.cur)!, up = fs.parent(ex.cur), list = listing(ex);
  if (ex.sel && !b.isConnected) ex.sel = null;
  setTitle(ex.w, cur.label);
  const ti = ex.w.el.querySelector<HTMLImageElement>('.tbar img'); if (ti) ti.outerHTML = icon(cur.icon, 16);
  const tk = ex.w.task?.querySelector('img'); if (tk) tk.outerHTML = icon(cur.icon, 16);
  b.querySelector<HTMLButtonElement>('[data-nav="back"]')!.disabled = !ex.back.length;
  b.querySelector<HTMLButtonElement>('[data-nav="up"]')!.disabled = !up || ex.cur === 'desktop';
  b.querySelector('.addr span')!.innerHTML = `${icon(cur.icon, 16)}${esc(fs.path(ex.cur))}`;
  b.querySelector('.ex-files')!.innerHTML = list.html;
  b.querySelector('.statusbar')!.textContent = `${list.count} object${list.count === 1 ? '' : 's'}`;
  if (ex.sel && !b.querySelector(`.tile[data-id="${CSS.escape(ex.sel)}"]`)) ex.sel = null;
  pick(ex, ex.sel);
}
function pick(ex: Ex, id: string | null) {
  ex.sel = id;
  const b = ex.w.el;
  b.querySelectorAll<HTMLElement>('.tile').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.id === id)));
  b.querySelector('.taskpane')!.innerHTML = pane(ex);
}

function wireExplorer(b: HTMLElement, ex: Ex) {
  b.innerHTML = `<div class="explorer">
    <div class="menubar" aria-hidden="true"><span>File</span><span>Edit</span><span>View</span><span>Favorites</span><span>Tools</span><span>Help</span></div>
    <div class="toolbar"><button type="button" data-nav="back">${icon('back', 16)}Back</button><span class="dim" aria-hidden="true">${icon('forward', 16)}</span><button type="button" data-nav="up" aria-label="Up">${icon('up', 16)}</button><span aria-hidden="true">${icon('search', 16)}Search</span><span aria-hidden="true">${icon('folder-open', 16)}Folders</span></div>
    <div class="addr">Address <span></span></div>
    <div class="ex-main"><div class="taskpane"></div><div class="ex-files"></div></div>
    <div class="statusbar"></div></div>`;
  const files = b.querySelector<HTMLElement>('.ex-files')!;
  const tileOf = (e: Event) => (e.target as Element).closest<HTMLElement>('.tile');
  const act = (t: HTMLElement) => {
    const id = t.dataset.id!;
    if (ex.cur === 'bin') { message('bin-open', 'Recycle Bin', `'${t.querySelector('b')!.textContent}' is in the Recycle Bin. Restore it to open it.`, 'info', { from: t }); return; }
    openItem(id, t);
  };
  b.querySelector('[data-nav="back"]')!.addEventListener('click', () => { const id = ex.back.pop(); if (id) go(ex, id, false); else render(ex); });
  b.querySelector('[data-nav="up"]')!.addEventListener('click', () => { const up = fs.parent(ex.cur); if (up) go(ex, up.id); });
  b.querySelector('.taskpane')!.addEventListener('click', (e) => {
    const t = (e.target as Element).closest<HTMLElement>('button'); if (!t) return;
    if (t.dataset.go) openItem(t.dataset.go, t);
    else if (t.dataset.act === 'delete' && ex.sel) requestDelete(ex.sel, t);
    else if (t.dataset.act === 'restore' && ex.sel) restoreItem(ex.sel, t);
  });
  let pressed = 0, held = false;   // long-press on touch opens the menu a right-click would
  files.addEventListener('pointerdown', (e) => {
    const t = tileOf(e); held = false; clearTimeout(pressed);
    if (!t) { pick(ex, null); return; }
    if (e.pointerType !== 'mouse') pressed = later(() => { held = true; pick(ex, t.dataset.id!); itemMenu(t.dataset.id!, e.clientX, e.clientY, t, ex); }, 500);
  });
  ['pointerup', 'pointercancel', 'pointermove'].forEach((n) => files.addEventListener(n, (e) => { if (n !== 'pointermove' || Math.abs((e as PointerEvent).movementX) + Math.abs((e as PointerEvent).movementY) > 6) clearTimeout(pressed); }));
  files.addEventListener('click', (e) => {
    const t = tileOf(e); if (!t) return;
    if (held) { held = false; return; }
    pick(ex, t.dataset.id!);
    if (coarse()) act(t);
  });
  files.addEventListener('dblclick', (e) => { const t = tileOf(e); if (t && !coarse()) act(t); });
  files.addEventListener('contextmenu', (e) => { const t = tileOf(e); if (!t) return; e.preventDefault(); pick(ex, t.dataset.id!); itemMenu(t.dataset.id!, e.clientX, e.clientY, t, ex); });
  files.addEventListener('focusin', (e) => { const t = tileOf(e); if (t && ex.sel !== t.dataset.id) pick(ex, t.dataset.id!); });
  files.addEventListener('keydown', (e) => {
    const t = tileOf(e), tiles = [...files.querySelectorAll<HTMLElement>('.tile')];
    if (e.key === 'Backspace') { e.preventDefault(); const up = fs.parent(ex.cur); if (up && ex.cur !== 'desktop') go(ex, up.id); return; }
    if (!t) return;
    if (e.key === 'Enter') { e.preventDefault(); act(t); return; }
    if (e.key === 'Delete') { e.preventDefault(); if (ex.cur === 'bin') return; requestDelete(t.dataset.id!, t); return; }
    const d = ({ ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 } as Record<string, number>)[e.key];
    if (d) { e.preventDefault(); tiles[Math.max(0, Math.min(tiles.length - 1, tiles.indexOf(t) + d))]!.focus(); }
  });
}

/* ---------- right-click menu ---------- */
let menuEl: HTMLElement | null = null;
function closeMenu() { menuEl?.remove(); menuEl = null; }
function showMenu(x: number, y: number, entries: [string, () => void][], back?: HTMLElement | null) {
  closeMenu();
  const desk = document.getElementById('desk')!, m = document.createElement('div');
  m.className = 'ctx'; m.setAttribute('role', 'menu');
  m.innerHTML = entries.map(([l], i) => `<button type="button" role="menuitem" data-k="${i}">${esc(l)}</button>`).join('');
  desk.appendChild(m); menuEl = m;
  const r = desk.getBoundingClientRect(), flipX = x + m.offsetWidth > r.right, flipY = y + m.offsetHeight > r.bottom - 30;
  m.style.left = `${(flipX ? x - m.offsetWidth : x) - r.left}px`; m.style.top = `${(flipY ? y - m.offsetHeight : y) - r.top}px`;
  m.style.transformOrigin = `${flipX ? 'right' : 'left'} ${flipY ? 'bottom' : 'top'}`;
  if (!reduce()) m.animate([{ opacity: 0, transform: 'scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 125, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
  m.querySelector<HTMLElement>('button')!.focus({ preventScroll: true });
  m.addEventListener('click', (e) => { const k = (e.target as Element).closest<HTMLElement>('button')?.dataset.k; if (k == null) return; closeMenu(); entries[+k]![1](); });
  m.addEventListener('keydown', (e) => {
    const list = [...m.querySelectorAll<HTMLElement>('button')], k = list.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'Escape') { e.stopPropagation(); closeMenu(); back?.focus(); }
    const d = ({ ArrowDown: 1, ArrowUp: -1 } as Record<string, number>)[e.key];
    if (d) { e.preventDefault(); list[(k + d + list.length) % list.length]!.focus(); }
  });
}
document.addEventListener('pointerdown', (e) => { if (menuEl && !menuEl.contains(e.target as Node)) closeMenu(); }, true);
window.addEventListener('blur', closeMenu);

/** the menu for one item: on the desktop (no `ex`) or in an explorer */
export function itemMenu(id: string, x: number, y: number, from: HTMLElement, ex?: Ex) {
  if (ex?.cur === 'bin') { showMenu(x, y, [['Restore', () => restoreItem(id, from)]], from); return; }
  const entries: [string, () => void][] = [['Open', () => openItem(id, from)]];
  if (id !== 'bin') entries.push(['Delete', () => requestDelete(id, from)]);
  showMenu(x, y, entries, from);
}

/* ---------- delete and restore ---------- */
function ask(id: string, title: string, text: string, ic: string, yes: () => void, o: OpenOpts) {
  const had = find(id); if (had) { focus(had); return; }
  open({ id, title, icon: 'trash', fixed: true, body: (b, w) => {
    b.innerHTML = `<div class="dlg"><div class="row">${icon(ic)}<p>${esc(text)}</p></div><div class="acts c"><button type="button" class="btn" data-a="yes">Yes</button><button type="button" class="btn" data-default data-a="no">No</button></div></div>`;
    b.querySelector('[data-a="no"]')!.addEventListener('click', () => close(w));
    b.querySelector('[data-a="yes"]')!.addEventListener('click', () => { close(w); yes(); });
    later(() => b.querySelector<HTMLElement>('[data-a="no"]')?.focus(), 0);
  } }, centred(400, 150), o);
}

export function requestDelete(id: string, from?: Element | null) {
  const it = item(id);
  if (!it || !fs.has(id)) return;
  if (id === 'bin') { message('no-del', 'Error Deleting File or Folder', 'Cannot delete Recycle Bin. There would be nowhere to put it.', 'warning', { from }); return; }
  const what = isDir(it) && id !== 'computer' ? `Are you sure you want to remove the folder '${it.label}' and all its contents?` : `Are you sure you want to send '${it.label}' to the Recycle Bin?`;
  ask('confirm-del', isDir(it) ? 'Confirm Folder Delete' : 'Confirm File Delete', what, 'warning', () => {
    if (onFatal && holds(fs, id, 'system32')) { onFatal(); return; }
    remove(id);
  }, { from });
}
/** send to the bin now, closing whatever was showing it */
export function remove(id: string) {
  for (const g of fs.remove(id)) {
    if (g.id === 'terminal') continue;            // the terminal window outlives its icon
    const w = find(g.id); if (w) close(w);
    if (g.id === 'game') { const h = find('game-help'); if (h) close(h); }
  }
}
function restoreItem(id: string, from?: Element | null) {
  if (fs.restore(id)) return;
  if (ghosts.some((g) => g.id === id)) message('ghost', 'Recycle Bin', 'This item already exists.', 'warning', { from });
}

/* ---------- projects: a program of ours, loaded when it is first opened ---------- */
function khaata(it: DesktopItem, o: OpenOpts) {
  let demo: { pause(): void; resume(): void; destroy(): void } | null = null;
  return open({ id: it.id, title: 'khaata (preview)', icon: it.icon,
    onHide: () => demo?.pause(), onShow: () => demo?.resume(), onClose: () => demo?.destroy(),
    body: (b) => {
      b.classList.add('appbody');
      import('../khaata/demo').then((m) => {
        if (!b.isConnected) return;
        demo = m.mountKhaata(b, { frame: !matchMedia('(max-width: 760px)').matches });
        if (b.closest('.win')?.hasAttribute('data-min')) demo.pause();   // minimised before it loaded
      });
    } }, centred(900, 740), o);
}

/** Kshetra, the vector field plotter, ported to the browser */
function kshetra(it: DesktopItem, o: OpenOpts) {
  let app: { destroy(): void } | null = null;
  return open({ id: it.id, title: 'Kshetra', icon: it.icon, onClose: () => app?.destroy(),
    body: (b) => {
      b.classList.add('appbody');
      import('../kshetra/app').then((m) => { if (b.isConnected) app = m.mountKshetra(b); });
    } }, centred(980, 600), o);
}

/** Marga, a phone app, in a phone-shaped window */
function marga(it: DesktopItem, o: OpenOpts) {
  let app: { pause(): void; resume(): void; destroy(): void } | null = null;
  return open({ id: it.id, title: 'marga (preview)', icon: it.icon, onHide: () => app?.pause(), onShow: () => app?.resume(), onClose: () => app?.destroy(),
    body: (b) => {
      b.classList.add('appbody');
      import('../marga/app').then((m) => {
        if (!b.isConnected) return;
        app = m.mountMarga(b);
        if (b.closest('.win')?.hasAttribute('data-min')) app.pause();   // minimised before it loaded
      });
    } }, centred(430, 846), o);
}

/* ---------- Notepad ---------- */
function notepad(it: DesktopItem, o: OpenOpts) {
  return open({ id: it.id, title: `${it.label} - Notepad`, icon: 'notepad', body: (b) => {
    b.innerHTML = `<div class="notepad"><div class="menubar" aria-hidden="true"><span>File</span><span>Edit</span><span>Format</span><span>View</span><span>Help</span></div><textarea readonly spellcheck="false" aria-label="${esc(it.label)}">${esc(it.text ?? '')}</textarea></div>`;
  } }, cascade(560, 520), o);
}

function sysProps(o: OpenOpts) {
  const S = B.system;
  const TABS: [string, string][] = [
    ['General', `<div class="logo">${icon('computer').replace('width="32" height="32"', 'width="64" height="64"').replace('-32.png"', '-64.png"')}${esc(S.computerName)}</div>
      <dl><dt>System:</dt><dd>${S.os.map(esc).join('<br>')}</dd><dt>Registered to:</dt><dd>${esc(S.owner)}</dd>
      <dt>Manufactured and supported by:</dt><dd>${S.maker.map(esc).join('<br>')}</dd></dl>`],
    ['Computer Name', `<div class="plain"><p>Windows uses the following information to identify your computer on the network.</p>
      <table><tr><td>Full computer name:</td><td>${esc(S.computerName)}.</td></tr><tr><td>Workgroup:</td><td>${esc(S.workgroup)}</td></tr></table></div>`],
    ['Hardware', '<div class="plain"><p><b>Device Manager</b></p><p>The Device Manager lists all the hardware devices installed on your computer.</p></div>'],
    ['Advanced', '<div class="plain"><p>You must be logged on as an Administrator to make most of these changes.</p><p>Performance: visual effects, processor scheduling, memory usage, and virtual memory.</p></div>'],
    ['System Restore', '<div class="plain"><p>System Restore can undo harmful changes to your computer.</p></div>'],
    ['Automatic Updates', '<div class="plain"><p>Keep your computer up to date.</p><p>Automatic (recommended): download updates and install them when the computer is idle.</p></div>'],
    ['Remote', '<div class="plain"><p>Remote Assistance lets a friend connect to this computer.</p></div>'],
  ];
  return open({ id: 'props', title: 'System Properties', icon: 'computer', fixed: true, body: (b, w) => {
    b.innerHTML = `<div class="props"><div class="tabs" role="tablist">${TABS.map(([t], i) => `<button type="button" class="tab" role="tab" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" data-t="${i}">${t}</button>`).join('')}</div>
      <div class="tabpane" role="tabpanel"></div>
      <div class="acts"><button type="button" class="btn" data-default data-a="ok">OK</button><button type="button" class="btn" data-a="cancel">Cancel</button><button type="button" class="btn" data-a="apply" disabled>Apply</button></div></div>`;
    const pane = b.querySelector<HTMLElement>('.tabpane')!, tabs = [...b.querySelectorAll<HTMLElement>('.tab')];
    const show = (i: number) => { pane.innerHTML = TABS[i]![1]; tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; }); };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => show(i));
      t.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const n = (i + d + tabs.length) % tabs.length; show(n); tabs[n]!.focus(); } });
    });
    b.querySelectorAll<HTMLElement>('[data-a="ok"], [data-a="cancel"]').forEach((x) => x.addEventListener('click', () => close(w)));
    show(0);
  } }, centred(480, 470), o);
}

/* ---------- viewers ---------- */
function picture(it: DesktopItem, o: OpenOpts) {
  return open({ id: it.id, title: `${it.label} - Windows Picture and Fax Viewer`, icon: it.icon, body: (b) => {
    b.innerHTML = `<div class="viewer"><div class="pic"><img src="${it.src}" alt="${esc(it.alt ?? it.caption ?? it.label)}"></div>${it.caption ? `<p class="cap">${esc(it.caption)}</p>` : ''}</div>`;
  } }, cascade(480, 640), o);
}

// the page is shown as an image of the pdf (crisp at 2x); the same facts are real text in the terminal
function pdf(it: DesktopItem, o: OpenOpts) {
  const src = it.src!, png = src.replace(/\.pdf$/, '.png'), steps = [50, 75, 100, 125, 150, 200];
  let z = 2;
  return open({ id: it.id, title: `${it.label} - PDF Reader`, icon: it.icon, body: (b) => {
    b.innerHTML = `<div class="viewer"><div class="pdft">
        <a class="btn" href="${src}" download="Aabhusan Aryal - CV.pdf">${icon('save', 16)}Save a Copy</a>
        <a class="btn" href="${src}" target="_blank" rel="noopener">${icon('print', 16)}Print</a><span class="sep"></span>
        <button type="button" class="btn" data-z="-1" aria-label="Zoom out">${icon('zoom-out', 16)}</button><span class="zoom" aria-live="polite"></span>
        <button type="button" class="btn" data-z="1" aria-label="Zoom in">${icon('zoom-in', 16)}</button><span class="pg">page 1 of 1</span></div>
      <div class="pdfp"><img src="${png}" alt="CV of Aabhusan Aryal. Save a Copy downloads it as a PDF." width="595" height="842" draggable="false"></div></div>`;
    const img = b.querySelector<HTMLImageElement>('.pdfp img')!, label = b.querySelector('.zoom')!;
    const set = () => { img.style.width = `${Math.round(595 * steps[z]! / 100)}px`; img.style.height = 'auto'; label.textContent = `${steps[z]}%`; };
    b.querySelectorAll<HTMLElement>('[data-z]').forEach((x) => x.addEventListener('click', () => { z = Math.max(0, Math.min(steps.length - 1, z + +x.dataset.z!)); set(); }));
    // start at the largest zoom that fits the window's width
    const room = b.clientWidth - 40;
    while (z > 0 && 595 * steps[z]! / 100 > room) z--;
    set();
  } }, centred(680, 780), o);
}

function game(it: DesktopItem, o: OpenOpts) {
  type Dir = 'left' | 'right' | 'up';
  let handle: { start(): void; stop(): void; destroy(): void; press(dir: Dir, on: boolean): void } | null = null;
  const touch = coarse();
  const ARROW = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  return open({ id: it.id, title: it.label, icon: it.icon,
    onHide: () => handle?.stop(), onShow: () => handle?.start(), onClose: () => handle?.destroy(),
    body: (b) => {
      b.innerHTML = `<div class="flash"><div class="menubar"><span aria-hidden="true">File</span><span aria-hidden="true">View</span><span aria-hidden="true">Control</span><button type="button" data-a="help">Help</button></div><div class="stagebox"><div></div></div>
        ${touch ? `<div class="pad"><button type="button" class="btn" data-dir="left" aria-label="Move left">${ARROW('M15 5l-7 7 7 7')}</button><button type="button" class="btn" data-dir="right" aria-label="Move right">${ARROW('M9 5l7 7-7 7')}</button><span></span><button type="button" class="btn" data-dir="up" aria-label="Jump">${ARROW('M5 15l7-7 7 7')}</button></div>` : ''}</div>`;
      b.querySelector('[data-a="help"]')!.addEventListener('click', () => gameHelp(it));
      const host = b.querySelector<HTMLElement>('.stagebox > div')!;
      import('../game/ballgame.js').then((m) => { if (host.isConnected) handle = m.mountBallGame(host, { autofocus: true, touch, onJump: () => { if (touch) navigator.vibrate?.(8); } }); });
      // each button follows its own finger, so holding a direction and tapping jump work together
      b.querySelectorAll<HTMLElement>('.pad [data-dir]').forEach((btn) => {
        const dir = btn.dataset.dir as Dir, set = (on: boolean) => { handle?.press(dir, on); btn.toggleAttribute('data-down', on); };
        btn.addEventListener('pointerdown', (e) => { e.preventDefault(); btn.setPointerCapture(e.pointerId); set(true); });
        ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((n) => btn.addEventListener(n, () => set(false)));
        btn.addEventListener('contextmenu', (e) => e.preventDefault());
      });
    } }, centred(838, 650), o);
}

function gameHelp(it: DesktopItem) {
  const had = find('game-help'); if (had) { focus(had); return had; }
  const w = open({ id: 'game-help', title: `About ${it.label}`, icon: it.icon, fixed: true, body: (b) => {
    b.innerHTML = `<div class="dlg about"><div class="row">${icon(it.icon, 32)}<div>
      <p><b>the ball game</b></p>
      <p>a remake of the game i created in macromedia flash when i was a kid.</p>
      <p>nagarik dainik, a local newspaper, featured it back then. the original file is long gone, so this is a reconstruction in javascript.</p>
      <p>${coarse() ? 'use the buttons under the game to move and jump.' : 'arrow keys to move, up to jump.'}</p></div></div>
      <div class="acts"><button type="button" class="btn" data-default data-a="ok">OK</button></div></div>`;
    b.querySelector('[data-a="ok"]')!.addEventListener('click', () => close(w));
    later(() => b.querySelector<HTMLElement>('[data-a="ok"]')?.focus(), 0);
  } }, centred(400, 212));
  return w;
}

/* ---------- shortcuts copied from a friend's computer, without the game ---------- */
function shortcut(it: DesktopItem, o: OpenOpts) {
  let t = 0;
  const w = open({ id: it.id, title: 'Missing Shortcut', icon: it.icon, fixed: true, onClose: () => clearTimeout(t), body: (b, w) => {
    b.innerHTML = `<div class="dlg"><div class="row">${icon('search', 32, 'seek')}<p>Windows is searching for ${esc(it.exe!)}. To locate the file yourself, click Browse.</p></div>
      <div class="acts"><button type="button" class="btn" data-a="browse">Browse...</button><button type="button" class="btn" data-default data-a="cancel">Cancel</button></div></div>`;
    b.querySelector('[data-a="cancel"]')!.addEventListener('click', () => close(w));
    b.querySelector('[data-a="browse"]')!.addEventListener('click', () => problem(w, it));
    t = later(() => problem(w, it), 2600);
    later(() => b.querySelector<HTMLElement>('[data-a="cancel"]')?.focus(), 0);
  } }, centred(420, 150), o);
  return w;
}
function problem(w: Win, it: DesktopItem) {
  if (!w.el.isConnected || w.title === 'Problem with Shortcut') return;
  play('ding');
  setTitle(w, 'Problem with Shortcut'); resizeTo(w, 460, 170);
  const b = w.el.querySelector<HTMLElement>('.wbody')!;
  b.innerHTML = `<div class="dlg"><div class="row">${icon('warning')}<p>The item '${esc(it.exe!)}' that this shortcut refers to has been changed or moved, so this shortcut will no longer work properly.<br><br>Do you want to delete this shortcut?</p></div>
    <div class="acts c"><button type="button" class="btn" data-a="yes">Yes</button><button type="button" class="btn" data-default data-a="no">No</button></div></div>`;
  b.querySelector('[data-a="no"]')!.addEventListener('click', () => close(w));
  b.querySelector('[data-a="yes"]')!.addEventListener('click', () => {
    remove(it.id);                                 // closes this window too
    close(w);
  });
  b.querySelector<HTMLElement>('[data-a="no"]')!.focus();
}

/* ---------- New Message: drafting happens here, sending is the visitor's own mail program ---------- */
type Draft = { cc: string; subject: string; body: string };
// the draft survives closing the window and reloading the page; sending clears it
const DRAFT_KEY = 'xp-mail-draft';
const loadDraft = (): Draft | null => { try { const d = JSON.parse(localStorage.getItem(DRAFT_KEY) ?? 'null'); return d && typeof d.body === 'string' ? d : null; } catch { return null; } };
const storeDraft = (d: Draft | null) => { try { if (d) localStorage.setItem(DRAFT_KEY, JSON.stringify(d)); else localStorage.removeItem(DRAFT_KEY); } catch { /* storage off */ } };
function mail(it: DesktopItem, o: OpenOpts) {
  const M = B.mail, d = loadDraft() ?? { cc: '', subject: M.subject, body: M.body };
  const w = open({ id: it.id, title: `${d.subject || '(no subject)'} - New Message`, icon: 'mail-new', body: (b, w) => {
    b.innerHTML = `<form class="mailwin" novalidate>
      <div class="menubar" aria-hidden="true"><span>File</span><span>Edit</span><span>View</span><span>Insert</span><span>Format</span><span>Tools</span><span>Message</span><span>Help</span></div>
      <div class="mtb">
        <button type="submit" class="tool">${icon('mail-send')}<span>Send</span></button><span class="sep"></span>
        <button type="button" class="tool" data-c="cut">${icon('cut')}<span>Cut</span></button>
        <button type="button" class="tool" data-c="copy">${icon('copy')}<span>Copy</span></button>
        <button type="button" class="tool" data-c="undo">${icon('undo')}<span>Undo</span></button>
      </div>
      <div class="mhead">
        <label for="m-to">${icon('mail', 16)}To:</label><input id="m-to" value="${esc(M.to)}" readonly>
        <label for="m-cc">${icon('mail', 16)}Cc:</label><input id="m-cc" type="email" autocomplete="email" value="${esc(d.cc)}">
        <label for="m-sub" class="s">Subject:</label><input id="m-sub" value="${esc(d.subject)}" autocomplete="off">
      </div>
      <textarea id="m-body" spellcheck="true" aria-label="Message">${esc(d.body)}</textarea>
      <div class="statusbar" aria-live="polite"><span>Ctrl+Enter sends</span></div>
    </form>`;
    const form = b.querySelector('form')!, $f = (s: string) => b.querySelector<HTMLInputElement & HTMLTextAreaElement>(s)!;
    const cc = $f('#m-cc'), sub = $f('#m-sub'), body = $f('#m-body'), status = b.querySelector('.statusbar span')!;
    const save = () => storeDraft({ cc: cc.value, subject: sub.value, body: body.value });
    [cc, sub, body].forEach((f) => f.addEventListener('input', save));
    sub.addEventListener('input', () => setTitle(w, `${sub.value.trim() || '(no subject)'} - New Message`));
    // Esc in a half-written message shouldn't throw it away
    form.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && (e.target as HTMLElement).matches('input, textarea')) e.stopPropagation();
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); form.requestSubmit(); }
    });
    // Cut / Copy / Undo act on whichever field had focus last
    let last: HTMLInputElement | HTMLTextAreaElement = body;
    [cc, sub, body].forEach((f) => f.addEventListener('focus', () => { last = f; }));
    b.querySelectorAll<HTMLElement>('[data-c]').forEach((t) => {
      t.addEventListener('mousedown', (e) => e.preventDefault());   // keep the selection in the field
      t.addEventListener('click', () => { last.focus(); document.execCommand(t.dataset.c!); save(); });
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (cc.value.trim() && !cc.checkValidity()) { status.textContent = 'The Cc address is not a valid e-mail address.'; cc.focus(); return; }
      const q = [`subject=${encodeURIComponent(sub.value)}`, `body=${encodeURIComponent(body.value.replace(/\r?\n/g, '\r\n'))}`];
      if (cc.value.trim()) q.unshift(`cc=${encodeURIComponent(cc.value.trim())}`);
      const a = document.createElement('a'); a.href = `mailto:${M.to}?${q.join('&')}`; a.click();
      storeDraft(null); close(w);
      message('mail-sent', 'Message ready to send', `Your message is open in your own mail program. If nothing opened, write to ${M.to}.`, 'mail-send', {});
    });
    later(() => { body.focus(); body.setSelectionRange(body.value.length, body.value.length); }, 0);   // cursor after "hi aabhusan,"
  } }, cascade(640, 480), o);
  return w;
}

function message(id: string, title: string, text: string, ic: string, o: OpenOpts) {
  if (ic === 'warning' && !find(id)) play('ding');
  return open({ id, title, icon: 'computer', fixed: true, body: (b, w) => {
    b.innerHTML = `<div class="dlg"><div class="row">${icon(ic)}<p>${esc(text)}</p></div><div class="acts c"><button type="button" class="btn" data-default>OK</button></div></div>`;
    const ok = b.querySelector<HTMLElement>('.btn')!; ok.addEventListener('click', () => close(w)); later(() => ok.focus(), 0);
  } }, centred(380, 140), o);
}
