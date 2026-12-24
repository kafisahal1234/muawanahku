// v10.0 Dua bacaan untuk pengajar Iqro': "Tahapan Mengajar" dan "Penanaman Konsep". Ditulis ulang dengan kalimat sendiri.
// Halaman latihan di buku Iqro' (KH. As'ad Humam) TIDAK disalin: masih dilindungi hak cipta. Contohnya dari mushaf atau suku kata umum.
const SURAH = [["1", "An-Nas, Al-Falaq, Al-Ikhlas, Al-Lahab"], ["2", "An-Nasr, Al-Kafirun, Al-Kausar, Al-Ma'un"], ["3", "Quraisy, Al-Fil, Al-Humazah, Al-'Asr"], ["4", "At-Takasur, Al-Qari'ah, Al-'Adiyat, Az-Zalzalah"], ["5", "Al-Bayyinah, Al-Qadr, Al-'Alaq"], ["6", "At-Tin, Asy-Syarh, Ad-Duha"]];
const hafal = n => ["Hafalan surah pendek pendamping jilid ini: " + SURAH[n - 1][1] + "."];
export const mengajar = {
  judul: "Tahapan Mengajar Metode Iqro'", ar: "خُطُوَاتُ التَّعْلِيْمِ",
  sumber: "Bahan: tahapan pembelajaran metode Iqro' dari LPQ Al-Bir Boneoge yang dipakai pondok. Metode Iqro' disusun KH. As'ad Humam.",
  bagian: [["Urutan mengajar", 4], ["Contoh", 1]],
  halaman: [
    { id: "urutan", j: "Dua belas langkah dalam satu pertemuan", blok: [
      { ol: ["Santri masuk, memberi salam, dan duduk rapi.", "Membaca Al-Fatihah bersama, diawali ta'awudz.", "Membaca doa sebelum belajar.", "Muraja'ah dan menambah hafalan surah pendek sesuai jilidnya.", "Mengulang pelajaran pertemuan lalu.", "Penanaman konsep: mengenalkan bacaan baru.", "Pemahaman konsep: memastikan santri mengerti.", "Keterampilan: berlatih sampai lancar.", "Evaluasi: menyimak santri satu per satu.", "Mengulang bersama hafalan dan bacaan jilid.", "Nasihat dan tugas di rumah.", "Doa penutup dan salam."] }] },
    { id: "buka", j: "Membuka pelajaran", blok: [
      "Beberapa menit pertama menentukan suasana. Pastikan semua santri sudah duduk rapi dan tenang sebelum mulai.",
      { h: "Doa sebelum belajar" },
      { ar: "رَبِّ اغْفِرْ لِيْ وَلِوَالِدَيَّ وَلِلْمُؤْمِنِيْنَ يَوْمَ يَقُوْمُ الْحِسَابُ", tr: "Ya Tuhanku, ampunilah aku, kedua orang tuaku, dan orang-orang mukmin pada hari diadakannya perhitungan." },
      { ay: [20, 25] }, { ay: [20, 26] }, { ay: [20, 27] }, { ay: [20, 28] },
      { ingat: "Ulangi dulu pelajaran kemarin. Bacaan baru lebih mudah masuk bila yang lama sudah kuat." }] },
    { id: "inti", j: "Kegiatan inti: tanam, paham, terampil, evaluasi", blok: [
      { h: "1. Penanaman konsep" }, "Hubungkan dengan yang sudah diketahui santri, tanyakan dulu bagaimana mereka membacanya, lalu berikan contoh yang benar.",
      { h: "2. Pemahaman konsep" }, "Minta santri menunjuk atau melingkari bacaan yang sedang dipelajari di antara bacaan lain.",
      { h: "3. Keterampilan" }, { ul: ["Membaca bersama-sama.", "Per kelompok, dua putaran.", "Berdua-dua.", "Membuka jilid dan membaca latihannya."] },
      { h: "4. Evaluasi" }, "Simak santri satu per satu, sekitar 25 menit untuk satu kelompok. Catat bacaan yang masih keliru untuk diulang pada pertemuan berikutnya."] },
    { id: "tutup", j: "Menutup pelajaran", blok: [
      { ul: ["Ulangi hafalan surah pendek dan bacaan jilid bersama-sama.", "Berikan satu nasihat singkat yang mudah diingat.", "Sampaikan tugas di rumah dengan jelas.", "Baca doa penutup majelis, lalu salam."] },
      { h: "Doa penutup majelis" },
      { ar: "سُبْحَانَكَ اللّٰهُمَّ وَبِحَمْدِكَ، اَشْهَدُ اَنْ لَا اِلٰهَ اِلَّا اَنْتَ، اَسْتَغْفِرُكَ وَاَتُوْبُ اِلَيْكَ", tr: "Mahasuci Engkau ya Allah, dan dengan memuji-Mu. Aku bersaksi bahwa tidak ada tuhan selain Engkau. Aku memohon ampun dan bertobat kepada-Mu. (HR. At-Tirmidzi)" }] },
    { id: "contoh-qalqalah", j: "Contoh: mengajarkan qalqalah di Jilid 4", blok: [
      { h: "Penanaman" }, { ol: ["Tulis اَبْ di papan, lalu tanyakan: \"Bagaimana membacanya?\"", "Dengarkan jawaban santri.", "Beri contoh: suara ba dipantulkan sedikit.", "Lanjutkan dengan اَجْ اَدْ اَطْ اَقْ.", "Tanyakan lagi untuk memastikan."] },
      { h: "Pemahaman" }, "Tulis beberapa kata dari surah yang sudah dihafal. Santri melingkari huruf yang dipantulkan.", { ay: [112, 1] }, { ay: [113, 1] },
      { h: "Keterampilan" }, "Baca bersama, per kelompok, lalu berdua. Setelah itu buka jilidnya.",
      { h: "Evaluasi" }, "Simak satu per satu. Tekankan bacaan qalqalahnya, jangan mengoreksi semua hal sekaligus.",
      { awas: ["Pantulannya terlalu keras sehingga terdengar seperti berharakat.", "Memantulkan huruf yang bukan qalqalah."] }, { bait: 24 }] },
  ],
};
export const konsep = {
  judul: "Penanaman Konsep Jilid 1 sampai 6", ar: "مَفَاهِيْمُ الْقِرَاءَةِ",
  sumber: "Bahan: panduan penanaman konsep metode Iqro' dari LPQ Al-Bir Boneoge yang dipakai pondok. Metode Iqro' disusun KH. As'ad Humam.",
  bagian: [["Jilid 1 dan 2", 2], ["Jilid 3", 2], ["Jilid 4", 2], ["Jilid 5", 5], ["Jilid 6", 3], ["Hafalan", 1]],
  halaman: [
    { id: "j1", j: "Jilid 1: huruf berharakat fathah", blok: [
      "Santri langsung membaca \"a, ba, ta\" tanpa mengeja \"alif fathah a\".",
      { pasang: ["اَ", "بَ", "تَ", "ثَ", "جَ", "حَ"] },
      { h: "Yang diperhatikan" }, { ul: ["Dibaca cepat, benar, dan tepat; semuanya pendek.", "Rahang atas dan bawah terbuka saat membaca \"a\".", "Bedakan huruf yang bunyinya mirip."] },
      { h: "Huruf yang sering tertukar" }, { pasang: ["ا — ع", "ح — ه", "س — ش", "ث — س", "ذ — ز", "ت — ط", "ك — ق", "د — ض"] },
      { ke: ["huruf", "hamzah", "Cara mengucapkan tiap huruf"] }, ...hafal(1)] },
    { id: "j2", j: "Jilid 2: bacaan panjang fathah", blok: [
      "Fathah yang diikuti alif dibaca panjang satu ayunan (dua harakat). Fathah berdiri juga dibaca panjang satu ayunan.",
      { tb: { k: ["Pendek", "Panjang", "Fathah berdiri"], r: [["بَ", "بَا", "بٰ"], ["مَ", "مَا", "مٰ"], ["قَ", "قَا", "قٰ"]] } },
      { ingat: "Gunakan gerakan tangan untuk satu ayunan, supaya panjangnya sama dari awal sampai akhir. Alif sesudah fathah berdiri tidak menambah panjang." },
      { awas: ["Bacaan pendek ikut dipanjangkan karena terbiasa berhenti di tiap huruf."] }, ...hafal(2)] },
    { id: "j3-kasrah", j: "Jilid 3: kasrah dan bacaan panjangnya", blok: [
      { tb: { k: ["Bacaan", "Contoh", "Cara membaca"], r: [["Kasrah", "بِ", "\"i\" yang jelas, rahang diturunkan, jangan miring ke \"e\""], ["Kasrah + ya sukun", "بِيْ", "Panjang satu ayunan"], ["Kasrah berdiri", "بِهٖ", "Panjang satu ayunan"]] } }, { ay: [106, 2] }, ...hafal(3)] },
    { id: "j3-dhammah", j: "Jilid 3: dhammah dan bacaan panjangnya", blok: [
      { tb: { k: ["Bacaan", "Contoh", "Cara membaca"], r: [["Dhammah", "بُ", "\"u\" yang jelas, bibir dimajukan, jangan miring ke \"o\""], ["Dhammah + waw sukun", "بُوْ", "Panjang satu ayunan"], ["Dhammah terbalik", "لَهٗ", "Panjang satu ayunan"]] } },
      { ingat: "Alif sesudah waw pada قَالُوْا tidak dibaca. Panjangnya tetap satu ayunan." }] },
    { id: "j4-tanwin", j: "Jilid 4: tanwin dan huruf lin", blok: [
      { h: "Tanwin" }, { tb: { k: ["Tanda", "Contoh", "Bunyi"], r: [["Fathatain", "بًا", "ban"], ["Kasratain", "بٍ", "bin"], ["Dhammatain", "بٌ", "bun"]] } }, "Alif pada fathatain tidak dibaca panjang.",
      { h: "Huruf lin" }, "Waw sukun atau ya sukun yang didahului fathah: بَوْ dan بَيْ. Dibaca lembut dan ditahan sejenak, tidak dipanjangkan.", { ay: [106, 1] }, ...hafal(4)] },
    { id: "j4-sukun", j: "Jilid 4: huruf sukun dan qalqalah", blok: [
      { tb: { k: ["Kelompok", "Huruf", "Cara membaca"], r: [["Qalqalah", "ب ج د ط ق", "Dipantulkan"], ["Dialirkan sedikit", "ل ن م ر ع", "Jelas, ditahan sebentar, tidak dipantulkan"], ["Huruf sukun lainnya", "س ش ف ح خ …", "Ditahan sesuai sifatnya, tidak dipantulkan"]] } },
      { pasang: ["اَبْ", "اَجْ", "اَدْ", "اَطْ", "اَقْ"] }, { ay: [111, 1] }, { ke: ["mengajar", "contoh-qalqalah", "Contoh urutan mengajar qalqalah"] }] },
    { id: "j5-waqaf", j: "Jilid 5: alif lam dan cara berhenti", blok: [
      { h: "Alif lam" }, "Pada awal bacaan alifnya dibaca: اَلْحَمْدُ. Bila didahului huruf lain, alifnya dilewati: وَالْحَمْدُ.",
      { h: "Cara berhenti" }, { tb: { k: ["Akhir kata", "Contoh", "Saat berhenti"], r: [["Berharakat atau tanwin", "الْعٰلَمِيْنَ", "Huruf akhirnya disukunkan"], ["Fathatain", "اَفْوَاجًا", "Dibaca \"a\" panjang satu ayunan"], ["Ta marbuthah", "حَامِيَةٌ", "Menjadi ha sukun"]] } }, { ay: [110, 2] }, { ay: [101, 11] }, { bait: 73 }] },
    { id: "j5-dengung", j: "Jilid 5: dengung", blok: [
      { tb: { k: ["Bacaan", "Contoh", "Cara membaca"], r: [["Nun atau mim bertasydid", "اِنَّ، ثُمَّ", "Dengung ditahan dua harakat"], ["Nun sukun atau tanwin bertemu م atau ن", "مِنْ مَّاۤءٍ", "Lebur, disertai dengung"], ["Mim sukun bertemu ب", "تَرْمِيْهِمْ بِحِجَارَةٍ", "Bibir dirapatkan ringan, disertai dengung"]] } }, { ay: [105, 4] }, { ay: [114, 6] }] },
    { id: "j5-tasydid", j: "Jilid 5: lam ta'rif dan tasydid", blok: [
      "Lam pada ال tidak dibaca ketika bertemu huruf syamsiyah. Bacaannya langsung masuk ke huruf bertasydid sesudahnya: وَالشَّمْسِ.",
      "Huruf bertasydid selain nun dan mim ditekan sejenak tanpa dengung.", { ay: [91, 1] }, { ay: [95, 1] }, ...hafal(5)] },
    { id: "j5-allah", j: "Jilid 5: lafaz Allah dan idgham tanpa dengung", blok: [
      { h: "Lafaz Allah" }, { tb: { k: ["Sebelumnya", "Contoh", "Lam dibaca"], r: [["Fathah atau dhammah", "نَصْرُ اللّٰهِ", "Tebal"], ["Kasrah", "بِسْمِ اللّٰهِ", "Tipis"]] } }, { ay: [110, 1] },
      { h: "Idgham tanpa dengung" }, "Nun sukun atau tanwin yang bertemu ل atau ر langsung lebur, tanpa dengung.", { ay: [104, 1] }] },
    { id: "j5-mad", j: "Jilid 5: bacaan panjang lebih dari dua harakat", blok: [
      { tb: { k: ["Bacaan", "Contoh", "Panjangnya"], r: [["Tanda mad (garis bergelombang)", "لَاۤ اَعْبُدُ", "Dua ayunan"], ["Mad bertemu tasydid", "وَلَا الضَّاۤلِّيْنَ", "Tiga ayunan"]] } }, "Waw pada اُولٰۤىِٕكَ tidak menambah panjang; \"u\"-nya tetap pendek.", { ay: [109, 2] }, { ay: [1, 7] },
      { ingat: "Satu ayunan sama dengan dua harakat." }] },
    { id: "j6-dengung", j: "Jilid 6: idgham bighunnah, iqlab, dan ikhfa'", blok: [
      { tb: { k: ["Bacaan", "Nun sukun atau tanwin bertemu", "Cara membaca"], r: [["Idgham bighunnah", "و ي (serta م ن di jilid 5)", "Lebur, disertai dengung"], ["Iqlab", "ب", "Nun berubah menjadi mim, disertai dengung"], ["Ikhfa'", "ت ث ج د ذ ز س ش ص ض ط ظ ف ق ك", "Samar, disertai dengung"]] } }, "Dengungnya ditahan satu ayunan (dua harakat).", { ay: [99, 7] }, { ay: [104, 4] }, { ay: [113, 2] }, ...hafal(6)] },
    { id: "j6-waqaf", j: "Jilid 6: cara berhenti yang lebih sulit", blok: [
      { tb: { k: ["Akhir kata", "Contoh", "Saat berhenti"], r: [["Nun bertasydid", "لَهُنَّ", "Dengungnya tetap ditahan"], ["Hamzah berfathatain", "مَاۤءً", "Dibaca \"a\" panjang satu ayunan"], ["Dua huruf sukun", "وَالْفَجْرِ", "Kedua huruf dibaca sukun, jelas satu per satu"], ["Qalqalah bertasydid", "وَتَبَّ", "Ditekan dulu, lalu dipantulkan"]] } }, { ay: [89, 1] }, { ay: [111, 1] }] },
    { id: "j6-muqathaah", j: "Jilid 6: huruf pembuka surah", blok: [
      "Huruf muqaththa'ah dibaca dengan nama hurufnya, bukan dirangkai menjadi kata.",
      { tb: { k: ["Huruf", "Panjangnya"], r: [["ح ي ط ه ر", "Satu ayunan (2 harakat)"], ["ن ق ص ع س ل ك م", "Tiga ayunan (6 harakat); 'ain boleh 4 atau 6"], ["ا", "Tidak dipanjangkan"]] } }, { ay: [2, 1] }, { ay: [19, 1] }, { ay: [36, 1] }, { ay: [68, 1] }] },
    { id: "hafalan", j: "Hafalan surah pendek tiap jilid", blok: [
      { tb: { k: ["Jilid", "Surah"], r: SURAH } }, "Hafalan ditambah sedikit demi sedikit di awal pertemuan, lalu diulang bersama sebelum pulang."] },
  ],
};
