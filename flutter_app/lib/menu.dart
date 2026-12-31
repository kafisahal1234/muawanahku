// Menu dan tab per peran, mengikuti tilesFor(), PINTAS_WALI (src/s_home.js) dan tabStaf() (src/tab_peran.js).
// Menu hanya penunjuk: hak baca data tetap diputuskan firestore.rules.

import 'data_web.dart';
import 'infaq.dart' show infaqDiAplikasi;
import 'pendaftaran.dart';
import 'peran.dart';

const namaPeran = {
  'yayasan': 'Yayasan', 'mudir': 'Mudir', 'wadir_tahfidz': 'Wadir Tahfidz', 'wadir_kurikulum': 'Wadir Kurikulum',
  'wadir_kesantrian': 'Wadir Kesantrian', 'guru_tahfidz': 'Guru Tahfidz', 'musyrif': 'Wali Asrama',
  'guru_mapel': 'Guru Mapel', 'admin': 'Admin', 'petugas_kesehatan': 'Petugas Kesehatan', 'server': 'Akun Server',
};

class Menu {
  const Menu(this.label, this.ikon, this.warna);
  final String label, ikon, warna;
}

const _ibadah = ['Al-Qur\'an', 'Terjemah & Tafsir', 'Dzikir & Doa', 'Jadwal Sholat', 'Tajwid & Iqra', 'Fiqih & Kitab', 'Kamus Bahasa', 'Artikel Islami', 'Video Islami', 'Games Islami'];
const _pondok = ['Tim', 'Data Alumni', 'Info Pondok'];

// Akun Server memegang isi aplikasi, Admin akun dan data santri (peran.dart). Keduanya tanpa menu umum dan tanpa menu Mudir atau Wadir;
// akun yang memang merangkap peran lain tetap mendapat menunya.
List<Menu> menuStaf(List<String> r, bool mengajar, {List<String> mapel = const []}) {
  final t = <String, Menu>{};
  void add(String ikon, String label, String warna) => t.putIfAbsent(label, () => Menu(label, ikon, warna));
  if (r.contains('server')) {
    add('image', 'Poster & Slogan', 'purple');
    add('bell', 'Suara Adzan', 'green');
    add('artikelI', 'Artikel Islami', 'teal');
    add('videoI', 'Video Islami', 'teal');
    add('obrolan', 'Tamu & Ulasan', 'blue');
    add('flag', 'Koreksi Kitab', 'gold');
    add('shield', 'Akun Admin', 'slate');
    if (!akunSistem(r)) add('eye', 'Pantauan Aplikasi', 'indigo');
  }
  if (bolehKonten(r)) add('hati', 'Infaq', 'coral'); // langsung ke data pemberi, bukan halaman membayar
  if (akunSistem(r)) return t.values.toList();
  final umum = !hanyaPengurus(r, mengajar: mengajar);
  if (umum) {
    add('quranI', 'Al-Qur\'an', 'teal');
    add('tafsirI', 'Terjemah & Tafsir', 'teal');
    add('doaI', 'Dzikir & Doa', 'teal');
    add('jamI', 'Jadwal Sholat', 'teal');
    add('tajwidI', 'Tajwid & Iqra', 'teal');
    add('fiqihI', 'Fiqih & Kitab', 'teal');
    add('kamusI', 'Kamus Bahasa', 'coral');
  }
  if (r.contains('yayasan') && !r.contains('mudir')) {
    add('bookopen', 'Tahfidz', 'emerald');
    add('calendar', 'Kurikulum', 'orange');
    add('shield', 'Kesantrian', 'coral');
    add('users', 'Ustadz & Guru', 'blue');
  }
  if (r.contains('mudir')) {
    // Pantauan Santri sudah menjadi tab bawah Mudir, jadi tidak diulang di Beranda (web v21.4)
    add('bookopen', 'Tahfidz', 'emerald');
    add('calendar', 'Kurikulum', 'orange');
    add('shield', 'Kesantrian', 'coral');
    add('award', 'Rapor', 'gold');
  }
  if (r.contains('wadir_tahfidz')) {
    add('award', 'Ujian Iqro\'', 'gold');
    add('sliders', 'Pengelolaan Tahfidz', 'emerald');
    add('award', 'Rapor', 'gold');
  }
  if (r.contains('wadir_kurikulum')) add('calendar', 'Kurikulum', 'orange');
  if (r.contains('wadir_kesantrian')) add('shield', 'Kesantrian', 'coral');
  if (r.contains('petugas_kesehatan')) add('sehat', 'Cek Kesehatan', 'emerald');
  if (r.contains('admin')) add('grid', 'Data Master', 'slate');
  if (r.contains('guru_tahfidz')) add('bookopen', r.contains('mudir') || r.contains('wadir_tahfidz') ? 'Halaqah Saya' : 'Tahfidz', 'emerald');
  if (r.contains('musyrif')) {
    add('home', 'Asrama Saya', 'coral');
    add('award', 'Rapor', 'gold');
  }
  if (!adminAkunSaja(r, mengajar: mengajar) && (r.contains('admin') || r.contains('yayasan'))) add('cal2', 'Kalender', 'pink');
  final hanyaPetugas = r.isNotEmpty && r.every((x) => x == 'petugas_kesehatan');
  final tugas = r.any((x) => x != 'admin' && x != 'server');
  if (tugas && !hanyaPetugas) add('grafik', 'Laporan', 'indigo');
  if (tugas && !hanyaPetugas) add('target', 'Kinerja', 'indigo');
  if (r.any((x) => const ['mudir', 'wadir_tahfidz', 'wadir_kurikulum', 'wadir_kesantrian'].contains(x))) add('clipboard', 'Hari Ini', 'emerald');
  if (r.contains('admin') || r.contains('mudir')) add('obrolan', 'Saran & Survei Wali', 'teal');
  if (Pendaftaran.ai) add('sparkle', 'Asisten AI', 'purple');
  add('users', 'Tim', 'teal');
  add('award', 'Data Alumni', 'indigo');
  add('bookopen', 'Info Pondok', 'slate');
  if (umum) {
    add('artikelI', 'Artikel Islami', 'teal');
    add('videoI', 'Video Islami', 'teal');
    add('bintang', 'Games Islami', 'gold');
    // Sama dengan web (permintaan Kafi 30 Des 2026). Versi toko tanpa infaq mematikannya lewat [infaqDiAplikasi].
    if (infaqDiAplikasi) add('hati', 'Infaq', 'coral');
  }
  if (r.contains('guru_mapel') && mengajar) add('award', 'Rapor', 'gold');
  if (r.contains('guru_mapel')) {
    const warna = {'fiqih': 'green', 'it': 'blue', 'bing': 'orange', 'karakter': 'purple'};
    for (final m in {...mapel}) {
      final nama = (mapelBawaan[m] ?? m).replaceFirst('Pendidikan ', '').replaceFirst('Bahasa ', 'B. ');
      add('layers', 'Mapel $nama', warna[m] ?? 'indigo');
    }
  }
  num kelompok(Menu m) => m.label == 'Infaq' ? 0.5 : (_ibadah.contains(m.label) ? 1 : (_pondok.contains(m.label) ? 2 : 0));
  final urut = t.values.toList().asMap().entries.toList()
    ..sort((a, b) {
      final k = kelompok(a.value).compareTo(kelompok(b.value));
      return k != 0 ? k : a.key.compareTo(b.key);
    });
  return [for (final e in urut) e.value];
}

List<Menu> menuWali() => [
      for (final m in _menuWali) if (infaqDiAplikasi || m.label != 'Infaq') m,
    ];

const _menuWali = [
      Menu('Al-Qur\'an', 'quranI', 'teal'), Menu('Izin', 'pintu', 'orange'), Menu('Games Islami', 'bintang', 'gold'),
      Menu('Dzikir & Doa', 'doaI', 'teal'), Menu('Tajwid & Iqra', 'tajwidI', 'teal'), Menu('Fiqih & Kitab', 'fiqihI', 'teal'), Menu('Infaq', 'hati', 'coral'), Menu('Kamus Bahasa', 'kamusI', 'coral'),
      Menu('Jadwal Sholat', 'jamI', 'teal'), Menu('Tafsir', 'tafsirI', 'teal'), Menu('Artikel', 'artikelI', 'teal'), Menu('Video', 'videoI', 'teal'),
    ];

/// Lima tab bawah: Beranda – … – Kabar – … – Akun.
List<String> tabStaf(List<String> r, bool mengajar) {
  final penginput = r.any((x) => const ['guru_tahfidz', 'guru_mapel', 'musyrif', 'wadir_tahfidz', 'wadir_kurikulum', 'wadir_kesantrian'].contains(x));
  String dua, empat;
  if (akunSistem(r)) {
    dua = 'Pantauan';
    empat = 'Kalender';
  } else if (r.contains('mudir')) {
    dua = 'Pantauan';
    empat = mengajar ? 'Jadwal' : 'Tim';
  } else if (r.contains('admin') && !mengajar) {
    dua = 'Data Master';
    empat = 'Daftar Akun';
  } else if (mengajar) {
    dua = 'Jadwal';
    empat = penginput ? 'Riwayat' : 'Tim';
  } else {
    dua = 'Tim';
    empat = penginput ? 'Riwayat' : 'Kalender';
  }
  if (dua == 'Jadwal') {
    dua = 'Cari';
  } else {
    empat = 'Cari';
  }
  return ['Beranda', dua, 'Kabar', empat, 'Akun'];
}

const tabWali = ['Beranda', 'Hafalan', 'Kabar', 'Ananda', 'Akun'];
