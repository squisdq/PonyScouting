import { html, useState, useMemo } from "../html.js";
import { LEVEL_LABEL } from "../ftcscout.js";
import { forecast } from "../analytics.js";

const clock = (m) => (m.time ? new Date(m.time).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : "");

function Odds({ p }) {
  const red = Math.min(97, Math.max(3, Math.round(p.win * 100)));
  return html`
    <div className="space-y-1">
      <div className="flex justify-between text-sm"><span className="f-title">Red ${red}%</span><span className="f-title">Blue ${100 - red}%</span></div>
      <div className="odds" role="img" aria-label=${`Red ${red} percent, blue ${100 - red} percent`}><span style=${{ width: `${red}%` }}></span></div>
      <p className="muted text-center text-sm">Expected score ${Math.round(p.red)} : ${Math.round(p.blue)}${p.low ? " · Low data" : ""}</p>
    </div>`;
}

export default function MatchesTab({ matches, our, reports, nameOf, onScout, onOur }) {
  const upcoming = matches.filter((m) => !m.played);
  const has = (m) => [...m.red.teams, ...m.blue.teams].some((t) => t.n === our);
  const [view, setView] = useState(null);
  const shown = view ?? (upcoming.length ? "next" : "played");
  const F = useMemo(() => forecast(matches), [matches]);
  const mine = upcoming.find(has);
  const hero = mine ?? upcoming[0];

  if (!matches.length) return html`<div className="card space-y-3 p-8 text-center">
    <p className="text-lg">The match schedule is not published yet. It will appear here by itself.</p>
    <button onClick=${() => onScout(null)} className="btn">Scout without a schedule</button></div>`;

  const list = shown === "next" ? upcoming : shown === "played" ? matches.filter((m) => m.played).reverse() : matches.filter(has);
  const count = (m) => new Set(reports.filter((r) => r.order === m.order).map((r) => r.team)).size;

  const side = (s, name, won) => html`
    <div className=${`flex items-center justify-between gap-2 rounded-lg px-3 py-1.5 t-${name}`}>
      <span className="flex flex-wrap gap-x-3">${s.teams.map((t) => html`<span key=${t.n} className=${t.n === our ? "f-title ours" : ""}>${t.n}${t.off ? " (absent)" : ""}</span>`)}</span>
      ${s.score && html`<span className=${won ? "f-title" : ""}>${won ? "✓ " : ""}${s.score.total ?? "—"}</span>`}
    </div>`;

  const lane = (s, name) => html`<div className=${`min-w-0 rounded-xl p-3 t-${name}`}>
    ${s.teams.map((t) => html`<p key=${t.n} className="pb-1"><span className=${`f-title text-xl ${t.n === our ? "ours" : ""}`}>${t.n}</span><span className="block truncate text-sm">${nameOf(t.n)}</span></p>`)}</div>`;

  let lastLevel = null;
  return html`
    <div className="mx-auto max-w-2xl space-y-4">
      ${hero && html`<section className="card space-y-3 p-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="f-title text-2xl">${mine ? "Our next match" : "Next match"}</h2>
          <span className="f-title accent text-xl">${hero.label}${clock(hero) && ` · ${clock(hero)}`}</span>
        </div>
        <div className="grid grid-cols-2 gap-2">${lane(hero.red, "red")}${lane(hero.blue, "blue")}</div>
        ${F.out.has(hero.order) ? html`<${Odds} p=${F.out.get(hero.order)} />` : html`<p className="muted text-sm">The prediction appears after the first played matches.</p>`}
        <button onClick=${() => onScout(hero)} className="btn w-full">Scout this match</button>
        ${!our && html`<button onClick=${onOur} className="link w-full text-sm underline">Set our team number to see our matches first</button>`}
      </section>`}

      <div className="seg" style=${{ gridTemplateColumns: `repeat(${our ? 3 : 2}, 1fr)` }}>
        ${[["next", "Upcoming"], ["played", "Played"], our && ["our", "Ours"]].filter(Boolean).map(([k, t]) => html`
          <button key=${k} aria-pressed=${shown === k} onClick=${() => setView(k)} className=${`tab ${shown === k ? "tab-on" : ""}`}>${t}</button>`)}
      </div>
      ${F.total > 0 && html`<p className="muted text-center text-sm">Winner predicted correctly in ${F.hits} of ${F.total} matches</p>`}
      ${!list.length && html`<p className="card p-6 text-center">${shown === "next" ? "All matches have been played." : "Nothing here yet."}</p>`}

      ${list.map((m) => {
        const head = m.level !== lastLevel && m.level !== "Quals" ? html`<h3 className="f-title pb-2 text-xl">${LEVEL_LABEL[m.level] ?? m.level}</h3>` : null;
        lastLevel = m.level;
        const p = F.out.get(m.order), rs = m.red.score?.total, bs = m.blue.score?.total;
        return html`<div key=${m.order}>
          ${head}
          <article className="card space-y-2 p-3">
            <div className="flex items-center justify-between gap-2">
              <span><span className="f-title text-lg">${m.label}</span> <span className="muted text-sm">${clock(m)}</span></span>
              <button onClick=${() => onScout(m)} className="btn2" aria-label=${`Scout ${m.label}`}>Scout${count(m) ? ` · ${count(m)} done` : ""}</button>
            </div>
            ${side(m.red, "red", m.played && rs > bs)}${side(m.blue, "blue", m.played && bs > rs)}
            ${p && (m.played ? html`<p className="muted text-sm">We expected ${Math.round(p.red)} : ${Math.round(p.blue)}</p>` : html`<${Odds} p=${p} />`)}
          </article>
        </div>`;
      })}
      <button onClick=${() => onScout(null)} className="btn2 w-full">Scout a match that is not listed</button>
    </div>`;
}
