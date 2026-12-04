// Field-test log: an opt-in, on-device record of how each spoken turn went,
// so a test with real shopkeepers produces real numbers instead of estimates.
//
// A "turn" is one thing the shopkeeper wanted to do (add an entry, ask a
// balance). It can span several utterances: "say again", a follow-up
// question, or a typed fix. Nothing here leaves the phone; the shopkeeper
// exports the log by hand.

/** A turn left open this long with nothing happening counts as given up. */
export const TURN_IDLE_MS = 20_000;

export const OUTCOMES = ['saved', 'cancelled', 'question', 'failed'];

export function startTurn({ input, lang, at = Date.now() }) {
  return { startedAt: at, lastAt: at, input, lang, heard: [], retries: 0, fixed: false };
}

export function noteHeard(turn, transcript, at = Date.now()) {
  turn.heard.push(transcript);
  turn.lastAt = at;
}

/** True when a new mic tap should continue this turn (a retry), not start a new one. */
export function isRetry(turn, at = Date.now()) {
  return turn.retries > 0 && at - turn.lastAt < TURN_IDLE_MS;
}

/** Close a turn and return the log item to store. */
export function finishTurn(turn, outcome, { intent = null, amount = null, newCustomer = false, entryId = null, at = Date.now() } = {}) {
  if (!OUTCOMES.includes(outcome)) throw new Error(`unknown outcome ${outcome}`);
  return {
    id: `${turn.startedAt.toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    at: turn.startedAt,
    ms: at - turn.startedAt,
    input: turn.input,
    lang: turn.lang,
    heard: turn.heard.slice(0, 10),
    outcome,
    intent,
    amount,
    newCustomer,
    entryId,
    retries: turn.retries,
    fixed: turn.fixed,
    undone: false,
  };
}

const median = (xs) => {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
};

const pct = (n, d) => (d ? Math.round((n / d) * 100) : 0);

/**
 * The numbers for the accuracy panel and the pitch. "First time" means saved
 * from the first hearing, with no "say again", no typed fix and no undo.
 */
export function summarize(log) {
  const voice = log.filter((t) => t.input === 'voice');
  const entries = voice.filter((t) => t.intent === 'entry' || t.outcome === 'saved' || t.outcome === 'failed');
  const saved = entries.filter((t) => t.outcome === 'saved' && !t.undone);
  const firstTime = saved.filter((t) => t.retries === 0 && !t.fixed);
  const corrected = entries.filter((t) => t.undone || t.fixed || (t.outcome === 'saved' && t.retries > 0));
  const byLang = {};
  for (const t of entries) {
    const b = (byLang[t.lang] ??= { turns: 0, firstTime: 0 });
    b.turns += 1;
    if (t.outcome === 'saved' && !t.undone && t.retries === 0 && !t.fixed) b.firstTime += 1;
  }
  return {
    turns: voice.length,
    typed: log.length - voice.length,
    entryTurns: entries.length,
    saved: saved.length,
    firstTime: firstTime.length,
    firstTimePct: pct(firstTime.length, entries.length),
    corrected: corrected.length,
    cancelled: entries.filter((t) => t.outcome === 'cancelled').length,
    failed: entries.filter((t) => t.outcome === 'failed').length,
    questions: voice.filter((t) => t.outcome === 'question').length,
    medianSaveMs: median(saved.map((t) => t.ms)),
    byLang,
  };
}
