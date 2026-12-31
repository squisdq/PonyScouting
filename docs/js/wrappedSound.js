const loop = 55.384626;
const files = {}, sounds = {};
let ctx, out, loud, echo, song, wanted = false, muted = false;
try { muted = localStorage.wrapSound === "off"; } catch {}

const file = (name) => (files[name] ??= fetch(new URL(`../audio/${name}.mp3`, import.meta.url)).then((r) => (r.ok ? r.arrayBuffer() : null)).catch(() => null));
const sound = (name) => (sounds[name] ??= file(name).then((data) => data && ctx.decodeAudioData(data)).catch(() => null));
export const warm = () => ["flip1", "flip2", "flip3", "music"].forEach(file);

function start() {
  if (!ctx) {
    ctx = new (window.AudioContext ?? window.webkitAudioContext)();
    out = ctx.createGain(); loud = ctx.createGain(); echo = ctx.createDelay(1);
    const back = ctx.createGain();
    out.gain.value = muted ? 0 : 1; loud.gain.value = 1.6; echo.delayTime.value = 0.29; back.gain.value = 0.3;
    echo.connect(back).connect(echo); echo.connect(loud); loud.connect(out); out.connect(ctx.destination);
  }
  if (ctx.state !== "running") ctx.resume();
}

function playFile(buffer, level, rate = 1) {
  const source = ctx.createBufferSource(), gain = ctx.createGain();
  source.buffer = buffer; source.playbackRate.value = rate; gain.gain.value = level;
  source.connect(gain).connect(out);
  return { source, gain };
}

async function flip(rate) {
  const buffer = await sound(`flip${1 + Math.floor(Math.random() * 3)}`);
  if (buffer) playFile(buffer, 0.7, rate).source.start();
}

function tone(note, at, length, level, { type = "sine", to = note, wet } = {}) {
  const osc = ctx.createOscillator(), env = ctx.createGain(), hz = (n) => 440 * 2 ** ((n - 69) / 12);
  osc.type = type;
  osc.frequency.setValueAtTime(hz(note), at); osc.frequency.exponentialRampToValueAtTime(hz(to), at + length);
  env.gain.setValueAtTime(0.0001, at); env.gain.exponentialRampToValueAtTime(level, at + 0.005); env.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(env).connect(loud); if (wet) env.connect(echo);
  osc.start(at); osc.stop(at + length + 0.05);
}
const bell = (note, at, level) => { tone(note, at, 1.1, level, { wet: true }); tone(note + 24, at, 0.4, level * 0.22); };

let hoof = 0;
const effects = {
  next: () => flip(1),
  back: () => flip(0.84),
  hoof: (t) => tone(hoof++ % 2 ? 77 : 82, t, 0.06, 0.09, { type: "triangle" }),
  hop: (t) => { tone(60, t, 0.2, 0.2, { to: 81, type: "triangle" }); tone(57, t + 0.42, 0.1, 0.16, { to: 45 }); },
  magic: (t) => [72, 76, 79, 84, 88, 91].forEach((n, i) => bell(n, t + 0.35 + i * 0.08, 0.13)),
  danger: (t) => { tone(41, t + 0.2, 0.9, 0.22, { type: "sawtooth", to: 34 }); tone(47, t + 0.2, 0.7, 0.1, { type: "triangle", to: 40 }); },
  found: (t) => [79, 84, 91].forEach((n, i) => bell(n, t + i * 0.11, 0.16)),
  share: (t) => [79, 84].forEach((n, i) => bell(n, t + i * 0.1, 0.16)),
};

export const isMuted = () => muted;
export const hush = (hidden) => (hidden ? ctx?.suspend() : ctx?.resume());
export function play(name) { if (muted || document.hidden || !effects[name]) return; start(); effects[name](ctx.currentTime + 0.01); }

export async function music(on) {
  wanted = on;
  if (!on) {
    song?.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.12); song?.source.stop(ctx.currentTime + 0.7);
    song = null;
    return;
  }
  start();
  const buffer = await sound("music");
  if (!buffer || !wanted || song) return;
  song = playFile(buffer, 0);
  song.gain.gain.setTargetAtTime(0.7, ctx.currentTime, 0.25);
  Object.assign(song.source, { loop: true, loopStart: 0.2, loopEnd: 0.2 + loop });
  song.source.start(0, 0.2);
}

export function mute(value) {
  muted = value;
  try { localStorage.wrapSound = value ? "off" : "on"; } catch {}
  start(); out.gain.setTargetAtTime(value ? 0 : 1, ctx.currentTime, 0.05);
}
