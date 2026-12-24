// Mengisi src/imt_who.js dari tabel resmi WHO 2007 BMI-for-age (5–19 tahun).
// Pakai: node tools/sehat/lms_who.mjs <laki-laki.csv|tsv> <perempuan.csv|tsv> [--dari 120] [--sampai 228]
// Berkas masukan = tabel WHO "z-scores, expanded tables" yang disimpan sebagai CSV/TSV (baris judul memuat Month, L, M, S).
// Bawaan hanya umur 10–19 tahun (bulan 120–228). Setelah menulis, alat mencetak beberapa baris contoh:
// cocokkan dengan PDF WHO sebelum TERVERIFIKASI diubah menjadi true.
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const arg = process.argv.slice(2), opsi = k => { const i = arg.indexOf(k); return i >= 0 ? Number(arg[i + 1]) : null; };
const berkas = arg.filter((x, i) => !x.startsWith("--") && !(i > 0 && arg[i - 1].startsWith("--")));
if (berkas.length !== 2) { console.error("Pakai: node tools/sehat/lms_who.mjs <laki-laki.csv> <perempuan.csv> [--dari 120] [--sampai 228]"); process.exit(1); }
const DARI = opsi("--dari") ?? 120, SAMPAI = opsi("--sampai") ?? 228;

function baca(f) {
  const baris = readFileSync(f, "utf8").split(/\r?\n/).map(x => x.trim()).filter(Boolean);
  const iJudul = baris.findIndex(x => /month/i.test(x) && /\bL\b/.test(x) && /\bM\b/.test(x) && /\bS\b/.test(x));
  if (iJudul < 0) throw new Error(f + ": baris judul (Month, L, M, S) tidak ditemukan");
  const j = baris[iJudul], sep = j.includes("\t") ? "\t" : j.includes(";") ? ";" : j.includes(",") ? "," : /\s+/;
  const pecah = x => x.split(sep).map(y => y.replace(/"/g, "").trim()); // pemisah ditentukan dari baris judul
  const kol = pecah(baris[iJudul]).map(k => k.toLowerCase()), ix = k => kol.indexOf(k);
  const [im, il, iM, is] = [kol.findIndex(k => /month/.test(k)), ix("l"), ix("m"), ix("s")];
  if ([im, il, iM, is].some(i => i < 0)) throw new Error(f + ": kolom Month/L/M/S tidak lengkap: " + kol.join(" | "));
  const angka = v => Number(sep === "," ? v : String(v).replace(",", ".")); // koma desimal hanya bila pemisah bukan koma
  const out = [];
  for (const b of baris.slice(iJudul + 1)) {
    const c = pecah(b), r = [angka(c[im]), angka(c[il]), angka(c[iM]), angka(c[is])];
    if (r.some(v => !Number.isFinite(v))) continue;
    if (r[0] < DARI || r[0] > SAMPAI) continue;
    out.push(r);
  }
  out.sort((a, b) => a[0] - b[0]);
  // pemeriksaan sederhana: bulan berurutan tanpa celah, M & S masuk akal
  out.forEach((r, i) => {
    if (i && r[0] - out[i - 1][0] !== 1) throw new Error(`${f}: bulan ${out[i - 1][0]} → ${r[0]} tidak berurutan`);
    if (!(r[2] > 10 && r[2] < 30) || !(r[3] > 0.05 && r[3] < 0.25) || !(r[1] > -3 && r[1] < 1)) throw new Error(`${f}: nilai bulan ${r[0]} tidak wajar: ${r.join(", ")}`);
  });
  if (!out.length) throw new Error(f + ": tidak ada baris untuk bulan " + DARI + "–" + SAMPAI);
  return out;
}
const [L, P] = berkas.map(baca);
const teks = l => "[\n" + l.map(r => `    [${r[0]}, ${r[1]}, ${r[2]}, ${r[3]}]`).join(",\n") + ",\n  ]";
const tujuan = join(dirname(fileURLToPath(import.meta.url)), "../../src/imt_who.js");
const lama = readFileSync(tujuan, "utf8"), kepala = lama.slice(0, lama.indexOf("export const SUMBER"));
writeFileSync(tujuan, `${kepala}export const SUMBER = "WHO Growth Reference 2007, BMI-for-age 5–19 tahun (bulan ${DARI}–${SAMPAI})";
export const TERVERIFIKASI = false; // ubah menjadi true setelah contoh di bawah dicocokkan dengan PDF WHO
export const LMS = {
  L: ${teks(L)},
  P: ${teks(P)},
};
`);
console.log(`Ditulis ${tujuan}: laki-laki ${L.length} baris, perempuan ${P.length} baris.`);
for (const [nama, t] of [["Laki-laki", L], ["Perempuan", P]]) for (const b of [DARI, 156, 180, SAMPAI]) { const r = t.find(x => x[0] === b); if (r) console.log(`${nama} bulan ${b}: L ${r[1]}, M ${r[2]}, S ${r[3]}`); }
