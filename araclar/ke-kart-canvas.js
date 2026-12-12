// Küçük Esnaf ürün kartları (Müziği Boya kartlarıyla aynı tasarım dili). static.wixstatic.com sekmesinde çalıştırılır.
(async () => {
const S = 1200, BG = '#04060D', CY = '#00E5FF', PAN = '#0A1A2E', GR = '#B9C7D8', W = '#FFFFFF', MAVI = '#0B4FC7';
if (!document.getElementById('kefont')) {
  const l = document.createElement('link'); l.id = 'kefont'; l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&family=Inter:wght@400;600;700&display=swap';
  document.head.appendChild(l); await new Promise(r => l.onload = r);
}
for (const w of [400, 600, 700, 800]) await document.fonts.load(`${w} 40px Sora`);
const FONT = 'Sora, Inter, "Segoe UI", system-ui, sans-serif';
const yukle = s => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.src = s; });
const ANA = await yukle('/media/0f8ea2_eb93c2f1311b400eaee3a012b6710e87~mv2.jpeg');
const YAZICI = await yukle('/media/0f8ea2_32c5444ad784453680ac9e4eabc8fb80~mv2.jpeg');
const FIS = await yukle('/media/0f8ea2_0add1fcc5bda4353bde65623bedc232f~mv2.jpeg');
const f = (w, s) => `${w} ${s}px ${FONT}`;
function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
function zemin(c) {
  c.fillStyle = BG; c.fillRect(0, 0, S, S);
  let g = c.createRadialGradient(200, 150, 0, 200, 150, 750); g.addColorStop(0, 'rgba(0,90,120,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, S, S);
  g = c.createRadialGradient(1100, 1150, 0, 1100, 1150, 650); g.addColorStop(0, 'rgba(20,60,160,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, S, S);
  c.strokeStyle = 'rgba(40,70,100,.18)'; c.lineWidth = 1;
  for (let x = 0; x < S; x += 60) { c.beginPath(); c.moveTo(x + .5, 0); c.lineTo(x + .5, S); c.stroke(); }
  for (let y = 0; y < S; y += 60) { c.beginPath(); c.moveTo(0, y + .5); c.lineTo(S, y + .5); c.stroke(); }
}
function neon(c, x, y, w, h, r) {
  c.save(); c.shadowColor = 'rgba(0,229,255,.6)'; c.shadowBlur = 28; rr(c, x, y, w, h, r); c.fillStyle = PAN; c.fill(); c.restore();
  rr(c, x, y, w, h, r); c.lineWidth = 3; c.strokeStyle = CY; c.stroke();
}
function logo(c, x, y, s) { // mavi kare + barkodlu fiş
  const k = s / 160;
  rr(c, x, y, s, s, s * .22); c.fillStyle = MAVI; c.fill();
  c.save(); c.translate(x, y); c.scale(k, k);
  c.fillStyle = W; c.beginPath(); c.moveTo(36, 18); c.lineTo(124, 18); c.lineTo(124, 120);
  for (let i = 0; i < 4; i++) { c.lineTo(113 - i * 22, 130); c.lineTo(102 - i * 22, 120); }
  c.lineTo(36, 130); c.closePath(); c.fill();
  c.fillStyle = '#111'; const bars = [3, 1, 2, 1, 3, 2, 1, 1, 3, 1, 2, 3, 1, 2, 1, 3, 2, 1, 2, 3];
  let bx = 48; for (const b of bars) { c.fillRect(bx, 32, b * 1.6, 26); bx += b * 1.6 + 1.6; if (bx > 112) break; }
  c.fillStyle = '#C9D3E3'; c.fillRect(48, 70, 52, 5); c.fillRect(48, 82, 40, 5); c.fillRect(48, 94, 46, 5);
  c.restore();
}
function ust(c) {
  logo(c, 70, 64, 92);
  c.fillStyle = W; c.font = f(700, 52); c.textBaseline = 'top'; c.fillText('Küçük Esnaf', 182, 72);
  c.fillStyle = GR; c.font = f(400, 26); c.fillText('Barkodla stok takibi, satış ve fiş uygulaması', 184, 132);
}
function alt(c, sag = 'cekirdekdijital.com') {
  c.fillStyle = W; c.font = f(600, 26); c.fillText('Çekirdek Dijital', 70, S - 78);
  c.fillStyle = GR; c.font = f(400, 26); const w = c.measureText(sag).width; c.fillText(sag, S - 70 - w, S - 78);
}
function telefon(c, img, x, y, h) { // ekran görüntüsü telefon çerçevesinde
  const w = Math.round(h * img.width / img.height), p = 14;
  c.save(); c.shadowColor = 'rgba(0,229,255,.55)'; c.shadowBlur = 40; rr(c, x - p, y - p, w + 2 * p, h + 2 * p, 40); c.fillStyle = '#0B0F18'; c.fill(); c.restore();
  rr(c, x - p, y - p, w + 2 * p, h + 2 * p, 40); c.lineWidth = 3; c.strokeStyle = CY; c.stroke();
  c.save(); rr(c, x, y, w, h, 28); c.clip(); c.drawImage(img, x, y, w, h); c.restore();
  return x + w + p;
}
function foto(c, img, x, y, w, h, kx = .5, ky = .5) { // kırparak yerleştir
  const o = Math.max(w / img.width, h / img.height), sw = w / o, sh = h / o;
  const sx = (img.width - sw) * kx, sy = (img.height - sh) * ky;
  c.save(); c.shadowColor = 'rgba(0,229,255,.55)'; c.shadowBlur = 36; rr(c, x, y, w, h, 22); c.fillStyle = '#000'; c.fill(); c.restore();
  c.save(); rr(c, x, y, w, h, 22); c.clip(); c.drawImage(img, sx, sy, sw, sh, x, y, w, h); c.restore();
  rr(c, x, y, w, h, 22); c.lineWidth = 2; c.strokeStyle = CY; c.stroke();
}
function rozet(c, x, y, t, dolu = true) {
  c.font = f(700, 28); const w = c.measureText(t).width + 44;
  rr(c, x, y, w, 56, 28); if (dolu) { c.fillStyle = CY; c.fill(); } c.lineWidth = 2; c.strokeStyle = CY; c.stroke();
  c.fillStyle = dolu ? BG : CY; c.fillText(t, x + 22, y + 12); return x + w + 14;
}
function sar(c, t, en) { const k = t.split(' '), s = []; let a = ''; for (const x of k) { const d = (a + ' ' + x).trim(); if (c.measureText(d).width > en && a) { s.push(a); a = x; } else a = d; } s.push(a); return s; }
function maddeler(c, liste, x, y, en, fs = 29, ara = 22) {
  c.font = f(600, fs);
  for (const m of liste) {
    sar(c, m, en).forEach((s, i) => { if (!i) { c.fillStyle = CY; c.beginPath(); c.arc(x + 7, y + fs * .65, 7, 0, 7); c.fill(); } c.fillStyle = W; c.fillText(s, x + 30, y); y += fs + 11; });
    y += ara;
  }
  return y;
}
function tuval() { const cv = document.createElement('canvas'); cv.width = cv.height = S; const c = cv.getContext('2d'); zemin(c); ust(c); return [cv, c]; }
function fiyatKutu(c, fiyat, eski, sag1, sag2) {
  neon(c, 70, 900, 1060, 160, 26);
  c.fillStyle = CY; c.font = f(800, 78); c.fillText(fiyat, 110, 920);
  const fw = c.measureText(fiyat).width;
  c.fillStyle = GR; c.font = f(600, 34); c.fillText(eski, 130 + fw, 950);
  const ew = c.measureText(eski).width; c.strokeStyle = GR; c.lineWidth = 3; c.beginPath(); c.moveTo(126 + fw, 970); c.lineTo(134 + fw + ew, 970); c.stroke();
  c.fillStyle = GR; c.font = f(400, 26); c.fillText('KDV dahil · tek ödeme, aylık abonelik yok', 110, 1012);
  c.textAlign = 'right'; c.fillStyle = W; c.font = f(600, 28); c.fillText(sag1, 1090, 950);
  c.fillStyle = GR; c.font = f(400, 26); c.fillText(sag2, 1090, 992); c.textAlign = 'left';
}
const sonuc = {};
{ // 1. Aktivasyon kodu
  const [cv, c] = tuval();
  c.fillStyle = W; c.font = f(700, 86); c.fillText('Aktivasyon Kodu', 68, 232);
  let x = rozet(c, 72, 348, 'Süresiz'); x = rozet(c, x, 348, '1 cihaz'); rozet(c, x, 348, 'İnternetsiz', false);
  maddeler(c, ['Barkodla ürün ekle, sat, stok tut', 'Bluetooth termal yazıcıdan tek dokunuşla fiş', 'Excel ile yedekle, yeni cihaza taşı', 'Yazıcı dahil değildir; klasik Bluetooth (SPP) yazıcı gerekir'], 72, 455, 560);
  telefon(c, ANA, 800, 440, 420);
  fiyatKutu(c, '4.000 TL', '6.000 TL', 'Kod WhatsApp / e-postayla', 'Android uygulaması');
  alt(c); sonuc['ke-kod-kart'] = cv;
}
{ // 2. Yazıcılı paket
  const [cv, c] = tuval();
  c.fillStyle = W; c.font = f(700, 86); c.fillText('Yazıcılı Paket', 68, 232);
  let x = rozet(c, 72, 348, 'Kod + yazıcı'); x = rozet(c, x, 348, 'Ücretsiz kargo'); rozet(c, x, 348, 'Süresiz', false);
  maddeler(c, ['Aktivasyon kodu ve Bluetooth termal fiş yazıcısı', 'Kutudan çıkar, fiş basmaya hazır', 'Barkodla ürün ekle, sat, stok tut', 'Türkiye geneli ücretsiz kargo'], 72, 455, 520);
  foto(c, YAZICI, 660, 440, 470, 420, .45, .55);
  fiyatKutu(c, '6.500 TL', '8.000 TL', 'Yazıcı kargoyla gelir', 'Kod WhatsApp / e-postayla');
  alt(c); sonuc['ke-yazicili-kart'] = cv;
}
{ // 3. Özellikler
  const [cv, c] = tuval();
  c.fillStyle = W; c.font = f(700, 64); c.fillText('Barkodla sat, stoğu yönet', 70, 240);
  c.fillStyle = GR; c.font = f(400, 30); c.fillText('Tamamen internetsiz çalışır, aylık ücret yoktur', 72, 325);
  telefon(c, ANA, 100, 430, 600);
  maddeler(c, ['Kamerayla barkod okutup ürün ekleme', 'Barkodu olmayan ürüne barkod üretip yazdırma', 'Barkod okutarak satış, otomatik toplam', 'Stok takip: düzenleme ve silme', 'Günlük satış adedi ve ciro raporu', 'Excel ile yedekleme ve geri yükleme'], 470, 440, 650, 30, 26);
  alt(c); sonuc['ke-ozellikler'] = cv;
}
{ // 4. Fiş
  const [cv, c] = tuval();
  c.fillStyle = W; c.font = f(700, 64); c.fillText('Her fişte işletmeniz', 70, 240);
  c.fillStyle = GR; c.font = f(400, 30); c.fillText('İşletme adı, adres ve telefon fişe otomatik basılır', 72, 325);
  foto(c, FIS, 70, 420, 515, 640, .5, .45);
  foto(c, YAZICI, 615, 420, 515, 640, .45, .55);
  alt(c, 'Klasik Bluetooth (SPP) termal yazıcılarla uyumlu'); sonuc['ke-fis'] = cv;
}
{ // 5. Nasıl çalışır
  const [cv, c] = tuval();
  c.fillStyle = W; c.font = f(700, 64); c.fillText('3 adımda başlayın', 70, 240);
  const ad = [['1', 'Paketi seçin', 'Ödemeyi iyzico güvencesiyle yapın.'], ['2', 'Cihaz Kodunu iletin', 'Uygulamadaki Cihaz Kodunu WhatsApp veya e-postayla bize gönderin.'], ['3', 'Kodunuz gelsin', 'Aktivasyon kodunuz en geç 1 iş günü içinde WhatsApp ve/veya e-postayla gelir.']];
  let y = 380;
  for (const [n, b, a] of ad) {
    neon(c, 70, y, 1060, 190, 26);
    c.fillStyle = CY; c.beginPath(); c.arc(160, y + 95, 50, 0, 7); c.fill();
    c.fillStyle = BG; c.font = f(800, 56); c.textAlign = 'center'; c.fillText(n, 160, y + 62); c.textAlign = 'left';
    c.fillStyle = W; c.font = f(700, 40); c.fillText(b, 250, y + 40);
    c.fillStyle = GR; c.font = f(400, 27); let yy = y + 100; for (const s of sar(c, a, 820)) { c.fillText(s, 250, yy); yy += 36; }
    y += 220;
  }
  alt(c, 'İlk 6 ayda 1 kez ücretsiz yeniden aktivasyon'); sonuc['ke-nasil-calisir'] = cv;
}
window.__keKart = sonuc;
document.body.innerHTML = ''; document.body.style.cssText = 'background:#222;display:flex;flex-wrap:wrap;gap:6px;margin:0';
for (const [k, cv] of Object.entries(sonuc)) { cv.style.width = '300px'; cv.title = k; document.body.appendChild(cv); }
return Object.keys(sonuc).join(',');
})()
