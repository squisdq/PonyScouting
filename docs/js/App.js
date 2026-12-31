import { html, React, useState, useEffect } from "./html.js";
import { loadWorkspaces, saveWorkspaces, getActiveCode, setActiveCode } from "./workspace.js";
import { demoTeam } from "./demo.js";
import AuthScreen from "./components/AuthScreen.js";
import SessionList from "./components/SessionList.js";
import SessionView from "./components/SessionView.js";
import Footer from "./components/Footer.js";
import Onboarding from "./components/Onboarding.js";
import Wrapped, { Snow } from "./components/Wrapped.js";

const readHash = () => window.location.hash.match(/^#\/s\/(.+)$/)?.[1] ?? (window.location.hash === "#/demo" ? "demo" : window.location.hash.startsWith("#/wrapped") ? window.location.hash : null);

export default function App() {
  const [list, setList] = useState(loadWorkspaces);
  const [active, setActive] = useState(getActiveCode);
  const [sessionId, setSessionId] = useState(readHash);
  const [guide, setGuide] = useState(false);

  useEffect(() => {
    const onChange = () => setSessionId(readHash());
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);

  const ws = list.find((w) => w.code === active) ?? null;
  const commit = (l, a) => { saveWorkspaces(l); setActiveCode(a); setList(l); setActive(a); window.location.hash = ""; };
  const enter = (w) => commit([...list.filter((x) => x.code !== w.code), w], w.code);
  const switchTo = (code) => commit(list, code);
  const leave = (code) => { const l = list.filter((w) => w.code !== code); commit(l, l[0]?.code ?? null); };

  const demo = window.location.hash === "#/demo";
  const wrapped = sessionId?.startsWith("#/wrapped");
  const inSession = demo || wrapped || (ws && sessionId);
  const goHome = () => (window.location.hash = "");

  const page = wrapped
    ? html`<${Wrapped} key=${sessionId} number=${sessionId.match(/\/(\d+)$/)?.[1]} suggested=${ws?.number} onBack=${goHome} />`
    : demo
    ? html`<${SessionView} key="demo" ws=${demoTeam} sessionId="demo" onBack=${goHome} onGuide=${() => setGuide(true)} />`
    : !ws
    ? html`<${AuthScreen} onEnter=${enter} />`
    : sessionId
    ? html`<${SessionView} key=${ws.code + sessionId} ws=${ws} sessionId=${sessionId} onBack=${goHome} onGuide=${() => setGuide(true)} />`
    : html`<${SessionList} ws=${ws} workspaces=${list} onOpen=${(id) => (window.location.hash = `#/s/${id}`)}
             onEnter=${enter} onSwitch=${switchTo} onLeave=${leave} />`;

  return html`<${React.Fragment}>${inSession ? page : html`<div className="night">${page}<${Snow} /><${Footer} onGuide=${() => setGuide(true)} /></div>`}${guide && html`<${Onboarding} onClose=${() => setGuide(false)} />`}<//>`;
}
