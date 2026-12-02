// Sunpatch Garden — all sound is synthesised with WebAudio: no audio files,
// no network. A tiny blip per action, a splash of noise for water.
let ctx = null;
let muted = false;

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, vol, slideTo) {
  if (muted) return;
  const c = audio();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, c.currentTime);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
  g.gain.setValueAtTime(vol, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
  o.connect(g).connect(c.destination);
  o.start();
  o.stop(c.currentTime + dur);
}

function noise(dur, vol, freq) {
  if (muted) return;
  const c = audio();
  if (!c) return;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = freq;
  const g = c.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(c.destination);
  src.start();
}

export const sound = {
  unlock() { audio(); },
  setMuted(m) { muted = m; },
  isMuted() { return muted; },
  click() { tone(660, 0.06, 'triangle', 0.12); },
  plant() { tone(320, 0.09, 'sine', 0.16, 520); },
  water() { noise(0.28, 0.22, 1400); tone(520, 0.12, 'sine', 0.08, 340); },
  harvest() { tone(880, 0.08, 'sine', 0.16); setTimeout(() => tone(1174, 0.12, 'sine', 0.16), 70); },
  coin() { tone(1320, 0.07, 'square', 0.08); setTimeout(() => tone(1760, 0.1, 'square', 0.08), 60); },
  error() { tone(160, 0.16, 'sawtooth', 0.1, 110); },
  day() { tone(523, 0.1, 'triangle', 0.12); setTimeout(() => tone(659, 0.1, 'triangle', 0.12), 90); setTimeout(() => tone(784, 0.16, 'triangle', 0.12), 180); },
  star() { tone(1046, 0.1, 'sine', 0.14); setTimeout(() => tone(1568, 0.18, 'sine', 0.14), 80); },
  over() { tone(392, 0.2, 'triangle', 0.14, 330); setTimeout(() => tone(330, 0.2, 'triangle', 0.14, 262), 180); setTimeout(() => tone(262, 0.34, 'triangle', 0.14), 360); },
};
