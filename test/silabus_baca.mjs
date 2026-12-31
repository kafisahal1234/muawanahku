// Pembaca silabus dari berkas: mengenali kolom, sel gabungan, JP, pekan, dua semester, daftar bernomor, yang meragukan ditandai; tema untuk wali.
// Jalankan: TZ=Asia/Jakarta node test/silabus_baca.mjs   (harus "SALAH 0"). Pembacaan berkas aslinya diuji test/silabus_unggah_layar.py.
import { build } from "esbuild";
import { fileURLToPath, pathToFileURL } from "url";
import { dirname, join } from "path";
const DIR = dirname(fileURLToPath(import.meta.url)), OUT = join(DIR, "out", ".silabus_baca.mjs");
const SHIM = `globalThis.window ??= globalThis; globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
try { if (!globalThis.navigator) globalThis.navigator = { onLine: true, userAgent: "node" }; } catch (e) {}
globalThis.addEventListener ??= () => {}; globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} }); globalThis.history ??= { pushState() {} }; globalThis.document ??= { documentElement: { classList: { add() {} }, dataset: {}, style: {} }, addEventListener() {}, createElement: () => ({ style: {} }), querySelector: () => null };
globalThis.location ??= { hostname: "server", protocol: "https:", origin: "", pathname: "/" };`;
await build({ stdin: { contents: `export * from "./src/silabus_baca.js"; export * as SL from "./src/silabus_hitung.js"; export * as TP from "./src/tema_pekan.js"; export { S, segarkanTampilan } from "./src/store.js";`, resolveDir: join(DIR, ".."), loader: "js" }, bundle: true, platform: "node", format: "esm", outfile: OUT, banner: { js: SHIM }, define: { __PAKET__: "{}", __BUILD__: '"uji"', __ASETV__: '"uji"', __SUARAV__: '"uji"', __ADEGANV__: '"uji"', __MUKA__: "{}" }, logLevel: "error" });
const M = await import(pathToFileURL(OUT).href + "?v=" + Date.now()), { bacaBlok, pilihAwal, susunMateriBerkas, saranJp, petaKolom, uraiWaktu, uraiNomor, uraiSel, semesterDari, kelasDari, SL, TP, S, segarkanTampilan } = M;
let salah = 0; const cek = (n, a, b) => { if (JSON.stringify(a) !== JSON.stringify(b)) { salah++; console.log("SALAH", n, "→", JSON.stringify(a), "harap", JSON.stringify(b)); } };
// tabel dari larik; "^" = digabung dengan sel di atasnya, "<" = digabung dengan sel di kirinya
const tabel = (rows, o = {}) => { const g = []; rows.forEach((r, i) => { g[i] = []; r.forEach((t, k) => { g[i][k] = t === "^" ? g[i - 1][k] : t === "<" ? g[i][k - 1] : t === "" ? null : { t }; }); }); return { jenis: "tabel", baris: g, ...o }; };
const teks = (...l) => ({ jenis: "teks", baris: l.map(t => ({ t })) });
const baca = (blok, opsi = {}, kelas = "7") => { const h = bacaBlok(blok), s = susunMateriBerkas(h, { pakai: pilihAwal(h, kelas), jumlahPekan: 25, ...opsi }); return { h, s, b: s.butir }; };
const ringkas = b => b.map(x => [x.bab, x.materi, x.jp, x.pekan]);

// judul kolom: urutan apa pun, nama apa pun
cek("kolom K-13", petaKolom(["No", "Kompetensi Dasar", "Materi Pokok", "Kegiatan Pembelajaran", "Penilaian", "Alokasi Waktu", "Sumber Belajar"]), { no: 0, waktu: 5, materi: 2, tujuan: 1 });
cek("kolom ATP", petaKolom(["Elemen", "Capaian Pembelajaran", "Tujuan Pembelajaran", "Materi", "JP"]), { waktu: 4, materi: 3, bab: 0, tujuan: 2 });
cek("pokok + sub pokok bahasan", petaKolom(["Minggu ke", "Pokok Bahasan", "Sub Pokok Bahasan"]), { pekan: 0, materi: 2, bab: 1 });
cek("Bab/Materi satu kolom", petaKolom(["Bab / Materi Pokok", "Tujuan"]), { materi: 0, tujuan: 1 });
cek("tidak ada materi: tidak ditebak", petaKolom(["Bab", "Tujuan Pembelajaran", "JP"]).materi, undefined);
cek("judul terpotong di PDF sempit", petaKolom(["No", "Komp etensi Dasar / Mater i Pokok", "Aloka si Wakt u"]), { no: 0, waktu: 2, materi: 1 });
// alokasi waktu
cek("waktu", ["4 JP", "2 x 40 menit", "3 pertemuan", "2 x (2 x 40 menit)", "3 x 2 JP", "2 pekan", "٣ حصص", "3 pertemuan (6 JP)", "-"].map(t => { const w = uraiWaktu(t); return w && w.n + w.s; }), ["4jp", "2jp", "3temu", "4jp", "6jp", "2pekan", "3jp", "3temu", null]);
cek("saran JP", [saranJp([uraiWaktu("3 x (2 x 40 menit)")], 90), saranJp([uraiWaktu("6 JP")], 90), saranJp([uraiWaktu("2 x 45 menit")], 90), saranJp([uraiWaktu("4 x 30 menit")], 90), saranJp([uraiWaktu("6 JP")], 0)].map(x => x && [x.n, x.dari]), [[2, "berkas"], [2, "jadwal"], [2, "jadwal"], [3, "jadwal"], null]);
cek("angka saja menurut judul", [uraiWaktu("2", "Jumlah Pertemuan").s, uraiWaktu("2", "JP").s, uraiWaktu("2", "Alokasi Waktu").s], ["temu", "jp", "angka"]);
cek("nomor", ["3", "Pekan 3", "3-4", "Minggu ke-5", "III", "2 Jan", "12/01/2027", "1, 2"].map(t => { const w = uraiNomor(t); return w && [w.a, w.b].join("-"); }), ["3-3", "3-3", "3-4", "5-5", "3-3", null, null, "1-2"]);
cek("semester", ["Semester : Genap", "SEMESTER 1", "Kelas / Semester: VII / Genap", "Kelas/Semester : VIII/2", "Semester Ganjil dan Genap", "semesta"].map(semesterDari), ["genap", "ganjil", "genap", "genap", "", ""]);
cek("kelas", ["Kelas VII", "Kelas: 9A", "KELAS / SEMESTER : VIII / 1", "bab 7"].map(t => { const k = kelasDari(t); return k && k.n + k.h; }), ["7", "9A", "8", null]);
cek("isi sel", [uraiSel("Thaharah:\n- Wudhu\n- Tayammum"), uraiSel("1. Air\n2. Najis").isi, uraiSel("Thaharah\nالطهارة").isi], [{ kepala: "Thaharah", isi: ["Wudhu", "Tayammum"] }, ["Air", "Najis"], ["Thaharah الطهارة"]]);

// K-13: KD dan JP digabung ke bawah, materi berbutir, jumlah, ujian
const K13 = [teks("SILABUS", "Mata Pelajaran : Fiqih", "Kelas : VII"), tabel([["No", "Kompetensi Dasar", "Materi Pokok", "Alokasi Waktu"], ["1", "3.1 Thaharah", "• Air\n• Najis\n• Istinja", "6 JP"], ["2", "3.2 Bersuci", "Wudhu", "4 JP"], ["3", "^", "Tayammum", "^"], ["", "", "Penilaian Akhir Semester", "2 JP"], ["Jumlah", "", "", "12 JP"]])];
let r = baca(K13); cek("JP belum dijawab", [r.s.tanyaJp, r.b.map(b => b.pasti)], [true, [false, false, false, false]]);
r = baca(K13, { jpPer: 2 }); cek("K-13, 1 pertemuan 2 JP", ringkas(r.b), [["", "Air, Najis, Istinja", 3, ""], ["", "Wudhu", 1, ""], ["", "Tayammum", 1, ""], ["", "Penilaian Akhir Semester", 1, ""]]);
cek("tujuan ikut sel gabungan", r.b[2].tujuan, "3.2 Bersuci"); cek("tanda", [r.b[1].tanda.includes("waktuBersama"), r.b[3].tanda.includes("ujian")], [true, true]); cek("jumlah tidak menjadi materi", r.s.lompat.map(x => x.sebab), ["jumlah"]);
cek("abaikan JP", baca(K13, { jpPer: -1 }).b.map(b => b.jp), [1, 1, 1, 1]); r = baca(K13, { jpPer: 2, pecah: true }); cek("dipecah", ringkas(r.b).slice(0, 3), [["", "Air", 1, ""], ["", "Najis", 1, ""], ["", "Istinja", 1, ""]]);
cek("pecah satu baris saja", baca(K13, { jpPer: 1, pecahBaris: [0] }).b.length, 6); cek("mapel di berkas", r.h.mapel, "Fiqih");
// judul dua tingkat, elemen digabung, pekan rentang
const ATP = [teks("Kelas: 8", "Semester: Genap"), tabel([["Pelaksanaan", "<", "Elemen", "Materi"], ["Pekan ke", "Jumlah Pertemuan", "^", "^"], ["1-2", "2", "Menyimak", "Opinion"], ["3", "1", "^", "Suggestion"], ["4-6", "3", "Membaca", "Recount"]])];
r = baca(ATP); cek("dua tingkat judul", ringkas(r.b), [["Menyimak", "Opinion", 2, 1], ["Menyimak", "Suggestion", 1, 3], ["Membaca", "Recount", 3, 4]]); cek("kelas dan semester berkas", [r.h.kelas.n, r.s.smtBerkas], [8, "genap"]); cek("pekan otomatis", baca(ATP, { pekan: "otomatis" }).b.map(b => b.pekan), ["", "", ""]);
r = baca([tabel([["Pekan", "Materi"], ["1", "A satu"], ["2", "B dua"], ["1", "C tiga"]])]); cek("pekan per bulan tidak dipakai", [r.s.pekan.bisa, r.b.map(b => b.pekan)], [false, ["", "", ""]]);
// bab sebagai baris penuh, dua semester dalam satu tabel, lembar kelas lain
const PROTA = n => tabel([["No", "Materi", "JP"], ["SEMESTER GANJIL", "<", "<"], ["BAB I THAHARAH", "<", "<"], ["1", "Air " + n, "2"], ["SEMESTER GENAP", "<", "<"], ["1", "Shalat " + n, "4"], ["No", "Materi", "JP"], ["2", "Puasa " + n, "2"]], { nama: "Kelas " + n });
r = baca([PROTA(7), PROTA(8)], { smt: "genap", jpPer: 1 }, "8"); cek("kelas dan semester dipilih", ringkas(r.b), [["", "Shalat 8", 4, ""], ["", "Puasa 8", 2, ""]]); cek("dua semester", [r.s.dua, r.s.jumlahSmt], [true, { ganjil: 1, genap: 2 }]); cek("bab baris penuh", baca([PROTA(7)], { smt: "ganjil", jpPer: 1 }).b[0].bab, "BAB I THAHARAH");
// sambungan halaman PDF: tanpa judul, baris terpotong
r = baca([tabel([["No", "Materi", "Tujuan"], ["1", "Wudhu", "Santri mampu"]], { lunak: true }), tabel([["", "", "berwudhu dengan benar"], ["2", "Tayammum", "Tahu syaratnya"]], { lunak: true })]); cek("sambung halaman", r.b.map(b => [b.materi, b.tujuan]), [["Wudhu", "Santri mampu berwudhu dengan benar"], ["Tayammum", "Tahu syaratnya"]]); cek("sambungan ditandai", r.b[0].tanda, ["potong"]);
// pertemuan ke
r = baca([tabel([["Pertemuan", "Pokok Bahasan", "Sub Pokok Bahasan"], ["1", "Nahwu", "Kalam"], ["2-4", "", "I'rab"]])]); cek("pertemuan ke = urutan", ringkas(r.b), [["Nahwu", "Kalam", 1, ""], ["Nahwu", "I'rab", 3, ""]]); r = baca([tabel([["Materi", "Pertemuan"], ["A satu", "2"], ["B dua", "2"]])]); cek("pertemuan = jumlah", r.b.map(b => b.jp), [2, 2]);
// materi kosong dan kolom asing tidak ditebak
r = baca([tabel([["Bab", "Materi", "Tujuan"], ["Shalat", "", "Bisa shalat"], ["Puasa", "Syarat puasa", ""]])]); cek("materi kosong ditandai", [r.b[0].materi, r.b[0].tanda], ["", ["kosong"]]);
const ASING = [tabel([["Ke", "Yang diajarkan", "Capaian santri"], ["1", "Mim sukun", "Benar"], ["2", "Nun sukun", "Benar"]])]; r = baca(ASING); cek("kolom asing", [r.b.length, r.h.bagian[0].peta.materi, r.h.bagian[0].kolom.map(k => k.judul)], [0, undefined, ["Ke", "Yang diajarkan", "Capaian santri"]]); cek("kolom dipilih guru", baca(ASING, { peta: { t0: { materi: 1, tujuan: 2 } } }).b.map(b => b.materi), ["Mim sukun", "Nun sukun"]);
// daftar tanpa tabel
r = baca([teks("BAB I", "Iman", "A. Pengertian iman", "Tujuan: tahu arti iman", "Alokasi waktu: 2 pertemuan", "B. Cabang iman", "1. Lisan", "2. Hati", "BAB II Akhlak", "A. Tawadhu")]); cek("daftar bab", ringkas(r.b), [["BAB I Iman", "Pengertian iman", 2, ""], ["BAB I Iman", "Cabang iman", 1, ""], ["BAB II Akhlak", "Tawadhu", 1, ""]]); cek("tujuan dan rincian", [r.b[0].tujuan, r.b[1].rincian], ["tahu arti iman", ["Lisan", "Hati"]]);
cek("judul besar menjadi materi", baca([teks("1. Wudhu", "a. Syarat", "b. Rukun", "2. Shalat")], { tingkat: 1 }).b.map(b => b.materi), ["Wudhu", "Shalat"]); cek("pekanan", ringkas(baca([teks("Pekan 1: Huruf", "Pekan ke-2 : Fathah", "Pekan 3 Kasrah")]).b), [["", "Huruf", 1, 1], ["", "Fathah", 1, 2], ["", "Kasrah", 1, 3]]);
cek("hanya bagian materi", baca([teks("A. Tujuan", "1. Tahu komputer", "B. Materi Pokok", "1. Perangkat keras", "2. Perangkat lunak", "C. Penilaian", "1. Tes tulis")]).b.map(b => b.materi), ["Perangkat keras", "Perangkat lunak"]);
r = baca([teks("Air", "Najis", "Wudhu")]); cek("tanpa nomor ditandai", [r.b.length, r.b[0].tanda], [3, ["polos"]]); cek("surat biasa bukan silabus", bacaBlok([teks("Assalamu'alaikum", "Dengan hormat, kami mengundang", "Wassalamu'alaikum")]).jenis, "kosong"); cek("kosong", bacaBlok([]).jenis, "kosong");
cek("huruf C dan D bukan angka Romawi", baca([teks("C. Tiga", "D. Empat", "E. Lima", "F. Enam", "G. Tujuh", "H. Delapan", "I. Sembilan")]).b.length, 7);

// memasukkan ke silabus: tidak dobel, id tetap, kemajuan yang hilang disebut
const b = (id, materi, bab = "") => ({ id, bab, materi, tujuan: "", jp: 1, pekan: "" }), LAMA = [b("a", "Wudhu"), b("b", "Tayammum"), b("c", "Shalat")], BARU = [b("x", "WUDHU"), b("y", "Puasa")];
cek("tidak dobel", SL.materiBaru(LAMA, BARU).map(x => x.id), ["y"]); cek("bab berbeda = materi berbeda", SL.materiBaru([b("a", "Latihan", "Bab 1")], [b("x", "Latihan", "Bab 2")]).length, 1); cek("id tetap", SL.gantiButir(LAMA, BARU).map(x => x.id), ["a", "y"]); cek("kemajuan hilang", SL.kemajuanHilang(LAMA, BARU, new Set(["a", "b"])).map(x => x.id), ["b"]);
// garis besar untuk orang tua
cek("tema tanpa nomor bab", TP.temaDari([b("a", "Air", "Bab 1 Thaharah"), b("b", "Najis", "Bab 1 Thaharah"), b("c", "Rukun shalat"), b("d", "Puasa", "BAB II"), b("e", "Zakat", "Zakat")], ["a", "b", "c", "d"]), ["Thaharah", "Rukun shalat", "Puasa"]);
cek("pekan selesai", ["2027-01-15", "2027-01-16", "2027-01-17", "2027-01-18"].map(t => TP.pekanSelesai(t).dari), ["2027-01-04", "2027-01-11", "2027-01-11", "2027-01-11"]);
S.data.absenKelas = { 1: { mapel: "fiqih", kelas: "7", tanggal: "2027-01-11", status: { s1: "H" }, materi: "rahasia", tema: ["Thaharah"] }, 2: { mapel: "it", kelas: "7", tanggal: "2027-01-12", status: { s1: "A" }, materi: "ditulis sendiri", tema: [] }, 3: { mapel: "bing", kelas: "7", tanggal: "2027-01-18", status: { s1: "H" }, materi: "x", tema: ["Greeting"] }, 4: { mapel: "bing", kelas: "8", tanggal: "2027-01-12", status: { s2: "H" }, materi: "x", tema: ["Recount"] } }; segarkanTampilan();
cek("hanya mapel yang ada datanya, hanya kelas ananda", TP.temaPekan("s1", "2027-01-18").rows, [{ mapel: "Fiqih", tema: ["Thaharah"] }]); cek("awalnya mati", TP.temaNyala(), false);
console.log("SALAH", salah); process.exit(salah ? 1 : 0);
