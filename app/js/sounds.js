// Short sounds so the shopkeeper knows what happened without looking.

let ctx = null;
const audio = () => {
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return null;
  ctx ??= new AC();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
};

function tone(freq, startIn, duration, volume = 0.15) {
  const ac = audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'sine';
  osc.frequency.value = freq;
  const t = ac.currentTime + startIn;
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(volume, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(gain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + duration + 0.02);
}

/** Listening started. */
export const beep = () => tone(880, 0, 0.12);
/** Entry saved. */
export const chime = () => { tone(660, 0, 0.18, 0.12); tone(990, 0.12, 0.25, 0.12); };
/** Cancelled or not understood. */
export const thud = () => tone(220, 0, 0.2, 0.12);
