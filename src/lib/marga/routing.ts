// Finding buses between two stops, the way Marga's backend answered: every way to get there with at most
// two changes, fewest changes first, then shortest. Buses run both ways along their stops.

export interface Line { name: string; yatayat: string[]; vehicles: string[]; stops: string[]; legs: [number, number][][]; meters: number[] }
/** one bus ridden from stop index `from` to stop index `to` of line `line` (to may be before from) */
export interface Ride { line: number; from: number; to: number }
export type Trip = Ride[];

/** the fare for a ride, as Marga estimated it from the distance */
export function fare(km: number) {
  if (km <= 5) return 18;
  if (km <= 10) return 23;
  if (km <= 15) return 27;
  if (km <= 20) return 30;
  return 35;
}

export const rideMeters = (lines: Line[], r: Ride) => {
  const m = lines[r.line]!.meters, [a, b] = r.from < r.to ? [r.from, r.to] : [r.to, r.from];
  return m.slice(a, b).reduce((s, x) => s + x, 0);
};
export const tripMeters = (lines: Line[], t: Trip) => t.reduce((s, r) => s + rideMeters(lines, r), 0);

/** the stops passed on a ride, in the order they are passed */
export function rideStops(lines: Line[], r: Ride) {
  const s = lines[r.line]!.stops;
  return r.from < r.to ? s.slice(r.from, r.to + 1) : s.slice(r.to, r.from + 1).reverse();
}
/** the road line of a ride, in the direction of travel */
export function rideShape(lines: Line[], r: Ride): [number, number][] {
  const legs = lines[r.line]!.legs, out: [number, number][] = [];
  if (r.from < r.to) for (let i = r.from; i < r.to; i++) out.push(...legs[i]!);
  else for (let i = r.from - 1; i >= r.to; i--) out.push(...[...legs[i]!].reverse());
  return out;
}

export function findTrips(lines: Line[], start: string, end: string, max = 5): Trip[] {
  if (start === end) return [];
  const at = (stop: string) => lines.flatMap((l, line) => l.stops.flatMap((s, i) => (s === stop ? [{ line, i }] : [])));
  const trips: Trip[] = [];
  const seen = new Set<string>();
  const add = (t: Trip) => {
    if (t.some((r) => r.from === r.to)) return;
    if (t.some((r, i) => i > 0 && r.line === t[i - 1]!.line)) return;   // changing onto the same bus is no change
    const key = t.map((r) => `${r.line}:${r.from}>${r.to}`).join(' ');
    if (!seen.has(key)) { seen.add(key); trips.push(t); }
  };
  const from = at(start), to = at(end);
  // no change
  for (const a of from) for (const b of to) if (a.line === b.line) add([{ line: a.line, from: a.i, to: b.i }]);
  // one change, at a stop both buses pass
  for (const a of from) for (const b of to) {
    if (a.line === b.line) continue;
    lines[a.line]!.stops.forEach((s, i) => {
      const j = lines[b.line]!.stops.indexOf(s);
      if (j >= 0 && s !== start && s !== end) add([{ line: a.line, from: a.i, to: i }, { line: b.line, from: j, to: b.i }]);
    });
  }
  // two changes, only when nothing simpler works
  if (!trips.length) for (const a of from) for (const b of to) {
    lines.forEach((mid, m) => {
      if (m === a.line || m === b.line) return;
      lines[a.line]!.stops.forEach((s1, i1) => {
        const j1 = mid.stops.indexOf(s1); if (j1 < 0 || s1 === start) return;
        lines[b.line]!.stops.forEach((s2, i2) => {
          const j2 = mid.stops.indexOf(s2); if (j2 < 0 || s2 === end || s2 === s1) return;
          add([{ line: a.line, from: a.i, to: i1 }, { line: m, from: j1, to: j2 }, { line: b.line, from: i2, to: b.i }]);
        });
      });
    });
  }
  // fewest changes first, then shortest; within a number of changes keep only sensible detours
  trips.sort((x, y) => x.length - y.length || tripMeters(lines, x) - tripMeters(lines, y));
  const best = trips[0] ? tripMeters(lines, trips[0]) : 0;
  return trips.filter((t) => t.length === trips[0]!.length || tripMeters(lines, t) < best * 0.9).slice(0, max);
}
