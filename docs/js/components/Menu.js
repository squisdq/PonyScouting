import { html, useState } from "../html.js";

export default function Menu({ items, label = "More actions" }) {
  const [open, setOpen] = useState(false);
  return html`
    <div className="relative shrink-0" onKeyDown=${(e) => e.key === "Escape" && setOpen(false)}>
      <button onClick=${() => setOpen(!open)} className="menu-btn" aria-label=${label} aria-expanded=${open}>⋯</button>
      ${open && html`
        <div className="fixed inset-0 z-30" onClick=${() => setOpen(false)}></div>
        <div className="menu panel">
          ${items.filter(Boolean).map((it) => html`<button key=${it.text} disabled=${it.off} onClick=${() => { setOpen(false); it.run(); }}
            className=${`menu-item ${it.danger ? "danger" : ""}`}>${it.text}</button>`)}
        </div>`}
    </div>`;
}
