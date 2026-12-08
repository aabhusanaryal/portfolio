import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { muted, setMuted, play, stutter } from '../src/lib/desktop/sound.ts';

const g = globalThis as Record<string, unknown>;
beforeEach(() => {
  const store = new Map<string, string>();
  g.localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); }, removeItem: (k: string) => { store.delete(k); } };
});

test('sound is on by default', () => assert.equal(muted(), false));
test('mute is remembered', () => { setMuted(true); assert.equal(muted(), true); setMuted(false); assert.equal(muted(), false); });
test('with storage switched off nothing throws and sound stays on', () => {
  g.localStorage = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); }, removeItem() { throw new Error('denied'); } };
  assert.equal(muted(), false);
  assert.doesNotThrow(() => setMuted(true));
});
test('with no audio support, playing is a silent no-op', () => {
  assert.doesNotThrow(() => { play('ding'); play('stop'); stutter(1).stop(); });
});
test('a failing audio context does not throw either', () => {
  g.AudioContext = class { constructor() { throw new Error('blocked'); } };
  assert.doesNotThrow(() => { play('ding'); stutter(1).stop(); });
  delete g.AudioContext;
});
