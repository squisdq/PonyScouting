import { html } from "../html.js";
import { KEY_LABEL } from "../analytics.js";
import { DRIVING_STYLES, STATES, TEXT_FIELDS } from "../constants.js";
import FieldCanvas from "./FieldCanvas.js";
import Menu from "./Menu.js";
import Modal from "./Modal.js";

const f1 = (v) => (v == null ? "—" : v.toFixed(1));

function Spark({ pts }) {
  const W = 320, H = 100, p = 10;
  const ys = pts.map((q) => q.contrib), lo = Math.min(...ys, 0), hi = Math.max(...ys, 1);
  const x = (i) => p + (i * (W - 2 * p)) / (pts.length - 1), y = (v) => H - p - ((v - lo) / (hi - lo)) * (H - 2 * p);
  return html`<svg viewBox=${`0 0 ${W} ${H}`} className="w-full" role="img" aria-label=${`Points per match: ${pts.map((q) => `${q.label} ${Math.round(q.contrib)}`).join(", ")}`}>
    <polyline points=${pts.map((q, i) => `${x(i)},${y(q.contrib)}`).join(" ")} fill="none" stroke="#ff008c" strokeWidth="2.5" />
    ${pts.map((q, i) => html`<circle key=${i} cx=${x(i)} cy=${y(q.contrib)} r="4" fill="#ff008c" />`)}
  </svg>`;
}

const Stat = ({ value, label }) => html`<div className="inset rounded-xl p-2 text-center"><p className="f-title text-2xl">${value}</p><p className="muted text-sm">${label}</p></div>`;

export default function TeamDetail({ team, ftc, an, keys, seen, onEdit, onField, onDelete, onDeleteReport, onClose }) {
  const notes = TEXT_FIELDS.filter((f) => team[f.key]?.trim());
  const m = team.fieldMap, drawn = m && (m.start || m.path?.length || m.zones?.length);
  return html`
    <${Modal} title=${`${team.number} ${team.name || ftc?.name || ""}`} onClose=${onClose}>
      <div className="space-y-5">
        <div className="flex items-center gap-2">
          <button onClick=${onEdit} className="btn2 tall flex-1">Edit notes</button>
          <button onClick=${onField} className="btn2 tall flex-1">Draw on field</button>
          <${Menu} items=${[{ text: "Delete team", danger: true, run: onDelete }]} />
        </div>

        ${(an || ftc?.rank != null) && html`<section className="space-y-2">
          <div className="grid grid-cols-3 gap-2">
            <${Stat} value=${an ? Math.round(an.power) : "—"} label="Power" />
            <${Stat} value=${ftc?.rank ?? "—"} label="Rank" />
            <${Stat} value=${ftc?.w != null ? `${ftc.w}-${ftc.l ?? 0}-${ftc.t ?? 0}` : "—"} label="Win-loss-tie" />
          </div>
          ${an?.seen > 0 && html`<p>Left the start in ${an.leave} of ${an.seen} matches, parked at the end in ${an.park} of ${an.seen}.</p>`}
          ${an?.series.length > 1 && html`<div><p className="label">Points added in each match</p><${Spark} pts=${an.series} /></div>`}
        </section>`}

        <section className="space-y-2">
          <h3 className="f-title text-xl">What scouts saw</h3>
          ${!seen
            ? html`<p className="muted">No match notes yet. Open Matches and tap Scout.</p>`
            : html`<div className="grid grid-cols-3 gap-2">
                <${Stat} value=${f1(seen.tips)} label="Tips per match" />
                <${Stat} value=${`${seen.park}/${seen.count}`} label="Parked" />
                <${Stat} value=${`${seen.fails}/${seen.count}`} label="Problems" />
              </div>
              <p>${seen.drive ? `Driving ${f1(seen.drive)} of 5. ` : ""}${seen.defense ? `Played defense in ${seen.defense} of ${seen.count}.` : ""}</p>
              <ul className="space-y-1">
                ${seen.list.map((r) => html`<li key=${r.id} className="inset flex items-center gap-2 rounded-xl py-1 pl-3">
                  <span className="min-w-0 flex-1"><span className="f-title">${r.match || "Match"}</span> ${[`${(r.autoTips || 0) + (r.tips || 0)} tips`, r.park && "parked", r.defense && "defense",
                    r.state !== "ok" && STATES.find((s) => s[0] === r.state)?.[1].toLowerCase()].filter(Boolean).join(", ")}
                    ${(r.note || r.by) && html`<span className="muted block text-sm">${[r.note, r.by].filter(Boolean).join(" — ")}</span>`}</span>
                  <button onClick=${() => onDeleteReport(r)} className="icon-btn tall" aria-label=${`Delete note for ${r.match || "match"}`}>×</button>
                </li>`)}
              </ul>`}
        </section>

        ${(notes.length > 0 || team.style || team.skill > 0 || team.scoreTypes?.length > 0) && html`<section className="space-y-2">
          <h3 className="f-title text-xl">Team notes</h3>
          <p className="flex flex-wrap items-center gap-2">
            ${team.style && html`<span className="chip" style=${{ background: DRIVING_STYLES[team.style] }}>${team.style}</span>`}
            ${team.skill > 0 && html`<span className="chip inset">Driving ${team.skill}/5</span>`}
            ${team.scoreTypes?.map((s) => html`<span key=${s} className="chip inset">${s}</span>`)}
          </p>
          <dl className="space-y-2">${notes.map((f) => html`<div key=${f.key} className=${f.key === "notes" ? "note p-2.5" : ""}>
            <dt className="muted text-sm">${f.label}</dt><dd className="whitespace-pre-wrap">${team[f.key]}</dd></div>`)}</dl>
        </section>`}

        ${drawn && html`<${FieldCanvas} value=${m} readOnly=${true} />`}

        ${an && html`<details><summary className="link cursor-pointer py-2">Detailed numbers</summary>
          <dl className="space-y-2 pt-2 text-sm">
            ${keys.map((k) => html`<div key=${k}><dt className="f-title">OPR ${KEY_LABEL[k]}: ${f1(an.opr[k])}</dt></div>`)}
            <p className="muted">OPR splits alliance scores between partners. Power is the same idea, but careful when there are few matches.</p>
            <div><dt className="f-title">EPA: ${f1(an.epa)}</dt><dd className="muted">Changes after every match, so it follows recent form. Our own formula, not Statbotics.</dd></div>
            <div><dt className="f-title">Consistency: ${an.ci ?? "—"}${an.ci != null ? " of 100" : ""}</dt><dd className="muted">Higher means similar results in every match.</dd></div>
          </dl></details>`}
      </div>
    <//>`;
}
