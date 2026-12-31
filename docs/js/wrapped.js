import { api, getEvent, normMatches } from "./ftcscout.js";
import { SEASONS } from "./constants.js";

export const year = 2026;
const hour = 3600000, day = 24 * hour;
const areas = { tot: "the overall ranking", auto: "autonomous", dc: "TeleOp", eg: "endgame" };
const cut = (id) => SEASONS.find((s) => s.y === id).label.split(" ").slice(1).join(" ");
const askTeam = (n) => api(`/teams/${n}`, day).then((r) => r.data);
const getTeam = (n) => askTeam(n).catch(() => new Promise((done) => setTimeout(done, 900)).then(() => askTeam(n)));
const getMatches = (n, s) => api(`/teams/${n}/matches?season=${s}`, hour).then((r) => r.data.filter((m) => !m.noShow && !m.dq));

function tally(matches, side) {
  const map = new Map();
  for (const m of matches) for (const n of m[side]) {
    const t = map.get(n) ?? { n, games: 0, wins: 0, losses: 0, points: 0 };
    t.games++; t.wins += m.diff > 0; t.losses += m.diff < 0; t.points += m.us;
    map.set(n, t);
  }
  return [...map.values()];
}

function pickType({ matches, wins, winRate, comebacks, close, skill, partners }) {
  if (winRate >= 75 && wins > 4) return { key: "royal", name: "Royal Pony", text: `You won ${winRate}% of your matches.` };
  if (comebacks > 2 && comebacks / wins >= 0.35) return { key: "comeback", name: "Comeback Pony", text: `Behind after autonomous, still won. ${comebacks} times.` };
  if (close > 3 && close / matches >= 0.25) return { key: "drama", name: "Drama Pony", text: `${close} matches ended within 15 points.` };
  if (skill === "auto") return { key: "autopilot", name: "Autopilot Pony", text: "You shine before anyone touches a gamepad." };
  if (skill === "dc") return { key: "gamepad", name: "Gamepad Pony", text: "TeleOp is your home." };
  if (skill === "eg") return { key: "last", name: "Last-Second Pony", text: "The endgame belongs to you." };
  return { key: "explorer", name: "Explorer Pony", text: `You teamed up with ${partners} different partners.` };
}

export function buildWrapped(matches, stats, awards) {
  const count = (fn) => matches.filter(fn).length;
  const allies = tally(matches, "partners"), rivals = tally(matches, "rivals");
  const wins = count((m) => m.diff > 0), winRate = Math.round((wins / matches.length) * 100);
  const ranks = Object.keys(areas).filter((k) => stats?.[k]?.rank && stats.count)
    .map((k) => ({ key: k, area: areas[k], rank: stats[k].rank, count: stats.count })).sort((a, b) => a.rank - b.rank);
  return {
    matches: matches.length, wins, winRate, minutes: Math.round(matches.length * 2.5),
    rays: matches.map((m) => ({ score: m.us, won: m.diff > 0 })),
    top: ranks[0]?.rank <= ranks[0]?.count / 2 ? ranks[0] : null,
    type: pickType({
      matches: matches.length, wins, winRate, partners: allies.length, skill: ranks.find((r) => r.key !== "tot")?.key,
      comebacks: count((m) => m.diff > 0 && m.auto < 0), close: count((m) => Math.abs(m.diff) <= 15),
    }),
    best: [...matches].sort((a, b) => b.us - a.us)[0],
    events: [...new Set(matches.map((m) => m.code))].map((code) => {
      const list = matches.filter((m) => m.code === code);
      return {
        name: list[0].event, games: list.length, wins: list.filter((m) => m.diff > 0).length, np: Math.round(list.reduce((sum, m) => sum + m.us, 0) / list.length),
        award: ["Winner", "Finalist"].find((type) => awards.some((a) => a.eventCode === code && a.type === type)),
      };
    }).sort((a, b) => b.np - a.np).slice(0, 5),
    herd: [...allies].sort((a, b) => b.games - a.games || b.wins - a.wins || b.points - a.points).slice(0, 5),
    soulmate: allies.filter((t) => t.wins).sort((a, b) => b.wins - a.wins || b.points / b.games - a.points / a.games)[0],
    nemesis: rivals.filter((t) => t.losses).sort((a, b) => b.losses - a.losses || a.wins - b.wins || b.games - a.games)[0],
  };
}

const phases = ["auto", "dc", "eg"];
const records = (key, season, skip, take, fields) => `${key}:tepRecords(season:${season},sortDir:Desc,region:All,type:All,remote:All,skip:${skip},take:${take}){data{data{${fields}}}}`;

async function locate({ city, state, country }) {
  const text = [city, ["USA", "Canada"].includes(country) && state, country].filter(Boolean).join(", ");
  const [spot] = (await api(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(text)}`, 90 * day)).data;
  return spot ? [Number(spot.lat), Number(spot.lon)] : city ? locate({ country }) : null;
}

function distance([a, b], [c, d]) {
  const r = Math.PI / 180;
  return Math.round((Math.acos(Math.sin(a * r) * Math.sin(c * r) + Math.cos(a * r) * Math.cos(c * r) * Math.cos((b - d) * r)) * 6371) / 10) * 10;
}

export async function findTwin({ number, season, stats, city: ownCity, state: ownState, country }) {
  if (!stats?.tot) return null;
  const ownSpot = locate({ city: ownCity, state: ownState, country }).catch(() => null);
  const spots = Array.from({ length: 11 }, (_, i) => Math.round(stats.tot.rank * 1.17 ** i) - 1);
  const probe = await api(`twinprobe:${number}:${season}`, day, `{${spots.map((s, i) => records(`p${i}`, season, s, 1, `stats{...on TeamEventStats${season}{opr{totalPointsNp}}}`)).join(" ")}}`);
  const place = spots.findIndex((_, i) => (probe.data.data[`p${i}`].data[0]?.data.stats?.opr?.totalPointsNp ?? -99) <= stats.tot.value);
  const from = Math.max(0, spots.at(place) - 100);
  const near = await api(`twin:${number}:${season}`, day, `{${[0, 1, 2, 3].map((i) => records(`r${i}`, season, from + i * 50, 50, `team{number name location{city state country} quickStats(season:${season}){auto{value} dc{value} eg{value}}}`)).join(" ")}}`);
  const total = phases.reduce((sum, k) => sum + Math.abs(stats[k].value), 0);
  const [best] = Object.values(near.data.data).flatMap((r) => r.data.map((x) => x.data.team))
    .filter((t) => t.quickStats && t.location.city && t.number !== number && t.location.country !== country)
    .map((t) => ({ ...t, alike: Math.round(100 - (100 * phases.reduce((sum, k) => sum + Math.abs(t.quickStats[k].value - stats[k].value), 0)) / total) }))
    .sort((a, b) => b.alike - a.alike);
  if (!(best?.alike >= 60)) return null;
  const { city, state, country: land } = best.location;
  const home = await ownSpot, spot = await locate({ city: city.trim(), state, country: land }).catch(() => null);
  return { number: best.number, name: best.name, alike: Math.min(99, best.alike), city: city.trim(), land: ["USA", "Canada"].includes(land) ? `${state}, ${land}` : land, home, spot, km: home && spot && distance(home, spot) };
}

export async function loadPacks(number) {
  const team = await getTeam(number);
  const packs = await Promise.all([year, year - 1].map(async (s) => ({ season: s, name: cut(s), matches: (await getMatches(number, s)).length })));
  return { number, name: team.name, city: team.city?.trim(), state: team.state, country: team.country, packs: packs.filter((p) => p.matches) };
}

export async function loadSeason(team, season) {
  const { number } = team;
  const [mine, stats, awards] = await Promise.all([
    getMatches(number, season),
    api(`/teams/${number}/quick-stats?season=${season}`, hour).then((r) => r.data).catch(() => null),
    api(`/teams/${number}/awards?season=${season}`, hour).then((r) => r.data).catch(() => []),
  ]);
  const matches = (await Promise.all([...new Set(mine.map((m) => m.eventCode))].map(async (code) => {
    const [{ data }, event] = await Promise.all([api(`/events/${season}/${code}/matches`, hour), getEvent(season, code).catch(() => null)]);
    const played = new Set(mine.filter((m) => m.eventCode === code).map((m) => m.matchId));
    return normMatches(data).filter((m) => played.has(m.id) && m.red.score?.total != null && m.blue.score?.total != null).map((m) => {
      const [us, them] = m.red.teams.some((t) => t.n === number) ? [m.red, m.blue] : [m.blue, m.red];
      const present = (side) => side.teams.filter((t) => t.n !== number && (side.teams.length < 3 || !t.off)).map((t) => t.n);
      return {
        code, event: event?.name ?? code, time: m.time ?? event?.start ?? "", us: us.score.np, them: them.score.np,
        diff: us.score.total - them.score.total, auto: (us.score.auto ?? 0) - (them.score.auto ?? 0), partners: present(us), rivals: present(them),
      };
    });
  }))).flat().sort((a, b) => a.time.localeCompare(b.time));
  if (!matches.length) throw new Error("no scores published for this season yet");

  const data = buildWrapped(matches, stats, awards);
  const people = new Set([...data.herd, data.soulmate, data.nemesis].filter(Boolean).map((t) => t.n).concat(data.best.partners));
  const names = Object.fromEntries(await Promise.all([...people].map(async (n) => [n, (await getTeam(n).catch(() => null))?.name ?? `Team ${n}`])));
  return { ...data, ...team, season, stats, seasonName: cut(season), names };
}
