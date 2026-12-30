// Isi Panduan Tajwid di menu Al-Qur'an (permintaan pemilik 30 Des 2026: "kita ada kitabnya, kenapa tidak ambil dari sana").
// Tiap hukum disusun dari kitab tajwid di Maktabah dan menyebut baitnya. Bait dan terjemahnya TIDAK disalin ke sini, tetapi diambil
// langsung dari kitabnya saat halaman dibuka. Dipakai juga aplikasi HP. Uji: node test/tajwid_warna.mjs
//   k     = warna di mushaf (src/tajwid.js), kosong = tidak diberi warna
//   dalil = [[kitab, nomor bab (n), bait awal, bait akhir]]; ta = Tuhfatul Athfal, jz = Al-Jazariyah
//   c     = [id di src/tajwid_contoh.js, jumlah contoh]
//   e     = contoh lain { s, a, x, y (kelompok kata), m: [[kelompok, huruf awal, akhir]] | w: warna yang disorot | tanda }
//   pel   = subbab di menu Tajwid
export const KITAB_TJ = { ta: ["tuhfah", "Tuhfatul Athfal"], jz: ["jazariyah", "Al-Jazariyah"] };
export const PANDUAN = {
  dasar: [
    { t: "Nun sukun dan tanwin" },
    { j: "Izhar halqi", ps: ["Nun sukun atau tanwin bertemu huruf tenggorokan: ء ه ع ح غ خ.", "Dibaca jelas, tanpa dengung tambahan."], dalil: [["ta", 1, 7, 8]], c: ["izhar-halqi", 2], pel: "izhar-halqi" },
    { j: "Idgham bighunnah", k: "gn", ps: ["Nun sukun atau tanwin bertemu ي ن م و di kata berikutnya.", "Dilebur ke huruf sesudahnya sambil berdengung, kira-kira 2 harakat.", "Bila bertemu dalam satu kata, seperti الدُّنْيَا dan صِنْوَانٌ,\u200E tidak dilebur tetapi dibaca jelas."], dalil: [["ta", 1, 10, 11]], c: ["idgham-bighunnah", 2], pel: "idgham-bighunnah" },
    { j: "Idgham bilaghunnah", k: "ib", ps: ["Nun sukun atau tanwin bertemu ل atau ر.", "Dilebur sempurna ke huruf sesudahnya, tanpa dengung."], dalil: [["ta", 1, 12, 12]], c: ["idgham-bilaghunnah", 1], e: [{ s: 2, a: 2, x: 5, y: 7, w: "ib" }], pel: "idgham-bilaghunnah" },
    { j: "Iqlab", k: "iq", ps: ["Nun sukun atau tanwin bertemu ب. Di mushaf ditandai mim kecil di atas nun atau tanwin, seperti مِنْۢ بَعْدِ.", "Bunyi nun diganti mim yang disamarkan, dengan dengung kira-kira 2 harakat."], dalil: [["ta", 1, 13, 13]], c: ["iqlab", 2], pel: "iqlab" },
    { j: "Ikhfa' haqiqi", k: "ik", ps: ["Nun sukun atau tanwin bertemu salah satu dari 15 huruf sisanya: ص ذ ث ك ج ش ق س د ط ز ف ت ض ظ. Hurufnya diambil dari awal tiap kata pada bait 16.", "Dibaca samar, antara jelas dan lebur, dengan dengung kira-kira 2 harakat."], dalil: [["ta", 1, 14, 16]], c: ["ikhfa", 2], pel: "ikhfa" },
    { t: "Nun dan mim bertasydid" },
    { j: "Ghunnah", k: "gn", ps: ["Setiap nun dan mim bertasydid (نّ dan مّ) dibaca berdengung, kira-kira 2 harakat."], dalil: [["ta", 2, 17, 17]], c: ["ghunnah", 2], pel: "ghunnah" },
    { t: "Mim sukun" },
    { j: "Ikhfa' syafawi", k: "ik", ps: ["Mim sukun bertemu ب.", "Mim dibaca samar dengan bibir terkatup ringan, berdengung kira-kira 2 harakat."], dalil: [["ta", 3, 20, 20]], c: ["ikhfa-syafawi", 2], pel: "ikhfa-syafawi" },
    { j: "Idgham mimi", k: "gn", ps: ["Mim sukun bertemu mim. Kitab menyebutnya idgham shaghir.", "Dilebur menjadi satu mim bertasydid, berdengung kira-kira 2 harakat."], dalil: [["ta", 3, 21, 21]], c: ["idgham-mimi", 2], pel: "idgham-mimi" },
    { j: "Izhar syafawi", ps: ["Mim sukun bertemu huruf selain ب dan م.", "Dibaca jelas, tanpa dengung tambahan. Hati-hati di depan و dan ف,\u200E jangan sampai samar."], dalil: [["ta", 3, 22, 23]], c: ["izhar-syafawi", 2], pel: "izhar-syafawi" },
    { t: "Alif lam" },
    { j: "Alif lam qamariyah", ps: ["Lam pada «al» dibaca jelas di depan 14 huruf: ا ب غ ح ج ك و خ ف ع ق ي م ه."], dalil: [["ta", 4, 24, 25]], c: ["lam-qamariyah", 2], pel: "lam-qamariyah" },
    { j: "Alif lam syamsiyah", k: "bs", ps: ["Lam pada «al» dilebur di depan 14 huruf: ط ث ص ر ت ض ذ ن د س ظ ز ش ل.", "Lamnya tidak dibaca dan huruf sesudahnya bertasydid. Di mushaf lam ini berwarna abu-abu."], dalil: [["ta", 4, 26, 27]], c: ["lam-syamsiyah", 2], pel: "lam-syamsiyah" },
    { t: "Pertemuan dua huruf" },
    { j: "Idgham mutamatsilain", k: "ib", ps: ["Dua huruf yang sama makhraj dan sifatnya bertemu, huruf pertama sukun, seperti ل dengan ل.", "Huruf pertama dilebur ke huruf kedua.", "Pengecualian: huruf mad tidak dilebur, seperti فِيْ يَوْمٍ dan قَالُوْا وَهُمْ."], dalil: [["ta", 5, 30, 30], ["jz", 6, 50, 51]], c: ["mutamatsilain", 2], pel: "mutamatsilain" },
    { j: "Idgham mutajanisain", k: "ib", ps: ["Dua huruf yang makhrajnya sama tetapi sifatnya berbeda, huruf pertama sukun: د dengan ت,\u200E ت dengan د atau ط,\u200E ذ dengan ظ,\u200E ث dengan ذ,\u200E ب dengan م.", "Huruf pertama dilebur ke huruf kedua.", "Khusus ط bertemu ت,\u200E seperti بَسَطْتَّ,\u200E leburnya tidak sempurna: sifat tebal ط tetap terdengar."], dalil: [["ta", 5, 32, 33], ["jz", 6, 46, 46]], c: ["mutajanisain", 1], e: [{ s: 10, a: 89, x: 0, y: 4, w: "ib" }, { s: 5, a: 28, x: 0, y: 3, w: "ib" }], pel: "mutajanisain" },
    { j: "Idgham mutaqaribain", k: "ib", ps: ["Dua huruf yang makhrajnya berdekatan dan sifatnya berbeda, huruf pertama sukun: ل dengan ر,\u200E ق dengan ك.", "Huruf pertama dilebur ke huruf kedua."], dalil: [["ta", 5, 31, 32]], c: ["mutaqaribain", 2], pel: "mutaqaribain" },
    { t: "Hukum lain yang diberi warna" },
    { j: "Qalqalah", k: "ql", ps: ["Huruf ق ط ب ج د yang sukun dibaca memantul.", "Bila sukunnya karena berhenti (waqaf), pantulannya lebih jelas. Di mushaf aplikasi, yang diwarnai karena waqaf hanya huruf di akhir ayat."], dalil: [["jz", 2, 24, 24], ["jz", 4, 39, 39]], c: ["qalqalah-sughra", 1], e: [{ s: 113, a: 1, w: "ql" }, { s: 111, a: 1, w: "ql" }], pel: "qalqalah-sughra" },
    { j: "Huruf yang tidak dibaca", k: "bs", ps: ["Hamzah washal dibaca hanya saat memulai dari kata itu, dan gugur saat disambung dengan kata sebelumnya.", "Yang juga berwarna abu-abu: lam syamsiyah, serta alif, wau, dan ya yang hanya tulisan, seperti alif di akhir قَالُوْا."], dalil: [["jz", 14, 101, 102]], c: ["hamzah-washal", 1], e: [{ s: 2, a: 3, w: "bs" }], pel: "hamzah-washal" },
  ],
  mad: [
    { t: "Mad asli" },
    { j: "Mad thabi'i", ps: ["Alif sesudah fathah, ya sukun sesudah kasrah, atau wau sukun sesudah dhammah, dan sesudahnya bukan hamzah atau sukun.", "Panjangnya 2 harakat. Karena sangat banyak, mad ini tidak diberi warna."], dalil: [["ta", 6, 37, 37], ["ta", 6, 40, 40]], c: ["mad-thabii", 2], e: [{ s: 80, a: 27, m: [[1, 0, 4]] }], pel: "mad-thabii" },
    { t: "Mad karena hamzah" },
    { j: "Mad wajib muttashil", k: "mw", ps: ["Huruf mad bertemu hamzah dalam satu kata. Di mushaf tandanya garis tebal, seperti جَاۤءَ.", "Wajib dipanjangkan, 4 atau 5 harakat."], dalil: [["ta", 7, 43, 43]], c: ["mad-wajib", 2], pel: "mad-wajib" },
    { j: "Mad jaiz munfashil", k: "mj", ps: ["Huruf mad di akhir kata bertemu hamzah di awal kata berikutnya. Di mushaf tandanya garis biasa, seperti مَآ.", "Menurut bait boleh dipanjangkan dan boleh dipendekkan. Bacaan yang umum di sini, riwayat Hafsh jalur Syathibiyyah, 4 atau 5 harakat.", "يٰٓاَيُّهَا dan هٰٓؤُلَاۤءِ (bagian هَا) termasuk mad ini walau tertulis menyambung."], dalil: [["ta", 7, 44, 44]], c: ["mad-jaiz", 1], e: [{ s: 109, a: 1, w: "mj" }], pel: "mad-jaiz" },
    { j: "Mad badal", ps: ["Hamzah datang sebelum huruf mad, seperti اٰمَنُوْا dan اِيْمَانًا.", "Dalam riwayat Hafsh panjangnya 2 harakat. Tidak diberi warna."], dalil: [["ta", 7, 46, 46]], e: [{ s: 95, a: 6, x: 0, y: 5, m: [[2, 0, 2]] }, { s: 84, a: 10, m: [[2, 0, 4]] }] },
    { t: "Mad karena berhenti" },
    { j: "Mad 'aridh lissukun", ps: ["Huruf mad sebelum huruf terakhir yang disukunkan karena berhenti.", "Boleh 2, 4, atau 6 harakat, asal tetap sama sepanjang bacaan. Bila disambung, kembali 2 harakat."], dalil: [["ta", 7, 45, 45]], c: ["mad-aridh", 2], pel: "mad-aridh" },
    { j: "Huruf lin", ps: ["Wau atau ya sukun sesudah fathah. Inilah bedanya dengan mad thabi'i.", "Dibaca panjang hanya bila berhenti pada huruf sesudahnya."], dalil: [["ta", 6, 41, 41]], e: [{ s: 106, a: 3, m: [[3, 3, 9]] }, { s: 106, a: 2, m: [[3, 4, 11]] }], pel: "mad-lin" },
    { t: "Mad lazim" },
    { j: "Mad lazim dalam kata (kilmi)", k: "ml", ps: ["Huruf mad bertemu sukun asli atau tasydid dalam satu kata. Panjangnya 6 harakat.", "Bila sukunnya bertasydid disebut mutsaqqal, seperti الضَّاۤلِّيْنَ. Bila tanpa tasydid disebut mukhaffaf, seperti اٰۤلْـٰٔنَ."], dalil: [["ta", 7, 47, 47], ["ta", 8, 50, 50], ["ta", 8, 52, 52]], e: [{ s: 1, a: 7, w: "ml" }, { s: 10, a: 91, w: "ml" }], pel: "mad-lazim" },
    { j: "Huruf pembuka surah (harfi)", k: "ml", ps: ["Tidak semuanya 6 harakat. Yang 6 harakat hanya delapan huruf: ك م ع س ل ن ق ص. Hanya huruf ini yang diberi tanda mad dan warna.", "Huruf ع (awal Maryam dan Asy-Syura) boleh 4 atau 6 harakat, 6 lebih utama.", "Huruf ح ي ط ه ر dibaca 2 harakat, dan alif tidak dipanjangkan."], dalil: [["ta", 8, 54, 56]], e: [{ s: 2, a: 1, w: "ml" }, { s: 19, a: 1, w: "ml" }, { s: 36, a: 1, w: "ml" }], pel: "mad-lazim" },
  ],
  waqaf: [
    { t: "Macam waqaf menurut kitab" },
    { j: "Tamm, kafi, dan hasan", ps: ["Tamm: berhenti di kalimat yang sudah sempurna dan tidak berkaitan lagi dengan sesudahnya.", "Kafi: kalimatnya sempurna, tetapi maknanya masih berkaitan. Tamm dan kafi boleh langsung dilanjutkan dari kata sesudahnya.", "Hasan: maknanya sudah baik, tetapi susunan kalimatnya masih berkaitan. Boleh berhenti, lalu ulangi dari kata sebelumnya, kecuali di akhir ayat."], dalil: [["jz", 11, 74, 76]], pel: "ibtida" },
    { j: "Qabih", ps: ["Berhenti di kalimat yang belum sempurna maknanya. Hanya boleh karena terpaksa, misalnya napas habis, lalu ulangi dari kata sebelumnya."], dalil: [["jz", 11, 77, 77]], pel: "ibtida" },
    { t: "Tanda waqaf di mushaf", ket: "Kedua kitab tidak membahas tanda-tanda ini. Keterangannya mengikuti Mushaf Al-Qur'an Standar Indonesia (Kementerian Agama)." },
    { j: "Waqaf lazim (مـ)", k: "wm", ps: ["Harus berhenti, karena bila disambung maknanya bisa keliru.", "Harus di sini adalah aturan membaca. Menurut Al-Jazariyah tidak ada waqaf yang wajib secara syariat, kecuali ada sebabnya."], dalil: [["jz", 11, 78, 78]], e: [{ s: 80, a: 12, tanda: "\u06D8" }], pel: "tanda" },
    { j: "Qala (قلى)", k: "wm", ps: ["Boleh terus, tetapi lebih utama berhenti."], e: [{ s: 80, a: 19, tanda: "\u06D7" }], pel: "tanda" },
    { j: "Shala (صلى)", k: "wl", ps: ["Boleh berhenti, tetapi lebih utama terus."], e: [{ s: 38, a: 84, tanda: "\u06D6" }], pel: "tanda" },
    { j: "Jaiz (ج)", k: "wj", ps: ["Boleh berhenti dan boleh terus, sama baiknya."], e: [{ s: 11, a: 122, tanda: "\u06DA" }], pel: "tanda" },
    { j: "Mu'anaqah (∴)", k: "wb", ps: ["Selalu berpasangan. Berhenti di salah satunya saja, jangan di keduanya."], e: [{ s: 2, a: 2, tanda: "\u06DB" }], pel: "tanda" },
    { j: "Larangan berhenti (لا)", k: "wo", ps: ["Jangan berhenti di tanda ini, kecuali di akhir ayat."], e: [{ s: 93, a: 1, tanda: "\u06D9" }], pel: "tanda" },
  ],
};
// Yang tampil di mushaf tetapi tidak dibahas kedua kitab: dikatakan apa adanya, tidak dikarang dalilnya
export const LUAR_KITAB = ["Ha' dhamir yang bertanda mad (هٗٓ dan هٖٓ) diberi warna yang sama dengan mad jaiz, karena tandanya di mushaf sama. Namanya mad shilah.",
  "Tanwin fathah di akhir ayat dibaca panjang 2 harakat saat berhenti, karena itu tidak diberi warna qalqalah. Namanya mad 'iwadh."];
export const CATATAN_TJ = "Hukum, huruf, dan pembagiannya dari Tuhfatul Athfal dan Al-Jazariyah. Jumlah harakat diambil dari penjelasan kitab itu di Maktabah, bukan dari baitnya; terjemah dan penjelasannya disusun dengan bantuan AI dan perlu dicek kembali. Bacaan tetap dilatih langsung bersama ustadz.";
