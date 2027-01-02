// Penjalan uji untuk GitHub Actions: tiap uji punya kalimat yang HARUS muncul di hasilnya; gagal → keluar dengan kode 1.
// Uji layar diulang sekali bila gagal, supaya jeda waktu di mesin uji tidak menahan rilis.
import { spawn } from "node:child_process";
const PY = { PYTHONPATH: "test/pwseed" };
const UJI = {
  hitungan: [
    { nama: "Pindah kelas", cmd: ["node", "test/pindah_santri.mjs"], harus: /BEDA 0\b/ },
    { nama: "Halaqah Malam di Mutaba'ah", cmd: ["node", "test/halaqah_malam.mjs"], env: { TZ: "Asia/Jakarta" }, harus: /SALAH 0\b/ },
    { nama: "Pilihan waktu sholat tiap orang", cmd: ["node", "test/sholat_atur.mjs"], harus: /ATUR SHOLAT SALAH 0\b/ },
    { nama: "Surat izin, absen, dan bobot", cmd: ["node", "test/surat_izin.mjs"], env: { TZ: "Asia/Jakarta" }, harus: /SALAH 0\b/ },
    { nama: "Satu santri, angka yang sama di semua layar", cmd: ["node", "test/satu_angka.mjs"], env: { TZ: "Asia/Jakarta" }, harus: /SALAH 0\b/ },
    { nama: "Jadwal mengajar: jam bebas, bentrok, jadwal lama tetap", cmd: ["node", "test/jadwal.mjs"], env: { TZ: "Asia/Jakarta" }, harus: /JADWAL SALAH 0\b/ },
    { nama: "Absen guru: jarak, batas waktu, saklar, rekap", cmd: ["node", "test/absen_guru.mjs"], env: { TZ: "Asia/Jakarta" }, harus: /ABSEN GURU SALAH 0\b/ },
    { nama: "Pesan izin wali ke Kesantrian", cmd: ["node", "test/pesan_izin.mjs"], env: { TZ: "Asia/Jakarta" }, harus: /SALAH 0\b/ },
    { nama: "Nilai per semester", cmd: ["node", "test/semester_nilai.mjs"], env: { TZ: "Asia/Jakarta" }, harus: /SALAH 0\b/ },
    { nama: "Titik awal hafalan", cmd: ["node", "test/titik_hafalan.mjs"], harus: /BEDA 0\b/ },
    { nama: "Coretan kitab dua HP", cmd: ["node", "test/coretan_gabung.mjs"], harus: /SALAH 0\b/ },
    { nama: "Daftar Maktabah lengkap", cmd: ["node", "test/maktabah_daftar.mjs"], harus: /HILANG 0\b/ },
    { nama: "Bank tanya jawab", cmd: ["node", "tools/bank/cek.mjs"], harus: /GALAT 0\b/ },
    { nama: "Kuis kitab memakai soal Kuis Islami", cmd: ["node", "test/kuis_kitab.mjs"], harus: /SALAH 0\b/ },
    { nama: "Halaman kitab mengikuti cetakan", cmd: ["node", "test/halaman_cetak.mjs"], harus: /SALAH 0\b/ },
    { nama: "Cek kesehatan: IMT WHO, tanda, rekap", cmd: ["node", "test/cek_sehat.mjs"], env: { TZ: "Asia/Jakarta" }, harus: /SALAH 0\b/ },
    { nama: "Rekap Mudir & Yayasan tanpa rincian", cmd: ["node", "test/rekap_pimpinan.mjs"], env: { TZ: "Asia/Jakarta" }, harus: /SALAH 0\b/ },
    { nama: "Silabus: semester, pekan Kalender, kemajuan", cmd: ["node", "test/silabus.mjs"], env: { TZ: "Asia/Jakarta" }, harus: /SALAH 0\b/ },
    { nama: "Silabus dari berkas: kolom, JP, pekan, daftar, tema untuk wali", cmd: ["node", "test/silabus_baca.mjs"], env: { TZ: "Asia/Jakarta" }, harus: /SALAH 0\b/ },
    { nama: "Murottal: ulang ayat, satu surah, pilih ayat", cmd: ["node", "test/murottal_ulang.mjs"], harus: /ULANG SALAH 0\b/ },
    { nama: "Warna dan panduan tajwid", cmd: ["node", "test/tajwid_warna.mjs"], harus: /SALAH 0\b/ },
    { nama: "Pantauan biaya dan galat", cmd: ["node", "test/pantau_biaya.mjs"], env: { TZ: "Asia/Jakarta" }, harus: /SALAH 0\b/ },
    { nama: "Kiriman notifikasi: web tetap, aplikasi HP tampil sendiri", cmd: ["node", "test/notif_kiriman.mjs"], harus: /SALAH 0\b/ },
    { nama: "Isi notifikasi: siapa, kapan, berapa kali", cmd: ["node", "test/notif_acara.mjs"], env: { TZ: "Asia/Jakarta" }, harus: /SALAH 0\b/ },
    { nama: "Jumlah bacaan pengirim notifikasi", cmd: ["node", "test/notif_bacaan.mjs"], env: { TZ: "Asia/Jakarta" }, harus: /BACAAN SALAH 0\b/ },
    { nama: "Lokasi jadwal sholat: kecamatan dan zona waktu", cmd: ["node", "test/wilayah.mjs"], harus: /WILAYAH SALAH 0\b/ },
    { nama: "Video Islami: jatah channel, batas siaran langsung, kategori", cmd: ["node", "test/video_daftar.mjs"], harus: /VIDEO SALAH 0\b/ },
  ],
  layar: [
    { nama: "Poster milad: tanpa kaki, tulisan muat, umur", cmd: ["node", "test/poster_milad.mjs"], harus: /MILAD SALAH 0\b/, ulang: 1 },
    { nama: "Alur utama", cmd: ["python3", "test/flow.py"], env: PY, harus: /ERR \[\]/, ulang: 1 },
    { nama: "Buka tanpa internet", cmd: ["python3", "test/sw_luring.py"], harus: /tampil tanpa internet: True/, ulang: 1, server: true },
    { nama: "Sinyal lemah dan versi baru yang belum terunduh", cmd: ["python3", "test/sinyal_lemah.py"], env: PY, harus: /LEMAH SALAH 0\b/, ulang: 1 },
    { nama: "Kuis: tab, pemain, Sambung Ayat", cmd: ["python3", "test/kuis_cepat.py"], env: PY, harus: /KUIS SALAH 0\b/, ulang: 1, server: true },
    { nama: "Petualangan: langkah sampai hasil", cmd: ["python3", "test/petualang_layar.py", "390", "peta.wudhu", "peta.waktu", "peta.huruf", "cerita.pesan", "pilah.hidup"], env: PY, harus: /MASALAH 0\b/, ulang: 1, server: true },
    { nama: "Games Islami: empat bagian, tangga, belajar", cmd: ["python3", "test/arena_layar.py", "390"], env: PY, harus: /ARENA SALAH 0\b/, ulang: 1, server: true },
    { nama: "Games Islami: Lari, Ketapel, Gelembung, Menara", cmd: ["python3", "test/seru_layar.py"], env: PY, harus: /SERU SALAH 0\b/, ulang: 1, server: true },
    { nama: "Halaman kitab cetakan di pembaca", cmd: ["python3", "test/halaman_cetak_layar.py"], env: PY, harus: /CETAK SALAH 0\b/, ulang: 1, server: true },
    { nama: "Tanya Kitab: kesimpulan, WhatsApp, PDF", cmd: ["python3", "test/tanya_cepat.py"], env: PY, harus: /TANYA SALAH 0\b/, ulang: 1, server: true },
    { nama: "Bagian bawah tidak tertutup navigasi HP", cmd: ["python3", "test/bawah_layar.py"], env: PY, harus: /BAWAH SALAH 0\b/, ulang: 1, server: true },
    { nama: "Akun Admin: hanya admin dan administrasi", cmd: ["python3", "test/admin_layar.py"], env: PY, harus: /ADMIN SALAH 0\b/, ulang: 1, server: true },
    { nama: "Akun Server terpisah dari Admin", cmd: ["python3", "test/server_layar.py"], env: PY, harus: /SERVER SALAH 0\b/, ulang: 1, server: true },
    { nama: "Pendaftaran santri baru: situs SMA dan SMP, layar Admin", cmd: ["python3", "test/daftar_layar.py"], env: PY, harus: /DAFTAR SALAH 0\b/, ulang: 1, server: true },
    { nama: "Silabus: susun, ajukan, revisi, jurnal, rapat", cmd: ["python3", "test/silabus_layar.py"], env: PY, harus: /SILABUS SALAH 0\b/, ulang: 1, server: true },
    { nama: "Silabus dari berkas: Word, Excel, PDF, periksa, jurnal, orang tua", cmd: ["python3", "test/silabus_unggah_layar.py"], env: PY, harus: /UNGGAH SALAH 0\b/, ulang: 1, server: true },
    { nama: "Jadwal mengajar: tambah, ubah jam, bentrok, kosongkan", cmd: ["python3", "test/jadwal_layar.py"], env: PY, harus: /JADWAL LAYAR SALAH 0\b/, ulang: 1, server: true },
    { nama: "Absen guru: Akun Server mengatur, guru absen, Wadir mencatat", cmd: ["python3", "test/absen_guru_layar.py"], env: PY, harus: /ABSEN LAYAR SALAH 0\b/, ulang: 1, server: true },
    { nama: "Geser untuk membuang, panel bawah Al-Qur'an", cmd: ["python3", "test/efek_layar.py"], env: PY, harus: /ERR \[\]/, ulang: 1, server: true },
    { nama: "Tarik untuk memperbarui: daftar ya, isian tidak", cmd: ["python3", "test/tarik_layar.py"], env: PY, harus: /ERR \[\]/, ulang: 1, server: true },
    { nama: "Pengaturan murottal: ulang, jeda, sorotan", cmd: ["python3", "test/murottal_atur_layar.py"], env: PY, harus: /MUROTTAL SALAH 0\b/, ulang: 1, server: true },
    { nama: "Kamus Bahasa: cari, ruang, kata, latihan, kembali", cmd: ["python3", "test/kamus_layar.py"], env: PY, harus: /KAMUS SALAH 0\b/, ulang: 1, server: true },
    { nama: "Terlambat, surat izin, nilai diketuk, Cara nilai dihitung", cmd: ["python3", "test/absen_terlambat_layar.py"], env: PY, harus: /TELAT SALAH 0\b/, ulang: 1, server: true },
    { nama: "Izin wali: formulir, WhatsApp Kesantrian, persetujuan", cmd: ["python3", "test/izin_wali_layar.py"], env: PY, harus: /IZIN SALAH 0\b/, ulang: 1, server: true },
    { nama: "Kelonggaran mencatat santri kembali", cmd: ["python3", "test/longgar_kembali_layar.py"], env: PY, harus: /LONGGAR SALAH 0\b/, ulang: 1, server: true },
    { nama: "Suara adzan pilihan Admin", cmd: ["python3", "test/adzan_layar.py"], env: PY, harus: /ADZAN SALAH 0\b/, ulang: 1, server: true },
    { nama: "Pengaturan dan notifikasi waktu sholat", cmd: ["python3", "test/sholat_atur_layar.py"], env: PY, harus: /ATUR LAYAR SALAH 0\b/, ulang: 1, server: true },
    { nama: "Menu diringkas: tanpa menu dobel", cmd: ["python3", "test/ringkas_menu.py"], env: PY, harus: /RINGKAS SALAH 0\b/, ulang: 1, server: true },
    { nama: "Judul kitab, folder Lainnya, kembali, suara kuis, unduh sendiri", cmd: ["python3", "test/baca_layar.py"], env: PY, harus: /BACA SALAH 0\b/, ulang: 1, server: true },
    { nama: "Pembaruan aplikasi di Akun dan Pengaturan tamu", cmd: ["python3", "test/pembaruan_layar.py"], env: PY, harus: /PEMBARUAN SALAH 0\b/, ulang: 1, server: true },
    { nama: "Geser tab dan kembali dari tepi kiri", cmd: ["python3", "test/geser_layar.py"], env: PY, harus: /GESER SALAH 0\b/, ulang: 1, server: true },
  ],
};
const jalan = u => new Promise(res => {
  let out = ""; const p = spawn(u.cmd[0], u.cmd.slice(1), { env: { ...process.env, ...(u.env || {}) } });
  const batas = setTimeout(() => p.kill("SIGKILL"), 5 * 60000);
  p.stdout.on("data", d => (out += d)); p.stderr.on("data", d => (out += d));
  p.on("error", e => (out += e)); p.on("close", kode => { clearTimeout(batas); res({ ok: kode === 0 && u.harus.test(out), out, kode }); });
});
const daftar = UJI[process.argv[2]]; if (!daftar) { console.error("Pakai: node tools/uji/jalankan.mjs hitungan|layar"); process.exit(2); }
const srv = daftar.some(u => u.server) ? spawn("python3", ["-m", "http.server", "8765", "-d", "dist"], { stdio: "ignore" }) : null;
if (srv) await new Promise(r => setTimeout(r, 1200));
// Paling banyak 8 peramban sekaligus: lebih dari itu mesin uji kewalahan dan uji yang benar ikut gagal karena menunggu.
let jatah = 8; const antre = [];
const masuk = () => jatah > 0 ? (jatah--, Promise.resolve()) : new Promise(r => antre.push(r));
const keluar = () => { const r = antre.shift(); if (r) r(); else jatah++; };
const hasil = await Promise.all(daftar.map(async u => {
  await masuk();
  let h; for (let i = 0; i <= (u.ulang || 0); i++) { h = await jalan(u); if (h.ok) break; }
  keluar();
  console.log(`${h.ok ? "LULUS" : "GAGAL"} · ${u.nama}${h.ok ? "" : ` (kode ${h.kode})\n${h.out.slice(-4000)}`}`); return h.ok;
}));
if (srv) srv.kill();
process.exit(hasil.every(Boolean) ? 0 : 1);
