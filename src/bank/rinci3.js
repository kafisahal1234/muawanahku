// Rincian jawaban: jual beli dan harta, nikah dan keluarga, makanan dan sembelihan.
// Bentuknya sama dengan rinci1.js. Setiap butir diambil dari kitab yang disebut di `src`.
export const RINCI3 = {
  /* ------------------------------------------------ jual beli dan harta */
  "b-barang-cacat": {
    poin: [
      ["Cacat yang membuat barang boleh dikembalikan", ["Sudah ada sebelum barang diterima pembeli.", "Mengurangi harga atau fungsi barangnya.", "Barang sejenis umumnya tidak punya cacat itu."]],
      ["Alasannya", ["Pembeli membayar untuk barang yang baik, maka cacat yang disembunyikan merugikannya.", "Nabi ﷺ pernah mendapati makanan yang basah di bagian bawah tumpukan. Beliau menyuruh yang basah ditaruh di atas supaya pembeli melihatnya."]],
    ],
    src: [["fq", 81, "pembeli berhak mengembalikannya"], ["rs", 276, "Mengapa engkau tidak meletakkannya di atas makanan itu"]],
  },
  "b-jual-buah": {
    poin: [
      ["Tanda buah sudah layak dijual", ["Buah yang berubah warna: mulai memerah, menghitam, atau menguning.", "Buah yang tidak berubah warna: sudah sampai pada keadaan yang dicari, misalnya manis atau lunak."]],
      ["Alasannya", ["Buah yang belum jadi masih bisa rusak, sehingga pembeli belum tentu mendapat apa-apa. Nabi ﷺ melarang jual beli yang mengandung ketidakjelasan (gharar)."]],
    ],
    contoh: ["Membeli mangga yang masih pentil di pohon untuk dipanen dua bulan lagi: tidak sah.", "Membeli mangga muda untuk langsung dipetik dan dirujak: boleh."],
    src: [["fq", 82, "mulai memerah, menghitam, atau menguning"], ["bm", 41, "jual beli gharar"]],
  },
  "b-alih-utang": {
    poin: [
      ["Empat syarat hawalah", ["Orang yang berutang rela mengalihkan utangnya.", "Pemberi utang menerima pengalihan itu.", "Utangnya sudah tetap menjadi tanggungan.", "Kedua utang sama jenis, jumlah, dan waktu jatuh temponya."], 1],
      ["Setelah dialihkan", ["Utang orang pertama lunas. Pemberi utang menagih kepada orang yang baru.", "Tidak boleh dialihkan kepada orang yang tidak punya utang kepadanya."]],
      ["Alasannya", ["Nabi ﷺ menganjurkan pemberi utang menerima pengalihan bila dialihkan kepada orang yang mampu membayar."]],
    ],
    src: [["fq", 88, "Hiwalah tidak sah kepada orang yang tidak mempunyai utang"], ["rs", 284, "hendaklah ia menerimanya"]],
  },
  "b-kongsi": {
    poin: [
      ["Syarat patungan modal", ["Modalnya uang atau barang yang ada padanannya, seperti beras.", "Modal kedua pihak sejenis.", "Modal digabung sampai tidak dibedakan lagi.", "Masing-masing mengizinkan rekannya mengelola.", "Untung dan rugi dibagi sesuai besar modal."], 1],
      ["Yang tidak boleh dilakukan tanpa izin rekan", ["Menjual dengan pembayaran ditunda.", "Menjual dengan rugi besar.", "Membawa modal bersama bepergian."]],
      ["Kapan berakhir", ["Ketika salah satu membatalkannya, meninggal, atau hilang akal."]],
      ["Alasannya", ["Kongsi berdiri di atas saling percaya. Dalam hadits qudsi, Allah menyertai dua orang yang berserikat selama tidak ada yang berkhianat."]],
    ],
    src: [["fq", 91, "rekannya bertindak tanpa merugikan"], ["bm", 49, "selama salah satunya tidak mengkhianati temannya"]],
  },
  "b-pinjaman-rusak": {
    poin: [
      ["Wajib mengganti", ["Rusak atau hilang bukan karena pemakaian yang diizinkan, walaupun tidak sengaja.", "Nilainya memakai harga pada hari barang itu rusak."]],
      ["Tidak wajib mengganti", ["Aus karena dipakai sesuai izin, misalnya baju pinjaman yang menipis karena sering dipakai."]],
      ["Alasannya", ["Barang itu diambil untuk kepentingan peminjam sendiri. Nabi ﷺ menyebut tangan bertanggung jawab atas apa yang diambilnya sampai dikembalikan."]],
    ],
    src: [["fq", 94, "Bila rusak karena penggunaan yang diizinkan"], ["bm", 51, "Tangan bertanggung jawab atas apa yang ia ambil"]],
  },
  "b-titipan-rusak": {
    poin: [
      ["Kapan wajib mengganti", ["Tidak menyimpannya di tempat yang layak.", "Menitipkannya lagi kepada orang lain tanpa izin dan tanpa uzur.", "Menolak mengembalikan ketika diminta, padahal mampu."]],
      ["Alasannya", ["Orang yang dititipi hanya menolong menjaga dan tidak mengambil manfaat, maka ia dipercaya. Ini berbeda dengan peminjam yang memakai barang untuk dirinya."]],
    ],
    contoh: ["Kotak titipan di lemari terkunci ikut hilang ketika rumah kemalingan: tidak wajib diganti."],
    src: [["fq", 107, "menitipkan barang itu kepada orang lain tanpa izin pemilik"]],
  },
  "b-hibah": {
    poin: [
      ["Rinciannya", ["Baru dijanjikan dan belum diterima: hibahnya belum mengikat.", "Sudah diterima: tidak boleh diminta kembali.", "Orang tua boleh menarik pemberian kepada anaknya."]],
      ["Alasannya", ["Setelah diterima, barang itu sudah menjadi milik orang lain. Nabi ﷺ mengumpamakan orang yang menarik pemberiannya seperti anjing yang menelan muntahnya kembali."]],
    ],
    contoh: ["Memberi jam tangan kepada teman, lalu bertengkar dan memintanya kembali: tidak boleh."],
    src: [["bm", 58, "Orang yang menarik kembali pemberiannya seperti anjing yang muntah"]],
  },
  "b-wakaf": {
    poin: [
      ["Tiga syarat wakaf", ["Bendanya bisa dimanfaatkan sedangkan wujudnya tetap ada, seperti tanah, bangunan, atau kitab.", "Penerimanya sudah ada dan tidak terputus.", "Bukan untuk hal yang dilarang."], 1],
      ["Bolehkah diubah?", ["Wakaf berjalan menurut syarat orang yang mewakafkan.", "Pokoknya tidak dijual, tidak diwariskan, dan tidak dihibahkan, seperti wakaf tanah Umar di Khaibar."]],
      ["Alasannya", ["Wakaf adalah sedekah jariyah, pahalanya terus mengalir setelah wafat, sehingga bendanya harus dijaga tetap ada."]],
    ],
    contoh: ["Makanan tidak bisa diwakafkan karena habis dipakai; itu menjadi sedekah biasa."],
    src: [["fq", 104, "Adapun yang bendanya tidak tetap ada, seperti makanan"], ["bm", 57, "pokoknya tidak dijual, tidak diwariskan"], ["bm", 57, "sedekah jariyah, ilmu yang bermanfaat"]],
  },
  "b-sayembara": {
    poin: [
      ["Aturannya", ["Imbalannya jelas jumlahnya sejak awal.", "Pekerjaannya boleh belum pasti lama dan sulitnya.", "Boleh untuk orang tertentu atau siapa saja.", "Imbalan diberikan setelah barangnya kembali."]],
      ["Bedanya dengan mengupah orang", ["Upah pekerja harus jelas pekerjaannya, sedangkan sayembara dibayar karena hasilnya."]],
    ],
    contoh: ["«Siapa menemukan dompetku, aku beri Rp200 ribu»: sah, dan penemunya berhak menerima Rp200 ribu."],
    src: [["fq", 100, "memberi imbalan yang jelas atas pekerjaan yang jelas atau tidak jelas"]],
  },
  "b-ambil-hak": {
    poin: [
      ["Cara mengembalikan", ["Kembalikan barangnya kepada pemiliknya, walaupun biaya mengembalikannya mahal.", "Bayar kekurangannya bila barang itu berkurang.", "Bayar sewa yang wajar selama barang itu dikuasai.", "Bila sudah rusak, ganti dengan barang yang sama; bila tidak ada yang sama, bayar harganya."], 1],
      ["Alasannya", ["Taubat dari dosa kepada sesama belum lengkap sebelum haknya dikembalikan.", "Nabi ﷺ memperingatkan, orang yang mengambil sejengkal tanah secara zalim akan dikalungi tujuh lapis bumi pada hari Kiamat."]],
    ],
    src: [["fq", 95, "walaupun biaya mengembalikannya berlipat ganda"], ["bm", 52, "Siapa yang mengambil sejengkal tanah secara zalim"]],
  },
  "b-damai": {
    poin: [
      ["Dua macam perdamaian", ["Membebaskan sebagian: utang satu juta, cukup dibayar enam ratus ribu, sisanya direlakan.", "Menukar: utang diganti dengan barang yang disepakati. Hukumnya seperti jual beli."]],
      ["Syaratnya", ["Orang yang berutang mengakui utangnya.", "Kedua pihak rela dan pembebasannya tidak digantungkan pada syarat."]],
      ["Alasannya", ["Perdamaian memutus perselisihan. Nabi ﷺ membolehkannya selama tidak mengharamkan yang halal atau menghalalkan yang haram."]],
    ],
    contoh: ["«Bayar Rp600 ribu sekarang, sisanya aku relakan»: boleh."],
    src: [["fq", 86, "Menurut bahasa shulh adalah memutus perselisihan"], ["bm", 47, "Perdamaian itu boleh di antara kaum muslimin"]],
  },
  "b-jalan-umum": {
    poin: [
      ["Ukurannya", ["Cukup tinggi sehingga orang yang tinggi dan membawa beban di kepala bisa lewat tegak di bawahnya.", "Bila jalan itu dilewati kendaraan, tingginya menyesuaikan kendaraan yang biasa lewat."]],
      ["Gang milik bersama", ["Perlu izin warga yang pintu rumahnya terbuka ke gang itu."]],
      ["Alasannya", ["Jalan umum adalah hak semua orang, maka syaratnya tidak boleh mengganggu yang lewat."]],
    ],
    src: [["fq", 87, "sekiranya tidak mengganggu orang yang lewat"], ["fq", 87, "orang yang pintu rumahnya terbuka ke gang itu"]],
  },
  "b-upah-pekerja": {
    poin: [
      ["Contoh melampaui batas", ["Memakai alat dengan cara yang tidak wajar.", "Memuati kendaraan melebihi yang disepakati."]],
      ["Alasannya", ["Barang di tangan pekerja adalah amanah dari pemiliknya. Orang yang diberi amanah tidak mengganti selama ia menjaganya dengan benar."]],
    ],
    contoh: ["Mesin cuci rusak ketika dipakai asisten rumah tangga dengan cara biasa: tidak wajib diganti.", "Motor dagangan dipakai kebut-kebutan lalu rusak: wajib diganti."],
    src: [["fq", 99, "tangan orang yang disewa atas benda yang disewakan adalah tangan amanah"]],
  },
  "b-paylater": {
    poin: [
      ["Yang boleh", ["Harga cicilan disepakati di awal dan tidak berubah sampai lunas.", "Barangnya jelas dan pembayarannya jelas."]],
      ["Yang dilarang", ["Bunga atas utang.", "Denda telat yang menambah jumlah utang.", "Akad yang menggantung antara dua harga. Pilih salah satu sebelum berpisah."]],
      ["Alasannya", ["Harga lebih mahal karena dicicil adalah harga jual beli. Tambahan setelah menjadi utang adalah riba.", "Nabi ﷺ melarang dua jual beli dalam satu jual beli."]],
    ],
    contoh: ["Motor tunai Rp20 juta, dicicil dua tahun Rp24 juta tetap: boleh.", "Belanja Rp1 juta di paylater, telat sebulan menjadi Rp1,05 juta karena bunga: tidak boleh."],
    src: [["bm", 41, "melarang dua jual beli dalam satu jual beli"]],
  },
  "b-untung": {
    poin: [
      ["Yang dilarang", ["Menyembunyikan cacat barang.", "Mengurangi takaran atau timbangan.", "Berpura-pura menawar tinggi supaya orang lain ikut membeli mahal.", "Menimbun barang kebutuhan."]],
      ["Alasannya", ["Jual beli dibangun di atas saling rela, dan orang tidak rela bila ditipu. Bila keduanya jujur, jual belinya diberkahi."]],
    ],
    contoh: ["Membeli Rp50 ribu lalu menjual Rp100 ribu dengan jujur: boleh.", "Mengaku modalnya Rp90 ribu padahal Rp50 ribu: termasuk menipu."],
    src: [["bm", 41, "Tidaklah menimbun (barang kebutuhan) kecuali orang yang berdosa"], ["rs", 276, "Janganlah kalian menawar tinggi untuk menipu"]],
  },
  "b-arisan": {
    poin: [
      ["Syarat supaya halal", ["Setoran setiap orang sama.", "Yang diterima setiap orang sama.", "Undian hanya menentukan giliran, tidak menentukan untung dan rugi."]],
      ["Alasannya", ["Arisan pada dasarnya saling meminjami. Pinjaman yang disyaratkan kembali lebih banyak adalah riba."]],
    ],
    contoh: ["Sepuluh orang menyetor Rp100 ribu, setiap bulan satu orang menerima Rp1 juta: boleh.", "Giliran arisan dijual kepada peserta lain dengan potongan: tidak boleh."],
  },
  "b-tunda-utang": {
    poin: [
      ["Bagi yang berutang", ["Mampu membayar: segera lunasi, karena menunda adalah kezaliman.", "Belum mampu: beri kabar, sebutkan waktu yang sanggup, dan cicil semampunya."]],
      ["Bagi yang memberi utang", ["Beri tenggang kepada orang yang sulit. Allah mempermudah orang yang mempermudah sesamanya.", "Boleh membebaskan sebagian atau seluruhnya."]],
      ["Alasannya", ["Utang adalah hak orang lain dan tetap ditagih sampai setelah wafat, sehingga keluarga dianjurkan segera melunasi utang orang yang meninggal."]],
    ],
    src: [["ar", 35, "Barang siapa memudahkan orang yang kesulitan"]],
  },
  "b-denda-telat": {
    poin: [
      ["Yang bisa dilakukan sebagai gantinya", ["Meminta jaminan (gadai) sejak awal.", "Meminta penjamin.", "Membuat jadwal pembayaran tertulis.", "Memberi tenggang bila orangnya memang sulit."]],
      ["Alasannya", ["Tambahan yang diambil dari utang karena waktunya mundur adalah riba, walaupun namanya denda."]],
    ],
    contoh: ["Utang Rp1 juta telat sebulan lalu ditagih Rp1,1 juta: tidak boleh."],
    src: [["fq", 84, "menjadikan benda yang bernilai harta sebagai jaminan utang"], ["fq", 89, "menyanggupi harta yang menjadi tanggungan orang lain"]],
  },
  "b-suap": {
    poin: [
      ["Cara membedakan hadiah dan suap", ["Tanyakan: andai orang itu tidak punya jabatan, apakah hadiah ini tetap diberikan? Bila tidak, itu bukan hadiah biasa.", "Pemberian yang bertujuan mendapat yang bukan haknya adalah suap."]],
      ["Alasannya", ["Nabi ﷺ melaknat pemberi dan penerima suap.", "Beliau menegur petugas zakat yang menerima hadiah karena tugasnya: seandainya ia duduk di rumah orang tuanya, apakah hadiah itu datang?"]],
    ],
    contoh: ["Memberi uang supaya nilai rapor dinaikkan: suap.", "Tetangga lama mengirim makanan seperti biasanya: hadiah."],
    src: [["bm", 43, "melaknat orang yang menyuap dan orang yang menerima suap"]],
  },
  "b-uang-haram": {
    poin: [
      ["Urutannya", ["Hentikan pekerjaan atau sumber yang haram.", "Menyesal dan bertekad tidak mengulangi.", "Kembalikan kepada pemiliknya bila diketahui.", "Bila pemiliknya sudah wafat, kembalikan kepada ahli warisnya.", "Bila pemiliknya tidak ditemukan, salurkan untuk kepentingan umum."], 1],
      ["Alasannya", ["Harta itu masih hak orang lain, maka menyedekahkannya tidak menghapus kewajiban mengembalikan."]],
    ],
  },
  "b-ghasab": {
    poin: [
      ["Pengertiannya", ["Ghashab adalah menguasai hak orang lain secara aniaya.", "Barang murah pun termasuk, dan ukurannya bukan mahal atau murahnya."]],
      ["Yang harus dilakukan", ["Kembalikan sekarang juga.", "Minta maaf kepada pemiliknya.", "Ganti bila rusak atau berkurang."], 1],
      ["Alasannya", ["Kebolehan memakai barang datang dari izin pemiliknya, dan kebiasaan di asrama tidak menggantikan izin itu."]],
    ],
    contoh: ["Memakai sandal teman ke masjid tanpa izin: ghashab.", "Teman sudah berkata «pakai saja kapan pun»: boleh, karena sudah ada izin."],
    src: [["fq", 95, "Menurut syariat adalah menguasai hak orang lain secara aniaya"]],
  },
  "b-bajakan": {
    poin: [
      ["Mengapa mencontek dilarang", ["Nilainya menjadi keterangan yang tidak benar, padahal guru dan orang tua memercayainya.", "Kejujuran menuntun kepada kebaikan, dan dusta menuntun kepada keburukan."]],
      ["Mengapa membajak dilarang", ["Karya punya pemilik, dan memakainya perlu izin."]],
      ["Jalan yang halal", ["Pakai aplikasi gratis yang resmi.", "Tonton atau dengarkan di layanan yang berizin.", "Patungan membeli bila pemiliknya mengizinkan dipakai bersama."]],
    ],
  },
  "b-kerja-tebusan": {
    poin: [
      ["Aturannya", ["Ada perjanjian: ikuti waktu yang disepakati.", "Tidak ada perjanjian: upah dibayar segera.", "Kewajiban membayar muncul sejak akadnya."]],
      ["Alasannya", ["Dalam hadits qudsi, orang yang mempekerjakan lalu tidak memberi upah termasuk tiga golongan yang menjadi lawan Allah pada hari Kiamat."]],
    ],
    contoh: ["Tukang selesai bekerja dan perjanjiannya dibayar harian: bayar hari itu juga."],
    src: [["rs", 277, "lalu pekerja itu menyelesaikan pekerjaannya tetapi ia tidak memberikan upahnya"], ["fq", 99, "Upah dalam ijarah wajib dengan akad itu sendiri"]],
  },
  /* ------------------------------------------------ nikah dan keluarga */
  "b-hukum-nikah": {
    poin: [
      ["Menurut keadaannya", ["Ingin menikah dan mampu memberi mahar serta nafkah: sunnah.", "Belum mampu biayanya: belum dianjurkan. Nabi ﷺ menyuruhnya berpuasa untuk menjaga diri."]],
      ["Alasannya", ["Menikah lebih menundukkan pandangan dan lebih menjaga kehormatan."]],
    ],
    src: [["fq", 111, "Bila ia tidak mempunyai bekalnya, nikah tidak dianjurkan baginya"], ["bm", 63, "Wahai para pemuda, siapa di antara kalian yang telah mampu"]],
  },
  "b-saudara-susuan": {
    poin: [
      ["Dua syaratnya", ["Umur bayi belum genap dua tahun menurut hitungan bulan hijriah.", "Menyusu lima kali yang terpisah, dan air susunya sampai ke perut."], 1],
      ["Akibatnya", ["Ibu yang menyusui menjadi ibu susuan. Anak-anaknya menjadi saudara susuan.", "Mereka haram dinikahi, seperti saudara kandung.", "Saudara si bayi yang tidak ikut menyusu tidak terkena hukum ini."]],
      ["Alasannya", ["Nabi ﷺ menolak menikahi putri Hamzah karena ia putri saudara sesusuan beliau: yang haram karena nasab haram pula karena susuan."]],
    ],
    src: [["fq", 131, "lima kali susuan yang terpisah-pisah"], ["bm", 75, "menjadi haram karena penyusuan apa yang haram karena nasab"]],
  },
  "b-syarat-akad": {
    poin: [
      ["Yang harus ada", ["Calon suami dan calon istri yang halal dinikahi.", "Wali dari pihak perempuan.", "Dua orang saksi.", "Ijab dari wali dan kabul dari calon suami."]],
      ["Syarat wali dan saksi", ["Islam, baligh, berakal, merdeka, laki-laki, dan adil."]],
      ["Alasannya", ["Nabi ﷺ menegaskan tidak ada nikah kecuali dengan wali. Saksi menjaga pernikahan supaya diketahui dan tidak diingkari."]],
    ],
    src: [["bm", 63, "nikah kecuali dengan wali"], ["fq", 113, "Akad nikah juga tidak sah kecuali dengan hadirnya"]],
  },
  "b-walimah": {
    poin: [
      ["Yang perlu diketahui", ["Yang wajib adalah datang. Makan hidangannya tidak wajib.", "Undangan selain pernikahan, seperti syukuran, dianjurkan didatangi.", "Walimah cukup sesuai kemampuan. Walimah Nabi ﷺ pernah hanya kurma, keju kering, dan minyak samin."]],
      ["Alasannya", ["Datang ke walimah memuliakan yang mengundang. Nabi ﷺ menyuruh orang yang diundang ke walimah untuk mendatanginya."]],
    ],
    contoh: ["Sakit atau ada tugas yang tidak bisa ditinggalkan: boleh tidak datang, lalu sampaikan maaf."],
    src: [["fq", 118, "tidak wajib memakannya menurut pendapat yang paling sahih"], ["bm", 67, "diundang ke walimah, hendaklah ia mendatanginya"], ["bm", 67, "Di dalamnya tidak ada roti dan tidak ada daging"]],
  },
  "b-talak-haid": {
    poin: [
      ["Mengapa dilarang ketika haid", ["Masa iddah istri menjadi lebih panjang, karena sisa haid itu tidak dihitung.", "Ketika Ibnu Umar mentalak istrinya yang sedang haid, Nabi ﷺ menyuruhnya merujuk dan menunggu sampai suci."]],
      ["Apakah talaknya tetap jatuh?", ["Talaknya haram dilakukan, tetapi tetap jatuh. Karena itu Ibnu Umar disuruh merujuk istrinya."]],
      ["Yang dikecualikan", ["Istri yang hamil, yang sudah tidak haid lagi, dan yang belum pernah digauli."]],
    ],
    contoh: ["Di Indonesia perceraian diurus melalui Pengadilan Agama supaya hak istri dan anak terjaga."],
    src: [["bm", 70, "Perintahkanlah ia agar merujuknya, kemudian membiarkannya sampai suci"], ["fq", 128, "sisa haidnya tidak dihitung quru'"]],
  },
  "b-rujuk": {
    poin: [
      ["Caranya", ["Suami mengucapkan rujuk dengan kalimat yang jelas, misalnya «Aku merujukmu».", "Dilakukan sebelum iddah istri habis.", "Tidak perlu akad dan mahar baru."], 1],
      ["Bila iddah sudah habis", ["Harus akad nikah baru dengan wali, saksi, dan mahar.", "Jatah talaknya melanjutkan yang tersisa, bukan mulai dari awal."]],
      ["Alasannya", ["Selama iddah, ikatan talak satu dan dua belum putus sepenuhnya, sehingga masih ada kesempatan memperbaiki rumah tangga."]],
    ],
    contoh: ["Laporkan rujuk ke KUA supaya tercatat."],
    src: [["fq", 124, "mengembalikan istri kepada nikah dalam masa 'iddah talak yang bukan ba'in"], ["fq", 124, "dengan sisa talak yang masih ada"]],
  },
  "b-khulu": {
    poin: [
      ["Aturannya", ["Tebusannya jelas dan disepakati, misalnya mengembalikan mahar.", "Setelah khulu', suami tidak bisa merujuk sepihak.", "Bila keduanya ingin kembali, harus akad nikah baru."]],
      ["Alasannya", ["Istri Tsabit bin Qais meminta berpisah karena takut tidak bisa menunaikan kewajibannya. Nabi ﷺ menyuruhnya mengembalikan kebun maharnya, lalu Tsabit melepasnya."]],
    ],
    contoh: ["Di Indonesia jalurnya adalah cerai gugat di Pengadilan Agama."],
    src: [["bm", 69, "Apakah engkau mau mengembalikan kebunnya kepadanya"], ["fq", 120, "suami tidak dapat merujuknya"]],
  },
  "b-ihdad": {
    poin: [
      ["Lamanya", ["Empat bulan sepuluh hari.", "Bila sedang hamil: sampai melahirkan."]],
      ["Yang dihindari", ["Wewangian pada badan, pakaian, dan celak.", "Pakaian berwarna yang memang untuk berhias.", "Keluar rumah tanpa keperluan."]],
      ["Yang boleh", ["Mandi dan membersihkan badan.", "Memakai pakaian biasa yang tidak untuk berhias.", "Keluar untuk keperluan, seperti membeli makanan."]],
      ["Alasannya", ["Untuk menghormati ikatan dengan suami. Atas selain suami, berkabung paling lama tiga hari."]],
    ],
    src: [["fq", 129, "menahan diri dari berhias"], ["bm", 74, "Janganlah seorang perempuan berkabung atas orang yang meninggal lebih dari tiga hari"], ["fq", 128, "melahirkan kandungan"]],
  },
  "b-taaruf": {
    poin: [
      ["Langkahnya", ["Pastikan perempuan itu tidak sedang dalam lamaran orang lain dan tidak dalam masa iddah.", "Cari tahu agama dan akhlaknya lewat orang yang mengenalnya.", "Lihat wajah dan telapak tangannya bila sudah bersungguh-sungguh ingin menikah.", "Bertemu dengan didampingi mahramnya, tidak berduaan.", "Sholat istikharah dan bermusyawarah, lalu lamar lewat walinya."], 1],
      ["Alasannya", ["Orang dinikahi karena harta, kedudukan, rupa, dan agamanya. Nabi ﷺ menyuruh memilih yang beragama.", "Beliau menyuruh seorang sahabat melihat calon istrinya lebih dahulu."]],
    ],
    src: [["bm", 63, "Maka pilihlah yang beragama, niscaya engkau beruntung"], ["bm", 63, "Pergilah dan lihatlah ia"], ["rs", 291, "Janganlah salah seorang dari kalian berduaan"]],
  },
  "b-nikah-siri": {
    poin: [
      ["Kerugian bila tidak dicatat", ["Istri sulit menuntut nafkah, harta bersama, dan warisan.", "Anak sulit mengurus akta dan hak dari ayahnya.", "Bila suami mengingkari, istri tidak punya bukti."]],
      ["Bila sudah terlanjur", ["Ajukan isbat nikah ke Pengadilan Agama supaya pernikahannya diakui dan dicatat."]],
      ["Alasannya", ["Menghindari bahaya adalah kewajiban, dan catatan resmi melindungi istri serta anak."]],
    ],
    src: [["ar", 31, "Tidak boleh membahayakan diri sendiri"]],
  },
  "b-hamil-nikah": {
    poin: [
      ["Menjaga diri supaya tidak terjatuh", ["Tundukkan pandangan, karena pandangan yang haram adalah pintunya.", "Jangan berduaan dengan yang bukan mahram.", "Menikah bila mampu; bila belum, perbanyak puasa."]],
      ["Syarat taubatnya", ["Berhenti saat itu juga.", "Menyesal.", "Bertekad tidak mengulangi."], 1],
    ],
    src: [["bm", 63, "siapa yang belum mampu, hendaklah ia berpuasa"], ["rs", 291, "Janganlah salah seorang dari kalian berduaan"]],
  },
  "b-talak-wa": {
    poin: [
      ["Kapan jatuh dan tidak", ["Ditulis dengan niat mentalak: jatuh.", "Ditulis hanya untuk mengancam atau menakut-nakuti, tanpa niat talak: tidak jatuh.", "Orang yang dipaksa, tidur, atau hilang akal: tidak jatuh."]],
      ["Yang sebaiknya dilakukan", ["Jangan membahas perceraian lewat pesan. Kalimat singkat mudah disalahpahami.", "Simpan pesannya dan tanyakan kepada ustadz atau Pengadilan Agama."]],
      ["Alasannya", ["Tulisan masih mengandung kemungkinan lain, maka penentunya adalah niat penulisnya."]],
    ],
    src: [["fq", 121, "Bila suami meniatkan talak dengan ucapan kinayah, talaknya jatuh"]],
  },
  "b-talak-tiga": {
    poin: [
      ["Lima syarat supaya halal dinikahi lagi", ["Iddahnya dari suami pertama selesai.", "Ia menikah sah dengan laki-laki lain.", "Keduanya benar-benar hidup sebagai suami istri.", "Kemudian berpisah dengan sebab yang wajar.", "Iddahnya dari suami kedua selesai."], 1],
      ["Alasannya", ["Batas tiga kali membuat suami tidak mempermainkan talak.", "Nikah pura-pura supaya halal kembali dilaknat oleh Nabi ﷺ, baik pelakunya maupun yang memintanya."]],
    ],
    src: [["fq", 124, "istri itu tidak halal baginya kecuali setelah terpenuhi lima syarat"], ["bm", 63, "melaknat muhallil"]],
  },
  "b-safar-wanita": {
    poin: [
      ["Yang sebaiknya diusahakan", ["Ditemani suami atau mahram.", "Bila tidak ada, pergi bersama rombongan perempuan yang dipercaya.", "Beri tahu keluarga tujuan, jadwal, dan tempat menginap.", "Hindari berduaan dengan laki-laki yang bukan mahram di perjalanan."]],
      ["Alasannya", ["Tujuan aturannya menjaga keselamatan dan kehormatan perempuan. Nabi ﷺ bahkan menyuruh seorang sahabat meninggalkan tugas perang untuk menemani istrinya berhaji."]],
    ],
    src: [["rs", 179, "Pergilah dan berhajilah bersama istrimu"]],
  },
  "b-adil-anak": {
    poin: [
      ["Alasannya", ["Pemberian yang tidak sama mudah menimbulkan iri dan permusuhan di antara saudara.", "Nabi ﷺ bertanya kepada ayah An-Nu'man: «Apakah semua anakmu engkau beri seperti ini?» Ketika dijawab tidak, beliau menyuruh mengambilnya kembali."]],
      ["Yang tidak termasuk membeda-bedakan", ["Biaya menurut kebutuhan, seperti biaya kuliah kakak dan biaya sekolah adik.", "Biaya berobat anak yang sakit."]],
    ],
    contoh: ["Memberi motor kepada satu anak karena ia bekerja jauh: jelaskan alasannya kepada anak yang lain."],
    src: [["bm", 58, "Apakah semua anakmu engkau beri seperti ini"]],
  },
  "b-kb": {
    poin: [
      ["Rinciannya", ["Menunda kehamilan (pil, suntik, spiral, kondom): boleh bila suami istri sepakat dan aman.", "Menghentikan keturunan selamanya: tidak boleh, kecuali ada alasan kesehatan yang kuat.", "Pil penunda haid untuk haji atau puasa: boleh bila tidak membahayakan. Tanyakan dokter lebih dahulu."]],
      ["Alasannya", ["Para sahabat melakukan 'azl (mencegah kehamilan) pada masa Nabi ﷺ, dan beliau tidak melarangnya."]],
    ],
    src: [["bm", 65, "Seandainya hal itu sesuatu yang dilarang"]],
  },
  /* ------------------------------------------------ makanan dan sembelihan */
  "b-hewan-haram": {
    poin: [
      ["Rinciannya", ["Binatang buas bertaring: singa, harimau, anjing.", "Burung berkuku tajam: elang, rajawali.", "Hewan yang dipandang menjijikkan."]],
      ["Alasannya", ["Nabi ﷺ bersabda, setiap binatang buas yang bertaring haram dimakan. Beliau juga melarang keledai jinak dan mengizinkan daging kuda."]],
    ],
    src: [["bm", 91, "Setiap binatang buas yang bertaring, memakannya haram"], ["bm", 91, "melarang daging keledai jinak dan mengizinkan daging kuda"], ["fq", 154, "seperti singa dan harimau"]],
  },
  "b-bangkai-halal": {
    poin: [
      ["Mengapa ikan tidak perlu disembelih", ["Hewan laut halal tanpa disembelih menurut pendapat yang sahih.", "Hewan darat yang halal tetap harus disembelih; bila mati sendiri menjadi bangkai."]],
    ],
    contoh: ["Ikan laut yang ditemukan sudah mati dan masih segar: halal.", "Ayam yang mati tertabrak sebelum disembelih: haram."],
    src: [["fq", 153, "Adapun hewan laut yang boleh dimakan, halal tanpa disembelih"], ["fq", 154, "tidak halal kecuali dengan penyembelihan menurut syariat"]],
  },
  "b-terpaksa-haram": {
    poin: [
      ["Syaratnya", ["Khawatir meninggal atau sakit berat karena lapar.", "Tidak ada makanan halal.", "Makan secukupnya untuk bertahan, tidak sampai kenyang."]],
      ["Alasannya", ["Menjaga nyawa didahulukan. Setelah makanan halal ada, hukumnya kembali haram."]],
    ],
    contoh: ["Restoran halal sedikit jauh dari hotel: belum termasuk terpaksa."],
    src: [["fq", 154, "ia tidak mendapatkan makanan yang halal"]],
  },
  "b-sembelih": {
    poin: [
      ["Urutannya", ["Tajamkan pisau dan tenangkan hewannya.", "Baringkan dan hadapkan ke kiblat.", "Baca «Bismillah», shalawat, dan takbir.", "Potong tenggorokan dan kerongkongan sampai putus dalam satu kali."], 1],
      ["Yang wajib dan yang sunnah", ["Wajib: tenggorokan dan kerongkongan terputus seluruhnya.", "Sunnah: dua urat leher ikut terputus, membaca basmalah, menghadap kiblat.", "Bila basmalah terlupa, sembelihannya tetap halal."]],
      ["Alasannya", ["Memutus kedua saluran membuat hewan cepat mati dan darahnya keluar. Nabi ﷺ menyuruh menajamkan pisau supaya hewan tidak tersiksa."]],
    ],
    src: [["fq", 153, "Pemotongannya dalam satu kali"], ["fq", 156, "Bila tidak membacanya, sembelihan itu halal"], ["bm", 92, "menajamkan pisaunya dan menenangkan hewan sembelihannya"]],
  },
  "b-sembelihan-siapa": {
    poin: [
      ["Rinciannya", ["Muslim laki-laki atau perempuan yang mampu menyembelih, termasuk anak yang sudah mumayyiz: halal.", "Yahudi dan Nasrani: halal.", "Orang yang tidak punya kitab suci: tidak halal."]],
    ],
    contoh: ["Ragu dengan daging di pasar negeri nonmuslim: cari label halal atau tanyakan penyembelihannya."],
    src: [["fq", 153, "yang baligh atau mumayyiz yang mampu menyembelih"]],
  },
  "b-potongan-hidup": {
    poin: [
      ["Alasannya", ["Daging hewan darat halal karena disembelih, sedangkan potongan dari hewan hidup tidak melalui penyembelihan.", "Nabi ﷺ bersabda, bagian yang dipotong dari hewan yang masih hidup adalah bangkai."]],
    ],
    contoh: ["Ekor kambing yang terputus ketika kambingnya masih hidup: tidak boleh dimakan.", "Bulu domba yang dicukur: suci dan boleh dipakai."],
    src: [["bm", 0, "Bagian yang dipotong dari hewan ternak ketika ia masih hidup adalah bangkai"]],
  },
  "b-daging-kurban": {
    poin: [
      ["Pembagian kurban sunnah", ["Boleh dimakan sendiri sampai sepertiga.", "Selebihnya untuk fakir miskin; boleh juga sebagian dihadiahkan.", "Paling utama: sedekahkan semuanya, sisakan beberapa suap untuk mengambil berkah."]],
      ["Yang dilarang", ["Menjual daging, kulit, atau bulunya.", "Menjadikan kulit atau daging sebagai upah tukang jagal.", "Memakan kurban nadzar. Semuanya wajib disedekahkan."]],
      ["Alasannya", ["Kurban sudah diserahkan sebagai ibadah, maka tidak boleh ditukar dengan uang untuk pemiliknya."]],
    ],
    contoh: ["Upah tukang jagal dibayar dengan uang tersendiri, bukan dengan kulit atau kepala hewannya."],
    src: [["fq", 156, "Haram pula menjadikannya upah bagi tukang jagal"], ["fq", 156, "Yang paling utama adalah menyedekahkan semuanya"]],
  },
  "b-aqiqah": {
    poin: [
      ["Waktunya", ["Hari ketujuh. Hari kelahiran ikut dihitung.", "Lahir hari Senin berarti aqiqah hari Ahad berikutnya.", "Terlewat dari hari ketujuh tetap boleh sampai anak baligh."]],
      ["Yang dilakukan bersamanya", ["Mencukur rambut bayi.", "Memberi nama."]],
      ["Alasannya", ["Nabi ﷺ bersabda, setiap anak tergadai dengan aqiqahnya: disembelihkan pada hari ketujuh, dicukur rambutnya, dan diberi nama."]],
    ],
    contoh: ["Hanya mampu satu kambing untuk anak laki-laki: tetap sah. Nabi ﷺ mengaqiqahi Al-Hasan dan Al-Husain masing-masing seekor domba."],
    src: [["fq", 157, "Hari kelahiran dihitung dari yang tujuh itu"], ["bm", 94, "Setiap anak tergadai dengan aqiqahnya"], ["bm", 94, "mengaqiqahi Al-Hasan dan Al-Husain masing-masing seekor domba"]],
  },
  "b-makan-berdiri": {
    poin: [
      ["Alasannya", ["Nabi ﷺ pernah minum air zamzam sambil berdiri. Ali juga melakukannya supaya orang tahu hal itu boleh.", "Beliau juga melarang minum berdiri. Imam An-Nawawi menyatukan keduanya: boleh, dan duduk lebih sempurna."]],
    ],
    contoh: ["Di pesta tanpa kursi: boleh makan sambil berdiri, dan lebih baik mencari tempat duduk."],
    src: [["rs", 114, "Sungguh, aku melihat Rasulullah ﷺ melakukan seperti yang kalian lihat"]],
  },
  "b-adab-makan": {
    poin: [
      ["Urutannya", ["Baca «Bismillah».", "Makan dengan tangan kanan.", "Ambil yang dekat dengan kita.", "Ambil dan bersihkan suapan yang jatuh, lalu makan.", "Habiskan sisa di piring dan jari.", "Baca «Alhamdulillah» setelah selesai."], 1],
      ["Alasannya", ["Basmalah membuat makanan diberkahi. Sisa makanan dihabiskan karena kita tidak tahu di bagian mana berkahnya."]],
    ],
    src: [["rs", 16, "ia tidak tahu di bagian makanan yang mana keberkahan berada"]],
  },
  "b-aqiqah-sendiri": {
    poin: [
      ["Rinciannya", ["Sebelum baligh: orang tua masih dianjurkan mengaqiqahi.", "Setelah baligh: anjuran bagi orang tua selesai, dan anak itu boleh mengaqiqahi dirinya sendiri atau tidak."]],
    ],
    contoh: ["Uangnya cukup untuk satu kambing menjelang Idul Adha: dahulukan kurban, karena waktunya terbatas."],
    src: [["fq", 157, "adapun anak itu boleh memilih mengaqiqahi dirinya sendiri atau tidak"]],
  },
  "b-hama": {
    poin: [
      ["Caranya", ["Bunuh dengan cepat supaya tidak tersiksa.", "Utamakan mencegah: tutup makanan dan bersihkan rumah."]],
      ["Alasannya", ["Hewan yang mengganggu boleh dibunuh untuk menolak bahayanya.", "Nabi ﷺ menyuruh membunuh tokek, dan membunuhnya dalam satu pukulan lebih besar pahalanya."]],
    ],
    src: [["rs", 370, "memerintahkannya membunuh tokek"], ["rs", 370, "Siapa yang membunuh seekor tokek pada pukulan pertama"]],
  },
  "b-kurban-kuku": {
    poin: [
      ["Rinciannya", ["Berlaku untuk orang yang berkurban. Anggota keluarga lain tidak terkena.", "Mulai terlihatnya hilal Dzulhijjah sampai hewannya disembelih."]],
    ],
    contoh: ["Terlanjur memotong kuku tanggal 3 Dzulhijjah: kurbannya tetap sah."],
  },
  "b-parfum": {
    poin: [
      ["Alasannya", ["Khamr adalah minuman yang memabukkan. Alkohol pada parfum dan pembersih tangan dibuat untuk pewangi dan pembersih, bukan untuk diminum.", "Sebagian ulama lebih berhati-hati. Bila ingin aman dari perbedaan pendapat, pakai yang tanpa alkohol."]],
    ],
    contoh: ["Selesai memakai hand sanitizer lalu sholat: sah, tangan tidak perlu dicuci ulang."],
    src: [["bm", 86, "Setiap yang memabukkan adalah khamar"]],
  },
  "b-tape": {
    poin: [
      ["Ukurannya", ["Yang memabukkan: haram, sedikit atau banyak.", "Khamr yang berubah sendiri menjadi cuka: suci dan halal.", "Makanan yang sengaja diberi arak masak: haram."]],
      ["Alasannya", ["Nabi ﷺ bersabda, apa yang banyaknya memabukkan, sedikitnya pun haram."]],
    ],
    contoh: ["Air tape yang disimpan sampai memabukkan: haram diminum."],
    src: [["bm", 86, "Apa yang banyaknya memabukkan, maka sedikitnya pun haram"]],
  },
  "b-vape": {
    poin: [
      ["Alasannya", ["Cairannya umumnya berisi nikotin yang membuat ketagihan.", "Uang habis untuk sesuatu yang merugikan badan.", "Orang di sekitar ikut menghirup asapnya."]],
      ["Langkah berhenti", ["Tetapkan tanggal berhenti dan buang alatnya.", "Jauhi teman dan tempat yang mengajak.", "Ganti dengan puasa sunnah, olahraga, atau permen tanpa nikotin.", "Minta bantuan dokter bila sulit."], 1],
    ],
  },
  "b-narkoba": {
    poin: [
      ["Alasannya", ["Setiap yang memabukkan haram, dan sedikitnya sama haramnya dengan banyaknya.", "Akal adalah alat memahami agama. Merusaknya berarti merusak ibadah dan hidup."]],
      ["Bila sudah terlanjur", ["Berhenti dan ceritakan kepada orang tua atau ustadz yang dipercaya.", "Minta rehabilitasi. Negara menyediakannya lewat BNN dan rumah sakit."]],
    ],
    src: [["bm", 86, "Setiap yang memabukkan adalah khamar"], ["bm", 86, "Apa yang banyaknya memabukkan, maka sedikitnya pun haram"]],
  },
  "b-vaksin": {
    poin: [
      ["Yang perlu ditanyakan", ["Apakah sudah ada fatwa MUI untuk vaksin itu?", "Apakah ada pilihan yang halal?", "Seberapa besar bahayanya bila tidak divaksin?"]],
      ["Alasannya", ["Darurat membolehkan yang terlarang sekadar kebutuhan, seperti orang kelaparan yang boleh makan bangkai untuk bertahan hidup.", "Bila yang halal ada, kembali ke hukum asal: Allah tidak menjadikan kesembuhan pada yang haram."]],
    ],
    src: [["bm", 86, "Allah tidak menjadikan kesembuhan kalian pada apa yang diharamkan-Nya"]],
  },
};
