// GloryTrack service worker
//  · Uygulama dosyaları: ağ öncelikli (her zaman en güncel sürüm), çevrimdışıyken önbellekten açılır
//  · Yazı tipi, ikon ve kütüphane dosyaları (CDN): önbellekten anında, arka planda tazelenir
//    → çevrimdışıyken de ikonlar, yazı tipleri ve grafikler çalışır
//  · Firebase / bulut istekleri ve logolar: dokunulmaz (doğrudan ağa gider)
const CACHE = 'glorytrack-v59';
const CDN_CACHE = 'glorytrack-cdn-v1';
const KEEP = [CACHE, CDN_CACHE];

// İlk kurulumda önbelleğe alınan uygulama kabuğu (biri eksikse kurulum yine tamamlanır)
// Not: index.html'deki ?v= sürümü değişince bu listeyi de güncelle (CACHE adı ile birlikte).
const SHELL = [
    './',
    'index.html',
    'firebase-config.js?v=3.2.9',
    'team-tournament-data.js?v=3.2.9',
    'style.css?v=3.2.9',
    'tailwind.css?v=3.2.9',
    'gt-modern.css?v=3.2.9',
    'gt-squad.css?v=3.2.9',
    'gt-home.css?v=3.2.9',
    'gt-entry.css?v=3.2.9',
    'gt-health.css?v=3.2.9',
    'gt-registry.css?v=3.2.9',
    'gt-settings.css?v=3.2.9',
    'gt-ga.css?v=3.2.9',
    'gt-career.css?v=3.2.9',
    'gt-opponent.css?v=3.2.9',
    'gt-fxcomp.css?v=3.2.9',
    'gt-academy.css?v=3.2.9',
    'gt-league.css?v=3.2.9',
    'gt-finance.css?v=3.2.9',
    'script.js?v=3.2.9',
    'gt-enhance.js?v=3.2.9',
    'gt-squad.js?v=3.2.9',
    'gt-career.js?v=3.2.9',
    'gt-country.js?v=3.2.9',
    'gt-league.js?v=3.2.9',
    'gt-finance.js?v=3.2.9',
    'gt-eucustom.js?v=3.2.9',
    'gt-players.js?v=3.2.9',
    'gt-knockout.js?v=3.2.9',
    'gt-opponent.js?v=3.2.9',
    'gt-fxcomp.js?v=3.2.9',
    'gt-hometours.js?v=3.2.9',
    'gt-academy.js?v=3.2.9',
    'gt-rtdb.js?v=3.2.9',
    'gt-home.js?v=3.2.9',
    'gt-entry.js?v=3.2.9',
    'gt-pens.js?v=3.2.9',
    'gt-legend.js?v=3.2.9',
    'gt-health.js?v=3.2.9',
    'gt-registry.js?v=3.2.9',
    'gt-free.png?v=1',
    'manifest.json',
    'favicon.svg?v=3',
    'favicon.png?v=3',
    'icons/icon-192.png',
    'icons/icon-512.png',
    'icons/icon-maskable-512.png',
    'icons/apple-touch-icon.png'
];

const CDN_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com', 'cdnjs.cloudflare.com', 'cdn.jsdelivr.net'];
const isCdnAsset = (url) => CDN_HOSTS.includes(url.hostname) || (url.hostname === 'www.gstatic.com' && url.pathname.startsWith('/firebasejs/'));

self.addEventListener('install', (e) => {
    e.waitUntil(
        caches.open(CACHE)
            .then(c => Promise.allSettled(SHELL.map(u => c.add(new Request(u, { cache: 'reload' })))))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (e) => {
    e.waitUntil(
        caches.keys()
            .then(keys => Promise.all(keys.filter(k => !KEEP.includes(k)).map(k => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

// CDN dosyası: CORS ile yeniden iste (okunabilir yanıt → önbellek kotasını şişirmez); olmazsa özgün istek
function fetchCdn(req) {
    return fetch(req.url, { mode: 'cors', credentials: 'omit' }).catch(() => fetch(req));
}

self.addEventListener('fetch', (e) => {
    const req = e.request;
    if (req.method !== 'GET') return;
    const url = new URL(req.url);

    // 1) Kendi dosyalarımız: ağ öncelikli (en güncel sürüm); ağ 4 sn içinde cevap vermezse önbellekten açılır
    if (url.origin === self.location.origin) {
        const fromCache = () => caches.match(req)
            .then(r => r || caches.match(req, { ignoreSearch: true }))
            .then(r => r || (req.mode === 'navigate' ? caches.match('index.html') : Response.error()));
        e.respondWith(
            new Promise(resolve => {
                let done = false;
                const timer = setTimeout(() => { if (done) return; fromCache().then(r => { if (r && r.type !== 'error' && !done) { done = true; resolve(r); } }); }, 4000);
                fetch(req).then(res => {
                    clearTimeout(timer);
                    if (res && res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
                    if (!done) { done = true; resolve(res); }
                }).catch(() => { clearTimeout(timer); if (!done) { done = true; resolve(fromCache()); } });
            })
        );
        return;
    }

    // 2) CDN dosyaları: önce önbellek, arka planda tazele
    if (isCdnAsset(url)) {
        e.respondWith(
            caches.open(CDN_CACHE).then(cache =>
                cache.match(req.url).then(hit => {
                    const fresh = fetchCdn(req).then(res => {
                        if (res && (res.ok || res.type === 'opaque')) cache.put(req.url, res.clone());
                        return res;
                    });
                    if (hit) { e.waitUntil(fresh.catch(() => {})); return hit; }
                    return fresh;
                })
            )
        );
    }
    // 3) Diğer her şey (Firebase, logolar, bayraklar…): tarayıcının kendi akışı
});
