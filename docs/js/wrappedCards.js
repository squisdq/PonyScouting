import { themes, danger, badges, shape, paintSky } from "./wrappedArt.js";
import { makeGlobe, landing } from "./wrappedGlobe.js";

const pen = document.createElement("canvas").getContext("2d");
const soft = "#ddd0f2", white = "#ffffff";
const bold = '"Tobi"', light = '"Tobi Light"', plain = "system-ui, sans-serif", heavy = "system-ui, -apple-system, sans-serif";
const face = (size, font) => `${font === heavy ? 700 : 400} ${size}px ${font}`;
const times = (n) => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);
const matchWord = (n) => `${n} match${n === 1 ? "" : "es"}`;
const width = (t, size, font) => { pen.font = face(size, font); return pen.measureText(t).width; };

export const splitName = (name) => {
  const main = name.replace(/\s*[(（꒰ʕ].*$/u, "").trim();
  return main && /[^\u0000-\u024f\u0400-\u04ff]/u.test(name.slice(main.length)) ? [main, name.slice(main.length).trim()] : [name, ""];
};
const nameFont = (t) => (/[^\u0020-\u017e\u0401-\u040c\u0410-\u044f\u0451-\u045c\u2010-\u2026]/u.test(t) ? heavy : bold);

function wrapText(t, size, font, room) {
  const lines = [""];
  for (const word of t.split(/\s+/)) {
    const next = `${lines.at(-1)} ${word}`.trim();
    if (lines.at(-1) && width(next, size, font) > room) lines.push(word); else lines[lines.length - 1] = next;
  }
  return lines;
}

function stack(y, items, x = 28, room = 304, anchor = "start") {
  const out = [];
  for (const { t, size, color = white, font = bold, gap = 8, max = 9, edges } of items.filter((i) => i?.t)) {
    let s = size, lines;
    do lines = wrapText(t, s, font, room); while ((lines.length > max || lines.some((l) => width(l, s, font) > room)) && --s > 11);
    const step = s * (font === light ? 1.32 : 1.04);
    y += gap + s * 0.8;
    lines.forEach((l, i) => out.push({ t: l, x, y: y + i * step, size: s, color, font, anchor, edges }));
    y += (lines.length - 1) * step + s * (edges ? 0.3 : 0.25);
  }
  return out;
}

const note = (t, gap = 12) => ({ t, size: 20, color: soft, font: light, gap });
const small = (t, gap = 4) => ({ t, size: 15, color: soft, font: light, gap });

export function buildCards(d, twin) {
  const theme = themes[d.season], s = theme.shapes, [skyA, skyB, skyC] = theme.skies;
  const name = (n) => splitName(d.names[n])[0];
  const big = (t, size) => ({ t: String(t), size, color: theme.ink, edges: theme.edges, gap: 12, max: 1 });
  const title = (t, size = 52, max = 3) => { const [main, extra] = splitName(t); return [{ t: main, size, font: nameFont(main), max }, { t: extra, size: 20, color: soft, font: plain, max: 1 }]; };
  const step = Math.min(96, 372 / d.events.length);
  const list = [
    { sky: skyA, shapes: [shape(s.a, 170, 50, 210, 8), shape(s.b, -50, 110, 160, -10), shape(theme.pony, 160, 430, 190), shape("cloudB", -50, 500, 210)],
      texts: stack(262, [note("Your season belongs to"), ...title(d.name, 84), note(`${d.seasonName}, ${matchWord(d.matches)}`)]) },
    { sky: skyB, shapes: [shape(s.f, 165, 55, 210, 10), shape("cloudP", -60, 90, 190), shape(s.b, 220, 480, 165), shape(s.right, -50, 505, 165, 8)],
      texts: stack(232, [note("You spent"), big(d.minutes, 160), note(`minutes on the field in ${matchWord(d.matches)}.`, 6)]) },
    { sky: skyA, shapes: [shape(s.c, 165, 55, 200, 10), shape(s.left, -50, 75, 170, -14), shape(s.f, -55, 500, 175, 14), shape(s.d, 225, 485, 140, -10)],
      texts: stack(232, [note("You won"), big(d.wins, 170), note(`of ${matchWord(d.matches)}. That is ${d.winRate}%.`, 6)]) },
    { sky: skyC, shapes: [shape("horn", -20, 45, 165, -24), shape(s.b, 205, 70, 170, 12), shape(s.a, 215, 510, 175, -10), shape(s.e, -60, 520, 155, 8)],
      texts: stack(204, [{ t: "Your best score", size: 36 }, big(d.best.us, 150), { ...note(`np against ${d.best.them}${d.best.partners.length ? `, with ${d.best.partners.map(name).join(" and ")}` : ""} at ${d.best.event}`, 6), max: 3 }]) },
    d.events.length > 1 && { sky: skyA, time: 9, shapes: [shape("trophy", 210, 42, 150, 8, true), shape(s.b, -75, 552, 120, -14), shape(s.c, 295, 555, 110, 10)],
      boxes: d.events.map((_, i) => [20, 198 + i * step, 320, step - 8, 18]),
      texts: [...stack(66, [{ t: "Your best events", size: 40, max: 2 }, small("By average np score", 6)], 24, 192), ...d.events.flatMap((e, i) => {
        const facts = `${e.award ? `${e.award}, ` : ""}${e.wins} win${e.wins === 1 ? "" : "s"} in ${e.games}`, middle = 194 + (i + 0.5) * step;
        const row = stack(0, [{ t: e.name, size: step > 80 ? 21 : 18, font: nameFont(e.name), max: 2, gap: 0 }, { ...small(facts, 5), max: 1 }], 66, 196), shift = middle - (row[0].y - row[0].size * 0.72 + row.at(-1).y) / 2;
        return [{ t: String(i + 1), x: 34, y: middle + 11, size: 32, color: theme.accent, font: bold, anchor: "start" }, ...row.map((l) => ({ ...l, y: l.y + shift })),
          { t: String(e.np), x: 326, y: middle + 5, size: 29, color: theme.ink, font: bold, anchor: "end" }, { t: "np avg", x: 326, y: middle + 21, size: 13, color: soft, font: light, anchor: "end" }];
      })] },
    d.herd.length > 2 && { sky: skyB, shapes: [shape(theme.pony, 205, 52, 160, 0, true), shape(s.d, -30, 540, 115, -14)],
      boxes: d.herd.map((_, i) => [20, 206 + i * 70, 320, 60, 18]),
      texts: [...stack(118, [{ t: "Your herd", size: 46, max: 1 }, small("Teams you played with most", 6)], 24, 200), ...d.herd.flatMap((t, i) => { const [row] = [stack(0, [{ t: name(t.n), size: 20, font: nameFont(name(t.n)), max: 2 }], 72, 176)], middle = 236 + i * 70; return [
        { t: String(i + 1), x: 36, y: middle + 11, size: 32, color: theme.accent, font: bold, anchor: "start" },
        ...row.map((l, k) => ({ ...l, y: middle + l.size * 0.33 + (k - (row.length - 1) / 2) * l.size * 1.05 })),
        { t: matchWord(t.games), x: 326, y: middle + 6, size: 16, color: soft, font: light, anchor: "end" }]; })] },
    d.soulmate && { sky: skyC, shapes: [shape(s.left, 20, 60, 190, -14, true), shape(s.right, 140, 80, 190, 16, true), shape("cloudP", 190, 500, 190), shape(s.c, -45, 500, 150)],
      texts: stack(274, [note("Your soulmate is"), ...title(d.names[d.soulmate.n]), note(`Friendship did its magic in ${d.soulmate.wins} of your ${matchWord(d.soulmate.games)} together.`)]) },
    d.nemesis && { sky: danger, sound: "danger", shapes: [shape("spike", 110, 45, 250), shape("spikeB", -70, 100, 190, 20), shape("spikeB", 210, 470, 200, -10), shape("cloudB", -60, 500, 200)],
      texts: stack(288, [note("Your nemesis is"), ...title(d.names[d.nemesis.n]), note(`They beat you ${times(d.nemesis.losses)}. ${d.nemesis.wins ? `You got them back ${times(d.nemesis.wins)}.` : "Next season, maybe."}`)]) },
    d.top && { sky: skyA, shapes: [shape("star", 175, 55, 190, 8), shape(s.b, -55, 90, 170, -20), shape(s.a, 215, 495, 175), shape(s.d, -25, 510, 130, -12)],
      texts: stack(236, [note(`In ${d.top.area} you are in the top`), big(`${Math.max(0.1, (d.top.rank / d.top.count) * 100).toFixed(1).replace(/\.0$/, "")}%`, 140), note(`Rank ${d.top.rank.toLocaleString("en")} of ${d.top.count.toLocaleString("en")} teams in the world.`, 6)]) },
    twin && { sky: skyB, time: 12, late: (landing - 0.15) / 0.05, shapes: [{ ...shape(theme.pony, 40, 26, 280, 0, true), globe: { ...theme.globe, pony: theme.pony, home: twin.home, spot: twin.spot } }, shape("cloudB", -75, 535, 170), shape(s.c, 290, 540, 115)], boxes: [[20, 442, 320, 88, 22]],
      texts: [...stack(302, [note("Your twin team lives in"), ...title(twin.city, 56, 1).slice(0, 1), { ...note(`${twin.land}${twin.km ? `, ${twin.km.toLocaleString("en")} km away` : ""}`, 6), size: 21, max: 1 }]),
        ...stack(446, [{ t: splitName(twin.name)[0], size: 24, font: nameFont(splitName(twin.name)[0]), max: 2, gap: 8 }, small(`FTC ${twin.number}`, 3)], 40, 190), ...stack(446, [{ t: `${twin.alike}%`, size: 42, color: theme.accent, gap: 5 }, small("alike", 2)], 322, 90, "end"),
        ...stack(532, [{ ...small("by autonomous, TeleOp and endgame", 6), max: 1 }], 180, 300, "middle")] },
    { sky: skyC, sound: "magic", shapes: [shape("cloudP", 54, 160, 230, 0, true), shape(theme.pony, 62, 50, 198, 0, true), shape(badges[d.type.key], 6, 66, 104, -12, true), shape(s.a, 275, 540, 125, 10), shape(s.c, -62, 545, 120)],
      texts: stack(328, [note("This season you were a"), { ...big(d.type.name.replace(" Pony", ""), 68), gap: 6 }, { ...big("Pony", 68), gap: 6 }, note(d.type.text, 4)], 180, 304, "middle") },
    { sky: skyB, final: true, shapes: [shape(theme.pony, 184, 56, 170, 0, true), shape(badges[d.type.key], 146, 70, 76, -12, true)], boxes: [[20, 226, 320, 336, 24]],
      texts: [...stack(84, [{ t: `${d.seasonName} wrapped`, size: 18, color: theme.accent }, ...title(d.name, 56, 4).slice(0, 1), small(`FTC ${d.number}`)], 24, 132),
        ...[[d.matches, "matches"], [d.wins, "wins"], [d.best.us, "best np score"], [d.minutes, "minutes played"]].flatMap(([v, l], i) => stack(236 + (i > 1 ? 74 : 0), [{ t: String(v), size: 40, color: theme.ink }, small(l, 2)], i % 2 ? 190 : 40, 136)),
        ...[["We are", d.type.name], d.soulmate && ["Soulmate", name(d.soulmate.n)], d.top && [`Best at ${d.top.area.replace("the overall ranking", "everything")}`, `Rank ${d.top.rank.toLocaleString("en")} of ${d.top.count.toLocaleString("en")}`]].filter(Boolean)
          .flatMap(([l, v], i) => stack(384 + i * 57, [small(l), { t: v, size: 25, font: nameFont(v), max: 1, gap: 2 }], 40, 280))] },
  ].filter(Boolean);
  return list.map((c) => ({ boxes: [], ...c, alt: c.texts.map((t) => t.t).join(" ") }));
}

const layers = (t) => [...(t.edges ?? []).map((color, i) => ({ color, by: (i + 1) * t.size * 0.013 })).reverse(), { color: t.color, by: 0 }];
const safe = (t) => t.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const drawText = (t, i) => `<g class="rise" style="--i:${i}">${layers(t).map((l) => `<text x="${(t.x + l.by * 0.45).toFixed(1)}" y="${(t.y + l.by).toFixed(1)}" font-size="${t.size}" fill="${l.color}" text-anchor="${t.anchor}" font-weight="${t.font === heavy ? 700 : 400}" style='font-family:${t.font}'>${safe(t.t)}</text>`).join("")}</g>`;
export const cardSvg = (card, late = card.late ?? 0) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 640" aria-hidden="true">${card.boxes.map(([x, y, w, h, r], i) => `<rect class="rise" style="--i:${i + late}" x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="#1c1030" fill-opacity=".86" stroke="#fff" stroke-opacity=".14"/>`).join("")}${card.texts.map((t, i) => drawText(t, i && i + late)).join("")}</svg>`;

async function globePicture(p) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = p.w * 3;
  (await makeGlobe(p.globe, canvas.width))(canvas.getContext("2d"), landing + 0.5);
  return canvas;
}

export async function drawPoster(card, post) {
  const h = post ? 450 : 640, s = post ? 0.72 : 1, canvas = document.createElement("canvas");
  const pictures = await Promise.all(card.shapes.map(async (p) => { if (p.globe) return globePicture(p); const img = new Image(); img.src = p.src; await img.decode(); return img; }));
  canvas.width = 1080; canvas.height = h * 3;
  const c = canvas.getContext("2d");
  c.scale(3, 3);
  paintSky(c, card.sky, 360, h);
  c.translate(180 - 180 * s, post ? -14 : 0); c.scale(s, s);
  card.shapes.forEach((p, i) => {
    c.save();
    c.translate(p.x + p.w / 2, p.y + p.w / 2); c.rotate((p.turn * Math.PI) / 180);
    c.shadowColor = "rgba(0,0,0,.5)"; c.shadowBlur = 50; c.shadowOffsetY = 36;
    c.drawImage(pictures[i], -p.w / 2, -p.w / 2, p.w, p.w);
    c.restore();
  });
  for (const [x, y, w, bh, r] of card.boxes) { c.beginPath(); c.roundRect(x, y, w, bh, r); c.fillStyle = "rgba(28,16,48,.86)"; c.fill(); c.strokeStyle = "rgba(255,255,255,.14)"; c.stroke(); }
  const site = { t: "ponyscouting.com", x: 180, y: 606, size: 24, color: white, font: bold, anchor: "middle" };
  c.font = face(24, bold); const w = c.measureText(site.t).width + 28;
  c.beginPath(); c.roundRect(180 - w / 2, 581, w, 36, 14); c.fillStyle = "rgba(11,6,19,.82)"; c.fill();
  for (const t of [...card.texts, site]) for (const l of layers(t)) {
    c.font = face(t.size, t.font); c.fillStyle = l.color; c.textAlign = { start: "left", end: "right", middle: "center" }[t.anchor];
    c.fillText(t.t, t.x + l.by * 0.45, t.y + l.by);
  }
  return new Promise((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error("empty image"))), "image/png"));
}
