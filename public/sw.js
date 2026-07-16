const CACHE = "character-mirror-kit-pages-v1";
const BASE = new URL("./", self.location.href).pathname;
const CORE = [
  BASE,
  `${BASE}index.html`,
  `${BASE}manifest.webmanifest`,
  `${BASE}favicon.svg`,
  `${BASE}storybook-d20.webp`,
  `${BASE}icon-192.png`,
  `${BASE}icon-512.png`,
  `${BASE}character-mirror-kit-field-guide.pdf`,
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then(async (cache) => {
        await cache.addAll(CORE);

        // Vite gives the app code and stylesheet content-hashed filenames.
        // Discover and cache those files so one online visit is enough for
        // the complete journey to work offline.
        const indexResponse = await fetch(`${BASE}index.html`, { cache: "no-store" });
        const html = await indexResponse.text();
        const linkedAssets = [...html.matchAll(/(?:src|href)=["']([^"']+)["']/g)]
          .map((match) => match[1])
          .filter((path) => path.startsWith(BASE));
        await cache.addAll([...new Set(linkedAssets)]);
      })
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => caches.match(request).then((cached) => cached || caches.match(BASE))),
    );
    return;
  }

  event.respondWith(
    caches.match(request).then(async (cached) => {
      if (cached) return cached;
      try {
        const response = await fetch(request);
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      } catch {
        return new Response("Unavailable offline", {
          status: 503,
          statusText: "Service Unavailable",
        });
      }
    }),
  );
});
