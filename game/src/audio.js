// Every sound is synthesized here, from oscillators and noise: the game ships
// no audio files. A bell is a sine with a long decay and a bright partial; a
// hit is a low thump plus a breath of noise; the chord notes are a cathedral
// organ's root, fifth and octave.

let ctx = null;
let muted = false;
let master = null;
let ambience = null;

const NOTE_FREQS = [523.25, 783.99, 1046.5]; // C5, G5, C6: root, fifth, octave

function ensure() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0.32;
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function now() {
  return ctx ? ctx.currentTime : 0;
}

function tone({ freq = 440, dur = 0.2, type = 'sine', gain = 0.2, slide = 0, delay = 0, partial = 0 }) {
  const ac = ensure();
  if (!ac || muted) return;
  const t0 = now() + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
  if (partial) {
    const o2 = ac.createOscillator();
    const g2 = ac.createGain();
    o2.type = 'sine';
    o2.frequency.setValueAtTime(freq * partial, t0);
    g2.gain.setValueAtTime(0.0001, t0);
    g2.gain.exponentialRampToValueAtTime(gain * 0.25, t0 + 0.006);
    g2.gain.exponentialRampToValueAtTime(0.0001, t0 + dur * 0.6);
    o2.connect(g2).connect(master);
    o2.start(t0);
    o2.stop(t0 + dur);
  }
}

function noise({ dur = 0.12, gain = 0.12, delay = 0, lowpass = 900, highpass = 0 }) {
  const ac = ensure();
  if (!ac || muted) return;
  const t0 = now() + delay;
  const length = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, length, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(lowpass, t0);
  const hp = highpass ? ac.createBiquadFilter() : null;
  if (hp) {
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(highpass, t0);
  }
  const g = ac.createGain();
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter);
  if (hp) filter.connect(hp).connect(g).connect(master);
  else filter.connect(g).connect(master);
  src.start(t0);
}

/** The low cathedral drone under everything. Starts on the first gesture. */
export function startAmbience() {
  const ac = ensure();
  if (!ac || ambience || muted) return;
  const g = ac.createGain();
  g.gain.value = 0.02;
  g.connect(master);
  const o1 = ac.createOscillator();
  o1.type = 'sine';
  o1.frequency.value = 55;
  const o2 = ac.createOscillator();
  o2.type = 'triangle';
  o2.frequency.value = 82.5;
  const g2 = ac.createGain();
  g2.gain.value = 0.3;
  const lfo = ac.createOscillator();
  lfo.frequency.value = 0.06;
  const lfoGain = ac.createGain();
  lfoGain.gain.value = 0.008;
  lfo.connect(lfoGain).connect(g.gain);
  o1.connect(g);
  o2.connect(g2).connect(g);
  o1.start();
  o2.start();
  lfo.start();
  ambience = { g, o1, o2, lfo };
}

/** The drone leans toward the tone that is building. */
export function setAmbienceTone(tone) {
  if (!ambience || !ctx) return;
  const freq = tone === 'dirge' ? 73.42 : tone === 'canticle' ? 98 : 82.41;
  ambience.o2.frequency.cancelScheduledValues(ctx.currentTime);
  ambience.o2.frequency.linearRampToValueAtTime(freq, ctx.currentTime + 1.4);
}

export function setMuted(value) {
  muted = value;
  if (master && ctx) master.gain.value = value ? 0 : 0.32;
}

export function isMuted() {
  return muted;
}

export function toggleMute() {
  setMuted(!muted);
  return muted;
}

export function unlockAudio() {
  ensure();
  startAmbience();
}

export const SFX = {
  click() {
    tone({ freq: 660, dur: 0.05, type: 'triangle', gain: 0.06 });
  },
  hover() {
    tone({ freq: 880, dur: 0.03, type: 'sine', gain: 0.025 });
  },
  card() {
    noise({ dur: 0.09, gain: 0.09, lowpass: 2200 });
    tone({ freq: 300, dur: 0.09, type: 'triangle', gain: 0.05, slide: 80 });
  },
  draw() {
    noise({ dur: 0.07, gain: 0.06, lowpass: 3200 });
    tone({ freq: 520, dur: 0.05, type: 'triangle', gain: 0.03, slide: 120 });
  },
  hit() {
    tone({ freq: 120, dur: 0.2, type: 'sine', gain: 0.28, slide: -60 });
    noise({ dur: 0.13, gain: 0.16, lowpass: 700 });
  },
  heavy() {
    tone({ freq: 85, dur: 0.32, type: 'sine', gain: 0.34, slide: -40 });
    noise({ dur: 0.2, gain: 0.2, lowpass: 500 });
  },
  block() {
    tone({ freq: 520, dur: 0.16, type: 'square', gain: 0.05, partial: 2.4 });
    tone({ freq: 780, dur: 0.1, type: 'sine', gain: 0.04, delay: 0.01 });
  },
  shatter() {
    noise({ dur: 0.22, gain: 0.14, highpass: 1800, lowpass: 7000 });
    [1320, 1760, 2090].forEach((f, i) => tone({ freq: f, dur: 0.18, type: 'triangle', gain: 0.05, delay: i * 0.02 }));
  },
  heal() {
    [392, 494, 587].forEach((f, i) => tone({ freq: f, dur: 0.3, type: 'sine', gain: 0.09, delay: i * 0.07 }));
  },
  poison() {
    tone({ freq: 220, dur: 0.32, type: 'sawtooth', gain: 0.05, slide: -90 });
    noise({ dur: 0.2, gain: 0.05, lowpass: 500 });
  },
  whisper() {
    noise({ dur: 0.4, gain: 0.05, lowpass: 1400, highpass: 300 });
    tone({ freq: 146.8, dur: 0.5, type: 'sine', gain: 0.045, slide: -25 });
  },
  bell() {
    tone({ freq: 523, dur: 1.4, type: 'sine', gain: 0.14, partial: 2.01 });
    tone({ freq: 784, dur: 1.0, type: 'sine', gain: 0.06, delay: 0.01, partial: 1.5 });
  },
  relic() {
    [523, 659, 784, 1046].forEach((f, i) => tone({ freq: f, dur: 0.9, type: 'sine', gain: 0.08, delay: i * 0.05, partial: 2 }));
  },
  /** One organ note per lit Resonance note; the third adds the full chord. */
  note(level) {
    const at = Math.max(0, Math.min(2, level - 1));
    tone({ freq: NOTE_FREQS[at], dur: 1.1, type: 'sine', gain: 0.11, partial: 2 });
    tone({ freq: NOTE_FREQS[at] / 2, dur: 1.2, type: 'triangle', gain: 0.05 });
    if (level >= 3) {
      NOTE_FREQS.forEach((f, i) => tone({ freq: f, dur: 1.7, type: 'sine', gain: 0.055, delay: i * 0.02, partial: 2 }));
    }
  },
  resonance() {
    tone({ freq: 659, dur: 0.28, type: 'sine', gain: 0.1, partial: 2 });
    tone({ freq: 988, dur: 0.2, type: 'sine', gain: 0.05, delay: 0.02 });
  },
  crescendo() {
    tone({ freq: 130.8, dur: 2.2, type: 'sine', gain: 0.18, partial: 2.01 });
    [523, 659, 784, 1046].forEach((f, i) => tone({ freq: f, dur: 1.8, type: 'sine', gain: 0.09, delay: i * 0.05, partial: 2 }));
    noise({ dur: 0.5, gain: 0.05, highpass: 2000, lowpass: 9000 });
  },
  boss() {
    tone({ freq: 65.4, dur: 2.6, type: 'sine', gain: 0.24, partial: 2.01 });
    tone({ freq: 98, dur: 2.2, type: 'sine', gain: 0.1, delay: 0.1 });
    noise({ dur: 0.8, gain: 0.08, lowpass: 400 });
  },
  coin() {
    tone({ freq: 1318, dur: 0.12, type: 'triangle', gain: 0.07 });
    tone({ freq: 1760, dur: 0.18, type: 'sine', gain: 0.05, delay: 0.05 });
  },
  turn() {
    tone({ freq: 196, dur: 0.5, type: 'sine', gain: 0.1, partial: 2 });
  },
  win() {
    [392, 494, 587, 784].forEach((f, i) => tone({ freq: f, dur: 0.9, type: 'sine', gain: 0.12, delay: i * 0.12, partial: 2 }));
  },
  lose() {
    [330, 277, 220, 165].forEach((f, i) => tone({ freq: f, dur: 0.8, type: 'sine', gain: 0.12, delay: i * 0.16 }));
  },
  upgrade() {
    [523, 784, 1046].forEach((f, i) => tone({ freq: f, dur: 0.5, type: 'triangle', gain: 0.08, delay: i * 0.08 }));
  },
};
