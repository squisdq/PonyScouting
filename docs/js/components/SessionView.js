import { html, React, useState, useEffect, useMemo } from "../html.js";
import { openSession } from "../store.js";
import { demoCode } from "../demo.js";
import { useOnline, useEventData } from "../hooks.js";
import { analyze, summarize } from "../analytics.js";
import { toggleTheme } from "./ThemeToggle.js";
import TeamsTab from "./TeamsTab.js";
import TeamDetail from "./TeamDetail.js";
import TeamForm from "./TeamForm.js";
import FieldEditor from "./FieldEditor.js";
import EventLink from "./EventLink.js";
import MatchesTab from "./MatchesTab.js";
import AlliancePanel from "./AlliancePanel.js";
import ReportForm from "./ReportForm.js";
import Menu from "./Menu.js";
import Modal from "./Modal.js";

const TABS = [["matches", "Matches", "M4 6h16M4 12h16M4 18h10"], ["teams", "Teams", "M5 20V10M12 20V4M19 20v-7"], ["pick", "Alliance", "M12 4l2.4 5 5.6.7-4.100 3.800 1.100 5.500-5-2.800-5 2.800 1.100-5.500L4 9.700 9.600 9z"]];

export default function SessionView({ ws, sessionId, onBack, onGuide }) {
  const store = useMemo(() => openSession(ws.code, sessionId), [ws.code, sessionId]);
  const [session, setSession] = useState(undefined);
  const [cards, setCards] = useState([]);
  const [reports, setReports] = useState([]);
  const [ready, setReady] = useState(false);
  const [tab, setTab] = useState("matches");
  const [scouting, setScouting] = useState(null);
  const [openTeam, setOpenTeam] = useState(null);
  const [editing, setEditing] = useState(null);
  const [fieldFor, setFieldFor] = useState(null);
  const [linking, setLinking] = useState(false);
  const [toast, setToast] = useState(null);
  const [error, setError] = useState("");
  const online = useOnline();
  const fail = (e) => setError(e.message);

  useEffect(() => {
    const stops = [
      store.watch("session", setSession, fail),
      store.watch("teams", (l) => { setCards(l); setReady(true); }, fail),
      store.watch("reports", setReports, fail),
    ];
    document.body.classList.add("calm");
    return () => { stops.forEach((stop) => stop()); document.body.classList.remove("calm"); };
  }, [store]);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 7000);
    return () => clearTimeout(id);
  }, [toast]);

  const event = session?.event ?? null;
  const ev = useEventData(event);
  const A = useMemo(() => analyze(ev.matches), [ev.matches]);
  const seen = useMemo(() => summarize(reports), [reports]);
  const our = session?.ourTeam ?? ws.number ?? null;
  const cardMap = useMemo(() => new Map(cards.map((c) => [c.number, c])), [cards]);
  const ftcMap = useMemo(() => new Map(ev.teams.map((t) => [t.number, t])), [ev.teams]);
  const nameOf = (n) => cardMap.get(n)?.name || ftcMap.get(n)?.name || "";
  const patch = (value) => store.patch(value).catch(fail);

  const pending = useMemo(() => ev.teams.filter((t) => !cardMap.has(t.number) || (!cardMap.get(t.number).name?.trim() && t.name)), [ev.teams, cardMap]);
  const syncCards = () => pending.forEach((t) => store.save("teams", String(t.number), { number: t.number, name: t.name || "", fromFtc: true }).catch(fail));
  useEffect(() => {
    if (ready && event && !session.synced && ev.teams.length) { syncCards(); patch({ synced: true }); }
  }, [ready, event?.code, session?.synced, ev.teams.length]);

  const remove = (kind, item, text) => {
    store.remove(kind, item.id).catch(fail);
    setToast({ text, undo: () => store.save(kind, item.id, item).catch(fail) });
  };
  const saveReport = (report) => {
    const id = store.newId();
    store.save("reports", id, report).catch(fail);
    if (!cardMap.has(report.team)) store.save("teams", String(report.team), { number: report.team, name: nameOf(report.team) }).catch(fail);
    setToast({ text: `Saved ${report.team}${report.match ? ` in ${report.match}` : ""}`, undo: () => store.remove("reports", id).catch(fail) });
  };

  if (session === null) return html`<div className="p-8 text-center">
    <p className="mb-4 text-lg">Session not found (it may have been deleted).</p>
    <button onClick=${onBack} className="btn">Back to sessions</button></div>`;

  const team = cardMap.get(openTeam);
  const demo = ws.code === demoCode;
  return html`
    <div className="session mx-auto max-w-5xl px-4">
      <header className="sticky-bar sticky top-0 z-20 -mx-4 mb-4 flex items-center gap-2 px-3">
        <button onClick=${onBack} className="menu-btn" aria-label=${demo ? "Exit demo" : "All sessions"}>←</button>
        <h1 className="f-title min-w-0 flex-1 truncate text-2xl">${session?.name ?? "…"}</h1>
        <${Menu} items=${[
          event && { text: ev.loading ? "Refreshing…" : "Refresh results", run: ev.reload, off: ev.loading || !online },
          { text: "Add team", run: () => setEditing({}) },
          event && pending.length > 0 && { text: `Add event teams (${pending.length})`, run: syncCards },
          !demo && { text: event ? "Change event" : "Find event", run: () => setLinking(true) },
          { text: "Light / dark theme", run: toggleTheme },
          { text: "How it works", run: onGuide },
        ]} />
      </header>

      <div className="mx-auto mb-4 max-w-2xl space-y-2 empty:hidden">
        ${demo && html`<p className="banner">This is a demo with made-up teams. Try anything: your changes disappear when you reload.</p>`}
        ${!online && html`<p className="banner">No connection. Keep scouting: everything is saved on this device and sent later.</p>`}
        ${event && ev.stale && html`<p className="banner">Results from ${new Date(ev.t).toLocaleString("en-GB")}. They will update when you are online.</p>`}
        ${ev.error && html`<p className="err p-3">Could not load results: ${ev.error}. <button onClick=${ev.reload} className="underline">Try again</button></p>`}
        ${error && html`<p className="err p-3">Could not sync: ${error}</p>`}
      </div>

      <main>
        ${session === undefined || (tab === "matches" && ev.loading && !ev.matches.length) ? html`<p className="p-8 text-center text-lg">Loading…</p>`
          : tab === "matches" ? (event
            ? html`<${MatchesTab} matches=${ev.matches} our=${our} reports=${reports} nameOf=${nameOf} onScout=${(m) => setScouting({ match: m })} onOur=${() => setTab("pick")} />`
            : html`<div className="card mx-auto max-w-2xl space-y-3 p-8 text-center">
                <p className="text-lg">Find your event to get the schedule, results and predictions.</p>
                <button onClick=${() => setLinking(true)} className="btn w-full">Find event</button>
                <button onClick=${() => setScouting({ match: null })} className="btn2 w-full">Scout without a schedule</button></div>`)
          : tab === "teams" ? html`<${TeamsTab} cards=${cards} ftcMap=${ftcMap} A=${A} seen=${seen} our=${our} event=${event} onOpen=${setOpenTeam} onAdd=${() => setEditing({})} />`
          : html`<${AlliancePanel} A=${A} cards=${cards} seen=${seen} our=${our} picks=${session.picks ?? []} nameOf=${nameOf}
              onOur=${(n) => patch({ ourTeam: n })} onPicks=${(l) => patch({ picks: l })} />`}
      </main>

      <nav className="bottom-bar" aria-label="Sections">
        ${TABS.map(([k, text, icon]) => html`<button key=${k} aria-current=${tab === k ? "page" : undefined} onClick=${() => { setTab(k); window.scrollTo(0, 0); }} className=${`bottom-tab ${tab === k ? "bottom-on" : ""}`}>
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d=${icon} /></svg>${text}</button>`)}
      </nav>

      ${team && !editing && !fieldFor && html`<${TeamDetail} team=${team} ftc=${ftcMap.get(team.number)} an=${A.teams.get(team.number)} keys=${A.keys} seen=${seen.get(team.number)}
        onEdit=${() => setEditing(team)} onField=${() => setFieldFor(team)} onClose=${() => setOpenTeam(null)}
        onDelete=${() => { remove("teams", team, `Deleted team ${team.number}`); setOpenTeam(null); }}
        onDeleteReport=${(r) => remove("reports", r, `Deleted note for ${r.match || "match"}`)} />`}
      ${scouting && html`<${ReportForm} match=${scouting.match} reports=${reports} nameOf=${nameOf} onSave=${saveReport} onClose=${() => setScouting(null)} />`}
      ${editing && html`<${Modal} title=${editing.id ? `Team ${editing.number}` : "New team"} onClose=${() => setEditing(null)}>
        <${TeamForm} store=${store} initial=${editing.id ? editing : null} existingNumbers=${cards.map((c) => c.id)} onDone=${() => setEditing(null)} onError=${fail} /><//>`}
      ${fieldFor && html`<${FieldEditor} store=${store} team=${fieldFor} onClose=${() => setFieldFor(null)} onError=${fail} />`}
      ${linking && html`<${EventLink} current=${event} onSave=${(e) => { patch({ event: e, synced: false }); setLinking(false); }} onClose=${() => setLinking(false)} />`}
      ${toast && html`<div className=${`toast ${scouting || team ? "toast-top" : ""}`} role="status"><span className="min-w-0 flex-1 truncate">${toast.text}</span>
        <button onClick=${() => { toast.undo(); setToast(null); }} className="f-title underline">Undo</button></div>`}
    </div>`;
}
