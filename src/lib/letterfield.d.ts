// Types for the letterfield engine (plain JS, see letterfield.js).
export interface Letterfield {
  setColors(c: { palette?: string[]; bg?: string; bg2?: string }): void;
  pick(i: number): void;
  effect(name: 'fall' | 'explode' | 'tilt' | null): 'fall' | 'explode' | 'tilt' | null;
  gravity(): 'fall' | 'explode' | 'tilt' | null;
  loadShapes(list: ({ url: string; pad?: number; lum?: boolean } | { draw: string })[]): Promise<number[]>;
  show(id: number, cfg?: { text?: string; glyphs?: string }): void;
  setGlyphs(cfg: { text?: string; glyphs?: string }): void;
  blendTo(t: number): void;
  /** steer the 3D view (radians). `fast` follows closely, for a dragging finger */
  setTilt(yaw: number, pitch: number, fast?: boolean): void;
  /** 3D on and staying on, or off */
  set3D(on: boolean): void;
  canvas: HTMLCanvasElement;
  destroy(): void;
}
export interface LetterfieldOptions {
  variant?: number; mode?: number; bg?: string; bg2?: string; palette?: string[];
  portraits?: string[]; autoplay?: boolean; box?: [number, number, number, number]; cell?: [number, number];
  fade?: number; wave?: number; morphMs?: number; host?: HTMLElement; hoverTilt?: boolean; textCrawl?: boolean;
  onEffect?: (name: string | null) => void;
  /** draw only the background field, with no shape */
  blank?: boolean;
  /** mix some letters into the shape, and hide a word among them */
  sprinkle?: { rate?: number; word?: string };
  text?: string; glyphs?: string;
}
export const ERAS: { id: string; label: string; ramp: string }[];
export function mount(canvas: HTMLCanvasElement, opts?: LetterfieldOptions): Letterfield;
