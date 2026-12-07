const { chromium } = require('playwright');
const [,, senaryo] = process.argv;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.addInitScript(() => {
    class F { constructor(){ window.__rec = this; this.n = 0; } start(){} abort(){} stop(){} }
    window.SpeechRecognition = F; window.webkitSpeechRecognition = F;
    // her cümle (final) yeni bir sonuç sırası alır
    window.__ev = (t, fin) => { const r = window.__rec; const x = [{ transcript: t }]; x.isFinal = fin; const res = []; for (let i = 0; i < r.n; i++) { const y = [{ transcript: '' }]; y.isFinal = true; res.push(y); } res.push(x); r.onresult({ resultIndex: r.n, results: res }); if (fin) r.n++; };
  });
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(800);
  await p.evaluate(() => { sekme('dinle'); return sayfaAc(5); }); await p.waitForTimeout(900);
  const bilgi = await p.evaluate(() => { const lz = A.liste.findIndex(x => x.vakif === 'lazim'); return { lz, bas: lz - 5, w: A.liste.map(x => x.t) }; });
  await p.evaluate((bas) => { D.dinle.duzelt = false; A.ot.poz = bas; baslat(); }, bilgi.bas);
  const cumle = async (kelimeler, yarim) => {
    for (let k = 1; k <= kelimeler.length; k++) { const s = kelimeler.slice(0, k).join(' '); await p.evaluate(s => __ev(s, false), s); await p.waitForTimeout(40); await p.evaluate(s => __ev(s, false), s); await p.waitForTimeout(40); }
    if (yarim) { const s = kelimeler.slice(0, -1).join(' ') + ' ' + yarim; for (let r = 0; r < 4; r++) { await p.evaluate(s => __ev(s, false), s); await p.waitForTimeout(150); } } // dururken son kelime yarım görünüyor
    await p.waitForTimeout(700);
    await p.evaluate(s => __ev(s, true), kelimeler.join(' ')); await p.waitForTimeout(300); // tanıma kesinleşti
  };
  const w = bilgi.w, lz = bilgi.lz;
  if (senaryo === 'durdu') { await cumle(w.slice(lz - 5, lz + 1), w[lz].slice(0, 3)); await cumle(w.slice(lz + 1, lz + 6)); }
  else { await cumle(w.slice(lz - 5, lz + 6)); }
  console.log(senaryo.padEnd(10), '| lâzım durak:', w[lz], '| hatalar:', JSON.stringify(await p.evaluate(() => A.ot.hatalar.map(h => h.tur + ':' + A.liste[h.i].t))), '| poz', await p.evaluate(() => A.ot.poz), '/', lz + 6);
  await b.close();
})();
