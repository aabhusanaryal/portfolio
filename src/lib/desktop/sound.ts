// The desktop's few sounds, synthesized: no audio files. Our own notes; nothing here copies a Windows sound.
// Everything is a silent no-op when muted, when the browser has no Web Audio, or when it refuses to start.
export type Sound = 'ding' | 'stop';
const KEY = 'xp-muted';

export function muted(): boolean { try { return localStorage.getItem(KEY) === '1'; } catch { return false; } }
export function setMuted(on: boolean) { try { if (on) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch { /* storage off */ } }

let ctx: AudioContext | null = null;
function audio(): AudioContext | null {
  if (muted()) return null;
  try {
    const A = (globalThis as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext ?? (globalThis as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!A) return null;
    ctx ??= new A();
    if (ctx.state === 'suspended') void ctx.resume().catch(() => { /* no gesture yet */ });
    return ctx;
  } catch { return null; }
}

// partials: [type, hz, peak gain]; all share one attack and decay
const VOICES: Record<Sound, { parts: [OscillatorType, number, number][]; attack: number; decay: number }> = {
  ding: { parts: [['sine', 880, 0.12], ['sine', 1320, 0.05]], attack: 0.006, decay: 0.26 },
  stop: { parts: [['triangle', 392, 0.2], ['triangle', 415, 0.16], ['sine', 196, 0.1]], attack: 0.004, decay: 0.32 },
};

export function play(name: Sound) {
  const a = audio(); if (!a) return;
  try {
    const v = VOICES[name], t = a.currentTime;
    for (const [type, hz, peak] of v.parts) {
      const o = a.createOscillator(), g = a.createGain();
      o.type = type; o.frequency.value = hz;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + v.attack); g.gain.exponentialRampToValueAtTime(0.0001, t + v.attack + v.decay);
      o.connect(g).connect(a.destination); o.start(t); o.stop(t + v.attack + v.decay + 0.02);
    }
  } catch { /* audio is decoration */ }
}

/** the sound of a machine hanging: 40 ms of the stop chord caught in a loop, its pitch sagging */
export function stutter(seconds: number): { stop(): void } {
  const a = audio(); if (!a) return { stop() {} };
  try {
    const rate = a.sampleRate, len = Math.round(rate * 0.04), buf = a.createBuffer(1, len, rate), d = buf.getChannelData(0);
    const tri = (p: number) => 2 * Math.abs(2 * (p - Math.floor(p + 0.5))) - 1;
    for (let i = 0; i < len; i++) { const t = i / rate; d[i] = (0.5 * tri(392 * t) + 0.4 * tri(415 * t) + 0.25 * Math.sin(2 * Math.PI * 196 * t)) * Math.min(1, i / 40, (len - i) / 40); }
    const src = a.createBufferSource(), g = a.createGain(), t0 = a.currentTime;
    src.buffer = buf; src.loop = true;
    src.playbackRate.setValueAtTime(1, t0); src.playbackRate.linearRampToValueAtTime(0.82, t0 + seconds);
    g.gain.value = 0.16;
    src.connect(g).connect(a.destination); src.start(t0); src.stop(t0 + seconds);
    return { stop() { try { src.stop(); } catch { /* already over */ } } };
  } catch { return { stop() {} }; }
}
