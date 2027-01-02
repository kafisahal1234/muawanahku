// Salinan data pondok di HP ini supaya bisa dibuka tanpa internet. Yang boleh disimpan HANYA yang tertulis di [kolom], dan yang
// isinya sensitif (BAP, kesehatan, alasan izin) di [terkunci]: dienkripsi, kuncinya di gudang kunci HP (Keystore atau Keychain).
// Koleksi lain (akun, infaq, riwayat perubahan, dan yang baru dibuat nanti) otomatis tidak tersimpan.
import 'dart:convert';
import 'dart:io';

import 'package:crypto/crypto.dart' show sha256;
import 'package:cryptography/cryptography.dart' show SecretBox, SecretKey;
import 'package:cryptography/dart.dart' show DartChacha20;
import 'package:flutter/foundation.dart';
import 'package:path_provider/path_provider.dart';

typedef _Dok = Map<String, dynamic>;

/// Jam server (ms) saat isinya terakhir lengkap, dan santri siapa saja yang termuat ('' = semua).
typedef CapArsip = ({int jam, String lingkup});

abstract final class Simpanan {
  /// Koleksi yang boleh disimpan beserta kolomnya; null = semua kolom. Alasan izin (bisa berisi sakit atau
  /// pelanggaran), nomor HP, NIS, dan kode masuk wali tidak ikut.
  static const kolom = <String, Set<String>?>{
    'staffEdit': {'nama', 'pendek', 'username', 'roles', 'ajar', 'pondok', 'mudirPondok', 'hapus', 'nonaktif'},
    'santriEdit': {'nama', 'panggilan', 'kelas', 'asrama', 'halaqah', 'pondok', 'jk', 'awal', 'tahsin', 'hapus'},
    'izin': {'santri', 'status', 'keluar', 'kembali', 'ts', 'jenis', 'sebab', 'kembaliAktual', 'telat', 'kembaliOleh', 'kembaliTs', 'oleh', 'guru'},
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
    // Kabar dan isi menu lain yang memang dibaca semua orang di pondok
    'santriRingkas': null,
    'album': null,
    'alumniKabar': null,
    'kabarReaksi': null,
    'kabarKomen': null,
    'komenSuka': null,
    'kabarAksi': null,
    'story': null,
    'storyLihat': null,
    'sorotan': null,
    'dokumen': null,
    'survei': null,
    'artikel': null,
    'koreksiKitab': null,
  };

  /// Isi sensitif: hanya tersimpan bila bisa dienkripsi, dan hanya sampai ke sini bila aturan database mengizinkan akunnya membaca.
  static const terkunci = {
    'bap', 'kesehatan', 'cekSehat', 'sakit', 'rekapPimpinan', 'tindakLanjut', 'raporCatatan', 'izinAju', 'prestasi',
    'simakRumah', 'saran', 'surveiJawab', 'kinerjaApresiasi', 'rapat',
  };

  /// Disimpan lengkap bila bisa dienkripsi; bila tidak, hanya kolom di [kolom].
  static const _penuh = {'izin', 'izinGuru'};

  /// Mengambil kunci enkripsi dari gudang kunci HP; [baru] = kunci lama dibuang dan diganti. Dipasang data.dart.
  static Future<List<int>?> Function({bool baru})? gudangKunci;
  static List<int>? _kunci;

  /// Kumpulan yang lebih besar dari ini tidak disimpan supaya HP dengan RAM kecil tidak tersendat.
  static const maks = 12000;

  /// Koleksi yang catatan lamanya dipakai dari HP (arsip_hp.dart) boleh lebih besar: tanpa salinannya, semuanya harus diunduh lagi.
  static const maksArsip = 40000;

  /// Salinan yang tidak pernah dicocokkan dengan server selama ini tidak dipakai lagi.
  static const umurMaks = Duration(days: 14);

  static String _kol(String kunci) => kunci.split('@').first;
  static bool boleh(String kunci) => kolom.containsKey(_kol(kunci)) || (_kunci != null && terkunci.contains(_kol(kunci)));
  static bool _dikunci(String kunci) => _kunci != null && (terkunci.contains(_kol(kunci)) || _penuh.contains(_kol(kunci)));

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
    final ke = _ke;
    List<int>? k;
    try {
      k = await gudangKunci?.call().timeout(const Duration(seconds: 5));
    } catch (e) {
      debugPrint('gudang kunci: $e'); // tanpa kunci, yang sensitif tidak disimpan
    }
    if (ke != _ke) return;
    _kunci = k;
    _d = d;
    await hapus('kesehatan@toko'); // salinan catatan sakit dan obat dari versi lama
  }

  static File _file(Directory d, String kunci, [bool dikunci = false]) => File('${d.path}/${sha256.convert(utf8.encode(kunci))}.${dikunci ? 'kunci' : 'json'}');

  /// Berkas simpanan [kunci]. Permintaan seluruh koleksi juga dijawab salinan milik Toko ('x@toko').
  static File? _punya(String kunci) {
    final d = _d;
    if (d == null || !boleh(kunci)) return null;
    for (final k in [kunci, if (!kunci.contains('@')) '$kunci@toko']) {
      for (final x in [if (_kunci != null) true, false]) {
        final f = _file(d, k, x);
        if (f.existsSync()) return f;
      }
    }
    return null;
  }

  static bool ada(String kunci) => _punya(kunci) != null;

  /// Semua kolomnya ada di salinan ini, jadi boleh menjadi dasar mengubah isinya.
  static bool lengkap(String kunci) => _dikunci(kunci) ? _punya(kunci)?.path.endsWith('.kunci') ?? false : terkunci.contains(_kol(kunci)) || kolom[_kol(kunci)] == null;

  /// Umur dan besar salinan [kunci] yang ditulis atas namanya sendiri; null = belum ada.
  static ({Duration umur, int byte})? berkas(String kunci) {
    final d = _d;
    if (d == null) return null;
    final f = _file(d, kunci, _dikunci(kunci));
    return f.existsSync() ? (umur: DateTime.now().difference(f.lastModifiedSync()), byte: f.lengthSync()) : null;
  }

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

  /// Waktu server menjadi angka, supaya isinya bisa dikirim ke proses lain.
  static Object? _biasa(Object? v) => switch (v) {
        null || num() || String() || bool() => v,
        Map() => {for (final e in v.entries) '${e.key}': _biasa(e.value)},
        List() => [for (final x in v) _biasa(x)],
        _ => _lain(v),
      };

  static String _tulis((int, Map<String, _Dok>, CapArsip?) x) =>
      jsonEncode({'w': x.$1, if (x.$3 case final c?) ...{'jam': c.jam, 'lingkup': c.lingkup}, 'isi': x.$2}, toEncodable: _lain);
  static (int, Map<String, _Dok>, CapArsip?) _baca(String t) {
    final m = jsonDecode(t) as Map, jam = m['jam'];
    return (m['w'] as int, {for (final e in (m['isi'] as Map).entries) '${e.key}': (e.value as Map).cast<String, dynamic>()}, jam is int ? (jam: jam, lingkup: '${m['lingkup'] ?? ''}') : null);
  }

  static final _sandi = DartChacha20.poly1305Aead();
  static Future<Uint8List> _tulisKunci((int, Map<String, _Dok>, CapArsip?, List<int>) x) async =>
      (await _sandi.encrypt(utf8.encode(_tulis((x.$1, x.$2, x.$3))), secretKey: SecretKey(x.$4))).concatenation();
  static Future<(int, Map<String, _Dok>, CapArsip?)> _bacaKunci((Uint8List, List<int>) x) async =>
      _baca(utf8.decode(await _sandi.decrypt(SecretBox.fromConcatenation(x.$1, nonceLength: 12, macLength: 16), secretKey: SecretKey(x.$2))));

  /// Menyimpan jawaban server. Ditulis utuh ke berkas sementara dulu, jadi tidak pernah setengah jadi.
  /// [cap] = isinya lengkap sampai jam server itu, jadi boleh dilanjutkan tanpa mengunduh semuanya lagi.
  static Future<void> simpan(String kunci, Map<String, _Dok> isi, {CapArsip? cap}) {
    final d = _d, ke = _ke;
    if (d == null || !boleh(kunci)) return Future.value();
    final waktu = DateTime.now().millisecondsSinceEpoch;
    return _urut = _urut.then((_) async {
      try {
        if (ke != _ke) return;
        final kunciHp = _kunci, dikunci = _dikunci(kunci), f = _file(d, kunci, dikunci), lain = _file(d, kunci, !dikunci);
        if (lain.existsSync()) lain.deleteSync();
        if (isi.length > (cap == null ? maks : maksArsip)) {
          if (f.existsSync()) f.deleteSync();
          return;
        }
        if (dikunci) {
          final polos = {for (final e in isi.entries) e.key: {for (final x in e.value.entries) x.key: _biasa(x.value)}};
          final b = await compute(_tulisKunci, (waktu, polos, cap, kunciHp!));
          if (ke != _ke) return;
          final s = File('${f.path}.sedang')..writeAsBytesSync(b);
          s.renameSync(f.path);
          return;
        }
        final bersih = saring(kunci, isi), c = kolom[_kol(kunci)] == null ? cap : null; // tidak semua kolomnya tersimpan: jangan dilanjutkan
        final t = isi.length > 200 ? await compute(_tulis, (waktu, bersih, c)) : _tulis((waktu, bersih, c));
        if (ke != _ke) return;
        final s = File('${f.path}.sedang')..writeAsStringSync(t);
        s.renameSync(f.path);
      } catch (e) {
        debugPrint('simpanan: $e');
      }
    });
  }

  /// null = belum pernah disimpan, sudah terlalu lama, atau berkasnya rusak.
  static Future<({Map<String, _Dok> isi, DateTime waktu, CapArsip? cap})?> baca(String kunci) async {
    final f = _punya(kunci), kunciHp = _kunci;
    if (f == null) return null;
    try {
      final int w;
      final Map<String, _Dok> isi;
      final CapArsip? cap;
      if (f.path.endsWith('.kunci')) {
        (w, isi, cap) = await compute(_bacaKunci, (await f.readAsBytes(), kunciHp!));
      } else {
        final t = await f.readAsString();
        (w, isi, cap) = t.length > 100000 ? await compute(_baca, t) : _baca(t);
      }
      final waktu = DateTime.fromMillisecondsSinceEpoch(w);
      if (DateTime.now().difference(waktu) > umurMaks) return null;
      return (isi: isi, waktu: waktu, cap: cap);
    } catch (e) {
      debugPrint('simpanan: $e');
      return null;
    }
  }

  static Future<void> hapus(String kunci) => _urut = _urut.then((_) {
        final d = _d;
        if (d == null) return;
        for (final x in [true, false]) {
          final f = _file(d, kunci, x);
          if (f.existsSync()) f.deleteSync();
        }
      });

  /// Peran akun berubah di server: isi sensitif dibuang, lalu disalin lagi hanya yang masih boleh dibaca.
  static Future<void> buangTerkunci() => _urut = _urut.then((_) {
        for (final f in _d?.listSync().whereType<File>() ?? const <File>[]) {
          if (f.path.endsWith('.kunci')) f.deleteSync();
        }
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
    _kunci = null;
    await _urut;
    _basi.clear();
    berubah.value++;
  }

  /// Keluar akun: semua salinan data pondok di HP ini dihapus.
  static Future<void> hapusSemua() async {
    await tutup();
    final a = await _akar();
    if (a.existsSync()) await a.delete(recursive: true);
    try {
      await gudangKunci?.call(baru: true).timeout(const Duration(seconds: 5));
    } catch (e) {
      debugPrint('gudang kunci: $e');
    }
  }
}
