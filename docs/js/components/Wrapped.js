import { html, React, useState, useEffect, useMemo } from "../html.js";
import { loadPacks, loadSeason, findTwin, year } from "../wrapped.js";
import { themes, shape, skyCss } from "../wrappedArt.js";
import { buildCards, cardSvg, drawPoster } from "../wrappedCards.js";
import { play, music, mute, isMuted, warm, hush } from "../wrappedSound.js";
import { makeGlobe, warmEarth, landing } from "../wrappedGlobe.js";

function Globe({ options, style }) {
  const canvas = React.useRef();
  useEffect(() => {
    let frame, live = true;
    const begin = performance.now(), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const trot = still ? 0 : setInterval(() => play("hoof"), 288), land = setTimeout(() => { clearInterval(trot); play("found"); }, still ? 0 : landing * 1000);
    makeGlobe(options, canvas.current.width).then((draw) => {
      const tick = (now) => {
        if (!live) return;
        draw(canvas.current.getContext("2d"), still ? landing + 0.5 : (now - begin) / 1000);
        if (!still) frame = requestAnimationFrame(tick);
      };
      tick(performance.now());
    }).catch(() => {});
    return () => { live = false; cancelAnimationFrame(frame); clearInterval(trot); clearTimeout(land); };
  }, []);
  return html`<canvas ref=${canvas} width="560" height="560" className="shape globe" style=${style}></canvas>`;
}

const Shapes = ({ list }) => list.map((p, i) => {
  const style = { "--x": `${p.x / 3.6}%`, "--big": p.keep ? 1 : 1.15, "--away": `${p.keep ? 0 : (p.x + p.w / 2 - 180) / 2.4}%`, top: `${p.y / 6.4}%`, width: `${p.w / 3.6}%`, "--turn": `${p.turn}deg`, "--i": i };
  return p.globe ? html`<${Globe} key=${i} options=${p.globe} style=${style} />` : html`<img key=${i} className="shape" src=${p.src} alt="" draggable=${false} style=${style} />`;
});

export const Snow = () => html`
    <div className="snow" aria-hidden="true">${Array.from({ length: 45 }, (_, i) => html`<i key=${i} style=${{ left: `${(i * 37.7) % 100}%`, "--size": `${3 + (i * 7) % 6}px`, "--time": `${8 + (i * 5) % 9}s`, "--delay": `${-(i * 3.7) % 17}s`, "--drift": `${(i * 29) % 80 - 40}px` }}></i>`)}</div>`;

function Winter() {
  const [hops, setHops] = useState(0);
  return html`
    <div className="winter">
      <img src=${shape("tree").src} alt="" />
      <button className="hop" onClick=${() => { play("hop"); setHops(hops + 1); }} aria-label="Pony"><img key=${hops} className=${hops ? "hopping" : ""} src=${shape(hops > 6 ? "ponyD" : "ponyB").src} alt="" /></button>
    </div>`;
}

export function WrappedLink({ number }) {
  return html`
    <div className="wrap-home mb-6"><${Winter} /><a href=${`#/wrapped${number ? `/${number}` : ""}`} className="wrap-link" style=${{ background: skyCss(themes[2026].skies[0]) }}>
      ${[["hex", "-3rem", "8.2rem", "7.5rem"], ["cloudP", "7rem", "-1rem", "7rem"], ["ponyB", ".9rem", ".5rem", "10.5rem"]].map(([n, top, right, width]) => html`<img key=${n} src=${shape(n).src} alt="" style=${{ top, right, width }} />`)}
      <span className="f-title block text-3xl leading-none">${year}<br />wrapped</span>
      <span className="mt-2 block text-lg">Your season<br />as a story</span>
    </a></div>`;
}

function Share({ card, data, onClose }) {
  const [post, setPost] = useState(false);
  const [files, setFiles] = useState(null);
  const [status, setStatus] = useState("");

  useEffect(() => {
    let made = [];
    Promise.all([false, true].map(async (p) => {
      const blob = await drawPoster(card, p), url = URL.createObjectURL(blob);
      made.push(url);
      return { blob, url, file: new File([blob], `${data.seasonName.toLowerCase().replace(/ /g, "-")}-${data.number}-${p ? "post" : "story"}.png`, { type: "image/png" }) };
    })).then(setFiles).catch(() => setStatus("Could not draw the image. Take a screenshot instead."));
    return () => made.forEach((u) => URL.revokeObjectURL(u));
  }, []);

  const item = files?.[post ? 1 : 0];
  const share = () => navigator.share({ files: [item.file] }).catch((e) => e.name !== "AbortError" && setStatus("Sharing did not work here. Save the image instead."));
  const copy = () => navigator.clipboard.write([new ClipboardItem({ "image/png": item.blob })]).then(() => setStatus("Copied. Paste it into a chat."), () => setStatus("Copying did not work here. Save the image instead."));
  return html`
    <section className="wrap-share">
      <div className="wrap-seg">${["Story", "Post"].map((t, i) => html`<button key=${t} aria-pressed=${post === !!i} onClick=${() => setPost(!!i)}>${t}</button>`)}</div>
      <div className="wrap-preview">${item ? html`<img src=${item.url} alt=${card.alt} />` : html`<p>${status || "Drawing your picture…"}</p>`}</div>
      ${item && html`<div className="wrap-side"><div className="wrap-actions">
        ${navigator.canShare?.({ files: [item.file] }) ? html`<button className="wrap-btn" onClick=${share}>Share</button>`
          : window.ClipboardItem && html`<button className="wrap-btn" onClick=${copy}>Copy image</button>`}
        <a className="wrap-btn wrap-btn2" href=${item.url} download=${item.file.name}>Save image</a>
      </div>
      <p className="wrap-status" role="status">${status || "Instagram, Telegram and more"}</p></div>`}
      <button className="wrap-back" onClick=${onClose}>Back to the story</button>
    </section>`;
}

const icons = { pause: "M7 5v14M17 5v14", play: "M7 4l12 8-12 8z", sound: "M4 9v6h4l5 4V5L8 9zM16.5 8.5a5 5 0 010 7M19 6a9 9 0 010 12", muted: "M4 9v6h4l5 4V5L8 9zM17 9l5 6M22 9l-5 6", close: "M5 5l14 14M19 5L5 19", back: "M15 4l-8 8 8 8", next: "M9 4l8 8-8 8" };
const Icon = ({ name }) => html`<svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d=${icons[name]} /></svg>`;

function SoundButton() {
  const [off, setOff] = useState(isMuted);
  return html`<button className="round" onClick=${() => { mute(!off); setOff(!off); }} aria-label=${off ? "Turn sound on" : "Turn sound off"}><${Icon} name=${off ? "muted" : "sound"} /></button>`;
}

let pressedAt = 0;
function Story({ data, onBack }) {
  const [twin, setTwin] = useState(null);
  const cards = useMemo(() => buildCards(data, twin), [twin]);
  const [at, setAt] = useState(0);
  const [sharing, setSharing] = useState(false);
  const [paused, setPaused] = useState(false);
  const [held, setHeld] = useState(false);
  const card = cards[at], front = useMemo(() => cardSvg(card), [card]), last = at === cards.length - 1;
  const go = (by) => {
    const to = Math.max(0, Math.min(cards.length - 1, at + by));
    if (to === at) return;
    play(by < 0 ? "back" : "next"); play(cards[to].sound);
    setAt(to);
  };
  const press = { onPointerDown: () => { pressedAt = Date.now(); setHeld(true); }, onPointerUp: () => setHeld(false), onPointerLeave: () => setHeld(false), onPointerCancel: () => setHeld(false) };
  const tap = (by) => (e) => { if (!e.detail || Date.now() - pressedAt < 350) go(by); };

  useEffect(() => { cards.flatMap((c) => c.shapes).forEach((p) => { new Image().src = p.src; }); }, [cards]);
  useEffect(() => {
    let live = true;
    warmEarth(themes[data.season].globe).catch(() => {});
    findTwin(data).then((t) => live && t && setAt((now) => { if (now < cards.length - 2) setTwin(t); return now; })).catch(() => {});
    music(true);
    const onHide = () => hush(document.hidden);
    document.addEventListener("visibilitychange", onHide);
    return () => { live = false; music(false); document.removeEventListener("visibilitychange", onHide); };
  }, []);
  useEffect(() => {
    const onKey = (e) => {
      if (sharing) return;
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
      if (e.key === " ") { e.preventDefault(); setPaused(!paused); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return html`
    <section className=${`story ${paused || held ? "story-still" : ""}`} style=${{ background: skyCss(card.sky) }}>
      ${sharing ? html`<${Share} card=${card} data=${data} onClose=${() => setSharing(false)} />` : html`
        <div className="story-bars" aria-hidden="true">${cards.map((_, i) => html`<i key=${`${i}-${i === at}`} className=${i < at ? "done" : i === at ? "now" : ""}><b style=${{ "--time": `${card.time ?? 7}s` }} onAnimationEnd=${() => go(1)}></b></i>`)}</div>
        <header className="story-top"><span>${data.seasonName} wrapped</span>
          ${!last && html`<button className="round" onClick=${() => setPaused(!paused)} aria-label=${paused ? "Play" : "Pause"}><${Icon} name=${paused ? "play" : "pause"} /></button>`}
          <${SoundButton} /><button className="round" onClick=${onBack} aria-label="Close"><${Icon} name="close" /></button></header>
        <div key=${at} className="stage"><${Shapes} list=${card.shapes} /><div className="stage-text" role="img" aria-label=${card.alt} dangerouslySetInnerHTML=${{ __html: front }}></div></div>
        <button className="story-prev" ...${press} onClick=${tap(-1)} disabled=${at === 0} aria-label="Previous slide"><${Icon} name="back" /></button>
        <button className="story-next" ...${press} onClick=${tap(1)} disabled=${last} aria-label="Next slide"><${Icon} name="next" /></button>
        <button className="wrap-btn story-share" onClick=${() => { play("share"); setSharing(true); }}>Share this slide</button>`}
    </section>`;
}

export default function Wrapped({ number, suggested, onBack }) {
  const [team, setTeam] = useState(null);
  const [error, setError] = useState("");
  const [value, setValue] = useState(number ?? suggested ?? "");
  const [season, setSeason] = useState(null);
  const [data, setData] = useState(null);
  const fail = (e) => setError(e.message.includes("404") ? `Team ${number} was not found on FTCScout.` : `Could not load the data: ${e.message}.`);

  useEffect(() => {
    warm(); document.fonts.load('20px "Tobi"'); document.fonts.load('20px "Tobi Light"');
    if (number) loadPacks(Number(number)).then(setTeam).catch(fail);
    const onKey = (e) => e.key === "Escape" && onBack();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const choose = (p) => { play("next"); music(true); setSeason(p.season); loadSeason(team, p.season).then(setData).catch(fail); };
  const back = () => { if (season) { music(false); setSeason(null); setData(null); setError(""); } else onBack(); };
  const submit = (e) => { e.preventDefault(); if (value === number) location.reload(); else location.hash = `#/wrapped/${value}`; };

  if (data) return html`<main className="wrap"><${Story} data=${data} onBack=${back} /></main>`;

  const covers = { 2026: [["hex", 1.6, -2.4, 8.5], ["flower", -1.4, 6, 6], ["ponyB", 1.8, 3.9, 8.6]], 2025: [["ballG", 1, -2.8, 8.5], ["tubeB", -1.4, 6, 6], ["ponyD", 1.8, 3.9, 8.6]] };
  const body = error || !number || (team && !team.packs.length)
    ? html`<section className="wrap-mid">
        <h1>${year} wrapped</h1>
        <p>${error || (team ? `${team.name} has no matches yet. Your story is only beginning.` : "Your season as a story. Just enter a team number.")}</p>
        <form onSubmit=${submit} className="wrap-form">
          <label htmlFor="wrapteam">FTC team number</label>
          <div><input id="wrapteam" maxLength="6" inputMode="numeric" pattern="[1-9][0-9]*" required=${true} placeholder="12345" value=${value} onChange=${(e) => setValue(e.target.value.trim())} /><button className="wrap-btn">Show</button></div>
        </form>
        <p className="wrap-small">Match data from FTCScout. Unofficial, not affiliated with FIRST®.</p>
      </section>`
    : !team || season ? html`<section className="wrap-mid wrap-load"><img src=${shape("shoe").src} alt="" /><h1>${team ? "Saddling up…" : "Looking for your seasons…"}</h1></section>`
    : html`<section className="wrap-pick">
        <h1>Pick a season</h1><p>${team.name} played ${team.packs.length === 1 ? "one" : "two"} of them.</p>
        ${team.packs.map((p) => html`<button key=${p.season} className="season" style=${{ background: skyCss(themes[p.season].skies[0]) }} onClick=${() => choose(p)}>
          ${covers[p.season].map(([n, right, top, width]) => html`<img key=${n} src=${shape(n).src} alt="" style=${{ right: `${right}rem`, top: `${top}rem`, width: `${width}rem` }} />`)}
          <span><b>${p.name}</b>${p.matches} matches</span></button>`)}
        <${Winter} /><${Snow} />
      </section>`;

  return html`
    <main className="wrap" style=${{ background: skyCss(themes[2026].skies[1]) }}>
      <header className="wrap-top"><button className="wrap-back" onClick=${back}>‹ Back</button><${SoundButton} /></header>
      ${body}
    </main>`;
}
