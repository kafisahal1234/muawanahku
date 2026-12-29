// v8.33 Peta menu Fiqih — bab, masalah, dan rujukan halaman kitab asli (nomor halaman PDF = urutan halaman berkas).
// Isi ringkasan ditulis sendiri (bahasa Indonesia) dari halaman kitab yang DIBACA langsung (21 Des 2026):
// • Al-Fiqh 'ala al-Madzahib al-Arba'ah juz 1 (Al-Jaziri): halaman PDF = halaman cetak + 20.
// • Bidayatul Mujtahid (cetakan Mesir 1920, juz 1): halaman PDF = halaman cetak + 24.
// • Fathul Qarib (cetakan Al-Halabi 1343 H, 72 hal.): halaman PDF = halaman cetak.
// • Kasyifatus Saja (cetakan 1298 H): halaman PDF = cetak + 7 (s.d. PDF 128), cetak + 9 (PDF 129 dst.).
//   Halaman rinci per masalah dicari dari OCR tesseract lalu dicocokkan dengan teks halaman (21 Des 2026).
// Rujukan = [kunci kitab, halaman awal, halaman akhir?, label?]. Kalimat "Praktik di Indonesia" hanya yang ada sumbernya (tautan).
// Semua ringkasan perlu dicek ustadz fiqih pondok sebelum dijadikan pegangan.

import { TAMBAH, BARU, POKOK_BARU, ISTILAH, SINONIM } from "./fiqih_isi.js";
export { ISTILAH, SINONIM };

export const MAZHAB = [["hanafi", "Hanafi", "#2E6DA4"], ["maliki", "Maliki", "#B5762A"], ["syafii", "Syafi'i", "#0F7A4A"], ["hanbali", "Hanbali", "#8A3F5E"]];

export const KITAB_FQ = {
  "fq-kasyifah": { pendek: "Kasyifatus Saja", singkat: "Kasyifah", warna: "#0F7A4A", peran: "Syarah Safinatun Najah karya Syekh Nawawi Al-Bantani. Dasar mazhab Syafi'i: thaharah, sholat, jenazah, zakat, puasa. Cetakan Mesir 1298 H." },
  "fq-fathulqarib": { pendek: "Fathul Qarib", singkat: "F. Qarib", warna: "#2F7E6F", peran: "Syarah Matan Taqrib (Abu Syuja') karya Ibnu Qasim Al-Ghazzi. Fiqih Syafi'i lengkap dari thaharah sampai pembebasan budak. Cetakan Al-Halabi 1343 H." },
  "fq-bajuri": { pendek: "Hasyiyah Al-Bajuri", singkat: "Bajuri", warna: "#2F5E4E", peran: "Hasyiyah atas Fathul Qarib karya Syekh Ibrahim Al-Bajuri (w. 1277 H), penjelas Fathul Qarib yang paling masyhur di pesantren." },
  "fq-nihayah": { pendek: "Nihayatuz Zain", singkat: "Nihayah", warna: "#3D6B2F", peran: "Syarah Qurratul 'Ain karya Syekh Nawawi Al-Bantani. Fiqih Syafi'i lengkap dengan bahasa yang mudah. Cetakan lama Al-Halabi." },
  "fq-ianah-1": { pendek: "I'anatut Thalibin · Juz 1", singkat: "I'anah 1", warna: "#5E4A1E", peran: "Hasyiyah Fathul Mu'in karya Sayyid Bakri Syatha (w. 1310 H), matan Fathul Mu'in ikut tercetak. Fiqih Syafi'i tingkat lanjut. Cetakan Mesir 1298 H (juz 1, 2, 4)." },
  "fq-ianah-2": { pendek: "I'anatut Thalibin · Juz 2", singkat: "I'anah 2", warna: "#5E4A1E", peran: "" },
  "fq-ianah-4": { pendek: "I'anatut Thalibin · Juz 4", singkat: "I'anah 4", warna: "#5E4A1E", peran: "" },
  "fq-jaziri-1": { pendek: "Fiqih 4 Mazhab · Juz 1", singkat: "4 Mazhab juz 1", warna: "#8A5A2E", peran: "Al-Fiqh 'ala al-Madzahib al-Arba'ah karya Abdurrahman Al-Jaziri (w. 1941). Pendapat Hanafi, Maliki, Syafi'i, dan Hanbali di setiap masalah. Juz 1–4." },
  "fq-jaziri-2": { pendek: "Fiqih 4 Mazhab · Juz 2", singkat: "4 Mazhab juz 2", warna: "#8A5A2E", peran: "" },
  "fq-jaziri-3": { pendek: "Fiqih 4 Mazhab · Juz 3", singkat: "4 Mazhab juz 3", warna: "#8A5A2E", peran: "" },
  "fq-jaziri-4": { pendek: "Fiqih 4 Mazhab · Juz 4", singkat: "4 Mazhab juz 4", warna: "#8A5A2E", peran: "" },
  "fq-bidayah": { pendek: "Bidayatul Mujtahid", singkat: "Bidayah", warna: "#3A5A9A", peran: "Karya Ibnu Rusyd (w. 595 H). Menjelaskan sebab perbedaan pendapat ulama dan dalil tiap pendapat. Cetakan Mesir 1920." },
};
export const labelKitab = k => (KITAB_FQ[k] || {}).pendek || k;

// urutan bab: Safinatun Najah & Fathul Qarib (mazhab Syafi'i)
export const BAB_FQ = [
  { id: "thaharah", judul: "Thaharah", ar: "الطَّهَارَة", ket: "Air, najis, istinja', wudhu, mandi wajib, tayammum, haid dan nifas.",
    syafii: [["fq-kasyifah", 28, 64, "Thaharah · hal. 21–57"], ["fq-fathulqarib", 3, 10, "Kitab Thaharah · hal. 3–10"]],
    banding: [["fq-jaziri-1", 21, null, "Juz 1 · Kitab Thaharah"], ["fq-bidayah", 54, null, "Pembatal wudhu"]],
    pokok: [["Fardhu wudhu", [["fq-fathulqarib", 4], ["fq-kasyifah", 29], ["fq-jaziri-1", 68]]], ["Pembatal wudhu", [["fq-fathulqarib", 6], ["fq-kasyifah", 38], ["fq-jaziri-1", 91], ["fq-bidayah", 54]]],
      ["Haid", [["fq-fathulqarib", 10], ["fq-kasyifah", 64], ["fq-jaziri-1", 131], ["fq-bidayah", 69]]], ["Tayammum", [["fq-jaziri-1", 152], ["fq-bidayah", 82]]]] },
  { id: "sholat", judul: "Sholat", ar: "الصَّلَاة", ket: "Waktu, syarat, rukun, sunnah, sujud sahwi, berjamaah, Jumat, sholat musafir (qashar & jamak).",
    syafii: [["fq-kasyifah", 65, 131, "Sholat · hal. 58–122"], ["fq-fathulqarib", 11, 21, "Kitab Sholat · hal. 11–21"]],
    banding: [["fq-jaziri-1", 173, null, "Juz 1 · Kitab Sholat"], ["fq-bidayah", 105, null, "Kitab Sholat"]],
    pokok: [["Rukun sholat & Al-Fatihah", [["fq-fathulqarib", 13], ["fq-kasyifah", 72], ["fq-jaziri-1", 223], ["fq-bidayah", 135]]], ["Sunnah sholat", [["fq-fathulqarib", 14], ["fq-jaziri-1", 241], ["fq-bidayah", 145]]],
      ["Witir & qunut", [["fq-kasyifah", 96], ["fq-jaziri-1", 317], ["fq-bidayah", 144]]], ["Qashar", [["fq-fathulqarib", 17], ["fq-kasyifah", 120], ["fq-jaziri-1", 437], ["fq-bidayah", 176]]], ["Jamak", [["fq-fathulqarib", 17], ["fq-kasyifah", 118], ["fq-jaziri-1", 448], ["fq-bidayah", 180]]]] },
  { id: "jenazah", judul: "Jenazah", ar: "الجَنَائِز", ket: "Mengurus orang yang wafat: memandikan, mengafani, menyalatkan, dan menguburkan.",
    syafii: [["fq-kasyifah", 132, 141, "Jenazah · hal. 123–132"], ["fq-fathulqarib", 11, 21, "Kitab Sholat (termasuk jenazah)"]], banding: [["fq-jaziri-1", 463, null, "Juz 1 · Bab Jenazah"]] },
  { id: "zakat", judul: "Zakat", ar: "الزَّكَاة", ket: "Harta yang wajib dizakati, nishab, haul, zakat fitrah, dan penerima zakat.",
    syafii: [["fq-kasyifah", 142, 150, "Zakat · hal. 133–141"], ["fq-fathulqarib", 22, 24, "Kitab Zakat · hal. 22–24"]], banding: [["fq-jaziri-1", 542, null, "Juz 1 · Kitab Zakat"]],
    pokok: [["Zakat fitrah", [["fq-jaziri-1", 575]]]] },
  { id: "puasa", judul: "Puasa", ar: "الصِّيَام", ket: "Syarat dan rukun puasa, yang membatalkan, qadha, fidyah, dan i'tikaf.",
    syafii: [["fq-kasyifah", 151, 160, "Puasa · hal. 142–151"], ["fq-fathulqarib", 25, 26, "Kitab Puasa · hal. 25–26"]], banding: [["fq-jaziri-1", 499, null, "Juz 1 · Kitab Puasa"]] },
  { id: "haji", judul: "Haji & Umrah", ar: "الحَجّ", ket: "Syarat, rukun, wajib haji, larangan ihram, dan dam.",
    syafii: [["fq-fathulqarib", 27, 29, "Kitab Haji · hal. 27–29"]], banding: [["fq-jaziri-1", 579, null, "Juz 1 · Kitab Haji"]] },
  { id: "muamalah", judul: "Muamalah", ar: "البُيُوع", ket: "Jual beli, riba, gadai, utang piutang, sewa, wakaf, dan akad lainnya.",
    syafii: [["fq-fathulqarib", 30, 40, "Kitab Jual Beli · hal. 30–40"]], banding: [["fq-jaziri-2", 144, null, "Juz 2 · Kitab Jual Beli"]] },
  { id: "waris", judul: "Waris & Wasiat", ar: "الفَرَائِض", ket: "Ahli waris, bagian masing-masing, dan wasiat.",
    syafii: [["fq-fathulqarib", 41, 42, "Kitab Faraidh · hal. 41–42"]] },
  { id: "nikah", judul: "Nikah", ar: "النِّكَاح", ket: "Rukun nikah, wali, mahar, nafkah, talak, iddah, dan hadhanah.",
    syafii: [["fq-fathulqarib", 43, 52, "Kitab Nikah · hal. 43–52"]], banding: [["fq-jaziri-4", 1, null, "Juz 4"]] },
  { id: "jinayat", judul: "Jinayat & Hudud", ar: "الجِنَايَات", ket: "Qishash, diyat, dan hukuman had.",
    syafii: [["fq-fathulqarib", 53, 57, "Jinayat & Hudud · hal. 53–57"]] },
  { id: "makanan", judul: "Sembelihan & Makanan", ar: "الذَّبَائِح", ket: "Berburu, menyembelih, kurban, aqiqah, dan makanan halal.",
    syafii: [["fq-fathulqarib", 61, 63, "hal. 61–63"]], banding: [["fq-jaziri-1", 654, null, "Juz 1 · Kurban"]] },
  { id: "qadha", judul: "Sumpah, Peradilan & Kesaksian", ar: "الأَقْضِيَة", ket: "Sumpah dan nadzar, hakim, saksi, dan pembuktian.",
    syafii: [["fq-fathulqarib", 64, 68, "hal. 64–68"]] },
  // v8.61 adab & akhlak (isi dari bank tanya jawab)
  { id: "adabquran", judul: "Adab Al-Qur'an", ar: "آدَابُ الْقُرْآنِ", ket: "Adab membaca, menghafal, belajar, dan mengajarkan Al-Qur'an." },
  { id: "tafsir", judul: "Tafsir Juz 30", ar: "تَفْسِيْرُ جُزْءِ عَمَّ", ket: "Makna, sebab turun, dan pelajaran surah-surah pendek." },
  { id: "adabilmu", judul: "Adab Menuntut Ilmu", ar: "آدَابُ الْعِلْمِ", ket: "Niat belajar, adab kepada guru, cara belajar, dan menjaga hafalan." },
  { id: "tajwid", judul: "Tajwid", ar: "عِلْمُ التَّجْوِيْدِ", ket: "Makhraj, sifat huruf, hukum bacaan, panjang bacaan, dan cara berhenti." }, // v8.72
  { id: "aqidah", judul: "Aqidah", ar: "الْعَقِيْدَةُ", ket: "Rukun iman, sifat Allah, para rasul, malaikat, kitab, dan hari akhir." }, // v18.2
  { id: "sirah", judul: "Sirah Nabi", ar: "السِّيْرَةُ النَّبَوِيَّةُ", ket: "Kelahiran, wahyu, dakwah, hijrah, peperangan, keluarga, dan wafat Nabi." },
  { id: "ushul", judul: "Ushul Fiqih", ar: "أُصُوْلُ الْفِقْهِ", ket: "Wajib dan sunnah, perintah dan larangan, ijma', qiyas, dan ijtihad." },
  { id: "hadits", judul: "Ilmu Hadits", ar: "مُصْطَلَحُ الْحَدِيْثِ", ket: "Hadits shahih, hasan, dha'if, palsu, sanad, matan, dan perawi." },
  { id: "lughah", judul: "Nahwu & Sharaf", ar: "النَّحْوُ وَالصَّرْفُ", ket: "Kalam, i'rab, fi'il, isim, dan perubahan bentuk kata." },
  { id: "hati", judul: "Hati & Akhlak", ar: "تَزْكِيَةُ النَّفْسِ", ket: "Ikhlas, taubat, sabar, menahan marah, menjaga lisan, dan istiqamah." },
];
export const KELOMPOK_FQ = [["Ibadah", ["thaharah", "sholat", "puasa", "zakat", "haji", "jenazah"]], ["Al-Qur'an", ["adabquran", "tafsir", "tajwid"]], ["Aqidah dan sirah", ["aqidah", "sirah"]], ["Adab dan hati", ["adabilmu", "hati"]], ["Muamalah dan keluarga", ["muamalah", "nikah", "waris"]], ["Ilmu alat", ["ushul", "hadits", "lughah"]], ["Lainnya", ["makanan", "jinayat", "qadha"]]];

const J = (a, b, l) => ["fq-jaziri-1", a, b, l];
const B = (a, l) => ["fq-bidayah", a, null, l];
export const MASALAH = [
  { id: "sentuh-lawan-jenis", bab: "thaharah", sub: "Pembatal wudhu", t: "Apakah menyentuh lawan jenis membatalkan wudhu?", alias: ["bersentuhan dengan lawan jenis batal wudhu", "menyentuh istri batal wudhu", "salaman dengan lawan jenis batal wudhu", "suami istri bersentuhan saat punya wudhu", "cium istri batal wudhu", "pegang tangan perempuan batal wudhu"], beda: true,
    syafii: ["Batal. Bersentuhan kulit laki-laki dan perempuan yang bukan mahram dan sama-sama sudah dewasa, tanpa penghalang, membatalkan wudhu keduanya — walaupun tanpa syahwat.",
      "Tidak batal bila yang disentuh mahram, ada penghalang, atau yang tersentuh hanya rambut, gigi, atau kuku."],
    dalil: "QS. An-Nisa' ayat 43: «…atau kamu menyentuh perempuan…».",
    rujukSyafii: [["fq-fathulqarib", 6, null, "Pembatal wudhu · hal. 6"], ["fq-kasyifah", 38, 40, "Pembatal wudhu · hal. 31–33"]],
    mazhab: { hanafi: "Tidak batal, walaupun dengan syahwat — kecuali bersentuhan kemaluan tanpa penghalang.", maliki: "Batal bila menyentuh dengan maksud mencari kenikmatan atau merasakannya; tanpa itu tidak batal.",
      syafii: "Batal secara mutlak bila bukan mahram dan tanpa penghalang, walaupun tanpa syahwat.", hanbali: "Batal bila menyentuh dengan syahwat tanpa penghalang; tanpa syahwat tidak batal." },
    rujukBanding: [J(93, 95, "Juz 1 · hal. 73–75"), B(58, "Masalah menyentuh")],
    indo: [["NU", "Menjelaskan beda pendapat ulama; dalam mazhab Syafi'i, persentuhan kulit laki-laki dan perempuan bukan mahram membatalkan wudhu.", "https://nu.or.id/syariah/beda-pendapat-ulama-tentang-persentuhan-kulit-laki-laki-dan-perempuan-Qeu57"],
      ["Muhammadiyah", "Buku Tanya Jawab Agama jilid V memilih pendapat bahwa persentuhan kulit laki-laki dan perempuan tidak membatalkan wudhu.", "https://bantul.aisyiyah.or.id/?p=297"]],
    cari: "(sentuh|bersentuhan|jabat tangan).*(wudhu|wudu)|(wudhu|wudu).*(sentuh|bersentuhan)" },
  { id: "sentuh-kemaluan", bab: "thaharah", sub: "Pembatal wudhu", t: "Apakah menyentuh kemaluan membatalkan wudhu?", alias: ["memegang kemaluan batal wudhu", "menyentuh kemaluan anak batal wudhu", "kesentuh kemaluan saat mandi"], beda: true,
    syafii: ["Batal bila menyentuh kemaluan manusia — milik sendiri atau orang lain — dengan telapak tangan atau bagian dalam jari, tanpa penghalang.", "Tidak batal bila menyentuh dengan punggung tangan atau ada penghalang."],
    dalil: "Hadits Busrah binti Shafwan: «Siapa yang menyentuh kemaluannya, hendaklah ia berwudhu» (HR. Abu Dawud dan at-Tirmidzi).",
    rujukSyafii: [["fq-fathulqarib", 6, null, "Pembatal wudhu · hal. 6"], ["fq-kasyifah", 41, null, "Menyentuh kemaluan · hal. 34"]],
    mazhab: { hanafi: "Tidak membatalkan wudhu. Sebagian ulama Hanafi memahami perintah «hendaklah berwudhu» dalam hadits itu sebagai mencuci tangan.",
      maliki: "Membatalkan wudhu — sepakat dengan Syafi'i dan Hanbali, dengan rincian syarat tersendiri.", syafii: "Membatalkan bila dengan telapak tangan atau bagian dalam jari, tanpa penghalang.", hanbali: "Membatalkan wudhu — sepakat dengan Maliki dan Syafi'i, dengan rincian syarat tersendiri." },
    rujukBanding: [J(96, 97, "Juz 1 · hal. 76–77"), B(59, "Masalah menyentuh kemaluan")],
    indo: [["NU", "Menjelaskan menyentuh kemaluan dengan telapak tangan sebagai salah satu pembatal wudhu, baik milik sendiri maupun orang lain.", "https://nu.or.id/syariah/menyentuh-alat-kelamin-membatalkan-wudhu-Bd7jN"]],
    cari: "(kemaluan|kelamin|farji|dzakar|zakar).*(wudhu|wudu)|(wudhu|wudu).*(kemaluan|kelamin)" },
  { id: "usap-kepala", bab: "thaharah", sub: "Fardhu wudhu", t: "Berapa bagian kepala yang wajib diusap saat wudhu?", beda: true, alias: ["mengusap kepala saat wudhu", "mengusap sebagian rambut saat wudhu", "usap kepala"],
    syafii: ["Cukup mengusap sebagian kepala, walaupun sedikit, asalkan masih dalam batas kepala. Mengusap seluruh kepala hukumnya sunnah."],
    dalil: "QS. Al-Ma'idah ayat 6: «…dan usaplah kepalamu…».",
    rujukSyafii: [["fq-fathulqarib", 4, 5, "Fardhu wudhu · hal. 4–5"], ["fq-kasyifah", 29, 30, "Fardhu wudhu · hal. 22–23"]],
    mazhab: { hanafi: "Wajib mengusap seperempat kepala.", maliki: "Wajib mengusap seluruh kepala.", syafii: "Cukup sebagian kepala walaupun sedikit.", hanbali: "Wajib mengusap seluruh kepala." },
    rujukBanding: [J(68, 72, "Juz 1 · hal. 48–52")],
    cari: "(usap|mengusap|membasuh).*kepala|kepala.*wudhu" },
  { id: "lama-haid", bab: "thaharah", sub: "Haid", t: "Berapa lama paling sedikit dan paling lama haid?", beda: true, alias: ["haid paling lama berapa hari", "masa haid", "lama haid normal", "menstruasi berapa hari", "haid paling sebentar", "jarak suci antara dua haid"],
    syafii: ["Paling sedikit sehari semalam (24 jam), paling lama 15 hari 15 malam. Darah yang keluar lebih dari 15 hari adalah istihadhah."],
    rujukSyafii: [["fq-fathulqarib", 10, 11, "Haid, nifas & istihadhah · hal. 10–11"], ["fq-kasyifah", 64, 65, "Kadar haid · hal. 57–58"]],
    mazhab: { hanafi: "Paling sedikit 3 hari 3 malam, paling lama 10 hari; lebih dari itu istihadhah.",
      maliki: "Untuk urusan ibadah tidak ada batas paling sedikit — sekali keluar sudah dihitung haid. Paling lama 15 hari bagi yang baru pertama kali; yang sudah punya kebiasaan: kebiasaannya ditambah 3 hari, selama tidak melebihi 15 hari.",
      syafii: "Paling sedikit sehari semalam, paling lama 15 hari.", hanbali: "Paling sedikit sehari semalam, paling lama 15 hari (sama dengan Syafi'i)." },
    rujukBanding: [J(134, 135, "Juz 1 · hal. 114–115"), B(69, "Masa haid")],
    cari: "haid|menstruasi" },
  { id: "basmalah", bab: "sholat", sub: "Al-Fatihah", t: "Apakah basmalah wajib dibaca — dan dikeraskan — dalam Al-Fatihah?", beda: true, alias: ["bismillah dalam fatihah", "bismillah dibaca keras atau pelan", "imam tidak baca bismillah"],
    syafii: ["Basmalah adalah satu ayat dari Al-Fatihah, sehingga wajib dibaca. Hukumnya mengikuti Al-Fatihah: dikeraskan pada sholat jahr, dipelankan pada sholat sirr. Sholat tidak sah bila basmalah ditinggalkan."],
    rujukSyafii: [["fq-fathulqarib", 13, null, "Rukun sholat: Al-Fatihah · hal. 13"]],
    mazhab: { hanafi: "Sunnah dibaca pelan di awal setiap rakaat oleh imam dan orang yang sholat sendiri; bukan bagian dari Al-Fatihah.",
      maliki: "Makruh dibaca dalam sholat fardhu, pelan maupun keras — kecuali untuk keluar dari perbedaan pendapat, maka dibaca pelan. Dalam sholat sunnah boleh.",
      syafii: "Wajib, karena termasuk ayat Al-Fatihah; keras pada sholat jahr.", hanbali: "Sunnah dibaca pelan di setiap rakaat; bukan ayat Al-Fatihah." },
    rujukBanding: [J(248, null, "Juz 1 · hal. 228"), B(136, "Basmalah di awal bacaan")],
    cari: "basmalah|bismillah" },
  { id: "amin", bab: "sholat", sub: "Sunnah sholat", t: "Apakah «amin» setelah Al-Fatihah dibaca keras?", beda: true, alias: ["aamiin", "membaca amin keras", "makmum mengucapkan amin"],
    syafii: ["Sunnah membaca amin setelah Al-Fatihah bagi imam, makmum, dan orang yang sholat sendiri. Pada sholat jahr dibaca keras, pada sholat sirr dibaca pelan."],
    rujukSyafii: [["fq-fathulqarib", 15, null, "Sunnah sholat · hal. 15"], ["fq-kasyifah", 92, 93, "Saktah dalam sholat · hal. 85–86"]],
    mazhab: { hanafi: "Dibaca pelan, baik pada sholat jahr maupun sirr.", maliki: "Dianjurkan bagi orang yang sholat sendiri dan makmum; imam membacanya hanya pada sholat sirr.",
      syafii: "Keras pada sholat jahr, pelan pada sholat sirr.", hanbali: "Keras pada sholat jahr, pelan pada sholat sirr (sama dengan Syafi'i)." },
    rujukBanding: [J(242, null, "Juz 1 · hal. 222")],
    cari: "\\bamin\\b|aamiin" },
  { id: "sedekap", bab: "sholat", sub: "Sunnah sholat", t: "Di mana meletakkan tangan saat berdiri dalam sholat (sedekap)?", beda: true, alias: ["bersedekap", "posisi tangan saat sholat", "tangan di atas pusar atau di dada"],
    syafii: ["Sunnah meletakkan telapak tangan kanan di atas punggung tangan kiri, di bawah dada dan di atas pusar, agak condong ke kiri — sama bagi laki-laki dan perempuan."],
    rujukSyafii: [["fq-fathulqarib", 15, null, "Sunnah sholat · hal. 15"]],
    mazhab: { hanafi: "Laki-laki di bawah pusar (telapak kanan di atas punggung tangan kiri, kelingking dan ibu jari melingkari pergelangan); perempuan di atas dada.",
      maliki: "Meletakkan tangan kanan di atas kiri (di bawah dada, di atas pusar) dianjurkan bila diniatkan mengikuti sunnah Nabi; makruh bila diniatkan untuk bersandar.",
      syafii: "Di bawah dada, di atas pusar, condong ke kiri.", hanbali: "Laki-laki dan perempuan meletakkannya di bawah pusar." },
    rujukBanding: [J(243, null, "Juz 1 · hal. 223"), B(149, "Meletakkan tangan")],
    cari: "sedekap|bersedekap|(posisi|letak) tangan.*(salat|sholat|shalat)" },
  { id: "angkat-tangan", bab: "sholat", sub: "Sunnah sholat", t: "Kapan saja mengangkat tangan dalam sholat?", beda: true, alias: ["raf'ul yadain", "mengangkat tangan saat takbir", "angkat tangan saat ruku"],
    syafii: ["Sunnah mengangkat tangan setinggi bahu (ujung jari sejajar telinga) di empat tempat: takbiratul ihram, ruku', bangkit dari ruku', dan bangkit dari tasyahud awal."],
    rujukSyafii: [["fq-fathulqarib", 15, null, "Sunnah sholat · hal. 15"]],
    mazhab: { hanafi: "Hanya pada takbiratul ihram (juga takbir sholat Id dan qunut witir).", maliki: "Dianjurkan hanya pada takbiratul ihram setinggi bahu; selain itu makruh menurut pendapat yang paling masyhur.",
      syafii: "Takbiratul ihram, ruku', bangkit dari ruku', dan bangkit dari tasyahud awal.", hanbali: "Takbiratul ihram, ruku', dan bangkit dari ruku' — laki-laki dan perempuan." },
    rujukBanding: [J(241, 242, "Juz 1 · hal. 221–222"), B(145, "Mengangkat tangan")],
    cari: "(angkat|mengangkat) tangan.*(salat|sholat|shalat|takbir)" },
  { id: "qunut-subuh", bab: "sholat", sub: "Qunut", t: "Bagaimana hukum qunut pada sholat Subuh?", beda: true, alias: ["doa qunut", "qunut", "subuh tanpa qunut", "tidak pakai qunut sah"],
    syafii: ["Sunnah dibaca setiap Subuh pada rakaat kedua setelah bangkit dari ruku'. Termasuk sunnah ab'adh: bila ditinggalkan, dianjurkan sujud sahwi. Imam mengeraskan doa qunut dan makmum mengaminkan."],
    rujukSyafii: [["fq-fathulqarib", 14, 15, "Sunnah sholat · hal. 14–15"], ["fq-kasyifah", 96, 97, "Sunnah ab'adh · hal. 89–90"]],
    mazhab: { hanafi: "Qunut hanya pada sholat witir (sebelum ruku'). Pada Subuh tidak, kecuali saat musibah besar (nazilah), dan itu oleh imam.",
      maliki: "Dianjurkan pada sholat Subuh, dibaca pelan, lebih utama sebelum ruku'.", syafii: "Sunnah setiap Subuh setelah ruku' rakaat kedua; ditinggalkan → sujud sahwi.",
      hanbali: "Makruh di luar sholat witir, kecuali qunut nazilah. Makmum yang imamnya berqunut Subuh tetap mengikuti dan mengaminkan." },
    rujukBanding: [J(318, 320, "Juz 1 · hal. 298–300"), B(144, "Masalah qunut")],
    indo: [["NU", "Warga NU yang umumnya bermazhab Syafi'i mengamalkan qunut Subuh sebagai sunnah ab'adh; bila tertinggal dianjurkan sujud sahwi.", "https://nu.or.id/post/read/88409"],
      ["Muhammadiyah", "Majelis Tarjih memilih tidak membaca qunut Subuh karena menilai hadits-haditsnya lemah dan diperselisihkan (Himpunan Putusan Tarjih).", "https://web.suaramuhammadiyah.id/2021/05/28/mengapa-muhammadiyah-tidak-bermadzhab"]],
    cari: "qunut" },
  { id: "fatihah-makmum", bab: "sholat", sub: "Berjamaah", t: "Apakah makmum wajib membaca Al-Fatihah di belakang imam?", beda: true, alias: ["makmum baca fatihah", "baca fatihah di belakang imam", "makmum diam saat imam baca fatihah"],
    syafii: ["Wajib, pada sholat jahr maupun sirr. Kecuali makmum masbuq yang tidak sempat membacanya — bagian itu ditanggung imam."],
    rujukSyafii: [["fq-fathulqarib", 13, null, "Rukun sholat: Al-Fatihah · hal. 13"]],
    mazhab: { hanafi: "Makmum tidak membaca; membaca di belakang imam makruh tahrim, karena «bacaan imam adalah bacaan bagi makmum».",
      maliki: "Dianjurkan pada sholat sirr; makruh pada sholat jahr, kecuali untuk keluar dari perbedaan pendapat.",
      syafii: "Wajib, kecuali masbuq.", hanbali: "Dianjurkan pada sholat sirr dan saat imam diam pada sholat jahr; makruh ketika imam sedang membaca keras." },
    rujukBanding: [J(224, null, "Juz 1 · hal. 204"), B(165, "Bacaan makmum")],
    cari: "makmum.*(fatihah|membaca)|(fatihah).*makmum" },
  { id: "jarak-qashar", bab: "sholat", sub: "Sholat musafir", t: "Berapa jarak perjalanan yang membolehkan qashar?", beda: true, alias: ["jarak boleh qashar", "berapa km boleh qashar", "jarak musafir", "jarak safar"],
    syafii: ["Dua marhalah (16 farsakh) sekali jalan — menurut hitungan kitab Al-Fiqh 'ala al-Madzahib al-Arba'ah sekitar 80,6 km — dengan perjalanan yang mubah.",
      "Bila jaraknya mencapai tiga marhalah, qashar lebih utama; bila kurang, menyempurnakan rakaat lebih utama. Menempuhnya lebih cepat (mis. dengan pesawat) tetap boleh qashar."],
    rujukSyafii: [["fq-fathulqarib", 17, null, "Qashar & jamak · hal. 17"], ["fq-kasyifah", 120, null, "Syarat qashar · hal. 113"]],
    mazhab: { hanafi: "Diukur dengan waktu: perjalanan tiga hari (berjalan dari pagi sampai tergelincir matahari tiap hari dengan kecepatan sedang).",
      maliki: "16 farsakh; bila kurang sedikit (sampai 8 mil) qashar tetap sah.", syafii: "Dua marhalah (16 farsakh); kurang sedikit pun tidak boleh qashar.", hanbali: "16 farsakh; qashar lebih utama daripada menyempurnakan." },
    rujukBanding: [J(437, 439, "Juz 1 · hal. 417–419"), B(176, "Jarak qashar")],
    cari: "qashar|qasar|musafir|jamak|jama'" },
  { id: "jamak", bab: "sholat", sub: "Sholat musafir", t: "Kapan boleh menjamak sholat?", beda: true, alias: ["sholat jamak", "menggabung sholat", "jamak karena hujan", "jamak taqdim dan takhir", "jamak sholat syaratnya", "sholat dijamak kapan", "jamak karena perjalanan", "boleh jamak kalau apa"],
    syafii: ["Musafir yang perjalanannya sejauh jarak qashar boleh jamak taqdim atau ta'khir. Orang yang tidak bepergian hanya boleh jamak taqdim karena hujan, untuk sholat berjamaah di masjid yang jauh.",
      "Meninggalkan jamak lebih utama karena ulama berbeda pendapat tentang kebolehannya, kecuali bagi jamaah haji di Arafah dan Muzdalifah."],
    rujukSyafii: [["fq-fathulqarib", 17, 18, "Qashar & jamak · hal. 17–18"], ["fq-kasyifah", 118, null, "Syarat jamak taqdim · hal. 111"]],
    mazhab: { hanafi: "Tidak boleh menjamak karena uzur apa pun, kecuali bagi jamaah haji: Dzuhur-Ashar di Arafah dan Maghrib-Isya di Muzdalifah.",
      maliki: "Sebabnya: perjalanan (tidak harus sejauh jarak qashar), sakit, hujan, lumpur di malam gelap, serta di Arafah dan Muzdalifah.",
      syafii: "Safar sejauh jarak qashar; hujan (khusus jamak taqdim berjamaah di masjid).",
      hanbali: "Mubah karena safar, sakit yang memberatkan, menyusui, istihadhah, takut atas diri atau harta, dan pekerja yang sangat kesulitan; Maghrib-Isya boleh karena hujan, salju, lumpur, atau angin dingin." },
    rujukBanding: [J(448, 452, "Juz 1 · hal. 428–432"), B(180, "Masalah jamak")],
    cari: "jamak|jama' |menjamak" },
  { id: "niat-puasa", bab: "puasa", sub: "Niat", t: "Kapan niat puasa Ramadhan? Cukupkah sekali untuk sebulan?", beda: true, alias: ["niat puasa ramadhan", "lupa niat puasa malam", "niat puasa sebulan", "niat puasa sunnah pagi hari", "niat puasa sunnah siang hari", "lupa niat puasa", "niat puasa siang hari", "niat puasa sebulan penuh", "niat puasa sunnah", "niat puasa satu bulan", "niat puasa mazhab maliki", "niat ramadhan sekaligus", "taklid imam malik niat"],
    syafii: ["Niat puasa wajib dilakukan pada malam hari (sejak terbenam matahari sampai sebelum fajar) dan diulang setiap malam, karena setiap hari Ramadhan ibadah tersendiri.",
      "Puasa sunnah boleh diniatkan pada siang hari sebelum tergelincir matahari, selama belum makan dan minum."],
    rujukSyafii: [["fq-fathulqarib", 25, null, "Fardhu puasa · hal. 25"], ["fq-kasyifah", 155, null, "Niat di malam hari · hal. 146"]],
    mazhab: { hanafi: "Untuk Ramadhan, nadzar tertentu, dan puasa sunnah, niat sah sejak malam sampai sebelum tengah hari; yang lebih utama pada malam hari. Qadha dan kafarat wajib diniatkan malam hari.",
      maliki: "Niat pada malam hari; tidak sah niat di siang hari, termasuk puasa sunnah. Satu niat di awal Ramadhan cukup untuk sebulan selama puasanya tidak terputus oleh sakit atau safar.",
      syafii: "Setiap malam; puasa sunnah boleh siang hari sebelum tergelincir matahari.", hanbali: "Puasa wajib diniatkan malam hari setiap hari; puasa sunnah boleh diniatkan siang hari, bahkan setelah tergelincir matahari, selama belum makan dan minum." },
    rujukBanding: [J(502, 505, "Juz 1 · hal. 482–485")],
    cari: "niat puasa|niat.*ramadhan|niat.*ramadan" },
  { id: "zakat-fitrah-uang", bab: "zakat", sub: "Zakat fitrah", t: "Bolehkah zakat fitrah dibayar dengan uang?", beda: true, alias: ["zakat fitrah pakai uang", "bayar fitrah uang atau beras", "zakat fitri"],
    syafii: ["Wajib berupa makanan pokok yang paling umum di daerah itu, satu sha' (empat mud) per orang. Membayar dengan nilai uang tidak mencukupi."],
    rujukSyafii: [["fq-fathulqarib", 24, null, "Zakat fitrah · hal. 24"], ["fq-kasyifah", 148, null, "Kewajiban zakat fitrah · hal. 139"]],
    mazhab: { hanafi: "Boleh dibayar dengan uang seharga takarannya, bahkan lebih utama karena lebih bermanfaat bagi orang miskin.",
      maliki: "Wajib dari makanan pokok setempat — dari sembilan jenis yang disebutkan (gandum, jelai, jagung, beras, kurma, kismis, dan lainnya), satu sha' per orang.",
      syafii: "Wajib makanan pokok; uang tidak mencukupi.", hanbali: "Wajib dari makanan: gandum, jelai, kurma, kismis, atau keju kering; bila tidak ada, makanan pokok lainnya." },
    rujukBanding: [J(576, 578, "Juz 1 · hal. 556–558")],
    indo: [["NU", "LBM PBNU (2020) membolehkan zakat fitrah dengan uang seharga beras zakat, dengan mengikuti pendapat Hanafiyah; mazhab Syafi'i sendiri tidak membolehkan.", "https://nu.or.id/nasional/lbm-pbnu-tetapkan-tarif-zakat-fitrah-dengan-uang-seharga-zakat-beras-wBemv"]],
    cari: "fitrah" },
];

// v8.36: isi lengkap (jawaban singkat, vonis 4 mazhab, rincian, contoh, kutipan kitab, istilah) + masalah baru (muamalah dll.)
for (const m of MASALAH) Object.assign(m, TAMBAH[m.id] || {});
MASALAH.push(...BARU);
// v8.61 nama kelompok disamakan dengan bank tanya jawab (nama lama tetap bisa dicari)
const SUB_SAMA = { Haid: "Haid & nifas", "Fardhu wudhu": "Wudhu", "Pembatal wudhu": "Wudhu", "Al-Fatihah": "Rukun", Qunut: "Sunnah sholat", "Sholat Jumat": "Jum'at", "Sholat musafir": "Safar", "Uzur puasa": "Keringanan", Riba: "Jual beli", Khiyar: "Jual beli", "Pesanan (salam)": "Jual beli", "Utang & riba": "Utang & gadai", "Gadai (rahn)": "Utang & gadai", "Bagi hasil (qiradh)": "Kerja sama", "Sewa (ijarah)": "Sewa & upah" };
for (const m of MASALAH) if (SUB_SAMA[m.sub]) { m.alias = [...(m.alias || []), m.sub]; m.sub = SUB_SAMA[m.sub]; }
for (const b of BAB_FQ) if (POKOK_BARU[b.id]) b.pokok = [...(b.pokok || []), ...POKOK_BARU[b.id]];
// v8.61 bank tanya jawab (paket "kitab") digabung sekali setelah paketnya termuat
export function pasangBank(l) { if (!l || !l.length || masalahFq(l[0].id)) return; MASALAH.push(...l.map(m => ({ ...m, alias: m.alias ? m.alias.split("|") : [], bank: 1 }))); }
export const babFq = id => BAB_FQ.find(b => b.id === id) || null;
export const masalahFq = id => MASALAH.find(m => m.id === id) || null;
// dipakai Video Islami & Artikel Islami: judul mana yang membahas masalah apa
const _re = new Map();
export function cocokJudul(judul) {
  const t = String(judul || "");
  return MASALAH.filter(m => { if (!m.cari) return false; let r = _re.get(m.id); if (!r) { try { r = new RegExp(m.cari, "i"); } catch (e) { r = /$^/; } _re.set(m.id, r); } return r.test(t); });
}
