// Salinan data pondok di HP ini supaya bisa dibuka tanpa internet. Yang boleh disimpan HANYA yang tertulis di [kolom];
// koleksi lain (BAP, kesehatan, akun, riwayat perubahan, dan yang baru dibuat nanti) otomatis tidak tersimpan.
import 'dart:convert';
import 'dart:io';

import 'package:crypto/crypto.dart';
import 'package:flutter/foundation.dart';
import 'package:path_provider/path_provider.dart';

typedef _Dok = Map<String, dynamic>;

abstract final class Simpanan {
  /// Koleksi yang boleh disimpan beserta kolomnya; null = semua kolom. Alasan izin (bisa berisi sakit atau
  /// pelanggaran), nomor HP, NIS, dan kode masuk wali tidak ikut.
  static const kolom = <String, Set<String>?>{
    'staffEdit': {'nama', 'pendek', 'username', 'roles', 'ajar', 'pondok', 'mudirPondok', 'hapus', 'nonaktif'},
    'santriEdit': {'nama', 'panggilan', 'kelas', 'asrama', 'halaqah', 'pondok', 'jk', 'awal', 'tahsin', 'hapus'},
    'izin': {'santri', 'status', 'keluar', 'kembali', 'ts', 'jenis', 'kembaliAktual', 'telat', 'kembaliOleh', 'kembaliTs', 'oleh', 'guru'},
    'izinGuru': {'guru', 'pengganti', 'penggantiTs', 'tanggal', 'ts'},
    'halaqahEdit': null,
    'asramaEdit': null,
    'kalender': null,
    'jadwal': null,
    'absenHalaqah': null,
    'absenKelas': null,
    'nilaiMapel': null,
    'nilaiTahfidz': null,
    'silabus': null,
    'setoran': null,
    'tahsin': null,
    'dataAwal': null,
    'tahsinAwal': null,
    'mutLibur': null,
    'target': null,
    'rencana': null,
    'mutabaah': null,
    'khidmah': null,
    'pengumuman': null,
  };

  /// Kumpulan yang lebih besar dari ini tidak disimpan supaya HP dengan RAM kecil tidak tersendat.
  static const maks = 4000;

  /// Salinan yang tidak pernah dicocokkan dengan server selama ini tidak dipakai lagi.
  static const umurMaks = Duration(days: 14);

  static bool boleh(String kunci) => kolom.containsKey(kunci.split('@').first);

  @visibleForTesting
  static Directory? folderUji;
  static Directory? _d;
  static int _ke = 0; // bertambah saat akun berganti: tulisan yang tertinggal dibatalkan
  static Future<void> _urut = Future.value();

  /// Data yang sedang tampil dari simpanan: kunci → waktu terakhir cocok dengan server.
  static final _basi = <String, DateTime>{};
  static final berubah = ValueNotifier(0);

  static bool get terbuka => _d != null;

  /// Berganti setiap akun dibuka atau ditutup: jawaban yang datang terlambat tidak masuk ke simpanan akun lain.
  static int get sesi => _ke;
  static String sidikAkun(String akun) => sha256.convert(utf8.encode('mq:$akun')).toString().substring(0, 20);
  static Future<Directory> _akar() async => Directory('${(folderUji ?? await getApplicationCacheDirectory()).path}/pondok');

  /// Memakai simpanan akun [akun]; simpanan akun lain di HP ini dihapus.
  static Future<void> buka(String akun) async {
    final d = Directory('${(await _akar()).path}/${sidikAkun(akun)}');
    if (_d?.path == d.path) return;
    await tutup();
    final akar = await _akar();
    if (akar.existsSync()) {
      for (final x in akar.listSync()) {
        if (x.path != d.path) x.deleteSync(recursive: true);
      }
    }
    d.createSync(recursive: true);
    // salinan yang sudah terlalu lama tidak menumpuk (mis. absen per hari)
    final batas = DateTime.now().subtract(umurMaks);
    for (final x in d.listSync().whereType<File>()) {
      if (x.lastModifiedSync().isBefore(batas)) x.deleteSync();
    }
    _d = d;
  }

  static File _file(Directory d, String kunci) => File('${d.path}/${sha256.convert(utf8.encode(kunci))}.json');
  static bool ada(String kunci) => _d != null && boleh(kunci) && _file(_d!, kunci).existsSync();

  static Map<String, _Dok> saring(String kunci, Map<String, _Dok> isi) {
    final k = kolom[kunci.split('@').first];
    if (k == null) return isi;
    final izin = kunci.split('@').first == 'izin';
    return {
      for (final e in isi.entries)
        e.key: {
          for (final x in e.value.entries)
            if (k.contains(x.key)) x.key: izin && x.key == 'jenis' && !const {'Perpulangan', 'Keluar', 'Jenguk'}.contains(x.value) ? 'Izin' : x.value, // skorsing berasal dari BAP
        }
    };
  }

  static Object? _lain(dynamic v) {
    try {
      return v.millisecondsSinceEpoch as int; // waktu server
    } catch (_) {
      return null;
    }
  }

  static String _tulis((int, Map<String, _Dok>) x) => jsonEncode({'w': x.$1, 'isi': x.$2}, toEncodable: _lain);
  static (int, Map<String, _Dok>) _baca(String t) {
    final m = jsonDecode(t) as Map;
    return (m['w'] as int, {for (final e in (m['isi'] as Map).entries) '${e.key}': (e.value as Map).cast<String, dynamic>()});
  }

  /// Menyimpan jawaban server. Ditulis utuh ke berkas sementara dulu, jadi tidak pernah setengah jadi.
  static Future<void> simpan(String kunci, Map<String, _Dok> isi) {
    final d = _d, ke = _ke;
    if (d == null || !boleh(kunci)) return Future.value();
    final waktu = DateTime.now().millisecondsSinceEpoch;
    return _urut = _urut.then((_) async {
      try {
        if (ke != _ke) return;
        final f = _file(d, kunci);
        if (isi.length > maks) {
          if (f.existsSync()) f.deleteSync();
          return;
        }
        final bersih = saring(kunci, isi), t = isi.length > 200 ? await compute(_tulis, (waktu, bersih)) : _tulis((waktu, bersih));
        if (ke != _ke) return;
        final s = File('${f.path}.sedang')..writeAsStringSync(t);
        s.renameSync(f.path);
      } catch (e) {
        debugPrint('simpanan: $e');
      }
    });
  }

  /// null = belum pernah disimpan, sudah terlalu lama, atau berkasnya rusak.
  static Future<({Map<String, _Dok> isi, DateTime waktu})?> baca(String kunci) async {
    if (!ada(kunci)) return null;
    final f = _file(_d!, kunci);
    try {
      final t = await f.readAsString();
      final (w, isi) = t.length > 100000 ? await compute(_baca, t) : _baca(t);
      final waktu = DateTime.fromMillisecondsSinceEpoch(w);
      if (DateTime.now().difference(waktu) > umurMaks) return null;
      return (isi: isi, waktu: waktu);
    } catch (e) {
      debugPrint('simpanan: $e');
      return null;
    }
  }

  static Future<void> hapus(String kunci) => _urut = _urut.then((_) {
        final d = _d;
        if (d == null) return;
        final f = _file(d, kunci);
        if (f.existsSync()) f.deleteSync();
      });

  static void tandaiBasi(String kunci, DateTime waktu) {
    if (_basi[kunci] == waktu) return;
    _basi[kunci] = waktu;
    berubah.value++;
  }

  static void tandaiSegar(String kunci) {
    if (_basi.remove(kunci) != null) berubah.value++;
  }

  /// Data tertua yang sedang dipakai dari simpanan untuk koleksi [kol]; null = semuanya dari server.
  static DateTime? umur(Iterable<String> kol) {
    DateTime? t;
    for (final e in _basi.entries) {
      if (kol.contains(e.key.split('@').first) && (t == null || e.value.isBefore(t))) t = e.value;
    }
    return t;
  }

  static Future<void> tutup() async {
    _ke++;
    _d = null;
    await _urut;
    _basi.clear();
    berubah.value++;
  }

  /// Keluar akun: semua salinan data pondok di HP ini dihapus.
  static Future<void> hapusSemua() async {
    await tutup();
    final a = await _akar();
    if (a.existsSync()) await a.delete(recursive: true);
  }
}
