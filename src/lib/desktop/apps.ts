// What each desktop item opens: explorer, System Properties, picture viewer, pdf reader, the ball game,
// the shortcuts that point at games that were never copied over, and plain message boxes.
import type { DesktopItem } from '../../content/desktop';
import { open, find, focus, restore, close, centred, cascade, setTitle, resizeTo, icon, reduce, type Win, type OpenOpts } from './wm';

export interface DeskBoot {
  items: DesktopItem[];
  places: DesktopItem[];
  system: { os: string[]; owner: string; maker: string[]; computerName: string; workgroup: string; disk: { label: string; freeGB: number; totalGB: number } };
  startLinks: { label: string; href: string }[];
  idleMinutes: number;
  welcome: string;
  mail: { to: string; subject: string; body: string };
  landing: boolean;
}

let B: DeskBoot;
const timers = new Set<number>();
const later = (fn: () => void, ms: number) => { const t = window.setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

export function initApps(boot: DeskBoot) { B = boot; }
const item = (id: string) => [...B.items, ...B.places].find((x) => x.id === id);

/** open (or bring back) whatever lives at `id` */
export function openItem(id: string, from?: Element | null, o: OpenOpts = {}): Win | undefined {
  const existing = find(id);
  if (existing) { if (existing.min) restore(existing); else focus(existing); return existing; }
  const it = item(id), opts = { ...o, from: from ?? o.from };
  if (id === 'props') return sysProps(opts);
  if (id === 'dvd') return message('dvd', 'D:\\ is not accessible', 'Please insert a disc into drive D:.', 'warning', opts);
  if (!it) return;
  switch (it.kind) {
    case 'computer': return myComputer(opts);
    case 'folder': return folder(it, opts);
    case 'image': return picture(it, opts);
    case 'pdf': return pdf(it, opts);
    case 'game': return game(it, opts);
    case 'shortcut': return shortcut(it, opts);
    case 'mail': return mail(it, opts);
    default: return;
  }
}

/* ---------- explorer ---------- */
function chrome(address: string, ic: string) {
  return `<div class="menubar" aria-hidden="true"><span>File</span><span>Edit</span><span>View</span><span>Favorites</span><span>Tools</span><span>Help</span></div>
    <div class="toolbar" aria-hidden="true"><span>${icon('back', 16)}Back</span><span class="dim">${icon('forward', 16)}</span><span>${icon('up', 16)}</span><span>${icon('search', 16)}Search</span><span>${icon('folder-open', 16)}Folders</span></div>
    <div class="addr">Address <span>${icon(ic, 16)}${esc(address)}</span></div>`;
}

function folder(it: DesktopItem, o: OpenOpts) {
  return open({ id: it.id, title: it.label, icon: it.icon, body: (b) => {
    const files = it.children ?? [];
    b.innerHTML = `<div class="explorer">${chrome(it.path ?? it.label, it.icon)}
      ${files.length ? `<div class="ex-files"><div class="ex-grid">${files.map((f) => `<button type="button" class="tile" data-go="${f.id}">${icon(f.icon)}<span><b>${esc(f.label)}</b></span></button>`).join('')}</div></div>` : '<div class="empty">This folder is empty.</div>'}
      <div class="statusbar">${files.length} object${files.length === 1 ? '' : 's'}</div></div>`;
    wireTiles(b);
  } }, cascade(640, 440), o);
}

function wireTiles(b: HTMLElement) {
  b.querySelectorAll<HTMLElement>('[data-go]').forEach((el) => {
    const go = () => openItem(el.dataset.go!, el);
    if (el.classList.contains('tile')) {
      el.addEventListener('click', () => b.querySelectorAll('.tile').forEach((t) => t.setAttribute('aria-selected', String(t === el))));
      el.addEventListener('dblclick', go);
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); });
      if (matchMedia('(pointer: coarse)').matches) el.addEventListener('click', go);
    } else el.addEventListener('click', go);
  });
}

function myComputer(o: OpenOpts) {
  const d = B.system.disk, used = Math.round((1 - d.freeGB / d.totalGB) * 100);
  return open({ id: 'computer', title: 'My Computer', icon: 'computer', body: (b) => {
    b.innerHTML = `<div class="explorer">${chrome('My Computer', 'computer')}<div class="ex-main">
      <div class="taskpane">
        <div class="tp-group"><h4>System Tasks</h4><div><button type="button" data-go="props">${icon('info', 16)}View system information</button></div></div>
        <div class="tp-group"><h4>Other Places</h4><div><button type="button" data-go="docs">${icon('home', 16)}My Documents</button><button type="button" data-go="shared">${icon('folder-shared', 16)}Shared Documents</button></div></div>
        <div class="tp-group"><h4>Details</h4><div><p><b>My Computer</b></p><p>System Folder</p></div></div>
      </div>
      <div class="ex-files">
        <h5>Files Stored on This Computer</h5><div class="ex-grid">
          <button type="button" class="tile" data-go="shared">${icon('folder-shared')}<span><b>Shared Documents</b><small>File Folder</small></span></button>
          <button type="button" class="tile" data-go="docs">${icon('home')}<span><b>aabhusan's Documents</b><small>File Folder</small></span></button></div>
        <h5>Hard Disk Drives</h5><div class="ex-grid">
          <button type="button" class="tile" data-go="docs">${icon('harddisk')}<span><b>${esc(d.label)}</b><small>${d.freeGB} GB free of ${d.totalGB} GB</small><i class="disk"><i style="width:${used}%"></i></i></span></button></div>
        <h5>Devices with Removable Storage</h5><div class="ex-grid">
          <button type="button" class="tile" data-go="dvd">${icon('optical')}<span><b>DVD-RW Drive (D:)</b><small>CD Drive</small></span></button></div>
      </div></div></div>`;
    wireTiles(b);
  } }, cascade(720, 470), o);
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
    b.innerHTML = `<div class="viewer"><div class="pic"><img src="${it.src}" alt="${esc(it.caption ?? it.label)}"></div>${it.caption ? `<p class="cap">${esc(it.caption)}</p>` : ''}</div>`;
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
  let handle: { start(): void; stop(): void; destroy(): void } | null = null;
  return open({ id: it.id, title: it.label, icon: it.icon,
    onHide: () => handle?.stop(), onShow: () => handle?.start(), onClose: () => handle?.destroy(),
    body: (b) => {
      b.innerHTML = `<div class="flash"><div class="menubar"><span aria-hidden="true">File</span><span aria-hidden="true">View</span><span aria-hidden="true">Control</span><button type="button" data-a="help">Help</button></div><div class="stagebox"><div></div></div></div>`;
      b.querySelector('[data-a="help"]')!.addEventListener('click', () => gameHelp(it));
      const host = b.querySelector<HTMLElement>('.stagebox > div')!;
      import('../game/ballgame.js').then((m) => { if (host.isConnected) handle = m.mountBallGame(host, { autofocus: true }); });
    } }, centred(838, 650), o);
}

function gameHelp(it: DesktopItem) {
  const had = find('game-help'); if (had) { focus(had); return had; }
  const w = open({ id: 'game-help', title: `About ${it.label}`, icon: it.icon, fixed: true, body: (b) => {
    b.innerHTML = `<div class="dlg about"><div class="row">${icon(it.icon, 32)}<div>
      <p><b>the ball game</b></p>
      <p>a remake of the game i created in macromedia flash when i was a kid.</p>
      <p>nagarik dainik, a local newspaper, featured it back then. the original file is long gone, so this is a reconstruction in javascript.</p>
      <p>arrow keys to move, up to jump.</p></div></div>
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
  setTitle(w, 'Problem with Shortcut'); resizeTo(w, 460, 170);
  const b = w.el.querySelector<HTMLElement>('.wbody')!;
  b.innerHTML = `<div class="dlg"><div class="row">${icon('warning')}<p>The item '${esc(it.exe!)}' that this shortcut refers to has been changed or moved, so this shortcut will no longer work properly.<br><br>Do you want to delete this shortcut?</p></div>
    <div class="acts c"><button type="button" class="btn" data-a="yes">Yes</button><button type="button" class="btn" data-default data-a="no">No</button></div></div>`;
  b.querySelector('[data-a="no"]')!.addEventListener('click', () => close(w));
  b.querySelector('[data-a="yes"]')!.addEventListener('click', () => {
    close(w);
    const ic = document.querySelector<HTMLElement>(`.ico[data-id="${it.id}"]`)?.parentElement;   // gone for this visit only
    if (!ic) return;
    if (reduce()) ic.remove(); else ic.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.96)' }], { duration: 140, easing: 'ease-out' }).onfinish = () => ic.remove();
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
  return open({ id, title, icon: 'computer', fixed: true, body: (b, w) => {
    b.innerHTML = `<div class="dlg"><div class="row">${icon(ic)}<p>${esc(text)}</p></div><div class="acts c"><button type="button" class="btn" data-default>OK</button></div></div>`;
    const ok = b.querySelector<HTMLElement>('.btn')!; ok.addEventListener('click', () => close(w)); later(() => ok.focus(), 0);
  } }, centred(380, 140), o);
}
