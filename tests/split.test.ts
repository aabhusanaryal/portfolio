import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BILL, PEOPLE, SMS, type Bill, type Person } from '../src/lib/khaata/data.ts';
import { totalPaisa, shares, npr } from '../src/lib/khaata/split.ts';

const everyone = [...PEOPLE];
const all = Object.fromEntries(BILL.lines.map((l) => [l.id, everyone]));
const finalSplit = { ...all, lime: ['you', 'Prabigya', 'Aditya'] as Person[], mocha: ['Nisan'] as Person[] };
const sum = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);

test('the bill adds up to what the bank says left the account', () => assert.equal(totalPaisa(BILL), SMS.amountPaisa));
test('the bill is 4,972.00', () => assert.equal(npr(totalPaisa(BILL)), '4,972.00'));
test('everyone on everything is 1,243.00 each', () => assert.deepEqual(shares(BILL, all), { you: 124300, Prabigya: 124300, Aditya: 124300, Nisan: 124300 }));
test("the mocha is Nisan's and the espresso limes are everyone else's", () =>
  assert.deepEqual(shares(BILL, finalSplit), { you: 118085, Prabigya: 118085, Aditya: 118085, Nisan: 142945 }));
test('shares always sum to the total, part-way through ticking too', () => {
  const half = { ...all, mocha: ['Nisan'] as Person[] };
  assert.equal(sum(shares(BILL, half)), totalPaisa(BILL));
  assert.equal(sum(shares(BILL, finalSplit)), totalPaisa(BILL));
});
test('paisa left over by a division stay with you', () => {
  const small: Bill = { shop: 's', lines: [{ id: 'tea', name: 'Tea', qty: 1, rate: 100 }], servicePct: 0, vatPct: 0 };
  assert.deepEqual(shares(small, { tea: ['you', 'Prabigya', 'Aditya'] }), { you: 3334, Prabigya: 3333, Aditya: 3333, Nisan: 0 });
});
test('a line nobody is ticked for is yours', () => {
  const small: Bill = { shop: 's', lines: [{ id: 'tea', name: 'Tea', qty: 2, rate: 50 }], servicePct: 10, vatPct: 13 };
  assert.deepEqual(shares(small, { tea: [] }), { you: 12430, Prabigya: 0, Aditya: 0, Nisan: 0 });
  assert.deepEqual(shares(small, {}), { you: 12430, Prabigya: 0, Aditya: 0, Nisan: 0 });
});
test('amounts read with grouping and two decimals', () => {
  assert.equal(npr(142945), '1,429.45'); assert.equal(npr(0), '0.00'); assert.equal(npr(5), '0.05'); assert.equal(npr(123456789), '1,234,567.89');
});
