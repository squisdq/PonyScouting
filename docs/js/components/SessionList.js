import { html, useState, useEffect } from "../html.js";
import { db, collection, doc, onSnapshot, orderBy, query, serverTimestamp, setDoc } from "../firebase.js";
import { deleteSession } from "../store.js";
import { fmtCode } from "../workspace.js";
import Modal from "./Modal.js";
import AuthScreen from "./AuthScreen.js";
import { EventSearch } from "./EventLink.js";
import Menu from "./Menu.js";
import { WrappedLink } from "./Wrapped.js";

function AccountModal({ ws, workspaces, onClose, onEnter, onSwitch, onLeave }) {
  const [show, setShow] = useState(false);
  const [adding, setAdding] = useState(false);
  const [copied, setCopied] = useState(false);
  const others = workspaces.filter((w) => w.code !== ws.code);
  const copy = async () => { try { await navigator.clipboard.writeText(fmtCode(ws.code)); setCopied(true); } catch {} };

  if (adding) return html`<${Modal} title="Add a team" onClose=${() => setAdding(false)}><${AuthScreen} compact=${true} onEnter=${onEnter} /><//>`;
  return html`
    <${Modal} title=${ws.name} onClose=${onClose}>
      <div className="space-y-4">
        <div>
          <span className="label">Access code${ws.number ? ` · team ${ws.number}` : ""}</span>
          <p className="code-box card p-3 text-center text-2xl">${show ? fmtCode(ws.code) : "••••-••••-••••"}</p>
          <div className="mt-2 flex gap-2">
            <button onClick=${() => setShow(!show)} className="btn2">${show ? "Hide" : "Show"}</button>
            <button onClick=${copy} className="btn2">${copied ? "Copied ✓" : "Copy"}</button>
          </div>
        </div>
        ${others.length > 0 && html`<div>
          <span className="label">Other teams on this device</span>
          <div className="space-y-2">${others.map((w) => html`<button key=${w.code} onClick=${() => onSwitch(w.code)} className="opt w-full text-left">${w.name}</button>`)}</div>
        </div>`}
        <button onClick=${() => setAdding(true)} className="btn2 w-full">Join another team / create a new one</button>
        <button onClick=${() => { if (window.confirm("Leave this team on this device? You will need the code to join again.")) onLeave(ws.code); }}
                className="ghost-btn danger w-full text-center">Leave this team on this device</button>
      </div>
    <//>`;
}

export default function SessionList({ ws, workspaces, onOpen, onEnter, onSwitch, onLeave }) {
  const [sessions, setSessions] = useState(null);
  const [open, setOpen] = useState(false);
  const [account, setAccount] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const col = ["workspaces", ws.code, "sessions"];

  useEffect(() => {
    setSessions(null);
    const q = query(collection(db, ...col), orderBy("createdAt", "desc"));
    return onSnapshot(q, (snap) => setSessions(snap.docs.map((d) => ({ id: d.id, ...d.data() }))), (e) => setError(e.message));
  }, [ws.code]);

  const create = (title, event = null) => {
    if (!title.trim()) return;
    const ref = doc(collection(db, ...col));
    setDoc(ref, { name: title.trim(), createdAt: serverTimestamp(), ourTeam: ws.number ?? null, event, synced: false }).catch((err) => setError(err.message));
    setOpen(false); setName("");
    onOpen(ref.id);
  };

  const remove = (s) => {
    if (window.confirm(`Delete “${s.name}” with all its teams and match notes? This cannot be undone.`)) deleteSession(ws.code, s.id, (e) => setError(e.message)).catch((e) => setError(e.message));
  };

  const date = (s) =>
    s.createdAt?.toDate().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) ?? "saving…";

  return html`
    <div className="home-list mx-auto max-w-3xl px-5 pb-10 pt-14">
      <header className="mb-8">
        <h1 className="f-title text-5xl leading-tight sm:text-6xl">Pony Scouting</h1>
        <p className="mt-2 text-xl">Choose a competition or add a new one</p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button onClick=${() => setOpen(true)} className="btn">New session</button>
          <button onClick=${() => setAccount(true)} className="btn2">👥 ${ws.name}</button>
        </div>
      </header>

      <${WrappedLink} number=${ws.number} />

      ${error && html`<p className="err mb-4 p-3">Firebase error: ${error}</p>`}

      ${sessions === null
        ? html`<p className="text-lg">loading…</p>`
        : sessions.length === 0
        ? html`<p className="card p-8 text-center text-lg">No competitions yet. Tap “New session” and find your event.</p>`
        : html`<ul className="grid gap-8 sm:grid-cols-2">
            ${sessions.map((s) => html`
              <li key=${s.id} className="relative">
                <button onClick=${() => onOpen(s.id)} className="card block w-full p-4 pr-16 text-left">
                  <span className="f-title block text-4xl leading-tight">${s.name}</span>
                  <span className="mt-1 block text-lg">${date(s)}</span>
                </button>
                <div className="absolute right-2 top-2"><${Menu} label=${`Actions for ${s.name}`} items=${[{ text: "Delete session", danger: true, run: () => remove(s) }]} /></div>
              </li>`)}
          </ul>`}

      ${open && html`
        <${Modal} title="New session" onClose=${() => setOpen(false)}>
          <div className="space-y-4">
            <p>Find your event. Teams and the schedule are added for you.</p>
            <${EventSearch} onPick=${(e) => create(e.name, e)} />
            <details>
              <summary className="link cursor-pointer py-2">Create without event</summary>
              <form onSubmit=${(e) => { e.preventDefault(); create(name); }} className="flex gap-2 pt-2">
                <input className="input" aria-label="Competition name" placeholder="Competition name" value=${name} onChange=${(e) => setName(e.target.value)} />
                <button disabled=${!name.trim()} className="btn2 shrink-0">Create</button>
              </form>
            </details>
          </div>
        <//>`}

      ${account && html`<${AccountModal} ws=${ws} workspaces=${workspaces} onClose=${() => setAccount(false)}
                           onEnter=${(w) => { setAccount(false); onEnter(w); }} onSwitch=${onSwitch} onLeave=${onLeave} />`}
    </div>`;
}
