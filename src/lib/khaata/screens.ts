// The Khaata demo's screens, as html strings. Drawn to the app's own design rules (warm ground, one ink,
// one soft block per screen, pills, no shadows) at 360 px wide. Words on controls follow the app's.
import { BILL, PEOPLE, SMS, type Person } from './data.ts';
import { npr, servicePaisa, subtotalPaisa, totalPaisa, vatPaisa } from './split.ts';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export const rs = (paisa: number) => { const [w, d] = npr(paisa).split('.'); return `Rs ${w}<i>.${d}</i>`; };
const TOTAL = totalPaisa(BILL);
const initial = (p: Person) => (p === 'you' ? 'You' : p[0]!);
const CHECK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const BACK = '<span class="kh-back" aria-hidden="true"><svg viewBox="0 0 16 16"><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';

const nav = (on: 'home' | 'people', live: boolean) => `<nav class="kh-nav" ${live ? '' : 'data-off'}>
  ${(['home', 'inbox', 'money', 'people'] as const).map((n) => `<button type="button" ${n === 'home' || n === 'people' ? `data-nav="${n}"` : 'disabled'} ${n === on ? 'aria-current="page"' : ''} ${live && (n === 'home' || n === 'people') ? '' : 'tabindex="-1"'}>${n[0]!.toUpperCase() + n.slice(1)}</button>`).join('')}</nav>`;

const row = (title: string, sub: string, amount: string, tag = '') => `<div class="kh-row"><span class="kh-av">${esc(title[0]!)}</span><span class="kh-rt"><b>${esc(title)}</b><small>${esc(sub)}</small></span><span class="kh-amt">${amount}${tag}</span></div>`;

/** the home screen: before the bill, and after (your share added, not the whole payment) */
export function home(spentPaisa: number, after: boolean, navLive: boolean) {
  return `<div class="kh-pad"><h1>December</h1>
    <div class="kh-block"><span class="kh-label">Spent this month</span><span class="kh-hero" data-spent>${rs(spentPaisa)}</span><span class="kh-chip">Rs 27,500.00 budget</span></div>
    <p class="kh-sec">Today</p>
    <div class="kh-card">${after ? row('Jhamsikhel Kitchen', 'Eating out · your share of Rs 4,972.00', rs(118085)) : ''}${row('Bhatbhateni', 'Groceries · eSewa wallet', rs(234000))}${row('Ncell', 'Phone · Himal Bank', rs(50000))}${row('Pathao', 'Transport · cash', rs(18500))}</div>
  </div>${nav('home', navLive)}`;
}

export const notification = () => `<button type="button" class="kh-notif" data-target><span class="kh-nicon" aria-hidden="true">kh</span><span><b>${esc(SMS.sender)} <small>now</small></b><span>${esc(SMS.text)}</span></span></button>`;

export function txn() {
  return `<div class="kh-pad">${BACK}<span class="kh-label">Money out</span><h1 class="kh-fig">${rs(TOTAL)}</h1>
    <p class="kh-sub">${esc(BILL.shop)} · today, ${SMS.time} · ${esc(SMS.sender)}</p>
    <p class="kh-sec">Category</p><div class="kh-card kh-pills"><span class="kh-pill" data-on>Eating out</span><span class="kh-pill">Groceries</span><span class="kh-pill">Other</span></div>
    <p class="kh-sec">With people</p><div class="kh-card"><div class="kh-row"><span class="kh-rt"><b>Just you</b><small>Nobody owes you for this yet</small></span></div>
      <button type="button" class="kh-link" data-target>Split by receipt</button></div>
    <p class="kh-sec">From the message</p><div class="kh-card kh-sms">${esc(SMS.text)}</div>
  </div>`;
}

/** the paper bill. the same markup lies on the desk and shows in the viewfinder */
export function bill() {
  const line = (l: string, r: string, cls = '') => `<div class="kb-l ${cls}"><span>${l}</span><span>${r}</span></div>`;
  return `<div class="kb-head"><b>${esc(BILL.shop.toUpperCase())}</b><span>Jhamsikhel, Lalitpur</span><span>Table 6 · 08-Dec · 20:12</span></div>
    ${BILL.lines.map((l) => line(`${l.qty} × ${esc(l.name)}`, npr(l.qty * l.rate * 100), 'kb-item')).join('')}
    <div class="kb-rule"></div>${line('Subtotal', npr(subtotalPaisa(BILL)))}${line(`Service charge ${BILL.servicePct}%`, npr(servicePaisa(BILL)), 'kb-item')}${line(`VAT ${BILL.vatPct}%`, npr(vatPaisa(BILL)), 'kb-item')}
    <div class="kb-rule"></div>${line('<b>TOTAL NPR</b>', `<b>${npr(TOTAL)}</b>`, 'kb-item')}<div class="kb-foot">Thank you. Come again.</div>`;
}

export function viewfinder() {
  return `<div class="kh-cam"><div class="kh-step"><span>Add the bill</span><span>Step 1 of 5</span></div>
    <div class="kh-lens"><div class="kh-paper">${bill()}</div><i class="kh-sweep"></i><b class="kh-corner a"></b><b class="kh-corner b"></b><b class="kh-corner c"></b><b class="kh-corner d"></b></div>
    <button type="button" class="kh-shutter" data-target aria-label="Take the photo"><i></i></button></div>`;
}

export function items() {
  const r = (name: string, amount: number, cls = '') => `<div class="kh-row kh-in ${cls}"><span class="kh-rt"><b>${esc(name)}</b></span><span class="kh-amt">${rs(amount)}</span></div>`;
  return `<div class="kh-pad"><div class="kh-step"><span></span><span>Step 2 of 5</span></div><h1>Check what was read</h1>
    <div class="kh-card">${BILL.lines.map((l) => r(l.qty > 1 ? `${l.name} × ${l.qty}` : l.name, l.qty * l.rate * 100)).join('')}${r(`Service charge ${BILL.servicePct}%`, servicePaisa(BILL), 'kh-tax')}${r(`VAT ${BILL.vatPct}%`, vatPaisa(BILL), 'kh-tax')}</div>
    <div class="kh-block kh-sum"><span class="kh-label">Bill total</span><span class="kh-hero" data-total>${rs(0)}</span><span class="kh-chip kh-ok" data-match>${CHECK}Matches the ${esc(SMS.sender)} payment</span></div>
  </div>`;
}

export function who(had: Record<string, readonly Person[]>, share: Record<Person, number>, ready: boolean) {
  return `<div class="kh-pad"><div class="kh-step"><span></span><span>Step 4 of 5</span></div><h1>Who had what</h1>
    <div class="kh-grid"><div class="kh-gh"><span></span>${PEOPLE.map((p) => `<span class="kh-av">${initial(p)}</span>`).join('')}</div>
    ${BILL.lines.map((l) => `<div class="kh-gr"><span class="kh-rt"><b>${esc(l.name)}</b><small>Rs ${npr(l.qty * l.rate * 100)}</small></span>${PEOPLE.map((p) => `<button type="button" class="kh-tick" data-line="${l.id}" data-person="${p}" aria-pressed="${(had[l.id] ?? PEOPLE).includes(p)}" aria-label="${esc(l.name)}: ${p === 'you' ? 'you' : p}" tabindex="-1">${CHECK}</button>`).join('')}</div>`).join('')}</div>
    <div class="kh-block kh-shares">${PEOPLE.map((p) => `<span><small>${p === 'you' ? 'You' : p}</small><b data-share="${p}">${npr(share[p])}</b></span>`).join('')}</div>
    <button type="button" class="kh-btn" data-save ${ready ? 'data-target' : 'disabled'}>Save split</button>
  </div>`;
}

export function result(share: Record<Person, number>) {
  const owed = PEOPLE.filter((p) => p !== 'you');
  return `<div class="kh-pad"><div class="kh-step"><span></span><span>Step 5 of 5</span></div><h1>Everyone's share</h1>
    <div class="kh-block"><span class="kh-label">You spent</span><span class="kh-hero">${rs(share.you)}</span><span class="kh-chip">not Rs ${npr(TOTAL)}</span></div>
    <p class="kh-sec">Owed to you</p>
    <div class="kh-card">${owed.map((p) => `<div class="kh-row kh-in"><span class="kh-av">${p[0]}</span><span class="kh-rt"><b>${p}</b><small>owes you</small></span><span class="kh-amt">${rs(share[p])}</span></div>`).join('')}</div>
    <p class="kh-chip kh-ok kh-line">${CHECK}Shares add up to Rs ${npr(TOTAL)}</p>
  </div>${nav('home', true).replace('aria-current="page"', '')}`;
}

export function people(share: Record<Person, number>) {
  const owed = PEOPLE.filter((p) => p !== 'you'), sum = owed.reduce((n, p) => n + share[p], 0);
  return `<div class="kh-pad"><h1>People</h1>
    <div class="kh-block"><span class="kh-label">Owed to you</span><span class="kh-hero">${rs(sum)}</span><span class="kh-chip">3 people</span></div>
    <p class="kh-sec">Everyone</p>
    <div class="kh-card">${owed.map((p) => row(p, 'Jhamsikhel Kitchen · today', rs(share[p]))).join('')}</div>
  </div>${nav('people', true)}`;
}
