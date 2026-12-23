export const demoCode = "DEMO";
export const demoTeam = { code: demoCode, name: "Demo team", number: 90004 };

const names = ["Honey Bots", "Hive Mind", "Bee Team", "Pony Demo", "Nectar Works", "Pollen Patrol", "Buzz Lab", "Wax Makers",
  "Garden Gears", "Queen Drive", "Sting Theory", "Comb Logic", "Meadow Mechs", "Drone Zone", "Petal Power", "Swarm Core"];
const skill = [44, 38, 15, 33, 27, 12, 52, 19, 24, 30, 9, 41, 17, 22, 35, 13];

let seed = 11;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function build() {
  const matches = [];
  for (let round = 0; round < 6; round++) {
    const list = names.map((_, i) => [random(), i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    for (let i = 0; i < 16; i += 4) {
      const played = matches.length < 20;
      const side = (ids) => {
        const raw = ids.map((k) => Math.round(skill[k] * (0.65 + 0.7 * random())));
        const teams = ids.map((k) => ({ n: 90001 + k, dq: false, off: false, leave: played ? random() < 0.8 : null, park: played ? random() < 0.7 : null }));
        const np = raw[0] + raw[1], auto = Math.round(np * 0.25);
        return { teams, score: played ? { total: np, np, auto, dc: np - auto, eg: null, tips: Math.floor(np / 24) } : null };
      };
      const order = matches.length;
      matches.push({ id: order + 1, level: "Quals", num: order + 1, series: 0, order, label: `Q${order + 1}`, played,
        time: new Date(Date.now() + (order - 19) * 420000).toISOString(), red: side(list.slice(i, i + 2)), blue: side(list.slice(i + 2, i + 4)) });
    }
  }
  const teams = names.map((name, i) => {
    const t = { number: 90001 + i, name, w: 0, l: 0, t: 0 };
    for (const m of matches.filter((x) => x.played)) for (const [a, b] of [[m.red, m.blue], [m.blue, m.red]]) {
      if (a.teams.some((x) => x.n === t.number)) t[a.score.np > b.score.np ? "w" : a.score.np < b.score.np ? "l" : "t"]++;
    }
    return t;
  }).sort((a, b) => b.w - a.w);
  return { matches, teams: teams.map((t, i) => ({ ...t, rank: i + 1 })) };
}

export const demoData = build();

const data = {
  session: { name: "Demo Regional", event: { demo: true, season: 2026, code: "DEMO", name: "Demo Regional" }, synced: true, ourTeam: demoTeam.number, picks: [90007, 90012] },
  teams: demoData.teams.map((t) => ({ id: String(t.number), number: t.number, name: t.name,
    ...(t.number === 90007 ? { style: "Aggressive", skill: 5, scoreTypes: ["Pollen", "Nectar"], auto: "Leaves and tips once", intake: "Fast, from the floor" } : {}) })),
  reports: demoData.matches.filter((m) => m.played).slice(-9).flatMap((m) => [...m.red.teams, ...m.blue.teams].slice(0, 3).map((t, i) => ({
    id: `demo${m.id}${i}`, match: m.label, order: m.order, team: t.n, autoTips: i === 0 ? 1 : 0, tips: Math.round(skill[t.n - 90001] / 18),
    park: t.park, defense: i === 2, state: random() < 0.15 ? "problem" : "ok", drive: 2 + Math.round(skill[t.n - 90001] / 18), note: "", by: "AB",
  }))),
};
const watchers = { session: new Set(), teams: new Set(), reports: new Set() };
const change = (kind, value) => { data[kind] = value; watchers[kind].forEach((f) => f(value)); return Promise.resolve(); };
let count = 0;

export const demoStore = {
  watch: (kind, next) => { watchers[kind].add(next); next(data[kind]); return () => watchers[kind].delete(next); },
  patch: (value) => change("session", { ...data.session, ...value }),
  save: (kind, id, value) => change(kind, [...data[kind].filter((x) => x.id !== id), { ...data[kind].find((x) => x.id === id), ...value, id }]),
  remove: (kind, id) => change(kind, data[kind].filter((x) => x.id !== id)),
  newId: () => `new${++count}`,
};
