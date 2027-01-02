// Hitungan hafalan dan aturan setoran, mengikuti src/logic.js (hafalan, kunci, manzilWeek, tahsinStatus) dan src/s_tahfidz.js.
import 'dart:math';

import 'absen.dart';
import 'data_web.dart';

const kkm = 65;
const jenisSalah = [('tajwid', 'Tajwid'), ('makhraj', 'Makhraj'), ('lupa', 'Lupa ayat'), ('ragu', 'Ragu / tersendat')];
const _mulaiPakaiBawaan = '2026-11-16';

int nilaiDari(int salah) => max(0, 100 - 3 * salah);
int juzBaris(int j) => j == 30 ? 345 : 300;
int juzHalaman(int j) => j == 30 ? 23 : 20;
int _int(Object? v, [int d = 0]) => v is num ? v.toInt() : int.tryParse('$v') ?? d;

String posLabel(int juz, int baris) {
  if (baris == 0) return 'Juz $juz · belum mulai';
  if (baris >= juzBaris(juz)) return 'Juz $juz · selesai';
  return 'Juz $juz · hal. ${baris ~/ 15 + 1} · baris ${baris % 15}';
}

(int, int) ayatPadaBaris(int juz, int baris) {
  final hal = (baris / 15).ceil(), b = (baris - 1) % 15 + 1;
  final halaman = juz == 30 ? 581 + hal : 20 * (juz - 1) + 1 + hal;
  final p = halamanMushaf[max(0, min(603, halaman - 1))];
  final urut = <(int, int)>[
    for (var s = p[0]; s <= p[2]; s++)
      for (var a = s == p[0] ? p[1] : 1; a <= (s == p[2] ? p[3] : jumlahAyat[s - 1]); a++) (s, a),
  ];
  final i = min(urut.length - 1, ((b - 1) / 15 * urut.length).floor());
  return urut[max(0, i)];
}

String rentangAyat(int juz, int dari, int sampai) {
  if (sampai == 0 || sampai < dari) return '—';
  final (s1, a1) = ayatPadaBaris(juz, dari);
  final (s2, a2) = ayatPadaBaris(juz, sampai);
  return s1 == s2 ? '${namaSurah[s1 - 1]} $a1–$a2' : '${namaSurah[s1 - 1]} $a1 – ${namaSurah[s2 - 1]} $a2';
}

class Hafalan {
  Hafalan(this.selesai, this.aktif, this.baris, this.khatam, this.belumTasmi);
  final List<int> selesai, belumTasmi;
  final int aktif, baris;
  final bool khatam;
  int get total => juzBaris(aktif);
  bool get siapTasmi => !khatam && baris >= total;
  String get jumlah {
    if (khatam) return '30 juz (khatam)';
    final hal = baris ~/ 15;
    return hal > 0 ? '${selesai.length} juz $hal hal.' : '${selesai.length} juz';
  }
}

List<Dok> urutWaktu(Iterable<Dok> r) => [...r]..sort((a, b) => _int(a['ts']).compareTo(_int(b['ts'])));

/// [awal] = data awal santri; [setoran] = semua setoran santri itu, sudah urut waktu.
Hafalan hafalan(Dok? awal, List<Dok> setoran) {
  final aw = awal ?? const <String, dynamic>{};
  final selesai = [for (final j in (aw['selesai'] as List?) ?? const []) _int(j)];
  var aktif = _int(aw['aktif'], 30), baris = _int(aw['baris']);
  var khatam = false;
  final belum = <int>[];
  void maju() {
    final nx = urutanJuz.where((j) => !selesai.contains(j)).firstOrNull;
    if (nx != null) {
      aktif = nx;
      baris = 0;
    } else {
      khatam = true;
    }
  }

  final awTs = _int(aw['ts']);
  for (final r in setoran) {
    final ts = _int(r['ts']);
    if (awTs > 0 && ts > 0 && ts < awTs) continue;
    final jenis = r['jenis'], juz = _int(r['juz']), lulus = r['lulus'] == true;
    if (jenis == 'ziyadah' && lulus && juz == aktif) baris = min(juzBaris(aktif), _int(r['sesudah']));
    if (jenis == 'tasmi' && lulus && belum.contains(juz)) {
      belum.remove(juz);
      continue;
    }
    if (jenis == 'tasmi' && lulus && juz == aktif) {
      if (!selesai.contains(aktif)) selesai.add(aktif);
      maju();
    }
    if (jenis == 'lewatiTasmi' && juz == aktif && !khatam && baris >= juzBaris(aktif)) {
      if (!selesai.contains(aktif)) selesai.add(aktif);
      belum.add(aktif);
      maju();
    }
  }
  return Hafalan(selesai, aktif, baris, khatam, belum);
}

String tambahHari(String tgl, int n) => _ymd(DateTime.parse('${tgl}T00:00:00Z').add(Duration(days: n)));
String _ymd(DateTime d) => '${d.year}-${d.month.toString().padLeft(2, '0')}-${d.day.toString().padLeft(2, '0')}';
DateTime _utc(String t) => DateTime.parse('${t}T00:00:00Z');
bool sabtu(String tgl) => _utc(tgl).weekday == DateTime.saturday;
String awalPekan(String tgl) => tambahHari(tgl, -(_utc(tgl).weekday - 1));

class Manzil {
  Manzil(this.juz, this.dari, this.sampai, this.hari, this.setor, this.lulus, this.nilai);
  final int juz, dari, sampai, hari;
  final List<Dok> setor;
  final bool lulus;
  final int? nilai;
  int get baris => sampai - dari + 1;
}

/// Rentang ziyadah lulus Senin–Jumat pada pekan [wk].
Manzil? manzilPekan(List<Dok> setoran, String wk) {
  final akhir = tambahHari(wk, 4);
  final z = [for (final r in setoran) if (r['jenis'] == 'ziyadah' && r['lulus'] == true && '${r['tanggal']}'.compareTo(wk) >= 0 && '${r['tanggal']}'.compareTo(akhir) <= 0) r];
  if (z.isEmpty) return null;
  final juz = _int(z.first['juz']);
  final zj = [for (final r in z) if (_int(r['juz']) == juz) r];
  final sudah = [for (final r in setoran) if (r['jenis'] == 'manzil' && r['pekan'] == wk) r];
  return Manzil(juz, _int(zj.first['sebelum']) + 1, _int(zj.last['sesudah']), z.length, sudah, sudah.any((r) => r['lulus'] == true),
      sudah.isEmpty ? null : _int(sudah.last['nilai']));
}

/// null = boleh input ziyadah untuk [tgl]. sudah = terkunci karena sudah setor.
({String alasan, bool sudah})? kunciZiyadah(Hafalan h, List<Dok> setoran, String tgl, String hariIni) {
  if (h.khatam) return (alasan: 'Sudah khatam 30 juz', sudah: false);
  if (h.siapTasmi) return (alasan: 'Tasmi\' Juz ${h.aktif} dulu', sudah: false);
  final m = manzilPekan(setoran, tambahHari(awalPekan(tgl), -7));
  if (m != null && !m.lulus) return (alasan: 'Manzil pekan lalu belum lulus', sudah: false);
  if (setoran.any((r) => r['jenis'] == 'ziyadah' && r['tanggal'] == tgl && r['lulus'] == true)) {
    return (alasan: tgl == hariIni ? 'Sudah setor ziyadah hari ini' : 'Sudah setor ziyadah untuk tanggal itu', sudah: true);
  }
  return null;
}

/// Libur "Semua libur" dari Kalender: semua isian ditutup. Hasil: nama liburnya.
String? liburTotal(String tgl, String? pondok, Map<String, Dok> kalender) {
  for (final e in kalender.entries) {
    final l = e.value;
    if (e.key == 'setelan' || ((l['jenis'] as String?) ?? 'pondok') != 'pondok') continue;
    final p = l['pondok'] as String?;
    if (p != null && p.isNotEmpty && p != pondok) continue;
    if (tgl.compareTo('${l['mulai']}') >= 0 && tgl.compareTo('${l['selesai']}') <= 0) return '${l['nama'] ?? 'Libur'}';
  }
  return null;
}

bool adaHalaqah(String tgl, String? pondok, Map<String, Dok> kalender) => sesiAktif(_utc(tgl), pondok, kalender).sesi.isNotEmpty;

/// Hari ini (bila ada halaqah) lalu susulan kemarin dan dua hari lalu; Sabtu khusus manzil.
List<String> tanggalZiyadah(String hariIni, String? pondok, Map<String, Dok> kalender) {
  if (liburTotal(hariIni, pondok, kalender) != null) return const [];
  final mulai = '${kalender['setelan']?['mulaiPakai'] ?? _mulaiPakaiBawaan}';
  return [
    if (!sabtu(hariIni) && adaHalaqah(hariIni, pondok, kalender)) hariIni,
    for (var i = 1; i <= 2; i++)
      if (tambahHari(hariIni, -i).compareTo(mulai) >= 0 && !sabtu(tambahHari(hariIni, -i)) && adaHalaqah(tambahHari(hariIni, -i), pondok, kalender)) tambahHari(hariIni, -i),
  ];
}

String namaSesiSekarang(String tgl, int jam, Map<String, Dok> kalender) {
  final ss = sesiAktif(_utc(tgl), null, kalender).sesi;
  if (ss.length <= 1) return 'Shubuh';
  return jam < 7 ? 'Shubuh' : (jam < 15 ? 'Dhuha' : 'Malam');
}

/// Santri yang masih di Iqro' (belum lulus ke Al-Qur'an).
bool masihIqra(Dok? awalTahsin, List<Dok> riwayat) {
  final aw = awalTahsin == null || awalTahsin['hapus'] == true ? null : awalTahsin;
  if (aw == null && riwayat.isEmpty) return false;
  var quran = aw?['tingkat'] == 'quran';
  var jilid = aw == null ? 1 : _int(aw['jilid']);
  var lantai = 0;
  final awTs = _int(aw?['ts']);
  for (final r in riwayat) {
    if (awTs > 0 && _int(r['ts']) > 0 && _int(r['ts']) < awTs) continue;
    if (r['jenis'] == 'baca') {
      if (r['tingkat'] == 'quran') {
        quran = true;
        continue;
      }
      final j = _int(r['jilid']);
      if (j > 0 && j < lantai) continue;
      quran = false;
      if (j > 0) jilid = j;
    } else if (r['jenis'] == 'ujian' && r['lulus'] == true) {
      final j = _int(r['jilid']) > 0 ? _int(r['jilid']) : jilid;
      lantai = max(lantai, j + 1);
      if (j >= 6) {
        quran = true;
      } else {
        jilid = j + 1;
      }
    }
  }
  return !quran;
}

/// Sama dengan uid() di web: awalan + waktu basis 36 + 5 huruf acak.
String idBaru(String awalan) {
  final acak = Random.secure();
  return '$awalan${DateTime.now().millisecondsSinceEpoch.toRadixString(36)}${List.generate(5, (_) => acak.nextInt(36).toRadixString(36)).join()}';
}

/// Juz sesudah juz yang sedang ditasmi'.
int? urutanJuzBerikut(Hafalan h) => urutanJuz.where((j) => !h.selesai.contains(j) && j != h.aktif).firstOrNull;
