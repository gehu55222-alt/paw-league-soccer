// Every sound is synthesised with WebAudio: whistle, kick thump, post ping,
// a crowd that swells when the ball crosses the line, and a soft terrace
// murmur under play. No audio files, nothing fetched.

let ctx = null;
let master = null;
let crowdGain = null;
let muted = false;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startCrowdBed();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function isMuted() {
  return muted;
}

function noiseBuffer(seconds) {
  const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

// Looping filtered noise at low volume: the terrace breathing.
function startCrowdBed() {
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(3);
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 520;
  filter.Q.value = 0.45;
  crowdGain = ctx.createGain();
  crowdGain.gain.value = 0.035;
  source.connect(filter).connect(crowdGain).connect(master);
  source.start();
}

// The crowd leans in as an attack builds, then settles again.
export function setCrowdExcitement(level) {
  if (!ctx || !crowdGain) return;
  const target = 0.035 + Math.min(1, Math.max(0, level)) * 0.11;
  crowdGain.gain.setTargetAtTime(target, ctx.currentTime, 0.35);
}

function tone(freqFrom, freqTo, seconds, type, volume) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const now = ctx.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), now + seconds);
  gain.gain.setValueAtTime(volume, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  osc.connect(gain).connect(master);
  osc.start(now);
  osc.stop(now + seconds + 0.02);
}

export function kickSound(power) {
  tone(150 + power * 60, 55, 0.13, 'sine', 0.35 + power * 0.4);
}

export function bounceSound() {
  tone(210, 120, 0.07, 'triangle', 0.12);
}

export function postSound() {
  tone(1240, 1180, 0.5, 'triangle', 0.22);
  tone(1860, 1750, 0.32, 'sine', 0.1);
}

export function whistleSound(blasts) {
  if (!ctx) return;
  for (let i = 0; i < blasts; i++) {
    const start = ctx.currentTime + i * 0.24;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = 2350;
    lfo.frequency.value = 38;
    lfoGain.gain.value = 260;
    lfo.connect(lfoGain).connect(osc.frequency);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.09, start + 0.02);
    gain.gain.setValueAtTime(0.09, start + 0.15);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.19);
    osc.connect(gain).connect(master);
    osc.start(start);
    lfo.start(start);
    osc.stop(start + 0.22);
    lfo.stop(start + 0.22);
  }
}

// A goal: filtered noise bursting upward with a few happy voices on top.
export function cheerSound(big) {
  if (!ctx) return;
  const now = ctx.currentTime;
  const source = ctx.createBufferSource();
  source.buffer = noiseBuffer(2.4);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 0.6;
  filter.frequency.setValueAtTime(700, now);
  filter.frequency.exponentialRampToValueAtTime(1500, now + 0.35);
  filter.frequency.exponentialRampToValueAtTime(800, now + 2.2);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(big ? 0.5 : 0.32, now + 0.18);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.3);
  source.connect(filter).connect(gain).connect(master);
  source.start(now);
  const notes = [523, 659, 784, 1046];
  notes.forEach((freq, i) => {
    setTimeout(() => tone(freq, freq, 0.34, 'triangle', 0.11), i * 110);
  });
}

export function uiClick() {
  tone(660, 880, 0.07, 'triangle', 0.12);
}
