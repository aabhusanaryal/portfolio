// The scroll log: which page is at the top decides the section and role. Keeps header, counter,
// address bar and title in step. Typed and keyed jumps set scrollTop directly (no animation).
import { state, emit, $, type Boot } from './state';
import { pathFor } from '../../content/routes';

let log: HTMLElement;
const pages = () => Array.from(log.querySelectorAll<HTMLElement>('.page'));

function titleFor(sec: string, role: number, boot: Boot): string {
  const name = 'aabhusan aryal';
  if (sec === 'experience') {
    const h = document.querySelector(`.job[data-i="${role}"] h2`)?.firstChild?.textContent?.trim();
    return role === 0 ? `/experience · ${name}` : `/experience: ${h ?? boot.roles[role]?.slug} · ${name}`;
  }
  return `/${sec} · ${name}`;
}

function nearest(): HTMLElement | null {
  const top = log.getBoundingClientRect().top; let best: HTMLElement | null = null, bd = Infinity;
  for (const p of pages()) { const d = Math.abs(p.getBoundingClientRect().top - top); if (d < bd) { bd = d; best = p; } }
  return best;
}

function enter(sec: string, role: number, boot: Boot, force = false) {
  const prev = state.section, secChanged = sec !== prev, roleChanged = role !== state.role;
  if (!force && !secChanged && !(sec === 'experience' && roleChanged)) return;
  state.section = sec; state.role = sec === 'experience' ? role : 0;

  $('path').textContent = `/${sec}`;
  $('counter').textContent = sec === 'experience' ? `${String(role + 1).padStart(2, '0')} / ${String(boot.roles.length).padStart(2, '0')}` : '';
  const path = pathFor(sec, sec === 'experience' ? role : undefined);
  const home = location.pathname === '/' && path === '/whoami';   // / and /whoami are the same view; keep /
  if (location.pathname !== path && !home && !boot.notFound) history.replaceState(null, '', path + location.search);
  if (!boot.notFound) document.title = titleFor(sec, state.role, boot);

  if (secChanged || force) emit('section', sec, prev);
  else emit('role', role);
}

/** jump to a page instantly */
export function goPage(el: HTMLElement | undefined) { if (el) log.scrollTop = el.offsetTop - log.offsetTop; }
export function goSection(sec: string) { goPage(pages().find((p) => p.dataset.sec === sec)); }
export function step(d: number) {
  const ps = pages(), cur = nearest(), i = cur ? ps.indexOf(cur) : 0;
  goPage(ps[Math.max(0, Math.min(ps.length - 1, i + d))]);
}

export function initSections(boot: Boot) {
  log = $('log');
  let raf = 0;
  log.addEventListener('scroll', () => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const p = nearest(); if (!p) return;
      enter(p.dataset.sec!, p.dataset.i != null ? +p.dataset.i : 0, boot);
    });
  }, { passive: true });

  // land on the requested page (the inline script in Session.astro already scrolled there before paint)
  const { section, role } = boot.start;
  enter(section, role ?? 0, boot, true);
}
