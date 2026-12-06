// Türk mushafı yazımı: Medine (Osmanlı resmi) metnini Türk mushafındaki yazıma yaklaştırır — yalnızca gösterim için,
// ses takibi işaretsiz metinle yapıldığı için etkilenmez
const HAR = "ً-ْٰٓ-ٖٗٞ"; // harekeler ve işaretler
const KUCUK_ELIF_KALIR = new Set(["الرحمن", "رحمن", "هذا", "هذه", "هذان", "هذين", "هؤلاء", "هكذا", "ذلك", "ذلكم", "ذلكما", "اولئك", "اولئكم", "لكن", "لكنا", "لكنه", "اله", "الها", "الهكم", "الهين", "الهه", "الهنا", "الهي", "الهتنا", "الهتكم", "السموات", "سموات", "ابرهيم", "اسمعيل", "اسحق", "هرون", "داود"]);
function iskelet(w) { return w.replace(/[^ء-غف-ي]/g, "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي"); }
function turkYaz(t) {
  // Medine'ye özgü işaretler: kafa sükûn, vasla elifi, açık tenvinler; durak ve küçük işaretler kalkar
  t = t.replace(/[ۡٱٖٗٞ]/g, (c) => ({ "ۡ": "ْ", "ٱ": "ا", "ٗ": "ً", "ٞ": "ٌ", "ٖ": "ٍ" })[c])
       .replace(/[ۖ-ۜ۞ۭ۟۠ۢ]/g, "");
  return t.split(" ").map((w) => {
    if (!w) return w;
    w = w.replace(/ـ/g, ""); // uzatma çizgisi
    // nidâ: يَٰٓأَيُّهَا → يَٓا اَيُّهَا
    w = w.replace(/^((?:[وف]َ)?)يَ?ٰٓ?أ/, "$1يَٓا ا");
    // esre-i kâime / ötre-i kâime: zamirdeki küçük ya ve küçük vav (بِهِۦ → بِهٖ, لَهُۥ → لَهٗ)
    w = w.replace(/ِۦ/g, "ٖ").replace(/ُۥ/g, "ٗ").replace(/[ۥۦۧ]/g, "");
    // küçük elif → düz elif (gelenekle küçük kalan kelimeler, lafzatullah ve sondaki ىٰ hariç)
    const lafza = /لل[َّ]+ه/.test(w);
    if (!lafza && !KUCUK_ELIF_KALIR.has(iskelet(w).replace(/^[وفبلك](?=ال|ا)/, ""))) {
      w = w.replace(/َ?ٰ/g, (m, i) => (w[i + m.length] === "ى" || w[i + m.length] === undefined || /ى$/.test(w.slice(0, i))) ? m : "َا");
    } else w = w.replace(/َٰ/g, "ٰ"); // küçük elif kalan kelimelerde üstün yazılmaz: ذٰلِكَ
    // lafzatullah: اللَّه → اللّٰه
    w = w.replace(/لل[َّ]+ه/g, "للّٰه");
    // med işareti elifin değil önceki harfin üstünde: جَآءَ → جَٓاءَ
    w = w.replace(/َ?آ/g, "َٓا").replace(/َآ/g, "َٓا").replace(/ٰآ/g, "ٰٓا");
    // okunmayan elifte sükûn olmaz: كَانُواْ → كَانُوا
    w = w.replace(/اْ/g, "ا");
    // esre + medli ya → esre-i kâime (الَّذِينَ → الَّذٖينَ)
    w = w.replace(new RegExp("ِي(?![" + HAR + "])", "g"), "ٖي");
    // ilk harfteki idğam şeddesi (مِّنْ → مِنْ)
    w = w.replace(new RegExp("^([ء-ي])([" + HAR + "]*)"), (m, h, i) => h + i.replace(/ّ/g, ""));
    // işaretsiz nun ve mim → sükûn (مِن قَبْلُ → مِنْ قَبْلُ)
    w = w.replace(new RegExp("([نم])(?![" + HAR + "])", "g"), "$1ْ");
    // kelime başında (وَ/فَ/بِ/لِ/كَ ön ekinden sonra da) hemzeli elif → düz elif
    w = w.replace(/^((?:[وفبلك][َِ])?)[أإ]/, "$1ا");
    return w;
  }).join(" ");
}
if (typeof module !== "undefined") module.exports = { turkYaz }; else this.turkYaz = turkYaz;
