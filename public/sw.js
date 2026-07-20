/* HPI Studio service worker — installable PWA + offline fallback.
   Strategi: navigasi = network-first (fallback offline.html); aset statis =
   stale-while-revalidate. API & request lintas-origin (Supabase/OpenAI) dilewati. */
const CACHE = "hpi-studio-v1";
const OFFLINE_URL = "/offline.html";
const PRECACHE = [OFFLINE_URL, "/icon-192x192.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  let url;
  try { url = new URL(req.url); } catch { return; }
  if (url.origin !== self.location.origin) return;  // Supabase / OpenAI / CDN
  if (url.pathname.startsWith("/api/")) return;       // jangan cache auth/API

  // Navigasi halaman: utamakan jaringan, fallback ke halaman offline.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req).catch(() =>
        caches.match(OFFLINE_URL).then((r) => r || new Response("Offline", { status: 503 })),
      ),
    );
    return;
  }

  // Aset statis: sajikan dari cache sambil perbarui di belakang layar.
  const isAsset =
    url.pathname.startsWith("/_next/static") ||
    /\.(?:png|jpg|jpeg|svg|gif|webp|ico|woff2?|css|js)$/.test(url.pathname);
  if (isAsset) {
    event.respondWith(
      caches.open(CACHE).then(async (cache) => {
        const cached = await cache.match(req);
        const network = fetch(req)
          .then((res) => { if (res && res.status === 200) cache.put(req, res.clone()); return res; })
          .catch(() => cached);
        return cached || network;
      }),
    );
  }
});
