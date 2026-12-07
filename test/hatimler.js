const { chromium } = require('playwright');
const O = __dirname + '/cikti/';
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 400, height: 900 } });
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.addInitScript(() => {
    if (sessionStorage.getItem('x')) return; sessionStorage.setItem('x', 1);
    const t = new Date(), k = (n) => { const x = new Date(t); x.setDate(x.getDate() - n); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
    localStorage.setItem("kuran-takip-v1", JSON.stringify({ hedef: 8, gunluk: { [k(0)]: 16 }, sayfa: 16, hedefBas: k(1), dinle: { sure: 2, ayet: 105 }, sayfaGun: { 16: k(0) } }));
  });
  await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(800);
  const durum = (ad) => p.evaluate((ad) => ad + ' | aktif: ' + aktifHatim().ad + ' | sayfa ' + D.sayfa + ' | hedef ' + D.hedef + ' | bugün ' + (D.gunluk[bugun()] || 0) + ' | yer ' + D.dinle.sure + ':' + D.dinle.ayet + ' | liste: ' + D.hatimListesi.map(h => h.ad).join(', '), ad);
  console.log(await durum('göç'));
  await p.click('nav button[data-s="hatim"]'); await p.click('#hatim-yeni'); await p.waitForTimeout(200);
  await p.fill('#yh-ad', 'Ramazan hatmi'); await p.fill('#yh-hedef', '20'); await p.click('#yh-tamam'); await p.waitForTimeout(300);
  console.log(await durum('yeni hatim'));
  await p.evaluate(() => oku(3)); console.log(await durum('yeni hatimde 3 sayfa'));
  await p.click('#hatim-liste li[data-h="h1"]'); await p.waitForTimeout(200); console.log(await durum('Hatmim seçildi'));
  // serbest okuma: Kur'an sekmesinden Yâsîn aç
  await p.evaluate(() => buradanOku(36, 1)); await p.waitForTimeout(1000);
  console.log(await durum('serbest Yâsîn açıldı'), '| başlık:', await p.$eval('#d-mod', x => x.textContent));
  await p.click('nav button[data-s="bugun"]'); await p.click('#b-oku'); await p.waitForTimeout(1000);
  console.log('Kaldığın yerden oku → açılan sayfa', await p.evaluate(() => A.p), '| başlık:', await p.$eval('#d-mod', x => x.textContent));
  await p.click('nav button[data-s="hatim"]'); await p.waitForTimeout(300);
  await p.screenshot({ path: O + 'hatimler.png' });
  await p.click('nav button[data-s="bugun"]'); await p.waitForTimeout(200);
  await p.screenshot({ path: O + 'bugun-hatim.png', clip: { x: 0, y: 0, width: 400, height: 300 } });
  await b.close();
})();
