const CACHE = "gift-alchemy-shell-v51";
const SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./decks.js",
  "./storage.js",
  "./app.js",
  "./discovery.js",
  "./ai.js",
  "./planning.js",
  "./yearly.js",
  "./release.js",
  "./barcode.js",
  "./gift-details.js",
  "./printing.js",
  "./contacts.js",
  "./greetings.js",
  "./manifest.json",
  "./favicon.png",
  "./apple-touch-icon.png",
  "./icon-192.png",
  "./icon-512.png",
];
const shellUrls = new Set(
  SHELL.map((path) => new URL(path, self.registration.scope).href),
);

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(
        SHELL.map((url) => new Request(url, { cache: "reload" })),
      );
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith("gift-alchemy-") && key !== CACHE)
          .map((key) => caches.delete(key)),
      );
      await self.clients.claim();
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const probe = new URL(event.request.url);
  if (
    probe.origin === self.location.origin &&
    probe.searchParams.has("app-check")
  ) {
    if (probe.searchParams.get("app-check") === "installed") {
      event.respondWith(
        caches
          .match(new URL("./index.html", self.registration.scope).href, {
            cacheName: CACHE,
          })
          .then((result) => result || Response.error()),
      );
    }
    return;
  }

  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  if (
    url.origin !== location.origin ||
    !url.href.startsWith(self.registration.scope)
  )
    return;
  url.search = "";
  if (!shellUrls.has(url.href)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      if (event.request.mode === "navigate")
        return (await cache.match("./index.html")) ?? fetch(event.request);
      return (await cache.match(url.href)) ?? fetch(event.request);
    })(),
  );
});
