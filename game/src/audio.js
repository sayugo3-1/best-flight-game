// Suara sintesis WebAudio orisinal: desir angin mengikuti kecepatan,
// variometer berbunyi saat naik, kicau burung dekat thermal, chime ring,
// bunyi sentuh tanah. Tanpa berkas suara luar sama sekali.

let ctx = null;
let windGain = null;
let windFilter = null;
let varioOsc = null;
let varioGain = null;
let muted = false;
let lastChirp = 0;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();

  // Desir angin: derau putih lewat bandpass, gain dari kecepatan.
  const len = ctx.sampleRate * 2;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i += 1) {
    const white = Math.random() * 2 - 1;
    last = last * 0.72 + white * 0.28; // cokelatkan sedikit
    data[i] = last * 1.6;
  }
  const noise = ctx.createBufferSource();
  noise.buffer = buffer; noise.loop = true;
  windFilter = ctx.createBiquadFilter();
  windFilter.type = 'bandpass'; windFilter.frequency.value = 520; windFilter.Q.value = 0.55;
  windGain = ctx.createGain(); windGain.gain.value = 0;
  noise.connect(windFilter).connect(windGain).connect(ctx.destination);
  noise.start();

  // Variometer: osilator sinus yang diputus-putus saat naik.
  varioOsc = ctx.createOscillator();
  varioOsc.type = 'sine'; varioOsc.frequency.value = 720;
  varioGain = ctx.createGain(); varioGain.gain.value = 0;
  varioOsc.connect(varioGain).connect(ctx.destination);
  varioOsc.start();
}

export function setMuted(m) {
  muted = m;
  if (ctx && windGain) windGain.gain.value = 0;
  if (ctx && varioGain) varioGain.gain.value = 0;
}
export function isMuted() { return muted; }

/** Dipanggil tiap frame saat terbang. */
export function updateFlightAudio(speed, vario, nearThermal, time) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const windLevel = Math.min(0.34, Math.max(0, (speed - 9) / 130));
  windGain.gain.setTargetAtTime(windLevel, t, 0.12);
  windFilter.frequency.setTargetAtTime(340 + speed * 22, t, 0.15);

  if (vario > 0.25) {
    const rate = 2 + vario * 1.5;
    const on = (time * rate) % 1 < 0.55;
    varioOsc.frequency.setTargetAtTime(640 + vario * 130, t, 0.03);
    varioGain.gain.setTargetAtTime(on ? 0.045 : 0, t, 0.012);
  } else if (vario < -2.2) {
    varioOsc.frequency.setTargetAtTime(300, t, 0.05);
    varioGain.gain.setTargetAtTime(0.03, t, 0.05);
  } else {
    varioGain.gain.setTargetAtTime(0, t, 0.05);
  }

  if (nearThermal && time - lastChirp > 1.4 + Math.random()) {
    lastChirp = time;
    chirp();
  }
}

function tone(freqA, freqB, dur, gainPeak, type = 'sine', delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqA, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqB), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(gainPeak, t0 + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

export function chirp() {
  const base = 2400 + Math.random() * 900;
  tone(base, base * 1.35, 0.11, 0.028);
  tone(base * 1.1, base * 0.85, 0.13, 0.024, 'sine', 0.14);
}

export function ringChime() {
  tone(880, 880, 0.22, 0.07);
  tone(1318, 1318, 0.34, 0.06, 'sine', 0.1);
}

export function stallBuzz() { tone(180, 130, 0.3, 0.05, 'square'); }
export function clickSound() { tone(660, 520, 0.07, 0.035, 'triangle'); }
export function buySound() { tone(740, 740, 0.12, 0.05); tone(1108, 1108, 0.2, 0.05, 'sine', 0.09); }

export function touchdownSound(soft) {
  tone(soft ? 220 : 110, 55, soft ? 0.25 : 0.5, soft ? 0.06 : 0.14, 'triangle');
  if (soft) { tone(659, 659, 0.25, 0.05, 'sine', 0.15); tone(988, 988, 0.4, 0.05, 'sine', 0.3); }
}
