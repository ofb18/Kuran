const B = require(__dirname + '/../bul.js'), T = require(__dirname + '/../takip.js'), fs = require('fs');
const veri = JSON.parse(fs.readFileSync(__dirname + '/../metin/sade.json')); B.kur(veri);
const t0 = Date.now(); let dogru = 0, yanlis = 0, bekle = 0; const kac = 400; let kelimeSay = 0;
// rastgele yerlerden okuma; tanıma her 6 kelimeden birini bozsun
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const W = []; veri.forEach((a, si) => a.forEach((v, ai) => v.split(' ').forEach((w, wi) => W.push([w, si + 1, ai + 1, wi + 1]))));
for (let t = 0; t < kac; t++) {
  const bas = Math.floor(rnd() * (W.length - 20)); let bulundu = null, H = [];
  for (let k = 0; k < 12; k++) {
    let w = W[bas + k][0]; if (rnd() < 0.17) w = w.slice(0, -1) + 'ق'; // bozuk tanıma
    H.push(w); const r = B.bul(H, T.benzer, 0.7, undefined);
    if (r) { bulundu = r; kelimeSay += H.length; break; }
  }
  if (!bulundu) { bekle++; continue; }
  const gercek = W[bas + H.length - 1];
  if (Math.abs(bulundu.g - (bas + H.length - 1)) <= 1) dogru++; else yanlis++;
}
console.log(`${kac} deneme: doğru ${dogru}, yanlış ${yanlis}, 12 kelimede bulamadı ${bekle} | ortalama ${(kelimeSay / (dogru + yanlis)).toFixed(1)} kelimede buldu | ${((Date.now() - t0) / kac).toFixed(1)} ms/deneme`);
// kaldığın yere yakın tercih: Rahman suresindeki tekrar eden ayet
const r = B.bul(['فباي', 'الاء', 'ربكما', 'تكذبان'], T.benzer, 0.7, B.sira(55, 30, 1));
console.log('Rahman tekrar eden ayet, kaldığın yer 55:30 →', r && r.su + ':' + r.ay, '(aday', r && r.aday + ')');
