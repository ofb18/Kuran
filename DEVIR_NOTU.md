# Devir notu: Kur'an Takip

Son güncelleme: 7 Aralık 2026 · son commit: "Namaz duaları sayfası" (`a9a7eb9`) · önbellek sürümü `kuranapp-v37`

## Özet

Statik bir PWA (derleme yok). GitHub Pages'te yayında: **https://ofb18.github.io/Kuran/**. `main` dalına push edilince 1-2 dakikada yayına çıkar. Her yayında `sw.js` içindeki `CACHE` sürümü bir artırılmalı, yoksa telefonlar eski sürümde kalır.

**Kullanıcı:** Ömer. Türkçe konuşur. Kısa ve önce-sonuç (piramit) cevap ister, asistana "CO" der. Sade arayüz ister; aynı sayfaya birden çok yerden girilmesin. Değişiklikleri doğrudan `main` dalına göndermemizi onayladı.

## Ekranlar (alt menü)

| Sekme | İçerik |
|---|---|
| **Bugün** | Seçili hatimde kaldığın yer, "Kaldığın yerden oku", "🔎 Herhangi bir yerden oku", Hedef kartı (geride/ileride, hedef–gerçek çubukları, seri, bitiş tahmini), Son 10 gün (son 3 güne dokunup okunan sayfaları seçme) |
| **Hatimler** | Hatim listesi + "Yeni hatim aç" (kişisel / 👥 grup). Seçili kişisel hatmin cüzleri, ayarları (ad, günlük hedef, başlama günü ve sayfası) ve tamamlananlar. Grup ekranı da burada |
| **Kur'an** | Sureler · Cüzler–Sayfalar. Dokununca okuma ekranı **serbest okuma** olarak açılır (hiçbir hatmi etkilemez) |
| **Dualar** | Namaz sırasıyla dualar (açılır başlıklar): Arapça, okunuş, anlam |
| **Ayarlar** | Açılır başlıklar: Tecvid kuralları, Hata raporu, Hesap, Görünüm (yazı tipi, Türk mushafı yazımı, boyut), Yedek |
| *(Okuma ekranı)* | Menüde sekmesi yok (`s-dinle`). Mushaf + ileri/geri + "Hata olunca: Anında düzelt / Sadece işaretle" + Ezber modu, Meal, hassasiyet |

## Dosyalar

- `index.html`: Bütün arayüz ve uygulama mantığı (~2000 satır). Bölümler `// ---------- … ----------` başlıklarıyla ayrılmış.
- `takip.js`: Ses takip motoru (`Takip`). Arapça sadeleştirme, benzerlik, DP hizalama, `Oturum.uygula()`. Ayrıntılar aşağıda.
- `bul.js` + `metin/sade.json`: Bütün Kur'an'da yer bulma (`Bul`). `sade.json` 114 sure × ayetlerin işaretsiz kelimeleri. Metin değişirse yeniden üretilmeli; komut aşağıda.
- `yazim.js`: `turkYaz()`. Medine metnini Türk mushafı yazımına çevirir, yalnızca gösterim içindir. Kullanıcının verdiği Bakara 89 ile birebir aynı çıkıyor.
- `bulut.js`: Firebase (proje `kuran-takip-ae6c6`). Google + e-posta giriş, Firestore `kuran/{uid}` kişisel kayıt eşitleme ve grup hatmi (`gruplar/{gid}`).
- `veri.js`: `SURELER`, `CUZLER`, `SAYFALAR` (604 sayfa, Medine düzeni), `sayfaNo`, `ayetSira`.
- `metin/NNN.json`: Sure metni (Tanzil Uthmani) + Diyanet meali.
- `yazi/`: Yazı tipleri.
  - `hamdullah.ttf`: Şeyh Hamdullah Mushaf, **varsayılan**. Kullanıcı yükledi. "All rights reserved, Muhammet Abay"; lisansı belirsiz, kullanıcıya söylendi.
  - Scheherazade, Noto Naskh, Lateef: OFL lisanslı.
  - `amiri-quran.woff2`: Kökte duruyor.
- `sw.js`: Önbellek. Ağ önce gelir, yoksa önbellek kullanılır.
- `firestore.rules`: Firebase kuralları. 14 Aralık 2026'da sıkılaştırıldı; **kullanıcı yayınladığını bildirdi** (17 Aralık 2026). Telefonda grup denemesi henüz doğrulanmadı.
- `test/`: Playwright testleri ve sahte Firebase (`test/fb/`). Çalıştırma aşağıda.

## Veri modeli (`localStorage["kuran-takip-v1"]`, bulutta `kuran/{uid}.veri`)

- **Seçili hatmin alanları** D'nin üst seviyesinde durur (bütün ekranlar bunları kullanır): `sayfa` (bitirilen sayfa sayısı), `hedef`, `gunluk` {gün: sayfa}, `sayfaGun` {sayfa: gün}, `hedefBas`, `hedefBasSayfa`, `baslangic`, `hatimler`.
- **Hatim listesi:** `hatimListesi` [{id, ad, tur: "kisisel"|"grup", grupId?, v?}] ve `aktifHatim`. Seçili olmayan hatimlerin verisi `h.v` içindedir; `hatimSec()` alanları yer değiştirir. Eski tek hatimli kayıtlar "Hatmim" olarak taşınır.
- **Okuma konumu:** `dinle.sure/ayet` seçili hatimde kaldığın ayettir. Serbest okumada güncellenmez. `dinle.mod` "anlik" | "isaretle", `dinle.gizle` ezber modu, `dinle.has` hassasiyet.
- **Ezber:** `ezber` {sure: 1 çalışılıyor | 2 ezberlendi}, `ezberAyet` {sure: {ayet: 1}}.
- **Kayıtlar:** `hatalar`, `oturumlar`, `yazi` {tip, boy, sade}.
- **`okumaZaman`:** Eşitlemede kaldığın yer, okuma kayıtları ve hatim listesi en son okuma yapılan cihazdan alınır (`bulut.js` `birlestirIki`). Eski kayıtla açılan cihaz kaldığın yeri geri götüremez.
- **"Geridesin" hesabı:** `hedefGunleri()`. Kaldığın yer (ayet payı dahil) ile `gunluk` toplamından büyük olanı kullanılır.

**Grup belgesi `gruplar/{gid}`:** `{ ad, bitis, birim: "sayfa"|"cuz", yonetici, yoneticiAd, olusturma, uyeler: {uid: {ad}}, parca: {n: {uid, ad, durum: "alindi"|"okundu"}} }`.
- Yeni gruplar `sayfa` birimlidir: 604 sayfa, ekranda 30 cüz kartı, cüze dokununca sayfa seçimi (`cuzSheet`).
- Eski `cuz` gruplar da çalışır.
- İşlemler transaction içinde yapılır: `parcaIslem` (tek parça), `parcaToplu` (çok sayfa). Davet linki `?grup=GID`.

## Ses takibi (en hassas kısım)

- **Tanıma:** Web Speech API, `ar-SA`, `continuous=true`, ara sonuçlar açık.
  - Ara sonuçta art arda aynı gelen kelimeler hemen işlenir.
  - Son kelime ancak sonraki kelime gelince ya da tanıma kesinleşince işlenir; durakta yarım duyulan kelime hata sayılmasın diye.
  - Tanıma kesinleşince ya da 1,2 sn sessizlik olursa `ot.durdu()` çağrılır (durak kuralı için).
- **`Oturum.uygula()` katmanları** (sırayla):
  1. Besmele/eûzü ayıklama (`DUALAR`).
  2. Bekleyen kelimeler: uymayan son 1-2 kelime bekletilir; 3 kelimede sayfa içinde yer aranır.
  3. Kendi düzeltme ve geri dönme: hatadan sonra 1-6 kelime geriden okuma.
  4. DP hizalama (`hizala`): tecvit alternatifleri (`eb`, idğam/iklab) ve birleşik kelime (E2/M2).
  5. Hata türleri: atlama, ayet, yanlis, harf, tekrar, fazla, durak.
- **Lâzım durak:** Metinde ۘ işareti 21 yerde var. Durmadan geçilirse "durak" uyarısı verilir. **Medine metninde لا (durulmaz) işareti hiç yok**; kullanıcının istediği "durulmaz yerde durma hatası" bu yüzden yapılamadı. Türk mushafının durak işaretli metni gerekir.
- **Anında düzelt modu:** Hoca kelimenin doğrusunu okur (`duzelt`). Okuyucunun kelimeleri atılmaz; sadece hocanın sesinin yankısı (o tek kelime, 1,5 sn içinde) `yankiAyikla` ile çıkarılır.
- **Sadece işaretle modu:** Ses ve şerit yok. ⚠️ düğmesi (`hataSayac`) hata listesini açar.
- **Tanıma bekçisi:** `setInterval` 2,5 sn. Tanıma kapanıp açılamazsa yeniden başlatır.
- **Yer bulma:**
  - `aramaBaslat` / `aramaIsle` / `yerAc` ile çalışır. Takip kaybolunca (`r.kayip` / `r.bekliyor`) `kayipBuf` ile otomatik aranır.
  - Bulunan yer kaldığın sayfanın −1…+2 yakınındaysa hatim, değilse serbest okuma sayılır.
  - Benzetim: 400 rastgele yerin %98'i ortalama 4 kelimede bulundu, hiç yanlış yer gösterilmedi.
- **Ezber:** `ezberIsle`. Ezber modunda baştan sona okunan ayet sayılır; yanlış kelime ve atlama bozar, telaffuz (harf) uyarısı ve kendi düzeltme bozmaz. Sure sonunda eksik ayetler söylenir.

## Test

```bash
python3 -m http.server 8765 &      # depo kökünde
node test/bultest.js                # yer bulma doğruluğu (tarayıcısız)
node test/kural.js                  # grup kuralları, benzetimle (tarayıcısız)
node test/mod.js anlik              # hata sonrası durmadan devam + hoca yankısı (isaretle | anlik bekci)
node test/test3.js devam            # yanlış kelime uyarısı (tekrar | geriden | devam)
node test/durak.js durdu            # lâzım durak (durdu | durmadi)
node test/ezber.js hatasiz          # ezber (hatasiz | harf | hatali)
node test/hatimler.js               # çoklu hatim, serbest okuma
node test/grup2.js                  # iki kullanıcılı grup hatmi, sahte Firebase ile
node test/bulapp.js kursi           # uygulamada yer bulma (kursi | gecis)
```

- **Ses tanıma** sahte `SpeechRecognition` ile taklit edilir; kelimeler ara sonuç olarak tek tek gönderilir.
- **Firebase** `test/fb/` altındaki modüllerle taklit edilir (`page.route` ile gstatic adresleri yakalanır). Bu ortamdan gerçek Firebase'e ve github.io'ya erişim yok.
- **Ekran görüntüleri** `test/cikti/` klasörüne kaydedilir (git'e girmez).
- `sade.json` yeniden üretmek için:
  ```bash
  node -e 'const fs=require("fs"),T=require("./takip.js");const o=[];for(let s=1;s<=114;s++){const a=JSON.parse(fs.readFileSync("metin/"+String(s).padStart(3,"0")+".json")).a;o.push(a.map(v=>v.split(/\s+/).map(T.sade).filter(Boolean).join(" ")))}fs.writeFileSync("metin/sade.json",JSON.stringify(o))'
  ```

**Gerçek telefonda test edilmedi.** Bütün testler benzetimdir; kullanıcı telefonda deneyip geri bildirim veriyor.

## Açık konular / bilinenler

1. **Durulmaz (لا) durak kuralı:** Veri olmadığı için yapılamadı (yukarıda).
2. **Türk mushafı yazımı kurallarla yapılıyor:** Tek ayetle doğrulandı; başka kelimelerde fark çıkabilir. Kullanıcı gördükçe bildirecek.
3. **Sayfa numaraları:** Kullanıcının basılı mushafı (Diyanet) ile uygulama arasında 1 sayfa kayma var (onun 12. sayfası = uygulamada 13). Söylendi, kullanıcı karar vermedi.
4. **Dualar:** Metinleri bir kaynakla karşılaştırılmadı; kullanıcının kontrol etmesi önerildi.
5. **Grup kuralları:** Yeni kurallarda gruplar listelenemez, üye olmayan sadece kendini ekleyebilir, üye listesini yönetici dışında kimse değiştiremez. Kalan açık: bir üye başka üyenin parçasını teknik olarak değiştirebilir (arayüz engelliyor). Kapatmak için uygulamanın yazma biçimi de değişmeli; kurallarda döngü olmadığı için yalnız kural dosyasıyla yapılamıyor.
6. **Eski "Hatmim" kaydı:** Eşitleme hatası yüzünden kaldığın yer 15'te kalmış olabilir; kullanıcıya 17. sayfayı açıp devam etmesi söylendi.
7. **GitHub erişimi:** `ofb18` organizasyonunda Claude uygulaması kurulu ve Kuran deposuna erişim verildi (push çalışıyor).
