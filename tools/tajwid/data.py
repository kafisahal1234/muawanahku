# Data menu "Tajwid" (v6.73) — Makharijul Huruf, Sifat Huruf, rujukan Nazham Jazariyah.
# Disusun ulang sendiri (bukan salin persis) dari beberapa buku/modul tajwid cetak & slide pelatihan guru
# (sebagai referensi silang untuk kecocokan istilah), lalu diperiksa ulang terhadap Nazham Muqaddimah
# Al-Jazariyah karya Imam Ibnul Jazari (matan klasik, bukan terjemahan pihak lain). Tanpa nama/logo/kontak
# lembaga mana pun — lihat tools/tajwid/siapkan.py untuk cara membangun aset_tajwid/tajwid.json.
HURUF = []

HURUF.append(dict(id="hamzah", nama="Hamzah", huruf="ء", kelompok="halq",
  makhraj="Tenggorokan paling dalam (pangkal tenggorokan).",
  cara="Saat sukun/tasydid: kedua pita suara dirapatkan sempurna sesaat. Saat berharakat: pita suara terbuka & bergetar, rahang dibuka sesuai fathah/kasrah, bibir dimonyongkan untuk dhammah.",
  sifat=["Jahr", "Syiddah", "Istifal", "Infitah", "Tarqiq"],
  kesalahan=[
    "Dibaca lemah sehingga mirip 'Ain saat sukun/tasydid",
    "Diucapkan dari pangkal lidah sehingga mirip Kaf",
    "Terlalu ditekan atau malah terlalu lemah (nyaris hilang) saat diwaqafkan",
    "Dipantulkan seperti qalqalah padahal hamzah bukan huruf qalqalah",
  ]))

HURUF.append(dict(id="ba", nama="Ba'", huruf="ب", kelompok="syafatain",
  makhraj="Kedua bibir (pada bagian gelembung bibir).",
  cara="Rapatkan kedua bibir dengan kuat tanpa celah, cukup pada bagian gelembung bibir saja.",
  sifat=["Jahr", "Syiddah", "Istifal", "Infitah", "Tarqiq", "Qalqalah (saat sukun/waqaf)"],
  kesalahan=[
    "Tidak dipantulkan (qalqalah) saat sukun atau diwaqafkan",
    "Rahang tidak dibuka saat berharakat, hanya mengandalkan bibir sehingga suara menebal",
    "Dialirkan saat bertasydid sehingga mirip mim bertasydid",
  ]))

HURUF.append(dict(id="ta", nama="Ta'", huruf="ت", kelompok="lisan",
  makhraj="Ujung lidah menempel ke pangkal dua gigi seri atas (bagian belakangnya).",
  cara="Tempelkan ujung lidah dengan kuat ke pangkal gigi seri atas, lepaskan dengan nafas ringan.",
  sifat=["Hams", "Syiddah", "Istifal", "Infitah", "Tarqiq"],
  kesalahan=[
    "Lidah terjepit di antara gigi atas-bawah, atau malah menempel ke langit-langit",
    "Nafas yang mengalir terlalu berlebihan atau malah tidak ada sama sekali",
    "Dipantulkan seperti qalqalah padahal bukan huruf qalqalah",
    "Menebal saat berharakat dhammah karena pangkal lidah ikut terangkat",
  ]))

HURUF.append(dict(id="tsa", nama="Tsa'", huruf="ث", kelompok="lisan",
  makhraj="Ujung lidah menyentuh ujung dua gigi seri atas.",
  cara="Ujung lidah menyentuh lembut ujung gigi seri atas, sedikit menjulur keluar.",
  sifat=["Hams", "Rakhawah", "Istifal", "Infitah", "Tarqiq"],
  kesalahan=[
    "Diucapkan dari makhraj Sin (ujung lidah di belakang gigi bawah)",
    "Lidah tidak dijulurkan sedikit pun sehingga bunyinya mirip Ta'",
    "Lidah dijulurkan atau dijepit berlebihan sehingga nafas yang mengalir terlalu besar",
  ]))

HURUF.append(dict(id="jim", nama="Jim", huruf="ج", kelompok="lisan",
  makhraj="Tengah lidah menempel ke langit-langit.",
  cara="Tempelkan tengah lidah dengan kuat dan sempurna ke langit-langit tanpa aliran nafas.",
  sifat=["Jahr", "Syiddah", "Istifal", "Infitah", "Tarqiq", "Qalqalah (saat sukun/waqaf)"],
  kesalahan=[
    "Diberi aliran nafas sehingga bunyinya mirip huruf 'C'",
    "Diucapkan dari ujung lidah sehingga mirip Dza atau Dal",
    "Rahang kurang terbuka sehingga qalqalah-nya tidak jelas / malah mirip bunyi 'E'",
  ],
  catatanKhusus="Perlu dilatih langsung di depan guru."))

HURUF.append(dict(id="ha-besar", nama="Ha'", huruf="ح", kelompok="halq",
  makhraj="Tengah tenggorokan.",
  cara="Mundurkan lidah (tanpa diangkat) sampai menyentuh tekak, menutup saluran ke hidung, membuka saluran ke mulut.",
  sifat=["Hams", "Rakhawah", "Istifal", "Infitah", "Tarqiq"],
  kesalahan=[
    "Diucapkan dari tenggorokan bawah sehingga mirip huruf Ha' kecil (ه)",
    "Diucapkan dari tenggorokan atas sehingga mirip Kha (خ)",
    "Dipantulkan seperti qalqalah padahal bukan huruf qalqalah",
    "Kurang jelas terutama saat bertemu huruf 'Ain atau Ha' kecil",
  ]))

HURUF.append(dict(id="kha", nama="Kha'", huruf="خ", kelompok="halq",
  makhraj="Tenggorokan atas, paling dekat ke arah mulut (sebelum tekak).",
  cara="Sempitkan jalur nafas di pita suara tanpa menggetarkannya, hanya menghasilkan bunyi gesekan.",
  sifat=["Hams", "Rakhawah", "Isti'la", "Infitah", "Tafkhim"],
  kesalahan=[
    "Dibaca tanpa menebalkan suara (datar), padahal Kha selalu tebal",
    "Berlebihan menebalkan terutama saat berharakat kasrah",
    "Dipantulkan seperti qalqalah padahal bukan huruf qalqalah",
  ]))

HURUF.append(dict(id="dal", nama="Dal", huruf="د", kelompok="lisan",
  makhraj="Ujung lidah dan pangkal gigi seri atas (sama dengan makhraj Ta').",
  cara="Tempelkan dengan kuat ujung lidah ke pangkal gigi seri atas hingga menghasilkan getaran suara.",
  sifat=["Jahr", "Syiddah", "Istifal", "Infitah", "Tarqiq", "Qalqalah (saat sukun/waqaf)"],
  kesalahan=[
    "Tidak dipantulkan (qalqalah) saat sukun asli atau waqaf",
    "Diucapkan dari punggung lidah sehingga mirip huruf D dalam bahasa Indonesia",
    "Menebal saat berharakat dhammah, terutama jika didahului huruf isti'la",
  ]))

HURUF.append(dict(id="dzal", nama="Dzal", huruf="ذ", kelompok="lisan",
  makhraj="Ujung lidah dan ujung gigi seri atas.",
  cara="Ujung lidah menyentuh lembut ujung gigi seri atas, sedikit menjulur keluar, ada aliran suara tanpa nafas.",
  sifat=["Jahr", "Rakhawah", "Istifal", "Infitah", "Tarqiq"],
  kesalahan=[
    "Lidah ditempelkan ke gigi bawah sehingga mirip huruf Za (ز)",
    "Lidah kurang menjulur sehingga mirip huruf Dal",
    "Pangkal lidah ikut terangkat sehingga menebal seperti huruf Zha (ظ)",
  ]))

HURUF.append(dict(id="ra", nama="Ra'", huruf="ر", kelompok="lisan",
  makhraj="Punggung ujung lidah dekat gusi dua gigi seri atas (lebih masuk sedikit dari makhraj Nun).",
  cara="Ujung lidah diposisikan dekat gusi gigi seri atas, hampir menempel, dengan celah kecil agar bergetar.",
  sifat=["Jahr", "Tawassuth (antara Syiddah-Rakhawah)", "umumnya Tafkhim (bisa Tarqiq pada kondisi tertentu)", "Takrir (bergetar ringan)"],
  kesalahan=[
    "Sisi lidah melebar menyentuh gusi gigi atas sehingga getarannya hilang (mirip huruf Lam)",
    "Getaran lidah dibuat berlebihan sehingga terdengar seperti huruf diulang-ulang",
    "Dibaca tebal/tipis terbalik dari seharusnya (Ra' punya kondisi tafkhim & tarqiq tersendiri)",
  ]))

HURUF.append(dict(id="zay", nama="Zay", huruf="ز", kelompok="lisan",
  makhraj="Ujung lidah dan bagian atas belakang dua gigi seri bawah.",
  cara="Ujung lidah didekatkan ke belakang gigi seri bawah, dengan dua gigi atas-bawah direnggangkan ringan, menahan aliran nafas sehingga menggetarkan pita suara.",
  sifat=["Jahr", "Rakhawah", "Istifal", "Infitah", "Tarqiq", "Shafir (desisan tajam)"],
  kesalahan=[
    "Desisannya tidak jelas sehingga mirip huruf Dzal",
    "Nafas ikut mengalir sehingga mirip huruf Sin",
    "Tidak dipantulkan (dibaca qalqalah) padahal Zay bukan huruf qalqalah",
  ]))

HURUF.append(dict(id="sin", nama="Sin", huruf="س", kelompok="lisan",
  makhraj="Ujung lidah dan bagian atas belakang dua gigi seri bawah (jarak sedikit lebih renggang dari Zay).",
  cara="Ujung lidah di belakang gigi seri bawah, celah antar gigi sedikit lebih renggang dari huruf Zay, sehingga nafas dan suara mengalir bersamaan.",
  sifat=["Hams", "Rakhawah", "Istifal", "Infitah", "Tarqiq", "Shafir (desisan tajam)"],
  kesalahan=[
    "Desisannya tidak jelas sehingga mirip huruf Tsa",
    "Jeda waktu kurang saat sukun/tasydid sehingga desisan tak sempurna",
    "Menebal sehingga mirip huruf Shad",
  ]))

HURUF.append(dict(id="syin", nama="Syin", huruf="ش", kelompok="lisan",
  makhraj="Tengah lidah dan langit-langit (tidak sampai menempel).",
  cara="Dekatkan tengah lidah ke langit-langit tanpa menempel, sambil menyebarkan nafas & suara di dalam mulut sampai terasa di gigi seri atas.",
  sifat=["Hams", "Rakhawah", "Istifal", "Infitah", "Tarqiq", "Tafasysyi (menyebar)"],
  kesalahan=[
    "Diucapkan dari makhraj Sin (ujung lidah), bukan tengah lidah",
    "Ditekan terlalu rapat ke langit-langit sehingga mirip huruf 'C'",
    "Jarak tengah lidah ke langit-langit terlalu jauh sehingga suaranya lemah",
    "Kedua bibir dimonyongkan seperti harakat dhammah, padahal cukup lidahnya saja",
  ]))

HURUF.append(dict(id="shad", nama="Shad", huruf="ص", kelompok="lisan",
  makhraj="Ujung lidah dan bagian belakang-atas dua gigi seri bawah (sama area dengan Sin), dengan tengah lidah terangkat ke langit-langit.",
  cara="Posisikan ujung lidah seperti Sin, tapi tengah & pangkal lidah dinaikkan ke langit-langit sehingga suara menebal.",
  sifat=["Hams", "Rakhawah", "Isti'la", "Ithbaq", "Tafkhim", "Shafir"],
  kesalahan=[
    "Tengah lidah tidak ikut naik sehingga bunyinya menipis mirip Sin",
    "Bibir dimonyongkan untuk menebalkan padahal yang menebalkan adalah lidah",
    "Aliran suara (rakhawah) kurang sehingga terdengar memantul",
    "Desisan (shafir) tidak jelas sehingga mirip huruf Tsa yang ditebalkan",
  ]))

HURUF.append(dict(id="dhad", nama="Dhad", huruf="ض", kelompok="lisan",
  makhraj="Salah satu sisi lidah (atau kedua sisi sekaligus) menempel ke gigi geraham atas.",
  cara="Tempelkan sisi lidah dari pangkal sampai ujungnya ke gigi geraham atas, sedikit ditarik ke belakang, lalu majukan ke depan dengan suara tertahan & memanjang (istithalah).",
  sifat=["Jahr", "Rakhawah", "Isti'la", "Ithbaq", "Tafkhim", "Istithalah (memanjang)"],
  kesalahan=[
    "Diucapkan dari makhraj Dal (ujung lidah) bukan sisi lidah",
    "Tertukar dengan huruf Zha karena ujung lidah ikut menyentuh gigi seri atas",
    "Memanjangnya (istithalah) tidak terasa sehingga mirip huruf Lam",
    "Dipantulkan seperti qalqalah padahal bukan huruf qalqalah",
  ]))

HURUF.append(dict(id="tha", nama="Tha'", huruf="ط", kelompok="lisan",
  makhraj="Ujung lidah dan pangkal gigi seri atas (sama dengan makhraj Ta' dan Dal), dengan tengah & pangkal lidah naik ke langit-langit.",
  cara="Tempelkan kuat ujung lidah ke pangkal gigi seri atas sekaligus naikkan tengah-pangkal lidah ke langit-langit, tahan nafas hingga menggetarkan suara.",
  sifat=["Jahr", "Syiddah", "Isti'la", "Ithbaq", "Tafkhim", "Qalqalah (saat sukun/waqaf)"],
  kesalahan=[
    "Hanya menggunakan sifat huruf Ta' (ujung lidah saja) tanpa mengangkat tengah lidah",
    "Diberi aliran nafas padahal Tha' termasuk huruf Syiddah (tertahan total)",
    "Ditebalkan dengan memonyongkan bibir seperti dhammah, bukan dengan lidah",
    "Tidak dipantulkan (qalqalah) saat sukun atau waqaf",
  ]))

HURUF.append(dict(id="ain", nama="'Ain", huruf="ع", kelompok="halq",
  makhraj="Tengah tenggorokan (sama area dengan Ha' besar, tapi lebih dalam).",
  cara="Mundurkan lidah (tanpa diangkat) hingga menyentuh tekak, menutup saluran ke hidung dan membuka ke mulut, tanpa aliran nafas.",
  sifat=["Jahr", "Tawassuth/Bainiyyah", "Istifal", "Infitah", "Tarqiq"],
  kesalahan=[
    "Diucapkan dari makhraj Hamzah (tenggorokan bawah)",
    "Suaranya mengambang mirip huruf alif/mad",
    "Dipantulkan (qalqalah) padahal bukan huruf qalqalah",
  ]))

HURUF.append(dict(id="ghain", nama="Ghain", huruf="غ", kelompok="halq",
  makhraj="Tenggorokan atas, dekat ke arah mulut (sama area dengan Kha').",
  cara="Bagian belakang lidah mendekat ke langit-langit lunak hingga jalur nafas menyempit dan menggetarkan pita suara.",
  sifat=["Jahr", "Rakhawah", "Isti'la", "Infitah", "Tafkhim"],
  kesalahan=[
    "Suaranya bercampur dengan huruf Qaf karena makhrajnya berdekatan",
    "Diganti dengan huruf Kha karena makhraj mirip, padahal Kha tanpa getaran suara",
    "Dipantulkan (qalqalah) padahal bukan huruf qalqalah",
  ]))

HURUF.append(dict(id="fa", nama="Fa'", huruf="ف", kelompok="syafatain",
  makhraj="Ujung dua gigi seri atas menyentuh bagian dalam bibir bawah.",
  cara="Tempelkan ujung gigi seri atas ke bagian dalam bibir bawah sambil menekan ringan, lalu alirkan nafas.",
  sifat=["Hams", "Rakhawah", "Istifal", "Infitah", "Tarqiq"],
  kesalahan=[
    "Diucapkan dengan kedua bibir (seperti huruf P), bukan gigi atas ke bibir bawah",
    "Aliran nafas dan suaranya kurang jelas",
  ]))

HURUF.append(dict(id="qaf", nama="Qaf", huruf="ق", kelompok="lisan",
  makhraj="Pangkal lidah (paling dekat tenggorokan) dan langit-langit lunak.",
  cara="Tempelkan dengan kuat pangkal lidah ke langit-langit lunak sehingga suara dan nafas tertahan total.",
  sifat=["Jahr", "Syiddah", "Isti'la", "Infitah", "Tafkhim", "Qalqalah (saat sukun/waqaf)"],
  kesalahan=[
    "Diberi aliran nafas ringan sehingga mirip huruf Kaf",
    "Ketebalannya dikurangi saat berharakat kasrah sehingga mirip Kaf",
    "Ditukar dengan huruf Ghain",
    "Tidak dipantulkan (qalqalah) saat sukun",
  ]))

HURUF.append(dict(id="kaf", nama="Kaf", huruf="ك", kelompok="lisan",
  makhraj="Pangkal lidah (sedikit ke depan dari makhraj Qaf) dan langit-langit lunak/keras.",
  cara="Tempelkan kuat pangkal lidah (bagian yang mengarah ke mulut) ke langit-langit, lalu lepaskan dengan nafas ringan.",
  sifat=["Hams", "Syiddah", "Istifal", "Infitah", "Tarqiq"],
  kesalahan=[
    "Nafas yang dialirkan berlebihan atau malah tidak ada sama sekali",
    "Diucapkan dari pangkal lidah paling dalam sehingga mirip huruf Qaf",
  ]))

HURUF.append(dict(id="lam", nama="Lam", huruf="ل", kelompok="lisan",
  makhraj="Ujung sisi lidah sampai ujung lidah menempel gusi gigi seri atas.",
  cara="Tempelkan ujung sisi lidah ke gusi gigi seri atas, saluran hidung tertutup, hasilkan getaran pita suara.",
  sifat=["Jahr", "Tawassuth/Bainiyyah", "Istifal", "Infitah", "Tarqiq (tebal khusus pada lafazh Allah setelah fathah/dhammah)"],
  kesalahan=[
    "Ujung lidah dikeluarkan sampai ke gigi seri (seharusnya cukup di gusi)",
    "Suara sengau/dengung dari hidung, terutama sebelum huruf Nun",
    "Ditekan terlalu kuat sehingga sifat tawasuth-nya hilang",
    "Lafazh Allah dibaca tipis padahal huruf sebelumnya berharakat fathah/dhammah (seharusnya tebal)",
  ]))

HURUF.append(dict(id="mim", nama="Mim", huruf="م", kelompok="syafatain",
  makhraj="Kedua bibir (pada bagian gelembung bibir).",
  cara="Rapatkan kedua bibir dengan lembut (cukup pada bagian gelembung bibir).",
  sifat=["Jahr", "Tawassuth/Bainiyyah", "Istifal", "Infitah", "Tarqiq", "Ghunnah (dengung dari rongga hidung/khaisyum, di semua kondisi)"],
  kesalahan=[
    "Tidak diberi dengung (ghunnah) saat waqaf sehingga mirip huruf Ba",
    "Menebal saat berdekatan dengan huruf tebal atau berharakat dhammah",
    "Dipantulkan (qalqalah) padahal bukan huruf qalqalah",
    "Dengungnya tidak dipanjangkan saat bertasydid",
  ]))

HURUF.append(dict(id="nun", nama="Nun", huruf="ن", kelompok="lisan",
  makhraj="Ujung lidah dan gusi dua gigi seri atas.",
  cara="Tempelkan ujung lidah ke gusi gigi seri atas menutup jalur ke mulut, buka jalur ke hidung, hasilkan dengung bersamaan getaran pita suara.",
  sifat=["Jahr", "Tawassuth/Bainiyyah", "Istifal", "Infitah", "Tarqiq", "Ghunnah (dengung dari khaisyum, di semua kondisi)"],
  kesalahan=[
    "Dengung tidak diberikan atau malah berlebihan saat waqaf",
    "Dipantulkan (qalqalah) pada Nun sukun di tengah bacaan",
    "Menebal karena berdekatan dengan huruf tebal",
    "Salah menerapkan hukum Nun sukun/tanwin: tertukar antara idgham, ikhfa', izhar, dan iqlab",
  ]))

HURUF.append(dict(id="waw", nama="Waw (bukan mad)", huruf="و", kelompok="syafatain",
  makhraj="Kedua bibir, dengan pangkal lidah sedikit terangkat (pembeda dari Waw mad).",
  cara="Monyongkan kedua bibir dengan menyisakan celah kecil, pangkal lidah sedikit naik, pita suara bergetar.",
  sifat=["Jahr", "Rakhawah", "Istifal", "Infitah", "Tarqiq", "Layyin (saat sukun setelah fathah)"],
  kesalahan=[
    "Monyongan bibir kurang pas takarannya di awal pengucapan",
    "Ditekan berlebihan saat bertasydid padahal harus tetap mengalir",
    "Dipanjangkan seperti mad padahal bukan mad",
  ]))

HURUF.append(dict(id="ha-kecil", nama="Ha'", huruf="ه", kelompok="halq",
  makhraj="Dasar tenggorokan, paling dekat ke dada.",
  cara="Buka pita suara dengan luas, diiringi aliran nafas kuat dari paru-paru.",
  sifat=["Hams", "Rakhawah", "Istifal", "Infitah", "Tarqiq", "Khafa' (samar, hanya ditekan ringan di awal kata)"],
  kesalahan=[
    "Menebal karena berdekatan dengan huruf tebal",
    "Lemah pengucapannya karena pita suara dibuka terlalu lebar",
    "Tidak jelas saat bertemu dua huruf Ha' berurutan, atau bersama huruf Ha besar (ح)",
    "Dipantulkan (qalqalah) padahal bukan huruf qalqalah",
  ]))

HURUF.append(dict(id="ya", nama="Ya' (bukan mad)", huruf="ي", kelompok="lisan",
  makhraj="Tengah lidah dan langit-langit (tidak sampai menempel, posisi lebih rendah dari makhraj Syin).",
  cara="Dekatkan tengah lidah ke langit-langit tanpa menempel, hingga pita suara bergetar.",
  sifat=["Jahr", "Rakhawah", "Istifal", "Infitah", "Tarqiq", "Layyin (saat sukun setelah fathah)"],
  kesalahan=[
    "Ditekan berlebihan ke langit-langit, terutama saat sukun/tasydid",
    "Bercampur dengan dengung dari hidung",
    "Dipanjangkan seperti mad padahal bukan mad",
  ]))

HURUF.append(dict(id="mad", nama="Huruf Mad", huruf="ا و ي", kelompok="mad",
  makhraj="Rongga tenggorokan sampai rongga mulut (Al-Jauf) — tidak punya titik tertentu seperti huruf lain.",
  cara="Mad Alif: buka kedua rahang sedang, lidah rileks, panjangkan suara. Mad Waw sukun: monyongkan bibir (seukuran Waw), pangkal lidah sedikit naik, panjangkan. Mad Ya' sukun: naikkan tengah lidah ke langit-langit, kedua rahang terbuka, panjangkan.",
  sifat=["Jahr", "Rakhawah", "Istifal", "Infitah", "Tarqiq (kecuali mengiringi huruf isti'la atau lafazh Allah yang tebal)"],
  kesalahan=[
    "Rahang dibuka kurang atau berlebihan dari ukuran semestinya pada Mad Alif",
    "Mad Waw/Ya' dibaca terlalu dekat dengan huruf Waw/Ya' konsonan biasa (kurang dipanjangkan atau monyong/tengah lidahnya kurang pas)",
    "Ikut menebal padahal mad bersifat tipis (kecuali mengiringi huruf tebal)",
    "Diberi dengung padahal huruf mad tidak memiliki ghunnah",
  ]))

CATATAN_ALIF_LAM = dict(
  judul="Hubungan Alif dan Lam Alif",
  isi=[
    "Alif dan Lam Alif sebenarnya satu jenis huruf yang sama: Alif adalah tanda panjang (mad) untuk harakat fathah sebelumnya. Alif tidak bisa berdiri sendiri atau mengawali kata, karena selalu sukun dan harus didahului huruf berharakat fathah.",
    "Karena itu, saat huruf-huruf hijaiyah disusun dan diberi nama satu per satu, Alif perlu 'dibantu' agar bisa dilafalkan sebagai nama huruf berdiri sendiri. Dipilihlah huruf Lam untuk mengawalinya, sehingga disebut 'Lam Alif' — sekaligus sebagai balasan jasa, karena Alif sering membantu melafalkan huruf Lam pada banyak kata.",
    "Saat Alif berharakat disambungkan ke Lam sukun, bentuknya menjadi 'al' (ال) — seperti pada Alif Lam Ta'rif (kata sandang 'the' dalam bahasa Arab).",
    "Dalam mushaf cetakan Madinah, bentuk tulisan Alif bervariasi sesuai kaidah rasm (penulisan) khusus: ada yang ditulis penuh, ada yang berupa tanda kecil di atas huruf (menandakan bunyi panjang meski hurufnya tidak dituliskan utuh), dan ada ragam tanda lain yang fungsinya perlu dipelajari langsung dengan melihat mushaf serta bimbingan guru.",
  ])

# ===================== KELOMPOK MAKHRAJ (5 kelompok besar, 17 titik - pendapat jumhur) =====================
KELOMPOK_MAKHRAJ = [
  dict(id="jauf", nama="Al-Jauf", arti="Rongga mulut & tenggorokan",
       penjelasan="Satu-satunya makhraj yang bukan titik tertentu, melainkan rongga kosong tempat huruf mad (panjang) keluar mengalir sampai habis udaranya.",
       huruf=["mad"]),
  dict(id="halq", nama="Al-Halq", arti="Tenggorokan", penjelasan="Terbagi 3 titik dari yang paling dalam ke yang paling dekat mulut.",
       sub=[
         dict(nama="Aqshal Halq (pangkal tenggorokan)", huruf=["hamzah","ha-kecil"]),
         dict(nama="Wasathul Halq (tengah tenggorokan)", huruf=["ain","ha-besar"]),
         dict(nama="Adnal Halq (ujung tenggorokan, dekat mulut)", huruf=["ghain","kha"]),
       ]),
  dict(id="lisan", nama="Al-Lisan", arti="Lidah", penjelasan="Makhraj paling banyak titiknya (10 titik), dari pangkal lidah dekat tenggorokan sampai ujung lidah dekat gigi.",
       sub=[
         dict(nama="Pangkal lidah + langit-langit lunak (dekat tenggorokan)", huruf=["qaf"]),
         dict(nama="Pangkal lidah (sedikit maju) + langit-langit", huruf=["kaf"]),
         dict(nama="Tengah lidah + langit-langit", huruf=["jim","syin","ya"]),
         dict(nama="Sisi lidah + gigi geraham atas", huruf=["dhad"]),
         dict(nama="Tepi/ujung lidah + gusi gigi seri atas", huruf=["lam"]),
         dict(nama="Ujung lidah + gusi gigi seri atas (sedikit di bawah Lam)", huruf=["nun"]),
         dict(nama="Ujung lidah, berdekatan dengan makhraj Nun", huruf=["ra"]),
         dict(nama="Ujung lidah + pangkal gigi seri atas", huruf=["ta","dal","tha"]),
         dict(nama="Ujung lidah + ujung gigi seri atas", huruf=["tsa","dzal","zha"]),
         dict(nama="Ujung lidah + celah gigi seri bawah (desisan/shafir)", huruf=["sin","shad","zay"]),
       ]),
  dict(id="syafatain", nama="Asy-Syafatain", arti="Dua bibir", penjelasan="Terbagi 2 titik.",
       sub=[
         dict(nama="Perut bibir bawah + ujung gigi seri atas", huruf=["fa"]),
         dict(nama="Kedua bibir bertemu", huruf=["waw","ba","mim"]),
       ]),
  dict(id="khaisyum", nama="Al-Khaisyum", arti="Rongga hidung", penjelasan="Bukan makhraj huruf, melainkan tempat keluarnya dengung (ghunnah) yang menyertai huruf Nun dan Mim dalam kondisi tertentu (bertasydid, sukun sebelum Ba, ikhfa, idgham bighunnah).",
       huruf=[]),
]

HURUF.append(dict(id="zha", nama="Zha'", huruf="ظ", kelompok="lisan",
  makhraj="Ujung lidah dan ujung gigi seri atas (satu titik dengan Dzal dan Tsa), dengan tengah & pangkal lidah naik ke langit-langit.",
  cara="Julurkan sedikit ujung lidah ke ujung gigi seri atas sambil menaikkan tengah-pangkal lidah ke langit-langit, hasilkan getaran suara yang tebal.",
  sifat=["Jahr", "Rakhawah", "Isti'la", "Ithbaq", "Tafkhim"],
  kesalahan=[
    "Tertukar dengan huruf Dhad karena sama-sama Isti'la dan Ithbaq — pembedanya ada pada makhraj (Zha di ujung lidah & gigi, Dhad di sisi lidah & geraham) serta sifat Isthithalah yang hanya dimiliki Dhad",
    "Lidah tidak dijulurkan sehingga bunyinya mirip huruf Dzal yang ditebalkan saja",
    "Ketebalannya dikurangi sehingga mirip huruf Dzal biasa",
  ]))

# 28 huruf hijaiyah (konsonan) + 1 kelompok huruf mad = dasar penyusunan sifat di bawah.
_SEMUA = [h["id"] for h in HURUF if h["id"] != "mad"] + ["mad"]

# ===================== 17 SIFAT HURUF (berpasangan + mandiri) - rujukan Nazham Jazariyah bait 20-26 =====================
# Himpunan huruf per sifat dikutip & dicek langsung dari bait nazham (bukan disalin dari web),
# sifat lawannya diturunkan sebagai pelengkap himpunan dari 28 huruf + kelompok mad.
_HAMS = ["fa", "ha-besar", "tsa", "ha-kecil", "syin", "kha", "shad", "sin", "kaf", "ta"]
_SYIDDAH = ["hamzah", "jim", "dal", "qaf", "tha", "ba", "kaf", "ta"]
_TAWASSUTH = ["lam", "nun", "ain", "mim", "ra"]
_ISTI_LA = ["kha", "shad", "dhad", "ghain", "tha", "qaf", "zha"]
_ITHBAQ = ["shad", "dhad", "tha", "zha"]
_IDZLAQ = ["fa", "ra", "mim", "nun", "lam", "ba"]

def _sisa(dikecualikan):
    kec = set(dikecualikan)
    return [h for h in _SEMUA if h not in kec]

SIFAT = [
  dict(pasangan=["Jahr", "Hams"], bait="20-21",
       a=dict(nama="Jahr", arti="Suara tertahan, pita suara bergetar kuat, nafas tidak ikut mengalir", huruf=_sisa(_HAMS)),
       b=dict(nama="Hams", arti="Nafas ikut mengalir keluar bersama suara", huruf=_HAMS)),
  dict(pasangan=["Syiddah", "Rakhawah"], bait="20-22",
       a=dict(nama="Syiddah", arti="Suara tertahan total sesaat di makhraj (tertahan sempurna)", huruf=_SYIDDAH),
       b=dict(nama="Rakhawah", arti="Suara mengalir bebas di makhraj", huruf=_sisa(_SYIDDAH + _TAWASSUTH)),
       t=dict(nama="Tawassuth / Bainiyyah", arti="Pertengahan: suara tertahan sebagian, mengalir sebagian", huruf=_TAWASSUTH)),
  dict(pasangan=["Isti'la", "Istifal"], bait="20,22",
       a=dict(nama="Isti'la", arti="Pangkal lidah terangkat ke langit-langit, suara menebal (tafkhim)", huruf=_ISTI_LA),
       b=dict(nama="Istifal", arti="Pangkal lidah turun, suara menipis (tarqiq)", huruf=_sisa(_ISTI_LA))),
  dict(pasangan=["Ithbaq", "Infitah"], bait="20,23",
       a=dict(nama="Ithbaq", arti="Lidah menempel rapat ke langit-langit (paling tebal di antara huruf isti'la)", huruf=_ITHBAQ),
       b=dict(nama="Infitah", arti="Lidah renggang dari langit-langit", huruf=_sisa(_ITHBAQ))),
  dict(pasangan=["Idzlaq", "Ishmat"], bait="20,23",
       a=dict(nama="Idzlaq", arti="Keluar dari ujung lidah/bibir, terasa ringan & lancar diucapkan (terutama saat berkumpul dalam satu kata)", huruf=_IDZLAQ),
       b=dict(nama="Ishmat", arti="Terasa agak berat diucapkan berurutan dibanding huruf idzlaq", huruf=_sisa(_IDZLAQ))),
  dict(mandiri=True, bait="24", nama="Shafir", arti="Desisan tajam seperti siulan", huruf=["shad", "zay", "sin"]),
  dict(mandiri=True, bait="24", nama="Qalqalah", arti="Bunyi memantul saat sukun atau diwaqafkan", huruf=["qaf", "tha", "ba", "jim", "dal"]),
  dict(mandiri=True, bait="25", nama="Layyin", arti="Huruf Waw/Ya sukun yang didahului harakat fathah, dibaca lunak/lembut", huruf=["waw", "ya"]),
  dict(mandiri=True, bait="25-26", nama="Inhiraf", arti="Suara condong/berbelok dari makhraj aslinya ke arah makhraj huruf lain", huruf=["lam", "ra"]),
  dict(mandiri=True, bait="26", nama="Takrir", arti="Lidah bergetar di makhrajnya — getaran ini justru harus ditahan/diringankan, tidak boleh berlebihan", huruf=["ra"]),
  dict(mandiri=True, bait="26", nama="Tafasysyi", arti="Angin menyebar di dalam mulut ketika diucapkan", huruf=["syin"]),
  dict(mandiri=True, bait="26", nama="Isthithalah", arti="Suara memanjang dari pangkal hingga ujung sisi lidah", huruf=["dhad"]),
  dict(mandiri=True, bait="19,62-64", nama="Ghunnah", arti="Dengung yang keluar dari rongga hidung (khaisyum), menyertai huruf Nun & Mim di semua kondisi — lebih terasa saat bertasydid, ikhfa, dan idgham bighunnah", huruf=["nun", "mim"]),
]

# ===================== RUJUKAN NAZHAM MUQADDIMAH AL-JAZARIYAH =====================
# Karya Imam Muhammad Ibnul Jazari. Disebut per nomor bait sebagai rujukan untuk guru,
# dengan ringkasan topik dalam bahasa sendiri (bukan kutipan terjemahan pihak manapun).
NAZHAM = dict(
  judul="Nazham Muqaddimah Al-Jazariyah",
  pengarang="Imam Muhammad bin Muhammad Ibnul Jazari",
  catatan="Nazham (syair) klasik yang menjadi rujukan utama ilmu tajwid di berbagai pesantren. Nomor bait di bawah mengikuti urutan baku matan ini — cocokkan dengan kitab/mushaf cetak untuk melihat teks Arabnya.",
  bait=[
    dict(no="9", topik="Jumlah makhraj", ringkas="Makharijul huruf ada 17 tempat menurut pendapat mayoritas (jumhur) ulama ahli tajwid."),
    dict(no="10", topik="Al-Jauf", ringkas="Huruf mad (Alif, Waw, Ya yang bertanda panjang) keluar dari rongga mulut-tenggorokan hingga habis udaranya."),
    dict(no="11-12", topik="Al-Halq", ringkas="Tenggorokan terbagi 3: pangkal (Hamzah, Ha'), tengah ('Ain, Ha' besar), dan ujung dekat mulut (Ghain, Kha')."),
    dict(no="13-18", topik="Al-Lisan", ringkas="Lidah memiliki titik makhraj terbanyak: dari pangkal (Qaf, Kaf), tengah (Jim, Syin, Ya'), sisi (Dhad), tepi/ujung (Lam, Nun, Ra'), sampai ujung lidah bertemu gigi (Ta, Dal, Tha, Tsa, Dzal, Zha, Shad, Sin, Zay)."),
    dict(no="19", topik="Asy-Syafatain & Al-Khaisyum", ringkas="Dua bibir adalah makhraj Waw, Ba, Mim. Rongga hidung (khaisyum) adalah tempat keluarnya dengung (ghunnah)."),
    dict(no="20", topik="Sifat & lawannya", ringkas="Lima sifat dasar: Jahr, Rakhawah, Istifal, Infitah, Ishmat — masing-masing punya lawan yang disebut di bait sesudahnya."),
    dict(no="21", topik="Hams & Syiddah", ringkas="Huruf Hams (nafas mengalir): Fa, Ha', Tsa, Ha', Syin, Kha', Shad, Sin, Kaf, Ta. Huruf Syiddah (tertahan total): Hamzah, Jim, Dal, Qaf, Tha, Ba, Kaf, Ta."),
    dict(no="22", topik="Tawassuth & Isti'la", ringkas="Huruf pertengahan (Tawassuth): Lam, Nun, 'Ain, Mim, Ra'. Tujuh huruf Isti'la (menebal): Kha', Shad, Dhad, Ghain, Tha, Qaf, Zha'."),
    dict(no="23", topik="Ithbaq & Idzlaq", ringkas="Huruf Ithbaq (paling tebal): Shad, Dhad, Tha, Zha'. Huruf Idzlaq (ringan diucapkan): Fa, Ra', Mim, Nun, Lam, Ba."),
    dict(no="24-26", topik="Sifat mandiri", ringkas="Shafir (Shad, Zay, Sin), Qalqalah (Qaf, Tha, Ba, Jim, Dal), Layyin (Waw/Ya' sukun setelah fathah), Inhiraf (Lam, Ra'), Takrir (Ra'), Tafasysyi (Syin), Isthithalah (Dhad)."),
    dict(no="27-33", topik="Bab Tajwid", ringkas="Belajar tajwid hukumnya wajib bagi yang hendak membaguskan bacaan Al-Qur'an; tajwid adalah memberi hak dan mustahak tiap huruf, diucapkan wajar tanpa dibuat-buat berlebihan."),
    dict(no="34-40", topik="Tafkhim & Tarqiq", ringkas="Huruf-huruf Istifal pada dasarnya dibaca tipis; dicontohkan kekeliruan umum menebalkan huruf Alif, Lam (selain lafazh Allah), Mim, Ba, Jim, Ha', dan Sin pada kata-kata tertentu."),
    dict(no="41-43", topik="Bab Ra'", ringkas="Ra' dibaca tipis ketika berharakat kasrah atau sukun setelah kasrah asli (dengan pengecualian tertentu); selebihnya dibaca tebal."),
    dict(no="44-49", topik="Bab Lam", ringkas="Lam pada lafazh Allah dibaca tebal jika huruf sebelumnya berharakat fathah/dhammah, dan tipis jika sebelumnya kasrah."),
    dict(no="62-68", topik="Hukum Mim & Nun bertasydid/sukun, Nun sukun & tanwin", ringkas="Mim dan Nun bertasydid wajib didengungkan; Mim sukun punya 3 hukum (Ikhfa Syafawi, Idzhar Syafawi, Idgham Mitslain); Nun sukun/tanwin punya 4 hukum (Idzhar, Idgham, Iqlab, Ikhfa)."),
    dict(no="69-72", topik="Bab Mad", ringkas="Mad terbagi menjadi Mad Lazim (wajib 6 harakat), Mad Wajib, Mad Jaiz, dan Mad Aridh (karena waqaf)."),
  ])
