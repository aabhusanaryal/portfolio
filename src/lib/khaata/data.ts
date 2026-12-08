// The Khaata demo's one evening: a bank message, a restaurant bill, three friends.
// The bank and the restaurant are made up. The bill adds up to the message, to the paisa.
export const PEOPLE = ['you', 'Prabigya', 'Aditya', 'Nisan'] as const;
export type Person = typeof PEOPLE[number];
export interface Line { id: string; name: string; qty: number; rate: number }   // rate in rupees
export interface Bill { shop: string; lines: Line[]; servicePct: number; vatPct: number }

export const BILL: Bill = {
  shop: 'Jhamsikhel Kitchen',
  lines: [
    { id: 'pizza', name: 'Pizza', qty: 1, rate: 1100 },
    { id: 'pasta', name: 'Pasta', qty: 1, rate: 700 },
    { id: 'momo', name: 'Momo', qty: 2, rate: 300 },
    { id: 'lime', name: 'Espresso lime on the rocks', qty: 3, rate: 350 },
    { id: 'mocha', name: 'Mocha', qty: 1, rate: 550 },
  ],
  servicePct: 10, vatPct: 13,
};

export const SMS = {
  sender: 'Himal Bank',
  text: 'NPR 4,972.00 spent at Jhamsikhel Kitchen from A/C 01#4471 on 08-Dec 20:14. Avl Bal NPR 38,205.60',
  amountPaisa: 497200,
  time: '8:14 pm',
};

/** who had what once the split is right: the mocha is Nisan's, the three limes are everyone else's */
export const FINAL: Record<string, Person[]> = { lime: ['you', 'Prabigya', 'Aditya'], mocha: ['Nisan'] };
