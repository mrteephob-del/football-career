/**
 * PitchPath Web Audio Sound Engine.
 * Synthesizes crisp, modern sports-broadcast UI & match audio effects with zero external dependencies,
 * and supports optional custom .mp3 overrides in /public/audio/<name>.mp3 if added later.
 */

const SOUND_STORAGE_KEY = 'pitchpath_sound_enabled_v1';

let audioCtx = null;
let noiseBufferCache = null;
const listeners = new Set();

function loadInitialEnabled() {
  try {
    const raw = localStorage.getItem(SOUND_STORAGE_KEY);
    if (raw === 'false') return false;
    return true;
  } catch {
    return true;
  }
}

let soundEnabled = loadInitialEnabled();

export function isSoundEnabled() {
  return soundEnabled;
}

export function setSoundEnabled(next) {
  soundEnabled = Boolean(next);
  try {
    localStorage.setItem(SOUND_STORAGE_KEY, String(soundEnabled));
  } catch {
    // ignore
  }
  listeners.forEach((fn) => fn(soundEnabled));
  if (soundEnabled) {
    playClick();
  }
}

export function toggleSound() {
  setSoundEnabled(!soundEnabled);
  return soundEnabled;
}

export function subscribeSoundChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function getContext() {
  if (!soundEnabled || typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function getNoiseBuffer(ctx) {
  if (noiseBufferCache && noiseBufferCache.sampleRate === ctx.sampleRate) {
    return noiseBufferCache;
  }
  const length = ctx.sampleRate * 2.0;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  // Soft pink-ish filtered noise for realistic stadium crowd sound
  let b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.95 * b2 + white * 0.048;
    data[i] = (b0 + b1 + b2 + white * 0.04) * 1.4;
  }
  noiseBufferCache = buffer;
  return buffer;
}

/** Soft tactile UI button click */
export function playClick() {
  try {
    const ctx = getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.045);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  } catch {
    // ignore
  }
}

/** Crisp light navigation tab switch */
export function playTabSwitch() {
  try {
    const ctx = getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.05);
    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  } catch {
    // ignore
  }
}

/** Soft broadcast alert chime (Key Moment / Dilemma popup) */
export function playAlert() {
  try {
    const ctx = getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [587.33, 880].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.075);
      gain.gain.setValueAtTime(0.001, now + i * 0.075);
      gain.gain.linearRampToValueAtTime(0.09, now + i * 0.075 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.075 + 0.22);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.075);
      osc.stop(now + i * 0.075 + 0.24);
    });
  } catch {
    // ignore
  }
}

/** Bright ascending chime for training XP gain / attribute level-up */
export function playLevelUp() {
  try {
    const ctx = getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const t = now + i * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.095, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.28);
    });
  } catch {
    // ignore
  }
}

/** Crisp double metallic coin shimmer (purchase / contract / payout) */
export function playCash() {
  try {
    const ctx = getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [987.77, 1318.51].forEach((freq, i) => {
      const t = now + i * 0.08;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.11, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  } catch {
    // ignore
  }
}

/** Punchy leather football strike sound */
export function playKick() {
  try {
    const ctx = getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  } catch {
    // ignore
  }
}

/** Helper to synthesize a realistic referee pea-whistle blast */
function scheduleWhistleBlast(ctx, startTime, duration = 0.28) {
  const osc = ctx.createOscillator();
  const lfo = ctx.createOscillator();
  const lfoGain = ctx.createGain();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(2820, startTime);
  osc.frequency.linearRampToValueAtTime(2940, startTime + duration * 0.35);
  osc.frequency.linearRampToValueAtTime(2780, startTime + duration);

  // Pea trill flutter (~34 Hz)
  lfo.type = 'sine';
  lfo.frequency.setValueAtTime(34, startTime);
  lfoGain.gain.setValueAtTime(115, startTime);
  lfo.connect(lfoGain);
  lfoGain.connect(osc.frequency);

  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(2850, startTime);
  filter.Q.setValueAtTime(4, startTime);

  gain.gain.setValueAtTime(0.001, startTime);
  gain.gain.linearRampToValueAtTime(0.11, startTime + 0.025);
  gain.gain.setValueAtTime(0.10, startTime + duration - 0.04);
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  lfo.start(startTime);
  osc.stop(startTime + duration + 0.02);
  lfo.stop(startTime + duration + 0.02);
}

/** Kickoff / foul single referee whistle */
export function playWhistleShort() {
  try {
    const ctx = getContext();
    if (!ctx) return;
    scheduleWhistleBlast(ctx, ctx.currentTime, 0.32);
  } catch {
    // ignore
  }
}

/** Full-Time 3-blast referee whistle (tweet - tweet - tweeeeeet!) */
export function playWhistleFullTime() {
  try {
    const ctx = getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    scheduleWhistleBlast(ctx, now, 0.2);
    scheduleWhistleBlast(ctx, now + 0.28, 0.2);
    scheduleWhistleBlast(ctx, now + 0.56, 0.58);
  } catch {
    // ignore
  }
}

/** Exhilarating Stadium Goal Roar + Victory Chord */
export function playGoalRoar() {
  try {
    const ctx = getContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Stadium crowd roar swell (bandpass filtered pink noise)
    const src = ctx.createBufferSource();
    src.buffer = getNoiseBuffer(ctx);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(650, now);
    filter.frequency.linearRampToValueAtTime(1250, now + 0.45);
    filter.frequency.linearRampToValueAtTime(700, now + 1.55);
    filter.Q.setValueAtTime(0.9, now);

    const crowdGain = ctx.createGain();
    crowdGain.gain.setValueAtTime(0.001, now);
    crowdGain.gain.linearRampToValueAtTime(0.24, now + 0.25);
    crowdGain.gain.setValueAtTime(0.22, now + 0.85);
    crowdGain.gain.exponentialRampToValueAtTime(0.001, now + 1.65);

    src.connect(filter);
    filter.connect(crowdGain);
    crowdGain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 1.7);

    // 2. Warm celebratory stadium horn chord (C5 + E5 + G5)
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      const t = now + idx * 0.05;
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.065, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.75);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.8);
    });
  } catch {
    // ignore
  }
}

/** Subtle crowd sigh / miss sound */
export function playMiss() {
  try {
    const ctx = getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.28);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.32);
  } catch {
    // ignore
  }
}

/** Majestic Trophy / Contract Signing Fanfare */
export function playTrophyFanfare() {
  try {
    const ctx = getContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const melody = [
      { f: 523.25, t: 0, d: 0.16 },
      { f: 659.25, t: 0.12, d: 0.16 },
      { f: 783.99, t: 0.24, d: 0.18 },
      { f: 1046.5, t: 0.38, d: 0.55 },
    ];
    melody.forEach(({ f, t, d }) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + t);
      gain.gain.setValueAtTime(0.001, now + t);
      gain.gain.linearRampToValueAtTime(0.11, now + t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + t + d);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + t);
      osc.stop(now + t + d + 0.03);
    });
  } catch {
    // ignore
  }
}
