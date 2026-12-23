// v9.21 coretan kitab ikut akun: penggabungan dua HP dan pergeseran nomor halaman. Jalankan: node test/coretan_gabung.mjs (harus "SALAH 0")
import { build } from "esbuild";
import { fileURLToPath, pathToFileURL } from "url";
import { dirname, join } from "path";
const DIR = dirname(fileURLToPath(import.meta.url)), OUT = join(DIR, "out", ".coretan.mjs");
await build({ entryPoints: [join(DIR, "..", "src", "coret_gabung.js")], bundle: true, format: "esm", platform: "node", outfile: OUT, logLevel: "error" });
const { gabung, sidikSemua, samaIsi, geserKunci, tahapKitab } = await import(pathToFileURL(OUT).href + "?v=" + Date.now());
let salah = 0, n = 0; const urut = o => JSON.stringify(o, (k, v) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort()) : v));
const cek = (nama, dapat, harus) => { n++; if (urut(dapat) !== urut(harus)) { salah++; console.log("SALAH", nama, "\n  dapat", urut(dapat), "\n  harus", urut(harus)); } };
const isi = o => ({ stb: {}, pena: {}, tanda: {}, catat: {}, belajar: {}, ...o }), g = a => ({ c: 0, w: 4, W: 360, p: [[a, a], [a + 5, a]] });

const A = isi({ stb: { "3-0": { 1: 0, 2: 0 } }, pena: { 3: [g(1)] }, tanda: { 3: 100 }, catat: { 3: "faedah" } });
cek("HP baru kosong mengambil semua dari akun", gabung(isi({}), null, A), A);
cek("akun kosong menerima semua dari HP", gabung(A, null, isi({})), A);
const D = sidikSemua(A);
cek("dihapus di HP ini → ikut terhapus di akun", gabung(isi({ stb: A.stb, pena: A.pena, tanda: A.tanda }), D, A), isi({ stb: A.stb, pena: A.pena, tanda: A.tanda }));
cek("dihapus di HP lain → ikut terhapus di sini", gabung(A, D, isi({ catat: A.catat })), isi({ catat: A.catat }));
cek("dua HP menandai halaman berbeda", gabung(isi({ ...A, tanda: { 3: 100, 8: 200 } }), D, isi({ ...A, tanda: { 3: 100, 5: 150 } })).tanda, { 3: 100, 5: 150, 8: 200 });
cek("dua HP menstabilo paragraf yang sama", gabung(isi({ stb: { "3-0": { 1: 0, 2: 0, 7: 3 } } }), D, isi({ stb: { "3-0": { 1: 0, 2: 0, 9: 1 } } })).stb, { "3-0": { 1: 0, 2: 0, 7: 3, 9: 1 } });
cek("dua HP mencoret halaman yang sama: tidak ganda", gabung(isi({ pena: { 3: [g(1), g(2)] } }), D, isi({ pena: { 3: [g(1), g(3)] } })).pena, { 3: [g(1), g(3), g(2)] });
cek("dua catatan berbeda: keduanya disimpan", gabung(isi({ catat: { 3: "dari guru" } }), D, isi({ catat: { 3: "dari kitab" } })).catat, { 3: "dari guru\ndari kitab" });
cek("satu menghapus, satu mengubah → yang diubah tetap ada", gabung(isi({}), D, isi({ catat: { 3: "faedah baru" } })).catat, { 3: "faedah baru" });
// digabung bergantian di dua HP harus berakhir sama
{ let akun = isi({}), d1 = null, d2 = null, h1 = isi({ tanda: { 1: 1 }, stb: { "1-0": { 0: 1 } } }), h2 = isi({ tanda: { 2: 2 }, catat: { 2: "x" } });
  const s1 = () => { akun = h1 = gabung(h1, d1, akun); d1 = sidikSemua(akun); }, s2 = () => { akun = h2 = gabung(h2, d2, akun); d2 = sidikSemua(akun); };
  s1(); s2(); s1(); cek("dua HP berakhir sama", h1, h2); delete h1.tanda[2]; h1 = { ...h1 }; s1(); s2(); cek("hapus menyebar ke HP kedua", h2, h1); cek("samaIsi", samaIsi(h1, h2), true); cek("tanda tersisa", h2.tanda, { 1: 1 }); }
// nomor halaman bergeser karena bagian baru disisipkan
const G = [["ihya", 1, 0, 19], ["ihya", 2, 19, 27], ["riyadh", 1, 0, 1]];
cek("tahap", [tahapKitab(G, "ihya"), tahapKitab(G, "riyadh"), tahapKitab(G, "safinah")], [2, 1, 0]);
cek("geser dari tahap 0", geserKunci(G, "ihya", 0, { "0-2": "a", 5: "b" }), { "46-2": "a", 51: "b" });
cek("geser dari tahap 1", geserKunci(G, "ihya", 1, { 18: "a", 19: "b" }), { 18: "a", 46: "b" });
cek("kemajuan belajar tidak ikut bergeser", geserKunci(G, "ihya", 0, { b12: 1, k3: 4, t: 2 }), { b12: 1, k3: 4, t: 2 });
cek("kemajuan belajar dua HP digabung", gabung(isi({ belajar: { b1: 10, k1: 3 } }), null, isi({ belajar: { b2: 20, k1: 5 } })).belajar, { b1: 10, b2: 20, k1: 5 });
cek("tanpa geser", geserKunci(G, "ihya", 2, { 18: "a" }), { 18: "a" });
console.log(`Diperiksa ${n}. SALAH ${salah}`); process.exit(salah ? 1 : 0);
