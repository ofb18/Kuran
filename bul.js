// Yer bulma: duyulan birkaç kelimeden Kur'an'ın neresinin okunduğunu bütün metinde arar.
// Veri: metin/sade.json (114 sure × ayetlerin işaretsiz kelimeleri). Tarayıcıda ve testte (node) aynı kod çalışır.
(function (kok) {
  let W = null, K = null, IDX = null; // W: kelimeler, K: [sure, ayet, kelime no], IDX: kelime → geçtiği yerler

  function kur(veri) {
    W = []; K = []; IDX = new Map();
    veri.forEach((ayetler, si) => ayetler.forEach((a, ai) => a.split(" ").forEach((w, wi) => { if (w) { W.push(w); K.push([si + 1, ai + 1, wi + 1]); } })));
    W.forEach((w, i) => { let l = IDX.get(w); if (!l) IDX.set(w, (l = [])); l.push(i); });
  }
  const hazir = () => !!W;
  // Kaba hizalama: her duyulan kelime, sıradaki 3 kelimeden birine benziyorsa eşleşir (tanıma kelime kaçırabilir)
  function skorla(bas, H, benzer, T) {
    let j = bas, es = 0, ilk = -1, son = -1;
    for (const h of H) {
      let b = -1;
      for (let d = 0; d < 3 && j + d < W.length; d++) if (benzer(h, W[j + d]) >= T) { b = j + d; break; }
      if (b >= 0) { es++; if (ilk < 0) ilk = b; son = b; j = b + 1; }
    }
    return es ? { bas: ilk, son, skor: es } : null;
  }
  // H: duyulan kelimeler (işaretsiz). yakin: tercih edilen konum (kaldığın yerin genel sırası).
  // Döner: { su, ay, n, g } son eşleşen kelime (okuma bundan sonra sürer) ya da null (henüz emin değil)
  function bul(H, benzer, T, yakin) {
    if (!W || H.length < 3) return null;
    const oy = new Map();
    H.forEach((h, k) => {
      const l = IDX.get(h); if (!l || l.length > 3000) return;
      const a = 1 / Math.log2(2 + l.length); // nadir kelime daha çok oy verir
      for (const p of l) for (const [d, c] of [[0, 1], [-1, 0.5], [1, 0.5]]) { const s = p - k + d; if (s >= 0) oy.set(s, (oy.get(s) || 0) + a * c); }
    });
    const adaylar = [...oy.entries()].sort((a, b) => b[1] - a[1]).slice(0, 60);
    const sonuc = [];
    for (const [s] of adaylar) { const r = skorla(s, H, benzer, T); if (r) sonuc.push(r); }
    if (!sonuc.length) return null;
    // aynı yeri gösteren adayları tekle
    sonuc.sort((a, b) => b.skor - a.skor || a.bas - b.bas);
    const tek = []; for (const r of sonuc) if (!tek.some((x) => Math.abs(x.son - r.son) <= 2)) tek.push(r);
    const en = tek[0], gerek = Math.max(3, Math.ceil(H.length * 0.6));
    if (en.skor < gerek) return null;
    const esit = tek.filter((r) => r.skor === en.skor);
    let secilen = en;
    if (esit.length > 1) {
      // aynı kelimeler birden çok yerde: kaldığın yere en yakın olanı seç; yakın yer yoksa daha çok kelime bekle
      esit.sort((a, b) => Math.abs(a.son - (yakin || 0)) - Math.abs(b.son - (yakin || 0)));
      if (yakin === undefined || (Math.abs(esit[0].son - yakin) > 2000 && H.length < 8)) return null;
      secilen = esit[0];
    }
    const [su, ay, n] = K[secilen.son];
    return { su, ay, n, g: secilen.son, skor: secilen.skor, aday: esit.length };
  }
  // sure/ayet/kelime → genel sıra (yakınlık için)
  function sira(su, ay, n) { if (!W) return 0; let lo = 0, hi = K.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; const k = K[m]; if (k[0] < su || (k[0] === su && (k[1] < ay || (k[1] === ay && k[2] < n)))) lo = m + 1; else hi = m; } return lo; }

  const api = { kur, bul, sira, hazir };
  if (typeof module !== "undefined") module.exports = api; else kok.Bul = api;
})(this);
