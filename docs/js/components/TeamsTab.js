import { html, useState, useMemo } from "../html.js";

const sorts = [["power", "Power"], ["rank", "Rank"], ["number", "Number"], ["todo", "To scout"]];

export default function TeamsTab({ cards, ftcMap, A, seen, our, event, onOpen, onAdd }) {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState(null);
  const by = sort ?? (A.teams.size ? "power" : "number");
  const top = Math.max(1, ...[...A.teams.values()].map((t) => t.power));

  const rows = useMemo(() => {
    const s = search.trim().toLowerCase();
    const key = {
      power: (c) => -(A.teams.get(c.number)?.power ?? -1e9),
      rank: (c) => ftcMap.get(c.number)?.rank ?? 1e9,
      number: (c) => c.number,
      todo: (c) => seen.get(c.number)?.count ?? 0,
    }[by];
    return cards.filter((c) => !s || String(c.number).includes(s) || (c.name || ftcMap.get(c.number)?.name || "").toLowerCase().includes(s)).sort((a, b) => key(a) - key(b) || a.number - b.number);
  }, [cards, search, by, A, ftcMap, seen]);

  if (!cards.length) return html`<div className="card space-y-3 p-8 text-center">
    <p className="text-lg">${event ? "The event has no teams yet. They will appear here, or add one yourself." : "No teams yet. Add the first one."}</p>
    <button onClick=${onAdd} className="btn">Add team</button></div>`;

  return html`
    <div className="mx-auto max-w-2xl space-y-3">
      <input type="search" aria-label="Search teams" placeholder="Team number or name" value=${search} onChange=${(e) => setSearch(e.target.value)} className="input" />
      <div className="tabs" role="group" aria-label="Sort by">
        ${sorts.map(([k, t]) => html`<button key=${k} aria-pressed=${by === k} onClick=${() => setSort(k)} className=${`tab ${by === k ? "tab-on" : ""}`}>${t}</button>`)}
      </div>
      <p className="muted text-sm">Power is how many points a robot usually adds to its alliance.</p>
      ${!rows.length && html`<p className="card p-6 text-center">No team matches “${search}”.</p>`}
      <ul className="card overflow-hidden">
        ${rows.map((c) => {
          const t = A.teams.get(c.number), f = ftcMap.get(c.number), r = seen.get(c.number);
          return html`<li key=${c.id} className="team-row">
            <button onClick=${() => onOpen(c.number)} className="flex w-full items-center gap-3 px-3 py-2.5 text-left">
              <span className="min-w-0 flex-1">
                <span className="block truncate"><span className=${`f-title text-xl ${c.number === our ? "ours" : "accent"}`}>${c.number}</span> ${c.name || f?.name}</span>
                <span className="muted block text-sm">${[f?.rank != null && `Rank ${f.rank}`, f?.w != null && `${f.w}-${f.l ?? 0}-${f.t ?? 0}`,
                  r ? `${r.count} scouted` : "not scouted", r?.fails && `⚠ ${r.fails} with problems`].filter(Boolean).join(" · ")}</span>
              </span>
              ${t && html`<span className="w-16 shrink-0 text-right"><span className="f-title text-2xl">${Math.round(t.power)}</span>
                <span className="power"><span style=${{ width: `${Math.max(3, (100 * t.power) / top)}%` }}></span></span></span>`}
            </button></li>`;
        })}
      </ul>
    </div>`;
}
