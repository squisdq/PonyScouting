const src = (name) => new URL(`../img/wrapped/${name}.webp`, import.meta.url).href;
export const shape = (name, x, y, w, turn = 0, keep = false) => ({ src: src(name), name, x, y, w, turn, keep });

const dark = "#0b0613";
export const themes = {
  2026: {
    ink: "#fff1cf", accent: "#ffc23d", pony: "ponyB", globe: { land: "#ffbe00", sea: "#4a22c8", homePin: "pinHome" }, edges: ["#e39a1c", "#c97a0c", "#a45a08", "#7c3f0a", "#54290d"],
    skies: [
      { base: dark, glows: [[60, 60, 240, "#6d28c9", 0.75], [340, 330, 250, "#b0126e", 0.6], [30, 600, 230, "#8a4a06", 0.55]] },
      { base: dark, glows: [[320, 70, 250, "#b0126e", 0.65], [20, 330, 240, "#5a20b0", 0.75], [320, 620, 230, "#6d28c9", 0.6]] },
      { base: dark, glows: [[330, 60, 230, "#8a4a06", 0.6], [30, 300, 230, "#8a1064", 0.55], [250, 620, 260, "#5a20b0", 0.8]] },
    ],
    shapes: { a: "hex", b: "hex2", c: "flower", d: "drop", e: "flower2", f: "hex3", left: "shoe", right: "shoe2" },
  },
  2025: {
    ink: "#efe8ff", accent: "#bfa2ff", pony: "ponyD", globe: { land: "#12c8a0", sea: "#2438c9", homePin: "pinGold" }, edges: ["#a77bf5", "#8556e6", "#6638c4", "#4a239b", "#30136e"],
    skies: [
      { base: "#07060f", glows: [[60, 60, 240, "#5a20c4", 0.75], [340, 330, 250, "#1440a8", 0.65], [30, 600, 230, "#075c42", 0.6]] },
      { base: "#07060f", glows: [[320, 70, 250, "#1440a8", 0.7], [20, 330, 240, "#075c42", 0.6], [320, 620, 230, "#5a20c4", 0.7]] },
      { base: "#07060f", glows: [[330, 60, 230, "#5a20c4", 0.75], [30, 300, 230, "#1440a8", 0.5], [250, 620, 260, "#3a14a0", 0.8]] },
    ],
    shapes: { a: "ballG", b: "ballP", c: "tubeB", d: "horn", e: "ballP", f: "tubeG", left: "shoeG", right: "shoeP" },
  },
};
export const danger = { base: "#0b0510", glows: [[330, 80, 240, "#a30f2c", 0.7], [30, 330, 200, "#4a1478", 0.6], [60, 620, 240, "#7a0f48", 0.6]] };
export const badges = { royal: "crown", comeback: "sun", drama: "bolt", autopilot: "gear", gamepad: "pad", last: "glass", explorer: "star" };

const rgba = (hex, a) => `rgba(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(",")},${a})`;
const steps = [[0, 1], [0.35, 0.72], [0.65, 0.3], [1, 0]];
export const skyCss = ({ base, glows }) => `${glows.map(([x, y, r, c, a]) => `radial-gradient(circle ${(r / 6.4).toFixed(1)}vmax at ${(x / 3.6).toFixed(1)}% ${(y / 6.4).toFixed(1)}%, ${steps.map(([p, k]) => `${rgba(c, a * k)} ${p * 100}%`).join(",")})`).join(",")}, ${base}`;

export function paintSky(c, { base, glows }, w, h) {
  c.fillStyle = base; c.fillRect(0, 0, w, h);
  for (const [gx, gy, r, color, a] of [...glows].reverse()) {
    const x = (gx / 360) * w, y = (gy / 640) * h, g = c.createRadialGradient(x, y, 0, x, y, r);
    steps.forEach(([p, k]) => g.addColorStop(p, rgba(color, a * k)));
    c.fillStyle = g; c.fillRect(0, 0, w, h);
  }
}
