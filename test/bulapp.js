const { chromium } = require('playwright');
const [,, senaryo] = process.argv;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 400, height: 800 } });
  await p.addInitScript(() => {
    class F { constructor(){ window.__rec = this; } start(){ setTimeout(() => this.onstart && this.onstart(), 5); } abort(){} stop(){} }
    window.SpeechRecognition = F; window.webkitSpeechRecognition = F;
    window.__ev = (t, fin) => { const x = [{ transcript: t }]; x.isFinal = fin; window.__rec && window.__rec.onresult({ resultIndex: 0, results: [x] }); };
  });
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(800);
  const sade = await p.evaluate(() => fetch('metin/sade.json').then(r => r.json()));
  const oku = async (kelimeler) => { for (let k = 1; k <= kelimeler.length; k++) { const s = kelimeler.slice(0, k).join(' '); for (let r = 0; r < 2; r++) { await p.evaluate(s => __ev(s, false), s); await p.waitForTimeout(60); } } await p.evaluate(s => __ev(s, true), kelimeler.join(' ')); await p.waitForTimeout(900); };
  if (senaryo === 'kursi') {
    await p.click('#b-bul'); await p.waitForTimeout(500);
    const ayet = sade[1][254].split(' '); // 2:255
    await oku(['بسم', 'الله', 'الرحمن', 'الرحيم', ...ayet.slice(0, 12)]);
  } else {
    await p.evaluate(() => { D.dinle.mod = 'isaretle'; sekme('dinle'); return sayfaAc(5); }); await p.waitForTimeout(900);
    await p.evaluate(() => { A.ot.poz = 20; baslat(); });
    const w = await p.evaluate(() => A.liste.slice(20, 26).map(x => x.t));
    await oku(w);
    const yasin = sade[35][11].split(' ').concat(sade[35][12].split(' ')); // 36:12-13
    await oku(yasin.slice(0, 10));
  }
  const d = await p.evaluate(() => ({ sayfa: A && A.p, poz: A && A.ot.poz, kelime: A && A.liste[A.ot.poz - 1] && (A.liste[A.ot.poz - 1].su + ':' + (A.liste[A.ot.poz - 1].a + 1) + ' ' + A.liste[A.ot.poz - 1].t), hatalar: A && A.ot.hatalar.map(h => h.tur), serbest: serbestOkuma, mik: document.getElementById('mik').classList.contains('on'), seri: document.getElementById('uyari').textContent }));
  console.log(senaryo, '→', JSON.stringify(d));
  await p.screenshot({ path: __dirname + '/cikti/bul-' + senaryo + '.png' });
  await b.close();
})();
