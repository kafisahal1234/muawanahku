// Membuat lib/panduan_tajwid.dart dari src/panduan_tajwid.js dan contoh di src/tajwid_contoh.js. Jalankan dari akar repo: node flutter_app/uji/panduan.mjs
import fs from "node:fs";
const muat = async f => import("data:text/javascript;base64," + fs.readFileSync(f).toString("base64"));
const P = await muat("src/panduan_tajwid.js"), { CONTOH } = await muat("src/tajwid_contoh.js");
const q = t => "'" + String(t).replace(/\\/g, "\\\\").replace(/'/g, "\\'").replace(/\$/g, "\\$").replace(/[\u06D5-\u06ED\u200E]/g, c => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0")) + "'";
const contoh = c => `(s: ${c.s}, a: ${c.a}, dari: ${c.x || 0}, sampai: ${c.y || 0}, huruf: const [${(c.m || []).map(m => `(${m.join(", ")})`).join(", ")}], warna: ${q(c.w || "")}, tanda: ${q(c.tanda || "")})`;
let o = `// Isi Panduan Tajwid di menu Al-Qur'an, disusun dari Tuhfatul Athfal dan Al-Jazariyah. Dibuat oleh uji/panduan.mjs dari src/panduan_tajwid.js, jangan diubah dengan tangan.
// Bait dan terjemahnya diambil dari kitabnya saat dibuka, contoh ayat dari teks mushaf.

/// Contoh: surah, ayat, kelompok kata dari dan sampai (0 = sampai akhir), lalu yang disorot: huruf (kelompok, awal, akhir), warna hukum, atau tanda waqaf.
typedef ContohPanduan = ({int s, int a, int dari, int sampai, List<(int, int, int)> huruf, String warna, String tanda});

/// Bait yang menjadi dasar: kitab, nomor bab, bait awal, bait akhir.
typedef DalilTajwid = ({String kitab, int bab, int awal, int akhir});

/// [warna] kosong = tidak diberi warna di mushaf; [isi] kosong = judul kelompok dengan keterangan [ket].
typedef HukumTajwid = ({String judul, String ket, String warna, List<String> isi, List<ContohPanduan> contoh, List<DalilTajwid> dalil, String pelajaran});

const kitabTajwid = {${Object.values(P.KITAB_TJ).map(([k, j]) => `${q(k)}: ${q(j)}`).join(", ")}};

const panduanTajwid = <String, List<HukumTajwid>>{
`;
for (const [tab, l] of Object.entries(P.PANDUAN)) {
  o += `  ${q(tab)}: [\n`;
  for (const h of l) {
    const c = [...(h.c ? CONTOH[h.c[0]].slice(0, h.c[1]).map(([s, a, m]) => ({ s, a, m })) : []), ...(h.e || [])];
    o += `    (\n      judul: ${q(h.t || h.j)},\n      ket: ${q(h.ket || "")},\n      warna: ${q(h.k || "")},\n      isi: [${(h.ps || []).map(q).join(", ")}],\n      contoh: [${c.map(contoh).join(", ").replace(/const \[/g, "[")}],\n      dalil: [${(h.dalil || []).map(([k, n, x, y]) => `(kitab: ${q(P.KITAB_TJ[k][0])}, bab: ${n}, awal: ${x}, akhir: ${y})`).join(", ")}],\n      pelajaran: ${q(h.pel || "")},\n    ),\n`;
  }
  o += "  ],\n";
}
o += `};\n\nconst luarKitab = [${P.LUAR_KITAB.map(q).join(", ")}];\nconst catatanPanduan = ${q(P.CATATAN_TJ)};\n`;
fs.writeFileSync("flutter_app/lib/panduan_tajwid.dart", o);
