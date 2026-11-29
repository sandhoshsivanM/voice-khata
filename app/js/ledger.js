// The ledger is append-only. Balances are always computed from entries and
// never stored, and nothing is deleted: "undo" adds a reversing entry, so the
// full history can always be checked in a dispute.

const DAY = 24 * 60 * 60 * 1000;

export const newId = () => globalThis.crypto.randomUUID();

const toPaise = (rupees) => Math.round(rupees * 100);
const fromPaise = (paise) => paise / 100;

export function createEntry({ customerId, kind, amount, items = '', transcript = '', lang = 'en', at = Date.now(), id = newId() }) {
  if (!customerId) throw new Error('customerId is required');
  if (kind !== 'credit' && kind !== 'payment') throw new Error(`unknown kind: ${kind}`);
  if (!Number.isFinite(amount) || amount <= 0) throw new Error('amount must be a positive number');
  if (amount > 1_000_000) throw new Error('amount is too large for one entry');
  const paise = toPaise(amount);
  return {
    id, customerId, kind,
    amount: fromPaise(paise),
    delta: fromPaise(kind === 'payment' ? -paise : paise),
    items, transcript, lang, at,
  };
}

export function createReversal(entry, entries, at = Date.now()) {
  if (entry.kind === 'reversal') throw new Error('a reversal cannot be reversed');
  if (reversedIds(entries).has(entry.id)) throw new Error('entry is already reversed');
  return {
    id: newId(), customerId: entry.customerId, kind: 'reversal',
    amount: entry.amount, delta: -entry.delta, reverses: entry.id,
    items: '', transcript: '', lang: entry.lang, at,
  };
}

export function reversedIds(entries) {
  return new Set(entries.filter((e) => e.kind === 'reversal').map((e) => e.reverses));
}

export function balanceOf(entries, customerId) {
  let paise = 0;
  for (const e of entries) if (e.customerId === customerId) paise += toPaise(e.delta);
  return fromPaise(paise);
}

export function balances(entries) {
  const paise = new Map();
  for (const e of entries) paise.set(e.customerId, (paise.get(e.customerId) ?? 0) + toPaise(e.delta));
  return new Map([...paise].map(([id, p]) => [id, fromPaise(p)]));
}

/** Time of the customer's latest payment that was not undone, or null. */
export function lastPaymentAt(entries, customerId) {
  const reversed = reversedIds(entries);
  let last = null;
  for (const e of entries) {
    if (e.customerId === customerId && e.kind === 'payment' && !reversed.has(e.id) && (last === null || e.at > last)) last = e.at;
  }
  return last;
}

export function startOfDay(t) {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export const daysBetween = (from, to) => Math.max(0, Math.floor((startOfDay(to) - startOfDay(from)) / DAY));

/** Credit given today (undone entries excluded) and to how many customers. */
export function todaySummary(entries, now = Date.now()) {
  const reversed = reversedIds(entries);
  const from = startOfDay(now);
  let paise = 0;
  const who = new Set();
  for (const e of entries) {
    if (e.kind === 'credit' && e.at >= from && e.at <= now && !reversed.has(e.id)) {
      paise += toPaise(e.amount);
      who.add(e.customerId);
    }
  }
  return { total: fromPaise(paise), count: who.size };
}

/** Customers who owe money, largest balance first: [{ customerId, balance }]. */
export function dueList(entries) {
  return [...balances(entries)]
    .filter(([, b]) => b > 0)
    .map(([customerId, balance]) => ({ customerId, balance }))
    .sort((a, b) => b.balance - a.balance);
}

export const topDues = (entries, n = 3) => dueList(entries).slice(0, n);

export { DAY };
