import { html, React, useState } from "../html.js";
import { STATES } from "../constants.js";
import Modal from "./Modal.js";

const empty = { autoTips: 0, tips: 0, park: false, defense: false, state: "ok", drive: 0, note: "" };
const savedName = () => { try { return localStorage.getItem("pony.by") || ""; } catch { return ""; } };

function Counter({ label, value, onChange }) {
  return html`
    <div className="counter">
      <span className="f-title">${label}</span>
      <div className="flex items-center gap-2">
        <button type="button" className="step" disabled=${!value} onClick=${() => onChange(value - 1)} aria-label=${`${label}: minus one`}>−</button>
        <output className="f-title w-10 text-center text-3xl">${value}</output>
        <button type="button" className="step step-plus" onClick=${() => onChange(value + 1)} aria-label=${`${label}: plus one`}>+</button>
      </div>
    </div>`;
}

export default function ReportForm({ match, reports, nameOf, onSave, onClose }) {
  const robots = match ? [...match.red.teams.map((t) => ({ n: t.n, side: "red" })), ...match.blue.teams.map((t) => ({ n: t.n, side: "blue" }))] : [];
  const [team, setTeam] = useState(null);
  const [typed, setTyped] = useState({ team: "", match: "" });
  const [form, setForm] = useState(empty);
  const [by, setBy] = useState(savedName);
  const [done, setDone] = useState([]);
  const top = React.useRef(null);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const scouted = (n) => done.includes(n) || reports.some((r) => r.team === n && r.order === match?.order);
  const next = robots.find((r) => r.n !== team && !scouted(r.n));
  const number = match ? team : /^\d+$/.test(typed.team.trim()) ? Number(typed.team) : null;

  const save = (more) => {
    try { localStorage.setItem("pony.by", by.trim()); } catch {}
    onSave({ ...form, note: form.note.trim(), by: by.trim(), team: number, match: match ? match.label : typed.match.trim(), order: match ? match.order : null });
    if (!more) return onClose();
    setDone([...done, team]);
    setForm(empty);
    setTeam(match ? next.n : null);
    setTyped({ ...typed, team: "" });
    top.current.scrollIntoView({ block: "end" });
  };

  return html`
    <${Modal} title=${match ? `Scout ${match.label}` : "Scout a match"} onClose=${onClose}>
      <div className="space-y-4">
        <div ref=${top} className="-mb-4"></div>
        ${match
          ? html`<div>
              <span className="label">Which robot are you watching?</span>
              <div className="grid grid-cols-2 gap-2">
                ${robots.map((r) => html`<button type="button" key=${r.n} aria-pressed=${team === r.n} onClick=${() => { setTeam(r.n); if (team !== r.n) setForm(empty); }}
                  className=${`robot robot-${r.side} ${team === r.n ? "robot-on" : ""}`}>
                  <span className="f-title block text-xl">${r.n}${scouted(r.n) ? " ✓" : ""}</span>
                  <span className="block truncate text-sm">${nameOf(r.n) || r.side}</span></button>`)}
              </div>
            </div>`
          : html`<div className="grid grid-cols-2 gap-2">
              <div><label className="label" htmlFor="rteam">Team number</label>
                <input id="rteam" className="input" inputMode="numeric" placeholder="12345" value=${typed.team} onChange=${(e) => setTyped({ ...typed, team: e.target.value })} /></div>
              <div><label className="label" htmlFor="rmatch">Match</label>
                <input id="rmatch" className="input" placeholder="Q14" value=${typed.match} onChange=${(e) => setTyped({ ...typed, match: e.target.value })} /></div>
            </div>`}

        ${number && html`
          <${Counter} label="Tips in auto" value=${form.autoTips} onChange=${(v) => set("autoTips", v)} />
          <${Counter} label="Tips in TeleOp" value=${form.tips} onChange=${(v) => set("tips", v)} />
          <div className="grid grid-cols-2 gap-2">
            ${[["park", "Parked"], ["defense", "Played defense"]].map(([k, text]) => html`
              <button type="button" key=${k} aria-pressed=${form[k]} onClick=${() => set(k, !form[k])} className=${`opt tall ${form[k] ? "opt-on" : ""}`}>${form[k] ? "✓ " : ""}${text}</button>`)}
          </div>
          <div>
            <span className="label">How did the robot work?</span>
            <div className="grid grid-cols-3 gap-2">
              ${STATES.map(([k, text]) => html`<button type="button" key=${k} aria-pressed=${form.state === k} onClick=${() => set("state", k)}
                className=${`opt tall ${form.state === k ? "opt-on" : ""}`}>${text}</button>`)}
            </div>
          </div>
          <div>
            <span className="label">Driving${form.drive ? `: ${form.drive} of 5` : " (skip if you are not sure)"}</span>
            <div className="grid grid-cols-5 gap-2">
              ${[1, 2, 3, 4, 5].map((n) => html`<button type="button" key=${n} aria-label=${`${n} out of 5`} onClick=${() => set("drive", form.drive === n ? 0 : n)}
                className=${`opt tall text-2xl leading-none ${n <= form.drive ? "star-on" : "star-off"}`}>★</button>`)}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <input className="input col-span-2" aria-label="Note" placeholder="Note (optional)" value=${form.note} onChange=${(e) => set("note", e.target.value)} />
            <input className="input" aria-label="Your initials" placeholder="Initials" maxLength="4" value=${by} onChange=${(e) => setBy(e.target.value)} />
          </div>
          <div className="flex gap-2">
            ${(next || !match) && html`<button type="button" onClick=${() => save(true)} className="btn2 tall flex-1">Save & next robot</button>`}
            <button type="button" onClick=${() => save(false)} className="btn flex-1">Save</button>
          </div>`}
      </div>
    <//>`;
}
