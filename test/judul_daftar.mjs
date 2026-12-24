// halaman contoh tiap kitab untuk uji tampilan judul
import fs from "fs";
const { halamanDari } = await import("../src/maktabah_isi.js");
const { KITAB } = await import("../src/maktabah_data.js");
const out = [];
for (const m of KITAB) {
  let d = null;
  try {
    if (m.src === "arbain") d = JSON.parse(fs.readFileSync("aset_dzikir/dzikir.json"));
    else if (m.src === "teks") d = JSON.parse(fs.readFileSync(`aset_kitab/${m.k.replace(/^r-/, "")}.json`));
    else if (m.src === "paket") d = Object.values(await import(`../src/kitab_${m.k}.js`))[0];
    else continue;
    const h = halamanDari(m, d); if (!h) continue;
    const pilih = new Set([h.find(x => x.jns === "buka"), h.find(x => x.awalBab && !x.jns), h.find(x => !x.awalBab && !x.jns && !x.ke), h.find(x => x.jns === "tutup"), h.find(x => x.blok.some(b => b.kj)),
      [...h].sort((a, b) => String(b.judulAr || "").length - String(a.judulAr || "").length)[0], [...h].sort((a, b) => String(b.babAr || "").length - String(a.babAr || "").length)[0]].filter(Boolean));
    for (const x of pilih) out.push({ k: m.k, n: x.n, i: h.indexOf(x) });
  } catch (e) { console.error("lewat", m.k, e.message); }
}
for (const [k, n] of [["talim", 48], ["nukhbah", 17], ["r-bajuri", 717], ["r-bidayah", 549]]) {
  const m = KITAB.find(x => x.k === k);
  const d = m.src === "teks" ? JSON.parse(fs.readFileSync(`aset_kitab/${k.slice(2)}.json`)) : Object.values(await import(`../src/kitab_${k}.js`))[0];
  out.push({ k, n, i: halamanDari(m, d).findIndex(x => x.n === n), foto: 1 });
}
for (const [k, n, tr] of [["safinah", 6, 0], ["safinah", 6, 1], ["talim", 2, 0], ["fathulqarib", 29, 0], ["fathulqarib", 29, 1], ["r-bajuri", 37, 0]]) {
  const m = KITAB.find(x => x.k === k);
  const d = m.src === "teks" ? JSON.parse(fs.readFileSync(`aset_kitab/${k.slice(2)}.json`)) : Object.values(await import(`../src/kitab_${k}.js`))[0];
  out.push({ k, n, i: halamanDari(m, d).findIndex(x => x.n === n), foto: 1, tr });
}
fs.mkdirSync("test/out/judul", { recursive: true }); fs.writeFileSync("test/out/judul/daftar.json", JSON.stringify(out));
console.log(out.length, "halaman,", new Set(out.map(x => x.k)).size, "kitab");
