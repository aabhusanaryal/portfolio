import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_YAW, MAX_PITCH, fresh, target, recentre, sway, drag } from '../src/lib/tilt.ts';

const near = (a: number, b: number, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps, `${a} is not within ${eps} of ${b}`);

test('the angle the phone is first held at is flat', () => {
  const s = fresh();
  assert.deepEqual(target(s, 40, -5), { yaw: 0, pitch: 0 });
});
test('tilting right turns the picture, in proportion', () => {
  const s = fresh(); target(s, 40, 0);
  const t = target(s, 40, 10);
  assert.ok(t.yaw > 0 && t.yaw < MAX_YAW); near(t.pitch, 0);
});
test('a big tilt stops at the limit, both ways and on both axes', () => {
  const s = fresh(); target(s, 0, 0);
  near(target(s, 0, 90).yaw, MAX_YAW); near(target(s, 0, -90).yaw, -MAX_YAW);
  near(target(s, 90, 0).pitch, MAX_PITCH); near(target(s, -90, 0).pitch, -MAX_PITCH);
});
test('readings that are not numbers leave the picture flat', () => {
  const s = fresh();
  assert.deepEqual(target(s, NaN, NaN), { yaw: 0, pitch: 0 });
  assert.equal(s.n0, null);
});
test('held off-centre, flat drifts to where the phone now is', () => {
  const s = fresh(); target(s, 0, 0);
  for (let i = 0; i < 750; i++) recentre(s, 20, 10, 0.016);   // 12 seconds
  assert.ok(Math.abs(s.n0!.beta - 20) < 1 && Math.abs(s.n0!.gamma - 10) < 0.5);
  const t = target(s, 20, 10); assert.ok(Math.abs(t.yaw) < MAX_YAW * 0.06 && Math.abs(t.pitch) < MAX_PITCH * 0.06);
});
test('a short tilt is not recentred away', () => {
  const s = fresh(); target(s, 0, 0);
  for (let i = 0; i < 20; i++) recentre(s, 0, 10, 0.016);     // a third of a second
  assert.ok(target(s, 0, 10).yaw > MAX_YAW * 0.25);
});
test('with no sensor the picture sways gently and stays inside its range', () => {
  for (let t = 0; t <= 30; t += 0.1) { const w = sway(t); assert.ok(Math.abs(w.yaw) <= 4.01 * Math.PI / 180 && Math.abs(w.pitch) <= 2.51 * Math.PI / 180); }
  assert.notDeepEqual(sway(1), sway(3));
});
test('dragging turns one degree per six pixels and stops at the limits', () => {
  near(drag(60, 0).yaw, 10 * Math.PI / 180); near(drag(0, -30).pitch, 5 * Math.PI / 180);
  near(drag(9000, 9000).yaw, MAX_YAW); near(drag(9000, 9000).pitch, -MAX_PITCH);
});
