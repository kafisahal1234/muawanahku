// v6.82 Peta isi Buku PDF (menu Tajwid & Buku Iqra) — dibuat dengan membaca halaman tiap PDF (15 Des 2026).
// Isinya HANYA nomor halaman + judul/keterangan singkat tulisan sendiri (bukan salinan isi buku), dipakai untuk:
// Daftar Isi tiap buku, "Belajar per topik" di menu, dan rujukan silang antarbuku di layar baca
// (mis. halaman makhraj huruf Qaf → kartu huruf Qaf → slide latihan Qaf → dalilnya di Muqaddimah Al-Jazariyah bait 12).
// Buku dikenali lewat `kunci` (setelan.bukuPdf[].kunci, cadangan: judul). Halaman dihitung dari 1 (= halaman PDF).

export const BUKU = {
  "tajwid-dasar": {
    menu: "tajwid", urut: 1, judul: "Pengantar Ilmu Tajwid & Makharijul Huruf", peran: "Penjelasan bergambar", warna: "#B5835A",
    ket: "Imam Hafsh, lahn, isti'adzah–basmalah, lalu makhraj tiap huruf dengan gambar organ ucap.",
    bab: [["Muqaddimah: Imam Hafsh & sanad", 1], ["Pengertian & hukum ilmu tajwid", 3], ["Lahn (kesalahan membaca)", 5], ["Tingkatan kecepatan membaca", 10],
      ["Isti'adzah", 13], ["Basmalah", 19], ["Cara membaca isti'adzah & basmalah", 23], ["Huruf-huruf Arab", 36], ["Makharijul huruf: pengertian", 40],
      ["Organ suara & terbentuknya huruf", 42], ["Huruf mad & lin", 48], ["Al-Jauf", 50], ["Al-Halq", 52], ["Al-Lisan", 56], ["Asy-Syafatain", 86], ["Al-Khaisyum", 93], ["Rangkuman makharijul huruf", 95]],
  },
  tilawah: {
    menu: "tajwid", urut: 2, judul: "Dasar-Dasar Tilawah Shahihah", peran: "Slide & latihan lafal", warna: "#6B4A2E",
    ket: "Qiraah dan riwayat, huruf hijaiyah, lalu tiap makhraj dengan gambar dan latihan melafalkan.", sumber: "Markaz Qur'an Ibnu Al-Jazary",
    ukuran: [720, 540], rapi: [{ kecuali: [1, 15], potong: [0, 0, 720, 466] }], // pita coklat bawah (logo lembaga, nama ilustrator)
    bab: [["Qiraah, riwayah, thariq & wajh", 2], ["Asas tilawah yang benar", 22], ["Huruf hijaiyah & abjadiyah", 25], ["Makharijul huruf: pengantar", 30], ["Huruf far'iyyah", 35],
      ["Pembagian makhraj", 40], ["Al-Jauf & harakat", 44], ["Al-Halq", 59], ["Al-Lisan", 72], ["Asy-Syafatan", 108], ["Al-Khaisyum (ghunnah)", 114]],
  },
  karakteristik: {
    menu: "tajwid", urut: 3, judul: "Karakteristik Huruf Hijaiyah", peran: "Kartu huruf", warna: "#2E8B6E",
    ket: "Satu halaman per huruf: makhraj, cara mengucapkan, sifat, dan kesalahan yang sering terjadi.", sumber: "Ma'had Tahfizh Mush'ab bin 'Umair",
    ukuran: [595, 842], rapi: [{ potong: [40, 40, 555, 523.5] }], // kartu saja: kaki berisi alamat & nomor lembaga + ruang putih kosong dibuang
    bab: null, // diisi dari daftar HURUF di bawah
  },
  jazariyah: {
    menu: "tajwid", urut: 4, judul: "Muqaddimah Al-Jazariyah", peran: "Dalil (nazham)", warna: "#A66A1E",
    ket: "Nazham Imam Ibnul Jazari beserta terjemah — rujukan dalil makhraj, sifat, dan hukum bacaan.", sumber: "Nazham Imam Ibnul Jazari (w. 833 H)",
    bab: [["Muqaddimah (bait 1–8)", 2], ["Makhraj huruf (bait 9–19)", 3], ["Sifat huruf (bait 20–26)", 4], ["Tajwid (bait 27–33)", 6], ["Tarqiq (bait 34–40)", 7],
      ["Ra' (bait 41–43)", 8], ["Lam & isti'la (bait 44–51)", 8], ["Dhad & Zha (bait 52–61)", 10], ["Nun & mim bertasydid, mim sukun (bait 62–64)", 11],
      ["Nun sukun & tanwin (bait 65–68)", 12], ["Mad & qashr (bait 69–72)", 12], ["Waqaf & ibtida' (bait 73–78)", 13], ["Maqthu' & maushul (bait 79–93)", 14], ["Ta' ta'nits (bait 94–100)", 16], ["Hamzah washal & waqaf (bait 101–105)", 18], ["Penutup (bait 106–109)", 19]],
  },
  "iqro-tahapan": {
    menu: "iqra", urut: 1, judul: "Tahapan Pembelajaran Metode Iqro'", peran: "Langkah mengajar", warna: "#2F8F86",
    ket: "12 langkah mengajar Iqro' di kelas dan contoh rencana mengajar jilid 4 (qalqalah).", sumber: "LPQ Al-Bir Boneoge",
    ukuran: [1440, 810], rapi: [{ hal: [2, 5], tutup: [[15, 17, 172, 81, "#fff"]] }, { hal: [2, 2], tutup: [[1170, 0, 256, 17, "#BFDDD2"], [1170, 17, 256, 27, "#fff"]] }], // logo & nama lembaga di kop
    bab: [["12 tahapan mengajar", 2], ["Contoh: jilid 4 materi qalqalah", 4], ["Tanya jawab", 6]],
  },
  "iqro-konsep": {
    menu: "iqra", urut: 2, judul: "Penanaman Konsep Metode Iqro'", peran: "Materi tiap jilid", warna: "#3E7CB1",
    ket: "Materi dan cara menanamkan konsep tiap jilid (1–6) dengan contoh halaman, plus pembagian hafalan surat pendek.", sumber: "LPQ Al-Bir Boneoge",
    ukuran: [768, 576], rapi: [{ hal: [2, 48], tutup: [[10, 11, 96, 53, "#fff"]] }], // logo & nama lembaga di kop
    bab: [["Jilid 1: fathah", 2], ["Jilid 2: mad thabi'i", 5], ["Jilid 3: kasrah, dhammah & mad", 8], ["Jilid 4: tanwin, lin, qalqalah, sukun", 16],
      ["Jilid 5: waqaf, gunnah, lafadz Allah, mad", 22], ["Jilid 6: gunnah, iqlab, ikhfa', muqaththa'ah", 38], ["Hafalan surat pendek per jilid", 47]],
  },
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
// cadangan bila entri lama belum punya `kunci`
export const KUNCI_JUDUL = {
  "Pengantar Ilmu Tajwid & Makharijul Huruf": "tajwid-dasar", "Dasar-Dasar Tilawah Shahihah": "tilawah", "Karakteristik Huruf Hijaiyah": "karakteristik",
  "Muqaddimah Al-Jazariyah": "jazariyah", "Tahapan Pembelajaran Metode Iqro'": "iqro-tahapan", "Penanaman Konsep Metode Iqro'": "iqro-konsep",
};

// 29 huruf (+ alif mad): [id, huruf, nama, kartu (hal. Karakteristik), hal. Pengantar Tajwid [a,b], slide Tilawah [a,b], [hal. Jazariyah, label bait], makhraj]
const HURUF_DATA = [
  ["hamzah", "ء", "Hamzah", 1, [53, 53], [63, 65], [3, "Bait 11"], "halq"],
  ["alif", "ا", "Alif (huruf mad)", 28, [48, 50], [45, 48], [3, "Bait 10"], "jauf"],
  ["ba", "ب", "Ba", 2, [90, 90], [111, 113], [4, "Bait 19"], "syafatain"],
  ["ta", "ت", "Ta", 3, [75, 75], [102, 103], [4, "Bait 16"], "lisan"],
  ["tsa", "ث", "Tsa", 4, [84, 84], [106, 107], [4, "Bait 17–18"], "lisan"],
  ["jim", "ج", "Jim", 5, [59, 59], [85, 87], [3, "Bait 13"], "lisan"],
  ["ha", "ح", "Ha (ح)", 6, [53, 54], [66, 67], [3, "Bait 11"], "halq"],
  ["kha", "خ", "Kha", 7, [55, 55], [68, 71], [3, "Bait 12"], "halq"],
  ["dal", "د", "Dal", 8, [76, 76], [102, 103], [4, "Bait 16"], "lisan"],
  ["dzal", "ذ", "Dzal", 9, [83, 83], [106, 107], [4, "Bait 17–18"], "lisan"],
  ["ra", "ر", "Ra", 10, [70, 72], [97, 101], [4, "Bait 15"], "lisan"],
  ["zay", "ز", "Zay", 11, [79, 79], [104, 105], [4, "Bait 16–17"], "lisan"],
  ["sin", "س", "Sin", 12, [80, 80], [104, 105], [4, "Bait 16–17"], "lisan"],
  ["syin", "ش", "Syin", 13, [60, 60], [80, 82], [3, "Bait 13"], "lisan"],
  ["shad", "ص", "Shad", 14, [78, 78], [104, 105], [4, "Bait 16–17"], "lisan"],
  ["dhad", "ض", "Dhad", 15, [63, 64], [88, 90], [3, "Bait 13–14"], "lisan"],
  ["tha", "ط", "Tha (ط)", 16, [74, 74], [102, 103], [4, "Bait 16"], "lisan"],
  ["zha", "ظ", "Zha (ظ)", null, [82, 82], [106, 107], [4, "Bait 17–18"], "lisan"],
  ["ain", "ع", "'Ain", 17, [53, 54], [66, 67], [3, "Bait 11"], "halq"],
  ["ghain", "غ", "Ghain", 18, [55, 55], [68, 71], [3, "Bait 12"], "halq"],
  ["fa", "ف", "Fa", 19, [86, 87], [109, 110], [4, "Bait 18"], "syafatain"],
  ["qaf", "ق", "Qaf", 20, [56, 56], [74, 76], [3, "Bait 12"], "lisan"],
  ["kaf", "ك", "Kaf", 21, [57, 57], [77, 79], [3, "Bait 12–13"], "lisan"],
  ["lam", "ل", "Lam", 22, [65, 67], [91, 94], [4, "Bait 14"], "lisan"],
  ["mim", "م", "Mim", 23, [91, 92], [111, 113], [4, "Bait 19"], "syafatain"],
  ["nun", "ن", "Nun", 24, [68, 69], [95, 96], [4, "Bait 15"], "lisan"],
  ["waw", "و", "Waw", 25, [88, 89], [111, 113], [4, "Bait 19"], "syafatain"],
  ["haa", "ه", "Ha' (ه)", 26, [53, 53], [63, 65], [3, "Bait 11"], "halq"],
  ["ya", "ي", "Ya", 27, [61, 61], [83, 84], [3, "Bait 13"], "lisan"],
];
// urutan huruf hijaiyah untuk tampilan
export const HURUF = HURUF_DATA.map(([id, ar, nama, k, h, t, j, mk]) => ({ id: "h-" + id, ar, nama, kartu: k, makhraj: mk }));
// v6.87 warna tiap makhraj (kotak huruf, latihan)
export const WARNA_MAKHRAJ = { jauf: "#D98A2B", halq: "#C2553F", lisan: "#2F8F86", syafatain: "#3E7CB1", khaisyum: "#8A5CC2" };
BUKU.karakteristik.bab = [...HURUF_DATA.filter(x => x[3]).sort((a, b) => a[3] - b[3]).map(x => [`${x[2]} ${x[1]}`, x[3]]), ["Hubungan alif & lam alif", 29]];

export const MAKHRAJ = {
  jauf: ["Al-Jauf", "الجوف", "Rongga mulut & tenggorokan — tempat keluar 3 huruf mad."],
  halq: ["Al-Halq", "الحلق", "Tenggorokan — 6 huruf, dari pangkal sampai ujung tenggorokan."],
  lisan: ["Al-Lisan", "اللسان", "Lidah — 18 huruf, dari pangkal sampai ujung lidah."],
  syafatain: ["Asy-Syafatain", "الشفتان", "Dua bibir — 4 huruf."],
  khaisyum: ["Al-Khaisyum", "الخيشوم", "Pangkal hidung — tempat keluar dengung (ghunnah)."],
};

// TEMA: {id, grup, judul, ar?, ket, ref: [[kunci, hal awal, hal akhir, label?]], ke?: [id tema lain]}
export const TEMA = [
  { id: "pengantar", grup: "dasar", judul: "Pengertian & hukum tajwid", ket: "Apa itu tajwid, manfaatnya, dan mengapa wajib dipelajari.",
    ref: [["tajwid-dasar", 3, 4], ["jazariyah", 6, 7, "Bait 27–33"], ["tilawah", 24, 24]] },
  { id: "qiraah", grup: "dasar", judul: "Qiraah, riwayat & sanad", ket: "Qiraah Imam 'Ashim riwayat Hafsh dan sanadnya sampai Rasulullah ﷺ.",
    ref: [["tajwid-dasar", 1, 2], ["tilawah", 2, 23]] },
  { id: "lahn", grup: "dasar", judul: "Lahn (kesalahan membaca)", ket: "Kesalahan jaliy (jelas) dan khafiy (samar) ketika membaca Al-Qur'an.",
    ref: [["tajwid-dasar", 5, 9], ["tilawah", 54, 58]] },
  { id: "tingkat", grup: "dasar", judul: "Tingkatan kecepatan membaca", ket: "Tahqiq, tadwir, dan hadr — serta hal yang perlu dijaga.", ref: [["tajwid-dasar", 10, 12]] },
  { id: "istiadzah", grup: "dasar", judul: "Isti'adzah & basmalah", ket: "Lafaz, hukum, dan cara menyambung atau memutus di awal & tengah surah.", ref: [["tajwid-dasar", 13, 35]] },
  { id: "huruf-arab", grup: "dasar", judul: "Huruf hijaiyah & abjadiyah", ket: "29 huruf hijaiyah, susunan abjad, dan beda hamzah dengan alif.",
    ref: [["tajwid-dasar", 36, 39], ["tilawah", 25, 29], ["karakteristik", 29, 29, "Alif & lam alif"]] },
  { id: "harakat", grup: "dasar", judul: "Harakat & kesalahannya", ket: "Jenis harakat, kesempurnaan harakat, dan kesalahan kurang/lebih/merubah harakat.",
    ref: [["tilawah", 49, 57], ["tajwid-dasar", 38, 38], ["tajwid-dasar", 47, 47]] },

  { id: "makhraj", grup: "makhraj", judul: "Pengertian & pembagian makhraj", ket: "Arti makhraj, cara mengetahuinya, dan 5 makhraj utama (17 makhraj khusus).",
    ref: [["tajwid-dasar", 40, 49], ["tajwid-dasar", 95, 95, "Rangkuman"], ["tilawah", 30, 43], ["jazariyah", 3, 3, "Bait 9"]] },
  ...Object.entries(MAKHRAJ).map(([id, [judul, ar, ket]]) => ({ id: "m-" + id, grup: "makhraj", judul, ar, ket,
    ref: ({
      jauf: [["tajwid-dasar", 50, 51], ["tajwid-dasar", 96, 96, "Rangkuman"], ["tilawah", 44, 48], ["jazariyah", 3, 3, "Bait 10"], ["karakteristik", 28, 28, "Huruf mad"]],
      halq: [["tajwid-dasar", 52, 55], ["tajwid-dasar", 97, 97, "Rangkuman"], ["tilawah", 59, 71], ["jazariyah", 3, 3, "Bait 11–12"]],
      lisan: [["tajwid-dasar", 56, 85], ["tajwid-dasar", 98, 98, "Rangkuman"], ["tilawah", 72, 107], ["jazariyah", 3, 4, "Bait 12–18"]],
      syafatain: [["tajwid-dasar", 86, 92], ["tajwid-dasar", 99, 99, "Rangkuman"], ["tilawah", 108, 113], ["jazariyah", 4, 4, "Bait 18–19"]],
      khaisyum: [["tajwid-dasar", 93, 94], ["tajwid-dasar", 100, 100, "Rangkuman"], ["tilawah", 114, 114], ["jazariyah", 4, 4, "Bait 19"]],
    })[id],
    ke: HURUF_DATA.filter(x => x[7] === id).map(x => "h-" + x[0]) })),

  ...HURUF_DATA.map(([id, ar, nama, k, h, t, j, mk]) => ({ id: "h-" + id, grup: "huruf", judul: "Huruf " + nama, ar, ket: "Makhraj " + MAKHRAJ[mk][0] + ": " + MAKHRAJ[mk][2].charAt(0).toLowerCase() + MAKHRAJ[mk][2].slice(1),
    ref: [...(k ? [["karakteristik", k, k, "Kartu huruf " + nama]] : []), ["tajwid-dasar", h[0], h[1], "Makhraj huruf " + nama], ["tilawah", t[0], t[1], "Latihan lafal huruf " + nama], ["jazariyah", j[0], j[0], j[1]],
      ...(id === "ra" ? [["jazariyah", 8, 8, "Bab huruf Ra' (bait 41–43)"]] : []), ...(id === "lam" ? [["jazariyah", 8, 8, "Bab lam lafaz Allah (bait 44)"]] : []),
      ...(id === "dhad" || id === "zha" ? [["jazariyah", 10, 11, "Bab Dhad & Zha (bait 52–61)"]] : [])],
    ke: ["m-" + mk] })),

  { id: "sifat", grup: "hukum", judul: "Sifat huruf", ket: "Jahr–hams, syiddah–rakhawah, isti'la–istifal, ithbaq, shafir, qalqalah, dan lainnya.",
    ref: [["jazariyah", 4, 5, "Bait 20–26"], ["karakteristik", 1, 1, "Contoh: bagian Karakteristik tiap kartu"], ["tilawah", 30, 30]] },
  { id: "qalqalah", grup: "hukum", judul: "Qalqalah", ket: "Pantulan pada huruf ق ط ب ج د yang sukun.",
    ref: [["jazariyah", 5, 5, "Bait 24"], ["iqro-konsep", 19, 19, "Jilid 4: praktek qalqalah"], ["iqro-konsep", 45, 45, "Jilid 6: dua sukun"], ["iqro-tahapan", 4, 5, "Contoh mengajar qalqalah"]] },
  { id: "tafkhim", grup: "hukum", judul: "Tafkhim & tarqiq", ket: "Kapan huruf dibaca tebal dan kapan tipis.", ref: [["jazariyah", 7, 8, "Bait 34–40"], ["jazariyah", 8, 8, "Bait 45 (huruf isti'la)"]] },
  { id: "ra", grup: "hukum", judul: "Hukum huruf Ra'", ket: "Ra' tebal dan ra' tipis.", ref: [["jazariyah", 8, 8, "Bait 41–43"], ["tajwid-dasar", 72, 72], ["tilawah", 100, 100], ["karakteristik", 10, 10, "Kartu huruf Ra"]] },
  { id: "jalalah", grup: "hukum", judul: "Lam lafaz Allah", ket: "Lam pada lafaz Allah dibaca tebal setelah fathah/dhammah, tipis setelah kasrah.",
    ref: [["jazariyah", 8, 8, "Bait 44"], ["tajwid-dasar", 67, 67], ["tilawah", 93, 93], ["iqro-konsep", 33, 34, "Jilid 5: lafadz Allah"]] },
  { id: "dhad-zha", grup: "hukum", judul: "Beda Dhad & Zha", ket: "Membedakan makhraj dan sifat Dhad dengan Zha, beserta lafaz-lafaznya.",
    ref: [["jazariyah", 10, 11, "Bait 52–61"], ["karakteristik", 15, 15, "Kartu huruf Dhad"], ["tilawah", 88, 90], ["tilawah", 106, 107]] },
  { id: "mim-sukun", grup: "hukum", judul: "Gunnah & mim sukun", ket: "Nun & mim bertasydid, serta hukum mim sukun.",
    ref: [["jazariyah", 11, 11, "Bait 62–64"], ["iqro-konsep", 28, 29, "Jilid 5: gunnah"], ["iqro-konsep", 32, 32, "Jilid 5: mim sukun bertemu ba"], ["tajwid-dasar", 93, 93], ["tilawah", 114, 114]] },
  { id: "nun-sukun", grup: "hukum", judul: "Nun sukun & tanwin", ket: "Izhar, idgham, iqlab, dan ikhfa'.",
    ref: [["jazariyah", 12, 12, "Bait 65–68"], ["iqro-konsep", 35, 36, "Jilid 5: idgham tanpa gunnah"], ["iqro-konsep", 38, 41, "Jilid 6: idgham, iqlab, ikhfa'"]] },
  { id: "mad", grup: "hukum", judul: "Mad (bacaan panjang)", ket: "Mad thabi'i sampai mad karena hamzah dan sukun.",
    ref: [["jazariyah", 12, 12, "Bait 69–72"], ["iqro-konsep", 5, 7, "Jilid 2: mad thabi'i"], ["iqro-konsep", 37, 37, "Jilid 5: mad"], ["iqro-konsep", 43, 43, "Jilid 6: mad"],
      ["tajwid-dasar", 48, 48, "Huruf mad & lin"], ["karakteristik", 28, 28, "Kartu huruf mad"]] },
  { id: "waqaf", grup: "hukum", judul: "Waqaf & ibtida'", ket: "Cara berhenti dan memulai bacaan.", ref: [["jazariyah", 13, 13, "Bait 73–78"], ["iqro-konsep", 23, 27, "Jilid 5: waqaf"]] },
  { id: "alif-lam", grup: "hukum", judul: "Alif lam (ta'rif)", ket: "Alif lam yang dibaca jelas dan yang dilebur.",
    ref: [["karakteristik", 29, 29, "Alif & lam alif"], ["iqro-konsep", 22, 22, "Jilid 5: alif lam"], ["iqro-konsep", 30, 30, "Jilid 5: lam ta'rif"]] },
  { id: "maqthu", grup: "hukum", judul: "Maqthu' & maushul", ket: "Kata yang ditulis terpisah dan bersambung di mushaf.", ref: [["jazariyah", 14, 15, "Bait 79–93"]] },
  { id: "ta-tanits", grup: "hukum", judul: "Ta' maftuhah & marbuthah", ket: "Ta' yang ditulis terbuka di mushaf.", ref: [["jazariyah", 16, 17, "Bait 94–100"]] },
  { id: "hamzah-washal", grup: "hukum", judul: "Hamzah washal", ket: "Harakat hamzah washal ketika memulai bacaan.", ref: [["jazariyah", 18, 18, "Bait 101–103"]] },

  { id: "metode", grup: "iqra", judul: "Langkah mengajar Iqro'", ket: "12 tahap: salam, Al-Fatihah, doa, muraja'ah, penanaman konsep, pemahaman, keterampilan, evaluasi, sampai doa penutup.",
    ref: [["iqro-tahapan", 2, 3]] },
  { id: "contoh-mengajar", grup: "iqra", judul: "Contoh rencana mengajar", ket: "Penanaman, pemahaman, keterampilan, evaluasi, dan penutup — contoh jilid 4 qalqalah.",
    ref: [["iqro-tahapan", 4, 5], ["iqro-konsep", 19, 19, "Jilid 4: praktek qalqalah"], ["jazariyah", 5, 5, "Dalil qalqalah: bait 24"]], ke: ["qalqalah"] },
  { id: "j1", grup: "jilid", judul: "Jilid 1", ket: "Mengenal huruf berharakat fathah — dibaca langsung tanpa dieja.", ref: [["iqro-konsep", 2, 4], ["iqro-1", 1, 9999, "Buku Iqro' Jilid 1"], ["iqro-konsep", 47, 47, "Hafalan surat jilid 1–3"]], ke: ["harakat", "huruf-arab"] },
  { id: "j2", grup: "jilid", judul: "Jilid 2", ket: "Mad thabi'i: fathah diikuti alif dibaca panjang satu ayunan.", ref: [["iqro-konsep", 5, 7], ["iqro-2", 1, 9999, "Buku Iqro' Jilid 2"], ["iqro-konsep", 47, 47, "Hafalan surat jilid 1–3"]], ke: ["mad"] },
  { id: "j3", grup: "jilid", judul: "Jilid 3", ket: "Kasrah, dhammah, dan bacaan panjangnya (fathah/kasrah/dhammah berdiri).", ref: [["iqro-konsep", 8, 15], ["iqro-3", 1, 9999, "Buku Iqro' Jilid 3"], ["iqro-konsep", 47, 47, "Hafalan surat jilid 1–3"]], ke: ["mad", "harakat"] },
  { id: "j4", grup: "jilid", judul: "Jilid 4", ket: "Tanwin, huruf lin, tawassuth, qalqalah, dan huruf sukun.", ref: [["iqro-konsep", 16, 21], ["iqro-4", 1, 9999, "Buku Iqro' Jilid 4"], ["iqro-konsep", 48, 48, "Hafalan surat jilid 4–6"]], ke: ["qalqalah", "contoh-mengajar"] },
  { id: "j5", grup: "jilid", judul: "Jilid 5", ket: "Waqaf, gunnah, lam ta'rif, tasydid, lafadz Allah, idgham, dan mad.", ref: [["iqro-konsep", 22, 37], ["iqro-5", 1, 9999, "Buku Iqro' Jilid 5"], ["iqro-konsep", 48, 48, "Hafalan surat jilid 4–6"]], ke: ["waqaf", "mim-sukun", "jalalah", "alif-lam"] },
  { id: "j6", grup: "jilid", judul: "Jilid 6", ket: "Gunnah, iqlab, ikhfa', dua sukun, dan huruf muqaththa'ah.", ref: [["iqro-konsep", 38, 46], ["iqro-6", 1, 9999, "Buku Iqro' Jilid 6"], ["iqro-konsep", 48, 48, "Hafalan surat jilid 4–6"]], ke: ["nun-sukun", "mad", "qalqalah"] },
  { id: "hafalan", grup: "iqra", judul: "Hafalan surat pendek", ket: "Pembagian hafalan surat pendek untuk tiap jilid.", ref: [["iqro-konsep", 47, 48]] },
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
