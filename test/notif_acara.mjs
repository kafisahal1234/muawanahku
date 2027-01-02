// Isi pengirim notifikasi (tools/notif/inti.js) dengan data fiktif: siapa yang dikabari, kapan, dan berapa kali. Tidak mengirim apa pun.
// Harus "ACARA NOTIFIKASI SALAH 0". Jalankan: node test/notif_acara.mjs
process.env.TZ = "Asia/Jakarta";
globalThis.window = globalThis; globalThis.localStorage = { getItem: () => null, setItem() { }, removeItem() { } }; globalThis.location = { hostname: "server", protocol: "https:", origin: "", pathname: "/" };
const I = await import("../tools/notif/inti.js"), L = await import("../src/logic.js"), M = await import("../tools/notif/mesin.mjs");
let salah = 0; const cek = (ok, t, x) => { if (!ok) { salah++; console.log("SALAH", t, x === undefined ? "" : JSON.stringify(x)); } };
const T = "2027-01-12", asli = Date.now; // Selasa, hari aktif
const orang = (nama, roles, lain) => ({ nama, pendek: nama, username: nama.toLowerCase().replace(/\W/g, ""), roles, ...lain });
const dasar = () => ({ staffEdit: { adm: orang("Admin Contoh", ["admin"]), mdr: orang("Mudir Contoh", ["mudir"]), wks: orang("Wadir Santri", ["wadir_kesantrian"], { pondok: "29" }), wth: orang("Wadir Tahfidz", ["wadir_tahfidz"]),
    ga: orang("Guru A", ["guru_tahfidz", "guru_mapel"], { ajar: [["it", "7"]] }), gb: orang("Guru B", ["guru_tahfidz"]), mus: orang("Musyrif A", ["musyrif"]) },
  asramaEdit: { a9: { nama: "Contoh", musyrif: "mus", pondok: "29" } }, halaqahEdit: { h9: { nama: "Halaqah Contoh", guru: "ga", pondok: "29" } },
  santriEdit: { s1: { nama: "Fulan Satu", panggilan: "Fulan", kelas: "7", asrama: "a9", halaqah: "h9", lahir: "2014-01-12" }, s2: { nama: "Fulan Dua", panggilan: "Dua", kelas: "7", asrama: "a9", halaqah: "h9", lahir: "2014-01-12" } },
  kalender: {}, jadwal: {}, mutLibur: {}, izinGuru: {}, izin: {}, izinAju: {}, bap: {}, setoran: {}, absenHalaqah: {}, absenKelas: {}, mutabaah: {}, profil: {}, story: {}, album: {}, infaq: {}, ulasan: {}, koreksiKitab: {}, pendaftar: {}, cekSehat: {}, pengumuman: {} });
const pada = (jam, ubah = {}, tgl = T) => { const now = new Date(`${tgl}T${jam}:00+07:00`); Date.now = () => now.getTime(); const d = dasar(); Object.entries(ubah).forEach(([k, v]) => { d[k] = { ...d[k], ...(typeof v === "function" ? v(now.getTime()) : v) }; }); I.isiData(d); return I.acara(now); };
const BAWAAN = new Set(["admin"]); // akun contoh yang selalu ada di logic.js
const awal = (l, k) => l.filter(e => e.kunci.startsWith(k)), ke = e => e.penerima.map(p => p.semua ? "semua-" + p.semua : p.jenis === "wali" ? "w_" + p.uid : p.uid).filter(x => !BAWAAN.has(x)).sort().join(",");
const sama = (e, harap, t) => cek(ke(e) === harap, t, ke(e));
const satu = (l, k, t) => { const x = awal(l, k); cek(x.length === 1, `${t}: harus satu`, x.map(e => e.kunci)); return x[0] || { penerima: [], isi: "", judul: "" }; };
cek(L.hariAktif(T, "halaqah", "29") && L.hariAktif(T, "kbm", "29"), "hari uji harus aktif");

// Mudir hanya menerima rekapan: izin, BAP, dan santri yang melewati batas hanya ke wali asrama dan Wadir Kesantrian
{ const izin = ts => ({ i1: { santri: "s1", jenis: "Keluar", keluar: `${T}T08:00:00+07:00`, kembali: `${T}T17:00:00+07:00`, status: "aktif", ts, oleh: "x" } });
  sama(satu(pada("10:00", { izin }), "izs:", "izin baru"), "mus,wks", "izin baru: penerima");
  sama(satu(pada("22:30", { izin: () => izin(1) }), "iz:", "lewat batas"), "mus,wks", "lewat batas: penerima");
  sama(satu(pada("10:00", { bap: ts => ({ b1: { santri: "s1", ts, oleh: "x", tanggal: T } }) }), "bap:", "BAP"), "mus,wks", "BAP: penerima");
  const aju = ts => ({ j1: { santri: "s1", status: "menunggu", jenis: "Keluar", keluar: `${T}T15:00:00+07:00`, ts } });
  sama(satu(pada("10:00", { izinAju: aju }), "aju:", "pengajuan"), "wks", "pengajuan: Wadir Kesantrian");
  sama(satu(pada("10:00", { izinAju: aju, staffEdit: { wks: orang("Wadir Santri", ["guru_mapel"]) } }), "aju:", "pengajuan tanpa Wadir"), "mdr", "pengajuan tanpa Wadir: Mudir"); }
// ziyadah: penggantinya yang diingatkan, dan tidak bersamaan dengan pengingat absen
{ const jam = L.setelan().jamHalaqah.Dhuha, m = Number(jam.split(/[.:]/)[0]) * 60 + Number(jam.split(/[.:]/)[1]) + 80, p = `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
  const absen = { absenHalaqah: () => { const k = L.halaqahKey("h9", T, "Dhuha"); return { [k]: { status: { s1: "H", s2: "H" } } }; } };
  let l = pada(p); cek(!awal(l, "zy:").length && awal(l, "hq2:h9:").length === 1, "absen Dhuha kosong: cukup satu pengingat", l.map(e => e.kunci));
  l = pada(p, absen); sama(satu(l, "zy:", "ziyadah"), "ga", "ziyadah: gurunya");
  l = pada(p, { ...absen, izinGuru: { g1: { guru: "ga", tanggal: T, jenis: "Sakit", pengganti: "gb" } } }); const z = satu(l, "zy:", "ziyadah diganti"); cek(ke(z) === "gb" && z.buka.p.ganti === "h9", "ziyadah: penggantinya", z);
  l = pada(p, { ...absen, izinGuru: { g1: { guru: "ga", tanggal: T, jenis: "Sakit" } } }); cek(!awal(l, "zy:").length, "ziyadah: izin tanpa pengganti tidak diingatkan"); }
// jurnal: satu rangkuman sesudah pelajaran terakhir
{ const h = new Date(T + "T00:00:00").getDay(), hari = ["Ahad", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"][h]; I.isiData(dasar());
  const contoh = L.jadwalAll()[0] || {}, daftarJam = L.JAM ? L.JAM.filter(j => j.mulai) : []; cek(daftarJam.length > 1, "daftar jam pelajaran terbaca");
  const j = (id, jm, kelas) => ({ ...contoh, id, jam: jm.id, mulai: jm.mulai, selesai: jm.selesai, kelas, mapel: contoh.mapel || "it", guru: "ga", hari }), [a, b] = daftarJam, jadwal = () => ({ uji1: j("uji1", a, "7"), uji2: j("uji2", b, "8") });
  const jam2 = x => x.replace(".", ":").padStart(5, "0"), l1 = pada(jam2(a.selesai), { jadwal }), l2 = pada(jam2(b.selesai), { jadwal }), r = l => l.filter(e => /^kjr?:/.test(e.kunci) && ke(e) === "ga");
  const milikGa = (I.isiData({ ...dasar(), jadwal: jadwal() }), L.jadwalHari(T).filter(x => x.guru === "ga").length); cek(milikGa === 2, "dua kelas untuk guru uji", milikGa);
  cek(!r(l1).length, "sesudah pelajaran pertama belum diingatkan", r(l1)); cek(r(l2).length === 1 && /^2 kelas/.test(r(l2)[0].judul), "sesudah pelajaran terakhir satu rangkuman", r(l2)); }
// setoran: hafalan baru langsung, murojaah menunggu kabar malam; selesai juz satu kabar langsung dan satu rangkuman harian
{ const st = (jenis, lain) => ts => ({ x1: { santri: "s1", tanggal: T, jenis, juz: 30, halDari: 1, halSampai: 2, ts, ...lain } });
  cek(!awal(pada("08:00", { setoran: st("murojaah") }), "setor:").length, "murojaah saja tidak dikabarkan satu per satu");
  sama(satu(pada("08:00", { setoran: st("ziyadah", { sebelum: 0, sesudah: 5, lulus: true }) }), "setor:", "hafalan baru"), "w_s1", "hafalan baru: walinya");
  const penuh = L.juzLines(30), juz = st("ziyadah", { sebelum: penuh - 3, sesudah: penuh, lulus: true }); let l = pada("08:00", { setoran: juz });
  cek(!awal(l, "setor:").length && ke(satu(l, "kabar-juz:", "selesai juz")) === "ga,mus,w_s1", "selesai juz: wali, guru, musyrif", awal(l, "kabar-juz").map(ke)); cek(!awal(l, "kabar-juzh:").length, "rangkuman juz belum waktunya");
  sama(satu(pada("17:05", { setoran: () => juz(asli.call(Date) && new Date(`${T}T08:00:00+07:00`).getTime()) }), "kabar-juzh:", "rangkuman juz"), "semua-staff,semua-wali", "rangkuman juz ke semua akun");
  const k = I.kabarHarian; I.isiData({ ...dasar(), setoran: { x1: { santri: "s1", tanggal: T, jenis: "manzil", juz: 30 } } }); cek(/manzil Juz 30/.test(k(L.santriById("s1"), T)), "kabar harian memuat manzil"); }
// story digabung, malam tidak berbunyi, album tidak dobel untuk wali yang anaknya ditandai
{ const story = ts => ({ a: { oleh: "ga", untuk: "semua", ts: ts - 1000, exp: ts + 1e7 }, b: { oleh: "gb", untuk: "semua", ts, exp: ts + 1e7 }, c: { oleh: "mus", untuk: "staf", ts, exp: ts + 1e7 } });
  let l = awal(pada("10:00", { story }), "kabar-story:"); cek(l.length === 2 && /^Guru A dan 1 lainnya/.test(l[0].judul) && !l[0].diam && ke(l[1]) === "semua-staff", "story digabung", l);
  cek(awal(pada("22:00", { story }), "kabar-story:").every(e => e.diam), "story malam hari tidak berbunyi");
  l = pada("10:00", { album: ts => ({ al: { teks: "Kegiatan", santri: ["s1"], ts } }) }); cek(satu(l, "kabar-album:", "album").kecuali.join() === "w_s1" && ke(satu(l, "momen:", "momen")) === "w_s1", "album: wali yang ditandai cukup satu"); }
// milad digabung
{ const l = pada("06:05").filter(e => /^m[lg]h?:/.test(e.kunci)); cek(l.length === 1 && /Fulan Satu/.test(l[0].judul) && /Fulan Dua/.test(l[0].judul), "milad digabung", l);
  const x = pada("06:05", { santriEdit: { s2: { ...dasar().santriEdit.s2, lahir: "2014-05-01" } } }).filter(e => /^m[lg]h?:/.test(e.kunci)); cek(x.length === 1 && x[0].kunci === `ml:s1:${T}`, "milad satu orang seperti biasa", x); }
// yang belum ada: pengganti, infaq, penilaian, koreksi kitab, cek kesehatan
{ let e = satu(pada("08:00", { izinGuru: ts => ({ g1: { guru: "ga", tanggal: T, jenis: "Sakit", ts } }) }), "izg:", "izin guru"); cek(/belum ada pengganti/.test(e.judul) && ke(e).includes("wth"), "izin guru tanpa pengganti", e);
  e = satu(pada("08:00", { infaq: ts => ({ f: { nama: "Hamba Allah", jml: 50000, status: "baru", ts } }) }), "infaq:", "infaq"); cek(ke(e) === "adm" && !/50|Hamba/.test(e.judul + e.isi), "infaq: Admin, tanpa nama dan jumlah", e);
  e = satu(pada("08:00", { pendaftar: ts => ({ p: { nama: "Fulan", jenjang: "SMP", status: "baru", ts } }) }), "psb:", "pendaftar"); cek(ke(e) === "adm" && !/Fulan/.test(e.judul + e.isi) && /SMP/.test(e.judul), "pendaftar: Admin, tanpa nama", e);
  sama(satu(pada("08:00", { ulasan: ts => ({ u: { status: "tunggu", teks: "Bagus", ts } }) }), "ulasan:", "penilaian"), "adm", "penilaian: Admin");
  sama(satu(pada("08:00", { koreksiKitab: ts => ({ k: { ts } }) }), "kkitab:", "koreksi kitab"), "adm,wth", "koreksi kitab: Admin dan Wadir");
  e = satu(pada("16:05", { cekSehat: { x: { santri: "s1", bulan: "2027-01" } } }, "2027-01-26"), "cs:", "cek kesehatan"); cek(ke(e) === "mus" && /1 dari 2/.test(e.isi), "cek kesehatan: wali asrama", e);
  cek(!awal(pada("16:05", {}, "2027-01-20"), "cs:").length, "cek kesehatan hanya 5 hari sebelum bulan habis"); }
// pengingat 15 menit sebelum sholat: tepat waktu, sisa menitnya benar, sekali per waktu, dan tergantikan kabar "telah tiba"
{ const { jadwalMenit, WAJIB, fmtMenit } = await import("../src/sholat.js"), j = jadwalMenit(T); I.isiData(dasar());
  for (const k of WAJIB) { const e = satu(pada(fmtMenit(j[k] - 15)), "sholat15:", "jelang " + k); cek(e.judul === `15 menit lagi masuk waktu ${k}` && ke(e) === "semua-staff,semua-wali" && e.isi.includes(fmtMenit(j[k]).replace(":", ".")), "jelang " + k, e);
    cek(e.tag === satu(pada(fmtMenit(j[k])), "sholat:", "tiba " + k).kunci && M.isiKiriman(e, { token: "T" }).webpush.headers.TTL === "900", "jelang tergantikan", e);
    cek(!awal(pada(fmtMenit(j[k] - 16)), "sholat15:").length && !awal(pada(fmtMenit(j[k])), "sholat15:").length, "jelang hanya sebelum waktunya");
    cek(satu(pada(fmtMenit(j[k] - 12)), "sholat15:", "jelang terlambat").judul.startsWith("12 menit"), "sisa menit sebenarnya");
    const t = new Date(`${T}T${fmtMenit(j[k] - 15)}:00+07:00`).getTime(); cek(I.tungguJelang(new Date(t - 200e3)) === t && I.tungguJelang(new Date(t - 290e3)) === null && I.tungguJelang(new Date(t)) === null, "tungguJelang " + k); } }
// mesin: `diam`, `kecuali`, dan HP yang sudah memberi tahu waktu sholat sendiri tidak dikirimi
{ const kirim = [], kotak = {}, tok = [["t1", { token: "A", jenis: "wali", uid: "s1" }], ["t2", { token: "B", jenis: "wali", uid: "s2", perangkat: "Aplikasi HP Android", adzan: true }]].map(([id, d]) => ({ id, data: () => d }));
  const koleksi = c => ({ doc: id => ({ c, id }), get: async () => (c === "mk_pushToken" ? tok : []), where: () => ({ limit: () => ({ get: async () => ({ empty: true, forEach() { } }) }) }) });
  const db = { collection: koleksi, getAll: async (...r) => r.map(() => ({ exists: false })), batch: () => ({ set: (r, d) => { if (r.c === "mk_kotak") kotak[r.id] = d.item.map(x => x.k); }, delete() { }, commit: async () => { } }) }, fcm = { sendEach: async l => { kirim.push(...l.map(x => `${x.data.tag}>${x.token}`)); return { responses: l.map(() => ({ success: true })) }; } };
  I.isiData(dasar()); const semua = [{ semua: "wali" }], e = (kunci, kat, lain) => ({ kunci, kat, penerima: semua, judul: "J", isi: "I", ...lain });
  await M.kirimEv({ db, fcm, I, cols: { santriEdit: {} }, now: new Date(`${T}T10:00:00+07:00`), log() { }, ev: [e("x", "info"), e("diam", "kabar", { diam: true }), e("kec", "kabar", { kecuali: ["w_s1"] }), e("sholat:1", "sholat")] });
  cek(kirim.sort().join() === "kec>B,sholat:1>A,x>A,x>B", "kiriman ke HP", kirim); cek(kotak.w_s1 && kotak.w_s1.includes("diam") && !kotak.w_s1.includes("kec") && kotak.w_s2.includes("kec"), "isi kotak", kotak); }
// v29.10 pilihan waktu sholat per HP: yang dimatikan tidak dikirim, Imsak dan kawan-kawan hanya untuk yang meminta, satu HP dua akun memakai tulisan terakhir
{ const kirim = [], t = (token, uid, ts, sholat) => ({ id: uid + token, data: () => ({ token, jenis: "wali", uid, ts, sholat }) }), tok = [t("A", "s1", 1), t("B", "s2", 1, { lepas: ["jelang", "Zuhur"], tambah: ["Dhuha"] }), t("C", "s1", 1), t("C", "s2", 2, { lepas: ["Zuhur"], tambah: [] })];
  const db = { collection: c => ({ doc: id => ({ c, id }), get: async () => (c === "mk_pushToken" ? tok : []), where: () => ({ limit: () => ({ get: async () => ({ empty: true, forEach() { } }) }) }) }), getAll: async (...r) => r.map(() => ({ exists: false })), batch: () => ({ set() { }, delete() { }, commit: async () => { } }) }, fcm = { sendEach: async l => { kirim.push(...l.map(x => `${x.data.tag}>${x.token}`)); return { responses: l.map(() => ({ success: true })) }; } };
  const e = (kunci, lain) => ({ kunci, kat: "sholat", penerima: [{ semua: "wali" }], judul: "J", isi: "I", ...lain });
  await M.kirimEv({ db, fcm, I, cols: { santriEdit: {} }, now: new Date(`${T}T10:00:00+07:00`), log() { }, ev: [e("zj", { waktu: "Zuhur", jelang: true }), e("z", { waktu: "Zuhur" }), e("aj", { waktu: "Ashar", jelang: true }), e("a", { waktu: "Ashar" }), e("d", { waktu: "Dhuha", diminta: true })] });
  cek(kirim.sort().join() === "a>A,a>B,a>C,aj>A,aj>C,d>B,z>A,zj>A", "pilihan waktu sholat", kirim); }
Date.now = asli;
console.log("ACARA NOTIFIKASI SALAH", salah);
process.exit(salah ? 1 : 0);
