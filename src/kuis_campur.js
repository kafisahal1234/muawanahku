// v28.1 Soal kuis dari bank tanya jawab bersumber kitab (src/kuis_bank.js, dibuat tools/kuis/rakit_bank.mjs): permintaan pemilik 1 Jan 2027 supaya soalnya tidak berputar di situ-situ saja.
// Jawaban dan penjelasan = kalimat bank. Pengecoh = jawaban soal sejenis di tema yang sama yang kata dasarnya tidak beririsan, jadi tidak ada dua jawaban yang benar.
import { mirip, pengecoh, susun } from "./kuis.js";

const kelas = t => { const w = t.toLowerCase().replace(/^surat/, "surah").split(" "); return w[0] === "siapa" ? (/^(yang|orang|sahabat|istri|paman|kaum)/.test(w[1]) ? "siapa yang" : "siapa") : w[0]; };
const nomor = (B, t, l) => ((B.tema[t] || [])[l - 1] || []);
const semua = (B, t) => [...new Set((B.tema[t] || []).flat())];
const sumber = (B, x) => ({ s: B.kitab[x[4]], buka: ["fiqihMasalah", { id: x[5] }] });
const dekat = (a, b) => b.length < a.length * 2.6 + 24 && a.length < b.length * 2.6 + 24;

function hukum(B, x) { const p = B.pasang[x[2] >> 1], i = x[2] & 1; return { k: "p", dua: 1, t: x[1], opsi: p.map(t => ({ t })), benar: i, j: x[3], ...sumber(B, x) }; }
function fakta(B, t, x, r) {
  const kand = semua(B, t).map(n => B.soal[n]).filter(y => y !== x && y[0] === "f" && kelas(y[1]) === kelas(x[1]) && dekat(x[2], y[2]));
  const sl = pengecoh(r, kand, (c, o) => !mirip(c[2], x[2]) && !mirip(c[1], x[2]) && !o.some(y => mirip(y[2], c[2]))); if (sl.length < 2) return null;
  const { opsi, benar } = susun(r, x, sl); return { k: "p", t: x[1], opsi: opsi.map(y => ({ t: y[2] })), benar, j: x[3], ...sumber(B, x) };
}
function arti(B, t, x, r, bentuk) {
  const inti = x[1].replace(/\s*\(.*?\)/g, ""), kand = semua(B, t).map(n => B.soal[n]).filter(y => y !== x && y[0] === "d");
  const sl = pengecoh(r, kand, (c, o) => !mirip(c[2], x[2]) && !mirip(c[1], x[1]) && !o.some(y => mirip(y[1], c[1]))); if (sl.length < 2) return null;
  const v = r(), sebut = mirip(inti, x[2]), S = { j: `${inti[0].toUpperCase() + inti.slice(1)}: ${x[3] || x[2] + "."}`, ...sumber(B, x) };
  if (bentuk === "b" || v < 0.25) { const y = r() < 0.5 ? 1 : 0, a = (y ? x : sl[0])[2]; return { k: "b", t: `Apa itu ${inti}?`, kutip: a, y, ...S }; }
  const { opsi, benar } = susun(r, x, sl);
  return v < 0.6 && !sebut ? { k: "p", t: "Ini pengertian dari apa?", kutip: x[2], opsi: opsi.map(y => ({ t: y[1].replace(/\s*\(.*?\)/g, "") })), benar, ...S } : { k: "p", t: `Apa itu ${inti}?`, opsi: opsi.map(y => ({ t: y[2] })), benar, ...S };
}
/** calon soal satu level: [{ kunci, buat(r) }] */
export function calonBank(H, t, l) {
  const B = H.bank; if (!B) return [];
  return nomor(B, t, l).map(n => { const x = B.soal[n]; return { kunci: "b:" + x[5], buat: r => { const q = x[0] === "h" ? hukum(B, x) : x[0] === "f" ? fakta(B, t, x, r) : arti(B, t, x, r); return q && { ...q, kunci: "b:" + x[5] }; } }; });
}
/** soal benar atau salah dari pengertian, untuk permainan geser kartu */
export function benarSalahBank(H, tema, r, n) {
  const B = H.bank; if (!B) return []; const l = tema.flatMap(t => semua(B, t).map(i => [t, B.soal[i]])).filter(x => x[1][0] === "d"), ada = new Set(), out = [];
  for (let i = 0; i < 40 && out.length < n && l.length; i++) { const [t, x] = l[Math.floor(r() * l.length)]; if (ada.has(x[5])) continue; ada.add(x[5]); const q = arti(B, t, x, r, "b"); if (q) out.push({ kunci: "b:" + x[5], t: `${q.t.slice(8, -1).replace(/^./, c => c.toUpperCase())}: ${q.kutip}.`, y: q.y, j: q.j, s: q.s }); }
  return out;
}
