// Shared state for the session modules, plus a tiny event bus. Modules talk only through this.
import type { Theme } from '../../content/themes';

export interface Boot {
  start: { section: string; role?: number };
  notFound: string | null;
  portraits: string[];
  portraitWord: string;
  shapes: { name: string; url?: string; draw?: string }[];
  roles: { slug: string; logo: string; stack: string[]; fieldText?: string }[];
  city: { days: import('../commit-graph').CommitDay[] };
  commands: { name: string; description: string }[];
  themes: Record<string, Theme>;
}

export type Effect = 'fall' | 'explode' | 'tilt' | null;

export const state = {
  section: 'whoami',
  role: 0,
  theme: 'dusk',      // committed
  preview: null as string | null,
  effect: null as Effect,   // easter-egg effect on the current section's letterfield
  pinned: false,            // /contact city pinned in 3d
};

export const currentTheme = (boot: Boot): Theme => boot.themes[state.preview ?? state.theme] ?? boot.themes.dusk!;

type Handler = (...a: any[]) => void;
const handlers: Record<string, Handler[]> = {};
export const on = (ev: string, fn: Handler) => { (handlers[ev] ??= []).push(fn); };
export const emit = (ev: string, ...a: unknown[]) => { (handlers[ev] ?? []).forEach((fn) => fn(...a)); };

export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
export const fine = () => matchMedia('(hover: hover) and (pointer: fine)').matches;
