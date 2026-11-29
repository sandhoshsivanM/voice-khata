// Turns one spoken sentence (Tamil, Hindi, English, or a mix of them) into an
// intent. Pure functions only, so the same code runs in the browser and in tests.
//
// Rule-based on purpose: the prototype must start without API keys, and the
// amount is too important to leave to a guess. When something is unclear the
// parser says so (missing / unknown) and the app asks again.

import { nameSimilarity, transliterate } from './phonetic.js';

const list = (s) => s.trim().split(/\s+/).map((w) => w.normalize('NFC'));
const set = (...parts) => new Set(parts.flatMap(list));

// ---------------------------------------------------------------- numbers

const NUM = new Map();
const addNums = (table, mult = false) => {
  for (const [word, v] of Object.entries(table)) NUM.set(word.normalize('NFC'), { v, mult });
};

addNums({
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50,
  sixty: 60, seventy: 70, eighty: 80, ninety: 90, half: 0.5,
  // Hindi, romanised
  ek: 1, do: 2, teen: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, chhah: 6, saat: 7,
  aath: 8, nau: 9, das: 10, gyarah: 11, barah: 12, baarah: 12, terah: 13, chaudah: 14,
  pandrah: 15, solah: 16, satrah: 17, atharah: 18, unnis: 19, bees: 20, pachees: 25,
  pachchis: 25, tees: 30, chalis: 40, chaalis: 40, pachas: 50, pachaas: 50, saath: 60,
  sattar: 70, assi: 80, nabbe: 90, dedh: 1.5, dhai: 2.5, dhaai: 2.5, aadha: 0.5, adha: 0.5,
  // Hindi, Devanagari
  'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पाँच': 5, 'पांच': 5, 'छह': 6, 'छः': 6, 'सात': 7,
  'आठ': 8, 'नौ': 9, 'दस': 10, 'बीस': 20, 'पच्चीस': 25, 'तीस': 30, 'चालीस': 40, 'पचास': 50,
  'साठ': 60, 'सत्तर': 70, 'अस्सी': 80, 'नब्बे': 90, 'डेढ़': 1.5, 'ढाई': 2.5, 'आधा': 0.5,
  // Tamil, romanised
  onnu: 1, onru: 1, oru: 1, rendu: 2, randu: 2, irandu: 2, moonu: 3, munu: 3, moondru: 3,
  naalu: 4, nalu: 4, naangu: 4, anju: 5, ainthu: 5, aindhu: 5, aaru: 6, ezhu: 7, elu: 7,
  ettu: 8, onbathu: 9, onbadhu: 9, pathu: 10, paththu: 10, irubathu: 20, irubadhu: 20,
  irubathi: 20, irupathu: 20, muppathu: 30, muppadhu: 30, muppathi: 30, naarpathu: 40,
  narpathu: 40, naarpadhu: 40, naarpathi: 40, aimbathu: 50, aimbadhu: 50, aimbathi: 50,
  ambathu: 50, arubathu: 60, arubadhu: 60, arupathu: 60, arubathi: 60, ezhubathu: 70,
  ezhubadhu: 70, elupathu: 70, ezhubathi: 70, embathu: 80, embadhu: 80, enbathu: 80,
  embathi: 80, thonnooru: 90, thonnuru: 90, thonnoothi: 90, irunooru: 200, irunuru: 200,
  munnooru: 300, munnuru: 300, naanooru: 400, nanuru: 400, ainooru: 500, ainnooru: 500,
  ainuru: 500, arunooru: 600, ezhunooru: 700, ennooru: 800, ennuru: 800, tholaayiram: 900,
  tholayiram: 900, arai: 0.5, kaal: 0.25,
  // Tamil script
  'ஒன்று': 1, 'ஒன்னு': 1, 'ஒரு': 1, 'இரண்டு': 2, 'ரெண்டு': 2, 'மூன்று': 3, 'மூணு': 3,
  'நான்கு': 4, 'நாலு': 4, 'ஐந்து': 5, 'அஞ்சு': 5, 'ஆறு': 6, 'ஏழு': 7, 'எட்டு': 8,
  'ஒன்பது': 9, 'பத்து': 10, 'இருபது': 20, 'இருபத்தி': 20, 'இருபத்து': 20, 'முப்பது': 30,
  'முப்பத்தி': 30, 'நாற்பது': 40, 'நாற்பத்தி': 40, 'ஐம்பது': 50, 'ஐம்பத்தி': 50,
  'அம்பது': 50, 'அறுபது': 60, 'அறுபத்தி': 60, 'எழுபது': 70, 'எழுபத்தி': 70, 'எண்பது': 80,
  'எண்பத்தி': 80, 'தொண்ணூறு': 90, 'தொண்ணூற்றி': 90, 'இருநூறு': 200, 'இருநூற்றி': 200,
  'முந்நூறு': 300, 'முன்னூறு': 300, 'நானூறு': 400, 'ஐநூறு': 500, 'ஐந்நூறு': 500,
  'அறுநூறு': 600, 'எழுநூறு': 700, 'எண்ணூறு': 800, 'தொள்ளாயிரம்': 900, 'அரை': 0.5, 'கால்': 0.25,
});
// Multipliers scale what came before them ("rendu nooru" = 200, "ek sau assi" = 180).
addNums({
  hundred: 100, thousand: 1000, lakh: 100000, lac: 100000,
  sau: 100, hazaar: 1000, hazar: 1000, hajar: 1000,
  'सौ': 100, 'हज़ार': 1000, 'हजार': 1000, 'लाख': 100000,
  nooru: 100, nuru: 100, noothi: 100, nooththi: 100, nootri: 100, nuthi: 100,
  aayiram: 1000, ayiram: 1000, aayirathu: 1000, aayirathi: 1000, latcham: 100000,
  'நூறு': 100, 'நூற்றி': 100, 'நூத்தி': 100, 'நூற்று': 100, 'ஆயிரம்': 1000,
  'ஆயிரத்து': 1000, 'ஆயிரத்தி': 1000, 'லட்சம்': 100000,
}, true);

// Words that are numbers only when a number, unit or rupee word is next to them:
// "likh do" (write it) is not 2, "saath" (with) is not 60.
const WEAK = set('do दो saath das kaal கால் ek');

const DIGITS = /^\d+(\.\d+)?$/;

// ---------------------------------------------------------------- vocabulary

const UNITS = set(`kilo kilos kg kgs kilogram gram grams gm litre litres liter liters ltr
  packet packets pocket paket pack packs dozen dozens darjan piece pieces pcs pc bottle bottles
  botal box bag bags bundle katti kattu dabba dibba
  கிலோ கிராம் லிட்டர் பாக்கெட் பாக்கெட்டு பேக்கெட் டஜன் பீஸ் பாட்டில் கட்டு கட்டி
  किलो ग्राम लीटर पैकेट दर्जन पीस बोतल डिब्बा`);
const RUPEE_PREFIX = set('rs inr ரூ रु');
const PRICE_AFTER = set('ka ki ke का की के ku kku ukku க்கு கு worth');

const PAYMENT = set(`paid pay payed payment received got jama vaapas wapas vapas chukaya
  chukta mila mile kuduthaar kuduthar koduthaar koduthar kuduthanga koduthanga kuduthaanga
  koduthaanga kuduthan koduthan kuduthutaar kuduthuttar kattinaar kattinar kattunaar
  kattitaar vanthuchu vandhuchu
  கொடுத்தார் கொடுத்தாங்க குடுத்தார் குடுத்தாங்க கொடுத்தான் குடுத்தான் கொடுத்துட்டார்
  குடுத்துட்டாங்க கட்டினார் கட்டினாங்க வந்துச்சு வரவு
  जमा वापस चुकाया मिला मिले`);
// Hindi "X ne 500 diye" is a payment; "X ko 50 ka doodh diya" is credit.
const HINDI_ERGATIVE = set('ne ने');
const HINDI_GAVE = set('diya diye de दिया दिए दिये');
const CREDIT = set(`udhaar udhar udaar udhari udhaari credit account khata khaata khate
  khaate likh likho likhna likhdo kadan kadana kanakku kanakula kanakkula kanakkil ezhuthu
  ezhudhu eluthu ezhuthunga pottu
  கடன் கடனா கணக்கு கணக்குல கணக்கில் எழுது எழுதுங்க போடு போட்டு
  उधार खाते खाता लिख लिखो लिखना लिखदो`);

const QUESTION = set(`how owe owes owed due dues balance pending baaki baki baakhi baakki
  evvalavu evlo evvalo evlavu yevlo tharanum tharavendum kitna kitne kitni dena dene much
  எவ்வளவு எவ்ளோ எவ்வளோ பாக்கி தரணும் மீதம் कितना कितने कितनी बाकी बकाया देना`);
const TODAY = set('today todays aaj inniku innikku innaiku innaikku indru இன்று இன்னிக்கு இன்னைக்கு आज');
const TOTAL = set('total motham mottham kul overall மொத்தம் कुल');
const TOP = set(`most highest top maximum jaasthi jasthi jaasti athigam adhigam athigama
  adhigama sabse zyada jyada zyaada அதிகம் அதிகமா அதிகமாக ஜாஸ்தி सबसे ज़्यादा ज्यादा अधिक`);
const REMIND = set(`remind reminder reminders remainder remainders yaad yaaddihani ninaivu
  ninaivootu ninaivoottal நினைவூட்டல் நினைவூட்டு ரிமைண்டர் ரிமைண்டர்ஸ் रिमाइंडर याद`);
const SEND = set('send bhejo bhej anuppu anuppunga அனுப்பு அனுப்புங்க भेजो भेजें');
const SEND_WHAT = set('whatsapp message messages bill bills all sabko ellarukkum வாட்ஸ்அப் எல்லாருக்கும் व्हाट्सएप सबको');

const YES = set('yes yeah yep ok okay haan han haa ha ji aama aamaa aam amaa sari seri correct ஆமா ஆமாம் சரி हाँ हां हा जी ठीक');
const NO = set(`no nope cancel wrong illa illai vendam vendaam venda nahi nahin na mat galat
  thappu இல்லை இல்ல வேண்டாம் தப்பு நோ नहीं ना रद्द गलत`);

const STOP = set(`ko ne ka ki ke se aur par me mein hai hain tha bhi liye wala wale wali kar
  karo de do lo dena diya diye ku kku ukku kitta oda ta um mattum innum appuram apram and then the
  a an to for of in on at is was please plus with from my his her he she put write add give
  gave does did what who whose how much
  bhai bhaiya bhaiyya didi bhabhi aunty uncle anna akka amma appa thatha paati sir madam mam
  saab sahab
  க்கு கு கிட்ட ஓட உம் அப்புறம் அண்ணா அக்கா அம்மா ஐயா தாத்தா பாட்டி யாரு யார்
  को ने का की के से और में है हैं था भी लिए वाला भाई जी दीदी भाभी किसका किसके कौन दो दे लो`);

// Common goods: never mistaken for a customer name.
const ITEMS = set(`sugar sakkarai cheeni chini oil ennai tel rice arisi chawal chaval milk paal
  doodh dudh dal paruppu atta maida soap sopu salt uppu namak tea chai coffee egg eggs muttai
  anda bread biscuit biscuits rava sooji ghee curd thayir dahi onion vengayam pyaz tomato
  thakkali potato urulai aloo
  சர்க்கரை சுகர் எண்ணெய் ஆயில் அரிசி பால் பருப்பு சோப்பு உப்பு டீ காபி முட்டை பிரெட் ரவை நெய் தயிர் வெங்காயம் தக்காளி
  चीनी तेल चावल दूध दाल आटा साबुन नमक चाय अंडा ब्रेड घी दही प्याज टमाटर आलू`);

const KEYWORD_SETS = [UNITS, RUPEE_PREFIX, PRICE_AFTER, PAYMENT, CREDIT, QUESTION, TODAY,
  TOTAL, TOP, REMIND, SEND, SEND_WHAT, YES, NO, STOP, ITEMS, HINDI_GAVE];

function isRupee(t) {
  if (!t) return false;
  if (RUPEE_PREFIX.has(t)) return true;
  return /^(rupa|rupe|rupi|rupy|ruba|ruva|rubai)/.test(t) || /^(ரூபா|ரூவா)/.test(t) || /^रुप/.test(t);
}
const isUnit = (t) => !!t && UNITS.has(t);
const isKeyword = (t) => isRupee(t) || NUM.has(t) || KEYWORD_SETS.some((s) => s.has(t));

// ---------------------------------------------------------------- language

const TA_HINTS = set(`rendu oru kuduthaar koduthaar evvalavu evlo nooru rupa ukku kitta tharanum
  illa aama sari inniku kanakula ezhudhu embadhu aayiram anju pathu vendam irukku podu pottu`);
const HI_HINTS = set(`ko ka ki ne rupaye rupaiye likh likho kitna kitne diya diye haan nahi aaj
  sau hazaar doodh wala dena baaki sabse bhejo hai kar karo`);

/** 'ta' | 'hi' | 'en' for the reply. Script wins; romanised text goes by hint words. */
export function detectLang(text, fallback = 'en') {
  const s = String(text ?? '');
  if (/[஀-௿]/.test(s)) return 'ta';
  if (/[ऀ-ॿ]/.test(s)) return 'hi';
  const tokens = tokenize(s);
  const ta = tokens.filter((t) => TA_HINTS.has(t)).length;
  const hi = tokens.filter((t) => HI_HINTS.has(t)).length;
  if (ta > hi) return 'ta';
  if (hi > ta) return 'hi';
  return fallback;
}

// ---------------------------------------------------------------- tokenising

export function tokenize(text) {
  let s = String(text ?? '').normalize('NFC').toLowerCase();
  s = s
    .replace(/[௦-௯]/g, (d) => String('௦௧௨௩௪௫௬௭௮௯'.indexOf(d)))
    .replace(/[०-९]/g, (d) => String('०१२३४५६७८९'.indexOf(d)))
    .replace(/₹/g, ' rs ')
    .replace(/(\d),(?=\d{2})/g, '$1') // 1,240 and 1,24,000
    .replace(/(\d)\.(\d)/g, '$1\u0000$2') // keep decimals through punctuation stripping
    .replace(/[.,!?;:।|"'“”‘’()[\]{}/\\-]+/g, ' ')
    .replace(/\u0000/g, '.')
    .replace(/(\d)(?=[^\d\s.])/g, '$1 ') // 180rs -> 180 rs, 180க்கு -> 180 க்கு
    .replace(/([^\d\s.])(?=\d)/g, '$1 '); // rs180 -> rs 180
  return s.split(/\s+/).filter(Boolean);
}

// ---------------------------------------------------------------- amounts

function combine(vals) {
  let total = 0;
  let current = 0;
  let sawMult = false;
  for (const { v, mult } of vals) {
    if (mult) {
      current = (current || 1) * v;
      sawMult = true;
      if (v >= 1000) { total += current; current = 0; }
    } else if (!sawMult && current > 0 && current < 10 && v >= 20 && v < 100 && v % 10 === 0) {
      current = current * 100 + v; // "one eighty" = 180
    } else {
      current += v;
    }
  }
  return total + current;
}

/** Every number in the sentence, with the tokens it covers and its role. */
export function findNumbers(tokens) {
  const weakOk = (i) => {
    const next = tokens[i + 1];
    const prev = tokens[i - 1];
    const nextOk = next && (NUM.has(next) || DIGITS.test(next) || isUnit(next) || isRupee(next) || PRICE_AFTER.has(next));
    const prevOk = prev && NUM.has(prev) && !WEAK.has(prev);
    return Boolean(nextOk || prevOk);
  };
  const isNum = (i) => DIGITS.test(tokens[i]) || (NUM.has(tokens[i]) && (!WEAK.has(tokens[i]) || weakOk(i)));

  const runs = [];
  let run = null;
  const flush = () => { if (run) runs.push(run); run = null; };

  for (let i = 0; i < tokens.length; i++) {
    if (!isNum(i)) { flush(); continue; }
    const t = tokens[i];
    if (DIGITS.test(t)) {
      flush();
      run = { start: i, end: i, vals: [{ v: parseFloat(t), mult: false }], digit: true };
      continue;
    }
    const n = NUM.get(t);
    if (!run || (run.digit && !n.mult)) { flush(); run = { start: i, end: i, vals: [], digit: false }; }
    run.vals.push(n);
    run.end = i;
  }
  flush();

  return runs.map(({ start, end, vals }) => {
    const value = combine(vals);
    const next = tokens[end + 1];
    const next2 = tokens[end + 2];
    const prev = tokens[start - 1];
    const rupee = isRupee(next) || RUPEE_PREFIX.has(prev ?? '');
    const price = !rupee && PRICE_AFTER.has(next ?? '');
    const qty = !rupee && !price && (isUnit(next) || (isUnit(next2) && !NUM.has(next) && !DIGITS.test(next ?? '')));
    return { start, end, value, role: rupee ? 'rupee' : price ? 'price' : qty ? 'qty' : 'plain' };
  });
}

function pickAmount(nums) {
  const valid = nums.filter((n) => n.value > 0);
  for (const role of ['rupee', 'price']) {
    const marked = valid.filter((n) => n.role === role);
    if (marked.length) {
      const value = marked.reduce((s, n) => s + n.value, 0);
      return { value: Math.round(value * 100) / 100, parts: marked.map((n) => n.value), spans: marked };
    }
  }
  const plain = valid.filter((n) => n.role === 'plain');
  if (plain.length) {
    const last = plain[plain.length - 1];
    return { value: last.value, parts: [last.value], spans: [last] };
  }
  return null;
}

/** For the "How much?" follow-up: any number at all, rupee-marked first. */
export function parseAmountOnly(text) {
  const nums = findNumbers(tokenize(text)).filter((n) => n.value > 0);
  if (!nums.length) return null;
  const picked = pickAmount(nums);
  return picked ? picked.value : nums[nums.length - 1].value;
}

// ---------------------------------------------------------------- names

const TA_SCRIPT_SUFFIXES = ['ுக்கு', 'க்கு', 'கிட்ட', 'ிடம்', 'ோட', 'ுடைய'];
const LATIN_SUFFIXES = ['ukku', 'kku', 'kitta', 'udaya', 'oda', 'ku'];

export function stripSuffix(word) {
  for (const suf of [...TA_SCRIPT_SUFFIXES, ...LATIN_SUFFIXES]) {
    if (word.endsWith(suf) && word.length - suf.length >= 3) return word.slice(0, -suf.length);
  }
  return word;
}

const MATCH_THRESHOLD = 0.78;

function findCustomer(tokens, used, customers) {
  const free = (i) => i < tokens.length && !used.has(i) && !isKeyword(tokens[i]) && /\p{L}/u.test(tokens[i]);
  let best = null;
  for (let i = 0; i < tokens.length; i++) {
    if (!free(i)) continue;
    for (const span of [1, 2]) {
      if (span === 2 && !free(i + 1)) continue;
      const words = tokens.slice(i, i + span);
      const phrases = [words.join(''), words.map(stripSuffix).join('')];
      for (const c of customers) {
        for (const name of [c.name, ...(c.aliases ?? [])]) {
          const target = name.replace(/\s+/g, '');
          const score = Math.max(...phrases.map((p) => nameSimilarity(p, target)));
          if (!best || score > best.score) best = { customer: c, score, start: i, end: i + span - 1 };
        }
      }
    }
  }
  if (best && best.score >= MATCH_THRESHOLD) return { match: best, spoken: null };

  // No known customer: the first free word is probably a new name.
  for (let i = 0; i < tokens.length; i++) {
    if (free(i) && tokens[i].length >= 2) {
      return { match: null, spoken: { name: displayName(stripSuffix(tokens[i])), start: i, end: i } };
    }
  }
  return { match: null, spoken: null };
}

export function displayName(word) {
  if (/[a-z]/.test(word)) return word.replace(/\b\p{L}/gu, (c) => c.toUpperCase());
  return word;
}

// ---------------------------------------------------------------- items

function itemsText(tokens, nums, skip) {
  const numAt = new Map(nums.map((n) => [n.start, n]));
  const parts = [];
  for (let i = 0; i < tokens.length; i++) {
    if (skip.has(i)) continue;
    const n = numAt.get(i);
    if (n) {
      if (n.role === 'qty') parts.push({ text: String(n.value), qty: true });
      i = n.end;
      continue;
    }
    const t = tokens[i];
    if (isRupee(t) || PRICE_AFTER.has(t) || PAYMENT.has(t) || CREDIT.has(t) || STOP.has(t)
      || HINDI_GAVE.has(t) || YES.has(t)) continue;
    parts.push({ text: t, qty: false });
  }
  return parts
    .map((p, i) => (p.qty && i > 0 ? `, ${p.text}` : (i > 0 ? ` ${p.text}` : p.text)))
    .join('')
    .trim();
}

// ---------------------------------------------------------------- main

/**
 * @param {string} text  what the recogniser heard
 * @param {{id:string,name:string,aliases?:string[]}[]} customers
 * @returns {object} { intent, lang, ... } where intent is one of
 *   entry | balance | today | top | remind | yes | no | unknown
 */
export function parse(text, customers = [], { fallbackLang = 'en' } = {}) {
  const tokens = tokenize(text);
  const lang = detectLang(text, fallbackLang);
  const base = { lang, tokens };
  if (!tokens.length) return { ...base, intent: 'unknown' };

  const has = (s) => tokens.some((t) => s.has(t));
  const nums = findNumbers(tokens);
  const amount = pickAmount(nums);

  if (tokens.length <= 3 && !amount) {
    if (has(NO)) return { ...base, intent: 'no' };
    if (has(YES)) return { ...base, intent: 'yes' };
  }
  if (has(REMIND) || (has(SEND) && has(SEND_WHAT))) return { ...base, intent: 'remind' };
  if (has(TOP)) return { ...base, intent: 'top' };

  const used = new Set();
  for (const n of nums) for (let i = n.start; i <= n.end; i++) used.add(i);
  const who = findCustomer(tokens, used, customers);
  const customer = who.match ? { id: who.match.customer.id, name: who.match.customer.name, score: who.match.score } : null;
  const spokenName = who.spoken?.name ?? null;

  if (has(TODAY) && !customer && !amount) return { ...base, intent: 'today', total: has(TOTAL) };

  const asking = has(QUESTION) || /how much|evvalavu|kitna/.test(tokens.join(' '));
  if (asking && !amount) return { ...base, intent: 'balance', customer, spokenName };

  // Background chatter with no amount and no known customer is ignored.
  if (!amount && !customer) return { ...base, intent: 'unknown', spokenName };

  const payment = has(PAYMENT) || (has(HINDI_ERGATIVE) && has(HINDI_GAVE));
  const nameSpan = who.match ?? who.spoken;
  const skip = new Set();
  if (nameSpan) for (let i = nameSpan.start; i <= nameSpan.end; i++) skip.add(i);
  for (const s of amount?.spans ?? []) for (let i = s.start; i <= s.end; i++) skip.add(i);

  const missing = [];
  if (!amount) missing.push('amount');
  if (!customer && !spokenName) missing.push('customer');

  return {
    ...base,
    intent: 'entry',
    type: payment ? 'payment' : 'credit',
    customer,
    spokenName: customer ? null : spokenName,
    amount: amount?.value ?? null,
    amountParts: amount?.parts ?? [],
    items: itemsText(tokens, nums, skip),
    missing,
    spans: {
      name: nameSpan ? [nameSpan.start, nameSpan.end] : null,
      amount: (amount?.spans ?? []).map((s) => [s.start, s.end]),
    },
  };
}

// Exposed for tests and for the transcript highlighter.
export const _internal = { combine, pickAmount, transliterate };
