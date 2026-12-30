// Isian yang belum sampai ke server. Setiap isian ditulis ke HP lebih dulu, baru dikirim, dan nomornya tetap sama setiap
// dikirim ulang; jadi tidak hilang saat aplikasi tertutup dan tidak menjadi dua catatan.
import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:path_provider/path_provider.dart';

import 'sambungan.dart';
import 'simpanan.dart';

/// [bentrok]: data di server sudah berubah. [ditolak]: akun tidak berhak. Keduanya menunggu keputusan ustadz.
enum StatusIsian { menunggu, bentrok, ditolak }

enum HasilKirim { terkirim, antre, bentrok, ditolak }

/// Server menolak isiannya, bukan karena sinyal.
class KirimanDitolak implements Exception {
  KirimanDitolak(this.pesan);
  final String pesan;
}

class Isian {
  Isian({required this.jenis, required this.col, required this.id, required this.data, required this.judul, this.ket = '', this.awal, this.ikut = const [], this.status = StatusIsian.menunggu, this.pesan = ''});
  Isian.dari(Map m)
      : jenis = '${m['jenis']}',
        col = '${m['col']}',
        id = '${m['id']}',
        data = (m['data'] as Map).cast<String, dynamic>(),
        judul = '${m['judul']}',
        ket = '${m['ket'] ?? ''}',
        awal = (m['awal'] as Map?)?.cast<String, dynamic>(),
        ikut = [for (final x in (m['ikut'] as List?) ?? const []) (x as Map).cast<String, dynamic>()],
        status = StatusIsian.values.asNameMap()['${m['status']}'] ?? StatusIsian.menunggu,
        pesan = '${m['pesan'] ?? ''}';

  /// 'absen' atau 'setoran'.
  final String jenis;
  final String col, id;
  final Map<String, dynamic> data;
  final String judul, ket;

  /// Hafalan awal santri saat diisi, untuk memeriksa ulang posisinya.
  final Map<String, dynamic>? awal;

  /// Dokumen lain yang harus tersimpan bersama (catatan riwayat): {col, id, data}.
  final List<Map<String, dynamic>> ikut;
  StatusIsian status;
  String pesan;

  int get ts => (data['ts'] as num?)?.toInt() ?? 0;
  Map<String, dynamic> toJson() => {'jenis': jenis, 'col': col, 'id': id, 'data': data, 'judul': judul, 'ket': ket, 'awal': awal, 'ikut': ikut, 'status': status.name, 'pesan': pesan};
}

abstract final class Antrean {
  static List<Isian> _isi = [];
  static List<Isian> get isi => List.unmodifiable(_isi);
  static final berubah = ValueNotifier(0);

  /// Banyaknya isian yang baru terkirim sesudah sempat menunggu, untuk pemberitahuan singkat.
  static final terkirim = ValueNotifier(0);

  /// Mengirim satu isian. null = tersimpan; teks = alasan bentrok; galat = belum sampai.
  static Future<String?> Function(Isian)? _kirim;
  static File? _f;
  static int _ke = 0;
  static Future<void> _urut = Future.value();

  /// Paling lama orang menunggu di layar sebelum diberi tahu isiannya masuk antrean.
  @visibleForTesting
  static Duration sabar = const Duration(seconds: 6);

  @visibleForTesting
  static Directory? folderUji;
  static Future<Directory> _akar() async => Directory('${(folderUji ?? await getApplicationSupportDirectory()).path}/antrean');

  static int get menunggu => _isi.where((x) => x.status == StatusIsian.menunggu).length;
  static int get perluDicek => _isi.length - menunggu;

  static Future<void> buka(String akun, Future<String?> Function(Isian) kirim) async {
    final f = File('${(await _akar()).path}/${Simpanan.sidikAkun(akun)}.json');
    _kirim = kirim;
    if (_f?.path == f.path) return;
    _ke++;
    _urut = Future.value();
    f.parent.createSync(recursive: true);
    _f = f;
    _isi = [];
    if (f.existsSync()) {
      try {
        _isi = [for (final x in jsonDecode(f.readAsStringSync()) as List) Isian.dari(x as Map)];
      } catch (e) {
        debugPrint('antrean: $e');
        f.renameSync('${f.path}.rusak-${DateTime.now().millisecondsSinceEpoch}');
      }
    }
    berubah.value++;
  }

  static void _tulis() {
    final f = _f!;
    File('${f.path}.sedang')
      ..writeAsStringSync(jsonEncode(_isi), flush: true)
      ..renameSync(f.path);
  }

  /// Menyimpan [x] ke HP lalu mencoba mengirimnya. Isian yang sama (nomor sama) mengganti yang lama, bukan menambah.
  /// Galat hanya bila HP tidak bisa menulis sama sekali.
  static Future<HasilKirim> tambah(Isian x) async {
    if (_f == null) throw StateError('akun sudah ditutup');
    final lama = _isi;
    _isi = [for (final y in _isi) if (y.col != x.col || y.id != x.id) y, x];
    try {
      _tulis(); // langsung, tidak menunggu kiriman lain yang sedang berjalan
    } catch (_) {
      _isi = lama;
      rethrow;
    }
    if (Sambungan.putus.value) {
      berubah.value++;
      unawaited(Sambungan.coba());
      return HasilKirim.antre;
    }
    await kirimSemua(langsung: x).timeout(sabar, onTimeout: () {});
    berubah.value++;
    if (!_isi.contains(x)) return HasilKirim.terkirim;
    return switch (x.status) { StatusIsian.menunggu => HasilKirim.antre, StatusIsian.bentrok => HasilKirim.bentrok, StatusIsian.ditolak => HasilKirim.ditolak };
  }

  /// Mengirim yang menunggu, berurutan dari yang paling dulu diisi. Berhenti pada kegagalan sinyal pertama.
  static Future<void> kirimSemua({Isian? langsung}) {
    final ke = _ke;
    return _urut = _urut.then((_) async {
      if (ke != _ke) return;
      var n = 0;
      for (final x in [..._isi]) {
        if (x.status != StatusIsian.menunggu) continue;
        final f = _kirim;
        if (f == null) break;
        try {
          final alasan = await f(x);
          if (ke != _ke) return;
          if (alasan == null) {
            _isi = [for (final y in _isi) if (!identical(y, x)) y];
            if (!identical(x, langsung)) n++;
          } else {
            x
              ..status = StatusIsian.bentrok
              ..pesan = alasan;
          }
        } on KirimanDitolak catch (e) {
          if (ke != _ke) return;
          x
            ..status = StatusIsian.ditolak
            ..pesan = e.pesan;
        } catch (e) {
          debugPrint('antrean ${x.col}: $e');
          if (ke != _ke) return;
          Sambungan.gagal();
          break;
        }
        _tulis();
        Sambungan.berhasil();
        berubah.value++;
      }
      if (n > 0) terkirim.value += n;
    });
  }

  static void buang(Isian x) {
    _isi = [for (final y in _isi) if (!identical(y, x)) y];
    _tulis();
    berubah.value++;
  }

  /// Isian yang baru saja ditolak di depan orangnya: ia sudah diberi tahu, jadi tidak perlu tinggal di daftar.
  static void buangNomor(String id) {
    for (final x in _isi.where((x) => x.id == id).toList()) {
      buang(x);
    }
  }

  static Future<void> cobaLagi(Isian x) async {
    x
      ..status = StatusIsian.menunggu
      ..pesan = '';
    _tulis();
    berubah.value++;
    if (await Sambungan.coba()) await kirimSemua();
  }

  /// Isian yang menunggu ikut tampil di layar; ditandai '_antre' supaya tidak dikira sudah di server.
  static Map<String, Map<String, dynamic>> tempel(String col, Map<String, Map<String, dynamic>> isi, [bool Function(Map<String, dynamic>)? cocok]) {
    final l = [for (final x in _isi) if (x.col == col && x.status == StatusIsian.menunggu && (cocok == null || cocok(x.data))) x];
    if (l.isEmpty) return isi;
    return {...isi, for (final x in l) if (!isi.containsKey(x.id)) x.id: {...x.data, 'id': x.id, '_antre': true}};
  }

  static Future<void> tutup() async {
    _ke++;
    _kirim = null;
    _urut = Future.value(); // kiriman yang sedang berjalan tidak ditunggu; hasilnya diabaikan
    _f = null;
    _isi = [];
    berubah.value++;
  }

  /// Keluar akun: antrean akun ini di HP dihapus.
  static Future<void> hapusSemua() async {
    final f = _f;
    await tutup();
    final a = await _akar();
    if (f != null) {
      if (f.existsSync()) f.deleteSync();
    } else if (a.existsSync()) {
      await a.delete(recursive: true);
    }
  }
}
