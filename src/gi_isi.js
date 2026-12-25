// v11.2 Isi Games Islami: ruang, daftar permainan tiap mode, dan bahan yang ditulis tangan (teka-teki, hati, kata, percobaan, film).
// Berkas ini hanya data (dipakai juga oleh tools/suara untuk merekam semua kalimatnya). Permainannya ada di gi_main.js dan gi_gambar.js, filmnya di gi_film.js.
// Tokoh suara (s) ada di TOKOH; tiap tokoh bersuara lain supaya tidak terdengar satu orang terus.
import { FILM } from "./film_isi.js";
export { FILM };
export const TOKOH = {
  // [suara, lagak, geser nada, laju]: lagak 1 + geser 0 = rekaman apa adanya. Olahan nada membuat suara terdengar kaku, jadi hanya dipakai tipis untuk anak dan kakek.
  lebah: ["Leda", 1, 1.5, 1.04], sorak1: ["Fenrir", 1, 0, 1.06], sorak2: ["Zephyr", 1, 1, 1.06], sorak3: ["Sadachbia", 1, 0, 1.05], sorak4: ["Leda", 1, 2, 1.05], sorak5: ["Puck", 1, 0, 1.06],
  adik: ["Leda", 1, 2, 1.02], teman: ["Aoede", 1, 2, 1.04], kakak: ["Autonoe", 1, 0, 1.03], ibu: ["Vindemiatrix", 1, 0, 1], ayah: ["Achird", 1, 0, 1.02], kakek: ["Charon", 1, -1, 0.96], besar: ["Charon", 1, -2, 0.95], mungil: ["Leda", 1, 3, 1.06], lucu: ["Puck", 1, 2, 1.06],
  putri: ["Zephyr", 1, 1.5, 1.04], ustadzah: ["Laomedeia", 1, 0, 1.03], guru: ["Achird", 1, 0, 1.03], musyrif: ["Umbriel", 1, 0, 1.04], santri: ["Aoede", 1, 1, 1], nenek: ["Gacrux", 1, 0, 0.96],
  cerita1: ["Callirrhoe", 1, 0, 1], cerita2: ["Sadachbia", 1, 0, 1.03], cerita3: ["Kore", 1, 0, 1], cerita4: ["Algieba", 1, 0, 0.98], muda: ["Sadachbia", 1, 0, 1.04], dewasa: ["Sulafat", 1, 0, 1.02],
  // tokoh cerita Petualangan (petualang_isi.js)
  t_narator: ["Algieba", 1, 0, 1.03], t_adik: ["Leda", 1, 2, 1.02], t_teman: ["Aoede", 1, 2, 1.05], t_santri: ["Aoede", 1, 1, 1], t_putri: ["Zephyr", 1, 1.5, 1.04], t_kakak: ["Autonoe", 1, 0, 1.03], t_ayah: ["Charon", 1, 0, 1.03], t_ibu: ["Sulafat", 1, 0, 1.02], t_guru: ["Achird", 1, 0, 1.03], t_musyrif: ["Umbriel", 1, 0, 1.05], t_ustadzah: ["Laomedeia", 1, 0, 1.03], t_kakek: ["Algenib", 1, -0.5, 0.96], t_nenek: ["Gacrux", 1, 0, 0.96],
};
export const RUANG = [["seni", "Gambar dan tulis", "#D9468A"], ["gerak", "Gerak jari", "#E2703A"], ["pikir", "Pikir dan ingat", "#5B4A9E"], ["tebak", "Tebak-tebakan", "#2F7FC1"], ["angka", "Angka dan kata", "#1E8A6B"], ["hati", "Hati dan sahabat", "#B5476B"], ["coba", "Coba dan temukan", "#0E7490"]];
/** id, nama, ruang, warna, ajakan (dibacakan), mode yang memakainya */
export const MAIN = [
  { id: "warnai", n: "Mewarnai", r: "seni", w: "#D9468A", a: "Pilih warna, lalu ketuk gambarnya!", m: "balita anak remaja dewasa" },
  { id: "gambar", n: "Papan gambar", r: "seni", w: "#C2542B", a: "Ayo menggambar sesukamu!", m: "balita anak remaja dewasa" },
  { id: "langkah", n: "Belajar menggambar", r: "seni", w: "#0E7490", a: "Ikuti garisnya, satu per satu!", m: "balita anak remaja dewasa" },
  { id: "komik", n: "Bikin komik", r: "seni", w: "#7A3B62", a: "Ayo bikin komikmu sendiri!", m: "anak remaja dewasa" },
  { id: "cerita", n: "Tulis cerita", r: "seni", w: "#9A6A0B", a: "Lihat gambarnya, lalu tulis ceritamu!", m: "anak remaja dewasa" },
  { id: "kaligrafi", n: "Kaligrafi", r: "seni", w: "#1E4D45", a: "Ikuti hurufnya pelan-pelan dengan pena.", m: "anak remaja dewasa" },
  { id: "titik", n: "Hubungkan titik", r: "seni", w: "#2F7FC1", a: "Ketuk titiknya berurutan!", m: "balita anak" },
  { id: "abc", n: "Tulis ABC dan 123", r: "seni", w: "#1E8A6B", a: "Ikuti bentuknya dengan jari!", m: "balita anak" },
  { id: "tulis", n: "Tulis hijaiyah", r: "seni", w: "#7A5BC0", a: "Ikuti hurufnya dengan jari.", m: "balita anak" },
  { id: "balon", n: "Pecah balon", r: "gerak", w: "#D9468A", a: "Ayo pecahkan balon!", m: "balita" },
  { id: "makan", n: "Beri makan", r: "gerak", w: "#E2703A", a: "Antar makanan ke teman yang lapar!", m: "balita anak" },
  { id: "labirin", n: "Jalan berliku", r: "gerak", w: "#1E8A6B", a: "Tuntun lebah sampai ke bunga!", m: "balita anak remaja dewasa" },
  { id: "tangkap", n: "Tangkap buah", r: "gerak", w: "#C2542B", a: "Geser keranjang, tangkap buahnya!", m: "balita anak" },
  { id: "puzzle", n: "Puzzle", r: "gerak", w: "#5B4A9E", a: "Susun gambarnya sampai utuh!", m: "balita anak remaja dewasa" },
  { id: "kembar", n: "Kartu kembar", r: "pikir", w: "#9A6A0B", a: "Buka dua kartu yang sama.", m: "balita anak remaja dewasa" },
  { id: "irama", n: "Ikuti bunyi", r: "pikir", w: "#7A5BC0", a: "Dengarkan, lalu tirukan!", m: "balita anak remaja dewasa" },
  { id: "pola", n: "Lanjutkan pola", r: "pikir", w: "#5B4A9E", a: "Lanjutannya apa?", m: "balita anak" },
  { id: "lebah", n: "Pandu lebah", r: "pikir", w: "#B7791F", a: "Susun panahnya, lalu terbangkan lebah!", m: "anak remaja dewasa" },
  { id: "cermin", n: "Cermin", r: "pikir", w: "#0E7490", a: "Buat sisi sebelah sama seperti cermin!", m: "anak remaja dewasa" },
  { id: "sudoku", n: "Sudoku gambar", r: "pikir", w: "#2F6B57", a: "Isi kotak kosong, jangan ada yang kembar sebaris!", m: "anak remaja dewasa" },
  { id: "siapa", n: "Siapa aku?", r: "tebak", w: "#2F7FC1", a: "Dengarkan teka-tekinya!", m: "balita anak" },
  { id: "gosok", n: "Gosok dan tebak", r: "tebak", w: "#0E7490", a: "Gosok gambarnya, lalu tebak!", m: "balita anak" },
  { id: "bayang", n: "Cari bayangan", r: "tebak", w: "#B5476B", a: "Ini bayangan apa?", m: "balita" },
  { id: "beda", n: "Cari yang beda", r: "tebak", w: "#C2542B", a: "Mana yang beda?", m: "balita anak" },
  { id: "cari", n: "Cari benda", r: "tebak", w: "#1E8A6B", a: "Temukan semua benda yang diminta!", m: "balita anak remaja dewasa" },
  { id: "tebakkata", n: "Tebak kata", r: "tebak", w: "#5B4A9E", a: "Tebak katanya dari petunjuk warna!", m: "remaja dewasa" },
  { id: "hitung", n: "Ayo berhitung", r: "angka", w: "#1E8A6B", a: "Ada berapa?", m: "balita" },
  { id: "kata", n: "Susun kata", r: "angka", w: "#C2542B", a: "Susun hurufnya jadi nama gambar!", m: "anak remaja" },
  { id: "warung", n: "Warung kecil", r: "angka", w: "#B7791F", a: "Bayar dengan uang yang pas!", m: "anak remaja dewasa" },
  { id: "hati", n: "Cuaca hati", r: "hati", w: "#B5476B", a: "Dengarkan ceritanya. Bagaimana cuaca hatinya?", m: "balita anak remaja dewasa" },
  { id: "apung", n: "Terapung atau tenggelam", r: "coba", w: "#0E7490", a: "Tebak dulu, lalu ceburkan!", m: "balita anak" },
  { id: "campurwarna", n: "Dapur warna", r: "coba", w: "#D9468A", a: "Campur dua warna, jadi warna apa?", m: "balita anak" },
];
export const LEVEL = ["Mudah sekali", "Mudah", "Sedang", "Sulit", "Paling sulit"];
/** kesulitan dasar tiap mode: tingkat nyata = DASAR + level (1 sampai 9) */
export const DASAR = { balita: 0, anak: 2, remaja: 4, dewasa: 4 };

/** Siapa aku?: [gambar, nama, tokoh, [petunjuk], pengecoh] */
export const SIAPA = [
  ["gajah", "gajah", "besar", ["Badanku besar sekali!", "Telingaku lebar, hidungku panjang.", "Dum, dum, dum! Siapa aku?"], ["semut", "kucing", "burung", "bebek", "kuda"]],
  ["lebah", "lebah", "mungil", ["Zzz, zzz! Aku terbang ke bunga.", "Aku membuat madu yang manis.", "Siapa aku?"], ["gajah", "ikan", "ayam", "siput", "kupu"]],
  ["ayam", "ayam", "lucu", ["Ciap, ciap, ciap! Aku baru menetas.", "Buluku kuning dan lembut.", "Siapa aku?"], ["ular", "unta", "ikan", "bebek", "burung"]],
  ["kelinci", "kelinci", "adik", ["Hop, hop, hop! Aku suka melompat.", "Telingaku panjang, makananku wortel.", "Siapa aku?"], ["sapi", "katak", "siput", "kucing", "domba"]],
  ["sapi", "sapi", "besar", ["Mooo! Aku makan rumput.", "Susuku diminum banyak anak.", "Siapa aku?"], ["ayam", "lebah", "singa", "kambing", "kuda"]],
  ["kucing", "kucing", "adik", ["Meong! Aku suka dielus.", "Aku berjalan pelan dan suka ikan.", "Siapa aku?"], ["gajah", "katak", "ikan", "harimau", "kelinci"]],
  ["katak", "katak", "lucu", ["Kwek, kwek, kwek! Aku suka hujan.", "Waktu kecil aku berudu, sekarang aku pandai melompat.", "Siapa aku?"], ["kuda", "sapi", "burung", "kelinci", "kura"]],
  ["siput", "siput", "mungil", ["Pelan, pelan, pelan.", "Rumahku kugendong ke mana-mana.", "Siapa aku?"], ["kuda", "singa", "mobil", "kura", "ular"]],
  ["matahari", "matahari", "besar", ["Aku datang di pagi hari.", "Aku membuat jemuran cepat kering.", "Siapa aku?"], ["bulan", "payung", "hujan", "lampu", "api"]],
  ["payung", "payung", "teman", ["Saat hujan aku dibuka.", "Saat reda aku dilipat lagi.", "Benda apakah aku?"], ["sepatu", "bola", "kursi", "awan", "tas"]],
  ["jam", "jam", "teman", ["Tik, tok, tik, tok!", "Aku punya angka, tapi tidak pandai berhitung.", "Benda apakah aku?"], ["buku", "bola", "roti", "kunci", "lampu"]],
  ["sepatu", "sepatu", "lucu", ["Aku selalu berdua.", "Aku menemani kakimu ke sekolah.", "Benda apakah aku?"], ["tas", "pensil", "payung", "tangan", "kursi"]],
  ["unta", "unta", "kakek", ["Aku berjalan jauh di padang pasir.", "Di punggungku ada punuk.", "Siapa aku?"], ["ikan", "bebek", "paus", "jerapah", "kuda"]],
  ["jerapah", "jerapah", "kakak", ["Leherku paling panjang.", "Aku makan daun di pohon yang tinggi.", "Siapa aku?"], ["kura", "semut", "unta", "zebra", "gajah"]],
  ["semut", "semut", "mungil", ["Badanku kecil, tapi aku kuat.", "Aku berjalan berbaris bersama teman-temanku.", "Siapa aku?"], ["gajah", "unta", "singa", "lebah", "labalaba"]],
  ["kunci", "kunci", "teman", ["Aku kecil, tetapi bisa membuka pintu.", "Jangan sampai aku hilang, ya!", "Benda apakah aku?"], ["bola", "roti", "bunga", "lampu", "pensil"]],
  ["bulan", "bulan", "ibu", ["Aku terlihat di malam hari.", "Kadang aku bulat, kadang seperti sabit.", "Siapa aku?"], ["matahari", "bola", "api", "bintang", "awan"]],
  ["buku", "buku", "kakak", ["Aku punya banyak halaman.", "Bacalah aku, kamu jadi tahu banyak hal.", "Benda apakah aku?"], ["roti", "bola", "sepatu", "tas", "pensil"]],
  ["kura", "kura-kura", "kakek", ["Aku berjalan lambat.", "Kalau takut, aku masuk ke tempurungku.", "Siapa aku?"], ["kuda", "burung", "pesawat", "siput", "buaya"]],
  ["pinguin", "pinguin", "lucu", ["Aku burung, tapi tidak bisa terbang.", "Aku pandai berenang di tempat yang dingin.", "Siapa aku?"], ["unta", "ayam", "singa", "bebek", "lumba"]],
  ["roket", "roket", "besar", ["Tiga, dua, satu! Wus!", "Aku terbang tinggi sampai ke angkasa.", "Benda apakah aku?"], ["bus", "sepeda", "perahu", "pesawat", "kereta"]],
  ["awan", "awan", "ibu", ["Aku putih dan melayang di langit.", "Kalau aku penuh air, turunlah hujan.", "Siapa aku?"], ["bumi", "api", "bulan", "gunung", "balon"]],
  ["paus", "paus", "besar", ["Rumahku di laut yang dalam.", "Aku besar sekali, dan aku bukan ikan.", "Siapa aku?"], ["ayam", "kucing", "ikan", "lumba", "gurita"]],
  ["pensil", "pensil", "teman", ["Badanku kurus dan ujungku runcing.", "Aku menemanimu menulis dan menggambar.", "Benda apakah aku?"], ["bola", "payung", "roti", "buku", "kunci"]],
].map(x => [x[0], x[1], x[2], [x[3][0], x[3].slice(1).join(" ")], x[4]]); // kalimat terakhir digabung supaya tetap diucapkan tokohnya
/** cuaca hati: [id, nama, gambar] */
export const CUACA = { cerah: ["Senang", "cerah"], hujan: ["Sedih", "hujan"], petir: ["Marah", "petir"], gelap: ["Takut", "gelap"], angin: ["Gelisah", "angin"], pelangi: ["Lega", "pelangi"] };
/** Cuaca hati: {o tokoh gambar, l latar, s tokoh suara, t cerita, c cuaca, b [pilihan terbaik, lainnya…], j penjelasan} */
export const HATI = {
  balita: [
    { o: "adik", l: "jalan", s: "adik", t: "Balonku lepas dan terbang tinggi. Huhu, balonku hilang.", c: "hujan", b: ["Memeluk dan menemaninya", "Menertawakannya"], j: "Kalau teman sedih, kita temani." },
    { o: "teman", l: "makan", s: "teman", t: "Hore! Ibu membuatkan kue kesukaanku!", c: "cerah", b: ["Ikut senang dan bilang terima kasih", "Merebut kuenya"], j: "Kalau diberi, kita bilang terima kasih." },
    { o: "adik", l: "malam", s: "adik", t: "Lampunya mati. Gelap sekali. Aku mau dipeluk Ibu.", c: "gelap", b: ["Memegang tangannya", "Menakut-nakutinya"], j: "Kalau teman takut, kita pegang tangannya." },
    { o: "teman", l: "sekolah", s: "teman", t: "Hei! Mainanku direbut! Aku kesal sekali!", c: "petir", b: ["Tarik napas, lalu bicara baik-baik", "Memukul"], j: "Kalau marah, kita tarik napas dulu." },
    { o: "kakak", l: "kamar", s: "kakak", t: "Bonekaku yang hilang sudah ketemu! Alhamdulillah.", c: "pelangi", b: ["Menyimpannya dengan rapi", "Melemparnya"], j: "Rasanya lega kalau yang hilang ketemu lagi." },
    { o: "adik", l: "jalan", s: "adik", t: "Aduh, aku jatuh. Lututku sakit.", c: "hujan", b: ["Menolongnya berdiri", "Meninggalkannya"], j: "Kalau teman jatuh, kita tolong." }],
  anak: [
    { o: "teman", l: "sekolah", s: "teman", t: "Aku sudah belajar, tapi nilaiku tetap kecil.", c: "hujan", b: ["Mengajaknya belajar bersama", "Memamerkan nilaimu", "Diam saja lalu pergi"], j: "Teman yang baik menemani, lalu mengajak bangkit lagi." },
    { o: "adik", l: "sekolah", s: "adik", t: "Besok aku maju ke depan kelas. Perutku rasanya mulas.", c: "angin", b: ["Menemaninya berlatih malam ini", "Bilang ia pasti gagal", "Menyuruhnya bolos"], j: "Gelisah sebelum tampil itu biasa. Berlatih membuatnya berkurang." },
    { o: "kakak", l: "kamar", s: "kakak", t: "Adik mencoret bukuku yang baru. Uh, kesal!", c: "petir", b: ["Menjauh sebentar, lalu bicara pelan", "Mencoret buku adik juga", "Membentaknya"], j: "Saat marah, beri jeda dulu supaya kata-kata kita tidak menyakiti." },
    { o: "teman", l: "jalan", s: "teman", t: "Aku murid baru. Belum ada yang mengajakku bermain.", c: "hujan", b: ["Menyapa dan mengajaknya bermain", "Membicarakannya dari jauh", "Pura-pura tidak lihat"], j: "Satu sapaan kecil bisa mengubah hari seseorang." },
    { o: "adik", l: "makan", s: "adik", t: "Aku memecahkan gelas Ibu. Aku takut mengaku.", c: "gelap", b: ["Mengaku dan minta maaf", "Menyalahkan kucing", "Menyembunyikan pecahannya"], j: "Jujur memang berat di awal, tetapi hati jadi ringan." },
    { o: "teman", l: "masjid", s: "teman", t: "Aku sudah minta maaf, dan dia memaafkanku. Kami main lagi!", c: "pelangi", b: ["Tidak mengulangi kesalahan itu", "Mengungkitnya terus", "Mengejeknya lagi"], j: "Maaf menjadi utuh bila kesalahannya tidak diulang." },
    { o: "kakak", l: "sekolah", s: "kakak", t: "Temanku menang lomba. Aku ikut bertepuk tangan paling keras!", c: "cerah", b: ["Mengucapkan selamat kepadanya", "Bilang ia hanya beruntung", "Tidak mau bicara lagi"], j: "Ikut senang untuk teman membuat hati lapang." },
    { o: "adik", l: "jalan", s: "adik", t: "Ada yang memanggilku dengan ejekan. Semua orang tertawa.", c: "hujan", b: ["Membelanya dan memberi tahu guru", "Ikut tertawa", "Merekamnya"], j: "Diam saja membuat ejekan berlanjut. Beri tahu orang dewasa." }],
  remaja: [
    { o: "teman", l: "sekolah", s: "muda", t: "Pesanku di grup dibaca semua orang, tetapi tidak ada yang membalas.", c: "angin", b: ["Bertanya langsung kepada satu teman dekat", "Mengirim sindiran di status", "Keluar dari semua grup", "Menuduh mereka membenciku"], j: "Tidak dibalas belum tentu dijauhi. Bertanya baik-baik lebih jernih daripada menebak." },
    { o: "kakak", l: "kamar", s: "kakak", t: "Aku melihat foto liburan teman-temanku. Hidupku terasa membosankan.", c: "hujan", b: ["Meletakkan HP dan melakukan hal yang kusukai", "Menggulir foto lebih lama", "Mengunggah hal palsu", "Menyalahkan orang tua"], j: "Yang diunggah orang biasanya hanya bagian terbaik dari harinya." },
    { o: "teman", l: "masjid", s: "teman", t: "Hafalanku tertinggal dari teman-teman. Rasanya ingin berhenti saja.", c: "hujan", b: ["Membuat target kecil bersama ustadz", "Berhenti sekarang juga", "Memalsukan setoran", "Menghindari halaqah"], j: "Target kecil yang tercapai tiap hari mengembalikan semangat." },
    { o: "kakak", l: "sekolah", s: "kakak", t: "Rahasiaku diceritakan sahabatku kepada orang lain. Dadaku panas.", c: "petir", b: ["Menenangkan diri, lalu bicara berdua", "Membalas membuka rahasianya", "Memarahinya di depan umum", "Menulis namanya di media sosial"], j: "Bicara setelah tenang membuat inti masalahnya sampai." },
    { o: "teman", l: "jalan", s: "muda", t: "Teman-teman mengajakku melakukan hal yang aku tahu salah.", c: "angin", b: ["Menolak dengan tegas, lalu pergi", "Ikut supaya diterima", "Ikut sebentar saja", "Menonton dari dekat"], j: "Berani menolak adalah cara menjaga diri." },
    { o: "teman", l: "makan", s: "teman", t: "Akhirnya aku jujur kepada Ayah. Ternyata beliau mendengarkan.", c: "pelangi", b: ["Berterima kasih dan memperbaiki diri", "Menyembunyikan masalah berikutnya", "Mengulang kesalahan yang sama", "Menganggapnya selesai begitu saja"], j: "Kepercayaan tumbuh dari kejujuran yang diulang." },
    { o: "kakak", l: "sekolah", s: "kakak", t: "Ada teman yang akhir-akhir ini murung dan suka menyendiri.", c: "hujan", b: ["Mendekatinya, bertanya, lalu mengajaknya menemui guru", "Membiarkannya sampai membaik sendiri", "Menyebarkan ceritanya", "Menyuruhnya jangan lebay"], j: "Didengarkan saja sudah menolong. Untuk hal berat, ajak orang dewasa." },
    { o: "teman", l: "masjid", s: "muda", t: "Namaku dipanggil sebagai juara. Aku hampir tidak percaya!", c: "cerah", b: ["Bersyukur dan berterima kasih kepada yang membantu", "Merendahkan peserta lain", "Memamerkannya terus-menerus", "Berhenti belajar"], j: "Syukur membuat keberhasilan tidak berubah menjadi sombong." }],
  dewasa: [
    { o: "ibu", l: "dapur", s: "ibu", t: "Seharian mengurus rumah, dan tidak ada yang bertanya aku lelah atau tidak.", c: "hujan", b: ["Mengambil alih satu pekerjaan dan mendengarkannya", "Bilang semua orang juga lelah", "Menyuruhnya istirahat sambil tetap duduk", "Membahas pekerjaan sendiri"], j: "Bantuan nyata yang kecil sering lebih terasa daripada nasihat." },
    { o: "ayah", l: "kamar", s: "ayah", t: "Pekerjaanku menumpuk, dan malam ini aku tidak bisa tidur memikirkannya.", c: "angin", b: ["Menuliskan tiga hal terpenting untuk besok", "Membuka pesan kantor sampai pagi", "Memarahi keluarga", "Menunda semuanya"], j: "Pikiran lebih tenang ketika beban dipindahkan ke catatan." },
    { o: "ibu", l: "makan", s: "ibu", t: "Anakku membanting pintu setelah aku melarangnya main HP.", c: "petir", b: ["Menunggu keduanya tenang, lalu bicara", "Membentak dari balik pintu", "Menyita semua barangnya", "Mendiamkannya berhari-hari"], j: "Aturan lebih mudah diterima ketika kedua pihak sudah tenang." },
    { o: "kakek", l: "jalan", s: "kakek", t: "Rumah terasa sepi sejak anak-anak merantau.", c: "hujan", b: ["Menelepon secara teratur dan berkunjung", "Mengirim uang saja", "Menunggu beliau menelepon", "Menghubungi saat Lebaran saja"], j: "Suara dan waktu kita sering lebih dirindukan daripada kiriman." },
    { o: "ayah", l: "pasar", s: "ayah", t: "Tetangga membicarakan usahaku yang sedang turun.", c: "hujan", b: ["Mendatanginya dan bertanya kabar dengan tulus", "Menambah ceritanya", "Menjauhinya", "Memberi nasihat tanpa diminta"], j: "Orang yang sedang sulit lebih membutuhkan teman daripada penilai." },
    { o: "ibu", l: "sekolah", s: "ibu", t: "Guru menelepon: anakku menolong temannya tanpa disuruh.", c: "cerah", b: ["Menceritakan rasa banggaku kepada anak", "Bilang itu memang sudah seharusnya", "Membandingkannya dengan kakaknya", "Tidak menyampaikan apa-apa"], j: "Pujian pada perbuatan yang jelas membuat anak ingin mengulanginya." },
    { o: "ayah", l: "masjid", s: "ayah", t: "Aku dan adikku yang lama tidak bicara akhirnya bersalaman.", c: "pelangi", b: ["Menjaga kabar dengannya setiap pekan", "Membuka lagi masalah lama", "Menunggu ia yang menghubungi", "Menceritakan pertengkaran itu ke keluarga"], j: "Hubungan yang pulih perlu dirawat dengan kabar yang teratur." },
    { o: "ibu", l: "kamar", s: "ibu", t: "Hasil pemeriksaan kesehatan keluar besok. Aku terus memikirkan yang terburuk.", c: "gelap", b: ["Menemaninya dan mendengarkan kekhawatirannya", "Bilang jangan berlebihan", "Menceritakan kisah menakutkan", "Mengganti topik"], j: "Ditemani dan didengarkan membuat rasa takut lebih ringan." }],
};
/** Terapung atau tenggelam: [gambar, nama, 1 terapung, penjelasan] */
export const APUNG = [["bola", "Bola", 1, "Bola berisi udara, jadi ringan di air."], ["kunci", "Kunci", 0, "Kunci dari logam yang padat, jadi langsung turun."], ["apel", "Apel", 1, "Di dalam apel ada banyak rongga udara."], ["wortel", "Wortel", 0, "Wortel padat, lebih berat daripada air yang didesaknya."], ["semangka", "Semangka", 1, "Semangka memang besar, tapi masih lebih ringan daripada air sebanyak itu."], ["anggur", "Anggur", 0, "Anggur kecil, tapi padat dan penuh gula."], ["balon", "Balon", 1, "Balon isinya udara semua!"], ["telur", "Telur segar", 0, "Telur segar turun ke dasar. Telur yang sudah lama justru naik."], ["pensil", "Pensil kayu", 1, "Kayu lebih ringan daripada air."], ["pisang", "Pisang", 1, "Pisang juga mengapung, lho!"], ["jeruk", "Jeruk", 1, "Kulit jeruk penuh gelembung udara kecil, seperti pelampung."], ["perahu", "Perahu", 1, "Perahu berongga, jadi mendesak banyak air."]];
/** Beri makan: [hewan, nama, makanan, nama makanan] */
export const MAKAN = [["kelinci", "Kelinci", "wortel", "wortel"], ["monyet", "Monyet", "pisang", "pisang"], ["kucing", "Kucing", "ikan", "ikan"], ["ayam", "Ayam", "jagung", "jagung"], ["beruang", "Beruang", "madu", "madu"], ["lebah", "Lebah", "bunga", "bunga"], ["gajah", "Gajah", "semangka", "semangka"], ["burung", "Burung", "anggur", "anggur"]];
/** Susun kata: [gambar, kata]; makin panjang makin sulit */
export const KATA = [["api", "API"], ["bus", "BUS"], ["jam", "JAM"], ["air", "AIR"], ["apel", "APEL"], ["bola", "BOLA"], ["ikan", "IKAN"], ["roti", "ROTI"], ["susu", "SUSU"], ["buku", "BUKU"], ["kuda", "KUDA"], ["sapi", "SAPI"], ["awan", "AWAN"], ["unta", "UNTA"], ["bulan", "BULAN"], ["gajah", "GAJAH"], ["lebah", "LEBAH"], ["katak", "KATAK"], ["rumah", "RUMAH"], ["pohon", "POHON"], ["mobil", "MOBIL"], ["roket", "ROKET"], ["kursi", "KURSI"], ["masjid", "MASJID"], ["pisang", "PISANG"], ["payung", "PAYUNG"], ["sepatu", "SEPATU"], ["kereta", "KERETA"], ["wortel", "WORTEL"], ["burung", "BURUNG"], ["kucing", "KUCING"], ["gunung", "GUNUNG"], ["bintang", "BINTANG"], ["jerapah", "JERAPAH"], ["pelangi", "PELANGI"], ["kelinci", "KELINCI"], ["pesawat", "PESAWAT"], ["harimau", "HARIMAU"], ["matahari", "MATAHARI"], ["semangka", "SEMANGKA"], ["stroberi", "STROBERI"], ["serigala", "SERIGALA"]];
/** Tebak kata (remaja dan dewasa): [kata, petunjuk], dikelompokkan menurut level */
export const TEBAKKATA = [
  [["BUKU", "Dibaca"], ["ILMU", "Dituntut seumur hidup"], ["ADAB", "Sopan santun"], ["SAFA", "Bukit tempat memulai sa'i"], ["NASI", "Makanan pokok"], ["HAJI", "Rukun Islam kelima"], ["GURU", "Pendidik"], ["TEMU", "Bersua"], ["LAUT", "Asin dan luas"], ["AYAT", "Bagian surah"]],
  [["SABAR", "Tahan menghadapi cobaan"], ["WUDHU", "Bersuci sebelum shalat"], ["ZAKAT", "Rukun Islam yang membersihkan harta"], ["PUASA", "Menahan diri sejak fajar"], ["JUJUR", "Berkata apa adanya"], ["TEMAN", "Orang yang menemani"], ["HUJAN", "Turun dari awan"], ["SUBUH", "Shalat dua rakaat"], ["KITAB", "Buku di pesantren"], ["IHRAM", "Niat masuk ibadah haji"], ["TEKUN", "Rajin dan terus-menerus"], ["PETIR", "Kilat dan gemuruh"]],
  [["SYUKUR", "Berterima kasih atas nikmat"], ["SANTRI", "Pelajar pesantren"], ["MASJID", "Tempat shalat berjamaah"], ["KIBLAT", "Arah shalat"], ["IKHLAS", "Tanpa pamrih"], ["LENTUR", "Mudah dibengkokkan"], ["AMANAH", "Dapat dipercaya"], ["MAKMUM", "Yang mengikuti imam"], ["CERDAS", "Tajam pikirannya"], ["TELITI", "Cermat dan hati-hati"], ["KAKBAH", "Bangunan di tengah Masjidil Haram"]],
  [["TAFAKUR", "Merenung dalam-dalam"], ["TAWADHU", "Rendah hati"], ["MUSAFIR", "Orang yang bepergian"], ["SEDEKAH", "Pemberian sukarela"], ["PENAWAR", "Obat racun"], ["RAMADAN", "Bulan kesembilan Hijriah"], ["SAHABAT", "Teman dekat"], ["PELANGI", "Muncul sesudah hujan"], ["TELADAN", "Contoh yang baik"]],
  [["SEMANGAT", "Gairah berbuat"], ["TETANGGA", "Penghuni rumah sebelah"], ["KEADILAN", "Memberi hak kepada yang berhak"], ["MATAHARI", "Terbit dari timur"], ["KEHENDAK", "Kemauan yang kuat"], ["SAMUDERA", "Laut yang sangat luas"], ["TELESKOP", "Alat melihat benda langit"], ["HARMONIS", "Selaras"]],
];
/** barang di warung: [gambar, nama, harga dasar ribuan] */
export const BARANG = [["roti", "roti", 3], ["susu", "susu", 6], ["telur", "telur", 2], ["pensil", "pensil", 2], ["buku", "buku", 5], ["apel", "apel", 4], ["jagung", "jagung", 3], ["madu", "madu", 15], ["bola", "bola", 12], ["payung", "payung", 25], ["semangka", "semangka", 18], ["nanas", "nanas", 8]];
/** campuran dua warna */
export const CAMPURAN = [["merah", "kuning", "jingga"], ["biru", "kuning", "hijau"], ["merah", "biru", "ungu"], ["merah", "putih", "merah muda"], ["hitam", "putih", "abu-abu"], ["merah", "hijau", "cokelat"]];
/** bentuk hubungkan titik: [nama, titik 0..100, gambar akhir] urut dari sedikit titik */
export const TITIK = [
  ["Segitiga atap", [[50, 14], [88, 82], [12, 82]]], ["Layang-layang", [[50, 8], [82, 42], [50, 94], [18, 42]]], ["Rumah", [[50, 10], [88, 44], [88, 90], [12, 90], [12, 44]]], ["Perahu", [[50, 8], [80, 56], [94, 60], [76, 88], [24, 88], [6, 60], [50, 56]]],
  ["Ikan", [[6, 50], [28, 26], [58, 24], [76, 44], [95, 24], [95, 78], [76, 58], [58, 78], [28, 76]]], ["Bintang", [[50, 6], [61, 38], [95, 38], [68, 58], [78, 92], [50, 71], [22, 92], [32, 58], [5, 38], [39, 38]]],
  ["Kubah masjid", [[50, 4], [55, 18], [76, 34], [80, 52], [92, 52], [92, 92], [8, 92], [8, 52], [20, 52], [24, 34], [45, 18]]], ["Roket", [[50, 4], [64, 24], [66, 58], [84, 78], [66, 76], [60, 90], [40, 90], [34, 76], [16, 78], [34, 58], [36, 24]]],
  ["Kupu-kupu", [[50, 28], [72, 6], [94, 16], [88, 44], [68, 52], [84, 70], [72, 92], [50, 72], [28, 92], [16, 70], [32, 52], [12, 44], [6, 16], [28, 6]]], ["Bulan sabit", [[62, 6], [40, 10], [20, 26], [12, 50], [20, 74], [40, 90], [62, 94], [80, 88], [60, 80], [48, 66], [44, 50], [48, 34], [60, 20], [80, 12]]],
];

const besar = t => t[0].toUpperCase() + t.slice(1);
export const kalimatAntar = b => `${b[1]} lapar! Mana ${b[3]}nya?`;
export const kalimatCampur = c => `${besar(c[0])} dicampur ${c[1]}, jadi apa?`;
export const KOTA = ["MasyaAllah, bagus sekali gambarnya!", "Wah, berwarna sekali! Aku suka!", "Pas! Gambarnya utuh lagi.", "Lebah sampai ke bunga!", "Sekarang giliranmu!", "Yang mana jawabannya?", "Terapung!", "Tenggelam!", "Terapung atau tenggelam?", "Apa yang sebaiknya kita lakukan?", "Bagaimana cuaca hatinya?", "Uangnya pas! Terima kasih.", "Uangnya kebanyakan.", "Coba lihat lagi ceritanya, ya.", "Gambar apa itu?", "Ketemu!", "Wah, kamu hampir selesai!", "Hap!", "Nyam, nyam! Terima kasih!", "Ayo lanjut ke yang lebih seru!", "Selamat datang! Mau main apa hari ini?", "Pilih permainan yang kamu suka!", "Kerja bagus.", "Rapi sekali jalan pikirannya.", "Lebahnya menabrak. Perbaiki panahnya, ya!", "Filmnya mulai, ya!", "Benar atau salah?", "Benar.", "Salah.", "Nah, sekarang tebak!", "Balita.", "Anak-anak."];
/** semua kalimat yang perlu direkam: [teks, tokoh] */
/** ide menggambar di papan gambar, menurut mode */
export const IDE = {
  balita: ["Gambar bola yang besar!", "Gambar matahari yang tersenyum!", "Gambar hujan, tik tik tik!", "Gambar ikan yang sedang berenang!", "Gambar bunga warna-warni!"],
  anak: ["Gambar rumah impianmu!", "Gambar kamu dan teman-temanmu!", "Gambar kendaraan dari masa depan!", "Gambar hewan yang belum pernah ada!", "Gambar masjid di dekat rumahmu!"],
  remaja: ["Gambar perasaanmu hari ini, tanpa kata.", "Gambar kota sepuluh tahun lagi.", "Gambar satu benda di dekatmu dari ingatan.", "Buat pola yang berulang."],
  dewasa: ["Gambar rumah masa kecilmu.", "Buat pola ubin masjid.", "Gambar satu hal yang kamu syukuri hari ini."],
};
/** kata yang diucapkan setelah satu huruf atau angka selesai ditulis */
export const ABJAD = { A: "A! Seperti ayam.", B: "B! Seperti bola.", C: "C! Seperti cicak.", D: "D! Seperti domba.", E: "E! Seperti ember.", F: "F! Seperti foto.", G: "G! Seperti gajah.", H: "H! Seperti hujan.", I: "I! Seperti ikan.", J: "J! Seperti jeruk.", K: "K! Seperti kucing.", L: "L! Seperti lebah.", M: "M! Seperti mobil.", N: "N! Seperti nanas.", O: "O! Seperti ombak.", P: "P! Seperti pisang.", Q: "Q! Seperti Qur'an.", R: "R! Seperti rumah.", S: "S! Seperti sapi.", T: "T! Seperti telur.", U: "U! Seperti ular.", V: "V! Seperti vas.", W: "W! Seperti wortel.", X: "X! Seperti xilofon.", Y: "Y! Seperti yoyo.", Z: "Z! Seperti zebra." };
export function ucapanGi() {
  const l = []; MAIN.forEach(x => l.push([x.a, "lebah"])); KOTA.forEach(t => l.push([t, "lebah"]));
  SIAPA.forEach(x => { x[3].forEach(t => l.push([t, x[2]])); l.push([besar(x[1]) + "!", "lebah"]); });
  Object.values(HATI).flat().forEach(x => { l.push([x.t, x.s]); l.push([x.j, "ibu"]); }); Object.values(CUACA).forEach(x => l.push([x[0] + ".", "lebah"]));
  APUNG.forEach(x => { l.push([x[1] + "!", "lebah"]); l.push([x[3], "teman"]); }); MAKAN.forEach(x => l.push([kalimatAntar(x), "lebah"])); CAMPURAN.forEach(x => l.push([kalimatCampur(x), "lebah"])); KATA.forEach(x => l.push([besar(x[1].toLowerCase()) + "!", "lebah"]));
  FILM.forEach(f => { l.push([f.n, f.s]); f.ad.forEach(a => l.push([a[1], a[2] || f.s])); f.tn.forEach(q => l.push([q[0], "lebah"])); });
  l.push(["Nol", "lebah"]); TITIK.forEach(x => l.push([x[0] + "!", "lebah"])); Object.values(IDE).flat().forEach(t => l.push([t, "lebah"])); Object.values(ABJAD).forEach(t => l.push([t, "lebah"]));
  ["balita", "anak"].forEach(m => HATI[m].forEach(x => x.b.forEach(t => l.push([t, "lebah"])))); FILM.filter(f => f.m.includes("anak")).forEach(f => f.tn.forEach(q => (Array.isArray(q[1]) ? q[1] : q[1].u || []).forEach(t => { if (t[0] !== "#") l.push([t, "lebah"]); })));
  return l;
}
