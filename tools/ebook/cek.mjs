// v10.0 Memeriksa ebook Tajwid & Iqro': semua rujukan (topik, tautan halaman, bait) menunjuk halaman yang ada, jumlah halaman cocok, ayat latihan ada. Harus "SALAH 0".
import { writeFileSync, rmSync, readFileSync } from "fs";
import { execFileSync } from "child_process";
const muat = async (src, nama) => { const out = `/tmp/_cek_${nama}.mjs`; execFileSync("npx", ["esbuild", src, "--bundle", "--format=esm", "--outfile=" + out, "--log-level=error"]); const m = await import(out); rmSync(out); return m; };
globalThis.window = {};
await muat("src/paket_ebook.js", "paket");
const { EBOOK, TEMA } = await muat("src/buku_peta.js", "peta"), { JAZARIYAH } = await muat("src/kitab_jazariyah.js", "jz");
const { buku, SIFAT, LATIH } = window.__P_ebook, arab = JSON.parse(readFileSync("aset_quran/arab.json", "utf8")).a;
const bait = new Set(JAZARIYAH.fasal.flatMap(f => (f.bait || []).map(b => b.no))), salah = [];
const ada = (k, id, dari) => { if (!buku[k] || !buku[k].halaman.some(h => h.id === id)) salah.push(`${dari}: halaman ${k}/${id} tidak ada`); };
const JENIS = ["h", "ul", "ol", "tb", "ay", "ar", "g", "ph", "peta", "ingat", "awas", "sifat", "pola", "latih", "pasang", "bait", "ke", "hf"];
for (const [k, b] of Object.entries(buku)) {
  if (!EBOOK[k] || EBOOK[k].n !== b.halaman.length) salah.push(`${k}: jumlah halaman ${b.halaman.length}, di EBOOK ${EBOOK[k] && EBOOK[k].n}`);
  if (b.bagian.reduce((a, x) => a + x[1], 0) !== b.halaman.length) salah.push(`${k}: jumlah bagian tidak cocok`);
  for (const h of b.halaman) for (const x of h.blok) {
    const di = `${k}/${h.id}`; if (typeof x === "string") continue;
    if (!JENIS.some(j => x[j] !== undefined)) salah.push(`${di}: jenis blok tidak dikenal ${Object.keys(x)}`);
    if (x.ay && !(arab[x.ay[0] - 1] || [])[x.ay[1] - 1]) salah.push(`${di}: ayat ${x.ay}`);
    if (x.bait && !bait.has(x.bait)) salah.push(`${di}: bait ${x.bait}`);
    if (x.ke) ada(x.ke[0], x.ke[1], di);
    if (x.hf) x.hf.forEach(i => ada("huruf", i, di));
    if (x.sifat) x.sifat.forEach(i => { if (!SIFAT[i]) salah.push(`${di}: sifat ${i}`); });
    if (x.latih && !LATIH[x.latih]) salah.push(`${di}: latihan ${x.latih}`);
    if (x.tb) x.tb.r.forEach(r => { if (r.length !== x.tb.r[0].length) salah.push(`${di}: kolom tabel tidak sama`); });
  }
}
for (const t of TEMA) for (const r of t.ref) { if (r[0].startsWith("eb:")) ada(r[0].slice(3), r[1], "topik " + t.id); else if (r[0] === "jz") { for (const n of [r[1], r[2]]) if (!bait.has(n)) salah.push(`topik ${t.id}: bait ${n}`); } else if (!/^iqro-\d$/.test(r[0])) salah.push(`topik ${t.id}: rujukan ${r[0]}`); }
console.log(salah.join("\n")); console.log("SALAH", salah.length); process.exit(salah.length ? 1 : 0);
