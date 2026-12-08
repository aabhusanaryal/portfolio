// The prompt, its zsh-style command menu, command handling, and page-level keys.
// Ported from the board's run / matches / onKey / onRootKey.
import { state, emit, on, $, type Boot } from './state';
import { goSection, step } from './sections';
import { activeLetterfield } from './stage';
import { openThemes, pickTheme } from './themes';

let input: HTMLInputElement;
let q = '';
let sel = 0;
let focused = false;

const SECTIONS = ['whoami', 'experience', 'contact'];
const ALIASES: Record<string, string> = { github: 'contact' };

function print(cmd: string | null, text?: string) {
  const out = $('out');
  if (!cmd) { out.hidden = true; return; }
  $('out-cmd').textContent = `$ ${cmd}`; $('out-text').textContent = text ?? ''; out.hidden = false;
}

function matches(boot: Boot) {
  const t = q.trim().toLowerCase(), want = t.startsWith('/') ? t : '/' + t;
  return boot.commands.filter((c) => !t || ('/' + c.name).startsWith(want));
}
// the menu is for typing a command: it opens on '/', never on an empty prompt
const menuOpen = (boot: Boot) => focused && q.startsWith('/') && matches(boot).length > 0;

function renderMenu(boot: Boot) {
  const menu = $('cmd-menu'), m = matches(boot), show = menuOpen(boot);
  menu.hidden = !show;
  input.setAttribute('aria-expanded', String(show));
  if (show) input.setAttribute('aria-controls', 'cmd-menu'); else input.removeAttribute('aria-controls');
  if (!show) return;
  sel = Math.min(sel, m.length - 1);
  menu.innerHTML = '';
  m.forEach((c, i) => {
    const row = document.createElement('div');
    row.className = 'menu-row'; row.setAttribute('role', 'option'); row.id = `cmd-${c.name}`;
    row.setAttribute('aria-selected', String(i === sel));
    row.innerHTML = `<span></span><span></span>`;
    row.children[0]!.textContent = '/' + c.name; row.children[1]!.textContent = c.description;
    row.addEventListener('mouseenter', () => { sel = i; renderMenu(boot); });
    row.addEventListener('mousedown', (e) => { e.preventDefault(); submit(boot, '/' + c.name); });
    menu.appendChild(row);
  });
  input.setAttribute('aria-activedescendant', `cmd-${m[sel]!.name}`);
}

function togglePin() { state.pinned = !state.pinned; emit('pin', state.pinned); }

export function run(boot: Boot, raw: string) {
  const cmd = raw.trim(); if (!cmd) return;
  const [head, arg] = cmd.split(/\s+/), c = head!.toLowerCase();
  const name = ALIASES[c.replace(/^\//, '')] ?? c.replace(/^\//, '');

  if (SECTIONS.includes(name) && c.startsWith('/')) { print(null); goSection(name); return; }
  // clear the screen: back to the welcome line; the desktop listens and waits for a key, then runs /whoami again
  if (c === '/clear') { print(null); input.value = ''; input.blur(); document.dispatchEvent(new CustomEvent('tty:clear')); return; }
  if (c === '/theme') {
    const t = (arg ?? '').toLowerCase();
    if (!t) { print(null); openThemes(boot); return; }
    if (pickTheme(boot, t)) { print(cmd, `theme: ${t}.`); return; }
    print(cmd, `no theme called ${t}. try: ${Object.keys(boot.themes).join(' ')}`); return;
  }
  if (c === '/help') {
    print(cmd, boot.commands.map((x) => ('/' + x.name).padEnd(14) + x.description).join('\n')); return;
  }
  const FX: Record<string, 'fall' | 'explode' | 'tilt'> = { '/fall': 'fall', '/gravity': 'fall', '/explode': 'explode', '/3d': 'tilt' };
  const fx = FX[c];
  if (fx && state.section === 'contact') {
    if (fx === 'tilt') { togglePin(); print(cmd, state.pinned ? '3d, pinned. run it again to let go.' : 'flat again.'); }
    else print(cmd, `nothing to ${fx === 'fall' ? 'drop' : 'blow up'} here.`);
    return;
  }
  if (fx) {
    const lf = activeLetterfield(), now = lf ? lf.effect(state.effect === fx ? null : fx) : null;
    state.effect = now;
    print(cmd, !now ? 'back to normal.' : now === 'fall' ? 'everything falls. run it again to bring it back.' : now === 'explode' ? 'boom. click to blast it again.' : '3d, pinned. run it again to let go.');
    return;
  }
  // not in /help: the ways people try to break a computer
  const line = raw.trim().replace(/\s+/g, ' ');
  if (/^(sudo )?rm -(rf|fr) (\/|\/\*|~|c:\\?)$/i.test(line) || /^(del|rd|rmdir)( \/s)?( \/q)? (c:\\windows\\)?system32$/i.test(line) || /^format c:$/i.test(line)) {
    print(cmd, 'deleting system32...');
    document.dispatchEvent(new CustomEvent('desk:crash'));
    return;
  }
  print(cmd, `${c}: command not found. type / for the list`);
}

function submit(boot: Boot, text: string) {
  run(boot, text); input.value = ''; q = ''; sel = 0; renderMenu(boot);
}

export function initPrompt(boot: Boot) {
  input = $<HTMLInputElement>('prompt');
  input.setAttribute('role', 'combobox');
  input.addEventListener('input', () => { q = input.value; sel = 0; renderMenu(boot); });
  input.addEventListener('focus', () => { focused = true; renderMenu(boot); });
  input.addEventListener('blur', () => { focused = false; renderMenu(boot); });
  input.addEventListener('keydown', (e) => {
    const m = matches(boot), open = q.startsWith('/');
    if (open && m.length && (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Tab')) {
      e.preventDefault();
      const d = e.key === 'ArrowUp' || (e.key === 'Tab' && e.shiftKey) ? -1 : 1;
      sel = (sel + d + m.length) % m.length; renderMenu(boot); return;
    }
    if (e.key === 'Enter') {
      const typed = input.value.trim(), pick = m[Math.min(sel, m.length - 1)];
      submit(boot, open && pick && typed !== '/' + pick.name && m.length ? '/' + pick.name : typed);
    } else if (e.key === 'Escape') { print(null); input.blur(); document.getElementById('tty')!.focus(); }
  });

  // page-level keys, only when no field has focus
  const root = document.getElementById('tty')!;
  root.tabIndex = -1;
  document.addEventListener('keydown', (e) => {
    const t = e.target as HTMLElement;
    if (e.metaKey || e.ctrlKey || e.altKey || t.closest('input, textarea, button, a, [contenteditable]')) return;
    // on the desktop, only while the terminal window is the active one
    const win = root.closest('.win');
    if (win && (!win.hasAttribute('data-active') || win.hasAttribute('data-min') || !win.contains(t) && t !== document.body)) return;
    if (e.key === 'j' || e.key === 'ArrowDown' || e.key === 'PageDown') { e.preventDefault(); step(1); return; }
    if (e.key === 'k' || e.key === 'ArrowUp' || e.key === 'PageUp') { e.preventDefault(); step(-1); return; }
    if (e.key === '/') { e.preventDefault(); input.focus(); input.value = q = '/'; sel = 0; renderMenu(boot); return; }
    if (e.key === 't') { e.preventDefault(); openThemes(boot); return; }
    // easter eggs, never listed
    if (state.section === 'contact') {
      if (e.key === '3' || (e.key === 'Escape' && state.pinned)) togglePin();
      return;
    }
    const KEYS: Record<string, 'fall' | 'explode' | 'tilt'> = { g: 'fall', x: 'explode', '3': 'tilt' };
    const fx = KEYS[e.key];
    const lf = activeLetterfield();
    if (fx && lf) state.effect = lf.effect(state.effect === fx ? null : fx);
    else if (e.key === 'Escape' && lf && state.effect) { lf.effect(null); state.effect = null; }
  });

  // output is a reply to the last command; moving on through the story dismisses it
  on('section', () => print(null)); on('role', () => print(null));

  if (boot.notFound) print(boot.notFound, `${boot.notFound}: command not found. type / for the list`);
}
