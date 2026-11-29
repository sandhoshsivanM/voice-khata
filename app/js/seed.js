// Demo data: 8 customers and 30 days of entries, generated the same way every
// time so the voice questions give stable answers during a demo.
// Phone numbers are left empty on purpose, so a demo can never message a stranger.

import { createEntry, DAY, startOfDay } from './ledger.js';

const PEOPLE = [
  { name: 'Murugan', lang: 'ta' }, { name: 'Lakshmi', lang: 'ta' }, { name: 'Selvi', lang: 'ta' },
  { name: 'Karthik', lang: 'ta' }, { name: 'Ramesh', lang: 'hi' }, { name: 'Sunita', lang: 'hi' },
  { name: 'Imran', lang: 'hi' }, { name: 'Priya', lang: 'en' },
];

const GOODS = {
  ta: ['2 கிலோ அரிசி', '1 லிட்டர் எண்ணெய்', 'பால், 2 பாக்கெட்', '1 கிலோ சர்க்கரை', 'சோப்பு', 'அரை கிலோ பருப்பு'],
  hi: ['2 किलो चावल', '1 लीटर तेल', 'दूध, 2 पैकेट', '1 किलो चीनी', 'साबुन', 'आधा किलो दाल'],
  en: ['2 kilo rice', '1 litre oil', 'milk, 2 packets', '1 kilo sugar', 'soap', 'half kilo dal'],
};

export function seedData(now = Date.now()) {
  let s = 20261129;
  const rand = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };

  const customers = PEOPLE.map((p, i) => ({
    id: `seed-c${i + 1}`, name: p.name, aliases: [], phone: '', lang: p.lang, createdAt: now - 45 * DAY,
  }));

  const entries = [];
  const owed = new Map(customers.map((c) => [c.id, 0]));
  for (let d = 30; d >= 0; d--) {
    const day = startOfDay(now - d * DAY);
    for (const c of customers) {
      const at = Math.min(day + (8 + rand() * 12) * 60 * 60 * 1000, now - 60 * 1000);
      if (at < day) continue; // just after midnight there is no "earlier today" yet
      if (rand() < 0.3) {
        const amount = Math.round((40 + rand() * 360) / 10) * 10;
        const goods = GOODS[c.lang];
        entries.push(createEntry({ customerId: c.id, kind: 'credit', amount, items: goods[Math.floor(rand() * goods.length)], lang: c.lang, at, id: `seed-e${entries.length + 1}` }));
        owed.set(c.id, owed.get(c.id) + amount);
      } else if (rand() < 0.12 && owed.get(c.id) > 300) {
        const amount = Math.round((owed.get(c.id) * 0.5) / 10) * 10;
        entries.push(createEntry({ customerId: c.id, kind: 'payment', amount, lang: c.lang, at, id: `seed-e${entries.length + 1}` }));
        owed.set(c.id, owed.get(c.id) - amount);
      }
    }
  }
  return { customers, entries };
}
