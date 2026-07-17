// Service Worker for HImage
// Pre‑cache the magick WASM binary and static assets.
// This file is compiled as part of the Vite build (public folder).

const CACHE_NAME = 'himage-cache-v1';
const WASM_URL = '/magick.wasm';
const ASSETS = [
  '/',
  WASM_URL,
  // add any other immutable assets you want cached here
];

// @ts-ignore
self.addEventListener('install', (event: ExtendableEvent) => {
  // Skip waiting so the new SW activates immediately.
  // @ts-ignore – self is a ServiceWorkerGlobalScope
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS))
  );
});

// @ts-ignore
self.addEventListener('activate', (event: ExtendableEvent) => {
  // Clean up old caches.
  // @ts-ignore
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    )
  );
});

// @ts-ignore
self.addEventListener('fetch', (event: FetchEvent) => {
  const { request } = event;
  // Use cache‑first strategy for the WASM binary and known assets.
  if (ASSETS.includes(new URL(request.url).pathname)) {
    // @ts-ignore
    event.respondWith(
      caches.match(request).then((cached) => cached ?? fetch(request))
    );
  } else {
    // For everything else fall back to network‑first.
    // @ts-ignore
    event.respondWith(fetch(request));
  }
});
