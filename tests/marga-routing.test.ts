import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fare, findTrips, rideShape, rideStops, type Line } from '../src/lib/marga/routing.ts';
import { NETWORK } from '../src/lib/marga/network.ts';

const line = (name: string, stops: string[]): Line => ({ name, yatayat: [], vehicles: [], stops, legs: stops.slice(1).map((_, i) => [[i, 0], [i + 1, 0]]), meters: stops.slice(1).map(() => 1000) });
const L = [line('A', ['a', 'b', 'c', 'd']), line('B', ['x', 'c', 'y']), line('C', ['y', 'z'])];

test('a direct bus, in either direction', () => {
  assert.deepEqual(findTrips(L, 'a', 'd'), [[{ line: 0, from: 0, to: 3 }]]);
  assert.deepEqual(findTrips(L, 'd', 'b'), [[{ line: 0, from: 3, to: 1 }]]);
  assert.deepEqual(rideStops(L, { line: 0, from: 3, to: 1 }), ['d', 'c', 'b']);
});

test('one change where two buses share a stop', () => {
  assert.deepEqual(findTrips(L, 'a', 'x'), [[{ line: 0, from: 0, to: 2 }, { line: 1, from: 1, to: 0 }]]);
});

test('two changes only when nothing simpler works', () => {
  assert.deepEqual(findTrips(L, 'a', 'z'), [[{ line: 0, from: 0, to: 2 }, { line: 1, from: 1, to: 2 }, { line: 2, from: 0, to: 1 }]]);
});

test('no trip to the same stop, or to a stop no bus reaches', () => {
  assert.deepEqual(findTrips(L, 'a', 'a'), []);
  assert.deepEqual(findTrips(L, 'a', 'nowhere'), []);
});

test('a ride backwards draws its road backwards', () => {
  const s = rideShape(L, { line: 0, from: 2, to: 0 });
  assert.deepEqual(s[0], [2, 0]); assert.deepEqual(s[s.length - 1], [0, 0]);
});

test('fares follow the distance bands', () => {
  assert.deepEqual([3, 5, 7, 12, 18, 30].map(fare), [18, 18, 23, 27, 30, 35]);
});

test('every stop in the sample network can reach every other', () => {
  const lines = NETWORK.routes.map((r) => ({ ...r, yatayat: [r.yatayat] }));
  const names = Object.keys(NETWORK.stops);
  for (const a of names) for (const b of names) if (a !== b) assert.ok(findTrips(lines, a, b).length, `${a} to ${b}`);
  for (const r of NETWORK.routes) for (const s of r.stops) assert.ok(NETWORK.stops[s], s);
});
