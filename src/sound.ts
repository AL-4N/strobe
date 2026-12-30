import type { Cue, Sound } from './levels/types.ts';

/**
 * Every sound is made here from tones and noise, so there are no audio files to
 * load. Browsers only allow sound after a tap or key press, so `wake` is called
 * from the buttons.
 */
const KEY = 'strobe:sound:v1';
const VOLUME = 0.6;

let context: AudioContext | undefined;
let master: GainNode;
let hiss: AudioBuffer;
let on = readSetting();

function readSetting() {
  try {
    return localStorage.getItem(KEY) !== 'off';
  } catch {
    return true;
  }
}

export const soundOn = () => on;

export function setSound(wanted: boolean) {
  on = wanted;
  try {
    localStorage.setItem(KEY, on ? 'on' : 'off');
  } catch {
    // Not saved, but it still works until the page closes.
  }
  if (on) wake();
  if (context) master.gain.setTargetAtTime(on ? VOLUME : 0, context.currentTime, 0.02);
}

/** Starts audio. Has to be called while handling a tap or a key press. */
export function wake() {
  if (!on || typeof AudioContext === 'undefined') return;
  if (!context) {
    context = new AudioContext();
    master = context.createGain();
    master.gain.value = VOLUME;
    // Two loud sounds at once should not crackle.
    master.connect(context.createDynamicsCompressor()).connect(context.destination);
    hiss = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const samples = hiss.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  if (context.state === 'suspended') void context.resume();
}

/** Stops anything still ringing, for when the player leaves a level. */
export function hush() {
  if (!context) return;
  const old = master;
  old.gain.setTargetAtTime(0, context.currentTime, 0.03);
  setTimeout(() => old.disconnect(), 200);
  master = context.createGain();
  master.gain.value = on ? VOLUME : 0;
  master.connect(context.destination);
}

/** A note that dies away. It can slide from one pitch to another. */
function note(from: number, seconds: number, loud: number, { to = from, wave = 'sine' as OscillatorType, wait = 0 } = {}) {
  const start = context!.currentTime + wait;
  const source = context!.createOscillator();
  const gain = context!.createGain();
  source.type = wave;
  source.frequency.setValueAtTime(from, start);
  source.frequency.exponentialRampToValueAtTime(to, start + seconds);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(loud, start + 0.003);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  source.connect(gain).connect(master);
  source.start(start);
  source.stop(start + seconds + 0.02);
}

/** A steady sound with soft ends. */
function hold(pitch: number, seconds: number, loud: number, wave: OscillatorType = 'sine') {
  const start = context!.currentTime;
  const soft = Math.min(0.06, seconds / 3);
  const source = context!.createOscillator();
  const gain = context!.createGain();
  source.type = wave;
  source.frequency.value = pitch;
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(loud, start + soft);
  gain.gain.setValueAtTime(loud, start + seconds - soft);
  gain.gain.linearRampToValueAtTime(0, start + seconds);
  source.connect(gain).connect(master);
  source.start(start);
  source.stop(start + seconds);
}

/** Noise with one band of pitch let through: taps, water, scraping. */
function rush(pitch: number, seconds: number, loud: number, { to = pitch, width = 1, wait = 0, swell = 0.002, steady = false } = {}) {
  const start = context!.currentTime + wait;
  const source = context!.createBufferSource();
  const filter = context!.createBiquadFilter();
  const gain = context!.createGain();
  source.buffer = hiss;
  source.loop = true;
  filter.type = 'bandpass';
  filter.Q.value = width;
  filter.frequency.setValueAtTime(pitch, start);
  filter.frequency.exponentialRampToValueAtTime(to, start + seconds);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(loud, start + swell);
  if (steady) gain.gain.setValueAtTime(loud, start + seconds * 0.75);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  source.connect(filter).connect(gain).connect(master);
  source.start(start, Math.random() * 0.5);
  source.stop(start + seconds + 0.02);
}

const recipes: Record<Sound, (loud: number, pitch: number | undefined, last: number) => void> = {
  /** The launcher, or anything let go under pressure. */
  pop(loud) {
    note(340, 0.13, 0.8 * loud, { to: 90 });
    rush(1400, 0.05, 0.5 * loud);
  },
  /** Two hard things meeting. */
  clack(loud) {
    note(1150, 0.05, 0.5 * loud, { wave: 'triangle' });
    note(470, 0.09, 0.7 * loud, { wave: 'triangle' });
    rush(3000, 0.025, 0.7 * loud);
  },
  /** Something heavy landing. */
  thud(loud) {
    note(125, 0.24, loud, { to: 48 });
    rush(260, 0.1, 0.8 * loud);
  },
  /** An eggshell. */
  crack(loud) {
    for (const [wait, pitch] of [[0, 3400], [0.022, 4600], [0.05, 2600], [0.085, 5200]] as const) rush(pitch, 0.035, 0.9 * loud, { wait, width: 1.6 });
    note(210, 0.09, 0.35 * loud, { to: 90 });
  },
  tick(loud) {
    note(2100, 0.05, 0.6 * loud);
    rush(4200, 0.02, 0.6 * loud);
  },
  /** A switch. */
  click(loud) {
    note(900, 0.03, 0.4 * loud, { wave: 'square', to: 500 });
    rush(2400, 0.02, 0.5 * loud, { wait: 0.03 });
  },
  splash(loud) {
    rush(1600, 0.5, 0.8 * loud, { to: 380, swell: 0.03, width: 0.7 });
    for (const [wait, pitch] of [[0.12, 620], [0.2, 880], [0.29, 740]] as const) note(pitch, 0.07, 0.16 * loud, { wait, to: pitch * 1.6 });
  },
  pour(loud, _, last) {
    rush(1100, Math.max(0.3, last), 0.22 * loud, { to: 700, swell: 0.12, width: 0.6, steady: true });
  },
  scrape(loud, _, last) {
    rush(700, Math.max(0.1, last), 0.26 * loud, { to: 450, swell: 0.04, width: 0.9, steady: true });
  },
  /** A spring letting go. */
  twang(loud) {
    note(190, 0.4, 0.6 * loud, { to: 150, wave: 'triangle' });
    note(384, 0.22, 0.3 * loud, { to: 300, wave: 'triangle' });
  },
  hum(loud, pitch = 120, last) {
    hold(pitch, Math.max(0.15, last), 0.1 * loud, 'triangle');
    hold(pitch * 2, Math.max(0.15, last), 0.04 * loud);
  },
  /** A pure note at an exact pitch, for levels about sound. */
  tone(loud, pitch = 440, last) {
    hold(pitch, Math.max(0.1, last), 0.16 * loud);
  },
  ping(loud, pitch = 880) {
    note(pitch, 0.45, 0.5 * loud);
    note(pitch * 2.76, 0.12, 0.12 * loud);
  },
  whoosh(loud, _, last) {
    rush(400, Math.max(0.25, last), 0.32 * loud, { to: 1300, swell: 0.12, width: 0.8, steady: true });
  },
};

export function play({ play: name, loud = 1, pitch, last = 0 }: Omit<Cue, 'at'>) {
  if (!on || !context || context.state !== 'running' || loud <= 0) return;
  recipes[name](Math.min(1, loud), pitch, last);
}

/** Two rising notes when a goal is met. */
export function cheer() {
  if (!on || !context || context.state !== 'running') return;
  note(587, 0.35, 0.3, { wait: 0.12 });
  note(880, 0.5, 0.3, { wait: 0.24 });
}
