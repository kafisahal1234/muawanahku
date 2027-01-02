// Aturan pengulangan murottal: berapa kali tiap ayat, jeda setelah ayat, bagian yang diputar, dan berapa kali bagian itu diulang.
// Hitungan murni (tanpa layar dan suara), sama dengan flutter_app/lib/murottal_ulang.dart. Ubah keduanya bersamaan. Uji: test/murottal_ulang.mjs
import { SURAH } from "./quran_meta.js";

export const KALI = [[1, "1x"], [2, "2x"], [3, "3x"], [5, "5x"], [0, "Terus"]]; // 0 = terus sampai dihentikan
export const JEDA = [["0", "Tidak ada"], ["2", "2 detik"], ["5", "5 detik"], ["ayat", "Sepanjang ayat"]];
export const LINGKUP = [["terus", "Lanjut terus"], ["surah", "Satu surah"], ["pilih", "Pilih ayat"]];
const jml = s => SURAH[s - 1][3], urut = ([s, a]) => s * 1000 + a;
const sah = x => Array.isArray(x) && x[0] >= 1 && x[0] <= 114 && x[1] >= 1 && x[1] <= jml(x[0]);
const pilihan = (daftar, v) => (daftar.some(x => x[0] === v) ? v : daftar[0][0]);

// d = simpanan pengaturan Al-Qur'an di HP; nilai yang rusak atau kosong kembali ke bawaan
export function aturan(d) {
  const ada = sah(d.murDari) && sah(d.murSampai) && urut(d.murDari) <= urut(d.murSampai);
  return { ayat: pilihan(KALI, d.murAyat), jeda: pilihan(JEDA, d.murJeda), bagian: pilihan(KALI, d.murBagian), dari: ada ? d.murDari : null, sampai: ada ? d.murSampai : null,
    lingkup: d.murLingkup === "pilih" && !ada ? "terus" : pilihan(LINGKUP, d.murLingkup) };
}
// tanpa pengulangan, jeda, dan batas: suara mengalir apa adanya
export const polos = st => st.ayat === 1 && st.jeda === "0" && st.lingkup === "terus";
export const didalam = (st, s, a) => st.lingkup === "pilih" && urut([s, a]) >= urut(st.dari) && urut([s, a]) <= urut(st.sampai);
// batas yang sedang berlaku untuk ayat ini: [awal, akhir], atau null (lanjut terus). Ayat di luar pilihan = lanjut terus
export function batas(st, s, a) {
  if (st.lingkup === "surah") return [[s, 1], [s, jml(s)]];
  return didalam(st, s, a) ? [st.dari, st.sampai] : null;
}
// Sesudah ayat s:a selesai dibaca. hit = {ayat: bacaan ke berapa ayat ini, bagian: putaran ke berapa bagian ini}.
// Hasil {jenis: "ulang" | "maju" | "awal", s, a, hit}, atau null bila sudah selesai.
export function langkah(st, s, a, hit) {
  if (!st.ayat || hit.ayat < st.ayat) return { jenis: "ulang", s, a, hit: { ayat: hit.ayat + 1, bagian: hit.bagian } };
  const b = batas(st, s, a);
  if (b && urut([s, a]) === urut(b[1])) return !st.bagian || hit.bagian < st.bagian ? { jenis: "awal", s: b[0][0], a: b[0][1], hit: { ayat: 1, bagian: hit.bagian + 1 } } : null;
  const n = a < jml(s) ? [s, a + 1] : s < 114 ? [s + 1, 1] : null;
  return n && { jenis: "maju", s: n[0], a: n[1], hit: { ayat: 1, bagian: hit.bagian } };
}
// tombol Putar: bila surah yang dibuka termasuk pilihan ayat, mulai dari ayat awal pilihan itu
export const mulaiDari = (st, [s, a]) => (st.lingkup === "pilih" && s >= st.dari[0] && s <= st.sampai[0] ? st.dari : [s, a]);
// usulan awal "Pilih ayat": lima ayat mulai dari yang sedang dibaca
export const usulan = ([s, a]) => ({ murDari: [s, a], murSampai: [s, Math.min(jml(s), a + 4)] });
// mengganti salah satu ujung; ujung lainnya ikut bila jadi terbalik
export function gantiUjung(st, ujung, x) {
  const o = ujung === "dari" ? { murDari: x, murSampai: st.sampai || x } : { murDari: st.dari || x, murSampai: x };
  if (urut(o.murDari) > urut(o.murSampai)) { if (ujung === "dari") o.murSampai = x; else o.murDari = x; }
  return o;
}
export const teksBagian = st => (st.dari[0] === st.sampai[0] ? `${st.dari[1]}–${st.sampai[1]}` : `${SURAH[st.dari[0] - 1][0]} ${st.dari[1]} – ${SURAH[st.sampai[0] - 1][0]} ${st.sampai[1]}`);
