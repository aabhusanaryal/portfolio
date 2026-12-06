// Theme picker. Hover or arrow keys preview live (CSS variables + shader setColors, no remount);
// click or Enter commits and saves; leaving, blur or Esc reverts.
import { state, emit, $, type Boot } from './state';
import { themeVars } from '../../content/themes';

let names: string[] = [];
let sel = 0;
let open = false;

function apply(boot: Boot) {
  const key = state.preview ?? state.theme, t = boot.themes[key]!;
  const root = document.documentElement;
  for (const [k, v] of Object.entries(themeVars(t))) root.style.setProperty(k, v);
  root.dataset.theme = key;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', t.bg);
  $('theme-swatch').innerHTML = t.pal.map((c) => `<span style="color:${c}">█</span>`).join('');
  $('theme-name').textContent = key;
  emit('paint');
}

function render() {
  const list = $('theme-list');
  list.querySelectorAll<HTMLElement>('.theme-row').forEach((row, i) => {
    const n = row.dataset.theme!, on = open && i === sel;
    row.setAttribute('aria-selected', String(on));
    row.querySelector('.theme-mark')!.textContent = n === state.theme ? '>' : ' ';
  });
}

function rowStyle(boot: Boot) {
  $('theme-list').querySelectorAll<HTMLElement>('.theme-row').forEach((row, i) => {
    const t = boot.themes[row.dataset.theme!]!;
    row.style.boxShadow = `inset 0 0 0 1px ${open && i === sel ? t.accent : t.line}`;
  });
}

export function setPreview(boot: Boot, name: string | null) {
  if (state.preview === name) return;
  state.preview = name; apply(boot);
}

export function pickTheme(boot: Boot, name: string) {
  if (!boot.themes[name]) return false;
  try { localStorage.setItem('tty-theme', name); } catch { /* private mode */ }
  state.theme = name; state.preview = null;
  closeThemes(boot); apply(boot);
  $('theme-btn').setAttribute('aria-label', `theme: ${name}. change theme`);
  return true;
}

export function openThemes(boot: Boot) {
  open = true; sel = Math.max(0, names.indexOf(state.theme));
  $('theme-list').hidden = false; $('theme-btn').setAttribute('aria-expanded', 'true');
  render(); rowStyle(boot); $('theme-btn').focus();
}

export function closeThemes(boot: Boot) {
  if (!open) return;
  open = false; $('theme-list').hidden = true; $('theme-btn').setAttribute('aria-expanded', 'false');
  setPreview(boot, null); render(); rowStyle(boot);
}

export function initThemes(boot: Boot) {
  names = Object.keys(boot.themes);
  const saved = document.documentElement.dataset.theme;
  state.theme = saved && boot.themes[saved] ? saved : 'dusk';
  if (state.theme !== 'dusk') apply(boot);   // shaders mount with the theme already; this syncs the button
  render();

  const btn = $('theme-btn'), list = $('theme-list');
  btn.addEventListener('click', () => (open ? closeThemes(boot) : openThemes(boot)));
  btn.addEventListener('blur', () => closeThemes(boot));
  btn.addEventListener('keydown', (e) => {
    if (!open) { if (e.key === 'ArrowDown') { e.preventDefault(); openThemes(boot); } return; }
    const n = names.length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Tab') {
      e.preventDefault();
      sel = (sel + (e.key === 'ArrowUp' || (e.key === 'Tab' && e.shiftKey) ? -1 : 1) + n) % n;
      render(); rowStyle(boot); setPreview(boot, names[sel]!);
    } else if (e.key === 'Enter') { e.preventDefault(); pickTheme(boot, names[sel]!); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeThemes(boot); }
  });
  list.querySelectorAll<HTMLElement>('.theme-row').forEach((row, i) => {
    row.addEventListener('pointerenter', () => { sel = i; render(); rowStyle(boot); setPreview(boot, row.dataset.theme!); });
    row.addEventListener('mousedown', (e) => { e.preventDefault(); pickTheme(boot, row.dataset.theme!); });
  });
  list.addEventListener('pointerleave', () => setPreview(boot, null));
}
