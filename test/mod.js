const { chromium } = require('playwright');
const [,, mod, senaryo] = process.argv;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.addInitScript(() => {
    class F { constructor(){ window.__rec = this; window.__recSay = (window.__recSay || 0) + 1; } start(){ setTimeout(() => this.onstart && this.onstart(), 5); } abort(){} stop(){} }
    window.SpeechRecognition = F; window.webkitSpeechRecognition = F;
    window.__ev = (t, fin) => { const x = [{ transcript: t }]; x.isFinal = fin; window.__rec.onresult({ resultIndex: 0, results: [x] }); };
  });
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(800);
  await p.evaluate(() => { sekme('dinle'); return sayfaAc(5); }); await p.waitForTimeout(900);
  await p.evaluate((m) => { D.dinle.mod = m; secenekCiz(); A.ot.poz = 20; baslat(); }, mod);
  const w = await p.evaluate(() => A.liste.slice(20, 34).map(x => x.t));
  // okuyucu 4. kelimeyi yanlış okur, durmadan devam eder; hocanın sesi (doğru kelime) 6. kelimeden sonra mikrofona karışır
  let soz = [w[0], w[1], w[2], 'كتاب', w[4], w[5]];
  if (mod === 'anlik' && senaryo !== 'yanki-yok') soz.push(w[3]); // hocanın yankısı
  soz = soz.concat(w.slice(6, 14));
  const uy = [];
  for (let k = 1; k <= soz.length; k++) { const s = soz.slice(0, k).join(' '); for (let r = 0; r < 2; r++) { await p.evaluate(s => __ev(s, false), s); await p.waitForTimeout(40); } const u = await p.evaluate(() => getComputedStyle(uyari).display !== 'none' ? uyari.textContent : ''); if (u && u !== uy[uy.length - 1]) uy.push(u); }
  await p.evaluate(s => __ev(s, true), soz.join(' ')); await p.waitForTimeout(300);
  console.log((mod + (senaryo ? '/' + senaryo : '')).padEnd(18), '| poz', await p.evaluate(() => A.ot.poz - 20), '/ 14 | hatalar', JSON.stringify(await p.evaluate(() => A.ot.hatalar.map(h => h.tur + '@' + (h.i - 20)))), '| şerit:', uy.join(' / ') || 'yok', '| ⚠️ düğmesi:', await p.$eval('#d-hatalar', x => x.style.display === 'none' ? 'gizli' : x.textContent));
  if (mod === 'isaretle') {
    await p.click('#d-hatalar'); await p.waitForTimeout(200);
    console.log('   hata listesi:', await p.$eval('#sheet-b', x => x.textContent), '|', await p.$$eval('#sheet-d button', l => l.map(x => x.textContent).join(' / ')));
  }
  // bekçi: tanıma sessizce kapanırsa yeniden başlar mı?
  if (senaryo === 'bekci') { const once = await p.evaluate(() => window.__recSay); await p.evaluate(() => { recAktif = false; }); await p.waitForTimeout(3000); console.log('   bekçi: tanıma yeniden başlatıldı mı?', (await p.evaluate(() => window.__recSay)) > once); }
  await b.close();
})();
