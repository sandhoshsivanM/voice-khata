import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse, parseAmountOnly, detectLang, tokenize } from '../app/js/parser.js';
import { nameSimilarity, phoneticKey, transliterate } from '../app/js/phonetic.js';

const customers = [
  { id: 'c1', name: 'Murugan' }, { id: 'c2', name: 'Ramesh' }, { id: 'c3', name: 'Lakshmi' },
  { id: 'c4', name: 'Selvi' }, { id: 'c5', name: 'Imran' }, { id: 'c6', name: 'Priya' },
];
const p = (text, lang = 'ta') => parse(text, customers, { fallbackLang: lang });

test('Tamil-English mix, romanised: the example from the brief', () => {
  const r = p('Murugan, rendu kilo sugar, oru oil packet, 180 rupees, udhaar');
  assert.equal(r.intent, 'entry');
  assert.equal(r.type, 'credit');
  assert.equal(r.customer.id, 'c1');
  assert.equal(r.amount, 180);
  assert.equal(r.items, '2 kilo sugar, 1 oil packet');
});

test('Tamil script, as Chrome ta-IN writes it', () => {
  const r = p('முருகன் 2 கிலோ சுகர் ஒரு ஆயில் பாக்கெட் 180 ரூபாய் கடன்');
  assert.equal(r.customer.id, 'c1');
  assert.equal(r.amount, 180);
  assert.equal(r.type, 'credit');
  assert.equal(r.lang, 'ta');
});

test('Tamil number words and a case suffix on the name', () => {
  const r = p('முருகனுக்கு நூற்றி எண்பது ரூபாய் கணக்குல எழுது');
  assert.equal(r.customer.id, 'c1');
  assert.equal(r.amount, 180);
  assert.equal(p('Murugan nooththi embadhu rupa').amount, 180);
});

test('Hindi, romanised and Devanagari; "likh do" is not the number 2', () => {
  for (const text of ['Ramesh ko 50 rupaye ka doodh likh do', 'रमेश को 50 रुपये का दूध लिख दो']) {
    const r = p(text, 'hi');
    assert.equal(r.customer.id, 'c2', text);
    assert.equal(r.amount, 50, text);
    assert.equal(r.type, 'credit', text);
    assert.equal(r.lang, 'hi', text);
    assert.ok(!/\b(do|दो)\b/.test(r.items), `items should not keep "do": ${r.items}`);
  }
});

test('Hindi number words', () => {
  assert.equal(p('Selvi ek sau assi rupaye').amount, 180);
  assert.equal(p('Imran dedh sau rupaye').amount, 150);
  assert.equal(p('Imran dhai hazaar rupaye').amount, 2500);
});

test('English number words, including "one eighty"', () => {
  assert.equal(p('Lakshmi one eighty rupees', 'en').amount, 180);
  assert.equal(p('Priya two thousand five hundred rupees', 'en').amount, 2500);
  assert.equal(p('Priya twenty five rupees', 'en').amount, 25);
});

test('payments in three languages', () => {
  assert.equal(p('Murugan 500 kuduthaar').type, 'payment');
  assert.equal(p('முருகன் 500 கொடுத்தார்').type, 'payment');
  assert.equal(p('Murugan paid 500', 'en').type, 'payment');
  const hi = p('रमेश ने 200 दिए', 'hi');
  assert.equal(hi.type, 'payment');
  assert.equal(hi.amount, 200);
});

test('"X ko ... diya" is credit, "X ne ... diye" is payment', () => {
  assert.equal(p('Ramesh ko 50 ka doodh diya', 'hi').type, 'credit');
  assert.equal(p('Ramesh ne 50 diye', 'hi').type, 'payment');
});

test('quantities are never taken as the amount', () => {
  const r = p('Murugan two kilo sugar', 'en');
  assert.equal(r.intent, 'entry');
  assert.equal(r.amount, null);
  assert.deepEqual(r.missing, ['amount']);
});

test('several prices in one sentence are added up, and the parts are kept', () => {
  const r = p('Imran 50 ka doodh aur 30 ka bread', 'hi');
  assert.equal(r.amount, 80);
  assert.deepEqual(r.amountParts, [50, 30]);
});

test('rupee symbol and Indian digit grouping', () => {
  assert.equal(p('₹1,240 Murugan').amount, 1240);
  assert.equal(p('Murugan Rs.1,24,000').amount, 124000);
  assert.equal(p('Murugan ௧௮௦ ரூபாய்').amount, 180);
});

test('an unknown name with an amount becomes a new-customer question', () => {
  const r = p('Murugesh 120 rupees', 'en');
  assert.equal(r.intent, 'entry');
  assert.equal(r.customer, null);
  assert.equal(r.spokenName, 'Murugesh');
});

test('an amount with no name asks "for whom"', () => {
  const r = p('two kilo rice 150 rupees', 'en');
  assert.equal(r.amount, 150);
  assert.deepEqual(r.missing, ['customer']);
});

test('background chatter with no amount and no customer is ignored', () => {
  assert.equal(p('ok see you tomorrow', 'en').intent, 'unknown');
  assert.equal(p('', 'en').intent, 'unknown');
});

test('questions', () => {
  assert.equal(p('How much does Murugan owe?', 'en').intent, 'balance');
  assert.equal(p('How much does Murugan owe?', 'en').customer.id, 'c1');
  assert.equal(p('Murugan evvalavu tharanum').intent, 'balance');
  assert.equal(p('रमेश का कितना बाकी है', 'hi').customer.id, 'c2');
  assert.equal(p('today total udhaar', 'en').intent, 'today');
  assert.equal(p('இன்னிக்கு மொத்தம் எவ்வளவு').intent, 'today');
  assert.equal(p('who owes the most', 'en').intent, 'top');
  assert.equal(p('sabse zyada kiska baaki', 'hi').intent, 'top');
});

test('reminders, and the common mis-hearing "remainders"', () => {
  assert.equal(p('send reminders', 'en').intent, 'remind');
  assert.equal(p('send remainders', 'en').intent, 'remind');
  assert.equal(p('எல்லாருக்கும் வாட்ஸ்அப் அனுப்பு').intent, 'remind');
});

test('yes and no in three languages', () => {
  for (const w of ['yes', 'aama', 'ஆமாம்', 'haan', 'हाँ', 'sari', 'ok']) assert.equal(p(w).intent, 'yes', w);
  for (const w of ['no', 'illa', 'இல்லை', 'nahi', 'नहीं', 'cancel', 'vendaam']) assert.equal(p(w).intent, 'no', w);
});

test('"How much?" follow-up accepts any number', () => {
  assert.equal(parseAmountOnly('180'), 180);
  assert.equal(parseAmountOnly('nooru'), 100);
  assert.equal(parseAmountOnly('ek sau assi rupaye'), 180);
  assert.equal(parseAmountOnly('nothing here'), null);
});

test('language detection', () => {
  assert.equal(detectLang('முருகன் 180'), 'ta');
  assert.equal(detectLang('रमेश 50'), 'hi');
  assert.equal(detectLang('Ramesh ko 50 rupaye', 'en'), 'hi');
  assert.equal(detectLang('Murugan rendu kilo', 'en'), 'ta');
  assert.equal(detectLang('Murugan 180', 'en'), 'en');
});

test('tokenizer splits digits from words', () => {
  assert.deepEqual(tokenize('180rs'), ['180', 'rs']);
  assert.deepEqual(tokenize('180க்கு'), ['180', 'க்கு']);
  assert.deepEqual(tokenize('1.5 kilo'), ['1.5', 'kilo']);
});

test('names match by sound across scripts and spellings', () => {
  assert.equal(transliterate('முருகன்'), 'murukan');
  assert.equal(transliterate('रमेश'), 'ramesh');
  assert.equal(phoneticKey('முருகன்'), phoneticKey('Murugan'));
  assert.equal(phoneticKey('रमेश'), phoneticKey('Ramesh'));
  assert.ok(nameSimilarity('Muruga', 'Murugan') >= 0.78);
  assert.ok(nameSimilarity('லக்ஷ்மி', 'Lakshmi') >= 0.78);
  assert.ok(nameSimilarity('Murugesh', 'Murugan') < 0.78, 'a different person is not merged');
  assert.ok(nameSimilarity('Selvi', 'Imran') < 0.5);
});
