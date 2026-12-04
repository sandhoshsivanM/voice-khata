import { test } from 'node:test';
import assert from 'node:assert/strict';
import { finishTurn, isRetry, noteHeard, startTurn, summarize, TURN_IDLE_MS } from '../app/js/fieldlog.js';

const t0 = Date.UTC(2026, 11, 6, 5, 0, 0);

function turn({ input = 'voice', lang = 'ta', heard = ['murugan 180'], retries = 0, fixed = false }, outcome, extra = {}) {
  const t = startTurn({ input, lang, at: t0 });
  for (const h of heard) noteHeard(t, h, t0 + 1000);
  t.retries = retries;
  t.fixed = fixed;
  return finishTurn(t, outcome, { intent: 'entry', at: t0 + 5000, ...extra });
}

test('a finished turn records what was heard, how long it took and how it ended', () => {
  const item = turn({ heard: ['murgan', 'murugan 180'], retries: 1 }, 'saved', { amount: 180 });
  assert.equal(item.ms, 5000);
  assert.deepEqual(item.heard, ['murgan', 'murugan 180']);
  assert.equal(item.outcome, 'saved');
  assert.equal(item.retries, 1);
  assert.equal(item.undone, false);
  assert.throws(() => finishTurn(startTurn({ input: 'voice', lang: 'ta' }), 'maybe'));
});

test('a mic tap soon after "say again" continues the turn; later, or with no retry, it does not', () => {
  const t = startTurn({ input: 'voice', lang: 'ta', at: t0 });
  assert.equal(isRetry(t, t0 + 1000), false);
  t.retries = 1;
  assert.equal(isRetry(t, t0 + 1000), true);
  assert.equal(isRetry(t, t0 + TURN_IDLE_MS + 1), false);
});

test('summary separates first-time saves from corrected, cancelled and failed turns', () => {
  const undone = turn({}, 'saved');
  undone.undone = true;
  const log = [
    turn({}, 'saved'),
    turn({ lang: 'hi' }, 'saved'),
    turn({ retries: 1 }, 'saved'),
    turn({ fixed: true }, 'saved'),
    undone,
    turn({}, 'cancelled'),
    turn({ retries: 2 }, 'failed'),
    turn({}, 'question', { intent: 'balance' }),
    turn({ input: 'typed' }, 'saved'),
  ];
  const s = summarize(log);
  assert.equal(s.turns, 8);
  assert.equal(s.typed, 1);
  assert.equal(s.entryTurns, 7);
  assert.equal(s.saved, 4);
  assert.equal(s.firstTime, 2);
  assert.equal(s.firstTimePct, 29);
  assert.equal(s.corrected, 3);
  assert.equal(s.cancelled, 1);
  assert.equal(s.failed, 1);
  assert.equal(s.questions, 1);
  assert.equal(s.medianSaveMs, 5000);
  assert.deepEqual(s.byLang.hi, { turns: 1, firstTime: 1 });
  assert.deepEqual(s.byLang.ta, { turns: 6, firstTime: 1 });
});

test('an empty log summarises to zeros, not NaN', () => {
  const s = summarize([]);
  assert.equal(s.firstTimePct, 0);
  assert.equal(s.medianSaveMs, null);
});
