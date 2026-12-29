// v6.88 Mencari contoh tiap hukum bacaan langsung dari teks Mushaf Standar Indonesia (aset_quran → dist/quran/arab.json),
// memakai aturan yang sama dengan pewarna tajwid aplikasi (src/tajwid.js). Hasil: src/tajwid_contoh.js
//   CONTOH[idHukum] = [[surah, ayat, [[kelompok, hurufAwal, hurufAkhir], …]], …]  (indeks huruf = indeks code point di kelompok kata)
// Jalankan: node tools/tajwid/contoh.mjs
import { readFileSync, writeFileSync } from "fs";
const src = readFileSync(new URL("../../src/tajwid.js", import.meta.url), "utf8").replace(/^export /gm, "");
const mod = "data:text/javascript;base64," + Buffer.from(src + "\nexport { pecah, berikut, hidup, sukun, bisu, hamzah, TANWIN, SYADDAH, SUKUN, MAD, IKHFA, IDGHAM_G, IDGHAM_L, QALQALAH, PASANG, WAQAF };").toString("base64");
const T = await import(mod);
const data = JSON.parse(readFileSync(new URL("../../dist/quran/arab.json", import.meta.url), "utf8"));
const HURUF = /(?!ە)\p{L}/u;
function kelompok(teks) { const g = []; for (const x of teks.split(/\s+/)) { if (!x) continue; if (HURUF.test(x) && !(g.length && !HURUF.test(g[g.length - 1]))) g.push(x); else if (g.length) g[g.length - 1] += " " + x; else g.push(x); } return g; }
const { pecah, berikut, hidup, sukun, bisu, hamzah, TANWIN, SYADDAH, MAD, IKHFA, IDGHAM_G, IDGHAM_L, QALQALAH, PASANG, WAQAF } = T;
const FATHAH = "َ", KASRAH = "ِ", DHAMMAH = "ُ", ALIF_KECIL = "ٰ";
const HALQI = new Set("ءهعحغخ".split(""));
const MUQ = new Set([2, 3, 7, 10, 11, 12, 13, 14, 15, 19, 20, 26, 27, 28, 29, 30, 31, 32, 36, 38, 40, 41, 42, 43, 44, 45, 46, 50, 68]);
const kosong = x => !x.m.replace(WAQAF, "");
const cand = {}; const add = (r, s, a, n, L, ...idx) => {
  const rng = []; for (const i of [...new Set(idx)].filter(i => i >= 0).sort((p, q) => p - q)) { const x = L[i]; if (!x) continue; const p = rng.find(q => q[0] === x.g && q[2] === x.i0); if (p) p[2] = x.iw; else rng.push([x.g, x.i0, x.iw]); }
  (cand[r] = cand[r] || []).push([s, a, rng, n]);
};
for (let s = 1; s <= 114; s++) for (let a = 1; a <= data.a[s - 1].length; a++) {
  if (s === 1 && a === 1) continue;
  if (a === 1 && (MUQ.has(s) || s === 42)) continue; // huruf muqatta'ah: lewati agar contoh tidak membingungkan
  const g = kelompok(data.a[s - 1][a - 1]), L = pecah(g), n = g.length;
  let akhir = L.length - 1; while (akhir > 0 && bisu(L[akhir])) akhir--;
  for (let i = 0; i < L.length; i++) {
    const x = L[i], nx = berikut(L, i), akhirKata = i === L.length - 1 || L[i + 1].kata !== x.kata, sesudah = L[i + 1] && L[i + 1].kata === x.kata ? L[i + 1] : null;
    const awalKata = i === 0 || L[i - 1].kata !== x.kata;
    // mad bertanda
    if (MAD.test(x.m)) {
      if (sesudah && sesudah.b === "ا" && x.m.includes(ALIF_KECIL) && hidup(sesudah)) add("mad-jaiz", s, a, n, L, i - 1, i, i + 1);
      else if (sesudah && hamzah(sesudah, false)) add("mad-wajib", s, a, n, L, i - 1, i, i + 1);
      else if (sesudah && (sesudah.m.includes(SYADDAH) || sukun(sesudah))) add("mad-lazim", s, a, n, L, i - 1, i, i + 1);
      else if (akhirKata && L[i + 1] && hamzah(L[i + 1], true)) add("mad-jaiz", s, a, n, L, i - 1, i, i + 1);
      continue;
    }
    if (i === akhir) {
      if (QALQALAH.has(x.b) && !x.m.includes(SYADDAH) && !x.m.includes("\u064B") && !x.m.includes(ALIF_KECIL) && akhir === L.length - 1) add("qalqalah-kubra", s, a, n, L, i);
      // mad 'aridh lissukun / lin / 'iwadh (dibaca waqaf di akhir ayat)
      const p = L[i - 1], pp = L[i - 2];
      if (p && p.kata === x.kata && hidup(x) && !x.m.includes("\u064B")) {
        if (p.b === "ا" && kosong(p) && pp && pp.m.includes(FATHAH) && !x.m.includes(SYADDAH)) add("mad-aridh", s, a, n, L, i - 2, i - 1, i);
        else if (p.b === "ي" && (kosong(p) || sukun(p)) && pp && pp.m.includes(KASRAH)) add("mad-aridh", s, a, n, L, i - 2, i - 1, i);
        else if (p.b === "و" && (kosong(p) || sukun(p)) && pp && pp.m.includes(DHAMMAH)) add("mad-aridh", s, a, n, L, i - 2, i - 1, i);
        else if ((p.b === "ي" || p.b === "و") && sukun(p) && pp && pp.m.includes(FATHAH)) add("mad-lin", s, a, n, L, i - 2, i - 1, i);
      }
      if (x.m.includes("ً") && L[i + 1] && L[i + 1].b === "ا") add("mad-iwadh", s, a, n, L, i, i + 1);
      continue;
    }
    if ((x.b === "ن" || x.b === "م") && x.m.includes(SYADDAH)) { add("ghunnah", s, a, n, L, i); continue; }
    const nunMati = x.b === "ن" && (sukun(x) || (!hidup(x) && !x.m.includes(SYADDAH) && akhirKata)) || (x.m.includes("ۢ") && x.b === "ن");
    if (nunMati || TANWIN.test(x.m)) {
      if (!nx) continue; const b = nx.x.b;
      if (x.m.includes("ۢ") || b === "ب") add("iqlab", s, a, n, L, i, nx.j);
      else if (HALQI.has(b) || hamzah(nx.x, nx.beda)) add("izhar-halqi", s, a, n, L, i, nx.j);
      else if (IDGHAM_G.has(b) && nx.beda) add("idgham-bighunnah", s, a, n, L, i, nx.j);
      else if (IDGHAM_L.has(b) && nx.beda) add("idgham-bilaghunnah", s, a, n, L, i, nx.j);
      else if (IKHFA.has(b)) add("ikhfa", s, a, n, L, i, nx.j);
      continue;
    }
    if (x.b === "م" && (sukun(x) || (!hidup(x) && akhirKata))) {
      if (!nx) continue;
      if (nx.x.b === "م") add("idgham-mimi", s, a, n, L, i, nx.j);
      else if (nx.x.b === "ب") add("ikhfa-syafawi", s, a, n, L, i, nx.j);
      else if (!bisu(nx.x)) add("izhar-syafawi", s, a, n, L, i, nx.j);
      continue;
    }
    if (x.b !== "ن" && x.b !== "م" && (sukun(x) || (kosong(x) && !/[اوىي]/.test(x.b))) && !(x.b === "ل" && kosong(x))) {
      const y = L[i + 1];
      if (y && y.m.includes(SYADDAH) && !(y.m.includes(ALIF_KECIL) && L[i + 2] && L[i + 2].b === "ه")) {
        if (y.b === x.b) { add("mutamatsilain", s, a, n, L, i, i + 1); continue; }
        if (["طت", "تط", "دت", "تد", "ثذ", "ذظ", "بم"].includes(x.b + y.b)) { add("mutajanisain", s, a, n, L, i, i + 1); continue; }
        if (["لر", "قك"].includes(x.b + y.b)) { add("mutaqaribain", s, a, n, L, i, i + 1); continue; }
      }
    }
    if (QALQALAH.has(x.b) && sukun(x)) { add("qalqalah-sughra", s, a, n, L, i); continue; }
    // mad thabi'i (tanpa tanda mad): fathah + alif, kasrah + ya, dhammah + wau, atau fathah berdiri
    if (sesudah && !MAD.test(sesudah.m) && hidup(x) && !x.m.includes(SYADDAH) && i + 1 < akhir - 1) {
      const sd = L[i + 2], ok = !sd || sd.kata !== x.kata || (!hamzah(sd, false) && !sukun(sd) && !sd.m.includes(SYADDAH));
      if (ok && ((x.m.includes(FATHAH) && sesudah.b === "ا" && kosong(sesudah)) || (x.m.includes(KASRAH) && sesudah.b === "ي" && (kosong(sesudah) || sukun(sesudah))) || (x.m.includes(DHAMMAH) && sesudah.b === "و" && (kosong(sesudah) || sukun(sesudah)))))
        add("mad-thabii", s, a, n, L, i, i + 1);
    }
    // mad shilah: ha' dhamir dengan dhammah/kasrah panjang (tanda ٗ / ٖ)
    if (x.b === "ه" && /[ٖٗ]/.test(x.m) && nx) add(hamzah(nx.x, nx.beda) ? "shilah-thawilah" : "shilah-qashirah", s, a, n, L, i);
    // alif lam
    if (awalKata && x.b === "ا" && kosong(x) && L[i + 1] && L[i + 1].kata === x.kata && L[i + 1].b === "ل" && L[i + 2] && L[i + 2].kata === x.kata) {
      const l = L[i + 1], c = L[i + 2];
      if (sukun(l) && i > 0) add("lam-qamariyah", s, a, n, L, i, i + 1, i + 2);
      else if (kosong(l) && c.m.includes(SYADDAH) && c.b !== "ل" && i > 0) add("lam-syamsiyah", s, a, n, L, i, i + 1, i + 2);
    }
    // lafaz Allah: lam tebal / tipis
    if (x.b === "ل" && x.m.includes(SYADDAH) && x.m.includes(ALIF_KECIL) && L[i + 1] && L[i + 1].b === "ه" && L[i - 1] && L[i - 1].b === "ل") {
      let j = i - 1; while (j >= 0 && (bisu(L[j]) || kosong(L[j]))) j--;
      if (j < 0) add("jalalah-tebal", s, a, n, L, i - 1, i, i + 1);
      else if (/[ٍِ]/.test(L[j].m)) add("jalalah-tipis", s, a, n, L, j, i - 1, i, i + 1);
      else add("jalalah-tebal", s, a, n, L, j, i - 1, i, i + 1);
    }
    // ra' berharakat
    if (x.b === "ر" && !x.m.includes(SYADDAH) && !akhirKata) { if (/[َُ]/.test(x.m)) add("ra-tebal", s, a, n, L, i); else if (x.m.includes(KASRAH)) add("ra-tipis", s, a, n, L, i); }
    // ta' marbuthah berharakat (dibaca "t"), hamzah washal di tengah ayat
    if (x.b === "ة" && hidup(x) && i !== akhir) add("ta-marbuthah", s, a, n, L, i);
    if (awalKata && x.b === "ا" && kosong(x) && i > 0 && L[i + 1] && L[i + 1].b !== "ل") add("hamzah-washal", s, a, n, L, i);
  }
}
// pilih maks. 5 contoh: ayat pendek, juz 30 dulu, surah berbeda-beda
const MAKS = 5, hasil = {};
for (const [r, l] of Object.entries(cand)) {
  const nilai = c => (c[0] >= 78 ? 0 : c[0] >= 67 ? 1 : c[0] === 1 ? 0 : 2) * 100 + Math.min(c[3], 30) + (c[3] < 3 ? 20 : 0);
  const urut = l.slice().sort((x, y) => nilai(x) - nilai(y) || x[0] - y[0] || x[1] - y[1]);
  const pilih = [], surah = new Set();
  for (const c of urut) { if (pilih.length >= MAKS) break; if (surah.has(c[0])) continue; surah.add(c[0]); pilih.push(c); }
  for (const c of urut) { if (pilih.length >= MAKS) break; if (!pilih.includes(c) && !pilih.some(p => p[0] === c[0] && p[1] === c[1])) pilih.push(c); }
  hasil[r] = pilih.map(c => [c[0], c[1], c[2]]);
  console.log(r.padEnd(20), l.length, "→", pilih.map(c => c[0] + ":" + c[1]).join(" "));
}
writeFileSync(new URL("../../src/tajwid_contoh.js", import.meta.url), "// dibuat otomatis oleh tools/tajwid/contoh.mjs — jangan diubah tangan\nexport const CONTOH = " + JSON.stringify(hasil) + ";\n");
// v6.89: bank soal permainan — semua kemunculan satu hukum dalam satu ayat digabung (agar "ketuk kata yang …" adil),
// ayat ≤ 14 kata, juz 30/29/28 & surah pendek dulu, maks. 24 ayat per hukum.
const BANK = 24, soal = {};
for (const [r, l] of Object.entries(cand)) {
  const per = new Map();
  for (const c of l) { if (c[3] > 14 || c[3] < 4) continue; const k = c[0] + ":" + c[1]; const x = per.get(k); if (x) { for (const q of c[2]) if (!x[2].some(p => p[0] === q[0] && p[1] === q[1])) x[2].push(q); } else per.set(k, [c[0], c[1], c[2].map(q => q.slice()), c[3]]); }
  const nilai = c => (c[0] >= 78 ? 0 : c[0] >= 67 ? 1 : c[0] >= 58 ? 2 : 3) * 100 + Math.abs(c[3] - 7);
  const urut = [...per.values()].sort((x, y) => nilai(x) - nilai(y) || x[0] - y[0] || x[1] - y[1]);
  const pilih = [], surah = new Map();
  for (const c of urut) { if (pilih.length >= BANK) break; const n = surah.get(c[0]) || 0; if (n >= 3) continue; surah.set(c[0], n + 1); pilih.push(c); }
  for (const c of urut) { if (pilih.length >= BANK) break; if (!pilih.includes(c)) pilih.push(c); }
  soal[r] = pilih.map(c => [c[0], c[1], c[2].sort((p, q) => p[0] - q[0] || p[1] - q[1])]);
}
writeFileSync(new URL("../../src/tajwid_soal.js", import.meta.url), "// dibuat otomatis oleh tools/tajwid/contoh.mjs — jangan diubah tangan\nexport const SOAL = " + JSON.stringify(soal) + ";\n");
// Peta mulut (src/tajwid_mulut.js): HURUF_CONTOH = satu ayat pendek untuk tiap pasangan hukum + huruf sesudahnya;
// SOAL_MULUT = [hukum, huruf, surah, ayat, tanda], ayat 3 sampai 8 kata yang nun mati/tanwin dan huruf sesudahnya beda kata.
const HRF = /[ء-غف-ي]/, bersihHuruf = z => (/[اأإآؤئ]/.test(z) ? "ء" : z), hurufnya = {}, mulut = [];
const sesudahnya = c => { const ay = kelompok(data.a[c[0] - 1][c[1] - 1]), l = c[2].map(([g, a, b]) => [...ay[g]].slice(a, b).join("")).join("").split("").filter(z => HRF.test(z)); return bersihHuruf(l[l.length - 1]); };
const NUN = ["izhar-halqi", "idgham-bighunnah", "idgham-bilaghunnah", "iqlab", "ikhfa"];
for (const h of [...NUN, "izhar-syafawi", "idgham-mimi", "ikhfa-syafawi", "lam-qamariyah", "lam-syamsiyah", "qalqalah-sughra", "qalqalah-kubra"]) {
  const nilai = c => (c[0] >= 78 ? 0 : c[0] >= 58 ? 100 : c[0] === 1 ? 0 : 200) + Math.min(c[3], 40) + (NUN.includes(h) && c[2].length < 2 ? 60 : 0), o = (hurufnya[h] = {}), hit = {};
  for (const c of cand[h].slice().sort((x, y) => nilai(x) - nilai(y) || x[0] - y[0])) {
    const z = sesudahnya(c); if (!o[z]) o[z] = [c[0], c[1], c[2]];
    if (NUN.includes(h) && c[0] >= 58 && c[3] >= 3 && c[3] <= 8 && c[2].length === 2 && c[2][1][0] === c[2][0][0] + 1 && (hit[z] = hit[z] || 0) < 2 && !mulut.some(m => m[2] === c[0] && m[3] === c[1])) { hit[z]++; mulut.push([h, z, c[0], c[1], c[2]]); }
  }
}
writeFileSync(new URL("../../src/tajwid_huruf.js", import.meta.url), "// dibuat otomatis oleh tools/tajwid/contoh.mjs — jangan diubah tangan\nexport const HURUF_CONTOH = " + JSON.stringify(hurufnya) + ";\nexport const SOAL_MULUT = " + JSON.stringify(mulut) + ";\n");
