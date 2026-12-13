// WebAudio synth: no audio files, every sound is oscillators + filtered noise.
// Cast whoosh, bobber plip, reel clicks, splash, dawn birds, rain patter.
// Starts only after the first user interaction (browser autoplay rules).

let ctx = null;
let master = null;
let rainNode = null;
export let muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

function tone(freq, dur, type = 'sine', vol = 0.3, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  osc.connect(g); g.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noise(dur, filterFreq, vol = 0.3, delay = 0, type = 'lowpass') {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = filterFreq;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t0);
}

export const sfx = {
  cast()   { noise(0.35, 1800, 0.18, 0, 'bandpass'); },
  plip()   { tone(620, 0.16, 'sine', 0.25, 240); noise(0.12, 900, 0.12); },
  bite()   { tone(880, 0.09, 'square', 0.12); tone(1174, 0.12, 'square', 0.12, null, 0.09); },
  reel()   { tone(1900, 0.03, 'square', 0.05); },
  splash() { noise(0.45, 700, 0.4); tone(320, 0.3, 'sine', 0.2, 120); },
  snap()   { noise(0.08, 3200, 0.35, 0, 'highpass'); tone(1400, 0.2, 'sawtooth', 0.12, 300); },
  coin()   { tone(1318, 0.09, 'square', 0.1); tone(1760, 0.16, 'square', 0.1, null, 0.08); },
  quest()  { [784, 988, 1174, 1568].forEach((f, i) => tone(f, 0.18, 'triangle', 0.2, null, i * 0.1)); },
  bird()   { const f = 2400 + Math.random() * 900; tone(f, 0.14, 'sine', 0.06, f * 1.35); tone(f * 1.2, 0.11, 'sine', 0.05, f * 0.9, 0.17); },
  ui()     { tone(740, 0.06, 'triangle', 0.12); },
};

// Looping rain patter while it rains; started/stopped by the main loop.
export function setRain(on, intensity = 0.5) {
  if (!ctx) return;
  if (on && !rainNode) {
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1400;
    const g = ctx.createGain(); g.gain.value = 0.05 + intensity * 0.07;
    src.connect(f); f.connect(g); g.connect(master);
    src.start();
    rainNode = { src, g };
  } else if (!on && rainNode) {
    try { rainNode.src.stop(); } catch { /* already stopped */ }
    rainNode = null;
  }
}
