// Kshetra, a 2D vector field plotter, ported from C++ and SFML to the browser. Same three screens as the
// original: the main menu, common functions (with the moving charges), and custom functions you type in.
import './app.css';
import { parse, type Fn } from './parser.ts';
import { FIELDS, START, type Charge } from './fields.ts';

export interface Kshetra { destroy(): void }

const ICON = {
  left: '<svg viewBox="0 0 24 24"><path d="M15 4l-8 8 8 8"/></svg>',
  right: '<svg viewBox="0 0 24 24"><path d="M9 4l8 8-8 8"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M17 4v16L5 12z"/></svg>',
};
const TRY: [string, string][] = [['y', 'sin(x)'], ['sin(y)', 'cos(x)'], ['x - y', 'x + y'], ['y^2', '-x']];

const FONT = 'https://fonts.googleapis.com/css2?family=Jaldi:wght@700&display=swap';   // the original's heading font

export function mountKshetra(host: HTMLElement): Kshetra {
  if (!document.querySelector(`link[href="${FONT}"]`)) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = FONT; document.head.appendChild(l); }
  host.innerHTML = `<div class="ks">
    <section class="ks-screen ks-menu" data-screen="menu">
      <h1>Kshetra</h1><p>A Vector Field Plotter</p>
      <button type="button" class="ks-btn" data-go="custom">Custom Functions</button>
      <button type="button" class="ks-btn" data-go="common">Common Functions</button>
    </section>
    <section class="ks-screen ks-plot" data-screen="plot" hidden>
      <div class="ks-panel">
        <div data-part="common">
          <div class="ks-steps"><button type="button" class="ks-icon" data-step="-1" aria-label="Previous function">${ICON.left}</button><span data-count></span><button type="button" class="ks-icon" data-step="1" aria-label="Next function">${ICON.right}</button></div>
          <h2 data-name></h2><p class="ks-eqn" data-eqn></p>
          <p class="ks-hint" data-hint>Drag the charges, or move them with W A S D and the arrow keys.</p>
        </div>
        <form data-part="custom" autocomplete="off">
          <h2>Enter Function</h2>
          <div class="ks-field" style="margin-top:10px"><label for="ks-fx">Fx</label><input id="ks-fx" name="fx" spellcheck="false" value="y" aria-describedby="ks-err"></div>
          <div class="ks-field" style="margin-top:8px"><label for="ks-fy">Fy</label><input id="ks-fy" name="fy" spellcheck="false" value="sin(x)" aria-describedby="ks-err"></div>
          <button type="submit" class="ks-btn ks-plotbtn">Plot</button>
          <p class="ks-err" id="ks-err" aria-live="polite"></p>
          <div class="ks-try" aria-label="Examples">${TRY.map(([a, b]) => `<button type="button" data-try="${a}|${b}">${a}, ${b}</button>`).join('')}</div>
        </form>
        <div class="ks-details" aria-live="off">
          <h2>Details:</h2>
          <dl><dt>Magnitude:</dt><dd data-d="m">NA</dd><dt>Angle:</dt><dd data-d="a">NA</dd><dt>Position:</dt><dd data-d="p">NA</dd></dl>
        </div>
      </div>
      <div class="ks-stage"><canvas role="img" aria-label="Vector field plot"></canvas></div>
      <label class="ks-zoom">zoom <input type="range" min="0" max="100" value="50" aria-label="Zoom"></label>
      <button type="button" class="ks-icon filled ks-back" data-go="menu" aria-label="Back to the main menu">${ICON.back}</button>
    </section>
  </div>`;

  const root = host.firstElementChild as HTMLElement;
  const $ = <T extends Element = HTMLElement>(s: string) => root.querySelector<T>(s)!;
  const plot = $('[data-screen="plot"]'), panel = $('.ks-panel'), stage = $('.ks-stage');
  const canvas = $<HTMLCanvasElement>('canvas'), ctx = canvas.getContext('2d')!, zoom = $<HTMLInputElement>('.ks-zoom input');
  const form = $<HTMLFormElement>('form'), fxIn = $<HTMLInputElement>('#ks-fx'), fyIn = $<HTMLInputElement>('#ks-fy'), err = $('#ks-err');

  let mode: 'common' | 'custom' = 'common', index = 0;
  let custom: [Fn, Fn] = [parse('y')!, parse('sin(x)')!];
  let charges: Charge[] = [];
  let hover: [number, number] | null = null, drag: number | null = null;
  let side = 300;

  /* ---- what is plotted ---- */
  const field = () => FIELDS[index]!;
  const value = (x: number, y: number): [number, number] => {
    if (mode === 'custom') return [custom[0](x, y), custom[1](x, y)];
    const f = field(); return [f.fx(x, y, charges), f.fy(x, y, charges)];
  };
  const cells = () => Math.round(34 - Number(zoom.value) * 0.24);   // 34 cells zoomed out, 10 zoomed in; 22 at the middle, as the original starts

  function setCharges() {
    const qs = field().charges;
    charges = qs ? qs.map((q, i) => ({ x: START[i]![0], y: START[i]![1], q })) : [];
    canvas.toggleAttribute('data-drag', false);
  }
  function showCommon() {
    const f = field();
    $('[data-name]').textContent = f.name;
    $('[data-eqn]').textContent = f.eqn;
    $('[data-count]').textContent = `${index + 1} of ${FIELDS.length}`;
    $('[data-hint]').hidden = !f.charges;
    setCharges(); draw();
  }

  /* ---- drawing ---- */
  function size() {
    const W = root.clientWidth, H = root.clientHeight;
    const narrow = W <= 640;
    side = narrow ? Math.min(W - 28, H - panel.offsetHeight - 130) : Math.min(H - 90, W - 84 - 28 - Math.max(240, W * 0.3));
    side = Math.max(160, Math.floor(side));
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = canvas.height = side * dpr; canvas.style.width = canvas.style.height = `${side}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
  }
  const toPx = (x: number, y: number, n: number): [number, number] => [side / 2 + x * side / n, side / 2 - y * side / n];
  function draw() {
    if (plot.hidden) return;
    const n = cells(), cw = side / n, half = Math.ceil(n / 2);
    ctx.fillStyle = '#e5e5e5'; ctx.fillRect(0, 0, side, side);
    ctx.fillStyle = '#fbf5f3';
    // cells centred on the origin, with a hairline of grid between them
    const off = (side / 2) % cw;
    for (let i = -1; i * cw + off - cw / 2 < side; i++) for (let j = -1; j * cw + off - cw / 2 < side; j++) ctx.fillRect(i * cw + off - cw / 2 + 0.75, j * cw + off - cw / 2 + 0.75, cw - 1.5, cw - 1.5);
    // every whole-number point gets an arrow; colour runs from blue (weakest) to red (strongest)
    const pts: [number, number, number, number, number][] = [];
    let max = 0;
    for (let x = -half; x <= half; x++) for (let y = -half; y <= half; y++) {
      const [vx, vy] = value(x, y), m = Math.hypot(vx, vy);
      if (!Number.isFinite(m) || m === 0) continue;
      pts.push([x, y, vx, vy, m]); if (m > max) max = m;
    }
    const len = cw * 0.78, head = Math.max(3, cw * 0.26);
    ctx.lineWidth = Math.max(1, cw * 0.07); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const [x, y, vx, vy, m] of pts) {
      const k = max ? m / max : 0, on = hover && hover[0] === x && hover[1] === y;
      ctx.strokeStyle = on ? '#000' : `rgb(${Math.round(255 * k)},0,${Math.round(255 * (1 - k))})`;
      const [px, py] = toPx(x, y, n), a = Math.atan2(-vy, vx), ex = px + Math.cos(a) * len, ey = py + Math.sin(a) * len;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(ex, ey);
      ctx.moveTo(ex - Math.cos(a - 0.5) * head, ey - Math.sin(a - 0.5) * head); ctx.lineTo(ex, ey); ctx.lineTo(ex - Math.cos(a + 0.5) * head, ey - Math.sin(a + 0.5) * head);
      ctx.stroke();
    }
    // the charges, when there are any
    for (const c of mode === 'common' ? charges : []) {
      const [px, py] = toPx(c.x, c.y, n), r = Math.max(9, cw * 0.42);
      ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fillStyle = c.q > 0 ? '#e2483f' : '#2f5fd8'; ctx.fill();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath();
      ctx.moveTo(px - r * 0.45, py); ctx.lineTo(px + r * 0.45, py);
      if (c.q > 0) { ctx.moveTo(px, py - r * 0.45); ctx.lineTo(px, py + r * 0.45); }
      ctx.stroke();
    }
    details();
  }
  function details() {
    const set = (k: string, v: string) => { $(`[data-d="${k}"]`).textContent = v; };
    if (!hover) { set('m', 'NA'); set('a', 'NA'); set('p', 'NA'); return; }
    const [vx, vy] = value(hover[0], hover[1]), m = Math.hypot(vx, vy);
    if (!Number.isFinite(m)) { set('m', 'undefined'); set('a', 'NA'); }
    else { let a = Math.atan2(vy, vx) * 180 / Math.PI; if (a < 0) a += 360; set('m', m.toFixed(2)); set('a', `${a.toFixed(2)} deg`); }
    set('p', `(${hover[0]},${hover[1]})`);
  }

  /* ---- screens ---- */
  function go(to: 'menu' | 'common' | 'custom') {
    $('[data-screen="menu"]').hidden = to !== 'menu';
    plot.hidden = to === 'menu';
    if (to === 'menu') return;
    mode = to; hover = null;
    $('[data-part="common"]').hidden = to !== 'common';
    $('[data-part="custom"]').hidden = to !== 'custom';
    if (to === 'common') showCommon(); else { setCharges(); }
    size();
    (to === 'custom' ? fxIn : $<HTMLElement>('[data-step="1"]')).focus({ preventScroll: true });
  }
  function plotCustom() {
    const a = parse(fxIn.value), b = parse(fyIn.value);
    fxIn.setAttribute('aria-invalid', String(!a)); fyIn.setAttribute('aria-invalid', String(!b));
    err.textContent = a && b ? '' : `Can't read ${!a && !b ? 'Fx or Fy' : !a ? 'Fx' : 'Fy'}. Use x, y, numbers, pi, sin, cos, tan, + - * / ^ and brackets.`;
    if (a && b) { custom = [a, b]; draw(); }
  }

  /* ---- input ---- */
  const at = (e: PointerEvent): [number, number] => {
    const r = canvas.getBoundingClientRect(), n = cells();
    return [((e.clientX - r.left) - side / 2) / (side / n), (side / 2 - (e.clientY - r.top)) / (side / n)];
  };
  const chargeAt = (x: number, y: number) => mode === 'common' ? charges.findIndex((c) => Math.hypot(c.x - x, c.y - y) < 0.7) : -1;
  const onMove = (e: PointerEvent) => {
    const [x, y] = at(e);
    if (drag !== null) {
      const c = charges[drag]!, nx = Math.round(x), ny = Math.round(y);
      if (c.x !== nx || c.y !== ny) { c.x = nx; c.y = ny; draw(); }
      return;
    }
    canvas.toggleAttribute('data-drag', chargeAt(x, y) >= 0);
    const h: [number, number] = [Math.round(x), Math.round(y)];
    if (!hover || hover[0] !== h[0] || hover[1] !== h[1]) { hover = h; draw(); }
  };
  const onDown = (e: PointerEvent) => {
    const [x, y] = at(e), i = chargeAt(x, y);
    if (i < 0) { onMove(e); return; }
    drag = i; canvas.setPointerCapture(e.pointerId); canvas.setAttribute('data-dragging', '');
  };
  const onUp = () => { drag = null; canvas.removeAttribute('data-dragging'); };
  const onLeave = () => { if (drag === null && hover) { hover = null; draw(); } };
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  canvas.addEventListener('pointerleave', onLeave);

  root.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const g = t.closest<HTMLElement>('[data-go]'); if (g) { go(g.dataset.go as 'menu' | 'common' | 'custom'); return; }
    const s = t.closest<HTMLElement>('[data-step]'); if (s) { index = (index + Number(s.dataset.step) + FIELDS.length) % FIELDS.length; hover = null; showCommon(); return; }
    const tr = t.closest<HTMLElement>('[data-try]'); if (tr) { const [a, b] = tr.dataset.try!.split('|'); fxIn.value = a!; fyIn.value = b!; plotCustom(); }
  });
  form.addEventListener('submit', (e) => { e.preventDefault(); plotCustom(); });
  zoom.addEventListener('input', draw);
  // the original's keys: W A S D move the first charge, the arrow keys the second
  const KEYS: Record<string, [number, number, number]> = { w: [0, 0, 1], a: [0, -1, 0], s: [0, 0, -1], d: [0, 1, 0], ArrowUp: [1, 0, 1], ArrowLeft: [1, -1, 0], ArrowDown: [1, 0, -1], ArrowRight: [1, 1, 0] };
  root.addEventListener('keydown', (e) => {
    if (plot.hidden || mode !== 'common' || !charges.length || (e.target as Element).closest('input')) return;
    const k = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (!k) return;
    if ((e.target as Element).closest('input[type=range]')) return;
    e.preventDefault();
    charges[k[0]]!.x += k[1]; charges[k[0]]!.y += k[2]; draw();
  });
  root.tabIndex = -1;

  const ro = new ResizeObserver(() => size()); ro.observe(root);
  return { destroy() { ro.disconnect(); host.innerHTML = ''; } };
}
