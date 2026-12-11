/* Müziği Boya v7 · Çevrimdışı çalışma ve otomatik güncelleme
 * Yeni sürüm yayınlarken yalnız SURUM değerini artırın. */
const SURUM = 'mb-7.0.1';
const KABUK = ['./', 'index.html', 'lisans.js', 'manifest.webmanifest', 'simge/simge-192.png', 'simge/simge-512.png', 'simge/simge-512-maskable.png', 'simge/logo-128.png'];
const SES_DEPOSU = 'mb-sesler-v1'; // enstrüman sesleri: sürümden bağımsız, bir kez iner

self.addEventListener('install', e => {
    e.waitUntil(caches.open(SURUM).then(c => c.addAll(KABUK)));
});

self.addEventListener('activate', e => {
    e.waitUntil(caches.keys().then(adlar => Promise.all(
        adlar.filter(a => a !== SURUM && a !== SES_DEPOSU).map(a => caches.delete(a))
    )).then(() => self.clients.claim()));
});

self.addEventListener('message', e => {
    if (e.data === 'guncelle') self.skipWaiting();
});

self.addEventListener('fetch', e => {
    const istek = e.request;
    if (istek.method !== 'GET') return;
    const url = new URL(istek.url);
    // Lisans servisi asla önbelleğe alınmaz.
    if (url.pathname.indexOf('/_functions/') >= 0) return;

    if (url.origin === location.origin) {
        // Uygulama dosyaları: önce önbellek, yoksa ağ.
        e.respondWith(caches.match(istek, { ignoreSearch: true }).then(r => r || fetch(istek).then(y => {
            if (y.ok) { const k = y.clone(); caches.open(SURUM).then(c => c.put(istek, k)); }
            return y;
        }).catch(() => caches.match('index.html'))));
        return;
    }
    // Dış kaynaklar (enstrüman sesleri, yazı tipleri): önce önbellek, ilk seferde indirip sakla.
    e.respondWith(caches.open(SES_DEPOSU).then(c => c.match(istek).then(r => r || fetch(istek).then(y => {
        if (y.ok || y.type === 'opaque') c.put(istek, y.clone());
        return y;
    }))));
});
