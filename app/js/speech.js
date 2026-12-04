// Speech in and out, behind one small interface so a better provider (an
// on-device Indic model, for example) can replace the browser's later.
//
// Prototype provider: the browser's Web Speech API. No keys are needed. In
// Chrome, recognition sends audio to Google's servers and needs a network
// connection; the ledger itself never leaves the device.

import { LANGS } from './i18n.js';

const SR = globalThis.SpeechRecognition || globalThis.webkitSpeechRecognition;
// Chrome on Android repeats results in continuous mode, so let it end on its own there.
const ANDROID = /Android/i.test(globalThis.navigator?.userAgent ?? '');
// Firefox may expose SpeechRecognition but has no working speech service behind
// it, so every attempt fails with a misleading "not allowed". Treat it as unsupported.
const FIREFOX = /Firefox\//.test(globalThis.navigator?.userAgent ?? '');

export function createRecognizer() {
  let active = null;

  return {
    supported: Boolean(SR) && !FIREFOX,
    get listening() { return active !== null; },
    stop() { active?.stop(); },
    abort() { active?.abort(); },

    /**
     * Push-to-talk listen. Stops after `silenceMs` without new words, after
     * `startTimeoutMs` if nobody speaks, and after `maxMs` in any case.
     * Resolves { alternatives: [{ transcript, confidence }], error }.
     */
    listen({ lang = 'ta', maxMs = 10000, silenceMs = 1500, startTimeoutMs = 6000, onInterim } = {}) {
      if (!SR || FIREFOX) return Promise.resolve({ alternatives: [], error: 'not-supported' });
      active?.abort();

      return new Promise((resolve) => {
        const rec = new SR();
        rec.lang = LANGS[lang]?.speech ?? lang;
        rec.interimResults = true;
        rec.maxAlternatives = 3;
        rec.continuous = !ANDROID;

        const finals = [];
        let interim = '';
        let error = null;
        let heard = false;
        let silenceTimer = null;

        const startTimer = setTimeout(() => { if (!heard) rec.stop(); }, startTimeoutMs);
        const maxTimer = setTimeout(() => rec.stop(), maxMs);

        rec.onresult = (ev) => {
          heard = true;
          interim = '';
          for (let i = ev.resultIndex; i < ev.results.length; i++) {
            const r = ev.results[i];
            if (r.isFinal) finals[i] = Array.from(r, (a) => ({ transcript: a.transcript.trim(), confidence: a.confidence }));
            else interim += r[0].transcript;
          }
          onInterim?.([...finals.filter(Boolean).map((f) => f[0].transcript), interim].join(' ').trim());
          clearTimeout(silenceTimer);
          silenceTimer = setTimeout(() => rec.stop(), silenceMs);
        };
        rec.onerror = (ev) => { error = ev.error; };
        rec.onend = () => {
          clearTimeout(startTimer);
          clearTimeout(maxTimer);
          clearTimeout(silenceTimer);
          active = null;

          const segments = finals.filter(Boolean);
          if (!segments.length && interim.trim()) segments.push([{ transcript: interim.trim(), confidence: 0 }]);
          const width = Math.max(0, ...segments.map((s) => s.length));
          const seen = new Set();
          const alternatives = [];
          for (let k = 0; k < width; k++) {
            const pick = segments.map((s) => s[k] ?? s[0]);
            const transcript = pick.map((p) => p.transcript).join(' ').trim();
            if (!transcript || seen.has(transcript)) continue;
            seen.add(transcript);
            alternatives.push({ transcript, confidence: Math.min(...pick.map((p) => p.confidence || 0)) });
          }
          resolve({ alternatives, error: alternatives.length ? null : (error ?? 'no-speech') });
        };

        active = { stop: () => rec.stop(), abort: () => rec.abort() };
        try {
          rec.start();
        } catch {
          active = null;
          clearTimeout(startTimer);
          clearTimeout(maxTimer);
          resolve({ alternatives: [], error: 'start-failed' });
        }
      });
    },
  };
}

// ---------------------------------------------------------------- speaking

const synth = globalThis.speechSynthesis;
let voices = [];
const loadVoices = () => { voices = synth?.getVoices() ?? []; };
if (synth) {
  loadVoices();
  synth.addEventListener?.('voiceschanged', loadVoices);
}

function voiceFor(lang) {
  const tag = LANGS[lang].speech.toLowerCase();
  return voices.find((v) => v.lang.replace('_', '-').toLowerCase() === tag)
    ?? voices.find((v) => v.lang.toLowerCase().startsWith(`${lang}-`))
    ?? null;
}

/**
 * Speak one of a reply's languages. If the phone has no voice for that
 * language, fall back to the English line rather than staying silent.
 * Resolves when speaking ends (or after a safety timeout).
 */
export function speak(replyObj, lang) {
  if (!synth) return Promise.resolve();
  let use = lang;
  let voice = voiceFor(use);
  if (voices.length && !voice && use !== 'en') { use = 'en'; voice = voiceFor('en'); }
  const text = replyObj[use];

  return new Promise((resolve) => {
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = LANGS[use].speech;
    if (voice) u.voice = voice;
    u.rate = 1;
    const finish = () => { clearTimeout(safety); resolve(); };
    const safety = setTimeout(finish, 1500 + text.length * 90);
    u.onend = finish;
    u.onerror = finish;
    synth.speak(u);
  });
}

export const stopSpeaking = () => synth?.cancel();
