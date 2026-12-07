const { chromium } = require('playwright');
const senaryo = process.argv[2];
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.addInitScript(() => {
    class F { constructor(){ window.__rec = this; } start(){} abort(){} stop(){} }
    window.SpeechRecognition = F; window.webkitSpeechRecognition = F;
    window.__ev = (t, fin) => { const x = [{ transcript: t }]; x.isFinal = fin; window.__rec.onresult({ resultIndex: 0, results: [x] }); };
  });
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(800);
  await p.evaluate(() => sayfaAc(2)); await p.waitForTimeout(800);
  await p.evaluate(() => { D.dinle.duzelt = false; baslat(); });
  const w = await p.evaluate(() => A.liste.slice(0, 10).map(x => x.t));
  const said = { tekrar: [w[0], w[1], 'كتاب', w[2], w[3], w[4], w[5]],
                 geriden: [w[0], w[1], 'كتاب', w[1], w[2], w[3], w[4], w[5]],
                 devam: [w[0], w[1], 'كتاب', w[3], w[4], w[5]] }[senaryo];
  const uy = [];
  for (let k = 1; k <= said.length; k++) {
    const s = said.slice(0, k).join(' ');
    for (let r = 0; r < 3; r++) { await p.evaluate(s => __ev(s, false), s); await p.waitForTimeout(40); }
    const u = await p.evaluate(() => getComputedStyle(uyari).display !== 'none' ? uyari.textContent : '');
    if (u && u !== uy[uy.length - 1]) uy.push(u);
  }
  await p.evaluate(s => __ev(s, true), said.join(' ')); await p.waitForTimeout(200);
  console.log(senaryo, '| uyarılar:', uy.join(' / '), '| poz', await p.evaluate(() => A.ot.poz), '| durum', await p.evaluate(() => A.ot.durum.slice(0, 8).join('')), '| hatalar', JSON.stringify(await p.evaluate(() => A.ot.hatalar.map(h => h.tur + h.i + (h.duzeldi ? '✓' : '')))));
  await b.close();
})();
