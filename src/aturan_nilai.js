// v25.3 satu tempat untuk PENJELASAN hitungan nilai (halaman "Cara nilai dihitung", catatan rekap, tombol "?"). Angka bobot dan contohnya dihitung dari logic.js
// (BOBOT_ABSEN, hitungAbsen), jadi tidak bisa berbeda dengan hitungannya. Teks yang sama untuk aplikasi HP: /mnt/project-files/muawanahqu/cara-nilai-dihitung.md.
import * as L from "./logic.js";

const n = s => Math.round(L.BOBOT_ABSEN[s] * 100), mulai = () => L.fmtTgl(L.ABSEN_MULAI, false);
const contoh = o => L.hitungAbsen(Object.entries(o).flatMap(([s, j]) => Array(j).fill([s, L.ABSEN_MULAI]))).pct;
export const KET_HADIR = () => `Mulai ${mulai()}: ${L.ketBobot()}. Yang belum diabsen dan hari libur tidak dihitung.`;
export const KET_MUT = () => `Mutaba'ah dihitung dari hari yang diisi. Mulai ${mulai()} nilai tidak dikurangi bila musyrif lupa mengisi, cukup ditulis "data belum lengkap", dan halaqah dinilai di Kehadiran halaqah saja.`;

// peran → bagian yang tampil lebih dulu. Isi: [judul, [kalimat], contoh]
export const daftarNilai = () => [["Hadir", String(n("H")), "hijau"], ["Terlambat", String(n("T")), "ungu"], ["Izin", String(n("I")), "emas"], ["Alpa", String(n("A")), "merah"], ["Sakit", "tidak dihitung", "biru"], ["Libur", "tidak dihitung", "mut"], ["Belum diabsen", "tidak dihitung", "mut"]];
const hitung = wali => ["Cara menghitungnya", [`Nilai semua pertemuan dijumlah, lalu dibagi banyaknya pertemuan yang dihitung.`, "Caranya sama untuk sepekan, sebulan, dan satu semester.", ...(wali ? [] : ["Dari tiap mapel, semua pertemuannya digabung dulu, baru dibagi."])],
  `40 hadir, 3 terlambat, 2 izin, dan 1 sakit nilainya ${contoh({ H: 40, T: 3, I: 2, S: 1 })}%. Yang sakit tidak ikut dibagi.`];
export const BAGIAN = {
  wali: () => ({ t: "Untuk orang tua", l: [
    ["Bila ananda sakit", ["Sakit tidak mengurangi nilai. Pulang karena sakit juga tidak.", "Saat mengajukan izin, pilih Sakit. Kesantrian yang memastikannya."], `10 pertemuan, 2 sakit dan 8 hadir: nilainya tetap ${contoh({ H: 8, S: 2 })}%.`],
    ["Bila ananda izin", ["Izin mengurangi sedikit karena ananda tidak ikut belajar, dan jauh lebih ringan daripada tidak hadir tanpa keterangan.", "Selama izin pulang, ibadah dan adab hariannya tidak dinilai, jadi tidak berkurang."], `10 pertemuan, 1 izin dan 9 hadir: nilainya ${contoh({ H: 9, I: 1 })}%.`],
    ["Bila ananda terlambat", [`Ananda tetap dihitung hadir dengan nilai ${n("T")}.`], `10 pertemuan, 1 terlambat dan 9 hadir: nilainya ${contoh({ H: 9, T: 1 })}%.`],
    ["Libur dan yang belum dicatat", ["Hari libur pondok dan pertemuan yang belum diabsen ustadz tidak dihitung.", "Bila wali asrama belum mengisi Mutaba'ah, nilai ananda tidak berkurang."]],
    ["Data belum cukup", ["Tulisan ini muncul bila ananda lebih banyak sakit daripada masuk. Angkanya belum menggambarkan ananda, jadi tidak perlu khawatir."]]] }),
  guru_tahfidz: () => ({ t: "Untuk guru halaqah", l: [
    ["Mengabsen", ["Semua santri sudah Hadir. Ubah hanya yang terlambat (T), sakit (S), izin (I), atau alpa (A).", "Izin cukup lisan. Tekan I."], `Sehari 3 halaqah, 2 hadir dan 1 terlambat: ${contoh({ H: 2, T: 1 })}%.`],
    ["Santri yang terkunci", ["Santri dengan surat izin dari Kesantrian terisi sendiri dan terkunci sampai dicatat kembali. Ustadz tidak perlu mengisinya."]],
    ["Bila lupa atau salah absen", ["Halaqah yang belum diabsen tidak dihitung, jadi santri tidak dirugikan. Tetap isi menyusul supaya datanya lengkap.", "Absen yang diperbaiki langsung mengubah nilai di semua layar, juga butir halaqah di Mutaba'ah."]]] }),
  guru_mapel: () => ({ t: "Untuk guru mapel", l: [
    ["Absen kelas", ["Pilihannya sama dengan halaqah: Hadir, Terlambat, Sakit, Izin, Alpa.", "Santri yang sedang pulang terisi sendiri dari surat izin."], `12 pertemuan, 10 hadir, 1 izin, 1 alpa: ${contoh({ H: 10, I: 1, A: 1 })}%.`],
    ["Pengaruhnya ke nilai mapel", ["Nilai akhir = 50% PAS + 35% rata-rata aspek + 15% kehadiran.", "Bila kelasnya belum pernah diabsen, bagian kehadiran tidak dihitung. Dulu dianggap hadir semua."], `PAS 80, aspek 80, kehadiran 100: nilai akhirnya ${Math.round(80 * 0.85 + 100 * 0.15)}. Bila belum pernah diabsen: 80.`]] }),
  musyrif: () => ({ t: "Untuk musyrif", l: [
    ["Mutaba'ah", ["Butir halaqah (Shubuh, Dhuha, Malam) terisi sendiri dari absen halaqah.", "Halaqah dinilai sekali saja, di Kehadiran halaqah. Persen Ibadah menghitung butir yang lain."], "17 dari 17 ibadah dikerjakan dan 1 halaqah alpa: Ibadah tetap 100%, yang turun Kehadiran halaqah."],
    ["Santri yang pulang", ["Hari pulang penuh tertutup dan tidak perlu diisi. Hari berangkat dan hari kembali diisi sebagian saja.", "Kapan pulang, rencana kembali, dan karena apa ada di Asrama Saya, menu Izin & Catatan."]],
    ["Bila lupa mengisi", ["Masih bisa diisi menyusul paling lambat 7 hari.", "Nilai santri tidak dikurangi, tetapi tertulis \"data belum lengkap\"."], "Diisi 12 dari 20 hari, semuanya baik: nilainya tetap 100% dengan tulisan \"data belum lengkap\"."]] }),
  wadir_kesantrian: () => ({ t: "Untuk Kesantrian", l: [
    ["Surat izin", ["Pilih karena Izin biasa atau Sakit. Pada pengajuan orang tua, pilihannya sudah terisi dan bisa diubah. Begitu disimpan, absen halaqah, absen kelas, dan Mutaba'ah santri itu terisi dan terkunci sendiri, mulai jam keluarnya.", `Izin biasa bernilai ${n("I")}. Sakit tidak mengurangi nilai. Skorsing dihitung sama dengan izin biasa.`], "Keluar Senin pukul 16.00: halaqah Shubuh dan Dhuha hari itu tetap Hadir, yang Malam menjadi Izin."],
    ["Catat Kembali", [`Tekan begitu santri tiba, supaya absennya terbuka lagi. Ada kelonggaran ${L.teksLonggar()} sesudah batas kembali sebelum tertulis terlambat.`, "Pilih Tepat waktu, Terlambat, atau Tambah waktu. Yang dihitung jam santri tiba, dan absen sesudah jam itu tidak terisi izin.", "Selama belum dicatat kembali, santri tetap tertulis izin. Tidak berubah menjadi alpa."]],
    ["Bila surat salah", ["Surat boleh diubah. Absen yang sudah diisi ustadz tidak terhapus dan berlaku lagi bila suratnya tidak lagi mencakup jam itu."]],
    ["Siapa yang bisa membaca sakitnya", ["Wali asrama santri itu, Kesantrian, Mudir, Admin, dan orang tuanya. Guru lain hanya melihat kata Sakit."]]] }),
  pimpinan: () => ({ t: "Untuk pimpinan", l: [
    ["Satu hitungan untuk semua", ["Rekap, rapor, laporan, akun orang tua, dan layar pimpinan memakai rumus dan catatan yang sama.", "Nilai kelompok adalah rata-rata nilai tiap santri. Ketuk angkanya untuk melihat isinya."]],
    ["Ranking Prestasi", ["Bagian Mutaba'ah (15%) kini rata-rata dari Kehadiran halaqah, Ibadah, dan Adab.", "Santri yang salah satunya belum ada nilainya, atau lebih banyak sakit daripada masuk, belum diberi peringkat."], "Halaqah 60, ibadah 100, adab 100: bagian Mutaba'ah-nya 87. Dengan cara lama 97."],
    ["Data belum lengkap dan data belum cukup", ["Belum lengkap: ustadz baru mengisi kurang dari 80%. Yang perlu diingatkan ustadznya.", "Belum cukup: santrinya lebih banyak sakit daripada masuk."]],
    ["Saat libur", ["Halaqah dan kelas yang libur di Kalender tidak dihitung dan tidak ditagih, juga bila hanya satu pondok yang libur."]]] }),
};
const PIMPINAN = ["admin", "yayasan", "mudir", "wadir_tahfidz", "wadir_kurikulum", "wadir_kesantrian"];
// bagian untuk sebuah akun, yang paling sesuai lebih dulu
export function bagianUntuk(u, peran) { if (u && u.kind === "wali") return ["wali"]; const r = peran || [], o = ["guru_tahfidz", "guru_mapel", "musyrif", "wadir_kesantrian"].filter(x => r.includes(x)); if (r.some(x => PIMPINAN.includes(x))) o.unshift("pimpinan"); return o; }
export const pembuka = wali => (wali ? [`Nilai di sini membantu Bapak dan Ibu mengikuti perkembangan ananda. Mulai ${mulai()} caranya sama untuk halaqah dan kelas.`, "Nilai dan rapor semester ganjil tidak berubah."]
  : [`Mulai ${mulai()} kehadiran halaqah dan kelas memakai satu aturan yang sama, di semua layar dan di akun orang tua.`, "Nilai dan rapor semester ganjil tidak berubah."]);
export const umum = wali => hitung(wali);
export const penutup = wali => (wali ? "Bila ada angka yang terasa kurang sesuai, silakan tanyakan kepada ustadz lewat menu Tanya ustadz." : "Ketuk nilai di rekap atau di data santri untuk melihat asal angkanya.");
