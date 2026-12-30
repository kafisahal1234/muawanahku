// Uji warna tajwid (src/tajwid.js) di seluruh mushaf dan isi Panduan Tajwid (src/panduan_tajwid.js). Harus "SALAH 0".
// Jalankan: node test/tajwid_warna.mjs
import { readFileSync } from "node:fs";
import { build } from "esbuild";
const muat = async f => { const r = await build({ entryPoints: [f], bundle: true, write: false, format: "esm", logLevel: "error" }); return import("data:text/javascript;base64," + Buffer.from(r.outputFiles[0].text).toString("base64")); };
const { tajwidAyat, JENIS } = await muat("src/tajwid.js"), P = await muat("src/panduan_tajwid.js"), { CONTOH } = await muat("src/tajwid_contoh.js"), { BAB } = await muat("src/tajwid_kurikulum.js");
const KITAB = { tuhfah: (await muat("src/kitab_tuhfah.js")).TUHFAH, jazariyah: (await muat("src/kitab_jazariyah.js")).JAZARIYAH };
const D = JSON.parse(readFileSync("aset_quran/arab.json", "utf8")), HURUF = /(?!\u06D5)\p{L}/u;
const kelompok = (s, a) => { const g = []; for (const x of D.a[s - 1][a - 1].split(/\s+/)) { if (!x) continue; if (HURUF.test(x) && !(g.length && !HURUF.test(g[g.length - 1]))) g.push(x); else if (g.length) g[g.length - 1] += " " + x; else g.push(x); } return g; };
let salah = 0; const cek = (ok, t) => { if (!ok) { salah++; if (salah < 30) console.log("SALAH", t); } };
const potong = (s, a) => tajwidAyat(s, a, kelompok(s, a)), warna = (s, a, w) => potong(s, a)[w].filter(x => x[1]).map(x => x.join(" ")).join("; ").normalize("NFC");
// 1. seluruh mushaf: teks utuh, tanda mad sesuai jenisnya, tanwin fathah tidak qalqalah
let n = 0;
for (let s = 1; s <= 114; s++) for (let a = 1; a <= D.a[s - 1].length; a++) {
  const g = kelompok(s, a); potong(s, a).forEach((w, i) => {
    cek(w.map(x => x[0]).join("") === g[i], `${s}:${a} teks berubah`);
    w.forEach(([t, k], j) => {
      if (!k) { cek(!/(?<=\S)[\u0653\u06E4]/.test(t), `${s}:${a} tanda mad tanpa warna ${g[i]}`); return; } n++;
      cek(JENIS[k], `${s}:${a} jenis ${k}`);
      if (/\u0651/.test(t) && (k === "gn" || k === "ib")) return; // satu huruf memuat dua hukum (يّٰٓاَيُّهَا): warna idghamnya didahulukan
      if (t.includes("\u0653")) cek(k === "mj", `${s}:${a} garis biasa harus jaiz: ${g[i]} ${k}`);
      if (t.includes("\u06E4")) cek(k === "mw" || k === "ml", `${s}:${a} garis tebal harus wajib/lazim: ${g[i]} ${k}`);
      if (k === "mw" && j < w.length) { const sisa = w.slice(j).map(x => x[0]).join(""); cek(/[ءأإؤئ\u0654\u0655]/.test(sisa) || /\u06E4\u0652?\u0627?\u0627[\u064B-\u0670]/.test(sisa), `${s}:${a} mad wajib tanpa hamzah: ${g[i]}`); }
      if (k === "ql") cek(!/[\u064B\u0670]/.test(t), `${s}:${a} qalqalah pada bacaan panjang: ${g[i]}`);
    });
  });
}
// 2. kata yang dulu keliru
for (const [s, a, w, harus] of [[2, 1, 0, "لۤمّۤ ml"], [19, 1, 0, "كۤ ml; عۤصۤ ml"], [36, 1, 0, "سۤ ml"], [40, 1, 0, "مۤ ml"], [111, 1, 4, "وَّ gn; بَّ ql"], [75, 27, 1, ""], [92, 12, 2, "ى bs"]]) cek(warna(s, a, w) === harus.normalize("NFC"), `${s}:${a} kata ${w}: "${warna(s, a, w)}" harus "${harus}"`);
// 3. panduan: bait ada di babnya, contoh menyorot sesuatu, pelajaran ada
let hukum = 0; const materi = new Set(BAB.flatMap(b => b.materi.flatMap(m => [m.id, m.contoh])));
for (const h of Object.values(P.PANDUAN).flat()) {
  if (h.t) continue; hukum++;
  cek(h.ps.length, h.j + ": tanpa isi"); cek(!h.pel || materi.has(h.pel), `${h.j}: pelajaran ${h.pel}`);
  cek(h.dalil || h.e.some(c => c.tanda), `${h.j}: tanpa dalil kitab`);
  for (const [k, n, x, y] of h.dalil || []) { const f = KITAB[P.KITAB_TJ[k][0]].fasal.find(z => z.n === n); for (let b = x; b <= y; b++) cek(f && f.bait.some(z => z.no === b), `${h.j}: bait ${b} tidak ada di bab ${n}`); }
  if (h.c) cek((CONTOH[h.c[0]] || []).length >= h.c[1], `${h.j}: contoh ${h.c[0]}`);
  for (const c of h.e || []) {
    const g = kelompok(c.s, c.a), x = c.x || 0, y = c.y || g.length;
    if (c.tanda) cek(g.some(t => t.includes(c.tanda)), `${h.j}: tanda tidak ada di ${c.s}:${c.a}`);
    else if (c.m) c.m.forEach(([i, d, e]) => cek(i >= x && i < y && d < e && e <= [...g[i]].length, `${h.j}: letak ${c.s}:${c.a}`));
    else cek(potong(c.s, c.a).slice(x, y).some(w => w.some(p => p[1] === c.w)), `${h.j}: ${c.s}:${c.a} tidak memuat ${c.w}`);
  }
  // contoh otomatis yang hukumnya berwarna harus berwarna sama di mushaf
  if (h.c && h.k) for (const [s, a, m] of CONTOH[h.c[0]].slice(0, h.c[1])) cek(m.some(([i]) => potong(s, a)[i].some(p => p[1] === h.k)), `${h.j}: ${s}:${a} tidak berwarna ${h.k}`);
}
console.log(`potongan berwarna ${n}, hukum ${hukum}`); console.log("SALAH " + salah); process.exit(salah ? 1 : 0);
