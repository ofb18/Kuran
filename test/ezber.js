const { chromium } = require('playwright');
const [,, senaryo] = process.argv;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.addInitScript(() => {
    class F { constructor(){ window.__rec = this; } start(){} abort(){} stop(){} }
    window.SpeechRecognition = F; window.webkitSpeechRecognition = F;
    window.__ev = (t, fin) => { const x = [{ transcript: t }]; x.isFinal = fin; window.__rec.onresult({ resultIndex: 0, results: [x] }); };
  });
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(800);
  await p.evaluate(() => { sekme('dinle'); return sayfaAc(1); }); await p.waitForTimeout(800);
  await p.evaluate(() => { D.dinle.gizle = true; D.dinle.duzelt = false; baslat(); });
  const w = await p.evaluate(() => A.liste.map(x => x.t));
  const Takip = { sade: (x) => x.replace(/[\u064B-\u0670\u06D6-\u06ED]/g, '') }; const said = senaryo === 'hatali' ? w.map((x, i) => i === 10 ? 'كتاب' : x) : senaryo === 'harf' ? w.map((x, i) => i === 6 ? Takip.sade(x).slice(0, -1) + 'ق' : x) : w;
  for (let k = 1; k <= said.length; k++) { const s = said.slice(0, k).join(' '); for (let r = 0; r < 3; r++) await p.evaluate(s => __ev(s, false), s); }
  await p.evaluate(s => __ev(s, true), said.join(' ')); await p.waitForTimeout(400);
  console.log(senaryo, '| Fâtiha ezber durumu:', await p.evaluate(() => D.ezber[1]), '| hatasız ayetler:', await p.evaluate(() => Object.keys((D.ezberAyet || {})[1] || {}).join(',')), '| şerit:', await p.evaluate(() => getComputedStyle(uyari).display !== 'none' ? uyari.textContent : '-'));
  await b.close();
})();
