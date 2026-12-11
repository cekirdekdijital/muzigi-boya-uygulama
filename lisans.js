/* Müziği Boya v7 · Lisans katmanı
 * Görev: lisans anahtarını Wix lisans servisine sorar, imzalı lisansı cihazda saklar,
 * imzayı açık anahtarla doğrular, demo / lisanslı modu ve sınırları uygulamaya bildirir.
 * Uygulama tarafında kullanım:
 *   await MBLisans.baslat();                 // açılışta bir kez
 *   MBLisans.lisansli()                      // true / false
 *   MBLisans.ozellik('wav')                  // 'wav' | 'proje' | 'filigransiz' | 'tumEnstrumanlar'
 *   MBLisans.enstrumanIzinli('Piyano')       // demoda yalnız 3 enstrüman
 *   MBLisans.azamiResim()                    // demo 2, lisanslı 6
 *   MBLisans.filigran()                      // demoda 'Demo · cekirdekdijital.com', lisanslıda null
 *   MBLisans.kimlik()                        // { ad, logo } (kilitli kurum / kişi adı)
 *   MBLisans.ekraniAc()                      // lisans penceresini açar
 *   MBLisans.dinle(fn)                       // mod değişince fn(durum) çağrılır
 */
(function () {
    'use strict';

    var SERVIS = 'https://www.cekirdekdijital.com/_functions/';
    var MAGAZA = 'https://www.cekirdekdijital.com/muzigi-boya';
    var HESAP = 'https://www.cekirdekdijital.com/lisanslarim';
    var ACIK_ANAHTAR = {
        kty: 'EC', crv: 'P-256',
        x: 'uc44fKC7skrNrlcvuYIp9jwlLNTRg1QISXuYh4Dfimk',
        y: 'lH1lqvI21oRa2RFsAuGf4cACIEk3t_cQi0SVB_Kfuu0',
        ext: true
    };
    var DEMO_ENSTRUMANLAR = ['marimba', 'piyano', 'akustik gitar'];
    var DEPO_LISANS = 'mb_lisans_v1';
    var DEPO_CIHAZ = 'mb_cihaz_v1';
    var GUN = 86400000;

    var durum = { mod: 'demo', veri: null, uyari: '', sebep: '' };
    var dinleyiciler = [];

    // ---------- yardımcılar ----------
    function b64uCoz(s) {
        s = s.replace(/-/g, '+').replace(/_/g, '/');
        while (s.length % 4) s += '=';
        var ham = atob(s), dizi = new Uint8Array(ham.length);
        for (var i = 0; i < ham.length; i++) dizi[i] = ham.charCodeAt(i);
        return dizi;
    }
    function tarihTR(ms) {
        return new Date(ms).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
    }
    function oku(ad) { try { return localStorage.getItem(ad); } catch (e) { return null; } }
    function yaz(ad, d) { try { localStorage.setItem(ad, d); } catch (e) { } }
    function sil(ad) { try { localStorage.removeItem(ad); } catch (e) { } }

    function cihazKimligi() {
        var id = oku(DEPO_CIHAZ);
        if (!id || id.length < 16) {
            var b = new Uint8Array(16);
            crypto.getRandomValues(b);
            id = Array.prototype.map.call(b, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
            yaz(DEPO_CIHAZ, id);
        }
        return id;
    }
    function cihazAdi() {
        var u = navigator.userAgent;
        var os = /Windows/.test(u) ? 'Windows' : /Android/.test(u) ? 'Android' : /iPad|iPhone/.test(u) ? 'iPad/iPhone' : /Mac/.test(u) ? 'Mac' : /Linux/.test(u) ? 'Linux' : 'Cihaz';
        var tr = /Edg\//.test(u) ? 'Edge' : /Chrome\//.test(u) ? 'Chrome' : /Firefox\//.test(u) ? 'Firefox' : /Safari\//.test(u) ? 'Safari' : '';
        return (os + ' ' + tr).trim();
    }
    function anahtarBicimle(a) {
        var s = String(a || '').toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^MB/, '').slice(0, 20);
        var p = s.match(/.{1,5}/g) || [];
        return p.length ? 'MB-' + p.join('-') : '';
    }

    var anahtarSozu = null;
    function acikAnahtar() {
        if (!anahtarSozu) {
            anahtarSozu = crypto.subtle.importKey('jwk', ACIK_ANAHTAR, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
        }
        return anahtarSozu;
    }

    // İmzalı lisansı doğrular; geçerliyse içindeki veriyi döner, değilse null.
    async function lisansCoz(lisans) {
        try {
            var parca = String(lisans || '').split('.');
            if (parca.length !== 2) return null;
            var tamam = await crypto.subtle.verify(
                { name: 'ECDSA', hash: 'SHA-256' }, await acikAnahtar(),
                b64uCoz(parca[1]), new TextEncoder().encode(parca[0]));
            if (!tamam) return null;
            var veri = JSON.parse(new TextDecoder().decode(b64uCoz(parca[0])));
            if (veri.urun !== 'muzigi-boya' || veri.d !== cihazKimligi()) return null;
            return veri;
        } catch (e) { return null; }
    }

    async function servis(yol, govde) {
        var r = await fetch(SERVIS + yol, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(govde)
        });
        var j = null;
        try { j = await r.json(); } catch (e) { }
        return { tamam: r.ok, veri: j || {} };
    }

    function bildir() {
        dinleyiciler.forEach(function (f) { try { f(durum); } catch (e) { } });
        document.documentElement.setAttribute('data-mb-mod', durum.mod);
        rozetGuncelle();
    }

    // ---------- durum hesabı ----------
    async function durumKur() {
        var kayit = oku(DEPO_LISANS);
        var veri = kayit ? await lisansCoz(kayit) : null;
        var simdi = Date.now();
        durum = { mod: 'demo', veri: veri, uyari: '', sebep: '' };
        if (!veri) { if (kayit) sil(DEPO_LISANS); return; }
        if (veri.bit && simdi > veri.bit) {
            durum.sebep = 'suresi_doldu';
            durum.uyari = 'Lisans süreniz ' + tarihTR(veri.bit) + ' tarihinde doldu. Uygulama demo modunda çalışıyor.';
            return;
        }
        if (simdi > veri.tolerans) {
            durum.sebep = 'baglanti';
            durum.uyari = 'Lisansınızı doğrulamak için uygulamayı bir kez internete bağlıyken açın.';
            return;
        }
        durum.mod = 'lisansli';
        if (veri.bit && veri.bit - simdi < 30 * GUN) {
            durum.uyari = 'Lisansınız ' + tarihTR(veri.bit) + ' tarihinde bitiyor. Süre dolmadan yenilerseniz %20 indirim kazanırsınız.';
        }
    }

    // 15 günde bir sessiz yenileme (internet varsa).
    async function sessizYenile() {
        var v = durum.veri;
        if (!v || !navigator.onLine) return;
        if (Date.now() < v.kontrol && durum.sebep !== 'baglanti' && durum.sebep !== 'suresi_doldu') return;
        try {
            var c = await servis('mbYenile', { anahtar: v.k, cihazId: cihazKimligi() });
            if (c.tamam && c.veri.lisans) {
                yaz(DEPO_LISANS, c.veri.lisans);
            } else if (['iptal', 'cihaz_kaldirildi', 'bulunamadi'].indexOf(c.veri.hata) >= 0) {
                sil(DEPO_LISANS);
                await durumKur();
                durum.uyari = c.veri.mesaj || 'Lisans bu cihazda artık geçerli değil.';
                bildir();
                return;
            }
            // suresi_doldu: kayıt kalır, durumKur demoya alır.
        } catch (e) { /* internet yok: tolerans süresi işler */ }
        await durumKur();
        bildir();
    }

    async function etkinlestir(anahtar) {
        var c;
        try { c = await servis('mbEtkinlestir', { anahtar: anahtar, cihazId: cihazKimligi(), cihazAdi: cihazAdi() }); }
        catch (e) { return { tamam: false, mesaj: 'Lisans sunucusuna ulaşılamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.' }; }
        if (c.tamam && c.veri.lisans && await lisansCoz(c.veri.lisans)) {
            yaz(DEPO_LISANS, c.veri.lisans);
            await durumKur();
            bildir();
            return { tamam: true };
        }
        return { tamam: false, mesaj: c.veri.mesaj || 'Lisans etkinleştirilemedi. İnternet bağlantınızı kontrol edin.' };
    }

    // ---------- arayüz ----------
    var STIL = '' +
        '#mb-lisans{position:fixed;inset:0;z-index:99999;display:none;align-items:center;justify-content:center;background:rgba(4,6,13,.82);backdrop-filter:blur(6px);font-family:system-ui,-apple-system,"Segoe UI",sans-serif}' +
        '#mb-lisans.acik{display:flex}' +
        '#mb-lisans .kutu{width:min(440px,92vw);background:#0A1A2E;border:1px solid rgba(0,229,255,.45);border-radius:16px;box-shadow:0 0 28px rgba(0,229,255,.25);padding:28px;color:#fff}' +
        '#mb-lisans h2{margin:0 0 6px;font-size:22px}' +
        '#mb-lisans p{margin:6px 0;color:#b9c7d8;font-size:14px;line-height:1.5}' +
        '#mb-lisans input{width:100%;box-sizing:border-box;margin:14px 0 6px;padding:12px 14px;border-radius:10px;border:1px solid rgba(0,229,255,.45);background:#04060D;color:#fff;font:600 17px/1 ui-monospace,Consolas,monospace;letter-spacing:1px;text-align:center}' +
        '#mb-lisans button{width:100%;margin-top:10px;padding:12px;border-radius:10px;border:1px solid #00E5FF;font-size:15px;cursor:pointer}' +
        '#mb-lisans .ana{background:#00E5FF;color:#04060D;font-weight:700}' +
        '#mb-lisans .ikinci{background:transparent;color:#00E5FF}' +
        '#mb-lisans .hata{color:#ff8a8a;min-height:20px;font-size:13px}' +
        '#mb-lisans .bilgi{background:#04060D;border-radius:10px;padding:12px 14px;margin:12px 0;font-size:14px;line-height:1.7}' +
        '#mb-lisans a{color:#00E5FF}' +
        '#mb-rozet{position:fixed;right:12px;bottom:12px;z-index:9999;padding:6px 12px;border-radius:20px;border:1px solid rgba(0,229,255,.45);background:#0A1A2E;color:#fff;font:13px system-ui,sans-serif;cursor:pointer}' +
        '#mb-rozet.demo{border-color:#ffb347;color:#ffb347}' +
        '#mb-guncel{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:99998;display:none;padding:10px 16px;border-radius:12px;background:#0A1A2E;border:1px solid #00E5FF;color:#fff;font:14px system-ui,sans-serif}' +
        '#mb-guncel button{margin-left:10px;padding:6px 12px;border-radius:8px;border:0;background:#00E5FF;color:#04060D;font-weight:700;cursor:pointer}';

    var kok, rozet;
    function el(etiket, ozellik, icerik) {
        var e = document.createElement(etiket);
        if (ozellik) Object.keys(ozellik).forEach(function (k) { e.setAttribute(k, ozellik[k]); });
        if (icerik != null) e.textContent = icerik;
        return e;
    }

    function arayuzKur() {
        var st = document.createElement('style');
        st.textContent = STIL;
        document.head.appendChild(st);
        kok = el('div', { id: 'mb-lisans', role: 'dialog', 'aria-modal': 'true' });
        kok.addEventListener('click', function (e) { if (e.target === kok) ekraniKapat(); });
        document.body.appendChild(kok);
        rozet = document.getElementById('mbHesap');
        if (!rozet) {
            rozet = el('button', { id: 'mb-rozet', type: 'button' });
            document.body.appendChild(rozet);
        }
        rozet.addEventListener('click', ekraniAc);
        rozetGuncelle();
    }

    function rozetGuncelle() {
        if (!rozet) return;
        var l = durum.mod === 'lisansli';
        rozet.classList.toggle('demo', !l);
        rozet.textContent = l ? '✓ ' + (durum.veri.pa || 'Lisanslı') : '🔑 Lisans gir';
    }

    function ekraniKapat() { kok.classList.remove('acik'); }

    function ekraniAc() {
        kok.innerHTML = '';
        var kutu = el('div', { class: 'kutu' });
        kok.appendChild(kutu);
        if (durum.mod === 'lisansli') {
            var v = durum.veri;
            kutu.appendChild(el('h2', null, 'Müziği Boya ' + (v.pa || '')));
            var b = el('div', { class: 'bilgi' });
            [['Lisans sahibi', v.n || '-'],
             ['Anahtar', v.k],
             ['Cihaz sınırı', v.lim >= 999 ? 'Sınırsız' : v.lim + ' cihaz'],
             ['Bitiş', v.bit ? tarihTR(v.bit) : '-']].forEach(function (s) {
                var d = el('div'); d.appendChild(el('b', null, s[0] + ': ')); d.appendChild(document.createTextNode(s[1])); b.appendChild(d);
            });
            kutu.appendChild(b);
            if (durum.uyari) kutu.appendChild(el('p', null, durum.uyari));
            var hp = el('p'); hp.appendChild(document.createTextNode('Cihazlarınızı ve lisanslarınızı '));
            hp.appendChild(el('a', { href: HESAP, target: '_blank', rel: 'noopener' }, 'Hesabım › Lisanslarım'));
            hp.appendChild(document.createTextNode(' sayfasından yönetebilirsiniz.')); kutu.appendChild(hp);
            var cik = el('button', { class: 'ikinci', type: 'button' }, 'Bu cihazda lisanstan çık');
            cik.onclick = async function () {
                if (!confirm('Lisans bu cihazdan kaldırılsın mı? Cihaz hakkını boşaltmak için Hesabım sayfasından da kaldırmanız gerekir.')) return;
                sil(DEPO_LISANS); await durumKur(); bildir(); ekraniAc();
            };
            var yenile = el('button', { class: 'ana', type: 'button' }, 'Lisansımı yenile');
            yenile.onclick = function () { window.open(MAGAZA, '_blank', 'noopener'); };
            var kapat = el('button', { class: 'ikinci', type: 'button' }, 'Kapat');
            kapat.onclick = ekraniKapat;
            kutu.appendChild(yenile); kutu.appendChild(cik); kutu.appendChild(kapat);
        } else {
            kutu.appendChild(el('h2', null, 'Müziği Boya'));
            kutu.appendChild(el('p', null, durum.uyari || 'Demo sürümünde 3 enstrüman ve en fazla 2 resim kullanılır; videolar filigranlıdır. Tüm özellikler için lisans anahtarınızı girin.'));
            var giris = el('input', { type: 'text', placeholder: 'MB-XXXXX-XXXXX-XXXXX-XXXXX', autocomplete: 'off', spellcheck: 'false', inputmode: 'text', 'aria-label': 'Lisans anahtarı' });
            if (durum.veri) giris.value = durum.veri.k;
            giris.addEventListener('input', function () { giris.value = giris.value.toUpperCase().replace(/[^A-Z0-9 -]/g, '').slice(0, 30); });
            var hata = el('div', { class: 'hata', role: 'alert' });
            var gir = el('button', { class: 'ana', type: 'button' }, 'Lisans anahtarını gir');
            gir.onclick = async function () {
                var a = anahtarBicimle(giris.value);
                if (a.replace(/[^A-Z0-9]/g, '').length !== 22) { hata.textContent = 'Anahtar MB- ile başlayan 20 karakterdir.'; return; }
                if (!navigator.onLine) { hata.textContent = 'Etkinleştirme için internet bağlantısı gerekiyor.'; return; }
                gir.disabled = true; gir.textContent = 'Kontrol ediliyor…'; hata.textContent = '';
                var s = await etkinlestir(a);
                gir.disabled = false; gir.textContent = 'Lisans anahtarını gir';
                if (s.tamam) ekraniAc(); else hata.textContent = s.mesaj;
            };
            giris.addEventListener('keydown', function (e) { if (e.key === 'Enter') gir.click(); });
            var demo = el('button', { class: 'ikinci', type: 'button' }, 'Demo olarak devam et');
            demo.onclick = ekraniKapat;
            kutu.appendChild(giris); kutu.appendChild(hata); kutu.appendChild(gir); kutu.appendChild(demo);
            var p = el('p'); p.appendChild(document.createTextNode('Lisansınız yok mu? '));
            p.appendChild(el('a', { href: MAGAZA, target: '_blank', rel: 'noopener' }, 'Paketleri inceleyin'));
            p.appendChild(document.createTextNode(' · Anahtarınızı kaybettiyseniz '));
            p.appendChild(el('a', { href: HESAP, target: '_blank', rel: 'noopener' }, 'Hesabım'));
            p.appendChild(document.createTextNode(' sayfasına bakın.'));
            kutu.appendChild(p);
        }
        kok.classList.add('acik');
        var ilk = kok.querySelector('input,button'); if (ilk) ilk.focus();
    }

    // ---------- güncelleme ve çevrimdışı ----------
    function guncellemeKur() {
        if (!('serviceWorker' in navigator)) return;
        navigator.serviceWorker.register('sw.js').then(function (kayit) {
            function hazir(sw) {
                var k = document.getElementById('mb-guncel');
                if (!k) {
                    k = el('div', { id: 'mb-guncel' }, 'Yeni sürüm hazır.');
                    var b = el('button', { type: 'button' }, 'Güncelle');
                    b.onclick = function () { sw.postMessage('guncelle'); };
                    k.appendChild(b); document.body.appendChild(k);
                }
                k.style.display = 'block';
            }
            if (kayit.waiting && navigator.serviceWorker.controller) hazir(kayit.waiting);
            kayit.addEventListener('updatefound', function () {
                var yeni = kayit.installing;
                yeni && yeni.addEventListener('statechange', function () {
                    if (yeni.state === 'installed' && navigator.serviceWorker.controller) hazir(yeni);
                });
            });
            setInterval(function () { kayit.update(); }, 6 * 3600000);
        });
        var yenilendi = false, oncekiKontrol = !!navigator.serviceWorker.controller;
        navigator.serviceWorker.addEventListener('controllerchange', function () {
            // İlk kurulumda yenileme yapılmaz; yalnız kullanıcı "Güncelle" dediğinde.
            if (yenilendi || !oncekiKontrol) return; yenilendi = true; location.reload();
        });
    }

    // ---------- dış arayüz ----------
    var hazirSozu = null;
    window.MBLisans = {
        baslat: function () {
            if (hazirSozu) return hazirSozu;
            hazirSozu = (async function () {
                cihazKimligi();
                await durumKur();
                if (document.readyState === 'loading') await new Promise(function (r) { document.addEventListener('DOMContentLoaded', r); });
                arayuzKur();
                bildir();
                guncellemeKur();
                if (durum.mod === 'demo' && !oku('mb_ilk_acilis')) { yaz('mb_ilk_acilis', '1'); ekraniAc(); }
                else if (durum.uyari) ekraniAc();
                sessizYenile();
                window.addEventListener('online', sessizYenile);
                return durum;
            })();
            return hazirSozu;
        },
        lisansli: function () { return durum.mod === 'lisansli'; },
        durum: function () { return durum; },
        ozellik: function (ad) { return durum.mod === 'lisansli'; },
        enstrumanIzinli: function (ad) {
            if (durum.mod === 'lisansli') return true;
            return DEMO_ENSTRUMANLAR.indexOf(String(ad || '').toLocaleLowerCase('tr-TR').trim()) >= 0;
        },
        azamiResim: function () { return durum.mod === 'lisansli' ? 6 : 2; },
        filigran: function () { return durum.mod === 'lisansli' ? null : 'Demo · cekirdekdijital.com'; },
        kimlik: function () {
            if (durum.mod !== 'lisansli') return null;
            return { ad: durum.veri.n || '', logo: durum.veri.logo || '', paket: durum.veri.pa || '', kod: durum.veri.p || '' };
        },
        ekraniAc: ekraniAc,
        kilitli: function (ne) {
            if (durum.mod === 'lisansli') return false;
            ekraniAc();
            var k = kok.querySelector('p');
            if (k) k.textContent = (ne ? ne + ' lisanslı sürümde açılır. ' : '') + 'Tüm özellikler için lisans anahtarınızı girin.';
            return true;
        },
        dinle: function (f) { dinleyiciler.push(f); }
    };
})();
