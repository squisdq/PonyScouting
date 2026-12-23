import { html, useState } from "../html.js";
import { searchEvents, getEvent } from "../ftcscout.js";
import { SEASONS } from "../constants.js";
import Modal from "./Modal.js";

export function EventSearch({ season: first, onPick }) {
  const [season, setSeason] = useState(first ?? SEASONS[0].y);
  const [q, setQ] = useState("");
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const search = async (e) => {
    e.preventDefault();
    const text = q.trim();
    if (!text) return;
    setBusy(true); setError(""); setResults([]);
    try {
      let found = await searchEvents(season, text);
      if (!found.length && /^[a-z0-9]{4,}$/i.test(text)) found = await getEvent(season, text.toUpperCase()).then((x) => [x], () => []);
      setResults(found);
      if (!found.length) setError("Nothing found. Try the city, or the event code from ftcscout.org.");
    } catch (err) { setError(`Search failed: ${err.message}.`); }
    setBusy(false);
  };

  return html`
    <div className="space-y-3">
      <form onSubmit=${search} className="space-y-3">
        <div className="flex gap-2">
          <input className="input" aria-label="Event name, city or code" placeholder="City, name or event code" value=${q} onChange=${(e) => setQ(e.target.value)} />
          <button disabled=${busy || !q.trim()} className="btn btn-sm shrink-0">${busy ? "…" : "Search"}</button>
        </div>
        <select aria-label="Season" className="input" value=${season} onChange=${(e) => { setSeason(Number(e.target.value)); setResults([]); }}>
          ${SEASONS.map((s) => html`<option key=${s.y} value=${s.y}>${s.label}</option>`)}
        </select>
      </form>
      ${error && html`<p className="err p-3 text-sm">${error}</p>`}
      <ul className="space-y-2">
        ${results.slice(0, 20).map((e) => html`<li key=${e.code}><button onClick=${() => onPick(e)} className="opt w-full text-left">
          <span className="block">${e.name}</span>
          <span className="block text-sm">${[e.code, e.city, e.country, e.start?.slice?.(0, 10)].filter(Boolean).join(" · ")}</span></button></li>`)}
      </ul>
    </div>`;
}

export default function EventLink({ current, onSave, onClose }) {
  return html`
    <${Modal} title="Find event" onClose=${onClose}>
      <div className="space-y-4">
        ${current && html`<p className="card flex items-center gap-2 p-3"><span className="min-w-0 flex-1">Now: <b>${current.name}</b></span>
          <button onClick=${() => onSave(null)} className="ghost-btn danger">Unlink</button></p>`}
        <${EventSearch} season=${current?.season} onPick=${onSave} />
      </div>
    <//>`;
}
