// v8.45 Maktabah — katalog kitab pondok (permintaan pengguna 21 Des 2026: perpustakaan kitab seperti Mujadid Turats, tetapi isi
// disusun sendiri dan saling tersinkron dengan menu Fiqih, Tajwid, Al-Qur'an, Dzikir & Doa).
// status: "lengkap" = teks + terjemah siap dibaca di pembaca Maktabah; "bertahap" = sebagian bab sudah ada; "segera" = sedang
// disusun (teks dari cetakan lama bebas hak cipta / Wikisource, terjemah & harakat disusun tim); "rujukan" = foto halaman cetakan
// asli (menu buku PDF, hanya akun pondok); "aplikasi" = sudah ada sebagai menu lain di aplikasi (dibuka di sana).
// src: "paket" (paket kitab: safinah, jazariyah) | "arbain" (data Dzikir & Doa) | "pdf" (kunci buku_peta) | "layar" (menu lain).
export const FAN = [
  { id: "fiqih", j: "Fiqih", ar: "الفقه", w: "#2F7E6F", ket: "Hukum ibadah dan muamalah mazhab Syafi'i" },
  { id: "tajwid", j: "Tajwid", ar: "التجويد", w: "#8A5A1E", ket: "Cara membaca Al-Qur'an dengan benar" },
  { id: "hadits", j: "Hadits", ar: "الحديث", w: "#3E6FA8", ket: "Sabda dan teladan Rasulullah ﷺ" },
  { id: "tafsir", j: "Tafsir", ar: "التفسير", w: "#1F7A8C", ket: "Penjelasan makna ayat Al-Qur'an" },
  { id: "tasawuf", j: "Akhlak & Tasawuf", ar: "التصوف", w: "#6B4E9B", ket: "Penyucian hati dan akhlak mulia" },
  { id: "adab", j: "Adab Menuntut Ilmu", ar: "الأدب", w: "#B5651D", ket: "Adab santri, guru, dan ilmu" },
];
export const fanById = id => FAN.find(f => f.id === id) || FAN[0];

const P = (nama, ar, wafat, asal, bio) => ({ nama, ar, wafat, asal, bio });
// biografi singkat: hanya keterangan yang masyhur dalam kitab-kitab tarajim; tahun yang diperselisihkan disebut demikian
export const PENGARANG = {
  sumair: P("Syekh Salim bin Abdullah bin Sumair Al-Hadhrami", "سالم بن عبد الله بن سمير الحضرمي", "1271 H", "Hadhramaut, Yaman",
    "Faqih mazhab Syafi'i dari Hadhramaut. Banyak berdakwah dan mengajar di Nusantara dan wafat di Batavia (Jakarta). Karyanya, Safinatun Najah, menjadi kitab fiqih pertama yang dipelajari santri di Indonesia."),
  jazari: P("Imam Muhammad bin Muhammad Ibnul Jazari", "محمد بن محمد ابن الجزري", "833 H", "Damaskus, Syam",
    "Imam ahli qira'at terbesar pada zamannya (lahir 751 H). Karyanya antara lain An-Nasyr fil Qira'at Al-'Asyr dan Thayyibatun Nasyr. Wafat di Syiraz."),
  abusyuja: P("Imam Ahmad bin Al-Husain Abu Syuja' Al-Ashfahani", "أحمد بن الحسين أبو شجاع الأصفهاني", "593 H (ada perbedaan riwayat)", "Ashfahan, Persia",
    "Faqih mazhab Syafi'i dan qadhi. Diriwayatkan menghabiskan akhir hayatnya melayani Masjid Nabawi di Madinah. Matannya (Al-Ghayah wat Taqrib) termasuk matan Syafi'i yang paling banyak disyarah."),
  ghazzi: P("Syekh Syamsuddin Muhammad bin Qasim Al-Ghazzi", "شمس الدين محمد بن قاسم الغزي", "918 H", "Gaza, Palestina",
    "Faqih mazhab Syafi'i (lahir 859 H) yang mengajar di Kairo. Dikenal dengan syarahnya atas Matan Abi Syuja', Fathul Qarib Al-Mujib."),
  nawawibanten: P("Syekh Muhammad Nawawi bin Umar Al-Bantani", "محمد نووي بن عمر الجاوي البنتني", "1314 H / 1897 M", "Tanara, Serang, Banten",
    "Ulama Nusantara (lahir 1230 H / 1813 M) yang mengajar di Masjidil Haram dan dijuluki Sayyid 'Ulama Al-Hijaz. Menulis puluhan kitab fiqih, tafsir, dan tasawuf yang masih dipelajari di pesantren."),
  zarnuji: P("Syekh Burhanuddin Az-Zarnuji", "برهان الدين الزرنوجي", "abad ke-6/7 H (tahunnya diperselisihkan)", "Zarnuj, Asia Tengah",
    "Ulama mazhab Hanafi. Kitabnya, Ta'limul Muta'allim, berisi adab menuntut ilmu dan menjadi pegangan pesantren selama berabad-abad."),
  nawawi: P("Imam Yahya bin Syaraf An-Nawawi", "يحيى بن شرف النووي", "676 H", "Nawa, Syam",
    "Imam mazhab Syafi'i dan ahli hadits (lahir 631 H). Karyanya antara lain Al-Majmu', Riyadhus Shalihin, Al-Adzkar, dan Al-Arba'in An-Nawawiyah."),
  ibnuhajar: P("Al-Hafizh Ahmad bin Ali Ibnu Hajar Al-Asqalani", "أحمد بن علي ابن حجر العسقلاني", "852 H", "Kairo, Mesir",
    "Ahli hadits terkemuka (lahir 773 H), penulis Fathul Bari syarah Shahih Al-Bukhari. Bulughul Maram adalah himpunan hadits dalil hukum karyanya."),
  jalalain: P("Jalaluddin Al-Mahalli & Jalaluddin As-Suyuthi", "جلال الدين المحلي وجلال الدين السيوطي", "864 H & 911 H", "Kairo, Mesir",
    "Al-Mahalli (791–864 H) menafsirkan surah Al-Kahfi sampai An-Nas dan Al-Fatihah. Muridnya, As-Suyuthi (849–911 H), melengkapi tafsir Al-Baqarah sampai Al-Isra'. Karena itu dinamai Tafsir Jalalain (dua Jalaluddin)."),
  ghazali: P("Imam Abu Hamid Muhammad bin Muhammad Al-Ghazali", "أبو حامد محمد بن محمد الغزالي", "505 H", "Thus, Khurasan",
    "Bergelar Hujjatul Islam (lahir 450 H), faqih Syafi'i dan ahli tasawuf. Ihya' Ulumiddin adalah karya terbesarnya, terdiri dari empat bagian: ibadah, adat kebiasaan, hal yang membinasakan, dan hal yang menyelamatkan."),
  bajuri: P("Syekh Ibrahim bin Muhammad Al-Bajuri", "إبراهيم بن محمد الباجوري", "1277 H", "Bajur, Mesir",
    "Syaikhul Azhar (lahir 1198 H). Hasyiyahnya atas Fathul Qarib menjadi rujukan utama fiqih Syafi'i di pesantren."),
  syatha: P("Sayyid Abu Bakar Utsman bin Muhammad Syatha Ad-Dimyathi", "أبو بكر عثمان بن محمد شطا الدمياطي", "1310 H", "Makkah",
    "Ulama Syafi'i di Makkah. I'anatut Thalibin adalah hasyiyahnya atas Fathul Mu'in karya Zainuddin Al-Malibari."),
  jaziri: P("Syekh Abdurrahman bin Muhammad 'Iwadh Al-Jaziri", "عبد الرحمن بن محمد عوض الجزيري", "1360 H", "Mesir",
    "Ulama Al-Azhar (lahir 1299 H). Kitabnya menghimpun pendapat empat mazhab dalam satu susunan bab."),
  ibnurusyd: P("Abul Walid Muhammad bin Ahmad Ibnu Rusyd Al-Hafid", "أبو الوليد محمد بن أحمد ابن رشد الحفيد", "595 H", "Cordoba, Andalusia",
    "Faqih mazhab Maliki dan qadhi (lahir 520 H). Bidayatul Mujtahid menjelaskan sebab-sebab perbedaan pendapat para fuqaha."),
  kemenag: P("Lajnah Pentashihan Mushaf Al-Qur'an (LPMQ), Kementerian Agama RI", "لجنة تصحيح المصحف", "", "Jakarta",
    "Lembaga resmi Kemenag yang menyusun Mushaf Standar Indonesia, Terjemah Al-Qur'an Edisi Penyempurnaan 2019, serta Tafsir Tahlili dan Tafsir Wajiz."),
};

// w = warna sampul; susun = bab yang sudah jadi / rencana; link = menu terkait (sinkron)
export const KITAB = [
  { k: "safinah", jl: "Safinatun Najah fima Yajibu 'ala Al-'Abdi li Maulah", jlAr: "سفينة النجا فيما يجب على العبد لمولاه", hub: "Matan. Disyarah oleh Syekh Nawawi Al-Bantani dalam Kasyifatus Saja", src: "paket", fan: "fiqih", status: "lengkap", judul: "Safinatun Najah", ar: "سَفِيْنَةُ النَّجَا", pg: "sumair", w: "#2E5E4A",
    jenis: "Matan", mazhab: "Syafi'i", isi: "67 fasal: rukun Islam & iman, bersuci, sholat, jenazah, zakat, puasa",
    sumber: "Matan dicocokkan dengan Kasyifatus Saja cetakan Mesir 1298 H", asli: "fq-kasyifah",
    link: [["fiqih", "Belajar fiqih per masalah"], ["kasyifah", "Syarahnya: Kasyifatus Saja"]] },
  { k: "jazariyah", jl: "Al-Muqaddimah fima 'ala Qari'il Qur'an an Ya'lamah", jlAr: "المقدمة فيما على قارئ القرآن أن يعلمه", hub: "Nazham dasar ilmu tajwid", src: "paket", fan: "tajwid", status: "lengkap", judul: "Muqaddimah Al-Jazariyah", ar: "المُقَدِّمَةُ الجَزَرِيَّة", pg: "jazari", w: "#7A4E1C",
    jenis: "Nazham", isi: "109 bait: makhraj, sifat, hukum bacaan, waqaf, rasm mushaf",
    sumber: "Dicocokkan dengan berkas Jazariyah di menu Tajwid", asli: "jazariyah",
    link: [["tajwid", "Pelajaran tajwid bergambar & latihan"]] },
  { k: "arbain", jl: "Al-Arba'in fi Mabani Al-Islam wa Qawa'id Al-Ahkam", jlAr: "الأربعون في مباني الإسلام وقواعد الأحكام", hub: "Himpunan hadits pilihan; banyak disyarah ulama", src: "arbain", fan: "hadits", status: "lengkap", judul: "Al-Arba'in An-Nawawiyah", ar: "الأَرْبَعُوْنَ النَّوَوِيَّة", pg: "nawawi", w: "#2D5B8A",
    jenis: "Matan hadits", isi: "42 hadits pokok agama dengan terjemah",
    sumber: "Teks Arab: @kazishariar/nawawi-40-hadith-data (CC BY 4.0), dicek kata demi kata; terjemah disusun tim",
    link: [["dzikir", "Dibaca juga di Dzikir & Doa · tab Hadits"]] },
  { k: "tafsirkemenag", jl: "Al-Qur'an dan Tafsirnya (Tahlili) & Tafsir Ringkas (Wajiz)", jlAr: "", hub: "Tafsir resmi Kementerian Agama RI", src: "layar", layar: "tafsir", fan: "tafsir", status: "aplikasi", judul: "Terjemah & Tafsir Kemenag", ar: "التفسير التحليلي والوجيز", pg: "kemenag", w: "#17606E",
    jenis: "Tafsir", isi: "Terjemah Kemenag 2019, Tafsir Tahlili & Wajiz 114 surah", sumber: "Data resmi LPMQ Kemenag RI",
    link: [["quran", "Mushaf Al-Qur'an"]] },
  { k: "abisyuja", jl: "Al-Ghayah wat Taqrib (Matan Ghayat Al-Ikhtishar)", jlAr: "الغاية والتقريب", hub: "Matan. Disyarah oleh Ibnu Qasim Al-Ghazzi (Fathul Qarib)", src: "paket", fan: "fiqih", status: "lengkap", judul: "Matan Abi Syuja' (At-Taqrib)", ar: "مَتْنُ الْغَايَةِ وَالتَّقْرِيْبِ", pg: "abusyuja", w: "#3B6B3A",
    jenis: "Matan", mazhab: "Syafi'i", isi: "Fiqih Syafi'i ringkas dari thaharah sampai pembebasan budak · 16 kitab, 130 fasal", sumber: "Cetakan 'Alam al-Kutub (Shamela 11370) lewat korpus OpenITI; harakat & terjemah disusun tim pondok (dibantu AI), perlu dicek ustadz", asli: "fq-fathulqarib" },
  { k: "fathulqarib", jl: "Fathul Qarib Al-Mujib fi Syarhi Alfazh At-Taqrib", jlAr: "فتح القريب المجيب في شرح ألفاظ التقريب", hub: "Syarah atas Matan Abi Syuja'. Diberi hasyiyah oleh Al-Bajuri", src: "paket", fan: "fiqih", status: "lengkap", judul: "Fathul Qarib Al-Mujib", ar: "فَتْحُ الْقَرِيْبِ الْمُجِيْبِ", pg: "ghazzi", w: "#6B3A26",
    jenis: "Syarah", mazhab: "Syafi'i", isi: "Lengkap dari muqaddimah sampai pembebasan budak · 171 halaman. Matan Abi Syuja' dalam kurung & tebal", sumber: "Teks dari korpus OpenITI (Shamela 35120, karya klasik bebas hak cipta); tiap fasal terhubung ke halaman cetakan Al-Halabi 1343 H. Harakat & terjemah disusun tim pondok (dibantu AI), perlu dicek ustadz", asli: "fq-fathulqarib",
    link: [["fiqih", "Menu Fiqih: tanya jawab"], ["abisyuja", "Matannya: Abi Syuja'"]] },
  { k: "kasyifah", jl: "Kasyifatus Saja Syarh Safinatin Naja", jlAr: "كاشفة السجا شرح سفينة النجا", hub: "Syarah atas Safinatun Najah", src: "paket", fan: "fiqih", status: "lengkap", judul: "Kasyifatus Saja", ar: "كَاشِفَةُ السَّجَا", pg: "nawawibanten", w: "#5A4630",
    jenis: "Syarah", mazhab: "Syafi'i", isi: "Dibaca dari pembukaan sampai penutup kitab: dasar agama, bersuci, sholat, jenazah, zakat, dan puasa · 125 halaman. Sebagian rincian yang tidak cocok untuk santri ditandai titik-titik (…) dan bisa dilihat di halaman aslinya", sumber: "Teks dibaca dari cetakan Mesir 1298 H (halaman aslinya bisa dibuka); ayat dari Mushaf Standar Indonesia Kemenag. Harakat & terjemah disusun tim pondok (dibantu AI), perlu dicek ustadz", asli: "fq-kasyifah",
    link: [["safinah", "Matannya: Safinatun Najah"], ["fiqih", "Belajar fiqih per masalah"], ["riyadh", "Riyadhus Shalihin: hadits adab & akhlak"]] },
  { k: "talim", jl: "Ta'limul Muta'allim Thariqat At-Ta'allum", jlAr: "تعليم المتعلم طريق التعلم", hub: "Kitab adab menuntut ilmu", src: "paket", fan: "adab", status: "lengkap", judul: "Ta'limul Muta'allim", ar: "تَعْلِيْمُ الْمُتَعَلِّمِ طَرِيْقَ التَّعَلُّمِ", pg: "zarnuji", w: "#9A5A1E",
    jenis: "Kitab adab", mazhab: "Hanafi", isi: "Muqaddimah + 13 fasal adab menuntut ilmu (niat, memilih guru & teman, memuliakan ilmu, kesungguhan, tawakal, wara', hafalan, rezeki) · 49 halaman, lengkap dengan syair", sumber: "Cetakan Bulaq (Al-Mathba'ah Al-Miriyah) 1281 H, koleksi Bibliotheca Alexandrina di archive.org; harakat & terjemah disusun tim pondok (dibantu AI), perlu dicek ustadz" },
  { k: "tibyan", jl: "At-Tibyan fi Adabi Hamalatil Qur'an", jlAr: "التبيان في آداب حملة القرآن", hub: "Kitab adab penghafal, guru, dan pembaca Al-Qur'an", src: "paket", fan: "adab", status: "lengkap", judul: "At-Tibyan", ar: "التِّبْيَانُ فِيْ آدَابِ حَمَلَةِ الْقُرْآنِ", pg: "nawawi", w: "#1F6B4F",
    jenis: "Kitab adab", mazhab: "Syafi'i", isi: "Lengkap, 10 bab: keutamaan membaca, adab guru, murid, dan penghafal, adab membaca, sujud tilawah, khatam dan doanya, bacaan pada waktu tertentu, memuliakan dan menyentuh mushaf, serta arti nama dan istilah · 126 halaman. Beberapa rincian yang tidak cocok untuk santri ditandai titik-titik (…)", sumber: "Teks dari korpus OpenITI (dua salinan Shamela dibandingkan kata demi kata), catatan penyunting tidak disertakan; ayat dari Mushaf Standar Indonesia Kemenag. Harakat & terjemah disusun tim pondok (dibantu AI), perlu dicek ustadz",
    link: [["quran", "Praktikkan adabnya saat membaca mushaf"], ["talim", "Adab menuntut ilmu secara umum"], ["riyadh", "Karya lain Imam An-Nawawi"]] },
  { k: "bulugh", jl: "Bulughul Maram min Adillatil Ahkam", jlAr: "بلوغ المرام من أدلة الأحكام", hub: "Himpunan hadits dalil hukum; disyarah antara lain dalam Subulus Salam", src: "paket", fan: "hadits", status: "lengkap", judul: "Bulughul Maram", ar: "بُلُوْغُ الْمَرَامِ", pg: "ibnuhajar", w: "#34507A",
    jenis: "Hadits hukum", isi: "Lengkap dari muqaddimah sampai penutup: 107 bab, hadits nomor 1–1.568, beserta takhrij Ibnu Hajar (thaharah, shalat, jenazah, zakat, puasa, haji, jual beli, nikah, talak, jinayat, hudud, jihad, makanan, sumpah & nadzar, peradilan, memerdekakan budak, serta adab, akhlak, dzikir, dan doa)", sumber: "Teks dari korpus OpenITI (Shamela, penomoran cetakan Dar Al-Falaq), catatan kaki penyunting tidak disertakan; karya klasik bebas hak cipta. Harakat & terjemah disusun tim pondok (dibantu AI), perlu dicek ustadz",
    link: [["fiqih", "Dalil hadits untuk semua topik fiqih"], ["abisyuja", "Bab yang sama di Matan Abi Syuja'"], ["riyadh", "Riyadhus Shalihin (hadits adab & akhlak)"]] },
  { k: "riyadh", jl: "Riyadhus Shalihin min Kalami Sayyidil Mursalin", jlAr: "رياض الصالحين من كلام سيد المرسلين", hub: "Himpunan ayat & hadits adab dan akhlak", src: "paket", fan: "hadits", status: "lengkap", judul: "Riyadhus Shalihin", ar: "رِيَاضُ الصَّالِحِيْنَ", pg: "nawawi", w: "#28597A",
    jenis: "Hadits akhlak", isi: "Lengkap dari muqaddimah sampai penutup: 372 bab dan 1.896 hadits beserta ayat pembuka tiap bab (akhlak & hati, adab makan, pakaian, salam, menjenguk & jenazah, safar, keutamaan amal, ilmu, dzikir, doa, hal yang dilarang, hingga sifat surga)", sumber: "Teks dari korpus OpenITI (Shamela 2348, tahqiq Maher Al-Fahl); ayat dari Mushaf Standar Indonesia Kemenag. Harakat & terjemah disusun tim pondok (dibantu AI), perlu dicek ustadz", link: [["arbain", "Hadits Arba'in karya penulis yang sama"], ["bulugh", "Bulughul Maram (hadits hukum)"]] },
  { k: "jalalain", jl: "Tafsir Al-Jalalain", jlAr: "تفسير الجلالين", hub: "Tafsir ringkas yang dipelajari di pesantren", src: "paket", fan: "tafsir", status: "bertahap", judul: "Tafsir Jalalain", ar: "تَفْسِيْرُ الْجَلَالَيْنِ", pg: "jalalain", w: "#1D6A63",
    jenis: "Tafsir", isi: "Juz 30 (An-Naba' – An-Nas) sudah bisa dibaca; juz lain menyusul. Ayat memakai Mushaf Standar Indonesia, syarah per ayat dengan terjemah per paragraf", sumber: "Teks al-Jalalain dari korpus OpenITI (Shamela 12876, karya klasik bebas hak cipta); ayat dari Mushaf Standar Indonesia Kemenag. Harakat syarah & terjemah disusun tim pondok",
    link: [["quran", "Ayat terhubung ke mushaf"], ["tafsir", "Bandingkan dengan Tafsir Kemenag"]] },
  { k: "ihya", jl: "Ihya' 'Ulumiddin", jlAr: "إحياء علوم الدين", hub: "Empat perempat: ibadah, adat, muhlikat, munjiyat", src: "paket", fan: "tasawuf", status: "bertahap", judul: "Ihya' Ulumiddin", ar: "إِحْيَاءُ عُلُوْمِ الدِّيْنِ", pg: "ghazali", w: "#5B3F86",
    jenis: "Tasawuf", isi: "Sudah bisa dibaca: Muqaddimah, Kitab Ilmu, Kitab Qawa'idul 'Aqa'id, Kitab Asrar Thaharah, dan Kitab Asrar Shalat bab 1–4. Kitab Ilmu 7 bab: bab 1 (keutamaan ilmu, belajar, dan mengajar), bab 2 (ilmu yang wajib, terpuji, dan tercela; teladan para imam mazhab), bab 3 (ilmu yang dikira terpuji, pergeseran makna fiqih, tauhid, dan hikmah, urutan belajar), bab 4 (sebab orang menekuni khilaf, syarat dan bahaya debat), bab 5 (adab penuntut ilmu dan guru), bab 6 (bahaya ilmu dan dua belas tanda ulama akhirat), dan bab 7 (akal: kemuliaan, hakikat, dan tingkatannya). Qawa'idul 'Aqa'id 4 fasal: makna dua kalimat syahadat, cara mengajarkan akidah kepada anak dan orang awam, dalil-dalil akidah, serta hubungan iman dan Islam. Asrar Thaharah (rahasia bersuci) 3 bagian: bersuci dari najis; buang hajat, wudhu, mandi, dan tayammum; serta kebersihan badan. Asrar Shalat (rahasia shalat): keutamaan shalat, tata cara lahirnya, syarat batinnya, serta tugas imam dan makmum. Derajat hadits disertakan. Kitab berikutnya menyusul", sumber: "Teks dari korpus OpenITI (Shamela 9472); derajat hadits dari takhrij Al-'Iraqi; ayat dari Mushaf Standar Indonesia Kemenag. Harakat & terjemah disusun tim pondok (dibantu AI), perlu dicek ustadz", link: [["talim", "Ta'limul Muta'allim: adab menuntut ilmu"], ["riyadh", "Riyadhus Shalihin: hadits adab & akhlak"]] },
  // rujukan: foto halaman cetakan asli (buku_peta / setelan.bukuPdf)
  { k: "r-bajuri", jl: "Hasyiyah Al-Bajuri 'ala Syarh Ibn Qasim Al-Ghazzi", jlAr: "حاشية الباجوري على شرح ابن قاسم", hub: "Hasyiyah atas Fathul Qarib", src: "pdf", pdf: "fq-bajuri", fan: "fiqih", status: "rujukan", judul: "Hasyiyah Al-Bajuri", ar: "حَاشِيَةُ الْبَاجُوْرِيِّ", pg: "bajuri", w: "#4E3A2A", jenis: "Hasyiyah", mazhab: "Syafi'i", isi: "Hasyiyah atas Fathul Qarib", sumber: "Cetakan 'Isa Al-Babi Al-Halabi" },
  { k: "r-ianah", jl: "I'anatut Thalibin 'ala Halli Alfazh Fathil Mu'in", jlAr: "إعانة الطالبين على حل ألفاظ فتح المعين", hub: "Hasyiyah atas Fathul Mu'in", teks: "ianah", src: "teks", pdf: "fq-ianah-1", fan: "fiqih", status: "teks", judul: "I'anatut Thalibin", ar: "إِعَانَةُ الطَّالِبِيْنَ", pg: "syatha", w: "#45503A", jenis: "Hasyiyah", mazhab: "Syafi'i", isi: "Hasyiyah atas Fathul Mu'in, lengkap 4 juz. Teks Fathul Mu'in ada di kotak paling atas tiap halaman", sumber: "Teks digital OpenITI (Maktabah Syamilah 963), mengikuti halaman cetakan Dar Al-Fikr 1418 H. Belum diperiksa kata demi kata" },
  { k: "r-nihayah", jl: "Nihayatuz Zain fi Irsyad Al-Mubtadi'in", jlAr: "نهاية الزين في إرشاد المبتدئين", hub: "Syarah atas Qurratul 'Ain karya Zainuddin Al-Malibari", teks: "nihayah", src: "teks", pdf: "fq-nihayah", fan: "fiqih", status: "teks", judul: "Nihayatuz Zain", ar: "نِهَايَةُ الزَّيْنِ", pg: "nawawibanten", w: "#4F5B3A", jenis: "Syarah", mazhab: "Syafi'i", isi: "Syarah Qurratul 'Ain, lengkap dari bersuci sampai memerdekakan hamba", sumber: "Teks digital OpenITI (Maktabah Syamilah 6146), mengikuti halaman cetakan Dar Al-Fikr. Belum diperiksa kata demi kata" },
  { k: "r-jaziri", jl: "Al-Fiqh 'ala Al-Madzahib Al-Arba'ah", jlAr: "الفقه على المذاهب الأربعة", hub: "Perbandingan empat mazhab", src: "pdf", pdf: "fq-jaziri-1", fan: "fiqih", status: "rujukan", judul: "Al-Fiqh 'ala Al-Madzahib Al-Arba'ah", ar: "الْفِقْهُ عَلَى الْمَذَاهِبِ الْأَرْبَعَةِ", pg: "jaziri", w: "#384F63", jenis: "Perbandingan mazhab", isi: "Fiqih empat mazhab (5 juz)", sumber: "Cetakan lama" },
  { k: "r-bidayah", jl: "Bidayatul Mujtahid wa Nihayatul Muqtashid", jlAr: "بداية المجتهد ونهاية المقتصد", hub: "Fiqih perbandingan mazhab", teks: "bidayah", src: "teks", pdf: "fq-bidayah", fan: "fiqih", status: "teks", judul: "Bidayatul Mujtahid", ar: "بِدَايَةُ الْمُجْتَهِدِ", pg: "ibnurusyd", w: "#5B4A3A", jenis: "Perbandingan mazhab", isi: "Sebab perbedaan pendapat para fuqaha, lengkap 4 juz", sumber: "Teks digital OpenITI (Maktabah Syamilah 21739), mengikuti halaman cetakan Dar Al-Hadits 1425 H. Belum diperiksa kata demi kata" },
];
export const kitabById = k => KITAB.find(x => x.k === k);
export const STATUS = { lengkap: ["Siap dibaca", "ok"], aplikasi: ["Di aplikasi", "ok"], bertahap: ["Bertahap", "bt"], teks: ["Teks Arab", "bt"], segera: ["Sedang disusun", "sg"], rujukan: ["Cetakan asli", "rj"] };
