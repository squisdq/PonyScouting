let ctx, out, bus, loud, echo, timer, step, next, muted = false;
try { muted = localStorage.wrapSound === "off"; } catch {}
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
const chords = [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59], [46, 50, 53, 57], [53, 57, 60, 64], [55, 58, 62, 65], [48, 53, 55, 58]];
const melody = [0, 2, 1, 3, 2, 1, 3, 2];
const beat = 0.33;

function start() {
  if (!ctx) {
    ctx = new (window.AudioContext ?? window.webkitAudioContext)();
    out = bus = ctx.createGain(); loud = ctx.createGain(); echo = ctx.createDelay(1);
    const back = ctx.createGain();
    out.gain.value = muted ? 0 : 1; loud.gain.value = 2; loud.connect(out); echo.delayTime.value = beat * 1.5; back.gain.value = 0.3;
    echo.connect(back).connect(echo); echo.connect(out); out.connect(ctx.destination);
  }
  if (ctx.state !== "running") ctx.resume();
}

function tone(note, at, length, level, { type = "sine", to = note, wet, attack = 0.005 } = {}) {
  const osc = ctx.createOscillator(), env = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(hz(note), at); osc.frequency.exponentialRampToValueAtTime(hz(to), at + length);
  env.gain.setValueAtTime(0.0001, at); env.gain.exponentialRampToValueAtTime(level, at + attack); env.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(env).connect(bus); if (wet) env.connect(echo);
  osc.start(at); osc.stop(at + length + 0.05);
}

function hiss(at, length, level, from, to = from) {
  const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), env = ctx.createGain();
  source.buffer = ctx.createBuffer(1, ctx.sampleRate * length, ctx.sampleRate);
  source.buffer.getChannelData(0).forEach((_, i, d) => { d[i] = Math.random() * 2 - 1; });
  filter.type = "bandpass"; filter.frequency.setValueAtTime(from, at); filter.frequency.exponentialRampToValueAtTime(to, at + length);
  env.gain.setValueAtTime(level, at); env.gain.exponentialRampToValueAtTime(0.0001, at + length);
  source.connect(filter).connect(env).connect(bus);
  source.start(at);
}

const bell = (note, at, level, length = 1.1) => { tone(note, at, length, level, { wet: true }); tone(note + 24, at, length * 0.35, level * 0.22); };

function schedule() {
  if (next < ctx.currentTime) next = ctx.currentTime + 0.05;
  while (next < ctx.currentTime + 0.6) {
    const chord = chords[(step >> 3) % chords.length], i = step % 8;
    if (i === 0) { chord.forEach((n) => tone(n, next, beat * 8.5, 0.035, { type: "triangle", attack: 0.6 })); tone(chord[0] - 12, next, beat * 3.5, 0.2, { attack: 0.02 }); }
    if (i === 4) tone(chord[2] - 24, next, beat * 3, 0.15, { attack: 0.02 });
    if (step % 64 < 32 || i % 2 === 0 || i === 3) bell(chord[melody[i]] + (i === 3 || i === 6 ? 24 : 12), next, i ? 0.075 : 0.11);
    if (i % 2) hiss(next, 0.07, 0.025, 8200);
    step++; next += beat;
  }
}

const effects = {
  next: (t) => { hiss(t, 0.28, 0.16, 500, 3200); tone(67, t + 0.05, 0.12, 0.13, { to: 79 }); },
  back: (t) => { hiss(t, 0.24, 0.14, 2800, 500); tone(74, t + 0.03, 0.12, 0.12, { to: 62 }); },
  hop: (t) => { tone(60, t, 0.2, 0.2, { to: 81, type: "triangle" }); tone(57, t + 0.42, 0.1, 0.16, { to: 45 }); },
  magic: (t) => [72, 76, 79, 84, 88, 91].forEach((n, i) => bell(n, t + 0.35 + i * 0.08, 0.13)),
  danger: (t) => { tone(41, t + 0.2, 0.9, 0.22, { type: "sawtooth", to: 34 }); tone(47, t + 0.2, 0.7, 0.1, { type: "triangle", to: 40 }); },
  found: (t) => [0.3, 0.75, 1.2].forEach((d, i) => bell(i < 2 ? 79 : 86, t + d, 0.14)),
  share: (t) => [79, 84].forEach((n, i) => bell(n, t + i * 0.1, 0.16)),
};

export const isMuted = () => muted;
export function play(name) { if (muted || !effects[name]) return; start(); bus = loud; effects[name](ctx.currentTime + 0.01); bus = out; }
export function music(on) {
  if (!on) { clearInterval(timer); timer = null; if (ctx) ctx.suspend(); return; }
  start();
  if (timer) return;
  step ??= 0; next = ctx.currentTime + 0.1;
  timer = setInterval(schedule, 200);
}
export function mute(value) {
  muted = value;
  try { localStorage.wrapSound = value ? "off" : "on"; } catch {}
  start(); out.gain.setTargetAtTime(value ? 0 : 1, ctx.currentTime, 0.05);
}
