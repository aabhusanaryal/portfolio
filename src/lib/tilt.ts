// Where a phone's tilt (or a finger) wants a letterfield picture to face. Pure maths; the letterfield's own
// spring does the smoothing. Angles out are radians; sensor readings in are degrees (beta: front-back, gamma: left-right).
const RAD = Math.PI / 180;
export const MAX_YAW = 12 * RAD, MAX_PITCH = 8 * RAD;
const FULL_GAMMA = 30, FULL_BETA = 25;   // degrees of tilt that reach the limit
const RECENTRE_S = 4;                    // how quickly "flat" follows the way the phone is being held

export interface TiltState { n0: { beta: number; gamma: number } | null }
export const fresh = (): TiltState => ({ n0: null });
const clamp = (v: number, m: number) => Math.max(-m, Math.min(m, v));

/** the turn for a sensor reading. the first reading becomes "flat" */
export function target(s: TiltState, beta: number, gamma: number): { yaw: number; pitch: number } {
  if (!Number.isFinite(beta) || !Number.isFinite(gamma)) return { yaw: 0, pitch: 0 };
  s.n0 ??= { beta, gamma };
  return { yaw: clamp((gamma - s.n0.gamma) / FULL_GAMMA * MAX_YAW, MAX_YAW), pitch: clamp((beta - s.n0.beta) / FULL_BETA * MAX_PITCH, MAX_PITCH) };
}

/** let "flat" drift toward the current reading, so reading in bed or on a slope settles back to level */
export function recentre(s: TiltState, beta: number, gamma: number, dt: number) {
  if (!s.n0 || !Number.isFinite(beta) || !Number.isFinite(gamma)) return;
  const k = 1 - Math.exp(-dt / RECENTRE_S);
  s.n0.beta += (beta - s.n0.beta) * k; s.n0.gamma += (gamma - s.n0.gamma) * k;
}

/** with no sensor: a slow drift that shows the picture has depth */
export const sway = (t: number): { yaw: number; pitch: number } => ({ yaw: Math.sin(t * 2 * Math.PI / 9) * 4 * RAD, pitch: Math.sin(t * 2 * Math.PI / 13 + 1) * 2.5 * RAD });

/** a finger dragged (dx, dy) pixels from where it went down */
export const drag = (dx: number, dy: number): { yaw: number; pitch: number } => ({ yaw: clamp(dx / 6 * RAD, MAX_YAW), pitch: clamp(-dy / 6 * RAD, MAX_PITCH) });
