// Bulut eşitleme: Firebase hesabıyla giriş, kayıtları Firestore'da "kuran/{uid}" belgesinde tutar.
// Kendi Firebase projesi: kuran-takip-ae6c6 (Market'ten ayrı).
(function (kok) {
  const firebaseConfig = {
    apiKey: "AIzaSyDCHaRQeoScQN8EHg_KYJp2Y0yIxuj02TI",
    authDomain: "kuran-takip-ae6c6.firebaseapp.com",
    projectId: "kuran-takip-ae6c6",
    storageBucket: "kuran-takip-ae6c6.firebasestorage.app",
    messagingSenderId: "28101529000",
    appId: "1:28101529000:web:ff744ae3de4bfb0aad219d",
  };

  // ---------- Birleştirme (iki cihazın kayıtları) ----------
  const hataAnahtar = (h) => h.t + ":" + h.s + ":" + h.a + ":" + h.k + ":" + h.tur;
  const otAnahtar = (o) => o.t + ":" + o.s;
  // yeni: daha güncel kayıt (ayarlar, kaldığın yer, günlük sayılar ondan alınır)
  // eski: öbür taraf; ondan sadece yenide olmayan hata ve okuma kayıtları eklenir
  // ilk: girişte ilk eşitleme; günlük sayılar, ezber ve hatimler de birleştirilir
  function birlestirIki(yeni, eski, ilk) {
    const d = JSON.parse(JSON.stringify(yeni));
    const sifir = Math.max(yeni.sifir || 0, eski.sifir || 0);
    d.sifir = sifir;
    d.silinen = [...new Set([...(yeni.silinen || []), ...(eski.silinen || [])])].slice(-500);
    const silinen = new Set(d.silinen);
    // Kaldığın yer ve okuma kayıtları en son okuma yapılan cihazdan alınır (eski kayıtla açılan cihaz geri götüremez)
    const yz = yeni.okumaZaman || 0, ez = eski.okumaZaman || 0;
    const ilerleme = (x) => (x.hatimler || []).length * 10000 + (x.sayfa || 0);
    if (ez > yz || (!ez && !yz && ilerleme(eski) > ilerleme(yeni))) {
      for (const k of ["sayfa", "baslangic", "hatimler", "gunluk", "sayfaGun", "okumaZaman", "hatimListesi", "aktifHatim", "hedef", "hedefBas", "hedefBasSayfa"]) if (eski[k] !== undefined) d[k] = JSON.parse(JSON.stringify(eski[k]));
    }
    const ekle = (liste, anahtar, tamami) => {
      const var_ = new Set((d[liste] || []).map(anahtar));
      const ek = (eski[liste] || []).filter((x) => x.t > sifir && !var_.has(anahtar(x)) && !silinen.has(anahtar(x)));
      d[liste] = [...(d[liste] || []), ...ek].filter((x) => x.t > sifir || !tamami).filter((x) => !silinen.has(anahtar(x))).sort((a, b) => a.t - b.t);
    };
    ekle("hatalar", hataAnahtar, true);
    ekle("oturumlar", otAnahtar, true);
    if (ilk && (eski.sifir || 0) >= (yeni.sifir || 0)) {
      Object.entries(eski.gunluk || {}).forEach(([g, n]) => { if (n > (d.gunluk[g] || 0)) d.gunluk[g] = n; });
      Object.entries(eski.ezber || {}).forEach(([s, n]) => { if (n > (d.ezber[s] || 0)) d.ezber[s] = n; });
      const hk = new Set((d.hatimler || []).map((h) => h.bitis + h.baslangic));
      (eski.hatimler || []).forEach((h) => { if (!hk.has(h.bitis + h.baslangic)) d.hatimler.push(h); });
      d.hatimler.sort((a, b) => a.bitis < b.bitis ? -1 : 1);
      if ((eski.sayfa || 0) > (d.sayfa || 0) && (eski.hatimler || []).length >= (yeni.hatimler || []).length) { d.sayfa = eski.sayfa; d.baslangic = eski.baslangic; }
    }
    // Belge 1 MB sınırını aşmasın: en eski hata kayıtlarını at
    while (JSON.stringify(d).length > 800000 && d.hatalar.length > 100) d.hatalar.splice(0, 200);
    return d;
  }

  // ---------- Firebase ----------
  let fb = null, kullanici = null, belgeIptal = null, ilkGeldi = false, yazZaman = null;
  const durum = (yazi, hata) => kok.bulutDurum && kok.bulutDurum(kullanici, yazi, hata);

  const HATA = {
    "auth/invalid-email": "E-posta adresi geçersiz.",
    "auth/invalid-credential": "E-posta ya da şifre hatalı.",
    "auth/wrong-password": "Şifre hatalı.",
    "auth/user-not-found": "Bu e-postayla hesap yok. \"Hesap oluştur\"u dene.",
    "auth/email-already-in-use": "Bu e-postayla zaten hesap var. Giriş yap.",
    "auth/weak-password": "Şifre en az 6 karakter olmalı.",
    "auth/network-request-failed": "İnternet bağlantısı yok.",
    "auth/too-many-requests": "Çok fazla deneme yapıldı. Biraz sonra tekrar dene.",
    "auth/unauthorized-domain": "Bu site Firebase'de izinli değil (Authentication → Settings → Authorized domains).",
    "auth/operation-not-allowed": "Bu giriş yöntemi Firebase'de açılmamış.",
    "auth/account-exists-with-different-credential": "Bu e-posta başka bir yöntemle kayıtlı. O yöntemle giriş yap.",
    "permission-denied": "Firebase izin vermedi: Firestore kuralları yayınlanmamış olabilir.",
  };
  const SESSIZ = ["auth/popup-closed-by-user", "auth/cancelled-popup-request", "auth/user-cancelled"];
  const hataYazi = (e) => SESSIZ.includes(e && e.code) ? "" : (HATA[e && e.code] || "Bir sorun çıktı: " + ((e && (e.code || e.message)) || ""));

  async function yukle() {
    if (fb) return fb;
    const taban = "https://www.gstatic.com/firebasejs/11.0.2/";
    const [appM, A, fs] = await Promise.all([import(taban + "firebase-app.js"), import(taban + "firebase-auth.js"), import(taban + "firebase-firestore.js")]);
    const app = appM.initializeApp(firebaseConfig, "kuran");
    const auth = A.getAuth(app); auth.languageCode = "tr";
    const db = fs.initializeFirestore(app, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) });
    fb = { A, auth, fs, db };
    return fb;
  }

  function yaz(hemen) {
    if (!kullanici || !ilkGeldi) return;
    clearTimeout(yazZaman);
    yazZaman = setTimeout(async () => {
      const D = kok.bulutVeri();
      try {
        await fb.fs.setDoc(fb.fs.doc(fb.db, "kuran", kullanici.uid), { veri: JSON.stringify(D), guncel: D.guncel || 0 });
      } catch (e) { durum("", hataYazi(e)); }
    }, hemen ? 0 : 1200);
  }

  function dinle(u) {
    ilkGeldi = false;
    belgeIptal = fb.fs.onSnapshot(fb.fs.doc(fb.db, "kuran", u.uid), { includeMetadataChanges: true }, (snap) => {
      const bekleyen = snap.metadata.hasPendingWrites;
      durum(bekleyen || snap.metadata.fromCache ? "Eşitleniyor…" : "Eşitlendi ✓", "");
      if (bekleyen) return; // kendi yazdığımız, henüz sunucuya gitmedi
      const yerel = kok.bulutVeri();
      if (!snap.exists()) { if (!ilkGeldi) { ilkGeldi = true; yaz(true); } return; }
      let uzak; try { uzak = JSON.parse(snap.data().veri); } catch { return; }
      const ug = uzak.guncel || 0, yg = yerel.guncel || 0;
      if (!ilkGeldi) {
        // Girişte: iki tarafı birleştir (bu cihazdaki girişten önceki okumalar kaybolmasın)
        ilkGeldi = true;
        const m = ug >= yg ? birlestirIki(uzak, yerel, true) : birlestirIki(yerel, uzak, true);
        m.guncel = Math.max(ug, yg);
        if (JSON.stringify(m) !== JSON.stringify(uzak)) { m.guncel = Date.now(); kok.bulutUygula(m); yaz(true); }
        else kok.bulutUygula(m);
        return;
      }
      if (ug > yg) {
        // Başka cihazda değişiklik: onu al, bu cihazda olup orada olmayan kayıtları ekle
        const m = birlestirIki(uzak, yerel, false);
        if (JSON.stringify(m.hatalar) !== JSON.stringify(uzak.hatalar) || JSON.stringify(m.oturumlar) !== JSON.stringify(uzak.oturumlar)) {
          m.guncel = Date.now(); kok.bulutUygula(m); yaz();
        } else kok.bulutUygula(m);
      } else if (ug < yg) yaz(); // bu cihaz daha yeni: gönder
    }, (e) => durum("", hataYazi(e)));
  }

  async function basla() {
    try { await yukle(); } catch (e) { durum("", "Bulut yüklenemedi (internet?)"); return; }
    fb.A.getRedirectResult(fb.auth).catch((e) => durum("", hataYazi(e)));
    fb.A.onAuthStateChanged(fb.auth, (u) => {
      if (belgeIptal) { belgeIptal(); belgeIptal = null; }
      kullanici = u; ilkGeldi = false;
      if (u) localStorage.setItem("kuran-bulut", "1"); else localStorage.removeItem("kuran-bulut");
      durum(u ? "Bağlanıyor…" : "", "");
      if (u) dinle(u);
    });
  }

  async function google() {
    await yukle();
    const p = new fb.A.GoogleAuthProvider(); p.setCustomParameters({ prompt: "select_account" });
    try { await fb.A.signInWithPopup(fb.auth, p); }
    catch (e) {
      if (["auth/popup-blocked", "auth/operation-not-supported-in-this-environment"].includes(e.code)) return fb.A.signInWithRedirect(fb.auth, p);
      durum("", hataYazi(e));
    }
  }
  async function eposta(email, sifre, yeniHesap) {
    await yukle();
    try {
      if (yeniHesap) await fb.A.createUserWithEmailAndPassword(fb.auth, email, sifre);
      else await fb.A.signInWithEmailAndPassword(fb.auth, email, sifre);
    } catch (e) { durum("", hataYazi(e)); }
  }
  async function sifreUnuttum(email) {
    await yukle();
    try { await fb.A.sendPasswordResetEmail(fb.auth, email); durum("", "✓ Şifre yenileme linki e-postana gönderildi."); }
    catch (e) { durum("", hataYazi(e)); }
  }
  async function cikis() { if (fb) await fb.A.signOut(fb.auth); }

  // ---------- Grup hatmi: "gruplar/{gid}" ortak belgesi ----------
  // { ad, yonetici, yoneticiAd, bitis, birim: "cuz"|"sayfa", olusturma, uyeler: {uid: {ad}}, parca: {n: {uid, ad, durum: "alindi"|"okundu"}} }
  const ben = () => kullanici && { uid: kullanici.uid, ad: kullanici.displayName || (kullanici.email || "").split("@")[0] || "Ben" };
  const grupRef = (gid) => fb.fs.doc(fb.db, "gruplar", gid);
  function girisGerek() { if (!kullanici) throw new Error("Grup hatmi için önce Ayarlar'dan giriş yap."); }
  // Firebase hatalarını Türkçe açıklamaya çevir; sunucu cevap vermezse bekletme
  const ZAMAN_ASIMI = "Sunucuya ulaşılamadı. İnterneti kontrol et; Firestore kuralları (firestore.rules) yayınlanmamış olabilir.";
  async function sar(f, sure) {
    try {
      return await (sure ? Promise.race([f(), new Promise((_, r) => setTimeout(() => r(new Error(ZAMAN_ASIMI)), sure))]) : f());
    } catch (e) {
      if (e && e.code === "permission-denied") throw new Error("Firebase izin vermedi: Firestore kurallarına grup kuralı eklenmemiş (firestore.rules dosyasını Firebase Console → Firestore → Rules'a yapıştırıp Publish de).");
      throw new Error((e && e.code && hataYazi(e)) || (e && e.message) || "Bir sorun çıktı");
    }
  }
  async function grupKur(ad, bitis, birim) {
    await yukle(); girisGerek();
    const b = ben(), ref = fb.fs.doc(fb.fs.collection(fb.db, "gruplar"));
    await sar(() => fb.fs.setDoc(ref, { ad, bitis, birim, yonetici: b.uid, yoneticiAd: b.ad, olusturma: Date.now(), uyeler: { [b.uid]: { ad: b.ad } }, parca: {} }), 12000);
    return ref.id;
  }
  async function grupOku(gid) { await yukle(); girisGerek(); const s = await sar(() => fb.fs.getDoc(grupRef(gid)), 12000); return s.exists() ? s.data() : null; }
  async function grupKatil(gid) { await yukle(); girisGerek(); const b = ben(); await sar(() => fb.fs.updateDoc(grupRef(gid), { ["uyeler." + b.uid]: { ad: b.ad } }), 12000); }
  async function grupAyril(gid) { await yukle(); girisGerek(); await sar(() => fb.fs.updateDoc(grupRef(gid), { ["uyeler." + kullanici.uid]: fb.fs.deleteField() }), 12000); }
  async function grupSil(gid) { await yukle(); girisGerek(); await sar(() => fb.fs.deleteDoc(grupRef(gid)), 12000); }
  // Parça işlemi (alma, bırakma, okundu, yöneticinin ataması) aynı anda iki kişi almasın diye işlem (transaction) içinde
  async function parcaIslem(gid, n, islem, kime) {
    await yukle(); girisGerek();
    const b = ben();
    return sar(() => fb.fs.runTransaction(fb.db, async (tx) => {
      const snap = await tx.get(grupRef(gid));
      if (!snap.exists()) throw new Error("Grup bulunamadı.");
      const g = snap.data(), p = (g.parca || {})[n], yonetici = g.yonetici === b.uid, alan = "parca." + n;
      if (islem === "al") {
        if (p && p.uid !== b.uid) throw new Error((p.ad || "Başkası") + " bu parçayı almış.");
        tx.update(grupRef(gid), { [alan]: { uid: b.uid, ad: b.ad, durum: "alindi", zaman: Date.now() } });
      } else if (islem === "ata") {
        if (!yonetici) throw new Error("Dağıtımı sadece grup yöneticisi yapabilir.");
        const u = (g.uyeler || {})[kime]; if (!u) throw new Error("Üye bulunamadı.");
        tx.update(grupRef(gid), { [alan]: { uid: kime, ad: u.ad, durum: p && p.uid === kime ? p.durum : "alindi", zaman: Date.now() } });
      } else {
        if (!p) return;
        if (p.uid !== b.uid && !yonetici) throw new Error("Bu parça " + (p.ad || "başkasının") + ".");
        if (islem === "birak") tx.update(grupRef(gid), { [alan]: fb.fs.deleteField() });
        else tx.update(grupRef(gid), { [alan + ".durum"]: islem === "okundu" ? "okundu" : "alindi", [alan + ".zaman"]: Date.now() });
      }
    }), 15000);
  }
  // Birden çok parça (sayfa) tek işlemde: al / okundu / alindi / birak / ata. Başkasının aldığı sayfalar atlanır.
  async function parcaToplu(gid, liste, islem, kime) {
    await yukle(); girisGerek();
    const b = ben();
    return sar(() => fb.fs.runTransaction(fb.db, async (tx) => {
      const snap = await tx.get(grupRef(gid));
      if (!snap.exists()) throw new Error("Grup bulunamadı.");
      const g = snap.data(), yonetici = g.yonetici === b.uid, deg = {};
      let tamam = 0, atlanan = 0;
      if (islem === "ata" && !yonetici) throw new Error("Dağıtımı sadece grup yöneticisi yapabilir.");
      const u = kime && (g.uyeler || {})[kime];
      if (islem === "ata" && !u) throw new Error("Üye bulunamadı.");
      for (const n of liste) {
        const p = (g.parca || {})[n], alan = "parca." + n;
        if (islem === "al") { if (p && p.uid !== b.uid) { atlanan++; continue; } deg[alan] = { uid: b.uid, ad: b.ad, durum: p ? p.durum : "alindi", zaman: Date.now() }; }
        else if (islem === "ata") deg[alan] = { uid: kime, ad: u.ad, durum: p && p.uid === kime ? p.durum : "alindi", zaman: Date.now() };
        else {
          if (!p || (p.uid !== b.uid && !yonetici)) { atlanan++; continue; }
          if (islem === "birak") deg[alan] = fb.fs.deleteField();
          else { deg[alan + ".durum"] = islem === "okundu" ? "okundu" : "alindi"; deg[alan + ".zaman"] = Date.now(); }
        }
        tamam++;
      }
      if (tamam) tx.update(grupRef(gid), deg);
      return { tamam, atlanan };
    }), 15000);
  }
  async function grupDinle(gid, cb, hataCb) {
    await yukle(); girisGerek();
    return fb.fs.onSnapshot(grupRef(gid), (s) => cb(s.exists() ? s.data() : null), (e) => hataCb && hataCb(hataYazi(e)));
  }

  const api = { birlestirIki, basla, google, eposta, sifreUnuttum, cikis, yaz, girisli: () => !!kullanici, ben,
    grupKur, grupOku, grupKatil, grupAyril, grupSil, parcaIslem, parcaToplu, grupDinle };
  if (typeof module !== "undefined") module.exports = api; else kok.Bulut = api;
})(this);
