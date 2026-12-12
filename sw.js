'use strict';
// Change VERSION whenever any shipped application file changes.
const VERSION = '1.1.0';
const BASE = new URL('./', self.location.href);
const PREFIX = `vaultkey-pwa:${BASE.pathname}:`;
const CACHE = `${PREFIX}${VERSION}`;
const FILES = [
    './', './index.html', './manifest.webmanifest', './pwa.js',
    './assets/app.css', './assets/lucide.min.js', './assets/html2pdf.bundle.min.js',
    './icons/icon-192.png', './icons/icon-512.png',
    './icons/maskable-512.png', './icons/apple-touch-icon.png'
];
const URLS = new Set(FILES.map(path => new URL(path, BASE).href));
self.addEventListener('install', event => {
    event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(
        FILES.map(path => new Request(new URL(path, BASE), {cache: 'reload'}))
    )));
    // Updates wait for existing windows to close, protecting in-progress edits.
});
self.addEventListener('activate', event => {
    event.waitUntil((async () => {
        const names = await caches.keys();
        await Promise.all(names.filter(name => name.startsWith(PREFIX) && name !== CACHE).map(name => caches.delete(name)));
        await self.clients.claim();
    })());
});
self.addEventListener('fetch', event => {
    const request = event.request;
    if (request.method !== 'GET') return;
    const url = new URL(request.url);
    if (url.origin !== BASE.origin) return;
    url.search = '';
    url.hash = '';
    if (!URLS.has(url.href)) return;
    event.respondWith((async () => {
        const cache = await caches.open(CACHE);
        const cached = await cache.match(url.href);
        return cached || fetch(request);
    })());
});
