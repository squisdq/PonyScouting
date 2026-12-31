import { shape } from "./wrappedArt.js";

const wide = 2048, high = 1024, rad = Math.PI / 180;
export const landing = 4.2;
const start = 0.7, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

async function picture(name) {
  const img = new Image();
  img.src = shape(name).src;
  await img.decode();
  return img;
}

function paper(size, height = size) {
  const canvas = document.createElement("canvas");
  canvas.width = size; canvas.height = height;
  return [canvas, canvas.getContext("2d", { willReadFrequently: true })];
}

const earths = {};
export const warmEarth = ({ land, sea }) => (earths[land] ??= paintEarth(land, sea));

async function paintEarth(land, sea) {
  const [, c] = paper(wide, high), out = new Uint8ClampedArray(wide * high * 3), a = rgb(sea), b = rgb(land);
  c.drawImage(await picture("earth"), 0, 0, wide, high);
  const map = c.getImageData(0, 0, wide, high).data;
  for (let i = 0; i < wide * high; i++) {
    const level = map[i * 4] / 255, below = map[(i + wide * 5) * 4] ?? 255, above = map[(i - wide * 5) * 4] ?? 0, light = 1 + (below - above) * 0.00125;
    out[i * 3] = (a[0] + (b[0] - a[0]) * level) * light; out[i * 3 + 1] = (a[1] + (b[1] - a[1]) * level) * light; out[i * 3 + 2] = (a[2] + (b[2] - a[2]) * level) * light;
  }
  return out;
}

function makeBall(size, tilt) {
  const lists = Array.from({ length: 8 }, () => new Int32Array(size * size)), [spots, rows, cols, light, red, green, blue, alpha] = lists;
  const r = size / 2 - 1, cos = Math.cos(tilt * rad), sin = Math.sin(tilt * rad), glow = (x, y, w, h) => Math.exp(-((x / w) ** 2 + (y / h) ** 2));
  let n = 0;
  for (let i = 0; i < size * size; i++) {
    const x = ((i % size) + 0.5 - size / 2) / r, y = (size / 2 - Math.floor(i / size) - 0.5) / r, far = Math.hypot(x, y), solid = clamp((1 - far) * r + 0.5) * 255;
    if (!solid) continue;
    const z = Math.sqrt(Math.max(0, 1 - far * far)), up = y * cos + z * sin, near = z * cos - y * sin;
    const shine = 125 * glow(x + 0.4, y - 0.56, 0.2, 0.13) + 90 * glow(x - 0.52, y + 0.38, 0.07, 0.07), rim = 130 * (1 - z) ** 2.6;
    spots[n] = i * 4; alpha[n] = solid;
    rows[n] = Math.min(high - 1, Math.floor((0.5 - Math.asin(clamp(up, -1, 1)) / Math.PI) * high)) * wide;
    cols[n] = (Math.atan2(x, near) / Math.PI / 2 + 0.5) * wide;
    light[n] = 256 * (0.42 + 0.72 * Math.max(0, z * 0.7 + y * 0.52 - x * 0.4));
    red[n] = shine + rim * 0.6; green[n] = shine + rim * 0.3; blue[n++] = shine + rim;
  }
  return lists.map((list) => list.subarray(0, n));
}

const project = ([lat, lon], at, tilt) => {
  const a = lat * rad, b = (lon - at) * rad, t = tilt * rad, near = Math.cos(a) * Math.cos(b);
  return [Math.cos(a) * Math.sin(b), Math.sin(a) * Math.cos(t) - near * Math.sin(t), Math.sin(a) * Math.sin(t) + near * Math.cos(t)];
};

export async function makeGlobe({ land, sea, pony, homePin: ownPin, home, spot }, size) {
  const [earth, runner, homePin, twinPin] = await Promise.all([warmEarth({ land, sea }), picture(pony), picture(ownPin), picture("pinTwin")]);
  const tilt = clamp((spot?.[0] ?? 25) * 0.6, -30, 30), side = Math.round(size * 0.62), [spots, rows, cols, light, red, green, blue, alpha] = makeBall(side, tilt), [disc, d] = paper(side), image = d.createImageData(side, side), data = image.data;
  const from = home?.[1] ?? 60, way = spot ? (((spot[1] - from) % 360) + 360) % 360 : 0, turn = way < 200 ? way + 360 : way, x = size / 2, y = size * 0.66, r = side / 2;

  return (c, time) => {
    const k = clamp((time - start) / (landing - start)), ease = k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2, rest = Math.max(0, time - landing);
    const at = spot ? from + turn * ease + 5 * Math.sin(rest * 0.7) : from + time * 40, move = Math.floor((((at / 360) % 1) + 1) * wide);
    for (let i = 0; i < spots.length; i++) {
      const p = spots[i], t = (rows[i] + ((cols[i] + move) & (wide - 1))) * 3, l = light[i];
      data[p] = ((earth[t] * l) >> 8) + red[i]; data[p + 1] = ((earth[t + 1] * l) >> 8) + green[i]; data[p + 2] = ((earth[t + 2] * l) >> 8) + blue[i]; data[p + 3] = alpha[i];
    }
    d.putImageData(image, 0, 0);
    c.clearRect(0, 0, size, size);

    const running = spot ? k < 1 : true, step = Math.abs(Math.sin((time * Math.PI) / 0.288)), w = size * 0.34;
    const jump = running ? step * size * 0.022 : Math.max(0, Math.sin(clamp(rest / 0.5) * Math.PI)) * size * 0.07;
    c.save();
    c.translate(x, y - r + size * 0.012 - jump);
    if (running) c.rotate(Math.sin((time * Math.PI) / 0.288) * 0.07);
    c.drawImage(runner, -w * 0.52, -w * 0.93, w, w);
    c.restore();
    c.drawImage(disc, x - r, y - r);

    for (const [place, pin, drop] of [[home, homePin, 1], [spot, twinPin, clamp(rest / 0.45)]]) {
      if (!place || !drop) continue;
      const [px, py, pz] = project(place, at, tilt), big = clamp(pz * 4), h = size * 0.17 * big, fall = (1 - drop) ** 2 * size * 0.35;
      if (pz <= 0) continue;
      c.fillStyle = "rgba(20,5,45,.45)"; c.beginPath(); c.ellipse(x + px * r, y - py * r, h * 0.2 * drop, h * 0.09 * drop, 0, 0, 7); c.fill();
      c.globalAlpha = clamp(drop * 3);
      c.drawImage(pin, x + px * r - (h * pin.width) / pin.height / 2, y - py * r - h - fall, (h * pin.width) / pin.height, h);
      c.globalAlpha = 1;
    }
  };
}
