/**
 * Procedural sound effects built on the Web Audio API.
 * No audio files are needed: every effect is synthesised from oscillators.
 * Browsers only allow audio after a user gesture, so call `unlockAudio()`
 * from a click handler (the engine does this when a match starts).
 */

const MUTE_STORAGE_KEY = "geoclash:muted";

type WebkitWindow = Window & { webkitAudioContext?: typeof AudioContext };

let audioContext: AudioContext | null = null;
let masterGain: GainNode | null = null;
let muted = false;
let mutedLoaded = false;

function loadMuted(): void {
  if (mutedLoaded || typeof window === "undefined") return;
  mutedLoaded = true;
  try {
    muted = window.localStorage.getItem(MUTE_STORAGE_KEY) === "1";
  } catch {
    muted = false;
  }
}

function getContext(): { ctx: AudioContext; out: GainNode } | null {
  if (typeof window === "undefined") return null;
  if (!audioContext) {
    const Ctor = window.AudioContext ?? (window as WebkitWindow).webkitAudioContext;
    if (!Ctor) return null;
    audioContext = new Ctor();
    masterGain = audioContext.createGain();
    masterGain.gain.value = 0.32;
    masterGain.connect(audioContext.destination);
  }
  return masterGain ? { ctx: audioContext, out: masterGain } : null;
}

/** Resumes the audio context. Must be called from a user gesture at least once. */
export function unlockAudio(): void {
  const audio = getContext();
  if (audio && audio.ctx.state === "suspended") {
    void audio.ctx.resume();
  }
}

export function isMuted(): boolean {
  loadMuted();
  return muted;
}

export function setMuted(value: boolean): void {
  muted = value;
  mutedLoaded = true;
  try {
    window.localStorage.setItem(MUTE_STORAGE_KEY, value ? "1" : "0");
  } catch {
    /* storage unavailable: keep the in-memory value only */
  }
}

interface ToneOptions {
  freq: number;
  /** Optional target frequency for a pitch sweep. */
  endFreq?: number;
  /** Delay in seconds from now. */
  delay?: number;
  duration: number;
  type?: OscillatorType;
  volume?: number;
}

function tone({
  freq,
  endFreq,
  delay = 0,
  duration,
  type = "sine",
  volume = 0.5,
}: ToneOptions): void {
  loadMuted();
  if (muted) return;
  const audio = getContext();
  if (!audio) return;
  const { ctx, out } = audio;

  const start = ctx.currentTime + delay;
  const end = start + duration;

  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(freq, start);
  if (endFreq !== undefined) {
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), end);
  }

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, end);

  oscillator.connect(gain);
  gain.connect(out);
  oscillator.start(start);
  oscillator.stop(end + 0.03);
}

/** Player captures a territory: bright rising arpeggio plus a soft thump. */
export function playConquer(): void {
  tone({ freq: 523.25, duration: 0.14, type: "triangle", volume: 0.5 });
  tone({ freq: 659.25, delay: 0.07, duration: 0.14, type: "triangle", volume: 0.5 });
  tone({ freq: 783.99, delay: 0.14, duration: 0.22, type: "triangle", volume: 0.5 });
  tone({ freq: 130.81, endFreq: 65, duration: 0.2, type: "sine", volume: 0.6 });
}

/** Bot expands into neutral land: lower, colder two-note blip. */
export function playBotClaim(): void {
  tone({ freq: 329.63, duration: 0.12, type: "square", volume: 0.18 });
  tone({ freq: 246.94, delay: 0.09, duration: 0.18, type: "square", volume: 0.18 });
}

/** Bot steals one of the player's territories: harsh falling sweep. */
export function playSteal(): void {
  tone({ freq: 620, endFreq: 90, duration: 0.45, type: "sawtooth", volume: 0.3 });
  tone({ freq: 140, endFreq: 55, delay: 0.05, duration: 0.4, type: "square", volume: 0.25 });
}

/** Streak shield blocks a bot raid: metallic double ping. */
export function playShield(): void {
  tone({ freq: 1320, duration: 0.18, type: "triangle", volume: 0.45 });
  tone({ freq: 1760, delay: 0.08, duration: 0.3, type: "sine", volume: 0.4 });
}

/** Combo streak: pitch climbs with the streak length. */
export function playCombo(streak: number): void {
  const level = Math.min(Math.max(streak, 1), 8);
  const base = 440 * Math.pow(2, (level - 1) / 12);
  tone({ freq: base, duration: 0.09, type: "square", volume: 0.2 });
  tone({ freq: base * 1.25, delay: 0.07, duration: 0.09, type: "square", volume: 0.2 });
  tone({ freq: base * 1.5, delay: 0.14, duration: 0.09, type: "square", volume: 0.2 });
  tone({ freq: base * 2, delay: 0.21, duration: 0.2, type: "square", volume: 0.22 });
}

export function playWrong(): void {
  tone({ freq: 180, endFreq: 110, duration: 0.25, type: "square", volume: 0.25 });
}

export function playCountdownBeep(final: boolean): void {
  tone({
    freq: final ? 1040 : 640,
    duration: final ? 0.4 : 0.12,
    type: "sine",
    volume: 0.45,
  });
}

/** Last five seconds of the match. */
export function playTick(): void {
  tone({ freq: 900, duration: 0.05, type: "square", volume: 0.14 });
}

export function playVictory(): void {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, index) => {
    tone({ freq, delay: index * 0.13, duration: 0.2, type: "triangle", volume: 0.5 });
  });
  tone({ freq: 1046.5, delay: 0.55, duration: 0.7, type: "triangle", volume: 0.5 });
  tone({ freq: 1318.5, delay: 0.55, duration: 0.7, type: "sine", volume: 0.3 });
}

export function playDefeat(): void {
  const notes = [392, 349.23, 311.13, 261.63];
  notes.forEach((freq, index) => {
    tone({ freq, delay: index * 0.18, duration: 0.3, type: "sawtooth", volume: 0.2 });
  });
}
