// Marga, ported from its Ionic and Vue app. Four tabs, as the app had them: find buses between two stops,
// add a route you know by tapping its stops on the map, review the routes others added, and a profile.
// The app talked to a server; here a sample network of the Kathmandu valley stands in for it, and what
// you add or vote on lasts until the window closes.
// Like the Khaata demo, it opens on a walkthrough: one thing pulses at a time, and left alone for four
// seconds the demo taps it itself. Tapping anything else steps out of the walkthrough to explore.
import 'leaflet/dist/leaflet.css';
import './app.css';
import L from 'leaflet';
import { NETWORK } from './network.ts';
import { fare, findTrips, rideMeters, rideShape, rideStops, tripMeters, type Line, type Trip } from './routing.ts';

export interface Marga { pause(): void; resume(): void; destroy(): void }

interface Note { who: string; when: string; text: string }
interface Route extends Line { approved: boolean; up: number; down: number; vote: 0 | 1 | -1; source: string; yours: boolean; by: string; when: string; comments: Note[] }

const I = {
  home: '<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z"/>',
  add: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
  ribbon: '<circle cx="12" cy="9" r="5"/><path d="M8.5 12.5 7 21l5-3 5 3-1.5-8.5"/>',
  person: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="10" r="3"/><path d="M6.5 18.5c1.300-2.200 3.200-3.300 5.500-3.300s4.200 1.100 5.500 3.300"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.500-4.500"/>',
  bus: '<rect x="5" y="3" width="14" height="15" rx="3"/><path d="M5 11h14M8 18v2M16 18v2"/><circle cx="8.500" cy="14.500" r=".8"/><circle cx="15.500" cy="14.500" r=".8"/>',
  back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  swap: '<path d="M7 4v16M3 8l4-4 4 4M17 20V4M13 16l4 4 4-4"/>',
  save: '<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>',
  trash: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>',
  undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
  up: '<path d="M7 11v9H4v-9zM7 11l4-8a2 2 0 0 1 2 2v4h6l-2 9H7"/>',
  down: '<path d="M7 13V4H4v9zM7 13l4 8a2 2 0 0 0 2-2v-4h6l-2-9H7"/>',
  map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
  forward: '<path d="M5 12h14M13 6l6 6-6 6"/>',
};
const svg = (k: keyof typeof I) => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg>`;
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const km = (m: number) => `${(m / 1000).toFixed(1)} km`;
const COLORS = ['#3880ff', '#eb445a', '#2dd36f', '#ffc409', '#9b51e0'];
const VEHICLES = ['Bus', 'Micro', 'Tempo', 'Minibus'];
const TILES = 'https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png';
const ATTRIB = '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors, tiles by <a href="https://www.hotosm.org/" target="_blank" rel="noopener">HOT</a>';

/** the riders who added the sample routes and wrote on them */
const RIDERS = ['Sita M.', 'Rojan K.', 'Anisha T.', 'Kiran S.', 'Pooja R.', 'Suman B.', 'Nirajan P.', 'Asmita G.'];
const DATES = ['4 Feb 2023', '9 Feb 2023', '12 Feb 2023', '15 Feb 2023', '19 Feb 2023', '21 Feb 2023', '26 Feb 2023', '2 Mar 2023', '6 Mar 2023', '11 Mar 2023'];

/** routes riders added that are waiting for votes: parts of the sample lines, under other operators */
const PENDING: { line: string; from: string; to: string; yatayat: string; vehicles: string[]; up: number; down: number; by: string; when: string; source: string }[] = [
  { line: 'Ratnapark to Kalanki', from: 'Kalanki', to: 'Teku', yatayat: 'Swayambhu Yatayat', vehicles: ['Tempo'], up: 4, down: 1, by: 'Rojan K.', when: '18 Mar 2023', source: 'I take it to college' },
  { line: 'Ring Road, north', from: 'Balaju', to: 'Basundhara', yatayat: 'Sajha Yatayat', vehicles: ['Bus'], up: 5, down: 0, by: 'Suman B.', when: '17 Mar 2023', source: 'Rode it last week' },
  { line: 'Ratnapark to Koteshwor', from: 'Maitighar', to: 'Tinkune', yatayat: 'Safa Tempo', vehicles: ['Tempo'], up: 6, down: 2, by: 'Nirajan P.', when: '16 Mar 2023', source: 'Every day to work' },
  { line: 'Lagankhel to Jamal', from: 'Jawalakhel', to: 'Kupondole', yatayat: 'Lalitpur Yatayat', vehicles: ['Micro'], up: 1, down: 3, by: 'Pooja R.', when: '14 Mar 2023', source: 'A friend told me' },
  { line: 'Ratnapark to Jorpati', from: 'Chabahil', to: 'Jorpati', yatayat: 'Boudha Yatayat', vehicles: ['Micro'], up: 2, down: 0, by: 'Asmita G.', when: '13 Mar 2023', source: 'I live near Boudha' },
];

/** what riders wrote under the routes */
const COMMENTS: Record<string, [string, string, string][]> = {
  'Kalanki to Teku': [['Sita M.', '19 Mar 2023', 'Took this tempo yesterday. It does stop at Kalimati.'], ['Anisha T.', '19 Mar 2023', 'Last one leaves Kalanki around 7 pm.']],
  'Balaju to Basundhara': [['Kiran S.', '18 Mar 2023', 'Same Sajha bus as the Ring Road one, you can get off at Basundhara.']],
  'Maitighar to Tinkune': [['Rojan K.', '17 Mar 2023', 'The electric tempos are quiet, but the queue at Maitighar is long at 9.'], ['Pooja R.', '17 Mar 2023', 'It goes on to Koteshwor too.']],
  'Jawalakhel to Kupondole': [['Suman B.', '15 Mar 2023', 'This micro turns at Pulchowk now. It no longer reaches Kupondole.'], ['Asmita G.', '15 Mar 2023', 'Same for me. Downvoted.']],
  'Chabahil to Jorpati': [['Nirajan P.', '14 Mar 2023', 'Fills up at Boudha on Saturdays.']],
  'Ring Road, north': [['Pooja R.', '1 Mar 2023', 'In the morning a bus comes every ten minutes or so.'], ['Kiran S.', '3 Mar 2023', 'Packed near Chabahil after 5 pm.']],
  'Lagankhel to Jamal': [['Sita M.', '22 Feb 2023', 'Tell the conductor Jamal. Some buses end at Ratnapark.']],
  'Ratnapark to Kalanki': [['Anisha T.', '27 Feb 2023', 'Slow at Kalimati, the vegetable market traffic.']],
  'Ratnapark to Budhanilkantha': [['Asmita G.', '8 Mar 2023', 'Micros leave Ratnapark when they are full.']],
};
const notes = (name: string): Note[] => (COMMENTS[name] ?? []).map(([who, when, text]) => ({ who, when, text }));

/** the walkthrough: find a bus, then vote on a route a rider added */
interface Step { cap: string; target?: string; type?: ['start' | 'end', string]; wait?: number; end?: boolean }
const TEKU = 'Kalanki to Teku';
const STEPS: Step[] = [
  { cap: 'Find a bus from Kalanki to Chabahil. Tap "Starting point".', target: '[data-search=start] .mg-search', type: ['start', 'Kalanki'] },
  { cap: 'Now tap "Destination".', target: '[data-search=end] .mg-search', type: ['end', 'Chabahil'] },
  { cap: 'Tap "Find Routes".', target: '[data-act=find]' },
  { cap: 'Marga lists every way to get there. Tap the first one.', target: '.mg-sheet [data-trip="0"]', wait: 400 },
  { cap: 'One bus on the Ring Road, with its distance and fare. Riders add routes like this one: tap "All Routes".', target: '[data-tabto=review]', wait: 1400 },
  { cap: `Routes riders added wait for votes. Open "${TEKU}".`, target: `[data-route-name="${TEKU}"]` },
  { cap: 'Two riders say this tempo runs. Upvote it if you agree.', target: '[data-vote="1"]', wait: 500 },
  { cap: 'That is Marga. Look around: add a route you know on "Add Routes", or leave a comment.', end: true },
];
const EXPLORE = 'Exploring Marga. Every tab works. "Start again" brings back the walkthrough.';
const IDLE = 4000, HOLD = 9000;

function haversine(a: [number, number], b: [number, number]) {
  const R = 6371000, r = Math.PI / 180, dLat = (b[0] - a[0]) * r, dLng = (b[1] - a[1]) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function mountMarga(host: HTMLElement): Marga {
  let cur: Marga;
  const again = (touched: boolean) => { cur.destroy(); cur = build(host, again, touched); };
  cur = build(host, again, false);
  return { pause: () => cur.pause(), resume: () => cur.resume(), destroy: () => cur.destroy() };
}

function build(host: HTMLElement, again: (touched: boolean) => void, wasTouched: boolean): Marga {
  const STOPS: Record<string, [number, number]> = { ...NETWORK.stops };
  const names = Object.keys(STOPS).sort();
  // the lines in the sample network count as approved, with some votes on them already
  const routes: Route[] = NETWORK.routes.map((r, i) => ({ ...r, yatayat: [r.yatayat], approved: true, up: 9 + ((i * 7) % 23), down: (i * 3) % 4, vote: 0, source: 'Rode it', yours: false, by: RIDERS[i % RIDERS.length]!, when: DATES[i]!, comments: notes(r.name) }));
  for (const p of PENDING) {
    const base = NETWORK.routes.find((r) => r.name === p.line)!, i = base.stops.indexOf(p.from), j = base.stops.indexOf(p.to);
    const fwd = i < j, [a, b] = fwd ? [i, j] : [j, i];
    const legs = base.legs.slice(a, b), meters = base.meters.slice(a, b);
    routes.push({ name: `${p.from} to ${p.to}`, yatayat: [p.yatayat], vehicles: p.vehicles, stops: rideStops([{ ...base, yatayat: [] }], { line: 0, from: i, to: j }),
      legs: fwd ? legs : legs.reverse().map((l) => [...l].reverse()), meters: fwd ? meters : meters.reverse(), approved: false, up: p.up, down: p.down, vote: 0, source: p.source, yours: false, by: p.by, when: p.when, comments: notes(`${p.from} to ${p.to}`) });
  }

  host.innerHTML = `<div class="mg">
    <div class="mg-pages">
      <section class="mg-page" data-tab="home">
        <header class="mg-head">
          <div class="mg-title">Home</div>
          <div class="mg-row" data-search="start"><label class="mg-search"><i class="mg-dot" style="background:#2dd36f"></i><input placeholder="Starting point" aria-label="Starting point" autocomplete="off"></label><ul class="mg-results" hidden></ul></div>
          <div class="mg-row" data-search="end"><label class="mg-search"><i class="mg-dot" style="background:#eb445a"></i><input placeholder="Destination" aria-label="Destination" autocomplete="off"></label><ul class="mg-results" hidden></ul></div>
          <div class="mg-row mg-find"><button type="button" class="mg-btn" data-act="find">${svg('search')}Find Routes</button><button type="button" class="mg-iconbtn mg-swap" data-act="swap" aria-label="Swap start and destination">${svg('swap')}</button></div>
        </header>
        <div class="mg-mapslot" data-slot="home">
          <div class="mg-hint" data-hint="home">Search for two stops, or tap a stop on the map.</div>
          <div class="mg-sheet" hidden role="dialog" aria-label="Routes found"><div class="mg-grab"></div><div class="mg-sheethead"><h3></h3><button type="button" class="mg-iconbtn" data-act="closesheet" aria-label="Close">${svg('close')}</button></div><div class="mg-sheetbody"></div></div>
        </div>
      </section>
      <section class="mg-page" data-tab="add" hidden>
        <header class="mg-head">
          <div class="mg-title">Add Route</div>
          <div class="mg-row" data-search="goto"><label class="mg-search">${svg('search')}<input placeholder="Search" aria-label="Search for a place" autocomplete="off"></label><ul class="mg-results" hidden></ul></div>
        </header>
        <div class="mg-mapslot" data-slot="add">
          <div class="mg-hint" data-hint="add">Tap the map at each stop of a route you know, in order.</div>
          <div class="mg-fabs">
            <button type="button" class="mg-fab" data-act="undo" aria-label="Undo the last stop" title="Undo (Ctrl+Z)">${svg('undo')}</button>
            <button type="button" class="mg-fab" data-act="clear" aria-label="Remove all stops" title="Remove all stops">${svg('trash')}</button>
            <button type="button" class="mg-fab main" data-act="save" aria-label="Save this route" title="Save (Ctrl+S)">${svg('save')}</button>
          </div>
        </div>
      </section>
      <section class="mg-page" data-tab="review" hidden>
        <header class="mg-head">
          <div class="mg-title">Review Routes</div>
          <div class="mg-row"><label class="mg-search">${svg('search')}<input data-filter placeholder="Search routes or stops" aria-label="Search routes or stops" autocomplete="off"></label></div>
          <div class="mg-seg" role="group" aria-label="Show">${['All', 'Approved', 'Pending'].map((s, i) => `<button type="button" data-seg="${s.toLowerCase()}" aria-pressed="${i === 0}">${s}</button>`).join('')}</div>
        </header>
        <div class="mg-list"></div>
      </section>
      <section class="mg-page" data-tab="profile" hidden>
        <header class="mg-head" style="padding-bottom:0"><div class="mg-title">Profile</div></header>
        <div class="mg-profile">
          <div class="mg-avatar" aria-hidden="true">G</div><h2>Guest</h2>
          <p>Accounts lived on Marga's server. In this preview, what you add and vote on stays until you close the window.</p>
          <div class="mg-stats"><div><b data-stat="added">0</b><span>routes added</span></div><div><b data-stat="votes">0</b><span>votes</span></div><div><b data-stat="notes">0</b><span>comments</span></div></div>
          <button type="button" class="mg-btn" data-act="tutorial">Show tutorial</button>
        </div>
      </section>
      <section class="mg-page mg-detail" data-tab="detail" hidden>
        <header class="mg-head" style="padding-bottom:0"><div class="mg-title"><button type="button" class="mg-iconbtn" data-act="back" aria-label="Back">${svg('back')}</button>Details</div></header>
        <div class="mg-scroll"></div>
      </section>
      <div class="mg-map" data-map></div>
    </div>
    <div class="mg-modal" hidden role="dialog" aria-label="Route details">
      <div class="mg-title"><button type="button" class="mg-btn flat" data-act="cancel">Cancel</button><span>Details</span><button type="button" class="mg-btn flat" data-act="confirm">Confirm</button></div>
      <form class="mg-form" autocomplete="off"></form>
    </div>
    <div class="mg-tut" hidden role="dialog" aria-label="Welcome to Marga">
      <button type="button" class="mg-btn flat mg-skip" data-act="endtut">Skip</button>
      <div class="mg-slides">
        <div class="mg-slide"><img src="/projects/marga/logo.png" alt="Marga's logo"><h1>MARGA</h1><p>Your new travel <b>best friend</b>.</p></div>
        <div class="mg-slide"><div class="art">${svg('bus')}</div><h2>Bus Routes</h2><p>Enter your starting and ending destinations, and we'll show you all the bus routes that connect them. <b><i>It's that easy!</i></b></p></div>
        <div class="mg-slide"><div class="art">${svg('map')}</div><h2>Add Routes</h2><p>Share your <i>insider</i> knowledge! With our app, you can add bus routes you know, making our service even more comprehensive. Join our community of savvy travelers.</p></div>
        <div class="mg-slide"><div class="art">${svg('ribbon')}</div><h2>Review Routes</h2><p>You can also review routes added by others and discover new ways to get around.</p><button type="button" class="mg-btn flat" data-act="endtut">Continue ${svg('forward')}</button></div>
      </div>
      <div class="mg-pager">${[0, 1, 2, 3].map((i) => `<button type="button" data-slide="${i}" aria-label="Slide ${i + 1}"></button>`).join('')}</div>
    </div>
    <div class="mg-toast" hidden role="status"><span></span></div>
    <div class="mg-tabsfoot"><nav class="mg-tabs" aria-label="Tabs">
      <button type="button" data-tabto="home" aria-current="page">${svg('home')}Home</button>
      <button type="button" data-tabto="add">${svg('add')}Add Routes</button>
      <button type="button" data-tabto="review">${svg('ribbon')}All Routes</button>
      <button type="button" data-tabto="profile">${svg('person')}Profile</button>
    </nav>
    <div class="mg-foot"><p class="mg-cap" aria-live="polite"></p><button type="button" class="mg-again">Start again</button></div></div>
  </div>`;

  const root = host.firstElementChild as HTMLElement;
  const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = root) => r.querySelector<T>(s)!;
  const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = root) => [...r.querySelectorAll<T>(s)];
  const timers = new Set<number>();
  const later = (fn: () => void, ms: number) => { const t = window.setTimeout(() => { timers.delete(t); fn(); }, ms); timers.add(t); return t; };

  /* ---- the map, shared by Home and Add Route ---- */
  const mapEl = $('[data-map]');
  const map = L.map(mapEl, { zoomControl: true, attributionControl: true }).setView([27.7005, 85.3206], 13);
  L.tileLayer(TILES, { maxZoom: 19, attribution: ATTRIB, subdomains: 'abc' }).addTo(map);
  map.attributionControl.setPrefix(false);
  const homeLayer = L.layerGroup(), tripLayer = L.layerGroup(), addLayer = L.layerGroup();
  const pin = (letter: string, color: string) => L.divIcon({ className: '', html: `<div class="mg-pin" style="background:${color}"><span>${letter}</span></div>`, iconSize: [26, 26], iconAnchor: [13, 30], tooltipAnchor: [12, -16] });
  let startMarker: L.Marker | null = null, endMarker: L.Marker | null = null;

  // every stop is a dot; tapping one offers it as the start or the destination
  for (const n of names) {
    const dot = L.circleMarker(STOPS[n]!, { radius: 5, color: '#3880ff', weight: 2, fillColor: '#fff', fillOpacity: 1 });
    const pop = document.createElement('div'); pop.className = 'mg-pop';
    pop.innerHTML = `<b>${esc(n)}</b><div><button type="button" data-pick="start">Start here</button><button type="button" data-pick="end">Go here</button></div>`;
    pop.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-pick]'); if (!b) return; choose(b.dataset.pick as 'start' | 'end', n); map.closePopup(); });
    dot.bindPopup(pop, { closeButton: false });
    dot.bindTooltip(n, { direction: 'top', offset: [0, -4] });
    homeLayer.addLayer(dot);
  }
  homeLayer.addTo(map); tripLayer.addTo(map);

  function place(slot: 'home' | 'add' | null) {
    if (slot) { $(`[data-slot="${slot}"]`).prepend(mapEl); mapEl.hidden = false; }
    else mapEl.hidden = true;
    requestAnimationFrame(() => map.invalidateSize());
  }

  /* ---- toast ---- */
  let toastT = 0;
  function toast(text: string, action?: [string, () => void]) {
    const t = $('.mg-toast'); t.innerHTML = '<span></span>'; t.firstChild!.textContent = text;
    if (action) { const b = document.createElement('button'); b.type = 'button'; b.textContent = action[0]; b.onclick = () => { t.hidden = true; action[1](); }; t.appendChild(b); }
    t.hidden = false; clearTimeout(toastT); timers.delete(toastT); toastT = later(() => { t.hidden = true; }, 3600);
  }

  /* ---- a search box over the stops ---- */
  function searchBox(row: HTMLElement, pick: (name: string) => void) {
    const input = $<HTMLInputElement>('input', row), list = $('.mg-results', row);
    let hits: string[] = [], sel = -1;
    const render = () => {
      list.innerHTML = hits.length ? hits.map((h, i) => `<li><button type="button" data-hit="${i}" aria-selected="${i === sel}">${esc(h)}</button></li>`).join('') : '<li class="none">No results found.</li>';
      list.hidden = false;
    };
    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      if (!q) { list.hidden = true; return; }
      hits = names.filter((n) => n.toLowerCase().includes(q)).sort((a, b) => Number(!a.toLowerCase().startsWith(q)) - Number(!b.toLowerCase().startsWith(q))).slice(0, 8);
      sel = hits.length ? 0 : -1; render();
    });
    input.addEventListener('keydown', (e) => {
      if (list.hidden) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length; render(); }
      else if (e.key === 'Enter' && sel >= 0) { e.preventDefault(); done(hits[sel]!); }
      else if (e.key === 'Escape') list.hidden = true;
    });
    input.addEventListener('blur', () => later(() => { list.hidden = true; }, 150));
    list.addEventListener('mousedown', (e) => e.preventDefault());
    list.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-hit]'); if (b) done(hits[+b.dataset.hit!]!); });
    const done = (n: string) => { input.value = n; list.hidden = true; pick(n); };
    return input;
  }

  /* ---- Home: finding buses ---- */
  let start: string | null = null, end: string | null = null, trips: Trip[] = [];
  const startIn = searchBox($('[data-search="start"]'), (n) => choose('start', n));
  const endIn = searchBox($('[data-search="end"]'), (n) => choose('end', n));
  function choose(which: 'start' | 'end', n: string) {
    if (which === 'start') { start = n; startIn.value = n; } else { end = n; endIn.value = n; }
    const m = L.marker(STOPS[n]!, { icon: pin(which === 'start' ? 'A' : 'B', which === 'start' ? '#2dd36f' : '#eb445a'), keyboard: false });
    if (which === 'start') { startMarker?.remove(); startMarker = m; } else { endMarker?.remove(); endMarker = m; }
    m.addTo(homeLayer);
    $('[data-hint="home"]').hidden = true;
    tripLayer.clearLayers(); closeSheet();
    if (start && end) map.flyToBounds(L.latLngBounds([STOPS[start]!, STOPS[end]!]).pad(0.3), { duration: 0.6 });
    else map.flyTo(STOPS[n]!, 15, { duration: 0.6 });
  }
  const approved = () => routes.filter((r) => r.approved);
  function find() {
    if (!start || !end) { toast(!start && !end ? 'Choose a starting point and a destination.' : !start ? 'Choose a starting point.' : 'Choose a destination.'); return; }
    if (start === end) { toast('The start and the destination are the same stop.'); return; }
    const lines = approved();
    trips = findTrips(lines, start, end);
    if (!trips.length) { toast(`No routes found between ${start} and ${end}.`); return; }
    const sheet = $('.mg-sheet');
    $('h3', sheet).textContent = `${trips.length} ${trips.length === 1 ? 'way' : 'ways'} to get there`;
    $('.mg-sheetbody', sheet).innerHTML = `<div class="mg-cards">${trips.map((t, i) => `<button type="button" class="mg-card" data-trip="${i}">
      <h4>${esc(start!)} - ${esc(end!)}</h4>
      <span class="mg-chip">${svg('bus')}${t.length} bus</span>
      <ul class="mg-legs">${t.map((r, k) => { const s = rideStops(lines, r); return `<li><i class="mg-dot" style="background:${COLORS[k]}"></i><span>Bus ${k + 1}. ${esc(s[0]!)} - ${esc(s[s.length - 1]!)}<small>${esc(lines[r.line]!.name)} · ${km(rideMeters(lines, r))}</small></span></li>`; }).join('')}</ul>
    </button>`).join('')}</div>`;
    sheet.hidden = false;
    $<HTMLElement>('.mg-card', sheet).focus({ preventScroll: true });
  }
  function showTrip(i: number) {
    const lines = approved(), t = trips[i]!, sheet = $('.mg-sheet');
    tripLayer.clearLayers();
    const all: L.LatLngExpression[] = [];
    t.forEach((r, k) => {
      const shape = rideShape(lines, r), s = rideStops(lines, r);
      all.push(...shape);
      L.polyline(shape, { color: '#fff', weight: 9, opacity: 0.9 }).addTo(tripLayer);
      L.polyline(shape, { color: COLORS[k], weight: 5 }).addTo(tripLayer);
      for (const [n, dir] of [[s[0]!, 'left'], [s[s.length - 1]!, 'right']] as const) {
        L.circleMarker(STOPS[n]!, { radius: 6, color: COLORS[k], weight: 3, fillColor: '#fff', fillOpacity: 1 }).bindTooltip(n, { permanent: true, direction: dir, offset: [dir === 'left' ? -8 : 8, 0] }).addTo(tripLayer);
      }
    });
    map.flyToBounds(L.latLngBounds(all).pad(0.15), { duration: 0.6, paddingBottomRight: [0, 120] });
    let total = 0;
    $('h3', sheet).textContent = `${start} to ${end}`;
    $('.mg-sheetbody', sheet).innerHTML = `<div class="mg-chosen"><ul class="mg-legs">${t.map((r, k) => {
      const s = rideStops(lines, r), m = rideMeters(lines, r), f = fare(m / 1000); total += f;
      return `<li><i class="mg-dot" style="background:${COLORS[k]}"></i><span><b>Bus ${k + 1}: ${esc(lines[r.line]!.name)}</b><small>${esc(s[0]!)} to ${esc(s[s.length - 1]!)} · ${s.length - 1} ${s.length === 2 ? 'stop' : 'stops'} · ${km(m)} · Rs ${f}</small><small>${esc(lines[r.line]!.yatayat.join(', '))} · ${esc(lines[r.line]!.vehicles.join(', '))}</small></span></li>`;
    }).join('')}</ul></div>
      <p class="mg-total">About ${km(tripMeters(lines, t))} and Rs ${total} in fares. Distances and fares are estimates.</p>
      ${trips.length > 1 ? '<div style="padding:8px 16px 0"><button type="button" class="mg-btn flat" data-act="options">Other routes</button></div>' : ''}`;
  }
  const closeSheet = () => { $('.mg-sheet').hidden = true; };

  /* ---- Add Route ---- */
  const added: { at: [number, number]; name: string; marker: L.Marker }[] = [];
  let addLine: L.Polyline | null = null;
  searchBox($('[data-search="goto"]'), (n) => map.flyTo(STOPS[n]!, 16, { duration: 0.6 }));
  function redrawAdd() {
    addLine?.remove();
    added.forEach((s, i) => s.marker.setIcon(L.divIcon({ className: '', html: `<div class="mg-num">${i + 1}</div>`, iconSize: [22, 22], iconAnchor: [11, 11], tooltipAnchor: [10, 0] })));
    addLine = added.length > 1 ? L.polyline(added.map((s) => s.at), { color: '#3880ff', weight: 4, dashArray: '6 8' }).addTo(addLayer) : null;
    $('[data-hint="add"]').hidden = added.length > 0;
  }
  function addStop(at: [number, number]) {
    // near a known stop, take its name and place, as Marga named a tap from the nearest bus stop
    let best: string | null = null, d = Infinity;
    for (const n of names) { const dd = haversine(at, STOPS[n]!); if (dd < d) { d = dd; best = n; } }
    const near = best && d < 350;
    const point: [number, number] = near ? STOPS[best!]! : [+at[0].toFixed(5), +at[1].toFixed(5)];
    const name = near ? best! : `Stop near ${best}`;
    if (added.length && added[added.length - 1]!.name === name) { toast(`${name} is already the last stop.`); return; }
    const marker = L.marker(point, { keyboard: false }).bindTooltip(name, { permanent: true, direction: 'right' }).addTo(addLayer);
    added.push({ at: point, name, marker });
    redrawAdd();
  }
  function undo() { const s = added.pop(); if (!s) return; s.marker.remove(); redrawAdd(); }
  function clearStops() { added.splice(0).forEach((s) => s.marker.remove()); redrawAdd(); }
  map.on('click', (e: L.LeafletMouseEvent) => { if (tab === 'add') addStop([e.latlng.lat, e.latlng.lng]); });

  /* the details form, as RouteSaveModal asked */
  let yatayat: string[] = [];
  function openSave() {
    if (added.length < 2) { toast('Add at least two stops first.'); return; }
    yatayat = [];
    const form = $<HTMLFormElement>('.mg-form');
    form.innerHTML = `<label class="mg-field"><span>Enter a name for this route</span><input type="text" name="name" value="${esc(`${added[0]!.name} to ${added[added.length - 1]!.name}`)}"></label>
      <div class="mg-field"><span>Yatayat (the company that runs it)</span><div class="mg-inline"><input type="text" name="yatayat" placeholder="For example, Sajha Yatayat" aria-label="Yatayat"><button type="button" class="mg-btn flat" data-act="addyat">Add</button></div><div class="mg-chips" data-yat></div></div>
      <div class="mg-field"><span>Vehicle type</span><div class="mg-checks">${VEHICLES.map((v) => `<label><input type="checkbox" name="veh" value="${v}">${v}</label>`).join('')}<label><input type="checkbox" name="other">Other</label></div><input type="text" name="otherveh" placeholder="Enter the vehicle type" aria-label="Other vehicle type" hidden></div>
      <label class="mg-field"><span>Source of information</span><input type="text" name="source" placeholder="For example, I take it to work"></label>
      <h5>The stops you entered are:</h5><ol>${added.map((s) => `<li>${esc(s.name)}</li>`).join('')}</ol>`;
    $('.mg-modal').hidden = false;
    later(() => $<HTMLInputElement>('input[name=name]', form).focus(), 280);
  }
  function addYatayat() {
    const inp = $<HTMLInputElement>('.mg-form input[name=yatayat]'), v = inp.value.trim();
    if (v && !yatayat.includes(v)) yatayat.push(v);
    inp.value = '';
    $('[data-yat]').innerHTML = yatayat.map((y, i) => `<button type="button" class="mg-chip" data-rmyat="${i}" aria-label="Remove ${esc(y)}">${esc(y)} ${svg('close')}</button>`).join('');
  }
  function confirmSave() {
    const form = $<HTMLFormElement>('.mg-form'), f = new FormData(form);
    const name = String(f.get('name') ?? '').trim();
    const nameField = $('input[name=name]', form).closest<HTMLElement>('.mg-field')!;
    if (!name) { nameField.setAttribute('data-bad', ''); $<HTMLInputElement>('input[name=name]', form).focus(); return; }
    if (String(f.get('yatayat') ?? '').trim()) addYatayat();
    const vehicles = f.getAll('veh').map(String);
    const other = String(f.get('otherveh') ?? '').trim(); if (f.get('other') && other) vehicles.push(other);
    const stops = added.map((s) => s.name);
    for (const s of added) if (!STOPS[s.name]) STOPS[s.name] = s.at;
    routes.push({ name, yatayat: yatayat.length ? [...yatayat] : ['Not given'], vehicles: vehicles.length ? vehicles : ['Not given'], stops, legs: added.slice(1).map((s, i) => [added[i]!.at, s.at]), meters: added.slice(1).map((s, i) => haversine(added[i]!.at, s.at) * 1.25), approved: false, up: 0, down: 0, vote: 0, source: String(f.get('source') ?? '').trim() || 'Not given', yours: true, by: 'You', when: 'Today', comments: [] });
    $('.mg-modal').hidden = true; clearStops(); stats();
    toast('Route added. It shows under Pending until others vote on it.', ['View', () => { seg = 'pending'; go('review'); }]);
  }

  /* ---- Review ---- */
  let seg: 'all' | 'approved' | 'pending' = 'all', filter = '';
  function renderList() {
    $$('[data-seg]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.seg === seg)));
    const q = filter.toLowerCase();
    const shown = routes.map((r, i) => [r, i] as const).sort(([a], [b]) => Number(a.approved) - Number(b.approved)).filter(([r]) => (seg === 'all' || (seg === 'approved') === r.approved) && (!q || r.name.toLowerCase().includes(q) || r.stops.some((s) => s.toLowerCase().includes(q))));
    $('.mg-list').innerHTML = shown.length ? shown.map(([r, i]) => `<button type="button" class="mg-card" data-route="${i}" data-route-name="${esc(r.name)}">
      <h4>${esc(r.name)}</h4><p class="mg-by">Added by ${esc(r.by)} · ${esc(r.when)}${r.comments.length ? ` · ${r.comments.length} ${r.comments.length === 1 ? 'comment' : 'comments'}` : ''}</p>
      <div class="mg-meta">${r.approved ? '<span class="mg-chip ok">Approved</span>' : '<span class="mg-chip wait">Pending</span>'}${r.yours ? '<span class="mg-chip you">Yours</span>' : ''}<span>${r.stops.length} stops · ${esc(r.vehicles.join(', '))}</span>
      <span class="mg-votes" aria-label="${r.up} upvotes, ${r.down} downvotes"><span>▲ ${r.up}</span><span>▼ ${r.down}</span></span></div>
    </button>`).join('') : '<p class="mg-empty">No routes match.</p>';
  }
  let mini: L.Map | null = null, detailOf = -1;
  function openDetail(i: number) {
    detailOf = i;
    const r = routes[i]!, m = r.meters.reduce((s, x) => s + x, 0);
    $('.mg-detail .mg-scroll').innerHTML = `<div class="mg-card">
      <h4 style="font-size:19px">${esc(r.name)}</h4>
      <div class="mg-meta">${r.approved ? '<span class="mg-chip ok">Approved</span>' : '<span class="mg-chip wait">Pending</span>'}<span>Added by ${esc(r.by)} · ${esc(r.when)}</span></div>
      <div class="mg-mini"></div>
      <ul class="mg-items"><li>Available Yatayat: ${esc(r.yatayat.join(', '))}</li><li>Vehicle type: ${esc(r.vehicles.join(', '))}</li><li>Estimated Distance: ${(m / 1000).toFixed(2)} km</li><li>Estimated Fare: Rs ${fare(m / 1000)}</li><li>Source of information: ${esc(r.source)}</li></ul>
      <p style="margin:14px 0 0"><strong>The intermediate stops are:</strong></p>
      <ol class="mg-stops">${r.stops.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
      <em class="mg-note">* The distance and bus fare are estimated quantity and may not be accurate.</em>
      <div class="mg-vote"><button type="button" data-vote="1" aria-pressed="${r.vote === 1}">${svg('up')}UPVOTE <span>${r.up}</span></button><button type="button" data-vote="-1" aria-pressed="${r.vote === -1}">${svg('down')}DOWNVOTE <span>${r.down}</span></button></div>
      <h5 class="mg-ch">Comments</h5>
      <ul class="mg-comments"></ul>
      <form class="mg-say" autocomplete="off"><input name="say" placeholder="Add a comment" aria-label="Add a comment" maxlength="280"><button type="submit" class="mg-btn flat">Post</button></form>
    </div>`;
    renderNotes();
    go('detail');
    mini?.remove();
    const el = $('.mg-mini');
    mini = L.map(el, { zoomControl: false, attributionControl: true, dragging: true, scrollWheelZoom: false });
    mini.attributionControl.setPrefix(false);
    L.tileLayer(TILES, { maxZoom: 19, attribution: ATTRIB, subdomains: 'abc' }).addTo(mini);
    const shape = r.legs.flat();
    L.polyline(shape, { color: '#3880ff', weight: 5, dashArray: r.approved ? undefined : '6 8' }).addTo(mini);
    r.stops.forEach((s, k) => { const at = k === 0 ? r.legs[0]![0]! : r.legs[k - 1]![r.legs[k - 1]!.length - 1]!; L.circleMarker(at, { radius: 4, color: '#3880ff', weight: 2, fillColor: '#fff', fillOpacity: 1 }).bindTooltip(s).addTo(mini!); });
    mini.fitBounds(L.latLngBounds(shape).pad(0.12));
    requestAnimationFrame(() => mini?.invalidateSize());
  }
  function renderNotes() {
    const r = routes[detailOf]!, ul = $('.mg-comments');
    ul.innerHTML = r.comments.length ? r.comments.map((n) => `<li><b>${esc(n.who)}</b> <span>${esc(n.when)}</span><p>${esc(n.text)}</p></li>`).join('') : '<li class="none">No comments yet.</li>';
  }
  function say(form: HTMLFormElement) {
    const inp = $<HTMLInputElement>('input', form), text = inp.value.trim();
    if (!text) return;
    routes[detailOf]!.comments.push({ who: 'You', when: 'Just now', text });
    inp.value = ''; renderNotes(); stats();
  }
  function vote(v: 1 | -1) {
    const r = routes[detailOf]!;
    if (r.vote === 1) r.up--; if (r.vote === -1) r.down--;
    r.vote = r.vote === v ? 0 : v;
    if (r.vote === 1) r.up++; if (r.vote === -1) r.down++;
    $$('[data-vote]').forEach((b) => { const bv = +b.dataset.vote!; b.setAttribute('aria-pressed', String(r.vote === bv)); b.querySelector('span')!.textContent = String(bv === 1 ? r.up : r.down); });
    stats();
  }
  function stats() {
    $('[data-stat="added"]').textContent = String(routes.filter((r) => r.yours).length);
    $('[data-stat="votes"]').textContent = String(routes.filter((r) => r.vote !== 0).length);
    $('[data-stat="notes"]').textContent = String(routes.reduce((s, r) => s + r.comments.filter((n) => n.who === 'You').length, 0));
  }

  /* ---- tabs ---- */
  let tab = 'home';
  function go(to: string) {
    const was = tab; tab = to;
    $$<HTMLElement>('.mg-page').forEach((p) => { p.hidden = p.dataset.tab !== to; });
    $$('[data-tabto]').forEach((b) => b.setAttribute('aria-current', b.dataset.tabto === (to === 'detail' ? 'review' : to) ? 'page' : 'false'));
    if (to === 'home') { addLayer.remove(); homeLayer.addTo(map); tripLayer.addTo(map); place('home'); }
    else if (to === 'add') { homeLayer.remove(); tripLayer.remove(); addLayer.addTo(map); place('add'); }
    else place(null);
    if (to === 'review') renderList();
    if (was === 'detail' && to !== 'detail') { mini?.remove(); mini = null; }
  }

  /* ---- the tutorial, shown the first time ---- */
  const slides = $('.mg-slides');
  const onSlides = () => { const i = Math.round(slides.scrollLeft / (slides.clientWidth || 1)); $$('[data-slide]').forEach((b) => b.setAttribute('aria-current', String(+b.dataset.slide! === i))); };
  slides.addEventListener('scroll', onSlides, { passive: true });
  const showTut = () => { $('.mg-tut').hidden = false; slides.scrollLeft = 0; onSlides(); };
  const endTut = () => { $('.mg-tut').hidden = true; };

  /* ---- the walkthrough ---- */
  const cap = $('.mg-cap');
  let step = -1, guided = true, touched = wasTouched, idle = 0;
  const clearTargets = () => $$('[data-target]').forEach((e) => e.removeAttribute('data-target'));
  const arm = (fn: () => void, ms: number) => { clearTimeout(idle); timers.delete(idle); if (!paused && !document.hidden) idle = later(fn, ms); };
  let paused = false;
  function aim() {
    clearTargets();
    const s = STEPS[step]!;
    cap.textContent = s.cap;
    if (s.end) { guided = false; if (!touched) arm(() => again(false), HOLD); return; }
    const el = root.querySelector<HTMLElement>(s.target!);
    if (!el) { arm(aim, 400); return; }       // not drawn yet
    el.setAttribute('data-target', '');
    if (el.closest('.mg-list, .mg-scroll')) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    arm(() => { const t = root.querySelector<HTMLElement>('[data-target]'); if (t) t.click(); }, IDLE);
  }
  function next() { step++; const w = STEPS[step]?.wait ?? 250; later(aim, w); }
  function typeIn(which: 'start' | 'end', text: string) {
    const row = $(`[data-search="${which}"]`), inp = $<HTMLInputElement>('input', row);
    clearTargets(); clearTimeout(idle);
    inp.value = '';
    [...text].forEach((_, i) => later(() => { inp.value = text.slice(0, i + 1); inp.dispatchEvent(new Event('input', { bubbles: true })); }, 70 * (i + 1)));
    later(() => { $('.mg-results', row).hidden = true; choose(which, text); next(); }, 70 * text.length + 450);
  }
  function explore() {
    if (!guided) return;
    guided = false; clearTargets(); clearTimeout(idle);
    cap.textContent = EXPLORE;
  }
  // runs before the app's own handlers: the walkthrough's taps go through, anything else ends it
  root.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    if (t.closest('.mg-foot')) return;
    if (e.isTrusted) touched = true;
    if (!guided) return;
    const tg = t.closest<HTMLElement>('[data-target]');
    if (tg) {
      const s = STEPS[step]!;
      if (s.type) { e.preventDefault(); e.stopPropagation(); typeIn(...s.type); return; }
      clearTargets(); later(next, 0); return;
    }
    if (t.closest('button, input, a, label, [data-route], .leaflet-interactive, .mg-search')) explore();
  }, true);
  root.addEventListener('pointerdown', () => { if (guided && root.querySelector('[data-target]')) arm(() => { const x = root.querySelector<HTMLElement>('[data-target]'); if (x) x.click(); }, IDLE); });
  $('.mg-again').addEventListener('click', () => again(true));
  const onVis = () => { if (document.hidden) clearTimeout(idle); else if (guided && !paused) aim(); };
  document.addEventListener('visibilitychange', onVis);

  /* ---- input ---- */
  root.addEventListener('submit', (e) => { const f = (e.target as HTMLElement).closest<HTMLFormElement>('.mg-say'); if (f) { e.preventDefault(); say(f); } });
  root.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const tb = t.closest<HTMLElement>('[data-tabto]'); if (tb) { closeSheet(); go(tb.dataset.tabto!); return; }
    const tr = t.closest<HTMLElement>('[data-trip]'); if (tr) { showTrip(+tr.dataset.trip!); return; }
    const rt = t.closest<HTMLElement>('[data-route]'); if (rt) { openDetail(+rt.dataset.route!); return; }
    const sg = t.closest<HTMLElement>('[data-seg]'); if (sg) { seg = sg.dataset.seg as typeof seg; renderList(); return; }
    const vt = t.closest<HTMLElement>('[data-vote]'); if (vt) { vote(+vt.dataset.vote! as 1 | -1); return; }
    const sl = t.closest<HTMLElement>('[data-slide]'); if (sl) { slides.scrollTo({ left: +sl.dataset.slide! * slides.clientWidth, behavior: 'smooth' }); return; }
    const ry = t.closest<HTMLElement>('[data-rmyat]'); if (ry) { yatayat.splice(+ry.dataset.rmyat!, 1); ry.remove(); $$<HTMLElement>('[data-rmyat]').forEach((b, i) => { b.dataset.rmyat = String(i); }); return; }
    const a = t.closest<HTMLElement>('[data-act]')?.dataset.act;
    switch (a) {
      case 'find': find(); break;
      case 'swap': { const s = start, en = end; if (en) choose('start', en); else { start = null; startIn.value = ''; startMarker?.remove(); } if (s) choose('end', s); else { end = null; endIn.value = ''; endMarker?.remove(); } break; }
      case 'closesheet': closeSheet(); tripLayer.clearLayers(); break;
      case 'options': find(); break;
      case 'undo': undo(); break;
      case 'clear': if (added.length) { const back = added.map((s) => s.at); clearStops(); toast('Stops removed.', ['Undo', () => back.forEach(addStop)]); } break;
      case 'save': openSave(); break;
      case 'addyat': addYatayat(); break;
      case 'cancel': $('.mg-modal').hidden = true; break;
      case 'confirm': confirmSave(); break;
      case 'back': go('review'); break;
      case 'tutorial': showTut(); break;
      case 'endtut': endTut(); break;
    }
  });
  root.addEventListener('change', (e) => {
    const t = e.target as HTMLInputElement;
    if (t.name === 'other') { const o = $<HTMLInputElement>('input[name=otherveh]'); o.hidden = !t.checked; if (t.checked) o.focus(); }
  });
  root.addEventListener('input', (e) => {
    const t = e.target as HTMLInputElement;
    if (t.hasAttribute('data-filter')) { filter = t.value.trim(); renderList(); }
    if (t.name === 'name') t.closest('.mg-field')?.removeAttribute('data-bad');
  });
  root.addEventListener('keydown', (e) => {
    const t = e.target as HTMLElement;
    if (t.matches('.mg-form input[name=yatayat]') && e.key === 'Enter') { e.preventDefault(); addYatayat(); return; }
    if (t.matches('.mg-form input') && !t.closest('.mg-say') && e.key === 'Enter') { e.preventDefault(); confirmSave(); return; }
    if (e.key === 'Escape') { if (!$('.mg-modal').hidden) $('.mg-modal').hidden = true; else if (!$('.mg-tut').hidden) endTut(); else if (tab === 'detail') go('review'); else closeSheet(); return; }
    // the add tab's shortcuts, as the app had them
    if (tab === 'add' && $('.mg-modal').hidden && (e.ctrlKey || e.metaKey) && !t.matches('input')) {
      if (e.key === 'z') { e.preventDefault(); undo(); } else if (e.key === 's') { e.preventDefault(); openSave(); }
    }
  });
  root.tabIndex = -1;

  const ro = new ResizeObserver(() => { map.invalidateSize(); mini?.invalidateSize(); }); ro.observe(root);
  go('home'); stats(); next();
  return {
    pause() { paused = true; clearTimeout(idle); },
    resume() { if (!paused) return; paused = false; if (guided) aim(); },
    destroy() { timers.forEach(clearTimeout); ro.disconnect(); document.removeEventListener('visibilitychange', onVis); mini?.remove(); map.remove(); host.innerHTML = ''; },
  };
}
