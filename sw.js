const CACHE_NAME = 'somospadel-v18';
const STATIC_ASSETS = [
    './',
    './index.html',
    './admin.html',
    './tv.html',
    './style.css',
    './mascot-style.css',
    './app.js',
    './firebase-config.js',
    './security.js',
    './analytics.js',
    './ai-predictor.js',
    './stats-integration.js',
    './mascot-bot.js',
    './logo-somospadel-bcn.png',
    './manifest.json'
];

// Instalar Service Worker y precachear recursos básicos
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(STATIC_ASSETS).catch(() => Promise.resolve()))
            .then(() => self.skipWaiting())
    );
});

// Activar, limpiar versiones antiguas y tomar control inmediato
self.addEventListener('activate', event => {
    event.waitUntil(
        caches.keys()
            .then(keys => Promise.all(
                keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key))
            ))
            .then(() => self.clients.claim())
    );
});

// Estrategia Network-First para código/HTML (siempre al día el día del torneo)
// y Cache-First para imágenes/fuentes estáticas
self.addEventListener('fetch', event => {
    const req = event.request;
    if (req.method !== 'GET') return;

    const url = new URL(req.url);

    // Nunca cachear peticiones a Firebase ni APIs externas dinámicas
    if (url.hostname.includes('firebaseio.com') ||
        url.hostname.includes('firebasedatabase.app') ||
        url.hostname.includes('googleapis.com') && url.pathname.includes('identitytoolkit')) {
        return;
    }

    const isStaticMedia = /\.(png|jpg|jpeg|webp|svg|gif|ico|woff2?|ttf)$/i.test(url.pathname);

    if (isStaticMedia) {
        event.respondWith(
            caches.match(req).then(cached => {
                if (cached) return cached;
                return fetch(req).then(res => {
                    if (res && res.ok) {
                        const clone = res.clone();
                        caches.open(CACHE_NAME).then(cache => cache.put(req, clone));
                    }
                    return res;
                });
            })
        );
        return;
    }

    // Network-First para HTML, JS, CSS y JSON
    event.respondWith(
        fetch(req)
            .then(res => {
                if (res && res.ok && url.origin === self.location.origin) {
                    const clone = res.clone();
                    caches.open(CACHE_NAME).then(cache => cache.put(req, clone));
                }
                return res;
            })
            .catch(() => caches.match(req))
    );
});
