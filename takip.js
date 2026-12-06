// Okuma takip motoru: ses tanımadan gelen kelimeleri mushaf metniyle hizalar, hataları sınıflar.
// Tarayıcıda ve testte (node) aynı kod çalışır.
(function (kok) {
  // Harekeleri, Kur'an işaretlerini ve yazım farklarını kaldırır: Osmanlı hattı ile düz imlayı karşılaştırılabilir yapar.
  function sade(w) {
    return String(w)
      .replace(/[ؐ-ًؚ-ٰٟۖ-ۭـ]/g, "")
      .replace(/[ٱأإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي")
      .replace(/ء/g, "").replace(/[^ء-ي]/g, "");
  }
  const iskelet = (s) => s.replace(/ا/g, "");

  function lev(a, b) {
    if (a === b) return 0;
    const m = a.length, n = b.length;
    if (!m) return n; if (!n) return m;
    let onceki = Array.from({ length: n + 1 }, (_, j) => j);
    for (let i = 1; i <= m; i++) {
      const su = [i];
      for (let j = 1; j <= n; j++) su[j] = Math.min(onceki[j] + 1, su[j - 1] + 1, onceki[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      onceki = su;
    }
    return onceki[n];
  }
  const oran = (a, b) => (a.length || b.length) ? 1 - lev(a, b) / Math.max(a.length, b.length) : 1;
  // İki kelimenin benzerliği (0..1): elifli ve elifsiz yazımın iyisini alır
  function benzer(s1, s2) {
    if (s1 === s2) return 1;
    const k1 = iskelet(s1), k2 = iskelet(s2);
    return Math.max(oran(s1, s2), k1 && k2 ? oran(k1, k2) : 0);
  }

  const MUKATTAA = new Set(["الم", "المص", "الر", "المر", "كهيعص", "طه", "طسم", "طس", "يس", "ص", "حم", "عسق", "ق", "ن"]);
  const BESMELE = "بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ";
  // Okumaya başlarken söylenen dualar: metinde yoksa hata sayılmaz (sure ortasından başlarken, Tevbe'de)
  const DUALAR = [BESMELE, "أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ"].map((d) => d.split(" ").map(sade));

  // Sure metninden beklenen kelime listesi. tokenler: ekranda gösterilecek parçalar (ayet ayet)
  function kelimeler(sureNo, ayetler) {
    const liste = [], ayetTok = [];
    if (sureNo !== 1 && sureNo !== 9) {
      BESMELE.split(" ").forEach((t, w) => liste.push({ t, s: sade(t), a: -1, w, n: w + 1, opt: true }));
    }
    ayetler.forEach((metin, a) => {
      let n = 0; // ayetteki kelime sırası (ses arşivindeki numara)
      const toks = metin.split(/\s+/).filter(Boolean).map((t, w) => {
        const s = sade(t);
        if (!s) return { t, i: -1 };
        const opt = w === 0 && (a === 0 || (sureNo === 42 && a === 1)) && MUKATTAA.has(s);
        // Durak işareti: ۘ (م) durmak lâzım; ۖ ۗ ۚ ۛ okuyucuya kalmış
        const vakif = t.includes("\u06D8") ? "lazim" : /[\u06D6\u06D7\u06DA\u06DB]/.test(t) ? "serbest" : "";
        liste.push({ t, s, a, w, n: ++n, opt, vakif });
        return { t, i: liste.length - 1 };
      });
      ayetTok.push(toks);
    });
    tecvit(liste);
    return { liste, ayetTok };
  }

  // Tecvit: kelime sonu nûn-ı sâkin ya da tenvin ve sonraki kelime idğam (ي ر م ل و ن) ya da iklab (ب) harfiyle
  // başlıyorsa okunuşu değişir: "وَإِن يَأۡتُوكُمۡ" → "وَإِيَّأۡتُوكُمۡ". Bu okunuşları da doğru say.
  const TENVIN = /[\u064B-\u064D\u0656\u0657\u065E\u08F0-\u08F2]/;
  const HAREKE = /[\u064E-\u0651]/;
  function tecvit(liste) {
    for (let i = 0; i + 1 < liste.length; i++) {
      const x = liste[i], s = x.s, n = liste[i + 1].s, ilk = n[0];
      if (!s || !n) continue;
      const son = x.t.lastIndexOf("ن");
      const sakin = s.endsWith("ن") && son >= 0 && !HAREKE.test(x.t.slice(son + 1));
      const tenvin = TENVIN.test(x.t);
      if (!sakin && !tenvin) continue;
      const govde = sakin ? s.slice(0, -1) : s;
      const alt = [];
      if ("يرملون".includes(ilk)) {
        alt.push(govde, govde + ilk);            // "واي", "وا"
        x.bir = govde + n;                        // tek kelime duyulursa: "وايأتوكم"
        if (ilk !== "ن") x.bir2 = govde + ilk + n; // şeddeyle: "وايياتوكم"
      } else if (ilk === "ب") {
        alt.push(govde + "م", govde);             // iklab: "من بعد" → "مم بعد"
        x.bir = govde + "م" + n;
      }
      if (alt.length) x.alt = alt.filter((a) => a && a !== s);
    }
    return liste;
  }
  // Beklenen kelimeyle benzerlik: tecvitli okunuşları da dener
  const eb = (h, e) => { let b = benzer(h, e.s); if (e.alt) for (const a of e.alt) { const c = benzer(h, a); if (c > b) b = c; } return b; };

  // Ayet kimliği: sayfa görünümünde birden çok sure olabilir, o yüzden varsa küresel ayet sırası (g) kullanılır
  const ak = (x) => (x.g !== undefined ? x.g : x.a);

  const ESIK = { dusuk: 0.6, normal: 0.7, yuksek: 0.8 };

  // Duyulan kelimeleri (H) beklenen listenin poz'dan sonraki penceresiyle hizalar (yarı-global düzenleme mesafesi).
  function hizala(E, poz, H, T) {
    const m = H.length, W = Math.min(E.length - poz, m * 2 + 10);
    const INF = 1e9;
    const C = Array.from({ length: m + 1 }, () => new Float64Array(W + 1).fill(INF));
    const B = Array.from({ length: m + 1 }, () => new Array(W + 1));
    C[0][0] = 0;
    const sim = (h, j) => eb(h, E[poz + j]);
    const esCost = (s) => s >= T ? 0 : s >= 0.4 ? 0.6 : 0.95;
    for (let i = 0; i <= m; i++) for (let j = 0; j <= W; j++) {
      const c = C[i][j]; if (c >= INF) continue;
      const dene = (ii, jj, cc, op, x) => { if (ii <= m && jj <= W && c + cc < C[ii][jj]) { C[ii][jj] = c + cc; B[ii][jj] = { i, j, op, x }; } };
      if (j < W) dene(i, j + 1, E[poz + j].opt ? 0.05 : 0.9, "D"); // beklenen kelime atlandı
      if (i < m) dene(i + 1, j, 1, "I"); // fazladan duyulan kelime
      if (i < m && j < W) { const s = sim(H[i], j); dene(i + 1, j + 1, esCost(s), "M", s); }
      if (i + 1 < m && j < W) { const s = sim(H[i] + H[i + 1], j); if (s >= T) dene(i + 2, j + 1, 0.05, "M2", s); }
      if (i < m && j + 1 < W) {
        const e = E[poz + j];
        let s = benzer(H[i], e.s + E[poz + j + 1].s);
        if (e.bir) s = Math.max(s, benzer(H[i], e.bir), e.bir2 ? benzer(H[i], e.bir2) : 0);
        if (s >= T) dene(i + 1, j + 2, 0.05, "E2", s);
      }
    }
    // Tüm duyulanlar tüketilmeli; beklenende herhangi bir yerde durulabilir
    let enj = 0;
    for (let j = 0; j <= W; j++) if (C[m][j] < C[m][enj] - 1e-9) enj = j;
    const ops = [];
    for (let i = m, j = enj; i > 0 || j > 0;) { const b = B[i][j]; if (!b) break; ops.push({ ...b, ii: i, jj: j }); i = b.i; j = b.j; }
    ops.reverse();
    // Sondaki atlamalar sayılmaz (henüz okunmadı)
    while (ops.length && ops[ops.length - 1].op === "D") ops.pop();
    return ops;
  }

  // Okuyucu başka yere geçtiyse surede duyulan diziye en çok benzeyen yeri bulur
  function yerBul(E, H, T) {
    let en = -1, enP = 0;
    for (let p = 0; p < E.length; p++) {
      let say = 0;
      for (let k = 0; k < H.length && p + k < E.length; k++) if (eb(H[k], E[p + k]) >= T) say++;
      if (say > enP) { enP = say; en = p; }
    }
    return { p: en, puan: enP / H.length };
  }

  // Bir oturum: duyulanları işler, ilerlemeyi ve hataları tutar
  function Oturum(E, poz, hassasiyet) {
    this.E = E; this.poz = poz || 0; this.T = ESIK[hassasiyet] || ESIK.normal;
    this.durum = new Array(E.length).fill(0); // 0 bekliyor, 1 doğru, 2 hata (harf/yanlış), 3 atlandı, 4 hata sonradan düzeltildi
    this.hatalar = []; this.dogru = 0; this.kelime = 0;
    this.sonHata = -1; // en son hatalı kelime: okuyucu geri dönüp düzeltirse yakalamak için
    this.dua = null; // yarıda kalmış besmele/eûzü eşleşmesi: { d: dua no, k: sıradaki kelime }
    // Uymayan son kelimeler hemen hata sayılmaz, sonraki kelimelerle birlikte değerlendirilir:
    // okuyucu başka yerden başladıysa 3 kelimede yeri bulunur; gerçekten yanlışsa bir sonraki kelimede uyarılır
    this.bekleyen = [];
    this.durakYeri = -1; // okuyucunun en son durduğu kelime (durdu() ile)
    this.kilit = false; // takip okuyucuyu yakaladı mı (ilk doğru eşleşmeden sonra true)
  }
  // Okuyucu durdu (uzun sessizlik ya da tanıma cümleyi bitirdi): en son okunan kelimede durulmuş sayılır
  Oturum.prototype.durdu = function () { if (this.poz > 0) this.durakYeri = this.poz - 1; };
  // affet: hoca düzeltirken duyulmayan kelimeler için baştaki atlama/fazlalık hata sayılmaz
  Oturum.prototype.uygula = function (metin, kaydet, affet) {
    const E = this.E, T = this.T;
    let H = String(metin).split(/\s+/).map(sade).filter(Boolean);
    // Besmele ve eûzüyü ayıkla (kelime kelime gelse de): beklenen yer zaten besmele değilse
    let dua = this.dua ? { ...this.dua } : null;
    H = H.filter((h) => {
      if (dua) {
        // Tanıma kelimeleri birleştirebilir ya da birini kaçırabilir: "بسمالله", "بسم الرحمن"
        const x = DUALAR[dua.d], k = dua.k, t = Math.min(T, 0.65);
        const adim = benzer(h, x[k]) >= t ? 1 : k + 1 < x.length && (benzer(h, x[k] + x[k + 1]) >= t || benzer(h, x[k + 1]) >= t) ? 2
          : k + 2 < x.length && benzer(h, x[k] + x[k + 1] + x[k + 2]) >= t ? 3 : 0;
        if (adim) { dua.k += adim; if (dua.k >= x.length) dua = null; return false; }
        dua = null;
      }
      const e = E[this.poz];
      if (e && eb(h, e) >= T) return true;
      // Surenin besmelesi metinde varsa besmele takip edilir; eûzü her zaman ayıklanır
      const izin = (i) => !(i === 0 && e && e.a === -1);
      let d = DUALAR.findIndex((x, i) => izin(i) && benzer(h, x[0]) >= T);
      if (d >= 0) { dua = { d, k: 1 }; return false; }
      d = DUALAR.findIndex((x, i) => izin(i) && benzer(h, x[0] + x[1]) >= T); // "بسمالله"
      if (d >= 0) { dua = { d, k: 2 }; return false; }
      return true;
    });
    if (kaydet) this.dua = dua;
    let eskiBekleyen = this.bekleyen;
    let poz = this.poz, kendiDuzeltti = false;
    // Bekleyen (uymayan) kelimeden sonra okuyucu 1-3 kelime geri dönüp tekrar okuyorsa kendi düzeltmiştir:
    // bekleyeni hata saymadan at, takibi o kelimeye al
    if (eskiBekleyen.length && H.length && this.kilit && !(poz < E.length && eb(H[0], E[poz]) >= T)) {
      for (let q = poz - 1; q >= Math.max(0, poz - 3); q--) if (eb(H[0], E[q]) >= T) { poz = q; kendiDuzeltti = true; break; }
    }
    if (kendiDuzeltti) eskiBekleyen = []; else H = eskiBekleyen.concat(H);
    if (!H.length || this.poz >= this.E.length) return { poz: this.poz, yeni: [], kayip: false, duzeltilen: [] };
    // Hatadan sonra geri dönüş: duyulan ilk kelime son hatalı kelimeye (ya da en fazla 3 öncesine) uyuyorsa
    // okuyucu düzeltmek için tekrar ediyordur; takibi oraya al, sıradaki kelimeyi bekleme
    let geri = kendiDuzeltti;
    const sh = kendiDuzeltti ? -1 : this.sonHata;
    if (sh >= 0 && sh < poz && poz - sh <= 6) {
      const ileri = poz < E.length ? eb(H[0], E[poz]) : 0;
      for (let q = sh; q >= Math.max(0, sh - 5); q--) {
        const b = eb(H[0], E[q]);
        if (b >= T) { if (!(ileri >= T && ileri >= b)) { geri = true; poz = q; } break; }
      }
    }
    let ops = hizala(E, poz, H, T);
    const kotu = (o) => o.filter((x) => x.op === "I" || (x.op === "M" && x.x < T)).length;
    const yeni = [];
    let kayip = false;
    if (!geri && H.length >= 3 && kotu(ops) > H.length * 0.6) {
      const y = yerBul(E, H, T);
      if (y.puan >= 0.6 && y.p !== poz) {
        if (kaydet && y.p > poz && this.kilit) { // başlangıçta yer aramak atlama sayılmaz
          // İleri atladıysa: arada kalan ayetleri "ayet atlama" say (en fazla 2 ayet; daha uzaksa bilinçli geçiştir)
          const a1 = ak(E[poz]), a2 = ak(E[y.p]);
          if (!affet && a2 - a1 <= 2) for (let a = a1; a < a2; a++) if (a >= 0) { const i = E.findIndex((x) => ak(x) === a); if (i >= 0) yeni.push({ tur: "ayet", i, h: "" }); }
          for (let j = poz; j < y.p; j++) if (!this.durum[j]) this.durum[j] = !affet && a2 - a1 <= 2 && ak(E[j]) >= 0 ? 3 : 0;
        }
        poz = y.p; ops = hizala(E, poz, H, T);
      } else if (kotu(ops) > H.length * 0.8) {
        if (kaydet) { this.bekleyen = []; this.kilit = false; }
        return { poz: this.poz, yeni: [], kayip: true, duzeltilen: [] }; // anlaşılamadı: hiçbir şey kaydetme
      } else kayip = true;
    }
    // Sondaki uymayan kelimeleri (en fazla 2) beklet; takip kilitlenmediyse telaffuz farkını da beklet
    let bekle = [];
    if (!geri) {
      let k = ops.length, bas = H.length;
      while (k > 0) {
        const o = ops[k - 1];
        const kotuOp = o.op === "I" || (o.op === "M" && o.x < T && (o.x < 0.4 || !this.kilit));
        if (o.op === "D" || kotuOp) { k--; if (o.op !== "D") bas = Math.min(bas, o.i); } else break;
      }
      if (bas < H.length && H.length - bas < 3) { bekle = H.slice(bas); ops = ops.slice(0, k); }
    }
    let atlananAyet = null, eslesti = false;
    const duzeltilen = [];
    for (const o of ops) {
      const j = poz + o.j, e = E[j];
      if (affet && !eslesti && (o.op === "D" || o.op === "I")) continue;
      if (o.op !== "D" && o.op !== "I") eslesti = true;
      if (o.op === "D") {
        if (e.opt || this.durum[j] === 1 || this.durum[j] === 4) continue; // zaten okunmuş kelime atlama sayılmaz
        // Bütün ayet atlandıysa tek bir "ayet atlama" yaz
        const ayetiTam = E.every((x, k) => ak(x) !== ak(e) || x.opt || (ops.some((p) => p.op === "D" && poz + p.j === k)));
        if (ayetiTam) { if (atlananAyet !== ak(e)) { atlananAyet = ak(e); yeni.push({ tur: "ayet", i: j, h: "" }); } }
        else yeni.push({ tur: "atlama", i: j, h: "" });
        if (kaydet) this.durum[j] = 3;
      } else if (o.op === "I") {
        if (o.i < eskiBekleyen.length && ops.some((p) => p.i > o.i && p.op !== "D" && p.op !== "I")) continue; // yanlış başlayıp hemen düzeltti
        const h = H[o.i];
        const bas = Math.max(0, poz + o.j - 8);
        const k = E.slice(bas, poz + o.j + 1).findIndex((x) => eb(h, x) >= T);
        if (k < 0) yeni.push({ tur: "fazla", i: Math.min(E.length - 1, poz + o.j), h });
        else if (!(yeni.length && yeni[yeni.length - 1].tur === "tekrar")) yeni.push({ tur: "tekrar", i: bas + k, h }); // ardışık tekrarlar tek sayılır
      } else if (o.op === "M" && o.x < T) {
        yeni.push({ tur: o.x >= 0.4 ? "harf" : "yanlis", i: j, h: H[o.i] });
        if (kaydet) this.durum[j] = 2;
      } else {
        // Durmak lâzım (م) olan kelimeden durmadan geçildiyse uyar; okuyucuya kalmış duraklarda iki durum da doğru
        const once = j - 1;
        if (once >= 0 && E[once].vakif === "lazim" && this.durakYeri !== once && (this.durum[once] === 1 || this.durum[once] === 4 || (o.op === "M" && ops.some((p) => poz + p.j === once && p.op !== "D" && p.op !== "I"))))
          yeni.push({ tur: "durak", i: once, h: "" });
        const d = (k) => { if (this.durum[k] === 2 || this.durum[k] === 3) { duzeltilen.push(k); return 4; } return this.durum[k] === 4 ? 4 : 1; };
        if (kaydet) { this.durum[j] = d(j); if (o.op === "E2") this.durum[j + 1] = d(j + 1); }
        else if (this.durum[j] === 2 || this.durum[j] === 3) duzeltilen.push(j);
      }
    }
    const son = ops.length ? ops[ops.length - 1] : null;
    let yeniPoz = son ? poz + son.jj : poz;
    if (geri) yeniPoz = Math.max(yeniPoz, this.poz); // düzeltip devam edince kaldığı yerden sürer
    if (kaydet) {
      this.poz = yeniPoz;
      if (duzeltilen.includes(this.sonHata)) this.sonHata = -1;
      if (yeniPoz > this.durakYeri + 1) this.durakYeri = -1;
      for (const h of yeni) if (h.tur !== "fazla" && h.tur !== "tekrar" && h.tur !== "durak") this.sonHata = Math.max(this.sonHata, h.i);
      for (const k of duzeltilen) { const h = this.hatalar.find((x) => x.i === k && !x.duzeldi); if (h) h.duzeldi = true; }
      this.kelime += H.length - eskiBekleyen.length;
      this.bekleyen = bekle;
      if (ops.some((o) => o.op === "M2" || o.op === "E2" || (o.op === "M" && o.x >= T))) this.kilit = true;
      this.dogru += ops.filter((o) => o.op === "M2" || o.op === "E2" || (o.op === "M" && o.x >= T)).length;
      this.hatalar.push(...yeni);
    }
    return { poz: yeniPoz, yeni, kayip, duzeltilen, bekliyor: bekle.length };
  };

  const api = { sade, benzer, eb, tecvit, kelimeler, hizala, yerBul, Oturum, ESIK };
  if (typeof module !== "undefined") module.exports = api; else kok.Takip = api;
})(this);
