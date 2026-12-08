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

// The error chord: our own notes (D, A, D, F), each a soft square wave, struck and left to ring.
const CHORD = [293.66, 440, 587.33, 698.46];
function chordAt(t: number): number {
  let v = 0;
  for (const hz of CHORD) for (const n of [1, 3, 5, 7]) v += Math.sin(2 * Math.PI * hz * n * t) / (n * 1.6);
  return (v / CHORD.length) * Math.min(1, t / 0.004) * Math.exp(-t * 3.2);
}
let chordBuf: AudioBuffer | null = null, ringing: AudioBufferSourceNode | null = null;   // ringing: the chord now playing, cut when it sticks
function chord(a: AudioContext): AudioBuffer {
  if (chordBuf && chordBuf.sampleRate === a.sampleRate) return chordBuf;
  const len = Math.round(a.sampleRate * 0.9), b = a.createBuffer(1, len, a.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = chordAt(i / a.sampleRate);
  return (chordBuf = b);
}
/** a small, cheap speaker: no deep bass, no air, and a little clipping when pushed */
function speaker(a: AudioContext, gain: number): AudioNode {
  const hp = a.createBiquadFilter(), lp = a.createBiquadFilter(), clip = a.createWaveShaper(), g = a.createGain();
  hp.type = 'highpass'; hp.frequency.value = 160; lp.type = 'lowpass'; lp.frequency.value = 5200;
  const curve = new Float32Array(1024);
  for (let i = 0; i < curve.length; i++) { const x = (i / (curve.length - 1)) * 2 - 1; curve[i] = Math.tanh(x * 2.2) / Math.tanh(2.2); }
  clip.curve = curve; g.gain.value = gain;
  hp.connect(lp).connect(clip).connect(g).connect(a.destination);
  return hp;
}

const VOICES: Record<'ding', { parts: [OscillatorType, number, number][]; attack: number; decay: number }> = {
  ding: { parts: [['sine', 880, 0.12], ['sine', 1320, 0.05]], attack: 0.006, decay: 0.26 },
};

export function play(name: Sound) {
  const a = audio(); if (!a) return;
  try {
    if (name === 'stop') {
      const src = a.createBufferSource(); src.buffer = chord(a);
      src.connect(speaker(a, 0.5)); src.start();
      ringing = src;
      return;
    }
    const v = VOICES[name], t = a.currentTime;
    for (const [type, hz, peak] of v.parts) {
      const o = a.createOscillator(), g = a.createGain();
      o.type = type; o.frequency.value = hz;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + v.attack); g.gain.exponentialRampToValueAtTime(0.0001, t + v.attack + v.decay);
      o.connect(g).connect(a.destination); o.start(t); o.stop(t + v.attack + v.decay + 0.02);
    }
  } catch { /* audio is decoration */ }
}

/** The sound of a machine that hung mid-sound: the sound card keeps replaying the last few milliseconds it was given.
 *  A slice of the error chord loops with no fade at the seam, so every repeat clicks and the loop turns into a buzz.
 *  Now and then the stuck slice jumps, the way the buffer did when the system twitched. Ends in a hard cut. */
export function stutter(seconds: number): { stop(): void } {
  const a = audio(); if (!a) return { stop() {} };
  try {
    const buf = chord(a), out = speaker(a, 0.55), t0 = a.currentTime, srcs: AudioBufferSourceNode[] = [];
    try { ringing?.stop(t0); } catch { /* already over */ } ringing = null;
    // [where in the chord the slice starts, slice length, share of the time] in seconds and fractions
    const plan: [number, number, number][] = [[0.11, 0.032, 0.42], [0.118, 0.016, 0.12], [0.11, 0.032, 0.2], [0.06, 0.024, 0.1], [0.11, 0.032, 0.16]];
    let t = t0;
    for (const [at, len, share] of plan) {
      const src = a.createBufferSource(), d = seconds * share;
      src.buffer = buf; src.loop = true; src.loopStart = at; src.loopEnd = at + len;
      src.connect(out); src.start(t, at); src.stop(t + d);
      srcs.push(src); t += d;
    }
    return { stop() { for (const s of srcs) { try { s.stop(); } catch { /* already over */ } } } };
  } catch { return { stop() {} }; }
}
