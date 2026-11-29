import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  balanceOf, createEntry, createReversal, dueList, lastPaymentAt, todaySummary, topDues, DAY,
} from '../app/js/ledger.js';
import { seedData } from '../app/js/seed.js';
import { reminderMessage, reply, upiLink, whatsappLink } from '../app/js/i18n.js';

const now = new Date('2026-11-29T15:00:00+05:30').getTime();
const e = (customerId, kind, amount, at = now - 60_000) => createEntry({ customerId, kind, amount, at });

test('balances are computed from entries, in paise, without float drift', () => {
  const entries = [e('a', 'credit', 0.1), e('a', 'credit', 0.2), e('a', 'payment', 0.3)];
  assert.equal(balanceOf(entries, 'a'), 0);
  assert.equal(balanceOf([e('a', 'credit', 180), e('a', 'payment', 50)], 'a'), 130);
});

test('entries reject bad amounts', () => {
  assert.throws(() => e('a', 'credit', 0));
  assert.throws(() => e('a', 'credit', -5));
  assert.throws(() => e('a', 'credit', Number.NaN));
  assert.throws(() => e('a', 'credit', 5_000_000));
  assert.throws(() => createEntry({ kind: 'credit', amount: 10 }));
});

test('undo adds a reversing entry; nothing is deleted; no double undo', () => {
  const credit = e('a', 'credit', 180);
  const entries = [credit];
  entries.push(createReversal(credit, entries));
  assert.equal(entries.length, 2);
  assert.equal(balanceOf(entries, 'a'), 0);
  assert.throws(() => createReversal(credit, entries));
  assert.throws(() => createReversal(entries[1], entries));
});

test('today summary leaves out undone entries and earlier days', () => {
  const kept = e('a', 'credit', 100);
  const undone = e('b', 'credit', 50);
  const yesterday = e('c', 'credit', 70, now - DAY);
  const entries = [kept, undone, yesterday];
  entries.push(createReversal(undone, entries));
  assert.deepEqual(todaySummary(entries, now), { total: 100, count: 1 });
});

test('last payment ignores undone payments', () => {
  const paid = e('a', 'payment', 100, now - 5 * DAY);
  const undonePay = e('a', 'payment', 100, now - DAY);
  const entries = [e('a', 'credit', 500, now - 9 * DAY), paid, undonePay];
  entries.push(createReversal(undonePay, entries));
  assert.equal(lastPaymentAt(entries, 'a'), paid.at);
});

test('top dues are sorted and only include people who owe', () => {
  const entries = [e('a', 'credit', 100), e('b', 'credit', 300), e('c', 'credit', 50), e('c', 'payment', 50)];
  assert.deepEqual(topDues(entries, 2).map((d) => d.customerId), ['b', 'a']);
  assert.equal(dueList(entries).length, 2);
});

test('demo data is deterministic, realistic, and has no phone numbers', () => {
  const a = seedData(now);
  const b = seedData(now);
  assert.deepEqual(a.entries.map((x) => x.amount), b.entries.map((x) => x.amount));
  assert.equal(a.customers.length, 8);
  assert.ok(a.entries.length >= 30);
  assert.ok(a.customers.every((c) => c.phone === ''));
  assert.ok(a.entries.every((x) => x.at <= now));
  assert.ok(dueList(a.entries).length >= 5, 'most demo customers owe something');
});

test('replies exist in all three languages', () => {
  const r = reply('credit', { name: 'Murugan', amount: 180, balance: 1240 });
  assert.equal(r.en, 'Murugan, 180 rupees udhaar. Total 1,240.');
  assert.match(r.ta, /180 ரூபாய் கடன்/);
  assert.match(r.hi, /180 रुपये उधार/);
});

test('reminder links are encoded and polite', () => {
  const upi = upiLink({ upiId: 'shop@okbank', shopName: 'Sri Murugan Stores', amount: 740, note: 'Khata Murugan' });
  assert.match(upi, /^upi:\/\/pay\?pa=shop%40okbank&pn=Sri\+Murugan\+Stores&am=740&cu=INR/);
  assert.equal(upiLink({ upiId: '', amount: 1 }), '');
  const msg = reminderMessage({ lang: 'en', name: 'Priya', shopName: 'Shop', balance: 1240, upi: '' });
  assert.equal(msg, 'Hello Priya, your balance at Shop is ₹1,240. Please pay when convenient. Thank you!');
  assert.equal(whatsappLink('98765 43210', 'hi & bye'), 'https://wa.me/919876543210?text=hi%20%26%20bye');
  assert.equal(whatsappLink('', 'x'), 'https://wa.me/?text=x');
});
