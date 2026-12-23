// v9.39 Rujukan yang dulu membuka foto halaman (PDF lama) sekarang membuka kitab versi e-book di Maktabah (teks ketikan).
// Kunci = "kitab PDF|halaman cetakan" → halaman e-book. Kitab yang belum ada e-booknya (Bajuri, Juz 5 Al-Jaziri) tidak ditawarkan.
const JUDUL = { fathulqarib: "Fathul Qarib Al-Mujib", kasyifah: "Kasyifatus Saja", "r-jaziri": "Al-Fiqh 'ala Al-Madzahib Al-Arba'ah", "r-bidayah": "Bidayatul Mujtahid" };
const FQ = { 3: 1, 4: 6, 5: 6, 6: 9, 13: 35, 14: 36, 15: 37, 22: 58, 24: 65, 25: 67, 26: 70, 27: 72, 32: 83, 37: 97, 38: 99, 41: 108, 43: 111, 44: 113, 53: 134, 61: 153, 64: 159 };
const KS = { 28: 29, 29: 31, 38: 40, 41: 40, 64: 54, 65: 55, 72: 61, 92: 76, 96: 79, 118: 90, 120: 92, 132: 99, 142: 108, 148: 113, 151: 115, 155: 118 };
const JZ = { "1|21": 2, "1|30": 6, "1|39": 9, "1|93": 70, "1|96": 70, "1|134": 114, "1|224": 186, "1|242": 223, "1|243": 223, "1|248": 223, "1|318": 302, "1|363": 349, "1|502": 491, "1|576": 564, "1|68": 48, "1|91": 70, "1|131": 111, "1|152": 133, "1|173": 154, "1|223": 185, "1|241": 215, "1|317": 302, "1|356": 338, "1|437": 424, "1|448": 435, "1|463": 452, "1|499": 489, "1|528": 517, "1|542": 533, "1|575": 564, "1|579": 568, "1|654": 640,
  "2|144": 785, "2|164": 805, "2|234": 872, "2|284": 923, "2|309": 937, "2|310": 949, "2|314": 954, "2|316": 954, "2|319": 954, "4|1": 1299, "4|52": 1321 };
const BD = { 54: 16, 58: 16, 59: 16, 136: 77, 149: 83, 165: 96, 69: 27, 82: 34, 105: 52, 135: 75, 144: 130, 145: 83, 176: 104, 180: 108 };
// halaman PDF yang memuat dua pokok bahasan dibedakan dari judul rujukannya
function fathul(p, j) {
  if (p === 10) return /haid|nifas/i.test(j) ? 25 : 23;
  if (p === 11) return /jenazah/i.test(j) ? 54 : /sholat|shalat/i.test(j) ? 29 : 25;
  if (p === 17) return 45;
  if (p === 18) return /jamak/i.test(j) ? 46 : 47;
  if (p === 30) return 79;
  if (p === 31) return /riba/i.test(j) ? 80 : /khiyar/i.test(j) ? 81 : 79;
  if (p === 32 && /gadai/i.test(j)) return 84;
  return FQ[p];
}
// r = rujukan lama [kitabPdf, halaman, sampai, judul] → { k, n, sb, jd } atau null
export function keEbook(r) {
  if (!r || typeof r[0] !== "string") return null;
  const p = r[1], j = r[3] || "", jz = /^fq-jaziri-(\d)$/.exec(r[0]);
  const [k, n] = r[0] === "fq-fathulqarib" ? ["fathulqarib", fathul(p, j)] : r[0] === "fq-kasyifah" ? ["kasyifah", KS[p]] : r[0] === "fq-bidayah" ? ["r-bidayah", BD[p]] : jz ? ["r-jaziri", JZ[jz[1] + "|" + p]] : [];
  return n == null ? null : { k, n, sb: JUDUL[k], jd: j.replace(/\s*·?\s*hal\.?\s*[\d–-]+/i, "").trim() };
}
