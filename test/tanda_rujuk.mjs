// Stabilo rujukan kitab (src/tanda_rujuk.js, src/rujuk_tepat.js): node test/tanda_rujuk.mjs → harus "GAGAL 0". --lihat = cetak bagian yang ditandai.
// Diperiksa: semua dasar bank tanya jawab, semua doa dari kitab, dan semua rujukan halaman masalah fiqih benar-benar ketemu di halamannya.
import fs from "node:fs";
import { fileURLToPath } from "node:url";
const AKAR = fileURLToPath(new URL("../", import.meta.url)), baca = f => JSON.parse(fs.readFileSync(AKAR + f)), lihat = process.argv.includes("--lihat");
globalThis.window = globalThis; globalThis.__ASETV__ = "x"; globalThis.__PAKET__ = {};
globalThis.document = { hidden: true, addEventListener() { }, documentElement: { classList: { add() { }, remove() { } } } }; globalThis.localStorage = { getItem() { return null; }, setItem() { } };
for (const p of ["kitab", "hadits", "ihya"]) await import(`${AKAR}src/paket_${p}.js`);
const { halamanDari } = await import(AKAR + "src/maktabah_isi.js"), { KITAB } = await import(AKAR + "src/maktabah_data.js");
const { cariRujukan, normAr } = await import(AKAR + "src/tanda_rujuk.js"), { TEPAT } = await import(AKAR + "src/rujuk_tepat.js");
const { BANK } = await import(AKAR + "src/bank/semua.js"), { KITAB_BANK, dasarBank } = await import(AKAR + "src/bank_tanya.js");
const { keEbook } = await import(AKAR + "src/rujuk_ebook.js"), { MASALAH } = await import(AKAR + "src/fiqih_peta.js");
const S = { ...window.__P_kitab, ...window.__P_hadits, ...window.__P_ihya }, _h = {};
const hal = k => _h[k] || (_h[k] = (m => halamanDari(m, m.src === "arbain" ? baca("aset_dzikir/dzikir.json") : m.src === "teks" ? baca(`aset_kitab/${m.teks}.json`) : S[k]))(KITAB.find(x => x.k === k)));
const ke = (k, n) => hal(k).findIndex(h => h.n === n), isi = b => (b.ar != null ? b.ar : b.bait.join(" ")), polos = t => t.split(/\s+/).map(normAr).join("");
const potong = (k, r) => [r, ...(r.lain || [])].map(x => isi(hal(k)[r.i].blok[x.j]).trim().split(/\s+/).slice(x.a, x.b + 1).join(" ")).join(" ");
let gagal = 0, n = 0; const salah = (...x) => { gagal++; console.log("GAGAL", ...x); };
for (const e of BANK) for (const s of [...(e.src || []), ...(e.luas || [])]) { const k = KITAB_BANK[s[0]], d = dasarBank(s, hal(k)); if (!d) continue; n++;
  const r = cariRujukan(hal(k), ke(k, d.n), d.b, { ar: d.ar, tr: d.tr }); if (!r || polos(potong(k, r)) !== polos(d.ar)) salah("bank", e.id, k, d.n, "\n ", d.ar.slice(0, 150), "\n ", r && potong(k, r).slice(0, 150)); }
console.log("dasar bank", n); n = 0;
for (const s of baca("aset_dzikir/kitab.json").sub) for (const it of s.isi) { if (!it.kitab) continue; n++; const k = it.kitab.id, r = cariRujukan(hal(k), ke(k, it.kitab.fasal), it.kitab.blok, { ar: it.arab });
  const p = r ? polos(potong(k, r)) : "", q = polos(it.arab); if (!r || p.length < q.length * 0.75 || p.length > q.length * 1.4) salah("doa", it.judul, "\n ", it.arab.slice(0, 200), "\n ", r && potong(k, r).slice(0, 200)); }
console.log("doa dari kitab", n); n = 0; const pakai = new Set();
for (const m of MASALAH) for (const r of [m.kutip && m.kutip.ref, ...(m.rujukSyafii || []), ...(m.rujukBanding || [])]) { const e = keEbook(r); if (!e) continue; n++; const kc = `${m.id}|${r[0]}|${r[1]}`, t = TEPAT[kc]; pakai.add(kc);
  if (!t) { console.log("(tanpa stabilo)", kc, r[3]); continue; } const x = cariRujukan(hal(e.k), ke(e.k, t[0]), null, { tepat: t[1] }); if (!x) salah("masalah", kc, t[1]); else if (lihat) console.log(kc, "→", potong(e.k, x)); }
for (const kc of Object.keys(TEPAT)) if (!pakai.has(kc)) salah("letak tidak dipakai", kc);
console.log("rujukan masalah", n, "· GAGAL", gagal); process.exit(gagal ? 1 : 0);
