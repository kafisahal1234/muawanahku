// v9.96 Pencarian pintar Dzikir & Doa: kalimat sehari-hari ("doa kalau mau ujian"), ejaan beragam (sholat/salat),
// salah ketik, dan kata searti. Hanya mencari di bacaan yang sudah ada; tidak membuat bacaan baru.
import { jarak } from "./paham.js";
import { memuat } from "./tajwid_cari.js";

// ejaan disamakan: sholat/shalat/solat → solat, do'a → doa, dzikir/zikir → zikir
export const lipat = t => String(t || "").toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f'’‘`ʼʿʾ"“”]/g, "")
  .replace(/sh[ao]l(a|aw)/g, (m, a) => "sol" + a).replace(/shal|salat/g, m => (m === "salat" ? "solat" : "sol"))
  .replace(/dz/g, "z").replace(/sy/g, "s").replace(/sh/g, "s").replace(/ts/g, "s").replace(/th/g, "t").replace(/dh/g, "d")
  .replace(/q/g, "k").replace(/aa/g, "a").replace(/[^a-z0-9]+/g, " ").trim();

// kata yang hanya pengantar kalimat, tidak ikut dicari
const BUANG = new Set(("doa doanya doaku berdoa zikir bacaan baca membaca dibaca apa apakah yang untuk buat ketika saat waktu kalau jika bila mau ingin akan sedang lagi agar supaya biar " +
  "bagaimana gimana adalah itu ini dan atau dari di ke pada dengan nya kita saya aku kami orang minta memohon mohon diberi dalam ada bisa boleh harus cari carikan tolong").split(" "));
const AKHIRAN = /(nya|ku|mu|kah|lah)$/;

// kata searti: satu kelompok saling memanggil (dinilai sedikit lebih rendah daripada kata aslinya)
const SEARTI = [
  "tidur ngantuk mimpi insomnia tempat tidur", "bangun terjaga", "pagi subuh", "petang sore maghrib", "malam",
  "makan minum hidangan santap lapar haus jamuan", "puasa sahur buka berbuka ramadhan lailatul tarawih",
  "solat sembahyang iftitah ruku sujud tasyahud tahiyat qunut itidal salam", "wudu bersuci tayamum", "azan adzan iqamah",
  "masjid", "rumah", "keluar pergi berangkat", "masuk", "pulang kembali",
  "perjalanan safar bepergian musafir kendaraan naik motor mobil pesawat kapal mudik rantau",
  "sakit penyakit sembuh kesembuhan demam nyeri luka jenguk menjenguk sehat kesehatan afiat obat ruqyah",
  "sedih susah gelisah galau resah cemas khawatir stres murung duka bingung kesulitan kesusahan", "takut ngeri was was", "marah emosi amarah",
  "rezeki rizki rizqi nafkah usaha dagang kerja pekerjaan uang kaya kecukupan berkah", "hutang utang lunas cicilan",
  "ilmu belajar ujian ulangan sekolah pintar paham hafal hafalan kuliah santri", "mudah kemudahan lancar sulit urusan hajat",
  "orangtua ayah ibu bapak walidain", "anak keturunan bayi aqiqah", "hamil melahirkan persalinan kandungan",
  "nikah menikah pengantin jodoh suami istri pasangan rumah tangga keluarga sakinah",
  "mati meninggal wafat jenazah kubur ziarah takziah musibah almarhum", "ampun ampunan taubat tobat istighfar maaf dosa salah",
  "lindung perlindungan berlindung jaga selamat keselamatan bahaya bencana jahat setan sihir ain gangguan bala",
  "hujan petir angin banjir kemarau", "istiqamah teguh iman hidayah petunjuk hati", "akhlak adab sabar syukur ikhlas tawakal",
  "surga neraka akhirat", "haji umrah kabah arafah talbiyah", "solawat nabi muhammad", "nabi adam ibrahim musa yunus ayub zakaria sulaiman nuh",
  "toilet wc kamar mandi kakus jamban hajat buang air", "pakaian baju berpakaian", "cermin berkaca", "bersin", "pasar belanja",
  "quran mengaji tilawah khatam", "wirid ratib matsurat", "tahajud witir dhuha istikharah", "hari jumat", "pemimpin negeri aman", "majelis kafaratul",
].map(g => g.split(" ").map(lipat));
const searti = w => { const o = new Set(); for (const g of SEARTI) if (g.includes(w)) g.forEach(x => x !== w && o.add(x)); return [...o]; };

let _kunci = null, _indeks = null, _kata = null;
function indeks(semua, judulDari) {
  const kunci = semua.length + "|" + (semua[0] ? semua[0].k : "");
  if (_indeks && _kunci === kunci) return _indeks;
  _kata = new Set();
  _indeks = semua.map(x => {
    const it = x.it, f = [lipat(judulDari(it, x.k)), lipat(x.grup), lipat((it.latin || "") + " " + (it.arti || "") + " " + (it.ayat || []).map(a => a.arti).join(" ")), lipat([it.fadh, it.cara, it.ket].filter(Boolean).join(" "))];
    for (const t of [f[0], f[1], f[2]]) for (const w of t.split(" ")) if (w.length > 3) _kata.add(w);
    return { x, f };
  });
  _kunci = kunci;
  return _indeks;
}
const BOBOT = [20, 9, 4, 1.5];
// kata pendek harus utuh; kata yang sedang diketik boleh baru awalannya
const ada = (teks, w, ketik) => (ketik && w.length >= 3 ? new RegExp("(^| )" + w).test(teks) || memuat(teks, w) : memuat(teks, w));

function pecah(q) {
  const semua = lipat(q).split(" ").filter(Boolean);
  const inti = semua.filter(w => !BUANG.has(w));
  return (inti.length ? inti : semua).map(w => (w.length > 4 && AKHIRAN.test(w) && !_kata.has(w) ? w.replace(AKHIRAN, "") : w));
}
// salah ketik: kata terdekat yang memang ada di bacaan
function betul(w) {
  if (w.length < 4) return null;
  let best = null, nilai = w.length < 6 ? 0.95 : 1.4;
  for (const k of _kata) { if (Math.abs(k.length - w.length) > 2) continue; const j = jarak(w, k, nilai); if (j < nilai) { nilai = j; best = k; } }
  return best;
}

// hasil: { cocok: [] (judul/kategorinya kena), terkait: [] (disebut di arti/keterangan atau kata searti), dibetulkan }
export function cariBacaan(semua, q, judulDari) {
  const data = indeks(semua, judulDari), kata = pecah(q);
  if (!kata.length) return { cocok: [], terkait: [], dibetulkan: "" };
  const ganti = [];
  const kelompok = kata.map((w, i) => {
    const ketik = i === kata.length - 1;
    let pokok = w;
    if (!searti(w).length && !data.some(d => d.f.some(t => ada(t, w, ketik)))) { const b = betul(w); if (b) { pokok = b; ganti.push([w, b]); } }
    return { w: pokok, lain: searti(pokok), ketik };
  });
  const nilai = [];
  for (const d of data) {
    let total = 0, kena = 0, kuat = 0;
    for (const g of kelompok) {
      let terbaik = 0, di = 9;
      d.f.forEach((t, j) => { if (ada(t, g.w, g.ketik) && BOBOT[j] > terbaik) { terbaik = BOBOT[j]; di = j; } });
      for (const s of g.lain) d.f.forEach((t, j) => { const v = BOBOT[j] * 0.45; if (v > terbaik && memuat(t, s)) { terbaik = v; di = 5; } });
      if (terbaik) { kena++; total += terbaik; if (di <= 1) kuat++; }
    }
    if (!kena) continue;
    if (kelompok.length > 1 && d.f[0].includes(kata.join(" "))) total += 25;
    nilai.push({ x: d.x, total, kena, kuat });
  }
  nilai.sort((a, b) => b.kena - a.kena || b.total - a.total);
  // lafaz yang sama ada di beberapa kategori → cukup tampil sekali (yang dari kitab didahulukan)
  const sidik = x => String(x.it.arab || "").replace(/[^\u0621-\u064A]/g, "") || x.k + x.s + x.i, pakai = new Map();
  for (const n of nilai) { const s = sidik(n.x), lama = pakai.get(s); if (!lama) pakai.set(s, n); else if (n.x.it.kitab && !lama.x.it.kitab) lama.x = n.x; }
  nilai.splice(0, nilai.length, ...pakai.values());
  const penuh = nilai.length ? nilai[0].kena : 0;
  const cocok = nilai.filter(n => n.kena === penuh && n.kuat === n.kena).slice(0, 30);
  const terkait = nilai.filter(n => !cocok.includes(n) && (n.total >= 2.5 || !cocok.length)).slice(0, cocok.length ? 30 : 45);
  return { cocok: cocok.map(n => n.x), terkait: terkait.map(n => n.x), dibetulkan: ganti.length ? kata.map(w => (ganti.find(g => g[0] === w) || [w, w])[1]).join(" ") : "" };
}

// potongan arti di sekitar kata yang dicari, untuk baris kedua hasil
export function cuplik(it, q) {
  const t = it.arti || (it.ayat || []).map(a => a.arti).join(" ") || "";
  if (!t) return "";
  const rendah = t.toLowerCase(), w = String(q).toLowerCase().split(/\s+/).filter(x => x.length > 2 && !BUANG.has(x)).find(x => rendah.includes(x));
  const i = w ? rendah.indexOf(w) : 0, a = Math.max(0, i - 28);
  return (a ? "…" : "") + t.slice(a ? t.indexOf(" ", a) + 1 : 0, a + 90).trim() + (t.length > a + 90 ? "…" : "");
}
