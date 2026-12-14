// firestore.rules içindeki grup kurallarını benzetimle sınar (tarayıcısız). Kullanım: node test/kural.js [kural dosyası]
// Kural ifadeleri JavaScript'e çok yakın olduğu için dosyadan okunup burada çalıştırılır. Google'ın derleyicisi değildir:
// yayınlamadan önce Firebase Console yazım hatalarını ayrıca denetler.
const fs = require("fs"), path = require("path");
const ayni = (a, b) => {
  if (a === b) return true;
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
  const k = Object.keys(a); return k.length === Object.keys(b).length && k.every((x) => x in b && ayni(a[x], b[x]));
};
// Kurallardaki harita: .diff().affectedKeys().hasOnly()
const harita = (v) => {
  if (!v || typeof v !== "object") return v;
  const h = {}; for (const k of Object.keys(v)) h[k] = harita(v[k]);
  Object.defineProperty(h, "diff", { value: (o) => {
    if (!o) throw new Error("diff: karşı taraf yok");
    const d = [...new Set([...Object.keys(h), ...Object.keys(o)])].filter((k) => !(k in h && k in o && ayni(h[k], o[k])));
    return { affectedKeys: () => ({ hasOnly: (l) => d.every((k) => l.includes(k)) }) };
  } });
  return h;
};
function kur(dosya) {
  const t = fs.readFileSync(dosya, "utf8");
  const blok = t.slice(t.indexOf("match /gruplar/{gid}")).replace(/\/\/.*$/gm, "");
  const islevler = (blok.match(/function \w+\([^)]*\) \{[\s\S]*?\n\s*\}/g) || []).join("\n"), kosul = {};
  for (const m of blok.matchAll(/allow ([\w, ]+): if ([\s\S]*?);/g))
    for (let ad of m[1].split(",").map((x) => x.trim())) (ad === "read" ? ["get", "list"] : [ad]).forEach((a) => { kosul[a] = m[2]; });
  // once / sonra: belgenin yazmadan önceki ve sonraki hâli; kim: uid ya da null
  return (tur, kim, once, sonra) => {
    const request = { auth: kim ? { uid: kim } : null, resource: { data: harita(sonra) } }, resource = { data: harita(once) };
    try { return !!new Function("request", "resource", islevler + "\nreturn (" + kosul[tur] + ");")(request, resource); } catch { return false; } // kurallarda hata = ret
  };
}
module.exports = { kur };

if (require.main === module) {
  const izin = kur(process.argv[2] || path.join(__dirname, "..", "firestore.rules"));
  const g = { ad: "Aile", yonetici: "omer", yoneticiAd: "Ömer", bitis: "2027-01-01", birim: "sayfa", olusturma: 1, uyeler: { omer: { ad: "Ömer" }, ali: { ad: "Ali" } }, parca: { 1: { uid: "omer", ad: "Ömer", durum: "alindi" } } };
  const deg = (f) => { const y = JSON.parse(JSON.stringify(g)); f(y); return y; };
  const S = [
    // [açıklama, beklenen, tür, kim, yeni hâl]
    ["Davet linkiyle grubu açma", true, "get", "veli"],
    ["Giriş yapmadan grubu açma", false, "get", null],
    ["Bütün grupları listeleme", false, "list", "veli"],
    ["Grup kurma", true, "create", "omer", g],
    ["Başkasının adına grup kurma", false, "create", "ali", g],
    ["Üye olmayan: kendini ekleme (katılma)", true, "update", "veli", deg((y) => { y.uyeler.veli = { ad: "Veli" }; })],
    ["Üye olmayan: parça alma", false, "update", "veli", deg((y) => { y.parca[5] = { uid: "veli", ad: "Veli", durum: "alindi" }; })],
    ["Üye olmayan: başkasını ekleme", false, "update", "veli", deg((y) => { y.uyeler.can = { ad: "Can" }; })],
    ["Üye olmayan: üye çıkarma", false, "update", "veli", deg((y) => { delete y.uyeler.ali; })],
    ["Üye: parça alma", true, "update", "ali", deg((y) => { y.parca[5] = { uid: "ali", ad: "Ali", durum: "alindi" }; })],
    ["Üye: gruptan ayrılma", true, "update", "ali", deg((y) => { delete y.uyeler.ali; })],
    ["Üye: başka üyeyi çıkarma", false, "update", "ali", deg((y) => { delete y.uyeler.omer; })],
    ["Üye: grubun adını değiştirme", false, "update", "ali", deg((y) => { y.ad = "X"; })],
    ["Üye: yöneticiliği alma", false, "update", "ali", deg((y) => { y.yonetici = "ali"; })],
    ["Üye: yeni alan ekleme", false, "update", "ali", deg((y) => { y.fazla = 1; })],
    ["Üye: grubu silme", false, "delete", "ali"],
    ["Yönetici: üyeye parça verme", true, "update", "omer", deg((y) => { y.parca[7] = { uid: "ali", ad: "Ali", durum: "alindi" }; })],
    ["Yönetici: grubu silme", true, "delete", "omer"],
    ["BİLİNEN AÇIK · Üye: başka üyenin parçasını değiştirme", true, "update", "ali", deg((y) => { y.parca[1].uid = "ali"; })],
  ];
  let kalan = 0;
  for (const [ad, bekle, tur, kim, yeni] of S) { const r = izin(tur, kim, tur === "create" ? undefined : g, yeni); if (r !== bekle) kalan++; console.log(r === bekle ? "✓" : "✗ HATA", ad, "→", r ? "izin" : "ret"); }
  console.log(`${S.length - kalan}/${S.length} beklendiği gibi`); process.exitCode = kalan ? 1 : 0;
}
