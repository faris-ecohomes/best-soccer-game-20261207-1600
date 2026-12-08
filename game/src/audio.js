// audio.js — every sound is synthesized with WebAudio: no audio files,
// no network, nothing to load. A whistle, a kick thump, a crowd cheer
// (filtered noise) and a goal horn, all built from oscillators and noise.

export function createAudio() {
  return {
    ctx: null,
    master: null,
    muted: false,
  };
}

function ensureCtx(audio) {
  if (audio.ctx) {
    if (audio.ctx.state === 'suspended') audio.ctx.resume();
    return audio.ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  audio.ctx = new AC();
  audio.master = audio.ctx.createGain();
  audio.master.gain.value = 0.5;
  audio.master.connect(audio.ctx.destination);
  return audio.ctx;
}

function noiseBuffer(ctx, seconds) {
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

export function unlockAudio(audio) {
  ensureCtx(audio);
}

export function playKick(audio, hard) {
  const ctx = ensureCtx(audio);
  if (!ctx || audio.muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(hard ? 170 : 120, t);
  osc.frequency.exponentialRampToValueAtTime(45, t + 0.12);
  gain.gain.setValueAtTime(hard ? 0.5 : 0.28, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
  osc.connect(gain).connect(audio.master);
  osc.start(t);
  osc.stop(t + 0.16);
}

export function playWhistle(audio, long) {
  const ctx = ensureCtx(audio);
  if (!ctx || audio.muted) return;
  const t = ctx.currentTime;
  const dur = long ? 0.9 : 0.32;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(2350, t);
  osc.frequency.setValueAtTime(2350, t + dur * 0.55);
  osc.frequency.setValueAtTime(2900, t + dur * 0.56);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.12, t + 0.02);
  gain.gain.setValueAtTime(0.12, t + dur - 0.05);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain).connect(audio.master);
  osc.start(t);
  osc.stop(t + dur + 0.05);
}

export function playCheer(audio) {
  const ctx = ensureCtx(audio);
  if (!ctx || audio.muted) return;
  const t = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx, 2.2);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 900;
  filter.Q.value = 0.6;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(0.5, t + 0.25);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 2.1);
  src.connect(filter).connect(gain).connect(audio.master);
  src.start(t);
  src.stop(t + 2.2);
}

export function playHorn(audio) {
  const ctx = ensureCtx(audio);
  if (!ctx || audio.muted) return;
  const t = ctx.currentTime;
  for (const freq of [220, 277, 330]) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.09, t + 0.05);
    gain.gain.setValueAtTime(0.09, t + 0.55);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.8);
    osc.connect(gain).connect(audio.master);
    osc.start(t);
    osc.stop(t + 0.85);
  }
}

// Small façade so the rest of the game calls audio.kick() etc.
export function bindAudio(audio) {
  return {
    kick: (hard) => playKick(audio, hard),
    whistle: () => playWhistle(audio, false),
    whistleLong: () => playWhistle(audio, true),
    cheer: () => playCheer(audio),
    horn: () => playHorn(audio),
    unlock: () => unlockAudio(audio),
  };
}
