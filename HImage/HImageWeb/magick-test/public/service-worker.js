// Service Worker for HImage
// Pre‑cache the magick WASM binary and static assets.
// This file will be served from the public directory as /service-worker.js.

const CACHE_NAME = 'himage-cache-v1';
const WASM_URL = '/magick.wasm';
const ASSETS = [
  '/',
  WASM_URL,
  // Add other assets to cache here if needed.
];

self.addEventListener('install', (event) => {
  // Skip waiting so the new SW activates immediately.
  // @ts-ignore – self is a ServiceWorkerGlobalScope
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)));
});

self.addEventListener('activate', (event) => {
  // Delete old caches.
  // @ts-ignore
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    )
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  // Cache‑first for WASM and known assets.
  if (ASSETS.includes(url.pathname)) {
    // @ts-ignore
    event.respondWith(caches.match(request).then((cached) => cached ?? fetch(request)));
  } else {
    // Network‑first for everything else.
    // @ts-ignore
    event.respondWith(fetch(request));
  }
});
