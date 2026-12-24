// v10.0 Bacaan "Pengantar Ilmu Tajwid & Makharijul Huruf". Ditulis ulang dengan kalimat sendiri; bahan disebut di `sumber`.
// Jenis blok: lihat src/ebook.js (Blok).
const TA = "اَعُوْذُ بِاللّٰهِ مِنَ الشَّيْطٰنِ الرَّجِيْمِ", BS = "بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ";
export default {
  judul: "Pengantar Ilmu Tajwid & Makharijul Huruf", ar: "مَدْخَلٌ اِلٰى عِلْمِ التَّجْوِيْدِ",
  sumber: "Bahan: buku pengantar Ilmu Tajwid dan Makharijul Huruf riwayat Hafsh dari 'Ashim yang dipakai pondok.",
  bagian: [["Mengenal ilmu tajwid", 6], ["Isti'adzah & basmalah", 8], ["Huruf & makhraj", 8], ["Lima makhraj", 9]],
  halaman: [
    { id: "hafsh", j: "Bacaan yang kita pakai: Hafsh dari 'Ashim", blok: [
      "Al-Qur'an yang kita baca sehari-hari di Indonesia mengikuti qiraah Imam 'Ashim melalui riwayat Imam Hafsh. Bacaan ini tidak disusun sendiri, tetapi diterima dari guru ke guru sampai kepada Rasulullah ﷺ.",
      { h: "Siapa Imam Hafsh?" },
      { tb: { k: ["", ""], r: [["Nama", "Abu 'Umar Hafsh bin Sulaiman bin Al-Mughirah Al-Asadi Al-Kufi"], ["Lahir", "90 H"], ["Wafat", "180 H"], ["Guru", "Imam 'Ashim bin Abin Najud"]] } },
      { h: "Jalur gurunya" },
      { ol: ["Rasulullah ﷺ", "Sayyidina Ali bin Abi Thalib", "Abu Abdurrahman As-Sulami", "Imam 'Ashim bin Abin Najud", "Imam Hafsh bin Sulaiman"] },
      { ingat: "Karena bacaan Al-Qur'an diterima dari lisan guru, buku hanya membantu. Bacaan tetap perlu disimak dan dibetulkan guru." }] },
    { id: "tajwid", j: "Arti, manfaat, dan hukum tajwid", blok: [
      "Menurut bahasa, tajwid berarti memperbagus. Menurut istilah, tajwid adalah mengeluarkan setiap huruf dari tempat keluarnya dengan memberikan hak dan mustahaknya.",
      { tb: { k: ["Istilah", "Maksudnya"], r: [["Hak huruf", "Sifat yang selalu melekat, misalnya syiddah, jahr, isti'la, ithbaq, dan qalqalah."], ["Mustahak huruf", "Sifat yang muncul karena sebab tertentu, misalnya tebal, tipis, dan ikhfa'."]] } },
      { h: "Manfaatnya" }, "Menjaga lisan dari kesalahan ketika membaca Al-Qur'an.",
      { h: "Hukumnya" }, { ul: ["Mempelajari teorinya secara mendalam: fardhu kifayah.", "Membaca Al-Qur'an dengan benar: fardhu 'ain, kewajiban setiap muslim sesuai kemampuannya."] },
      { ay: [73, 4] }, { bait: 27 }] },
    { id: "lahn", j: "Lahn: kesalahan membaca", blok: [
      "Kesalahan dalam membaca Al-Qur'an disebut lahn. Ada dua macam.",
      { tb: { k: ["", "Lahn jaliy (jelas)", "Lahn khafiy (samar)"], r: [["Kesalahannya", "Pada huruf, harakat, atau kata", "Pada kesempurnaan kaidah tajwid"], ["Akibatnya", "Dapat mengubah arti atau susunan kata", "Tidak mengubah arti"], ["Yang mengetahui", "Orang yang bisa membaca Al-Qur'an pada umumnya", "Orang yang mempelajari tajwid"]] } },
      "Dua halaman berikutnya menjelaskan contoh dan hukumnya."] },
    { id: "lahn-jaliy", j: "Lahn jaliy, kesalahan yang jelas", blok: [
      { h: "Pada huruf" }, { ul: ["Mengganti huruf, misalnya ح dibaca ه.", "Menambah huruf, misalnya membaca panjang di tempat yang pendek.", "Mengurangi huruf, misalnya membaca pendek di tempat yang panjang."] },
      { h: "Pada harakat" }, { ul: ["Mengganti harakat, misalnya fathah dibaca dhammah.", "Menyukunkan huruf yang berharakat.", "Memberi harakat pada huruf yang sukun."] },
      { h: "Pada kata" }, "Mengganti, menambah, atau mengurangi kata.",
      { h: "Hukumnya" }, "Haram bila disengaja. Orang yang belum bisa wajib terus belajar sampai bacaannya benar.",
      { ingat: "Contoh yang sering terjadi di Al-Fatihah: اَنْعَمْتَ (Engkau beri nikmat) dibaca اَنْعَمْتُ (aku beri nikmat). Satu harakat sudah mengubah arti." }] },
    { id: "lahn-khafiy", j: "Lahn khafiy, kesalahan yang samar", blok: [
      "Kesalahan ini tidak mengubah arti, tetapi mengurangi kesempurnaan bacaan.",
      { awas: ["Mad kurang atau lebih dari ukurannya.", "Memantulkan huruf yang bukan huruf qalqalah, misalnya غ pada الْمَغْضُوْبِ.", "Bacaan ikhfa' dibaca jelas.", "Dengung kurang dari semestinya.", "Menebalkan huruf yang seharusnya tipis, misalnya ra pada فِرْعَوْنَ.", "Bacaan panjang bercampur dengung, misalnya pada جَاۤءَ."] },
      { h: "Hukumnya" }, "Bila disengaja, sebagian ulama menghukuminya haram dan sebagian makruh. Orang yang lupa atau belum tahu tidak berdosa insyaallah, tetapi tetap perlu belajar."] },
    { id: "tempo", j: "Cepat lambatnya bacaan", blok: [
      { tb: { k: ["Tingkatan", "Kecepatannya", "Cocok untuk"], r: [["Tahqiq", "Pelan dan teliti", "Belajar dan mengajar"], ["Tadwir", "Pertengahan", "Bacaan sehari-hari dan shalat"], ["Hadr", "Cepat, tetap bertajwid", "Muraja'ah hafalan"]] } },
      "Ketiganya boleh dipakai selama bacaannya tartil, yaitu huruf dan hukumnya tetap terjaga. Panjang mad dan dengung menyesuaikan kecepatannya.",
      { awas: ["Saat pelan: harakat terlalu ditarik sehingga menjadi bacaan panjang.", "Saat cepat: harakat, dengung, atau mad ada yang hilang."] }] },
    { id: "istiadzah", j: "Isti'adzah: arti, hukum, dan lafaznya", blok: [
      { ar: TA, tr: "Aku berlindung kepada Allah dari godaan setan yang terkutuk." },
      "Isti'adzah berarti memohon perlindungan kepada Allah. Dibaca ketika hendak membaca Al-Qur'an, dan bukan bagian dari Al-Qur'an.",
      { ay: [16, 98] },
      { h: "Hukumnya" }, "Menurut mayoritas ulama hukumnya sunnah. Sebagian ulama menghukuminya wajib karena ayat di atas berbentuk perintah.",
      { h: "Lafaznya" }, "Ada beberapa lafaz yang diriwayatkan. Lafaz di atas adalah yang dipilih para ulama qiraah karena paling dekat dengan ayat An-Nahl.",
      { h: "Faedahnya" }, "Membersihkan hati dan lisan sebelum membaca, serta menjadi tanda bahwa yang dibaca sesudahnya adalah Al-Qur'an."] },
    { id: "istiadzah-cara", j: "Isti'adzah: dikeraskan atau dipelankan?", blok: [
      { tb: { k: ["Dikeraskan", "Dipelankan"], r: [["Membaca dengan suara keras dan ada yang mendengarkan", "Membaca dengan suara pelan"], ["Mendapat giliran pertama dalam kelompok", "Mendapat giliran kedua dan seterusnya"], ["", "Membaca sendirian"], ["", "Di dalam shalat"]] } },
      { h: "Bila bacaan terputus" },
      { tb: { k: ["Sebabnya", "Isti'adzah diulang?"], r: [["Hal di luar bacaan, misalnya mengobrol", "Ya, diulang"], ["Hal yang berhubungan dengan bacaan: tafsir, sujud tilawah, dibetulkan guru", "Tidak perlu"], ["Terpaksa: batuk, bersin, lupa", "Tidak perlu"]] } }] },
    { id: "basmalah", j: "Basmalah: kapan dibaca?", blok: [
      { ar: BS, tr: "Dengan nama Allah Yang Maha Pengasih lagi Maha Penyayang." },
      { ul: ["Dibaca di awal setiap surah, kecuali At-Taubah.", "Di tengah surah boleh dibaca dan boleh ditinggalkan.", "Basmalah di tengah surah An-Naml ayat 30 disepakati bagian dari ayat."] },
      { ay: [27, 30] },
      { h: "Mengapa At-Taubah tanpa basmalah?" }, "Para sahabat tidak menulisnya karena Rasulullah ﷺ tidak memerintahkannya. Diriwayatkan pula dari Sayyidina Ali bahwa basmalah mengandung keamanan, sedangkan awal At-Taubah berisi pemutusan perjanjian."] },
    { id: "basmalah-ayat", j: "Apakah basmalah termasuk ayat Al-Fatihah?", blok: [
      "Para ulama penghitung ayat berbeda pendapat, tetapi semuanya sepakat Al-Fatihah tujuh ayat.",
      { tb: { k: ["Hitungan", "Basmalah", "Imam qiraahnya"], r: [["Makkah dan Kufah", "Ayat pertama", "Ibnu Katsir, 'Ashim, Hamzah, Al-Kisa'i"], ["Madinah, Syam, Bashrah", "Bukan ayat tersendiri", "Nafi', Ibnu 'Amir, Abu 'Amr"]] } },
      { ingat: "Kita membaca riwayat Hafsh dari 'Ashim, jadi basmalah dihitung sebagai ayat pertama Al-Fatihah. Ini sejalan dengan mazhab Syafi'i yang mewajibkan membacanya dalam shalat." }, { ay: [1, 1] }] },
    { id: "awal-surah", j: "Memulai dari awal surah: empat cara", blok: [
      "Ketika memulai dari awal surah, ada tiga bacaan: isti'adzah, basmalah, dan awal surah. Boleh memilih salah satu dari empat cara.",
      { tb: { k: ["Cara", "Isti'adzah", "Basmalah", "Awal surah"], r: [["Putus semua", "berhenti", "berhenti", "mulai"], ["Sambung semua", "sambung", "sambung", "lanjut"], ["Putus, lalu sambung", "berhenti", "sambung", "lanjut"], ["Sambung, lalu putus", "sambung", "berhenti", "mulai"]] } },
      { h: "Khusus awal At-Taubah" }, "Tanpa basmalah, jadi hanya ada dua cara: berhenti setelah isti'adzah, atau langsung menyambungnya dengan ayat pertama."] },
    { id: "tengah-surah", j: "Memulai dari tengah surah", blok: [
      { h: "Dengan basmalah" }, "Berlaku empat cara yang sama seperti awal surah.",
      { h: "Tanpa basmalah" }, "Ada dua cara: berhenti setelah isti'adzah, atau menyambungnya dengan ayat.",
      { awas: ["Menyambung isti'adzah langsung dengan ayat yang diawali lafaz Allah atau menyebut Rasulullah, karena terdengar seolah-olah menyambung dari kata \"setan yang terkutuk\". Berhentilah dulu, atau bacalah basmalah.", "Menyambung basmalah langsung dengan ayat yang diawali penyebutan setan atau laknat."] },
      { h: "Contoh untuk latihan" }, "Cobalah memulai dari ayat ini dengan keempat cara.", { ay: [78, 31] }] },
    { id: "dua-surah", j: "Menyambung dua surah", blok: [
      "Dari akhir satu surah ke awal surah berikutnya ada tiga cara yang boleh dan satu yang tidak boleh.",
      { tb: { k: ["Akhir surah", "Basmalah", "Awal surah", "Hukum"], r: [["berhenti", "berhenti", "mulai", "Boleh"], ["berhenti", "sambung", "lanjut", "Boleh"], ["sambung", "sambung", "lanjut", "Boleh"], ["sambung", "berhenti", "mulai", "Tidak boleh"]] } },
      { ingat: "Cara terakhir tidak boleh karena basmalah menjadi seperti penutup surah sebelumnya, padahal ia pembuka surah." },
      { h: "Contoh untuk latihan" }, "Dari akhir Al-Kafirun ke awal An-Nasr.", { ay: [109, 6] }, { ay: [110, 1] }] },
    { id: "anfal-taubah", j: "Dari Al-Anfal ke At-Taubah", blok: [
      "Di antara dua surah ini tidak ada basmalah. Ada tiga cara.",
      { ol: ["Berhenti (waqaf) dengan mengambil napas, lalu mulai At-Taubah.", "Saktah, yaitu berhenti sejenak tanpa mengambil napas.", "Menyambungnya langsung."] },
      { ay: [8, 75] }, { ay: [9, 1] }] },
    { id: "hijaiyah", j: "Huruf hijaiyah dan huruf abjad", blok: [
      { tb: { k: ["", "Hijaiyah", "Abjadiyah"], r: [["Jumlah", "29 huruf", "28 huruf"], ["Dilihat dari", "Bunyi yang diucapkan", "Bentuk yang ditulis"], ["Urutannya", "ا ب ت ث ج …", "ا ب ج د ه و ز …"]] } },
      "Selisih satu huruf itu berasal dari hamzah dan alif. Keduanya sering ditulis dengan bentuk yang mirip, tetapi bunyinya berbeda: hamzah keluar dari tenggorokan, sedangkan alif hanyalah tanda panjang.",
      { ke: ["huruf", "alif-lam", "Mengapa alif ditulis لا"] }] },
    { id: "keadaan", j: "Keadaan huruf: berharakat, sukun, bertasydid", blok: [
      { tb: { k: ["Keadaan", "Contoh", "Penjelasan"], r: [["Berharakat", "بَ بِ بُ", "Diucapkan dengan fathah, kasrah, atau dhammah"], ["Sukun", "اَبْ", "Tidak berharakat"], ["Bertasydid", "اَبَّ", "Dua huruf yang sama: yang pertama sukun, yang kedua berharakat"]] } },
      "Huruf bertasydid perlu ditahan sejenak pada bagian sukunnya sebelum masuk ke harakatnya."] },
    { id: "makhraj", j: "Arti makhraj", blok: [
      "Makhraj berarti tempat keluar. Makharijul huruf adalah tempat-tempat keluarnya huruf ketika diucapkan, yang membedakan satu huruf dari huruf lain.",
      { h: "Dua jenis makhraj" },
      { tb: { k: ["Jenis", "Penjelasan", "Contoh"], r: [["Muhaqqaq (pasti)", "Bersandar pada bagian tertentu di tenggorokan, lidah, atau bibir", "د"], ["Muqaddar (perkiraan)", "Tidak bersandar pada satu titik", "Alif mad"]] } }, { bait: 9 }] },
    { id: "cari-makhraj", j: "Cara menemukan makhraj sebuah huruf", blok: [
      { ol: ["Sukunkan hurufnya, atau beri tasydid.", "Letakkan hamzah berharakat di depannya, misalnya اَمْ.", "Ucapkan, lalu rasakan di mana suaranya tertahan. Di situlah makhrajnya."] },
      "Untuk huruf mad, beri harakat yang sesuai pada huruf sebelumnya: بَا بِيْ بُوْ.",
      { h: "Coba sendiri" }, { pasang: ["اَبْ", "اَقْ", "اَعْ", "اَلْ", "اَفْ", "اَشْ"] }] },
    { id: "organ", j: "Bagian mulut yang bekerja", blok: [
      { peta: 1 },
      { tb: { k: ["Bagian", "Letaknya"], r: [["Gusi", "Di atas gigi seri atas"], ["Langit-langit keras", "Bagian depan yang bertulang"], ["Langit-langit lunak", "Bagian belakang yang lembut"], ["Lahah (anak tekak)", "Ujung langit-langit lunak yang menggantung"], ["Ujung lidah", "Bagian lidah paling depan"], ["Tengah lidah", "Di bawah langit-langit keras"], ["Pangkal lidah", "Di bawah langit-langit lunak"], ["Akar lidah", "Bagian paling belakang, menghadap tenggorokan"], ["Tepi lidah", "Sisi kiri dan kanan"]] } }] },
    { id: "gigi", j: "Nama-nama gigi", blok: [
      "Nama gigi sering disebut dalam penjelasan makhraj. Urutannya dari depan ke belakang:",
      { tb: { k: ["Nama", "Artinya", "Jumlah"], r: [["Tsanaya", "Gigi seri tengah", "4"], ["Rabā'iyat", "Gigi seri samping", "4"], ["Anyab", "Gigi taring", "4"], ["Dhawahik", "Geraham depan", "4"], ["Thawahin", "Geraham besar", "12"], ["Nawajidz", "Geraham bungsu", "4"]] } },
      { ingat: "Yang paling sering dipakai adalah tsanaya 'ulya, yaitu dua gigi seri tengah bagian atas." }] },
    { id: "suara", j: "Bagaimana suara huruf terjadi", blok: [
      "Suara adalah getaran yang sampai ke telinga. Telinga manusia umumnya menangkap getaran sekitar 20 sampai 20.000 kali per detik. Suara huruf terjadi dengan tiga cara.",
      { tb: { k: ["Keadaan huruf", "Cara terjadinya"], r: [["Sukun", "Dua bagian mulut bertemu, misalnya kedua bibir pada اَبْ"], ["Berharakat", "Dua bagian yang bertemu itu berpisah, diikuti gerak harakatnya: mulut membuka, rahang turun, atau bibir maju"], ["Mad dan lin", "Pita suara bergetar dan suaranya mengalir di rongga mulut"]] } }] },
    { id: "lima", j: "Lima makhraj utama", blok: [
      "Para ulama membagi makhraj menjadi lima tempat utama dengan tujuh belas tempat rinci. Inilah pendapat yang dipilih Imam Ibnul Jazari.",
      { tb: { k: ["Makhraj utama", "Letaknya", "Tempat rinci", "Hurufnya"], r: [["Al-Jauf", "Rongga mulut & tenggorokan", "1", "3 huruf mad"], ["Al-Halq", "Tenggorokan", "3", "6 huruf"], ["Al-Lisan", "Lidah", "10", "18 huruf"], ["Asy-Syafatan", "Dua bibir", "2", "4 huruf"], ["Al-Khaisyum", "Pangkal hidung", "1", "Dengung"]] } },
      { h: "Supaya mudah diingat" }, "Bayangkan sebuah penginapan dengan lima ruang besar dan tujuh belas kamar. Setiap huruf pulang ke kamarnya sendiri. Ada kamar yang dihuni satu huruf, ada yang dihuni tiga huruf bersaudara, seperti ط د ت."] },
    { id: "jauf", ar: "الْجَوْفُ", j: "Al-Jauf: rongga mulut dan tenggorokan", blok: [
      "Satu tempat untuk tiga huruf mad: alif setelah fathah, waw sukun setelah dhammah, dan ya sukun setelah kasrah.",
      { g: ["jauf"] },
      "Huruf-hurufnya disebut jaufiyyah (berasal dari rongga), hawaiyyah (berakhir bersama udara), dan maddiyyah (dibaca panjang).", { ay: [11, 49] },
      { bait: 10 }, { ke: ["huruf", "mad", "Huruf mad selengkapnya"] }] },
    { id: "halq", ar: "الْحَلْقُ", j: "Al-Halq: tenggorokan", blok: [
      { g: ["halq1", "halq2", "halq3"] },
      { tb: { k: ["Tempat", "Huruf", "Yang bekerja"], r: [["Bawah (aqsha)", "ء ه", "Pita suara"], ["Tengah (wasath)", "ع ح", "Katup tenggorokan: pada ع menyentuh, pada ح hanya mendekat"], ["Atas (adna)", "غ خ", "Pangkal lidah dengan langit-langit lunak"]] } },
      { awas: ["Membaca غ dan خ dengan getaran seperti mendengkur."] }, { bait: 11 },
      { hf: ["hamzah", "haa", "ain", "ha", "ghain", "kha"] }] },
    { id: "lisan-pangkal", ar: "اللِّسَانُ", j: "Al-Lisan: pangkal lidah (ق ك)", blok: [
      { g: ["qaf", "kaf"] },
      { tb: { k: ["Huruf", "Tempatnya"], r: [["ق", "Pangkal lidah paling belakang dengan langit-langit lunak"], ["ك", "Sedikit di depannya, dengan perbatasan langit-langit lunak dan keras"]] } },
      "Keduanya disebut huruf lahawiyyah karena dekat dengan lahah (anak tekak).", { bait: 12 }, { hf: ["qaf", "kaf"] }] },
    { id: "lisan-tengah", ar: "اللِّسَانُ", j: "Al-Lisan: tengah dan tepi lidah (ج ش ي ض)", blok: [
      { g: ["tengah", "dhad"] },
      { tb: { k: ["Huruf", "Tempatnya"], r: [["ج ش ي", "Tengah lidah dengan langit-langit. Pada ج menempel, pada ش dan ي hanya mendekat. Disebut huruf syajriyyah."], ["ض", "Tepi lidah dengan geraham atas, boleh sisi kiri, kanan, atau keduanya."]] } },
      { bait: 13 }, { hf: ["jim", "syin", "ya", "dhad"] }] },
    { id: "lisan-depan", ar: "اللِّسَانُ", j: "Al-Lisan: ujung lidah dan gusi (ل ن ر)", blok: [
      { g: ["lam", "nun", "ra"] },
      { tb: { k: ["Huruf", "Tempatnya"], r: [["ل", "Tepi depan sampai ujung lidah dengan gusi atas"], ["ن", "Ujung lidah dengan gusi dua gigi seri atas, disertai dengung dari hidung"], ["ر", "Ujung lidah sedikit ke punggungnya dengan gusi, sisakan celah kecil"]] } },
      "Ketiganya disebut huruf dzalqiyyah. Pada lam yang tebal, tengah lidah melengkung ke bawah dan pangkalnya naik.", { bait: 14 }, { hf: ["lam", "nun", "ra"] }] },
    { id: "lisan-ujung", ar: "اللِّسَانُ", j: "Al-Lisan: ujung lidah dan gigi", blok: [
      { g: ["tha", "shad", "tsa"] },
      { tb: { k: ["Huruf", "Tempatnya", "Sebutannya"], r: [["ط د ت", "Ujung lidah dengan pangkal gigi seri atas", "Nith'iyyah"], ["ص ز س", "Ujung lidah di belakang gigi seri bawah, ada celah", "Asaliyyah, huruf berdesis"], ["ظ ذ ث", "Ujung lidah dengan ujung gigi seri atas", "Litsawiyyah"]] } },
      { ingat: "Huruf-huruf yang satu tempat dibedakan oleh sifatnya. Contohnya ط dan ت: tempatnya sama, tetapi ط tebal dan ت tipis." }, { bait: 16 },
      { hf: ["tha", "dal", "ta", "shad", "zay", "sin", "zha", "dzal", "tsa"] }] },
    { id: "syafatan", ar: "الشَّفَتَانِ", j: "Asy-Syafatan: dua bibir", blok: [
      { g: ["fa", "bibir"] },
      { tb: { k: ["Huruf", "Tempatnya"], r: [["ف", "Bibir bawah dengan ujung gigi seri atas"], ["ب", "Kedua bibir dirapatkan kuat"], ["م", "Kedua bibir dirapatkan lembut"], ["و", "Kedua bibir dimajukan dan sedikit terbuka"]] } }, { bait: 19 }, { hf: ["fa", "ba", "mim", "waw"] }] },
    { id: "khaisyum", ar: "الْخَيْشُوْمُ", j: "Al-Khaisyum: pangkal hidung", blok: [
      { g: ["hidung"] }, "Dari sini keluar dengung (ghunnah). Dengung terdengar jelas pada:",
      { ul: ["Nun dan mim bertasydid.", "Nun sukun atau tanwin yang dibaca idgham bighunnah, iqlab, dan ikhfa'.", "Mim sukun yang bertemu ب (ikhfa' syafawi) dan bertemu م (idgham mimi)."] },
      { h: "Cara mengeceknya" }, "Ucapkan dengungnya, lalu pencet hidung. Bila suaranya berhenti, dengungnya sudah benar keluar dari hidung.", { bait: 19 }] },
    { id: "rangkuman", j: "Rangkuman 17 makhraj", blok: [
      { peta: 1 },
      { tb: { k: ["No.", "Tempat", "Huruf"], r: [["1", "Rongga mulut & tenggorokan", "ا و ي (mad)"], ["2", "Tenggorokan bawah", "ء ه"], ["3", "Tenggorokan tengah", "ع ح"], ["4", "Tenggorokan atas", "غ خ"], ["5", "Pangkal lidah belakang", "ق"], ["6", "Pangkal lidah depan", "ك"], ["7", "Tengah lidah", "ج ش ي"], ["8", "Tepi lidah & geraham", "ض"], ["9", "Tepi depan lidah & gusi", "ل"], ["10", "Ujung lidah & gusi", "ن"], ["11", "Ujung lidah & gusi, ada celah", "ر"], ["12", "Ujung lidah & pangkal gigi seri atas", "ط د ت"], ["13", "Ujung lidah & gigi seri bawah", "ص ز س"], ["14", "Ujung lidah & ujung gigi seri atas", "ظ ذ ث"], ["15", "Bibir bawah & gigi seri atas", "ف"], ["16", "Kedua bibir", "ب م و"], ["17", "Pangkal hidung", "Dengung"]] } },
      { ke: ["huruf", "hamzah", "Pelajari huruf satu per satu"] }] },
  ],
};
