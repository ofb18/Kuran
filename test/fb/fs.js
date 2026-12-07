// Firestore taklidi: veriler localStorage'da, aynı tarayıcıdaki sekmeler 'storage' olayıyla birbirini görür
const DEPO = "__mockfs";
const oku = () => JSON.parse(localStorage.getItem(DEPO) || "{}");
const yaz = (d) => { localStorage.setItem(DEPO, JSON.stringify(d)); dinleyiciler.forEach((f) => f()); };
const dinleyiciler = new Set();
window.addEventListener("storage", (e) => { if (e.key === DEPO) dinleyiciler.forEach((f) => f()); });
export const initializeFirestore = () => ({}); export const persistentLocalCache = () => ({}); export const persistentMultipleTabManager = () => ({});
const SIL = { __sil: 1 };
export const deleteField = () => SIL;
export const collection = (db, ad) => ({ ad });
export const doc = (a, b, c) => b === undefined ? { yol: a.ad + "/" + Math.random().toString(36).slice(2, 12), get id() { return this.yol.split("/")[1]; } } : { yol: b + "/" + c, id: c };
const snap = (r, v) => ({ exists: () => v !== undefined, data: () => v && JSON.parse(JSON.stringify(v)), id: r.id, metadata: { hasPendingWrites: false, fromCache: false } });
export const getDoc = async (r) => snap(r, oku()[r.yol]);
export const setDoc = async (r, v) => { const d = oku(); d[r.yol] = v; yaz(d); };
export const deleteDoc = async (r) => { const d = oku(); delete d[r.yol]; yaz(d); };
function uygula(v, deg) {
  for (const [k, val] of Object.entries(deg)) {
    const p = k.split("."); let o = v; for (let i = 0; i < p.length - 1; i++) o = o[p[i]] = o[p[i]] || {};
    if (val && val.__sil) delete o[p[p.length - 1]]; else o[p[p.length - 1]] = JSON.parse(JSON.stringify(val));
  }
}
export const updateDoc = async (r, deg) => { const d = oku(); if (!d[r.yol]) throw Object.assign(new Error("yok"), { code: "not-found" }); uygula(d[r.yol], deg); yaz(d); };
export const runTransaction = async (db, fn) => {
  const d = oku(), bekleyen = [];
  const tx = { get: async (r) => snap(r, d[r.yol]), update: (r, deg) => bekleyen.push([r, deg]) };
  const sonuc = await fn(tx);
  const d2 = oku(); bekleyen.forEach(([r, deg]) => uygula(d2[r.yol], deg)); yaz(d2); return sonuc;
};
export const onSnapshot = (r, a, b, c) => {
  const cb = typeof a === "function" ? a : b;
  let son = null;
  const f = () => { const v = oku()[r.yol]; const j = JSON.stringify(v); if (j === son) return; son = j; setTimeout(() => cb(snap(r, v)), 10); };
  dinleyiciler.add(f); f(); return () => dinleyiciler.delete(f);
};
