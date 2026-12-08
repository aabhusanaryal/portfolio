// Phones have no hover, so there the letterfield pictures are in 3D all the time and follow the phone's tilt.
// Until the visitor allows motion access (iOS asks; it needs a tap) or if they decline, the picture sways by itself
// and a finger can turn it. Only the letterfield is affected. Maths in src/lib/tilt.ts.
import type { Letterfield } from '../letterfield.js';
import { fresh, target, recentre, sway, drag } from '../tilt';
import { state, on, emit } from './state';

type Orient = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<'granted' | 'denied'> };
const KEY = 'tilt';
const remembered = () => { try { return sessionStorage.getItem(KEY); } catch { return null; } };
const remember = (v: string) => { try { sessionStorage.setItem(KEY, v); } catch { /* private mode */ } };

export function initGyro(fields: Letterfield[], active: () => Letterfield | null) {
  if (!matchMedia('(pointer: coarse)').matches || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const s = fresh();
  let reading: { beta: number; gamma: number } | null = null, listening = false, allowed = false;
  let held: { id: number; x: number; y: number; dx: number; dy: number } | null = null;

  const pin = () => { active()?.set3D(true); if (state.section === 'contact' && !state.pinned) { state.pinned = true; emit('pin', true); } };
  on('section', () => setTimeout(pin, 0));   // after the stage has let go of the page being left
  pin();

  const onTilt = (e: DeviceOrientationEvent) => { if (e.beta != null && e.gamma != null) reading = { beta: e.beta, gamma: e.gamma }; };
  const listen = (yes: boolean) => {
    if (yes === listening) return;
    listening = yes;
    if (yes) window.addEventListener('deviceorientation', onTilt); else { window.removeEventListener('deviceorientation', onTilt); reading = null; }
  };
  const D = (window as { DeviceOrientationEvent?: Orient }).DeviceOrientationEvent;
  const needsAsking = typeof D?.requestPermission === 'function';
  if (D && !needsAsking) { allowed = true; listen(true); }                       // android: readings simply arrive
  else if (needsAsking && remembered() === 'granted') { allowed = true; listen(true); }
  // the sensor rests while the tab is hidden
  document.addEventListener('visibilitychange', () => { if (allowed) listen(!document.hidden); });

  // the first tap on a picture is the moment to ask (ios only lets a tap ask). a no is remembered for the visit
  const ask = () => {
    if (!needsAsking || allowed || remembered() === 'denied') return;
    D!.requestPermission!().then((r) => { remember(r); if (r === 'granted') { allowed = true; listen(true); } }).catch(() => remember('denied'));
  };

  for (const f of fields) {
    const el = f.canvas.parentElement ?? f.canvas;
    el.style.touchAction = 'none';
    el.addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse' || held) return; held = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, dy: 0 }; });
    el.addEventListener('pointermove', (e) => { if (held && e.pointerId === held.id) { held.dx = e.clientX - held.x; held.dy = e.clientY - held.y; } });
    const up = (e: PointerEvent) => { if (!held || e.pointerId !== held.id) return; held = null; if (e.type === 'pointerup') ask(); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  }

  let last = performance.now();
  const frame = (now: number) => {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    const f = active();
    if (!f || document.hidden) return;
    if (held) { const t = drag(held.dx, held.dy); f.setTilt(t.yaw, t.pitch, true); return; }
    if (reading) { recentre(s, reading.beta, reading.gamma, dt); const t = target(s, reading.beta, reading.gamma); f.setTilt(t.yaw, t.pitch); return; }
    const w = sway(now / 1000); f.setTilt(w.yaw, w.pitch);
  };
  requestAnimationFrame(frame);
}
