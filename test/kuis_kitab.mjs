// Uji kuis Belajar kitab: soal Kuis Islami (paket "kuis") ikut dipakai untuk kitab yang menjadi sumbernya. Harus "SALAH 0".
// Jalankan: node test/kuis_kitab.mjs
import { build } from "esbuild";
globalThis.window = globalThis; globalThis.localStorage = { getItem: () => null, setItem() { } };
const isi = `export { KUIS } from "./src/kuis_soal.js"; export { soalBagian } from "./src/belajar_soal.js"; export { masalahFq, pasangBank } from "./src/fiqih_peta.js"; export { KITAB_BANK } from "./src/bank_tanya.js"; export { paket } from "./src/paket.js"; export { BANK } from "./src/bank/semua.js";`;
const r = await build({ stdin: { contents: isi, resolveDir: process.cwd() }, bundle: true, write: false, format: "esm", logLevel: "error", define: { __PAKET__: "{}", __SUARAV__: '"0"', __ASETV__: '"0"', __BUILD__: '"0"' } });
const M = await import("data:text/javascript;base64," + Buffer.from(r.outputFiles[0].contents).toString("base64"));
let salah = 0; const cek = (ok, t) => { if (!ok) { salah++; console.log("SALAH", t); } };
globalThis.__P_kuis = { kuis: M.KUIS }; M.pasangBank(M.BANK);
cek(M.paket("kuis"), "paket kuis terbaca");
const per = {}; // kitab -> halaman -> soal, disusun sendiri dari sumber jawabannya
Object.values(M.KUIS).flat(2).filter(q => q.k === "p" || q.k === "b").forEach(q => (M.masalahFq(q.id)?.src || []).forEach(([kd, n]) => { const k = M.KITAB_BANK[kd]; if (k) ((per[k] ||= {})[n] ||= []).push(q); }));
cek(Object.keys(per).length > 0, "ada kitab yang menjadi sumber soal");
for (const [k, hal] of Object.entries(per)) {
  const [n, l] = Object.entries(hal).sort((a, b) => b[1].length - a[1].length)[0], bg = { id: "x", hal: [{ n: Number(n), judul: "", ps: [] }] };
  let o = []; try { o = M.soalBagian(k, bg, bg.hal); } catch (e) { cek(false, `${k} ${n}: ${e.message}`); continue; }
  const dari = o.filter(x => l.some(q => x.t.endsWith(q.t)));
  cek(dari.length > 0 || k === "safinah" || k === "jazariyah", `${k} halaman ${n}: tidak ada soal Kuis Islami`); // dua kitab ini punya soal tulisan tangan sendiri, jadi didahulukan
  dari.forEach(x => { const q = l.find(y => x.t.endsWith(y.t)); cek(x.p[x.benar] === (q.k === "b" ? (q.y ? "Benar" : "Salah") : q.o[0]), `${k}: jawaban benar "${q.t}"`); });
}
console.log(Object.entries(per).map(([k, h]) => `${k} ${Object.keys(h).length}`).join(", "));
console.log("SALAH " + salah); process.exit(salah ? 1 : 0);
