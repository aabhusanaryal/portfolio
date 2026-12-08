// Bill maths in whole paisa. Service charge and VAT follow each person's own items, in proportion.
import { PEOPLE, type Bill, type Person } from './data.ts';

const linePaisa = (qty: number, rate: number) => Math.round(qty * rate * 100);
export const subtotalPaisa = (b: Bill) => b.lines.reduce((n, l) => n + linePaisa(l.qty, l.rate), 0);
export const servicePaisa = (b: Bill) => Math.round(subtotalPaisa(b) * b.servicePct / 100);
export const vatPaisa = (b: Bill) => Math.round((subtotalPaisa(b) + servicePaisa(b)) * b.vatPct / 100);
export const totalPaisa = (b: Bill) => subtotalPaisa(b) + servicePaisa(b) + vatPaisa(b);

/** each person's share of the whole bill. `had` maps a line id to who had it; a line with nobody is yours.
 *  whatever a division leaves over stays with you, so the shares always add up to the total. */
export function shares(b: Bill, had: Record<string, readonly Person[]>): Record<Person, number> {
  const sub = Object.fromEntries(PEOPLE.map((p) => [p, 0])) as Record<Person, number>;
  for (const l of b.lines) {
    const who = had[l.id]?.length ? had[l.id]! : ['you' as Person], amount = linePaisa(l.qty, l.rate), each = Math.floor(amount / who.length);
    who.forEach((p) => { sub[p] += each; });
    sub.you += amount - each * who.length;
  }
  const subtotal = subtotalPaisa(b), total = totalPaisa(b);
  const out = Object.fromEntries(PEOPLE.map((p) => [p, subtotal ? Math.floor(sub[p] * total / subtotal) : 0])) as Record<Person, number>;
  out.you += total - PEOPLE.reduce((n, p) => n + out[p], 0);
  return out;
}

/** 142945 -> '1,429.45' */
export function npr(paisa: number): string {
  const whole = Math.floor(Math.abs(paisa) / 100), dec = String(Math.abs(paisa) % 100).padStart(2, '0');
  return `${paisa < 0 ? '-' : ''}${whole.toLocaleString('en-US')}.${dec}`;
}
