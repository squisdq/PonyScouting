import { api } from "./ftcscout.js";
import { SEASONS } from "./constants.js";

export const year = 2026;
const hour = 3600000, day = 24 * hour, seasons = [year, year - 1];
const areas = { tot: "the overall ranking", auto: "autonomous", dc: "TeleOp", eg: "endgame" };
const cut = (id) => SEASONS.find((s) => s.y === id).label.split(" ").slice(1).join(" ");

const ask = (key, age, query, tries = 3) => api(key, age, query).then((r) => r.data.data).catch((e) => {
  if (!tries || !navigator.onLine) throw e;
  return new Promise((done) => setTimeout(done, 4000)).then(() => ask(key, age, query, tries - 1));
});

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
  const text = [city?.trim(), ["USA", "Canada"].includes(country) && state, country].filter(Boolean).join(", ");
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
  const probe = await ask(`twinprobe:${number}:${season}`, day, `{${spots.map((s, i) => records(`p${i}`, season, s, 1, `stats{...on TeamEventStats${season}{opr{totalPointsNp}}}`)).join(" ")}}`);
  const place = spots.findIndex((_, i) => (probe[`p${i}`].data[0]?.data.stats?.opr?.totalPointsNp ?? -99) <= stats.tot.value);
  const from = Math.max(0, spots.at(place) - 100);
  const near = await ask(`twin:${number}:${season}`, day, `{${[0, 1, 2, 3].map((i) => records(`r${i}`, season, from + i * 50, 50, `team{number name location{city state country} quickStats(season:${season}){auto{value} dc{value} eg{value}}}`)).join(" ")}}`);
  const total = phases.reduce((sum, k) => sum + Math.abs(stats[k].value), 0);
  const [best] = Object.values(near).flatMap((r) => r.data.map((x) => x.data.team))
    .filter((t) => t.quickStats && t.location.city && t.number !== number && t.location.country !== country)
    .map((t) => ({ ...t, alike: Math.round(100 - (100 * phases.reduce((sum, k) => sum + Math.abs(t.quickStats[k].value - stats[k].value), 0)) / total) }))
    .sort((a, b) => b.alike - a.alike);
  if (!(best?.alike >= 60)) return null;
  const { city, state, country: land } = best.location;
  const home = await ownSpot, spot = await locate(best.location).catch(() => null);
  return { number: best.number, name: best.name, alike: Math.min(99, best.alike), city: city.trim(), land: ["USA", "Canada"].includes(land) ? `${state}, ${land}` : land, home, spot, km: home && spot && distance(home, spot) };
}

const score = "{totalPoints totalPointsNp autoPoints}";
const loadYear = (number, s) => ask(`wrapped:${number}:${s}`, hour, `{teamByNumber(number:${number}){number name location{city state country} awards(season:${s}){eventCode type} quickStats(season:${s}){count tot{value rank} auto{value rank} dc{value rank} eg{value rank}} matches(season:${s}){noShow dq match{actualStartTime scheduledStartTime event{code name start} scores{...on MatchScores${s}{red${score} blue${score}}} teams{teamNumber alliance noShow onField team{name}}}}}}`).then((r) => r.teamByNumber);

function readMatches({ number, matches }) {
  return matches.filter((m) => !m.noShow && !m.dq && m.match?.scores?.red && m.match.scores.blue).map(({ match }) => {
    const { event, scores, teams } = match, ours = teams.find((t) => t.teamNumber === number).alliance;
    const us = scores[ours === "Red" ? "red" : "blue"], them = scores[ours === "Red" ? "blue" : "red"];
    const side = (mine) => {
      const list = teams.filter((t) => (t.alliance === ours) === mine), known = list.length > 2 && list.some((t) => t.onField);
      return list.filter((t) => t.teamNumber !== number && (!known || (t.onField && !t.noShow))).map((t) => t.teamNumber);
    };
    return {
      code: event.code, event: event.name, time: match.actualStartTime ?? match.scheduledStartTime ?? event.start, us: us.totalPointsNp, them: them.totalPointsNp,
      diff: us.totalPoints - them.totalPoints, auto: us.autoPoints - them.autoPoints, partners: side(true), rivals: side(false),
    };
  }).sort((a, b) => a.time.localeCompare(b.time));
}

export async function loadPacks(number) {
  const years = await Promise.all(seasons.map((season) => loadYear(number, season)));
  if (!years[0]) throw new Error("not found (404)");
  return { number, name: years[0].name, packs: years.map((team, i) => ({ team, season: seasons[i], name: cut(seasons[i]), matches: readMatches(team).length })).filter((p) => p.matches) };
}

export async function loadSeason({ packs }, season) {
  const { team } = packs.find((p) => p.season === season), { number, name, location, matches, quickStats: stats, awards } = team;
  const names = Object.fromEntries(matches.flatMap((m) => m.match?.teams ?? []).map((t) => [t.teamNumber, t.team?.name ?? `Team ${t.teamNumber}`]));
  return { ...buildWrapped(readMatches(team), stats, awards), ...location, number, name, season, stats, seasonName: cut(season), names };
}
