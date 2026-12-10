// What Khaata's design screens do when tapped: sheets, pills, toggles, the one-at-a-time inbox, and the
// "Saved" and undo toasts. A port of the design file's own script, scoped to one phone instead of a page.

const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode) => r.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode) => [...r.querySelectorAll<T>(s)];

// the inbox's queue of payments to sort, one at a time. The first is the evening's dinner
const PAYS: [string, string, string, string, string][] = [
  ['Jhamsikhel Kitchen', '4,972.00', 'Today 20:14', 'Himal Bank', 'Food'], ['Bhat Bhateni', '2,350.00', 'Yesterday 19:12', 'NIC Asia', 'Groceries'],
  ['Pathao', '240.00', 'Yesterday 09:40', 'eSewa', 'Transport'], ['No remarks', '500.00', 'Yesterday 13:05', 'Nabil', ''],
  ['NTC Recharge', '300.00', '15 Mangsir', 'eSewa', 'Bills'], ['Daraz', '1,899.00', '15 Mangsir', 'Nabil', 'Shopping'],
];

export function closeSheets(p: HTMLElement) { $$('.sheet.open', p).forEach((s) => s.classList.remove('open')); p.classList.remove('sheeted'); }
function saved(p: HTMLElement) {
  const s = $<HTMLElement & { _t?: number }>('.saved', p); if (!s) return;
  s.classList.add('on'); clearTimeout(s._t); s._t = window.setTimeout(() => s.classList.remove('on'), 1400);
}
export function toast(p: HTMLElement, text: string, undo?: () => void) {
  const t = $<HTMLElement & { _t?: number }>('.toast', p); if (!t) return;
  t.innerHTML = '<span></span>'; t.firstChild!.textContent = text;
  if (undo) { const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Undo'; b.onclick = () => { undo(); t.classList.remove('on'); }; t.appendChild(b); }
  t.classList.add('on'); clearTimeout(t._t); t._t = window.setTimeout(() => t.classList.remove('on'), 3500);
}
function press(group: Element | null, label: string) {
  if (group) $$('.pill', group).forEach((b) => { if (b.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', b.textContent === label ? 'true' : 'false'); });
}
function count(p: HTMLElement) {
  const n = $$('.pay', p).length, c = $('[data-count]', p); if (c) c.textContent = String(n);
  const d = $('.done', p), l = $('[data-list]', p); if (d && l) { d.hidden = n > 0; l.hidden = n === 0; }
}
function accept(p: HTMLElement, row: HTMLElement, cat: string) {
  const list = row.parentNode!, next = row.nextSibling, btn = $('.guess', row);
  if (btn) { btn.classList.add('ok'); btn.classList.remove('none'); btn.innerHTML = cat; }
  row.classList.add('gone');
  window.setTimeout(() => { if (row.parentNode) list.removeChild(row); count(p); }, 200);
  toast(p, `${row.getAttribute('data-name')} · ${cat}`, () => { row.classList.remove('gone'); list.insertBefore(row, next && next.parentNode === list ? next : null); btn?.classList.remove('ok'); count(p); });
}

/* the inbox shows one payment at a time */
type Inbox = HTMLElement & { _step?: number };
function endState(p: HTMLElement, end: boolean) {
  $$('.card,.block,.main', p).forEach((e) => { e.hidden = end; });
  const d = $('.done', p); if (d) d.hidden = !end;
  const bar = $('.bar', p); if (bar) bar.style.visibility = end ? 'hidden' : '';
}
function focus(p: Inbox) {
  const f = $('[data-focus]', p); if (!f) return;
  const step = p._step ?? 0;
  if (step >= PAYS.length) { endState(p, true); return; }
  endState(p, false);
  const d = PAYS[step]!;
  const set = (sel: string, html: string) => { const e = $(sel, p); if (e) e.innerHTML = html; };
  set('[data-f=name]', d[0]); set('[data-f=amt]', 'Rs ' + d[1].replace(/(\.\d\d)$/, '<small>$1</small>')); set('[data-f=meta]', `${d[2]} · ${d[3]}`);
  set('[data-step]', String(step + 1)); set('[data-val=fcat]', d[4] || 'Choose'); set('[data-val=who]', 'Just me'); set('[data-val=sched]', 'No');
  const g = $('[data-guess]', p); if (g) g.hidden = !d[4];
  press($('#fcat .pills', p), d[4]);
}
function advance(p: Inbox, label: string) {
  const f = $('[data-focus]', p)!, was = p._step ?? 0;
  f.classList.add('swap');
  window.setTimeout(() => { p._step = was + 1; focus(p); f.classList.remove('swap'); }, 150);
  toast(p, `${PAYS[was]![0]} · ${label}`, () => { p._step = was; focus(p); });
}

/** set up a screen that was just shown */
export function prepare(p: HTMLElement) {
  if ($('[data-focus]', p)) { (p as Inbox)._step = 0; focus(p); }
  if ($('.sheet.open', p)) p.classList.add('sheeted');
}

/** one tap inside a phone screen. Returns true when the design handled it */
export function handle(target: Element): boolean {
  const p = target.closest<HTMLElement>('.phone'); if (!p) return false;
  const seg = target.closest('.seg button');
  if (seg) { [...seg.parentElement!.children].forEach((x) => x.setAttribute('aria-pressed', x === seg ? 'true' : 'false')); return true; }
  const tg = target.closest('[data-toggle]');
  if (tg) { tg.setAttribute('aria-pressed', tg.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); return true; }
  const t = target.closest<HTMLElement>('button,[data-close]'); if (!t) return false;
  if (t.hasAttribute('data-close')) { closeSheets(p); return true; }
  if (t.hasAttribute('data-skip')) { advance(p, 'skipped'); return true; }
  if (t.hasAttribute('data-next')) { advance(p, $('[data-val=fcat]', p)?.textContent ?? ''); return true; }
  if (t.hasAttribute('data-accept')) { accept(p, t.closest<HTMLElement>('.pay')!, t.textContent ?? ''); return true; }
  if (t.hasAttribute('data-set')) {
    const [k, v] = t.getAttribute('data-set')!.split(':');
    $$(`[data-val=${k}]`, p).forEach((e) => { e.textContent = v ?? ''; });
    closeSheets(p); saved(p); return true;
  }
  if (t.hasAttribute('data-open')) {
    closeSheets(p);
    const s = $(`#${t.getAttribute('data-open')}`, p); if (!s) return true;
    const row = t.closest<HTMLElement>('.pay'); (p as HTMLElement & { _row?: HTMLElement | null })._row = row;
    const sp = $('[data-sheetpay]', s);
    if (sp && row) { sp.textContent = `${row.getAttribute('data-name')} · ${$('.l1 b:last-child', row)?.textContent ?? ''}`; press($('.pills', s), $('[data-accept]', row)?.textContent ?? ''); }
    s.classList.add('open'); p.classList.add('sheeted'); return true;
  }
  if (t.classList.contains('pill')) {
    const g = t.parentElement!, out = g.getAttribute('data-out'), label = t.textContent ?? '';
    press(g, label);
    if (out === '@accept') { closeSheets(p); const row = (p as HTMLElement & { _row?: HTMLElement | null })._row; if (row) accept(p, row, label); return true; }
    if (out) {
      const close = out.endsWith('!'), key = close ? out.slice(0, -1) : out;
      $$(`[data-val=${key}]`, p).forEach((v) => { v.textContent = label; });
      const main = $(`.scroll [data-group=${key}]`, p);
      if (main) {
        if (!$$('.pill', main).some((b) => b.textContent === label)) { const first = $('.pill', main); if (first) first.textContent = label; (main.parentElement as HTMLElement).scrollLeft = 0; }
        press(main, label);
      }
      if (close || key === 'cat') closeSheets(p);
      if (key === 'fcat') { const gg = $('[data-guess]', p); if (gg) gg.hidden = true; }
    }
    saved(p); return true;
  }
  return false;
}
