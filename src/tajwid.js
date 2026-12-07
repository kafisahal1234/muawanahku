// v6.15 Warna tajwid (keputusan pengguna, seperti NU Online: Pengaturan Al-Qur'an → Tampilkan warna tajwid + Panduan tajwid).
// Pewarnaan dihitung aplikasi sendiri dari teks Mushaf Standar Indonesia (Kemenag) berharakat — aturan dasar yang lazim
// diajarkan di pesantren: nun sukun & tanwin (idgham, ikhfa', iqlab), mim sukun (idgham mimi, ikhfa' syafawi), ghunnah,
// qalqalah, dan mad far'i yang diberi tanda mad (ۤ / ٓ) di mushaf: wajib muttashil, jaiz munfashil, lazim.
// Hasil per kelompok kata ayat: [[teks, kelas|""], ...]. Teks tidak diubah sama sekali (hanya dibungkus warna).
const TANDA = /[ً-ٰٟۖ-ۭ࣓-ࣿ]/;
const WAQAF = /[ۖ-ۜ۞۩]/;
const SUKUN = "ْ", SYADDAH = "ّ", TANWIN = /[ًࣰٌٍ-ࣲ]/, HARAKAT_HIDUP = /[ًَُِ-ٍٖٗ]/;
const MAD = /[ٓۤ]/, HAMZAH = new Set("ءأإؤئآ".split(""));
const PASANG = new Set(["طت", "تط", "دت", "تد", "ثذ", "ذظ", "بم", "لر", "قك"]);
const IKHFA = new Set("تثجدذزسشصضطظفقك".split("")), IDGHAM_G = new Set("ينمو".split("")), IDGHAM_L = new Set("لر".split("")), QALQALAH = new Set("قطبجد".split(""));
export const JENIS = {
  gn: "Ghunnah / idgham bighunnah / idgham mimi", ik: "Ikhfa' / ikhfa' syafawi", iq: "Iqlab", ib: "Idgham bilaghunnah / mutamatsilain / mutajanisain / mutaqaribain",
  ql: "Qalqalah", mw: "Mad wajib muttashil", mj: "Mad jaiz munfashil", ml: "Mad lazim", md: "Mad lainnya (bertanda mad)", bs: "Tidak dibaca",
};
// pecah teks satu ayat (kelompok kata) jadi huruf + tandanya
function pecah(kelompok) {
  const L = [];
  kelompok.forEach((g, gi) => {
    const ch = [...g]; let kata = 0;
    for (let i = 0; i < ch.length; i++) {
      const c = ch[i];
      if (/\s/.test(c)) { kata++; continue; }
      if (TANDA.test(c)) { const p = L[L.length - 1]; if (p && p.g === gi && p.i1 === i) { p.m += c; p.i1 = i + 1; } continue; }
      L.push({ g: gi, kata: gi * 100 + kata, i0: i, i1: i + 1, b: c, m: "", k: "" });
    }
  });
  // batas huruf yang diwarnai tidak memasukkan tanda waqaf sesudahnya
  L.forEach(x => { const t = [...kelompok[x.g]].slice(x.i0, x.i1); let j = t.length; while (j > 1 && WAQAF.test(t[j - 1])) j--; x.iw = x.i0 + j; });
  return L;
}
const hidup = x => HARAKAT_HIDUP.test(x.m) || TANWIN.test(x.m);
const sukun = x => x.m.includes(SUKUN);
const bisu = x => !x.m.replace(WAQAF, "") && /[اىو]/.test(x.b); // alif/ya/wau tanpa tanda = tidak dibaca
const hamzah = (x, awal) => HAMZAH.has(x.b) || /[ٕٔ]/.test(x.m) || (x.b === "ا" && (awal ? hidup(x) : HARAKAT_HIDUP.test(x.m)));
// huruf berikutnya yang dibaca (melewati alif/ya bisu); null bila kata berikutnya diawali hamzah washal (alif tanpa tanda)
function berikut(L, i) {
  for (let j = i + 1; j < L.length; j++) {
    const x = L[j], awalKata = x.kata !== L[j - 1].kata;
    if (awalKata && x.b === "ا" && !x.m.replace(WAQAF, "")) return null;
    if (!awalKata && bisu(x)) continue;
    return { x, j, beda: x.kata !== L[i].kata };
  }
  return null;
}
function tandai(L, i, k, ikutBisu) {
  L[i].k = L[i].k || k;
  if (ikutBisu) for (let j = i + 1; j < L.length && L[j].kata === L[i].kata && bisu(L[j]); j++) L[j].k = L[j].k || k;
}
export function warnaiAyat(kelompok, muq = false, akhirAyat = true) {
  const L = pecah(kelompok);
  let akhir = L.length - 1; while (akhir > 0 && bisu(L[akhir])) akhir--; // huruf terakhir yang dibaca (waqaf di akhir ayat)
  for (let i = 0; i < L.length; i++) {
    const x = L[i], n = berikut(L, i), akhirKata = i === L.length - 1 || L[i + 1].kata !== x.kata;
    // mad bertanda (ۤ ٓ)
    if (MAD.test(x.m)) {
      let k = "md";
      const sesudah = L[i + 1] && L[i + 1].kata === x.kata ? L[i + 1] : null;
      if (sesudah && sesudah.b === "ا" && x.m.includes("\u0670") && hidup(sesudah)) k = "mj"; // يٰٓاَيُّهَا, هٰٓاَنْتُمْ (nida/tanbih)
      else if (sesudah && hamzah(sesudah, false)) k = "mw";
      else if (sesudah && (sesudah.m.includes(SYADDAH) || sukun(sesudah))) k = "ml";
      else if (/^[ء-ي]$/.test(x.b) && L.filter(y => y.kata === x.kata).length <= 4 && kelompok.length && x.g === 0 && /[ۤ]/.test(x.m) && !hidup(x) && i < 4) k = "ml"; // huruf muqatta'ah (الۤمّۤ, يٰسۤ)
      else if (akhirKata && L[i + 1] && hamzah(L[i + 1], true)) k = "mj";
      tandai(L, i, k); if (i > 0 && L[i - 1].kata === x.kata && !bisu(L[i - 1])) tandai(L, i - 1, k); continue; // huruf sebelum huruf mad ikut diwarnai (satu suku kata)
    }
    if (akhirAyat && i === akhir) { if (QALQALAH.has(x.b) && !x.m.includes(SYADDAH)) tandai(L, i, "ql"); else if ((x.b === "ن" || x.b === "م") && x.m.includes(SYADDAH)) tandai(L, i, "gn"); continue; }
    // ghunnah: nun / mim bertasydid
    if ((x.b === "ن" || x.b === "م") && x.m.includes(SYADDAH)) { tandai(L, i, "gn"); continue; }
    // nun sukun / tanwin
    const nunMati = x.b === "ن" && (sukun(x) || (!hidup(x) && !x.m.includes(SYADDAH) && akhirKata)) || x.m.includes("ۢ") && x.b === "ن";
    if (nunMati || TANWIN.test(x.m)) {
      if (!n) continue; const b = n.x.b;
      if (x.m.includes("ۢ") || b === "ب") { tandai(L, i, "iq", true); continue; }
      if (IDGHAM_G.has(b) && n.beda) { tandai(L, i, "gn", true); tandai(L, n.j, "gn"); continue; }
      if (IDGHAM_L.has(b) && n.beda) { tandai(L, i, "ib", true); tandai(L, n.j, "ib"); continue; }
      if (IKHFA.has(b)) { tandai(L, i, "ik", true); continue; }
      continue;
    }
    // mim sukun
    if (x.b === "م" && (sukun(x) || (!hidup(x) && akhirKata))) {
      if (!n) continue;
      if (n.x.b === "م") { tandai(L, i, "gn"); tandai(L, n.j, "gn"); continue; }
      if (n.x.b === "ب") { tandai(L, i, "ik"); continue; }
      continue;
    }
    // idgham mutamatsilain / mutajanisain / mutaqaribain: huruf mati bertemu huruf (sama/sejenis/berdekatan) bertasydid
    if (x.b !== "ن" && x.b !== "م" && (sukun(x) || (!x.m.replace(WAQAF, "") && !/[اوىي]/.test(x.b))) && !(x.b === "ل" && i > 0 && L[i - 1].b === "ا" && L[i - 1].kata === x.kata && (i < 2 || L[i - 2].kata !== x.kata))) {
      const y = L[i + 1];
      if (y && y.m.includes(SYADDAH) && (y.b === x.b || PASANG.has(x.b + y.b))) { tandai(L, i, "ib"); tandai(L, i + 1, "ib"); continue; }
    }
    // qalqalah: huruf qalqalah bersukun, atau di akhir ayat (dibaca waqaf)
    if (QALQALAH.has(x.b) && sukun(x)) { tandai(L, i, "ql"); continue; }
  }
  // huruf yang tidak dibaca (seperti NU Online: abu-abu): alif washal di awal kata, alif/wau/ya tanpa harakat, lam syamsiyah
  for (let i = 0; i < L.length; i++) {
    const x = L[i]; if (x.k) continue;
    const kosong = !x.m.replace(WAQAF, ""), awal = i === 0 || L[i - 1].kata !== x.kata;
    if (kosong && x.b === "ا") { // alif washal, atau alif sesudah wau jama'/tanwin; alif sesudah fathah = mad (dibaca)
      const p = !awal && L[i - 1]; if (awal || (p && !/\u064E/.test(p.m)) || (p && TANWIN.test(p.m))) x.k = "bs"; continue; }
    if (kosong && /[ىوي]/.test(x.b) && !awal) { x.k = "bs"; continue; }
    if (kosong && x.b === "ل" && L[i + 1] && L[i + 1].kata === x.kata && L[i + 1].m.includes(SYADDAH) && i > 0 && L[i - 1].kata === x.kata && L[i - 1].b === "ا") x.k = "bs";
  }
  // susun kembali per kelompok kata
  return kelompok.map((g, gi) => {
    const ch = [...g], out = []; let pos = 0;
    const tambah = (t, k) => { if (!t) return; const p = out[out.length - 1]; if (p && p[1] === k) p[0] += t; else out.push([t, k]); };
    L.filter(x => x.g === gi && x.k).forEach(x => { tambah(ch.slice(pos, x.i0).join(""), ""); tambah(ch.slice(x.i0, x.iw).join(""), x.k); pos = x.iw; });
    tambah(ch.slice(pos).join(""), "");
    return out;
  });
}
const _cache = new Map();
const MUQ = new Set([2, 3, 7, 10, 11, 12, 13, 14, 15, 19, 20, 26, 27, 28, 29, 30, 31, 32, 36, 38, 40, 41, 42, 43, 44, 45, 46, 50, 68]);
export function tajwidAyat(s, a, kelompok) { const key = s * 1000 + a; let r = _cache.get(key); if (!r) { r = warnaiAyat(kelompok, (a === 1 && MUQ.has(s)) || (s === 42 && a === 2)); _cache.set(key, r); } return r; }
