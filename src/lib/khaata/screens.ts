// Khaata's real screens (markup from its design files, styled by app.css), filled with the demo's evening.
// Each function returns one `.phone` screen. Anything the demo can tap carries data-k.
import { BILL, PEOPLE, SMS, type Person } from './data.ts';
import { npr, servicePaisa, subtotalPaisa, totalPaisa, vatPaisa } from './split.ts';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const TOTAL = totalPaisa(BILL);
/** 118085 -> 'Rs 1,180<small>.85</small>', the app's big-figure style */
export const big = (p: number) => { const [w, d] = npr(p).split('.'); return `Rs ${w}<small>.${d}</small>`; };
const rs = (p: number) => `Rs ${npr(p)}`;
const linePaisa = (l: (typeof BILL.lines)[number]) => l.qty * l.rate * 100;
const who = (p: Person) => (p === 'you' ? 'You' : p);

const I = {
  chev: '<svg class="chev" viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>',
  back: '<span class="round" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></span>',
  tick: '<svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg>',
  x: '<svg viewBox="0 0 24 24" style="width:14px;height:14px"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  food: '<span class="cat" role="img" aria-label="Food"><svg viewBox="0 0 24 24"><path d="M6 3v7a2 2 0 004 0V3M8 12v9M17 3c-2 1.5-3 4-3 8h3V3zM17 11v10"/></svg></span>',
  ride: '<span class="cat" role="img" aria-label="Transport"><svg viewBox="0 0 24 24"><path d="M5 16v-5l2-5h10l2 5v5M3 16h18v2H3zM7 18v2M17 18v2M5 11h14"/></svg></span>',
  person: '<span class="cat" role="img" aria-label="Person"><svg viewBox="0 0 24 24"><path d="M12 12a4 4 0 100-8 4 4 0 000 8zM5 20c1-4 4-5 7-5s6 1 7 5"/></svg></span>',
  camera: '<svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4zM12 16a3.5 3.5 0 100-7 3.5 3.5 0 000 7z"/></svg>',
  mic: '<svg viewBox="0 0 24 24"><path d="M12 3a3 3 0 00-3 3v6a3 3 0 006 0V6a3 3 0 00-3-3zM5 11a7 7 0 0014 0M12 18v3"/></svg>',
};
const bar = (step: string) => `<div class="bar">${I.back}<span class="step">${step}</span></div>`;
const phone = (name: string, inner: string, outside = '') => `<div class="phone s-${name}"><div class="scroll">${inner}</div>${outside}</div>`;

function nav(on: 'home' | 'people', live: boolean) {
  const item = (k: string, label: string, path: string) =>
    `<button type="button" ${live && (k === 'home' || k === 'people') ? `data-nav="${k}"` : 'tabindex="-1"'} aria-current="${k === on ? 'page' : 'false'}"><svg viewBox="0 0 24 24"><path d="${path}"/></svg>${label}</button>`;
  return `<nav class="nav">${item('home', 'Home', 'M4 11l8-7 8 7v9h-5v-6H9v6H4z')}${item('activity', 'Activity', 'M7 4h10v16l-5-3-5 3z')}${item('people', 'People', 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM3 19c0-3 3-5 6-5s6 2 6 5M17 11a2.5 2.5 0 1 0 0-5M21 19c0-2-1.500-4-4-4.500')}${item('money', 'Money', 'M4 7h16v12H4zM4 11h16M15 15h2')}</nav>`;
}

/* ---- Home: before the bill, and after (only your share is counted) ---- */
const BUDGET_LEFT = 1845000, DAYS_LEFT = 12;
const CHART = [18, 30, 12, 44, 24, 16, 38, 22, 56, 28, 18, 34, 48, 40, 26, 14, 36, 44];
export function home(share: number | null, navLive: boolean) {
  const left = BUDGET_LEFT - (share ?? 0);
  const bars = CHART.map((h, i) => `<i style="height:${i === CHART.length - 1 && share ? h + 14 : h}px"${i === CHART.length - 1 ? ' class="now"' : ''}></i>`).join('') + '<i class="left"></i>'.repeat(12);
  const today = [
    share ? `<div class="line two">${I.food}<span><b>${esc(BILL.shop)}</b><span class="dim">Your share of ${rs(TOTAL)}</span></span><b>${rs(share)}</b></div>` : '',
    `<div class="line two">${I.ride}<span><b>Pathao</b></span><b>Rs 240.00</b></div>`,
    `<div class="line two">${I.person}<span><b>Aditya</b><span class="dim">Paid you back</span></span><b class="in">+ Rs 800.00</b></div>`,
  ].join('');
  return phone('Main', `<div class="bar"><h1>Mangsir</h1><span class="round" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h10"/></svg></span></div>
    <div class="block"><div class="lbl">CAN STILL SPEND</div><div class="amt big">${big(left)}</div><div class="meta">${DAYS_LEFT} days left · Rs ${npr(Math.floor(left / DAYS_LEFT / 100) * 100).split('.')[0]} a day</div><div class="chart" role="img" aria-label="Spending per day this month">${bars}</div></div>
    ${share ? '' : `<div class="need"><span><b>1</b> need you</span>${I.chev}</div>`}
    <div class="card"><div class="line">In accounts<span class="val">Rs 38,205.60</span>${I.chev}</div><div class="line">Rent in 3 days<span class="val">Rs 15,000.00</span>${I.chev}</div></div>
    <div class="sub pad">Today</div><div class="card">${today}</div>${nav('home', navLive)}`);
}

/** the bank's message, dropping in over Home */
export const notification = () => `<button type="button" class="kh-notif" data-k="notif"><span class="kh-nicon" aria-hidden="true">kh</span><span><b>${esc(SMS.sender)} <small>now</small></b><span>${esc(SMS.text)}</span></span></button>`;

/* ---- the payment, read from the message; "With people" opens the sheet with Split by receipt ---- */
export function payment() {
  return phone('Classify', `<div class="bar">${I.back}</div>
    <div class="block"><div class="lbl">MONEY OUT</div><div class="who">${esc(BILL.shop)}</div><div class="amt">${big(TOTAL)}</div><div class="meta">${esc(SMS.sender)} · Today 20:14</div></div>
    <div class="card"><div class="line">Type<span class="val">Spending</span>${I.chev}</div><div class="line">Category<span class="val">Food</span>${I.chev}</div><div class="line">Paid via<span class="val">Debit card</span>${I.chev}</div></div>
    <div class="card"><button type="button" class="line" data-k="people">With people<span class="val">Just me</span>${I.chev}</button><div class="line">Note<span class="val dim">Add</span></div><div class="line">More${I.chev}</div></div>`,
  `<div class="scrim"></div><div class="sheet" role="dialog" aria-label="With people"><div class="grab"></div><h3>With people</h3><div class="list">
    <div class="line">Prabigya, Nisan<span class="dim">last time</span></div><div class="line">Add a person${I.chev}</div>
    <button type="button" class="line" data-k="split">Split by receipt${I.chev}</button><div class="line">Just me</div></div></div>`);
}

const ART_BILL = '<path class="p" d="M62 14h76v112l-9.5-7-9.5 7-9.5-7-9.5 7-9.5-7-9.5 7-9.5-7-9.5 7z"/><path class="l" d="M74 36h34M74 52h40M74 68h28M74 84h36"/><path class="k" d="M122 36h6M122 52h6M122 68h6M122 84h6"/>';
export function addBill() {
  return phone('SplitStart', `${bar('1 of 5')}<h1 class="h1">Add the bill</h1><div class="dim" style="margin-top:-6px">${esc(BILL.shop)} · ${rs(TOTAL)}</div>
    <div class="art" style="height:230px"><svg class="pic" viewBox="0 0 200 150" role="img" aria-label="Bill shared between people"><g transform="rotate(-6 100 75)">${ART_BILL}<path class="k" d="M74 102h54"/></g><circle class="a a1" cx="136" cy="112" r="15"/><circle class="a a2" cx="156" cy="112" r="15"/><circle class="a a3" cx="176" cy="112" r="15"/></svg></div>
    <button type="button" class="main push" data-k="photo">${I.camera}Take photo</button><span class="second">Choose photo</span><span class="textlink">Type items instead</span>`);
}

/** the phone's camera, pointed at the paper bill */
export function camera(paper: string) {
  return `<div class="phone kh-cam"><div class="kh-lens"><div class="kh-paper">${paper}</div><i class="kh-sweep"></i><b class="kh-corner a"></b><b class="kh-corner b"></b><b class="kh-corner c"></b><b class="kh-corner d"></b></div>
    <button type="button" class="kh-shutter" data-k="shutter" aria-label="Take the photo"><i></i></button></div>`;
}

export function reading() {
  return phone('SplitReading', `${bar('1 of 5')}<h1 class="h1">Reading</h1>
    <div class="art" style="height:190px"><svg class="pic" viewBox="0 0 200 150" role="img" aria-label="Reading the bill">${ART_BILL}<path class="scan" d="M52 24h96"/></svg></div>
    <div class="card"><div class="line" data-r="0">Text<span class="val"><i class="spin"></i></span></div><div class="line wait" data-r="1">Items and prices<span class="val"></span></div><div class="line wait" data-r="2">VAT and service charge<span class="val"></span></div></div>
    <span class="textlink push">Cancel</span>`);
}
export const readTick = `<svg viewBox="0 0 24 24" style="color:var(--green);stroke-width:3"><path d="M5 12l5 5 9-10"/></svg>`;

export function items() {
  const rows = BILL.lines.map((l) => `<div class="line two kh-in"><span><b>${esc(l.name)}</b><span class="dim">${l.qty} × ${npr(l.rate * 100)}</span></span><b>${rs(linePaisa(l))}</b></div>`).join('');
  return phone('SplitItems', `<div class="bar">${I.back}<span class="round" aria-hidden="true" style="margin-left:auto;margin-right:12px"><svg viewBox="0 0 24 24"><path d="M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M9 9.5h.01"/></svg></span><span class="step">2 of 5</span></div>
    <h1 class="h1">Check items</h1><div class="count"><b>${BILL.lines.length}</b> items</div>
    <div class="card flush">${rows}<div class="line">Add item${I.chev}</div></div>
    <div class="card kh-in"><div class="line">Items<span class="val">${rs(subtotalPaisa(BILL))}</span></div><div class="line">Service charge<span class="val">${BILL.servicePct}% · ${rs(servicePaisa(BILL))}</span>${I.chev}</div><div class="line">VAT ${BILL.vatPct}%<span class="val">${rs(vatPaisa(BILL))}</span>${I.chev}</div></div>
    <div class="notice good kh-in" data-match><b>Adds up<span>${rs(TOTAL)}</span></b>Paid ${rs(TOTAL)} · ${esc(SMS.sender)}</div>
    <button type="button" class="main" data-k="next">Next</button>`);
}

export function whoWasThere() {
  const pill = (p: Person) => p === 'you'
    ? '<span class="pill" aria-pressed="true">You</span>'
    : `<span class="pill" aria-pressed="true" style="display:flex;align-items:center;gap:6px">${p}${I.x}</span>`;
  return phone('SplitPeople', `${bar('3 of 5')}<h1 class="h1">Who was there?</h1><div class="pills">${PEOPLE.map(pill).join('')}</div>
    <div class="input search kh-ph">Add a person</div><div class="count"><b>${PEOPLE.length}</b> people</div>
    <span class="main push">${I.mic}Say who had what</span><button type="button" class="second" data-k="byhand">Tick by hand</button>`);
}

/** who had what, one person at a time. The demo opens on Nisan, with the three before him done. */
export function assign(person: Person, had: Record<string, readonly Person[]>, guessed: ReadonlySet<string>) {
  const pos = PEOPLE.indexOf(person);
  const heads = PEOPLE.map((p, i) => `<span style="display:flex;flex-direction:column;align-items:center;gap:4px;flex:1"><span class="avatar${p === person ? ' cur' : ''}">${i < pos ? I.tick : p === 'you' ? 'Y' : p[0]}</span><span class="dim">${who(p)}</span></span>`).join('');
  const mine = BILL.lines.filter((l) => had[l.id]?.includes(person)).length;
  const rows = BILL.lines.map((l) => {
    const on = had[l.id]?.includes(person) ?? false, n = had[l.id]?.length || 1;
    const right = on ? `${guessed.has(l.id) ? '<span class="tag">Guess</span>' : ''}<b>${rs(Math.round(linePaisa(l) / n))}</b>` : `<span class="dim">${rs(linePaisa(l))}</span>`;
    return `<button type="button" class="line" data-line="${l.id}" aria-pressed="${on}" tabindex="-1"><span class="check">${I.tick}</span>${esc(l.name)}${right}</button>`;
  }).join('');
  return phone('SplitAssign', `${bar(`4 of 5 · ${who(person)}`)}<div class="who5">${heads}</div><h1 class="h1">${who(person)}</h1>
    <div class="head"><span class="count"><b>${mine}</b> of ${BILL.lines.length}</span><span class="link">Clear</span></div>
    <div class="card flush">${rows}</div><button type="button" class="main" data-k="confirm" disabled>Confirm · See shares</button>`);
}

export function shares(share: Record<Person, number>, count: Record<Person, number>) {
  const owed = PEOPLE.filter((p) => p !== 'you'), sum = owed.reduce((n, p) => n + share[p], 0);
  return phone('SplitResult', `${bar('5 of 5')}<div class="block"><div class="lbl">YOUR SHARE</div><div class="amt big">${big(share.you)}</div><div class="meta">${owed.length} others owe you ${rs(sum)}</div></div>
    <div class="card">${owed.map((p) => `<div class="line two kh-in"><span class="avatar">${p[0]}</span><span><b>${p}</b><span class="dim">${count[p]} items</span></span><b>${rs(share[p])}</b>${I.chev}</div>`).join('')}</div>
    <div class="notice good kh-in"><b>Adds up<span>${rs(TOTAL)}</span></b></div>
    <button type="button" class="main push" data-k="save">Save</button><span class="textlink">By item</span>`);
}

export function people(share: Record<Person, number>) {
  const owed = PEOPLE.filter((p) => p !== 'you'), sum = owed.reduce((n, p) => n + share[p], 0);
  const order = [...owed].sort((a, b) => share[b] - share[a]);
  return phone('People', `<div class="bar"><h1>People</h1><span class="round" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></span></div>
    <div class="card"><div class="line">Owed to you<b>${rs(sum)}</b></div><div class="line">You owe<b>Rs 0.00</b></div></div>
    <div class="input search kh-ph">Search</div>
    <div class="card">${order.map((p) => `<div class="line kh-in"><span class="avatar">${p[0]}</span><span><b>${p}</b><span class="dim" style="display:block;font-weight:400">owes you</span></span><b>${rs(share[p])}</b></div>`).join('')}</div>
    <div class="card"><div class="line">Link money that came in${I.chev}</div></div>${nav('people', true)}`);
}

/** the paper bill: on the desk beside the phone, and in the camera */
export function bill() {
  const line = (l: string, r: string, cls = '') => `<div class="kb-l ${cls}"><span>${l}</span><span>${r}</span></div>`;
  return `<div class="kb-head"><b>${esc(BILL.shop.toUpperCase())}</b><span>Jhamsikhel, Lalitpur</span><span>Table 6 · 08-Dec · 20:12</span></div>
    ${BILL.lines.map((l) => line(`${l.qty} × ${esc(l.name)}`, npr(linePaisa(l)), 'kb-item')).join('')}
    <div class="kb-rule"></div>${line('Subtotal', npr(subtotalPaisa(BILL)))}${line(`Service charge ${BILL.servicePct}%`, npr(servicePaisa(BILL)), 'kb-item')}${line(`VAT ${BILL.vatPct}%`, npr(vatPaisa(BILL)), 'kb-item')}
    <div class="kb-rule"></div>${line('<b>TOTAL NPR</b>', `<b>${npr(TOTAL)}</b>`, 'kb-item')}<div class="kb-foot">Thank you. Come again.</div>`;
}
