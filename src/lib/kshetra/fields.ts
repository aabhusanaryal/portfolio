// The common functions from Kshetra's menu, in its order. The last three place two charges, which can be
// moved: in the original with W A S D and the arrow keys, here also by dragging them.

export interface Charge { x: number; y: number; q: 1 | -1 }
export interface Field {
  name: string;
  eqn: string;
  fx(x: number, y: number, c: Charge[]): number;
  fy(x: number, y: number, c: Charge[]): number;
  charges?: Charge['q'][];
}

/** the field of point charges at (x, y): each pushes along r / |r|^2 */
function coulomb(x: number, y: number, cs: Charge[], axis: 'x' | 'y') {
  let s = 0;
  for (const c of cs) {
    const dx = x - c.x, dy = y - c.y, r2 = dx * dx + dy * dy;
    s += c.q * (axis === 'x' ? dx : dy) / r2;
  }
  return s;
}

export const FIELDS: Field[] = [
  { name: 'Curl', eqn: 'Fx = -y\nFy = x', fx: (_x, y) => -y, fy: (x) => x },
  { name: 'Positive charge at O', eqn: 'Fx = cos(p) / r\nFy = sin(p) / r\np = arctan(y / x)', fx: (x, y) => x / (x * x + y * y), fy: (x, y) => y / (x * x + y * y) },
  { name: 'Sink', eqn: 'Fx = -x\nFy = -y', fx: (x) => -x, fy: (_x, y) => -y },
  { name: 'Source', eqn: 'Fx = x\nFy = y', fx: (x) => x, fy: (_x, y) => y },
  { name: 'Interaction of charges', eqn: 'Two positive charges\nF = r1 / |r1|² + r2 / |r2|²', charges: [1, 1],
    fx: (x, y, c) => coulomb(x, y, c, 'x'), fy: (x, y, c) => coulomb(x, y, c, 'y') },
  { name: 'Interaction of charges', eqn: 'Two negative charges\nF = -r1 / |r1|² - r2 / |r2|²', charges: [-1, -1],
    fx: (x, y, c) => coulomb(x, y, c, 'x'), fy: (x, y, c) => coulomb(x, y, c, 'y') },
  { name: 'Interaction of charges', eqn: 'A positive and a negative charge\nF = r1 / |r1|² - r2 / |r2|²', charges: [1, -1],
    fx: (x, y, c) => coulomb(x, y, c, 'x'), fy: (x, y, c) => coulomb(x, y, c, 'y') },
];

/** where the two charges start, as in the original */
export const START: [number, number][] = [[-5, 0], [5, 0]];
