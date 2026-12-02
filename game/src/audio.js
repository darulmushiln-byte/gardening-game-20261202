// Sunpatch Garden — all sound is synthesized in code with the Web
// Audio API: no audio files, no network. A soft pentatonic loop hums
// under the game; every garden action answers with its own short cue.

let ctx = null;
let master = null;
let muted = false;
let musicTimer = null;
let step = 0;

// A calm garden walk: C major pentatonic, one pluck a beat, bass on
// the first beat of every bar. Quiet enough to sit under the SFX.
const MELODY = [523.25, 587.33, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33];
const BASS = [130.81, 130.81, 196.0, 146.83];

export function initAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startMusic();
}

export function setMuted(m) {
  muted = m;
  if (master) master.gain.value = m ? 0 : 0.5;
  return muted;
}

export function isMuted() {
  return muted;
}

function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain);
  gain.connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, vol, freq) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.value = vol;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(master);
  src.start(t0);
}

function startMusic() {
  if (musicTimer || !ctx) return;
  musicTimer = setInterval(() => {
    if (muted || !ctx) return;
    const note = MELODY[step % MELODY.length];
    tone(note, 0.5, 'triangle', 0.08);
    if (step % 4 === 0) tone(BASS[(step / 4) % BASS.length | 0], 1.4, 'sine', 0.06);
    step += 1;
  }, 420);
}

export const sfx = {
  plant() {
    tone(320, 0.12, 'sine', 0.25, 0, 180);
    noiseBurst(0.08, 0.12, 900);
  },
  water() {
    noiseBurst(0.35, 0.22, 2400);
    tone(660, 0.2, 'sine', 0.08, 0.05, 880);
  },
  harvest() {
    tone(523.25, 0.12, 'triangle', 0.22);
    tone(659.25, 0.12, 'triangle', 0.22, 0.09);
    tone(783.99, 0.22, 'triangle', 0.22, 0.18);
  },
  coin() {
    tone(987.77, 0.1, 'square', 0.1);
    tone(1318.5, 0.18, 'square', 0.1, 0.07);
  },
  squash() {
    tone(220, 0.1, 'sawtooth', 0.18, 0, 60);
    noiseBurst(0.06, 0.15, 500);
  },
  error() {
    tone(160, 0.15, 'square', 0.12, 0, 120);
  },
  click() {
    tone(700, 0.05, 'sine', 0.15);
  },
  season() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.3, 'triangle', 0.16, i * 0.12));
  },
  win() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, 0.4, 'triangle', 0.18, i * 0.13));
  },
};
