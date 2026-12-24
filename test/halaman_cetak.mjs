// Halaman kitab mengikuti cetakan: isinya harus utuh (tidak hilang/dobel), semua fasal bisa dituju, pemindahan tanda lama tepat. Harus "SALAH 0".
globalThis.window = {};
await import("../src/paket_kitab.js");
const { halamanDari } = await import("../src/maktabah_isi.js");
const { kitabById } = await import("../src/maktabah_data.js");
const { halamanCetak, cariHalaman } = await import("../src/halaman_cetak.js");
const { CETAKAN, GESER_CETAK } = await import("../src/halaman_cetak_isi.js");
const { geserKunci } = await import("../src/coret_gabung.js");
let salah = 0; const cek = (ok, ket) => { if (!ok) { salah++; console.log("GAGAL", ket); } };
const rapat = t => (t || "").replace(/\s+/g, "");
const gabung = hal => { const blok = hal.flatMap(h => h.blok); return [blok.map(b => rapat(b.ar || b.bait.join(" "))).join(""), blok.map(b => rapat(b.tr)).join("")]; };
for (const k of Object.keys(CETAKAN)) {
  const asli = halamanDari(kitabById(k), window.__P_kitab[k]), hal = halamanCetak(k, asli), [a, t] = gabung(asli), [a2, t2] = gabung(hal);
  cek(hal.length === CETAKAN[k].hal.length, `${k}: jumlah halaman`);
  cek(a === a2, `${k}: teks Arab berubah`); cek(t === t2, `${k}: terjemah berubah`);
  cek(new Set(hal.map(h => h.n)).size === hal.length, `${k}: nomor halaman dobel`);
  hal.forEach((h, i) => cek(h.blok.length && h.blok.every(b => b.bait || b.ar) && h.hlm === CETAKAN[k].hal[i][0], `${k}: halaman ${h.hlm} kosong`));
  cek(hal.flatMap(h => h.selesai).join() === asli.map(u => u.n).join(), `${k}: setiap fasal selesai tepat sekali`);
  asli.forEach((u, s) => {
    const p = cariHalaman(hal, asli, u.n, 0), b = hal[p.i].blok[p.blok];
    cek(b && b.asal[0] === s && b.asal[1] === 0 && !b.asal[2], `${k}: fasal ${u.n} tidak bisa dituju`);
  });
  const geser = GESER_CETAK.filter(g => g[0] === k), lama = {};
  asli.forEach((u, s) => { lama[s] = 1; u.blok.forEach((_, j) => { lama[`${s}-${j}`] = 1; }); });
  Object.keys(geserKunci(geser, k, geser[0][1] - 1, lama)).forEach(key => { const [i, j] = key.split("-").map(Number); cek(hal[i] && (Number.isNaN(j) || j === undefined || hal[i].blok[j]), `${k}: tanda pindah ke ${key}`); });
  asli.forEach((u, s) => u.blok.forEach((_, j) => { const key = Object.keys(geserKunci(geser, k, geser[0][1] - 1, { [`${s}-${j}`]: 1 }))[0], [i, x] = key.split("-").map(Number), b = hal[i] && hal[i].blok[x]; cek(b && b.asal[0] === s && b.asal[1] === j && !b.asal[2], `${k}: stabilo paragraf ${s}-${j}`); }));
}
console.log(`halaman cetak ${Object.keys(CETAKAN).length} kitab · SALAH ${salah}`);
process.exit(salah ? 1 : 0);
