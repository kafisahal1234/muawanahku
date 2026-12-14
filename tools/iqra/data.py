# Data menu "Buku Iqra" (v6.73) — metode mengajar 5 tahap & peta konsep per Jilid 1-6.
# Disusun ulang sendiri (bukan salin persis) dari dokumen pelatihan metode mengajar Iqra' pondok sendiri
# (peta konsep per halaman, tahapan pembelajaran, pembuka/penutup majelis). BUKAN halaman asli buku Iqra'
# cetakan (karya KH As'ad Humam, berhak cipta) — di sini hanya metode mengajar + ringkasan konsep per
# halaman, untuk membantu guru mengajar dan wali memahami "anak sedang belajar apa". Lihat
# tools/iqra/siapkan.py untuk cara membangun aset_iqra/iqra.json.

JILID = {}

JILID[1] = dict(
  judul="Mengenal huruf & harakat Fathah",
  ringkas="Membaca huruf berharakat fathah dengan cepat dan tepat tanpa mengeja.",
  konsep=[
    dict(hal="16", topik="Praktek Fathah", contoh="ba, ta, tsa, ja ...",
         penanaman="Fathah dibaca dengan membuka kedua rahang. Santri dilatih membaca langsung (tidak mengeja huruf-per-huruf) dengan cepat, benar, dan tepat."),
    dict(hal="16", topik="Membedakan huruf mirip", contoh="ba - ta - tsa / ja - cha - ha",
         penanaman="Santri dilatih membedakan huruf-huruf yang bentuk/bunyinya mirip agar tidak tertukar."),
  ])

JILID[2] = dict(
  judul="Mad Thobi'i dengan Alif",
  ringkas="Bunyi panjang 1 ayunan ketika fathah bertemu alif atau fathah berdiri.",
  konsep=[
    dict(hal="16", topik="Fathah + Alif", contoh="ba + ا = baa",
         penanaman="Fathah yang diikuti huruf Alif dibaca panjang 1 ayunan, contoh bunyi 'aa...', 'baa...'."),
    dict(hal="23", topik="Fathah berdiri", contoh="با (ditulis tanpa alif, fathah berdiri)",
         penanaman="Fathah berdiri bunyinya sama dengan fathah diikuti alif — tetap dibaca panjang 1 ayunan."),
    dict(hal="24", topik="Alif di tengah tidak dianggap", contoh="سجى dibaca sajaa",
         penanaman="Fathah berdiri dibaca panjang 1 ayunan; huruf alif yang tertulis di situ tidak ikut dianggap sebagai huruf tersendiri."),
  ])

JILID[3] = dict(
  judul="Kasrah, Dhommah & Mad Thobi'i",
  ringkas="Harakat kasrah (i) dan dhommah (u), beserta bentuk panjangnya (mad thobi'i) dengan Ya dan Waw sukun.",
  konsep=[
    dict(hal="3", topik="Kasrah", contoh="bi",
         penanaman="Kasrah dibaca 'i' — santri diingatkan untuk tidak membacanya miring/kurang jelas."),
    dict(hal="8", topik="Kasrah + Ya sukun", contoh="بي = bii",
         penanaman="Kasrah yang diikuti huruf Ya sukun dibaca panjang 1 ayunan."),
    dict(hal="10", topik="Kasrah berdiri", contoh="ه (kasrah berdiri) = hii",
         penanaman="Kasrah berdiri (ـِ ditulis tegak) dibaca panjang 1 ayunan, sama seperti kasrah + Ya sukun."),
    dict(hal="13", topik="Kasrah berdiri + alif tak dianggap", contoh="نى = nii",
         penanaman="Kasrah berdiri tetap dibaca panjang 1 ayunan; huruf alif yang menyertainya tidak dianggap."),
    dict(hal="16", topik="Dhommah", contoh="bu",
         penanaman="Dhommah dibaca 'u' dengan memajukan/memonyongkan kedua bibir."),
    dict(hal="20", topik="Dhommah + Waw sukun", contoh="بو = buu",
         penanaman="Dhommah yang diikuti huruf Waw sukun dibaca panjang 1 ayunan."),
    dict(hal="21", topik="Dhommah + Waw, alif tak dianggap", contoh="قالوا = qooluu",
         penanaman="Dhommah diikuti Waw sukun tetap dibaca panjang 1 ayunan; alif di akhir kata tidak dianggap/tidak dibaca."),
    dict(hal="22", topik="Dhommah berdiri", contoh="ـُ (dhommah berdiri) = uu",
         penanaman="Dhommah berdiri dibaca panjang 1 ayunan, sama seperti dhommah + Waw sukun."),
  ])

JILID[4] = dict(
  judul="Tanwin, Liin, huruf ditahan & Qalqalah",
  ringkas="Harakat tanwin, bunyi liin, huruf yang ditahan (ghunnah ringan), qalqalah, dan huruf sukun.",
  konsep=[
    dict(hal="3-7", topik="Tanwin", contoh="fathahtain = an, kasrotain = in, dhommahtain = un",
         penanaman="Fathahtain dibaca 'an' (alif di akhir tidak dianggap), kasrotain dibaca 'in', dhommahtain dibaca 'un'."),
    dict(hal="9-11", topik="Liin", contoh="bain, bau",
         penanaman="Fathah yang diikuti Ya sukun atau Waw sukun (bunyi liin) dibaca dengan sedikit ditahan, tidak terburu-buru."),
    dict(hal="13-16", topik="Tawassuth (huruf ditahan)", contoh="man, lam",
         penanaman="Mim sukun dan Nun sukun dalam posisi ini dibaca dengan sedikit ditahan."),
    dict(hal="18", topik="Qalqalah", contoh="ab, aj, ad, ath, aq",
         penanaman="Huruf Ba, Jim, Dal, Tha, Qaf yang sukun dibaca dengan dipantulkan (qalqalah)."),
    dict(hal="20-21", topik="Huruf sukun ditahan", contoh="at, ats, ah, akh, adz, ar, az, as, asy, ash, adh, azh, agh, af, ah, al",
         penanaman="Huruf-huruf berharakat sukun pada umumnya dibaca dengan ditahan sejenak."),
  ])

JILID[5] = dict(
  judul="Waqaf, Ghunnah, Lam Ta'rif & Lafazh Allah",
  ringkas="Cara berhenti (waqaf) di akhir kata, dengung (ghunnah) pada Nun/Mim, Alif-Lam Ta'rif, dan tafkhim-tarqiq Lam pada lafazh Allah.",
  konsep=[
    dict(hal="3", topik="Huruf sukun + alif sebelumnya", contoh="الحمد / والحمد",
         penanaman="Lam sukun tetap ditekan cara membacanya walaupun sebelumnya ada huruf alif — alif tersebut tidak dianggap/tidak mengubah bacaan."),
    dict(hal="5", topik="Waqaf pada harakat biasa", contoh="aamina → (waqaf) aamiin",
         penanaman="Jika huruf terakhir kata berharakat selain fathatain, saat diwaqafkan huruf itu dibaca sukun dan dipanjangkan 2 ayunan."),
    dict(hal="5", topik="Dhommah + Waw tanpa sukun", contoh="أولئك dibaca ulaaika",
         penanaman="Dhommah yang diikuti Waw tanpa tanda sukun dibaca pendek biasa — huruf Waw di situ tidak dianggap/tidak memanjangkan bacaan."),
    dict(hal="8", topik="Waqaf pada fathahtain", contoh="abadan → (waqaf) abadaa",
         penanaman="Jika huruf terakhir berharakat fathatain, saat diwaqafkan dibaca panjang 1 ayunan seperti fathah diikuti alif."),
    dict(hal="9", topik="Waqaf pada fathahtain (lanjutan)", contoh="aniyatan → (waqaf) aniyah",
         penanaman="Sama seperti di atas: fathatain yang diwaqafkan dibaca panjang 1 ayunan."),
    dict(hal="11", topik="Mad + tasydid saat waqaf", contoh="al-a'budu (dengan tanda mad panjang)",
         penanaman="Tanda mad (coret panjang) yang bertemu kondisi tertentu saat waqaf dibaca panjang 2 ayunan."),
    dict(hal="12", topik="Ghunnah pada huruf bertasydid", contoh="inna, amma",
         penanaman="Setiap Nun atau Mim yang bertasydid dibaca dengan dengung (ghunnah) yang dipanjangkan."),
    dict(hal="13", topik="Ghunnah: Nun sukun/tanwin bertemu Nun/Mim", contoh="man na'budu",
         penanaman="Nun sukun atau tanwin yang bertemu huruf Mim atau Nun dibaca dengung yang dipanjangkan (idgham bighunnah)."),
    dict(hal="14", topik="Lam Ta'rif bertemu huruf Syamsiyah", contoh="an-naas, an-nahaar",
         penanaman="Alif-Lam (Ta'rif) yang diikuti huruf bertasydid seperti Nun tidak dianggap/tidak dibaca (dileburkan ke huruf sesudahnya)."),
    dict(hal="16", topik="Tasydid selain Nun/Mim", contoh="kabbara, rattala",
         penanaman="Huruf bertasydid selain Nun dan Mim ditahan bacaannya sejenak (±1 detik)."),
    dict(hal="21", topik="Ghunnah: Mim sukun bertemu Ba", contoh="a kafartum bi...",
         penanaman="Mim sukun yang bertemu huruf Ba dibaca dengan dengung yang dipanjangkan (ikhfa' syafawi)."),
    dict(hal="24", topik="Lafazh Allah dibaca tebal", contoh="wallohu, rasulullohu",
         penanaman="Lafazh Allah yang didahului harakat fathah atau dhammah dibaca tebal (tafkhim)."),
    dict(hal="25", topik="Lafazh Allah dibaca tipis", contoh="billahi",
         penanaman="Lafazh Allah yang didahului harakat kasrah dibaca tipis (tarqiq)."),
    dict(hal="26", topik="Bila Ghunnah: Nun sukun/tanwin bertemu Ra/Lam", contoh="min robbihim, min laduni",
         penanaman="Nun sukun atau tanwin yang bertemu huruf Ra' atau Lam dibaca tanpa dengung (idgham bilaghunnah)."),
    dict(hal="29", topik="Mad bertemu tasydid", contoh="wa lad-dhoolliin",
         penanaman="Tanda mad yang bertemu huruf bertasydid dibaca panjang 3 ayunan (mad lazim)."),
  ])

JILID[6] = dict(
  judul="Ghunnah lanjutan, Mad, dua sukun & huruf Muqatta'ah",
  ringkas="Hukum dengung Nun sukun/tanwin yang lebih lengkap, bacaan saat berhenti pada dua huruf sukun, dan huruf-huruf di awal sebagian surah.",
  konsep=[
    dict(hal="3", topik="Ghunnah: Nun sukun/tanwin bertemu Waw/Ya", contoh="min waaqin, min yaqulu",
         penanaman="Nun sukun atau tanwin yang bertemu huruf Waw atau Ya' dibaca dengung yang dipanjangkan (idgham bighunnah)."),
    dict(hal="9", topik="Ghunnah: Nun sukun/tanwin bertemu Ba", contoh="min ba'di",
         penanaman="Nun sukun atau tanwin yang bertemu huruf Ba' dibaca dengung yang dipanjangkan (iqlab — bunyi berubah menjadi mim)."),
    dict(hal="13", topik="Ikhfa' (dengung samar)", contoh="min dzalika, an tasuuba, ...",
         penanaman="Nun sukun atau tanwin yang bertemu 15 huruf tertentu (Ta, Tsa, Jim, Dal, Dzal, Zay, Sin, Syin, Shad, Dhad, Tha, Zha, Fa, Qaf, Kaf) dibaca samar-samar dan ditahan 2 ayunan (ikhfa')."),
    dict(hal="23", topik="Nun bertasydid saat waqaf", contoh="lahunna → (waqaf) lahunn",
         penanaman="Jika huruf terakhir kata adalah Nun bertasydid, saat diwaqafkan cukup ditahan 1 ayunan."),
    dict(hal="24", topik="Mad pada Hamzah berharakat fathatain", contoh="maa-an → (waqaf) maa-aa",
         penanaman="Jika huruf terakhir adalah Hamzah berharakat fathatain, saat diwaqafkan dibaca 1 ayunan."),
    dict(hal="25", topik="Waqaf pada dua huruf sukun", contoh="al-fath, al-fajr",
         penanaman="Jika diwaqafkan pada kata yang berakhir dengan dua huruf sukun, kedua huruf tersebut tetap diberi sifat bacaannya masing-masing."),
    dict(hal="26", topik="Qalqalah saat waqaf + tasydid", contoh="bil haqqi, wa tabba, al-hajj",
         penanaman="Huruf Qaf, Ba, atau Jim yang bertasydid lalu diwaqafkan dibaca ditekan sekaligus dipantulkan (qalqalah kubra)."),
    dict(hal="28", topik="Huruf Muqatta'ah", contoh="الم dieja Alif-Laam-Miim",
         penanaman="Huruf-huruf di awal sebagian surah (Muqatta'ah) dibaca dengan mengeja nama hurufnya satu per satu, bukan dirangkai seperti kata biasa."),
  ])

# Pembagian hafalan surat pendek per jilid (dari dokumen yang sama) — sebagai target hafalan pendamping,
# BUKAN pengganti kurikulum tahfidz pondok yang sudah berjalan.
HAFALAN_JILID = {
  1: ["An-Naas", "Al-Falaq", "Al-Ikhlas", "Al-Lahab"],
  2: ["An-Nasr", "Al-Kafirun", "Al-Kautsar", "Al-Ma'un"],
  3: ["Quraisy", "Al-Fiil", "Al-Humazah", "Al-'Ashr"],
  4: ["At-Takatsur", "Al-Qari'ah", "Al-'Adiyat", "Az-Zalzalah"],
  5: ["Al-Bayyinah", "Al-Qadr", "Al-'Alaq"],
  6: ["At-Tin", "Al-Insyirah", "Adh-Dhuha"],
}

# ===================== METODE MENGAJAR (5 tahap + pembuka/penutup majelis) =====================
# Disusun ulang dari dokumen pelatihan metode mengajar Iqra' pondok (f7 "Tahapan Pembelajaran Jilid
# Iqra'" & f8 "Dauroh Tahsin — Tahapan Pembelajaran Metode Iqro"); berlaku umum untuk semua jilid.
METODE = dict(
  pembuka=dict(
    judul="Pembukaan Majelis",
    langkah=[
      "Ustadz/ustadzah duduk rapi menghadap santri, mengucapkan salam.",
      "Membaca Surat Al-Fatihah bersama-sama, diawali ta'awudz.",
      "Membaca doa pembuka belajar.",
      "Muraja'ah (mengulang) hafalan surat pendek sesuai target jilid santri.",
    ],
    doa=[
      dict(arab="رَبِّ اغْفِرْ لِي وَلِوَالِدَيَّ وَلِلْمُؤْمِنِينَ يَوْمَ يَقُومُ الْحِسَابُ",
           arti="Ya Rabb, ampunilah aku, kedua orang tuaku, dan seluruh orang beriman pada hari diadakannya perhitungan amal."),
      dict(arab="رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي وَاحْلُلْ عُقْدَةً مِنْ لِسَانِي يَفْقَهُوا قَوْلِي",
           arti="Ya Rabb, lapangkanlah dadaku, mudahkanlah urusanku, dan lepaskanlah kekakuan lidahku agar mereka memahami perkataanku."),
    ]),
  tahap=[
    dict(no=1, nama="Penanaman", tujuan="Mengenalkan konsep bacaan baru.",
         langkah=[
           "Apersepsi: mengaitkan dengan bacaan yang sudah dikuasai sebelumnya.",
           "Menggali kemampuan santri membaca contoh bunyi yang akan diajarkan.",
           "Guru mencontohkan bacaan yang benar (biasanya diulang 3×) sebagai penanaman konsep.",
           "Santri membaca bersama-sama menirukan contoh.",
           "Guru memastikan konsepnya sudah tersampaikan ke semua santri sebelum lanjut.",
         ]),
    dict(no=2, nama="Pemahaman", tujuan="Memastikan santri mengenali pola bacaan, bukan sekadar menghafal bunyi.",
         langkah=[
           "Guru menunjuk atau melingkari contoh bacaan yang baru ditanamkan di halaman buku.",
           "Ditekankan bagian mana yang nanti akan dievaluasi pada jilid tersebut.",
         ]),
    dict(no=3, nama="Keterampilan", tujuan="Melatih kelancaran lewat pengulangan bertahap dan bervariasi.",
         langkah=[
           "Membaca baris contoh bersama-sama dari atas sampai bawah.",
           "Membaca berkelompok (kanan, kiri, depan) bergantian, 2 putaran.",
           "Membaca berpasangan (per 2 santri), 2 putaran.",
           "Membuka halaman yang akan dievaluasi, lalu mengulang pola yang sama: bersama-sama, berkelompok, berpasangan.",
         ]),
    dict(no=4, nama="Evaluasi", tujuan="Menilai kesiapan santri naik ke halaman/jilid berikutnya.",
         langkah=[
           "Dilakukan maksimal ±25 menit per santri/kelompok kecil.",
           "Evaluasi TIDAK dilakukan jika tahap Keterampilan belum tuntas dikuasai — santri mengulang tahap Keterampilan dulu.",
         ]),
    dict(no=5, nama="Penutup", tujuan="Mengakhiri sesi dengan drill, nasihat, dan doa.",
         langkah=[
           "Drill alat peraga dan hafalan surat pendek hari itu.",
           "Memberi nasihat singkat (dan tugas di rumah bila diperlukan).",
           "Membaca doa penutup majelis, lalu salam.",
         ]),
  ],
  penutup=dict(
    judul="Penutup Majelis",
    doa=dict(arab="سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا أَنْتَ أَسْتَغْفِرُكَ وَأَتُوبُ إِلَيْكَ وَالْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ",
             arti="Maha Suci Engkau ya Allah, dan dengan memuji-Mu aku bersaksi tidak ada tuhan selain Engkau, aku memohon ampun dan bertaubat kepada-Mu. Segala puji bagi Allah, Tuhan semesta alam. (Doa kaffaratul majelis)")),
)
