// Voice Khata: the screens and the voice conversation.
//
// Conversation modes:
//   idle        waiting for a command
//   pending     an entry was read back; it saves in 3 seconds unless "no"
//   confirmNew  "New customer Murugesh? Say yes or no."
//   askAmount   the name was heard but not the amount: "How much?"
//   askCustomer the amount was heard but not the name: "For whom?"
//   confirmRemind  "Send WhatsApp reminders to 14 customers? Say yes."

import { parse, parseAmountOnly } from './parser.js';
import { nameSimilarity } from './phonetic.js';
import {
  balanceOf, balances, createEntry, createReversal, daysBetween, dueList, lastPaymentAt,
  newId, reversedIds, startOfDay, todaySummary, topDues,
} from './ledger.js';
import {
  inr, joinReplies, LANGS, num, reminderMessage, reply, UI, upiLink, whatsappLink,
} from './i18n.js';
import { openStore } from './store.js';
import { createRecognizer, speak, stopSpeaking } from './speech.js';
import { seedData } from './seed.js';
import { beep, chime, thud } from './sounds.js';

const SAVE_DELAY_MS = 3000;
const LOW_CONFIDENCE = 0.4;

const state = {
  customers: [],
  entries: [],
  settings: { shopName: 'Sri Murugan Stores', upiId: '', lang: 'ta', speak: true },
  mode: { name: 'idle' },
  replyLang: null,
  fails: 0,
  view: 'today',
  lastSaved: null,
  sentReminders: new Set(),
};

let store;
const recognizer = createRecognizer();

// ---------------------------------------------------------------- helpers

const $ = (sel) => document.querySelector(sel);
const ui = (key) => UI[state.settings.lang]?.[key] ?? UI.en[key];
const customerById = (id) => state.customers.find((c) => c.id === id);
const wait = (ms) => new Promise((r) => setTimeout(r, Math.max(0, ms)));
const parseText = (text) => parse(text, state.customers, { fallbackLang: state.settings.lang });
const time = (t) => new Date(t).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
const date = (t) => new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

/** Build DOM with textContent only, so nothing spoken or typed is ever parsed as HTML. */
function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : String(c));
  }
  return el;
}

/** Like replaceChildren, but skips null/false and flattens arrays (replaceChildren would print them). */
function fill(el, ...children) {
  el.replaceChildren(...children.flat(Infinity).filter((c) => c != null && c !== false));
}

// ---------------------------------------------------------------- speaking and listening

async function say(r) {
  const lang = state.replyLang ?? state.settings.lang;
  $('#reply').textContent = r[lang];
  if (state.settings.speak) await speak(r, lang);
}

function setListening(on) {
  $('#mic').classList.toggle('listening', on);
  $('#mic').setAttribute('aria-pressed', String(on));
  $('#mic-label').textContent = on ? ui('listening') : ui('tapToSpeak');
}

/** One push-to-talk turn. Returns the recogniser's alternatives, or null. */
async function listen({ quiet = false, ...opts } = {}) {
  if (!recognizer.supported) { showTypebox(true); return null; }
  if (!navigator.onLine) {
    if (!quiet) { await say(reply('speechOffline')); showTypebox(true); }
    return null;
  }
  stopSpeaking();
  setListening(true);
  if (!quiet) beep();
  const res = await recognizer.listen({
    lang: state.settings.lang,
    onInterim: (t) => { $('#heard').textContent = t; },
    ...opts,
  });
  setListening(false);
  if (res.error === 'not-allowed' || res.error === 'service-not-allowed') {
    await say(reply('micBlocked'));
    showTypebox(true);
    return null;
  }
  if (res.error === 'network') {
    if (!quiet) { await say(reply('speechOffline')); showTypebox(true); }
    return null;
  }
  return res.alternatives.length ? res.alternatives : null;
}

/** After a question, open the mic once more, but only if the user is talking to us. */
async function followUp(voice) {
  if (!voice) return;
  const alts = await listen({ maxMs: 7000, startTimeoutMs: 5000 });
  if (alts) await handle(alts, { voice: true });
}

async function onMic() {
  if (recognizer.listening) { recognizer.stop(); return; }
  if (state.mode.name === 'pending') await saveNow();
  const alts = await listen();
  if (alts) await handle(alts, { voice: true });
}

// ---------------------------------------------------------------- understanding

function score(p, alt) {
  let s = p.intent === 'unknown' ? 0 : 1;
  if (p.amount) s += 1;
  if (p.customer) s += 1 + p.customer.score * 0.5;
  return s + (alt.confidence || 0) * 0.1;
}

/** Recognisers return up to three guesses; keep the one that makes most sense. */
function bestParse(alts) {
  let best = null;
  for (const alt of alts) {
    const p = parseText(alt.transcript);
    const s = score(p, alt);
    if (!best || s > best.s) best = { p, s, alt };
  }
  return best;
}

async function handle(alts, { voice }) {
  const text = alts[0].transcript;
  $('#heard').textContent = text;
  hideFix();
  showTypebox(false);

  const first = parseText(text);
  state.replyLang = first.lang;
  const mode = state.mode;

  if (mode.name === 'confirmNew') {
    if (first.intent === 'yes') return addCustomerAndContinue(mode.draft, voice);
    if (first.intent === 'no') return cancelled();
  } else if (mode.name === 'askAmount') {
    if (first.intent === 'no') return cancelled();
    const amount = alts.map((a) => parseAmountOnly(a.transcript)).find(Boolean);
    if (amount) { mode.draft.amount = amount; return continueDraft(mode.draft, voice); }
    return notUnderstood(text, { ...first, missing: ['amount'] }, voice, true);
  } else if (mode.name === 'askCustomer') {
    if (first.intent === 'no') return cancelled();
    const p = bestParse(alts).p;
    if (p.customer) {
      Object.assign(mode.draft, { customerId: p.customer.id, name: p.customer.name });
      return continueDraft(mode.draft, voice);
    }
    if (p.spokenName) { mode.draft.spokenName = p.spokenName; return askNewCustomer(mode.draft, voice); }
    return notUnderstood(text, { ...first, missing: ['customer'] }, voice, true);
  } else if (mode.name === 'confirmRemind') {
    if (first.intent === 'yes') return openReminders();
    if (first.intent === 'no') return cancelled();
  }

  state.mode = { name: 'idle' };
  hideQuestion();
  const { p, alt } = bestParse(alts);

  // Never guess on a weak hearing: an entry with a wrong amount costs trust.
  if (voice && p.intent === 'entry' && alt.confidence > 0 && alt.confidence < LOW_CONFIDENCE) {
    return notUnderstood(alt.transcript, p, voice);
  }

  switch (p.intent) {
    case 'entry': return startDraft(p, alt.transcript, voice);
    case 'balance': return answerBalance(p);
    case 'today': return answerToday();
    case 'top': return answerTop();
    case 'remind': return askRemind(voice);
    case 'no': return undoRecent();
    case 'yes': return undefined;
    default: return notUnderstood(alt.transcript, p, voice);
  }
}

async function notUnderstood(text, p, voice, keepMode = false) {
  if (!keepMode) { state.mode = { name: 'idle' }; hideQuestion(); }
  state.fails += 1;
  thud();
  if (state.fails < 2) {
    await say(reply('again'));
    return followUp(voice);
  }
  state.fails = 0;
  showFix(text, p);
  return say(reply('fix'));
}

// ---------------------------------------------------------------- adding entries

function startDraft(p, transcript, voice) {
  const draft = {
    type: p.type,
    customerId: p.customer?.id ?? null,
    name: p.customer?.name ?? null,
    spokenName: p.spokenName,
    amount: p.amount,
    amountParts: p.amountParts,
    items: p.items,
    transcript,
    lang: p.lang,
  };
  if (!draft.customerId && !draft.spokenName) return askCustomer(draft, voice);
  if (!draft.customerId) return askNewCustomer(draft, voice);
  return continueDraft(draft, voice);
}

async function askCustomer(draft, voice) {
  state.mode = { name: 'askCustomer', draft };
  showQuestion({ text: draft.amount ? inr(draft.amount) : '' });
  await say(reply('forWhom'));
  return followUp(voice);
}

async function askNewCustomer(draft, voice) {
  state.mode = { name: 'confirmNew', draft };
  showQuestion({ text: draft.spokenName, yesNo: true });
  await say(reply('newCustomer', { name: draft.spokenName }));
  return followUp(voice);
}

async function addCustomerAndContinue(draft, voice) {
  const customer = { id: newId(), name: draft.spokenName, aliases: [], phone: '', lang: draft.lang, createdAt: Date.now() };
  await store.put('customers', customer);
  state.customers.push(customer);
  Object.assign(draft, { customerId: customer.id, name: customer.name });
  renderCustomers();
  return continueDraft(draft, voice);
}

async function continueDraft(draft, voice) {
  hideQuestion();
  if (!draft.amount) {
    state.mode = { name: 'askAmount', draft };
    showQuestion({ text: draft.name });
    await say(reply('howMuch'));
    return followUp(voice);
  }
  return beginPending(draft, voice);
}

async function beginPending(draft, voice) {
  const token = {};
  state.mode = { name: 'pending', draft, token };
  const delta = draft.type === 'payment' ? -draft.amount : draft.amount;
  const newBalance = Math.round((balanceOf(state.entries, draft.customerId) + delta) * 100) / 100;
  showPending(draft, newBalance);

  await say(reply(draft.type, { name: draft.name, amount: draft.amount, balance: newBalance }));
  if (state.mode.token !== token) return;

  $('#pending').classList.add('counting');
  const deadline = Date.now() + SAVE_DELAY_MS;
  let heard = null;
  if (voice) {
    const alts = await listen({ quiet: true, maxMs: SAVE_DELAY_MS, startTimeoutMs: SAVE_DELAY_MS, silenceMs: 900 });
    heard = alts?.[0]?.transcript ?? null;
  }
  if (state.mode.token !== token) return;

  if (heard) {
    $('#heard').textContent = heard;
    const p = parseText(heard);
    if (p.intent === 'no') return cancelPending();
    await commit(draft);
    // Fast shopkeepers say the next entry straight away.
    if (p.intent !== 'yes' && p.intent !== 'unknown') return handle([{ transcript: heard, confidence: 1 }], { voice: true });
    return;
  }
  await wait(deadline - Date.now());
  if (state.mode.token !== token) return;
  await commit(draft);
}

async function commit(draft) {
  if (draft.committed) return;
  draft.committed = true;
  if (state.mode.draft === draft) state.mode = { name: 'idle' };
  const entry = createEntry({
    customerId: draft.customerId, kind: draft.type, amount: draft.amount,
    items: draft.items, transcript: draft.transcript, lang: draft.lang,
  });
  await store.put('entries', entry);
  state.entries.push(entry);
  state.lastSaved = { id: entry.id, at: Date.now() };
  state.fails = 0;
  chime();
  hidePending();
  renderToday();
  renderCustomers();
  showView('today'); // the shopkeeper should see the entry they just made
}

async function saveNow() {
  const { mode } = state;
  if (mode.name !== 'pending') return;
  state.mode = { name: 'idle' };
  recognizer.abort();
  stopSpeaking();
  await commit(mode.draft);
}

async function cancelPending() {
  state.mode = { name: 'idle' };
  recognizer.abort();
  stopSpeaking();
  hidePending();
  thud();
  await say(reply('cancelled'));
}

async function cancelled() {
  state.mode = { name: 'idle' };
  hideQuestion();
  hidePending();
  thud();
  await say(reply('cancelled'));
}

/** "No" right after a save undoes that save. */
async function undoRecent() {
  if (state.lastSaved && Date.now() - state.lastSaved.at < 15000) return undoEntry(state.lastSaved.id);
  return undefined;
}

async function undoEntry(id) {
  const entry = state.entries.find((e) => e.id === id);
  if (!entry || reversedIds(state.entries).has(id)) return;
  const reversal = createReversal(entry, state.entries);
  await store.put('entries', reversal);
  state.entries.push(reversal);
  if (state.lastSaved?.id === id) state.lastSaved = null;
  thud();
  renderToday();
  renderCustomers();
  const c = customerById(entry.customerId);
  await say(reply('undone', { name: c?.name ?? '', amount: entry.amount }));
}

// ---------------------------------------------------------------- questions

async function answerBalance(p) {
  const c = p.customer ? customerById(p.customer.id) : null;
  if (!c) return say(p.spokenName ? reply('noCustomer', { name: p.spokenName }) : reply('again'));
  const balance = balanceOf(state.entries, c.id);
  let r = balance > 0 ? reply('balance', { name: c.name, balance }) : reply('settled', { name: c.name });
  if (balance > 0) {
    const last = lastPaymentAt(state.entries, c.id);
    const days = last == null ? null : daysBetween(last, Date.now());
    r = joinReplies(r, days == null ? reply('neverPaid') : days === 0 ? reply('paidToday') : reply('lastPaid', { days }));
  }
  openCustomer(c.id);
  return say(r);
}

function answerToday() {
  showView('today');
  const s = todaySummary(state.entries);
  return say(s.count ? reply('today', s) : reply('todayNone'));
}

function answerTop() {
  showView('customers');
  const top = topDues(state.entries, 3);
  if (!top.length) return say(reply('noDues'));
  const list = top.map((t) => `${customerById(t.customerId)?.name ?? ''} ${num(t.balance)}`).join(', ');
  return say(reply('top', { list }));
}

async function askRemind(voice) {
  const dues = dueList(state.entries);
  if (!dues.length) return say(reply('noDues'));
  const total = dues.reduce((s, d) => s + d.balance, 0);
  state.mode = { name: 'confirmRemind' };
  showQuestion({ text: `${dues.length} · ${inr(total)}`, yesNo: true });
  await say(reply('remindConfirm', { count: dues.length, total }));
  return followUp(voice);
}

// ---------------------------------------------------------------- assistant area

function showPending(draft, newBalance) {
  const box = $('#pending');
  fill(box, 
    h('div', { class: 'pending-main' },
      h('span', { class: `badge ${draft.type}` }, ui(draft.type)),
      h('strong', { class: 'pending-name' }, draft.name),
      h('span', { class: 'pending-amount' }, inr(draft.amount))),
    draft.amountParts.length > 1 ? h('p', { class: 'muted' }, draft.amountParts.map(num).join(' + ')) : null,
    draft.items ? h('p', { class: 'muted' }, draft.items) : null,
    h('p', { class: 'muted' }, `${ui('newTotal')}: ${inr(newBalance)}`),
    h('div', { class: 'bar' }, h('span')),
    h('div', { class: 'row' },
      h('button', { class: 'btn ghost', type: 'button', onclick: () => cancelPending() }, ui('cancel')),
      h('button', { class: 'btn', type: 'button', onclick: () => saveNow() }, ui('saveNow'))),
  );
  box.classList.remove('counting');
  box.hidden = false;
}

function hidePending() {
  const box = $('#pending');
  box.hidden = true;
  box.classList.remove('counting');
}

function showQuestion({ text = '', yesNo = false }) {
  const box = $('#question');
  const answer = (word) => handle([{ transcript: word, confidence: 1 }], { voice: false });
  fill(box, 
    text ? h('strong', {}, text) : null,
    yesNo ? h('div', { class: 'row' },
      h('button', { class: 'btn ghost', type: 'button', onclick: () => answer('no') }, ui('no')),
      h('button', { class: 'btn', type: 'button', onclick: () => answer('yes') }, ui('yes'))) : null,
  );
  box.hidden = false;
}

function hideQuestion() { $('#question').hidden = true; }

/** Second failure: show what was heard, mark what was understood, let them fix it. */
function showFix(text, p) {
  const form = $('#fix');
  const marks = new Map();
  if (p.spans?.name) for (let i = p.spans.name[0]; i <= p.spans.name[1]; i++) marks.set(i, 'ok');
  for (const [a, b] of p.spans?.amount ?? []) for (let i = a; i <= b; i++) marks.set(i, 'ok');
  const input = h('input', { id: 'fix-input', type: 'text', value: text, autocomplete: 'off', 'aria-label': ui('heard') });
  fill(form, 
    h('p', { class: 'tokens' }, (p.tokens ?? []).map((t, i) => h('span', { class: marks.get(i) ?? 'unclear' }, t))),
    (p.missing ?? ['amount']).map((m) => h('p', { class: 'missing' }, ui(m === 'amount' ? 'amountMissing' : 'customerMissing'))),
    h('p', { class: 'muted' }, ui('fixHint')),
    h('div', { class: 'row' }, input, h('button', { class: 'btn', type: 'submit' }, ui('ok'))),
  );
  form.hidden = false;
  input.focus();
}

function hideFix() { $('#fix').hidden = true; }

function showTypebox(show) {
  $('#typebox').hidden = !show;
  if (show) $('#type-input').focus();
}

// ---------------------------------------------------------------- screens

function showView(view) {
  state.view = view;
  for (const v of ['today', 'customers']) {
    $(`#view-${v}`).hidden = v !== view;
    $(`#tab-${v}`).setAttribute('aria-selected', String(v === view));
  }
}

function renderToday() {
  const s = todaySummary(state.entries);
  $('#today-summary').replaceChildren(
    h('span', {}, ui('todayTotal')),
    h('strong', {}, inr(s.total)),
    h('span', { class: 'muted' }, `${s.count} ${ui('people')}`),
  );
  const from = startOfDay(Date.now());
  const reversed = reversedIds(state.entries);
  const today = state.entries
    .filter((e) => e.at >= from && e.kind !== 'reversal')
    .sort((a, b) => b.at - a.at);
  const list = $('#today-list');
  if (!today.length) { list.replaceChildren(h('li', { class: 'empty' }, ui('noEntries'))); return; }
  list.replaceChildren(...today.map((e) => entryRow(e, reversed.has(e.id), true)));
}

function entryRow(e, isReversed, withName) {
  const c = customerById(e.customerId);
  return h('li', { class: `entry ${isReversed ? 'reversed' : ''}` },
    h('div', { class: 'entry-top' },
      h('span', { class: 'when' }, withName ? time(e.at) : `${date(e.at)} ${time(e.at)}`),
      withName ? h('strong', {}, c?.name ?? '?') : null,
      h('span', { class: `badge ${e.kind}` }, e.kind === 'reversal' ? ui('reversed') : ui(e.kind)),
      h('span', { class: 'amount' }, `${e.kind === 'payment' || e.kind === 'reversal' && e.delta < 0 ? '−' : '+'}${inr(e.amount)}`)),
    e.items ? h('p', { class: 'muted' }, e.items) : null,
    isReversed ? h('p', { class: 'muted' }, ui('reversed'))
      : e.kind !== 'reversal' && withName ? h('button', { class: 'link', type: 'button', onclick: () => undoEntry(e.id) }, ui('undo')) : null,
  );
}

function renderCustomers() {
  const q = $('#search').value.trim().toLowerCase();
  const bal = balances(state.entries);
  const rows = state.customers
    .filter((c) => !q || c.name.toLowerCase().includes(q) || nameSimilarity(q, c.name) >= 0.75)
    .sort((a, b) => (bal.get(b.id) ?? 0) - (bal.get(a.id) ?? 0));
  $('#customer-list').replaceChildren(...rows.map((c) => h('li', {},
    h('button', { class: 'customer', type: 'button', onclick: () => openCustomer(c.id) },
      h('span', { class: 'avatar', 'aria-hidden': 'true' }, [...c.name][0] ?? '?'),
      h('span', { class: 'cname' }, c.name, h('small', {}, LANGS[c.lang]?.label ?? '')),
      h('span', { class: (bal.get(c.id) ?? 0) > 0 ? 'owes' : 'clear' }, inr(bal.get(c.id) ?? 0))))));
}

function openCustomer(id) {
  const c = customerById(id);
  if (!c) return;
  const dlg = $('#customer-dialog');
  const balance = balanceOf(state.entries, id);
  const reversed = reversedIds(state.entries);
  const history = state.entries.filter((e) => e.customerId === id).sort((a, b) => b.at - a.at);

  const phone = h('input', { type: 'tel', inputmode: 'numeric', maxlength: '13', value: c.phone, autocomplete: 'off' });
  phone.addEventListener('change', async () => {
    c.phone = phone.value.replace(/[^\d+]/g, '');
    await store.put('customers', c);
  });
  const lang = h('select', {}, Object.entries(LANGS).map(([k, v]) => h('option', { value: k, selected: k === c.lang }, v.label)));
  lang.addEventListener('change', async () => { c.lang = lang.value; await store.put('customers', c); renderCustomers(); });

  dlg.replaceChildren(h('div', { class: 'sheet' },
    h('header', { class: 'sheet-head' },
      h('h2', {}, c.name),
      h('button', { class: 'btn ghost', type: 'button', onclick: () => dlg.close() }, ui('close'))),
    h('p', { class: 'big' }, `${ui('owes')}: `, h('strong', {}, inr(balance))),
    h('label', {}, ui('phone'), phone),
    h('label', {}, ui('customerLang'), lang),
    balance > 0 ? h('button', { class: 'btn wide', type: 'button', onclick: () => sendReminder(c, balance) }, ui('sendReminders')) : null,
    h('h3', {}, ui('history')),
    history.length
      ? h('ol', { class: 'entries' }, history.map((e) => entryRow(e, reversed.has(e.id), false)))
      : h('p', { class: 'muted' }, ui('noHistory')),
  ));
  if (!dlg.open) dlg.showModal();
}

function sendReminder(c, balance) {
  const { shopName, upiId } = state.settings;
  const upi = upiLink({ upiId, shopName, amount: balance, note: `Khata ${c.name}` });
  const text = reminderMessage({ lang: c.lang, name: c.name, shopName, balance, upi });
  window.open(whatsappLink(c.phone, text), '_blank', 'noopener');
  state.sentReminders.add(c.id);
}

function openReminders() {
  state.mode = { name: 'idle' };
  hideQuestion();
  const dlg = $('#remind-dialog');
  const render = () => {
    const dues = dueList(state.entries);
    dlg.replaceChildren(h('div', { class: 'sheet' },
      h('header', { class: 'sheet-head' },
        h('h2', {}, ui('sendReminders')),
        h('button', { class: 'btn ghost', type: 'button', onclick: () => dlg.close() }, ui('close'))),
      state.settings.upiId ? null : h('p', { class: 'hint' }, ui('upiHint')),
      h('ul', { class: 'remind-list' }, dues.map(({ customerId, balance }) => {
        const c = customerById(customerId);
        const sent = state.sentReminders.has(customerId);
        return h('li', {},
          h('span', { class: 'cname' }, c.name, h('small', {}, LANGS[c.lang]?.label ?? '')),
          h('span', { class: 'owes' }, inr(balance)),
          h('button', {
            class: `btn ${sent ? 'ghost' : ''}`, type: 'button',
            onclick: () => { sendReminder(c, balance); render(); },
          }, sent ? ui('sent') : ui('send')));
      })),
    ));
  };
  render();
  if (!dlg.open) dlg.showModal();
  return say(reply('remindOpen'));
}

function openSettings() {
  const dlg = $('#settings-dialog');
  const s = state.settings;
  const shop = h('input', { type: 'text', value: s.shopName, maxlength: '60', autocomplete: 'off' });
  const upi = h('input', { type: 'text', value: s.upiId, maxlength: '60', placeholder: 'shopname@okbank', autocomplete: 'off', pattern: '[A-Za-z0-9._\\-]{2,}@[A-Za-z]{2,}' });
  const voiceOn = h('input', { type: 'checkbox', checked: s.speak });
  const form = h('form', { class: 'sheet', method: 'dialog' },
    h('header', { class: 'sheet-head' }, h('h2', {}, ui('settings'))),
    h('label', {}, ui('shopName'), shop),
    h('label', {}, ui('upiId'), upi),
    h('label', { class: 'check' }, voiceOn, ui('speakReplies')),
    h('div', { class: 'row' },
      h('button', { class: 'btn ghost', type: 'button', onclick: exportData }, ui('exportData')),
      h('button', { class: 'btn ghost danger', type: 'button', onclick: resetDemo }, ui('resetDemo'))),
    h('div', { class: 'row end' }, h('button', { class: 'btn', type: 'submit' }, ui('save'))),
  );
  form.addEventListener('submit', async (ev) => {
    if (!upi.checkValidity()) { ev.preventDefault(); upi.reportValidity(); return; }
    Object.assign(s, { shopName: shop.value.trim() || s.shopName, upiId: upi.value.trim(), speak: voiceOn.checked });
    await store.setMeta('settings', s);
    renderAll();
  });
  dlg.replaceChildren(form);
  dlg.showModal();
}

function exportData() {
  const blob = new Blob([JSON.stringify({
    exportedAt: new Date().toISOString(),
    settings: state.settings, customers: state.customers, entries: state.entries,
  }, null, 2)], { type: 'application/json' });
  const a = h('a', { href: URL.createObjectURL(blob), download: `voice-khata-${new Date().toISOString().slice(0, 10)}.json` });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

async function resetDemo() {
  if (!window.confirm(ui('confirmReset'))) return;
  await store.clear();
  await store.setMeta('settings', state.settings);
  await loadDemo();
  $('#settings-dialog').close();
  renderAll();
}

function renderChips() {
  $('#lang-chips').replaceChildren(...Object.entries(LANGS).map(([k, v]) => h('button', {
    type: 'button', role: 'radio', class: 'chip', 'aria-checked': String(k === state.settings.lang),
    onclick: async () => {
      state.settings.lang = k;
      state.replyLang = null;
      await store.setMeta('settings', state.settings);
      renderAll();
    },
  }, v.label)));
}

function renderAll() {
  document.documentElement.lang = state.settings.lang;
  $('#shop-name').textContent = state.settings.shopName;
  $('#tab-today').textContent = ui('today');
  $('#tab-customers').textContent = ui('customers');
  $('#search').placeholder = ui('search');
  $('#type-toggle').textContent = ui('typeInstead');
  $('#type-input').placeholder = ui('typeHere');
  $('#type-submit').textContent = ui('ok');
  $('#settings-btn').setAttribute('aria-label', ui('settings'));
  $('#mic').setAttribute('aria-label', ui('tapToSpeak'));
  $('#offline-badge').textContent = ui('offline');
  $('#offline-badge').hidden = navigator.onLine;
  setListening(recognizer.listening);
  renderChips();
  renderToday();
  renderCustomers();
}

// ---------------------------------------------------------------- start

async function loadDemo() {
  const { customers, entries } = seedData();
  await store.putMany('customers', customers);
  await store.putMany('entries', entries);
  await store.setMeta('seeded', true);
  state.customers = customers;
  state.entries = entries;
}

function bind() {
  $('#mic').addEventListener('click', onMic);
  $('#settings-btn').addEventListener('click', openSettings);
  $('#tab-today').addEventListener('click', () => showView('today'));
  $('#tab-customers').addEventListener('click', () => showView('customers'));
  $('#search').addEventListener('input', renderCustomers);
  $('#type-toggle').addEventListener('click', () => showTypebox($('#typebox').hidden));
  $('#typebox').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const text = $('#type-input').value.trim();
    if (!text) return;
    $('#type-input').value = '';
    handle([{ transcript: text, confidence: 1 }], { voice: false });
  });
  $('#fix').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const text = $('#fix-input')?.value.trim();
    if (text) handle([{ transcript: text, confidence: 1 }], { voice: false });
  });
  // Space bar works as the mic button on a laptop (handy for demos).
  document.addEventListener('keydown', (ev) => {
    if (ev.code !== 'Space' || ev.repeat) return;
    if (ev.target.closest('input, textarea, select, button, dialog[open]')) return;
    ev.preventDefault();
    onMic();
  });
  const online = () => { $('#offline-badge').hidden = navigator.onLine; };
  window.addEventListener('online', online);
  window.addEventListener('offline', online);
}

async function init() {
  store = await openStore();
  const saved = await store.getMeta('settings');
  if (saved) Object.assign(state.settings, saved);
  state.customers = await store.all('customers');
  state.entries = await store.all('entries');
  if (!state.customers.length && !(await store.getMeta('seeded'))) await loadDemo();
  bind();
  renderAll();
  if (!recognizer.supported) showTypebox(true);
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
}

init().catch((err) => {
  console.error(err);
  document.body.prepend(h('p', { class: 'fatal' }, 'Voice Khata could not start: ', String(err.message ?? err)));
});
