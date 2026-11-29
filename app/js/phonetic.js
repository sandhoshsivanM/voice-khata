// Compare names by how they sound, across Tamil script, Devanagari and Latin.
// The transliteration is deliberately rough: it only has to put two spellings
// of the same spoken name close together, not produce correct romanisation.

const TA_CONS = {
  'க': 'k', 'ங': 'ng', 'ச': 's', 'ஞ': 'nj', 'ட': 'd', 'ண': 'n', 'த': 'th', 'ந': 'n',
  'ப': 'p', 'ம': 'm', 'ய': 'y', 'ர': 'r', 'ல': 'l', 'வ': 'v', 'ழ': 'zh', 'ள': 'l',
  'ற': 'r', 'ன': 'n', 'ஜ': 'j', 'ஷ': 'sh', 'ஸ': 's', 'ஹ': 'h',
};
const TA_VOWELS = {
  'அ': 'a', 'ஆ': 'aa', 'இ': 'i', 'ஈ': 'ii', 'உ': 'u', 'ஊ': 'uu',
  'எ': 'e', 'ஏ': 'ee', 'ஐ': 'ai', 'ஒ': 'o', 'ஓ': 'oo', 'ஔ': 'au',
};
const TA_SIGNS = {
  'ா': 'aa', 'ி': 'i', 'ீ': 'ii', 'ு': 'u', 'ூ': 'uu', 'ெ': 'e',
  'ே': 'ee', 'ை': 'ai', 'ொ': 'o', 'ோ': 'oo', 'ௌ': 'au',
};

const HI_CONS = {
  'क': 'k', 'ख': 'kh', 'ग': 'g', 'घ': 'gh', 'ङ': 'n', 'च': 'ch', 'छ': 'chh', 'ज': 'j',
  'झ': 'jh', 'ञ': 'n', 'ट': 't', 'ठ': 'th', 'ड': 'd', 'ढ': 'dh', 'ण': 'n', 'त': 't',
  'थ': 'th', 'द': 'd', 'ध': 'dh', 'न': 'n', 'प': 'p', 'फ': 'ph', 'ब': 'b', 'भ': 'bh',
  'म': 'm', 'य': 'y', 'र': 'r', 'ल': 'l', 'व': 'v', 'श': 'sh', 'ष': 'sh', 'स': 's', 'ह': 'h',
};
const HI_VOWELS = {
  'अ': 'a', 'आ': 'aa', 'इ': 'i', 'ई': 'ii', 'उ': 'u', 'ऊ': 'uu', 'ए': 'e', 'ऐ': 'ai',
  'ओ': 'o', 'औ': 'au', 'ऋ': 'ri',
};
const HI_SIGNS = {
  'ा': 'aa', 'ि': 'i', 'ी': 'ii', 'ु': 'u', 'ू': 'uu', 'े': 'e', 'ै': 'ai',
  'ो': 'o', 'ौ': 'au', 'ृ': 'ri',
};
const VIRAMAS = new Set(['்', '्']);
const NUKTA = '़';
const HI_NASAL = { 'ं': 'n', 'ँ': 'n', 'ः': 'h' };

/** Rough Tamil/Devanagari -> Latin. Latin text passes through unchanged. */
export function transliterate(text) {
  let out = '';
  let inherent = false; // the last thing written was a consonant plus its implied 'a'
  let hindi = false; // that consonant was Devanagari (Hindi drops a word-final 'a')

  const dropInherent = () => { if (inherent) out = out.slice(0, -1); inherent = false; };

  for (const ch of String(text).normalize('NFC')) {
    const cons = TA_CONS[ch] ?? HI_CONS[ch];
    if (cons) { out += cons + 'a'; inherent = true; hindi = ch in HI_CONS; continue; }

    const sign = TA_SIGNS[ch] ?? HI_SIGNS[ch];
    if (sign) { dropInherent(); out += sign; continue; }

    if (VIRAMAS.has(ch)) { dropInherent(); continue; }
    if (ch === NUKTA) continue;
    if (HI_NASAL[ch]) { out += HI_NASAL[ch]; inherent = false; continue; }

    const vowel = TA_VOWELS[ch] ?? HI_VOWELS[ch];
    if (vowel) { out += vowel; inherent = false; continue; }

    // Anything else ends the word: apply Hindi schwa deletion, then copy it.
    if (inherent && hindi) dropInherent();
    inherent = false;
    out += ch;
  }
  if (inherent && hindi) dropInherent();
  return out;
}

// Order matters: digraphs first, then single letters.
const SOUND_RULES = [
  [/zh/g, 'l'], [/sh/g, 's'], [/ch/g, 's'], [/th/g, 't'], [/dh/g, 'd'], [/ph/g, 'p'],
  [/bh/g, 'b'], [/kh/g, 'k'], [/gh/g, 'g'], [/jh/g, 'j'], [/ng/g, 'n'], [/nj/g, 'n'],
  [/w/g, 'v'], [/q/g, 'k'], [/f/g, 'p'], [/z/g, 's'], [/x/g, 'ks'], [/c/g, 'k'],
  // Tamil script does not mark voicing, so k/g, t/d, p/b, s/j sound alike to it.
  [/j/g, 's'], [/g/g, 'k'], [/d/g, 't'], [/b/g, 'p'],
  [/ee|ii/g, 'i'], [/oo|uu/g, 'u'], [/aa/g, 'a'],
];

/** A short key that two spellings of the same spoken name tend to share. */
export function phoneticKey(word) {
  let s = transliterate(String(word).toLowerCase()).toLowerCase().replace(/[^a-z]/g, '');
  for (const [re, to] of SOUND_RULES) s = s.replace(re, to);
  s = s.replace(/(.)\1+/g, '$1');
  // Spoken names often gain or lose a final vowel ("Muruga", "Ramesh-u").
  if (s.length > 3) s = s.replace(/[aeiou]+$/, '');
  return s;
}

export function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[b.length];
}

/** 0..1 similarity of how two names sound. */
export function nameSimilarity(a, b) {
  const ka = phoneticKey(a);
  const kb = phoneticKey(b);
  if (ka.length < 3 || kb.length < 3) return ka && ka === kb ? 1 : 0;
  if (ka === kb) return 1;
  let score = 1 - levenshtein(ka, kb) / Math.max(ka.length, kb.length);
  const [short, long] = ka.length <= kb.length ? [ka, kb] : [kb, ka];
  if (short.length >= 4 && long.startsWith(short)) score = Math.max(score, 0.85);
  return score;
}
