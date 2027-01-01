// Soal pendek untuk permainan bergerak (Lari, Ketapel, Gelembung, Menara): diambil dari bank kuis yang sama, yang paling jarang muncul didahulukan, dua atau tiga pilihan yang cukup dibaca sekilas.
import { rng, acak } from "./acak.js";
import { kumpul } from "./kuis_level.js";
import { PILIH_TEMA } from "./kuis_gol.js";
import { adaRupa } from "./kuis_rupa.js";

const ARAB = /[\u0600-\u06FF]/, biasa = t => t && !ARAB.test(t);
const BEDA = new Set(["doa", "asma", "hurufku", "surahku", "quran"]); // soalnya bertulisan Arab atau bergambar
export const kitabSoal = new Set(["doa", "asma", "hurufku", "surahku", "quran", "hitungku", "hewanku", "warnaku", "inggris", "tahukah"]);
/** satu soal kuis → bentuk ringkas; null bila terlalu panjang atau tidak cocok */
export function ringkasSoal(q, r, maks = 30) {
  const dasar = { kunci: q.kunci, j: biasa(q.j) ? q.j : "", s: q.s || "" };
  if (q.k === "b" && typeof q.y !== "undefined") { const t = q.kutip ? `${q.t} ${q.kutip}` : q.t; if (!biasa(t) || q.ar || t.length > 130) return null; const d = { ...dasar, opsi: ["Benar", "Salah"], benar: q.y ? 0 : 1 }; return q.kutip ? { ...d, t: q.t, kutip: q.kutip } : { ...d, t: q.t }; }
  if (q.k !== "p" || q.ar || q.gb || q.g || q.hitung || !q.opsi || q.opsi.some(o => adaRupa(o) || o.ar || !biasa(o.t) || o.t.length > maks)) return null;
  if (!biasa(q.t) || (q.kutip && !biasa(q.kutip)) || q.t.length + (q.kutip || "").length > 150) return null;
  const lain = acak(q.opsi.map((_, i) => i).filter(i => i !== q.benar), Math.floor(r() * 1e9)).slice(0, 2), l = q.opsi.length === 2 ? [0, 1] : acak([q.benar, ...lain], Math.floor(r() * 1e9));
  return { ...dasar, t: q.t, kutip: q.kutip || "", opsi: l.map(i => q.opsi[i].t), benar: l.indexOf(q.benar) };
}
/** n soal untuk mode m; tingkat 1 sampai 5 naik bersama perjalanan */
export function soalSeru(H, m, tingkat, n, benih = Date.now() & 0x7fffffff) {
  const r = rng(benih), tema = PILIH_TEMA[m].filter(t => !BEDA.has(t)), out = [], ada = new Set(); let dua = 0;
  for (let c = 0; c < 14 && out.length < n; c++) for (const t of acak(tema, Math.floor(r() * 1e9))) { if (out.length >= n) break;
    const l = Math.max(1, Math.min(5, tingkat - Math.floor(r() * 3))); for (const q of kumpul(H, t, l, r, 5)) { if (!q || ada.has(q.kunci + q.t)) continue; const x = ringkasSoal(q, r); if (!x || (x.opsi.length === 2 && dua > out.length * 0.45 + 1)) continue; ada.add(q.kunci + q.t); if (x.opsi.length === 2) dua++; out.push({ ...x, tema: t }); break; } }
  return out;
}
