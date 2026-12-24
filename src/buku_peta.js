// v6.82 Peta isi Buku PDF (menu Tajwid & Buku Iqra) — dibuat dengan membaca halaman tiap PDF (15 Des 2026).
// Isinya HANYA nomor halaman + judul/keterangan singkat tulisan sendiri (bukan salinan isi buku), dipakai untuk:
// Daftar Isi tiap buku, "Belajar per topik" di menu, dan rujukan silang antarbuku di layar baca
// (mis. halaman makhraj huruf Qaf → kartu huruf Qaf → slide latihan Qaf → dalilnya di Muqaddimah Al-Jazariyah bait 12).
// v10.0: rujukan ke enam PDF Tajwid & Iqro' dialihkan ke ebook (EBOOK) dan kitab Al-Jazariyah; yang tersisa sebagai PDF hanya unggahan pondok dan kitab Fiqih.
// Buku dikenali lewat `kunci` (setelan.bukuPdf[].kunci, cadangan: judul). Halaman dihitung dari 1 (= halaman PDF).

export const BUKU = {
  // v8.33 kitab Fiqih (cetakan lama, bebas hak cipta) — halaman PDF diperiksa 21 Des 2026
  "fq-kasyifah": { menu: "fiqih", urut: 1, judul: "Kasyifatus Saja Syarh Safinatun Naja", peran: "Mazhab Syafi'i · dasar", warna: "#0F7A4A",
    ket: "Syarah Safinatun Najah karya Syekh Nawawi Al-Bantani: thaharah, sholat, jenazah, zakat, puasa.", sumber: "Syekh Nawawi Al-Bantani (w. 1314 H) · cetakan Mesir 1298 H",
    bab: [["Rukun Islam & iman", 11], ["Istinja'", 28], ["Fardhu wudhu", 29], ["Mandi wajib", 34], ["Pembatal wudhu", 38], ["Tayammum", 47], ["Najis", 56], ["Haid", 64], ["Sholat", 65], ["Rukun sholat", 72], ["Tasydid Al-Fatihah", 84], ["Sunnah ab'adh & qunut", 96], ["Berjamaah", 111], ["Jamak", 118], ["Qashar", 120], ["Jumat", 123], ["Jenazah", 132], ["Zakat", 142], ["Puasa", 151]] },
  "fq-fathulqarib": { menu: "fiqih", urut: 2, judul: "Fathul Qarib Al-Mujib", peran: "Mazhab Syafi'i · lengkap", warna: "#2F7E6F",
    ket: "Syarah Matan Taqrib: fiqih Syafi'i dari thaharah sampai pembebasan budak.", sumber: "Ibnu Qasim Al-Ghazzi (w. 918 H) · cetakan Al-Halabi 1343 H",
    bab: [["Thaharah", 3], ["Sholat", 11], ["Zakat", 22], ["Puasa", 25], ["Haji", 27], ["Jual beli & muamalah", 30], ["Faraidh & wasiat", 41], ["Nikah", 43], ["Jinayat", 53], ["Hudud", 56], ["Jihad", 58], ["Buruan, sembelihan, kurban, makanan", 61], ["Perlombaan, sumpah & nadzar", 64], ["Peradilan & kesaksian", 65], ["Pembebasan budak", 69]] },
  "fq-bajuri": { menu: "fiqih", urut: 2.2, judul: "Hasyiyah Al-Bajuri 'ala Ibni Qasim", peran: "Mazhab Syafi'i · syarah", warna: "#2F5E4E",
    ket: "Hasyiyah atas Fathul Qarib karya Syekh Ibrahim Al-Bajuri; teks Fathul Qarib tercetak di tepinya.", sumber: "Syekh Ibrahim Al-Bajuri (w. 1277 H) · cetakan 'Isa Al-Babi Al-Halabi" },
  "fq-nihayah": { menu: "fiqih", urut: 2.5, judul: "Nihayatuz Zain fi Irsyadil Mubtadi'in", peran: "Mazhab Syafi'i · syarah", warna: "#3D6B2F",
    ket: "Syarah Qurratul 'Ain karya Syekh Nawawi Al-Bantani: fiqih Syafi'i lengkap dengan bahasa yang mudah.", sumber: "Syekh Nawawi Al-Bantani (w. 1314 H) · cetakan lama Al-Halabi" },
  "fq-ianah-1": { menu: "fiqih", urut: 2.6, judul: "I'anatut Thalibin (Fathul Mu'in) · Juz 1", peran: "Mazhab Syafi'i · lanjutan", warna: "#5E4A1E",
    ket: "Hasyiyah Fathul Mu'in karya Sayyid Bakri Syatha; matan Fathul Mu'in tercetak bersamanya.", sumber: "Sayyid Bakri Syatha (w. 1310 H) · cetakan Mesir 1298 H" },
  "fq-ianah-2": { menu: "fiqih", urut: 2.7, judul: "I'anatut Thalibin (Fathul Mu'in) · Juz 2", peran: "Mazhab Syafi'i · lanjutan", warna: "#5E4A1E", ket: "Lanjutan ibadah.", sumber: "Sayyid Bakri Syatha (w. 1310 H) · cetakan Mesir 1298 H" },
  "fq-ianah-4": { menu: "fiqih", urut: 2.9, judul: "I'anatut Thalibin (Fathul Mu'in) · Juz 4", peran: "Mazhab Syafi'i · lanjutan", warna: "#5E4A1E", ket: "Bagian akhir kitab.", sumber: "Sayyid Bakri Syatha (w. 1310 H) · cetakan Mesir 1298 H" },
  "fq-jaziri-1": { menu: "fiqih", urut: 3, judul: "Al-Fiqh 'ala al-Madzahib al-Arba'ah · Juz 1", peran: "Perbandingan 4 mazhab", warna: "#8A5A2E",
    ket: "Ibadah: pendapat Hanafi, Maliki, Syafi'i, dan Hanbali di setiap masalah.", sumber: "Abdurrahman Al-Jaziri (w. 1941)",
    bab: [["Thaharah", 21], ["Fardhu wudhu", 68], ["Pembatal wudhu", 91], ["Haid", 131], ["Tayammum", 152], ["Sholat", 173], ["Rukun sholat", 223], ["Sunnah sholat", 241], ["Witir & qunut", 317], ["Qashar", 437], ["Jamak", 448], ["Jenazah", 463], ["Puasa", 499], ["I'tikaf", 535], ["Zakat", 542], ["Zakat fitrah", 575], ["Haji & umrah", 579], ["Kurban", 654]] },
  "fq-jaziri-2": { menu: "fiqih", urut: 4, judul: "Al-Fiqh 'ala al-Madzahib al-Arba'ah · Juz 2", peran: "Perbandingan 4 mazhab", warna: "#8A5A2E", ket: "Muamalah menurut empat mazhab.", sumber: "Abdurrahman Al-Jaziri (w. 1941)" },
  "fq-jaziri-3": { menu: "fiqih", urut: 5, judul: "Al-Fiqh 'ala al-Madzahib al-Arba'ah · Juz 3", peran: "Perbandingan 4 mazhab", warna: "#8A5A2E", ket: "Muamalah menurut empat mazhab (lanjutan).", sumber: "Abdurrahman Al-Jaziri (w. 1941)" },
  "fq-jaziri-4": { menu: "fiqih", urut: 6, judul: "Al-Fiqh 'ala al-Madzahib al-Arba'ah · Juz 4", peran: "Perbandingan 4 mazhab", warna: "#8A5A2E", ket: "Nikah dan keluarga menurut empat mazhab.", sumber: "Abdurrahman Al-Jaziri (w. 1941)" },
  "fq-jaziri-5": { menu: "fiqih", urut: 7, judul: "Al-Fiqh 'ala al-Madzahib al-Arba'ah · Juz 5", peran: "Perbandingan 4 mazhab", warna: "#8A5A2E", ket: "Hukum pidana menurut empat mazhab.", sumber: "Abdurrahman Al-Jaziri (w. 1941)" },
  "fq-bidayah": { menu: "fiqih", urut: 8, judul: "Bidayatul Mujtahid wa Nihayatul Muqtashid", peran: "Perbandingan & dalil", warna: "#3A5A9A",
    ket: "Sebab perbedaan pendapat ulama dan dalil tiap pendapat.", sumber: "Ibnu Rusyd (w. 595 H) · cetakan Mesir 1920",
    bab: [["Pembatal wudhu", 54], ["Haid", 69], ["Tayammum", 82], ["Sholat", 105], ["Rukun sholat", 135], ["Qunut", 144], ["Sunnah sholat", 145], ["Bacaan makmum", 165], ["Qashar", 176], ["Jamak", 180]] },
};
// v6.83 Tampilan dirapikan (keputusan pengguna 15 Des 2026: "rapihkan identitas selain kitab Jazariyah, nama atau alamat agar tidak
// memenuhi pdf"): saat DIBACA di aplikasi, kop/kaki berisi nama, alamat, nomor lembaga penyusun dipotong (`potong` = bagian halaman
// yang ditampilkan) atau ditutup warna latar (`tutup`). Berkas asli TIDAK diubah, halaman sampul tetap utuh, dan nama penyusun tetap
// disebut di "Tentang buku ini" (`sumber`) — bukan diakui sebagai karya pondok. Satuan = poin PDF menurut `ukuran` halaman buku.
export function rapiHalaman(kunci, hal) {
  const b = BUKU[kunci]; if (!b || !b.rapi || !b.ukuran) return null;
  const [W, H] = b.ukuran; let potong = null; const tutup = [];
  for (const r of b.rapi) {
    if (r.hal && (hal < r.hal[0] || hal > r.hal[1])) continue;
    if (r.kecuali && r.kecuali.includes(hal)) continue;
    if (r.potong) potong = [r.potong[0] / W, r.potong[1] / H, r.potong[2] / W, r.potong[3] / H];
    for (const [x, y, w, h, c] of r.tutup || []) tutup.push([x / W, y / H, w / W, h / H, c]);
  }
  return potong || tutup.length ? { potong: potong || [0, 0, 1, 1], tutup } : null;
}
// nama singkat peran untuk label kecil
export const PERAN_PENDEK = { "Mazhab Syafi'i · dasar": "Syafi'i · dasar", "Mazhab Syafi'i · lengkap": "Syafi'i · lengkap", "Mazhab Syafi'i · syarah": "Syafi'i · syarah", "Mazhab Syafi'i · lanjutan": "Syafi'i · lanjutan", "Perbandingan 4 mazhab": "4 mazhab", "Perbandingan & dalil": "Dalil & sebab beda", "Penjelasan bergambar": "Penjelasan", "Slide & latihan lafal": "Latihan lafal", "Kartu huruf": "Kartu huruf",
  "Dalil (nazham)": "Dalil", "Langkah mengajar": "Cara mengajar", "Materi tiap jilid": "Materi jilid", "Buku Iqro'": "Buku Iqro'" };
// v6.83 Buku Iqro' jilid 1–6 (pegangan santri) — BELUM ada berkasnya; cukup ditambahkan Admin lewat "Tambah PDF" dengan judul
// "Iqro Jilid 1" … "Iqro Jilid 6" (dikenali `kunciIqro`), lalu otomatis tersambung ke materi tiap jilid di Penanaman Konsep.
for (let n = 1; n <= 6; n++) BUKU["iqro-" + n] = { menu: "iqra", urut: n / 10, judul: "Buku Iqro' Jilid " + n, peran: "Buku Iqro'", warna: "#0E7C66",
  ket: "Halaman latihan membaca jilid " + n + ".", sumber: "KH. As'ad Humam (metode Iqro')" };
export const kunciIqro = judul => { const m = /iqr[oa]'?\s*(?:jilid|jld\.?)?\s*([1-6])(?!\d)/i.exec(judul || ""); return m ? "iqro-" + m[1] : null; };
// v10.0 (permintaan pengguna 24 Des 2026: PDF bawaan menjadi ebook agar aplikasi ringan) — enam PDF ini sudah menjadi bacaan (src/ebook*.js;
// Al-Jazariyah di kitab Maktabah), jadi tidak ditampilkan lagi. Judul dipakai mengenali entri lama yang belum punya `kunci`.
export const KUNCI_JUDUL = {
  "Pengantar Ilmu Tajwid & Makharijul Huruf": "tajwid-dasar", "Dasar-Dasar Tilawah Shahihah": "tilawah", "Karakteristik Huruf Hijaiyah": "karakteristik",
  "Muqaddimah Al-Jazariyah": "jazariyah", "Tahapan Pembelajaran Metode Iqro'": "iqro-tahapan", "Penanaman Konsep Metode Iqro'": "iqro-konsep",
};
export const SUDAH_EBOOK = Object.values(KUNCI_JUDUL);
// keterangan ringan tiap ebook untuk menu; isinya di paket "ebook". n = jumlah halaman (diperiksa tools/ebook/cek.mjs)
export const EBOOK = {
  dasar: { menu: "tajwid", judul: "Pengantar Ilmu Tajwid & Makharijul Huruf", pendek: "Penjelasan", warna: "#A5713F", n: 31, ket: "Arti tajwid, lahn, isti'adzah dan basmalah, lalu tempat keluar tiap huruf dengan gambar." },
  tilawah: { menu: "tajwid", judul: "Dasar-Dasar Tilawah", pendek: "Latihan lafal", warna: "#6B4A2E", n: 17, ket: "Qiraah dan riwayat, harakat yang sempurna, lalu latihan melafalkan tiap makhraj." },
  huruf: { menu: "tajwid", judul: "Kartu Huruf Hijaiyah", pendek: "Kartu huruf", warna: "#2E8B6E", n: 30, ket: "Satu halaman per huruf: tempat keluar, cara mengucapkan, sifat, dan kesalahan yang sering terjadi." },
  mengajar: { menu: "iqra", judul: "Tahapan Mengajar Metode Iqro'", pendek: "Cara mengajar", warna: "#2F8F86", n: 5, ket: "Dua belas langkah satu pertemuan dan contoh mengajarkan qalqalah." },
  konsep: { menu: "iqra", judul: "Penanaman Konsep Iqro' Jilid 1–6", pendek: "Materi jilid", warna: "#3E7CB1", n: 15, ket: "Materi tiap jilid, cara menanamkannya, dan hafalan surah pendek pendampingnya." },
};

// 29 huruf (+ alif mad): [id, huruf, nama, bait Al-Jazariyah [awal, akhir], makhraj, halaman di ebook dasar, halaman latihan di ebook tilawah]
const HURUF_DATA = [
  ["hamzah", "ء", "Hamzah", [11, 11], "halq", "halq", "latih-halq"],
  ["alif", "ا", "Alif (huruf mad)", [10, 10], "jauf", "jauf", "latih-jauf"],
  ["ba", "ب", "Ba", [19, 19], "syafatain", "syafatan", "latih-bibir"],
  ["ta", "ت", "Ta", [16, 16], "lisan", "lisan-ujung", "latih-ujung"],
  ["tsa", "ث", "Tsa", [17, 18], "lisan", "lisan-ujung", "latih-ujung"],
  ["jim", "ج", "Jim", [13, 13], "lisan", "lisan-tengah", "latih-pangkal"],
  ["ha", "ح", "Ha (ح)", [11, 11], "halq", "halq", "latih-halq"],
  ["kha", "خ", "Kha", [12, 12], "halq", "halq", "latih-halq"],
  ["dal", "د", "Dal", [16, 16], "lisan", "lisan-ujung", "latih-ujung"],
  ["dzal", "ذ", "Dzal", [17, 18], "lisan", "lisan-ujung", "latih-ujung"],
  ["ra", "ر", "Ra", [15, 15], "lisan", "lisan-depan", "latih-lnr"],
  ["zay", "ز", "Zay", [16, 17], "lisan", "lisan-ujung", "latih-ujung"],
  ["sin", "س", "Sin", [16, 17], "lisan", "lisan-ujung", "latih-ujung"],
  ["syin", "ش", "Syin", [13, 13], "lisan", "lisan-tengah", "latih-pangkal"],
  ["shad", "ص", "Shad", [16, 17], "lisan", "lisan-ujung", "latih-ujung"],
  ["dhad", "ض", "Dhad", [13, 14], "lisan", "lisan-tengah", "latih-pangkal"],
  ["tha", "ط", "Tha (ط)", [16, 16], "lisan", "lisan-ujung", "latih-ujung"],
  ["zha", "ظ", "Zha (ظ)", [17, 18], "lisan", "lisan-ujung", "latih-ujung"],
  ["ain", "ع", "'Ain", [11, 11], "halq", "halq", "latih-halq"],
  ["ghain", "غ", "Ghain", [12, 12], "halq", "halq", "latih-halq"],
  ["fa", "ف", "Fa", [18, 18], "syafatain", "syafatan", "latih-bibir"],
  ["qaf", "ق", "Qaf", [12, 12], "lisan", "lisan-pangkal", "latih-pangkal"],
  ["kaf", "ك", "Kaf", [12, 13], "lisan", "lisan-pangkal", "latih-pangkal"],
  ["lam", "ل", "Lam", [14, 14], "lisan", "lisan-depan", "latih-lnr"],
  ["mim", "م", "Mim", [19, 19], "syafatain", "syafatan", "latih-bibir"],
  ["nun", "ن", "Nun", [15, 15], "lisan", "lisan-depan", "latih-lnr"],
  ["waw", "و", "Waw", [19, 19], "syafatain", "syafatan", "latih-bibir"],
  ["haa", "ه", "Ha' (ه)", [11, 11], "halq", "halq", "latih-halq"],
  ["ya", "ي", "Ya", [13, 13], "lisan", "lisan-tengah", "latih-pangkal"],
];
// urutan huruf hijaiyah untuk tampilan
export const HURUF = HURUF_DATA.map(([id, ar, nama, , mk]) => ({ id: "h-" + id, ar, nama, makhraj: mk }));
// v6.87 warna tiap makhraj (kotak huruf, latihan)
export const WARNA_MAKHRAJ = { jauf: "#D98A2B", halq: "#C2553F", lisan: "#2F8F86", syafatain: "#3E7CB1", khaisyum: "#8A5CC2" };

export const MAKHRAJ = {
  jauf: ["Al-Jauf", "الجوف", "Rongga mulut & tenggorokan — tempat keluar 3 huruf mad."],
  halq: ["Al-Halq", "الحلق", "Tenggorokan — 6 huruf, dari pangkal sampai ujung tenggorokan."],
  lisan: ["Al-Lisan", "اللسان", "Lidah — 18 huruf, dari pangkal sampai ujung lidah."],
  syafatain: ["Asy-Syafatain", "الشفتان", "Dua bibir — 4 huruf."],
  khaisyum: ["Al-Khaisyum", "الخيشوم", "Pangkal hidung — tempat keluar dengung (ghunnah)."],
};

// TEMA: {id, grup, judul, ar?, ket, ref, ke?: [id tema lain]}; ref = E(ebook, halaman, label) | J(bait awal, akhir, label?) | [kunci PDF unggahan, hal awal, hal akhir, label]
const E = (k, id, label) => ["eb:" + k, id, null, label], J = (a, b = a, ket) => ["jz", a, b, (ket ? ket + ", bait " : "Bait ") + (b > a ? `${a}–${b}` : a)];
export const TEMA = [
  { id: "pengantar", grup: "dasar", judul: "Pengertian & hukum tajwid", ket: "Apa itu tajwid, manfaatnya, dan mengapa wajib dipelajari.",
    ref: [E("dasar", "tajwid", "Arti, manfaat, dan hukum tajwid"), J(27, 33), E("tilawah", "asas", "Asas bacaan yang benar")] },
  { id: "qiraah", grup: "dasar", judul: "Qiraah, riwayat & sanad", ket: "Qiraah Imam 'Ashim riwayat Hafsh dan sanadnya sampai Rasulullah ﷺ.",
    ref: [E("dasar", "hafsh", "Bacaan yang kita pakai: Hafsh dari 'Ashim"), E("tilawah", "qiraah", "Qiraah: bacaan para imam"), E("tilawah", "riwayat", "Riwayat"), E("tilawah", "thariq", "Thariq"), E("tilawah", "syathibiyyah", "Syathibiyyah dan mad munfashil"), E("tilawah", "wajah", "Wajah: pilihan bacaan")] },
  { id: "lahn", grup: "dasar", judul: "Lahn (kesalahan membaca)", ket: "Kesalahan jaliy (jelas) dan khafiy (samar) ketika membaca Al-Qur'an.",
    ref: [E("dasar", "lahn", "Arti lahn"), E("dasar", "lahn-jaliy", "Lahn jaliy"), E("dasar", "lahn-khafiy", "Lahn khafiy"), E("tilawah", "salah-harakat", "Kesalahan pada harakat")] },
  { id: "tingkat", grup: "dasar", judul: "Tingkatan kecepatan membaca", ket: "Tahqiq, tadwir, dan hadr — serta hal yang perlu dijaga.", ref: [E("dasar", "tempo", "Cepat lambatnya bacaan")] },
  { id: "istiadzah", grup: "dasar", judul: "Isti'adzah & basmalah", ket: "Lafaz, hukum, dan cara menyambung atau memutus di awal & tengah surah.", ref: [E("dasar", "istiadzah", "Isti'adzah: arti, hukum, dan lafaznya"), E("dasar", "istiadzah-cara", "Dikeraskan atau dipelankan?"), E("dasar", "basmalah", "Basmalah: kapan dibaca?"), E("dasar", "basmalah-ayat", "Apakah termasuk ayat Al-Fatihah?"), E("dasar", "awal-surah", "Memulai dari awal surah"), E("dasar", "tengah-surah", "Memulai dari tengah surah"), E("dasar", "dua-surah", "Menyambung dua surah"), E("dasar", "anfal-taubah", "Dari Al-Anfal ke At-Taubah")] },
  { id: "huruf-arab", grup: "dasar", judul: "Huruf hijaiyah & abjadiyah", ket: "29 huruf hijaiyah, susunan abjad, dan beda hamzah dengan alif.",
    ref: [E("dasar", "hijaiyah", "Huruf hijaiyah dan huruf abjad"), E("tilawah", "abjad", "Urutan dan nilai huruf abjad"), E("huruf", "alif-lam", "Alif dan lam alif")] },
  { id: "harakat", grup: "dasar", judul: "Harakat & kesalahannya", ket: "Jenis harakat, kesempurnaan harakat, dan kesalahan kurang/lebih/merubah harakat.",
    ref: [E("tilawah", "harakat", "Menyempurnakan harakat"), E("tilawah", "salah-harakat", "Kesalahan pada harakat"), E("dasar", "keadaan", "Berharakat, sukun, bertasydid")] },

  { id: "makhraj", grup: "makhraj", judul: "Pengertian & pembagian makhraj", ket: "Arti makhraj, cara mengetahuinya, dan 5 makhraj utama (17 makhraj khusus).",
    ref: [E("dasar", "makhraj", "Arti makhraj"), E("dasar", "cari-makhraj", "Cara menemukan makhraj"), E("dasar", "organ", "Bagian mulut yang bekerja"), E("dasar", "gigi", "Nama-nama gigi"), E("dasar", "suara", "Bagaimana suara huruf terjadi"), E("dasar", "lima", "Lima makhraj utama"), E("dasar", "rangkuman", "Rangkuman 17 makhraj"), E("tilawah", "fariyyah", "Huruf cabang"), E("tilawah", "jumlah", "Mengapa jumlahnya berbeda-beda?"), J(9)] },
  ...Object.entries(MAKHRAJ).map(([id, [judul, ar, ket]]) => ({ id: "m-" + id, grup: "makhraj", judul, ar, ket,
    ref: ({
      jauf: [E("dasar", "jauf", "Al-Jauf: rongga mulut dan tenggorokan"), E("huruf", "mad", "Huruf mad"), E("tilawah", "latih-jauf", "Latihan huruf mad"), J(10)],
      halq: [E("dasar", "halq", "Al-Halq: tenggorokan"), E("tilawah", "latih-halq", "Latihan huruf tenggorokan"), J(11, 12)],
      lisan: [E("dasar", "lisan-pangkal", "Pangkal lidah"), E("dasar", "lisan-tengah", "Tengah dan tepi lidah"), E("dasar", "lisan-depan", "Ujung lidah dan gusi"), E("dasar", "lisan-ujung", "Ujung lidah dan gigi"),
        E("tilawah", "latih-pangkal", "Latihan pangkal dan tengah lidah"), E("tilawah", "latih-lnr", "Latihan Lam, Nun, Ra"), E("tilawah", "latih-ujung", "Latihan ujung lidah"), J(12, 18)],
      syafatain: [E("dasar", "syafatan", "Dua bibir"), E("tilawah", "latih-bibir", "Latihan huruf bibir dan dengung"), J(18, 19)],
      khaisyum: [E("dasar", "khaisyum", "Pangkal hidung"), E("tilawah", "latih-bibir", "Latihan huruf bibir dan dengung"), J(19)],
    })[id],
    ke: HURUF_DATA.filter(x => x[4] === id).map(x => "h-" + x[0]) })),

  ...HURUF_DATA.map(([id, ar, nama, j, mk, ds, lt]) => ({ id: "h-" + id, grup: "huruf", judul: "Huruf " + nama, ar, ket: "Makhraj " + MAKHRAJ[mk][0] + ": " + MAKHRAJ[mk][2].charAt(0).toLowerCase() + MAKHRAJ[mk][2].slice(1),
    ref: [id === "alif" ? E("huruf", "mad", "Kartu huruf mad") : E("huruf", id, "Kartu huruf " + nama), E("dasar", ds, "Tempat keluar huruf " + nama), E("tilawah", lt, "Latihan lafal huruf " + nama), J(j[0], j[1]),
      ...(id === "ra" ? [J(41, 43, "Hukum huruf Ra")] : []), ...(id === "lam" ? [J(44, 44, "Lam lafaz Allah")] : []), ...(id === "dhad" || id === "zha" ? [J(52, 61, "Beda Dhad dan Zha")] : []),
      ...(id === "alif" ? [E("huruf", "alif-lam", "Alif dan lam alif")] : [])],
    ke: ["m-" + mk] })),

  { id: "sifat", grup: "hukum", judul: "Sifat huruf", ket: "Jahr–hams, syiddah–rakhawah, isti'la–istifal, ithbaq, shafir, qalqalah, dan lainnya.",
    ref: [J(20, 26), E("huruf", "hamzah", "Sifat tiap huruf, mulai dari Hamzah")] },
  { id: "qalqalah", grup: "hukum", judul: "Qalqalah", ket: "Pantulan pada huruf ق ط ب ج د yang sukun.",
    ref: [J(24), E("konsep", "j4-sukun", "Jilid 4: huruf sukun dan qalqalah"), E("konsep", "j6-waqaf", "Jilid 6: berhenti pada dua sukun"), E("mengajar", "contoh-qalqalah", "Contoh mengajarkan qalqalah")] },
  { id: "tafkhim", grup: "hukum", judul: "Tafkhim & tarqiq", ket: "Kapan huruf dibaca tebal dan kapan tipis.", ref: [J(34, 40), J(45, 45, "Huruf isti'la")] },
  { id: "ra", grup: "hukum", judul: "Hukum huruf Ra'", ket: "Ra' tebal dan ra' tipis.", ref: [J(41, 43), E("huruf", "ra", "Kartu huruf Ra"), E("dasar", "lisan-depan", "Tempat keluar Lam, Nun, Ra"), E("tilawah", "latih-lnr", "Latihan Lam, Nun, Ra")] },
  { id: "jalalah", grup: "hukum", judul: "Lam lafaz Allah", ket: "Lam pada lafaz Allah dibaca tebal setelah fathah/dhammah, tipis setelah kasrah.",
    ref: [J(44), E("huruf", "lam", "Kartu huruf Lam"), E("konsep", "j5-allah", "Jilid 5: lafaz Allah")] },
  { id: "dhad-zha", grup: "hukum", judul: "Beda Dhad & Zha", ket: "Membedakan makhraj dan sifat Dhad dengan Zha, beserta lafaz-lafaznya.",
    ref: [J(52, 61), E("huruf", "dhad", "Kartu huruf Dhad"), E("huruf", "zha", "Kartu huruf Zha"), E("tilawah", "latih-ujung", "Latihan ujung lidah")] },
  { id: "mim-sukun", grup: "hukum", judul: "Gunnah & mim sukun", ket: "Nun & mim bertasydid, serta hukum mim sukun.",
    ref: [J(62, 64), E("dasar", "khaisyum", "Dengung dari pangkal hidung"), E("konsep", "j5-dengung", "Jilid 5: dengung"), E("tilawah", "latih-bibir", "Latihan huruf bibir dan dengung")] },
  { id: "nun-sukun", grup: "hukum", judul: "Nun sukun & tanwin", ket: "Izhar, idgham, iqlab, dan ikhfa'.",
    ref: [J(65, 68), E("konsep", "j5-allah", "Jilid 5: idgham tanpa dengung"), E("konsep", "j6-dengung", "Jilid 6: idgham bighunnah, iqlab, ikhfa'")] },
  { id: "mad", grup: "hukum", judul: "Mad (bacaan panjang)", ket: "Mad thabi'i sampai mad karena hamzah dan sukun.",
    ref: [J(69, 72), E("huruf", "mad", "Huruf mad"), E("konsep", "j2", "Jilid 2: bacaan panjang fathah"), E("konsep", "j5-mad", "Jilid 5: lebih dari dua harakat")] },
  { id: "waqaf", grup: "hukum", judul: "Waqaf & ibtida'", ket: "Cara berhenti dan memulai bacaan.", ref: [J(73, 78), E("konsep", "j5-waqaf", "Jilid 5: cara berhenti"), E("konsep", "j6-waqaf", "Jilid 6: berhenti yang lebih sulit")] },
  { id: "alif-lam", grup: "hukum", judul: "Alif lam (ta'rif)", ket: "Alif lam yang dibaca jelas dan yang dilebur.",
    ref: [E("huruf", "alif-lam", "Alif dan lam alif"), E("konsep", "j5-waqaf", "Jilid 5: alif lam"), E("konsep", "j5-tasydid", "Jilid 5: lam ta'rif dan tasydid")] },
  { id: "maqthu", grup: "hukum", judul: "Maqthu' & maushul", ket: "Kata yang ditulis terpisah dan bersambung di mushaf.", ref: [J(79, 93)] },
  { id: "ta-tanits", grup: "hukum", judul: "Ta' maftuhah & marbuthah", ket: "Ta' yang ditulis terbuka di mushaf.", ref: [J(94, 100)] },
  { id: "hamzah-washal", grup: "hukum", judul: "Hamzah washal", ket: "Harakat hamzah washal ketika memulai bacaan.", ref: [J(101, 103)] },

  { id: "metode", grup: "iqra", judul: "Langkah mengajar Iqro'", ket: "12 tahap: salam, Al-Fatihah, doa, muraja'ah, penanaman konsep, pemahaman, keterampilan, evaluasi, sampai doa penutup.",
    ref: [E("mengajar", "urutan", "Dua belas langkah dalam satu pertemuan"), E("mengajar", "buka", "Membuka pelajaran"), E("mengajar", "inti", "Kegiatan inti"), E("mengajar", "tutup", "Menutup pelajaran")] },
  { id: "contoh-mengajar", grup: "iqra", judul: "Contoh rencana mengajar", ket: "Penanaman, pemahaman, keterampilan, evaluasi, dan penutup — contoh jilid 4 qalqalah.",
    ref: [E("mengajar", "contoh-qalqalah", "Contoh: qalqalah di Jilid 4"), E("konsep", "j4-sukun", "Jilid 4: huruf sukun dan qalqalah"), J(24, 24, "Dalil qalqalah")], ke: ["qalqalah"] },
  { id: "j1", grup: "jilid", judul: "Jilid 1", ket: "Mengenal huruf berharakat fathah — dibaca langsung tanpa dieja.", ref: [E("konsep", "j1", "Huruf berharakat fathah"), ["iqro-1", 1, 9999, "Buku Iqro' Jilid 1"], E("konsep", "hafalan", "Hafalan surah pendamping")], ke: ["harakat", "huruf-arab"] },
  { id: "j2", grup: "jilid", judul: "Jilid 2", ket: "Mad thabi'i: fathah diikuti alif dibaca panjang satu ayunan.", ref: [E("konsep", "j2", "Bacaan panjang fathah"), ["iqro-2", 1, 9999, "Buku Iqro' Jilid 2"], E("konsep", "hafalan", "Hafalan surah pendamping")], ke: ["mad"] },
  { id: "j3", grup: "jilid", judul: "Jilid 3", ket: "Kasrah, dhammah, dan bacaan panjangnya (fathah/kasrah/dhammah berdiri).", ref: [E("konsep", "j3-kasrah", "Kasrah dan bacaan panjangnya"), E("konsep", "j3-dhammah", "Dhammah dan bacaan panjangnya"), ["iqro-3", 1, 9999, "Buku Iqro' Jilid 3"], E("konsep", "hafalan", "Hafalan surah pendamping")], ke: ["mad", "harakat"] },
  { id: "j4", grup: "jilid", judul: "Jilid 4", ket: "Tanwin, huruf lin, tawassuth, qalqalah, dan huruf sukun.", ref: [E("konsep", "j4-tanwin", "Tanwin dan huruf lin"), E("konsep", "j4-sukun", "Huruf sukun dan qalqalah"), ["iqro-4", 1, 9999, "Buku Iqro' Jilid 4"], E("konsep", "hafalan", "Hafalan surah pendamping")], ke: ["qalqalah", "contoh-mengajar"] },
  { id: "j5", grup: "jilid", judul: "Jilid 5", ket: "Waqaf, gunnah, lam ta'rif, tasydid, lafadz Allah, idgham, dan mad.", ref: [E("konsep", "j5-waqaf", "Alif lam dan cara berhenti"), E("konsep", "j5-dengung", "Dengung"), E("konsep", "j5-tasydid", "Lam ta'rif dan tasydid"), E("konsep", "j5-allah", "Lafaz Allah dan idgham tanpa dengung"), E("konsep", "j5-mad", "Bacaan panjang lebih dari dua harakat"), ["iqro-5", 1, 9999, "Buku Iqro' Jilid 5"], E("konsep", "hafalan", "Hafalan surah pendamping")], ke: ["waqaf", "mim-sukun", "jalalah", "alif-lam"] },
  { id: "j6", grup: "jilid", judul: "Jilid 6", ket: "Gunnah, iqlab, ikhfa', dua sukun, dan huruf muqaththa'ah.", ref: [E("konsep", "j6-dengung", "Idgham bighunnah, iqlab, dan ikhfa'"), E("konsep", "j6-waqaf", "Cara berhenti yang lebih sulit"), E("konsep", "j6-muqathaah", "Huruf pembuka surah"), ["iqro-6", 1, 9999, "Buku Iqro' Jilid 6"], E("konsep", "hafalan", "Hafalan surah pendamping")], ke: ["nun-sukun", "mad", "qalqalah"] },
  { id: "hafalan", grup: "iqra", judul: "Hafalan surat pendek", ket: "Pembagian hafalan surat pendek untuk tiap jilid.", ref: [E("konsep", "hafalan", "Hafalan surah pendek tiap jilid")] },
];
export const temaById = id => TEMA.find(t => t.id === id);
// nama bab tempat halaman `hal` berada (untuk label rujukan tanpa keterangan)
export function babDari(kunci, hal) { const b = (BUKU[kunci] || {}).bab || []; let x = null; for (const y of b) if (y[1] <= hal) x = y; return x ? x[0] : ""; }
export const GRUP = {
  dasar: "Dasar ilmu tajwid", makhraj: "Makharijul huruf (tempat keluar huruf)", huruf: "Huruf hijaiyah", hukum: "Sifat & hukum bacaan",
  iqra: "Mengajar Iqro'", jilid: "Materi per jilid",
};
// tema yang memuat halaman `hal` buku `kunci`, paling khusus (rentang tersempit) lebih dulu
export function temaHalaman(kunci, hal) {
  const out = [];
  for (const t of TEMA) for (const [k, a, b] of t.ref) if (k === kunci && hal >= a && hal <= b) { out.push([t, b - a]); break; }
  return out.sort((x, y) => x[1] - y[1]).map(x => x[0]);
}
// rujukan ke buku LAIN untuk halaman ini: [{tema, ref:[kunci,a,b,label]}], tanpa duplikat
export function rujukanHalaman(kunci, hal, maks = 10) {
  const seen = new Set(), out = [];
  for (const t of temaHalaman(kunci, hal)) for (const r of t.ref) {
    const [k, a] = r; if (k === kunci) continue; const kk = k + ":" + a; if (seen.has(kk)) continue; seen.add(kk); out.push({ tema: t, ref: r });
    if (out.length >= maks) return out;
  }
  return out;
}

// teks untuk dicocokkan (tanpa tanda baca & harakat latin); di berkas tanpa impor ini agar bisa dipakai modul mana pun saat dimuat
export const normal = t => (t || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ'’`ʼ\-]/g, "").replace(/\s+/g, " ").trim();
