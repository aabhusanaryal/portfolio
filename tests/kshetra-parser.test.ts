import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse } from '../src/lib/kshetra/parser.ts';

const at = (s: string, x = 0, y = 0) => parse(s)!(x, y);

test('variables and precedence', () => {
  assert.equal(at('-y', 2, 3), -3);
  assert.equal(at('x + 2*y', 1, 2), 5);
  assert.equal(at('(x+1)*(y-1)', 2, 3), 6);
  assert.equal(at('2^3^2'), 512);            // right associative
  assert.equal(at('-x^2', 3), -9);           // the power binds tighter than the sign
});

test('functions, pi and implied multiplication', () => {
  assert.ok(Math.abs(at('sin(pi/2)') - 1) < 1e-12);
  assert.equal(at('2x', 4), 8);
  assert.equal(at('x(y+1)', 2, 1), 4);
  assert.ok(Math.abs(at('cos(x)y', 0, 5) - 5) < 1e-12);
});

test('empty is zero, nonsense is refused', () => {
  assert.equal(at(''), 0);
  for (const bad of ['x +', '(x', 'x)', '*2', 'z', 'sin', '2..3']) assert.equal(parse(bad), null, bad);
});

test('division by zero gives a value the plot can skip', () => {
  assert.ok(!Number.isFinite(at('1/x', 0)));
});
