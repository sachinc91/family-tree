// Lets the site be added to a phone's home screen (PWA). It keeps only the site's own script and
// style files, whose names change with every release, so a stored copy is never out of date.
// Family data (/api/*), photos and the pages themselves always come from the network: nothing
// private is ever stored by this worker, and signing out works as before.
const CACHE = "family-tree-assets-v1";
const KEEP = 60;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin || !url.pathname.startsWith("/assets/")) return;
  event.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const stored = await cache.match(event.request);
      if (stored) return stored;
      const response = await fetch(event.request);
      if (response.ok) {
        await cache.put(event.request, response.clone());
        const keys = await cache.keys();
        for (const old of keys.slice(0, Math.max(0, keys.length - KEEP))) await cache.delete(old);
      }
      return response;
    }),
  );
});
