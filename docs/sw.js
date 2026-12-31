const V = "pony-v7";
const ALLOW = ["cdn.tailwindcss.com", "esm.sh", "www.gstatic.com", "fonts.googleapis.com", "fonts.gstatic.com"];
const CORE = ["./", "./index.html", "./css/theme.css", "./manifest.webmanifest",
  "./img/bg.jpg", "./img/bg-dark.jpg", "./img/field.webp", "./img/favicon.png", "./fonts/Tobi.woff2", "./fonts/Tobi-Light.woff2",
  "./img/guide/1-team.png", "./img/guide/2-session.png", "./img/guide/3-matches.png", "./img/guide/4-scout.png", "./img/guide/5-teams.png", "./img/guide/6-alliance.png", "./img/guide/7-offline.png",
  "./js/App.js", "./js/analytics.js", "./js/components/AlliancePanel.js", "./js/components/AuthScreen.js", "./js/components/EventLink.js",
  "./js/components/FieldCanvas.js", "./js/components/FieldEditor.js", "./js/components/Footer.js", "./js/components/MatchesTab.js", "./js/components/Menu.js",
  "./js/components/Modal.js", "./js/components/Onboarding.js", "./js/components/ReportForm.js", "./js/components/SessionList.js", "./js/components/SessionView.js",
  "./js/components/TeamDetail.js", "./js/components/TeamForm.js", "./js/components/TeamsTab.js", "./js/components/ThemeToggle.js", "./js/constants.js",
  "./js/demo.js", "./js/firebase.js", "./js/ftcscout.js", "./js/hooks.js", "./js/html.js",
  "./js/main.js", "./js/offline.js", "./js/store.js", "./js/workspace.js",
  "./js/wrapped.js", "./js/wrappedArt.js", "./js/wrappedCards.js", "./js/wrappedSound.js", "./js/wrappedGlobe.js", "./js/components/Wrapped.js",
  ..."ballG ballP bolt cloudB cloudP crown drop earth flower flower2 gear glass hex hex2 hex3 horn pad pinGold pinHome pinTwin ponyB ponyD shoe shoe2 shoeG shoeP spike spikeB star sun tree trophy tubeB tubeG".split(" ").map((n) => `./img/wrapped/${n}.webp`)];

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(V);
    await Promise.allSettled(CORE.map((u) => c.add(u)));
    self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== V) await caches.delete(k);
    await self.clients.claim();
  })());
});

const allowed = (url) => url.origin === self.location.origin || ALLOW.includes(url.hostname);

async function fetchAndPut(req, cache) {
  const res = await fetch(req);
  if (res && (res.ok || res.type === "opaque")) cache.put(req, res.clone());
  return res;
}

async function networkFirst(req) {
  const cache = await caches.open(V);
  try {
    return await Promise.race([
      fetchAndPut(req, cache),
      new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 4000)),
    ]);
  } catch {
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    if (req.mode === "navigate") { const idx = await cache.match("./index.html"); if (idx) return idx; }
    return Response.error();
  }
}

async function staleWhileRevalidate(req) {
  const cache = await caches.open(V);
  const hit = await cache.match(req);
  const net = fetchAndPut(req, cache).catch(() => null);
  return hit || (await net) || Response.error();
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (!allowed(url)) return;
  e.respondWith(url.origin === self.location.origin ? networkFirst(req) : staleWhileRevalidate(req));
});

self.addEventListener("message", (e) => {
  if (e.data?.type !== "CACHE") return;
  e.waitUntil((async () => {
    const c = await caches.open(V);
    await Promise.allSettled((e.data.urls || []).map(async (u) => {
      const url = new URL(u);
      if (!allowed(url) || (await c.match(u))) return;
      const same = url.origin === self.location.origin;
      let res;
      try { res = await fetch(u, { mode: same ? "same-origin" : "cors" }); }
      catch { res = await fetch(u, { mode: "no-cors" }); }
      if (res.ok || res.type === "opaque") await c.put(u, res);
    }));
  })());
});
