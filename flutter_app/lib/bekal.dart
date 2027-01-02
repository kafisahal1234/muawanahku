// Bekal luring: semua isi (Al-Qur'an, terjemah, tafsir, dzikir, kitab, tanya jawab, tajwid, gambar, dan suara Games) diunduh sendiri di
// belakang layar supaya menu yang belum pernah dibuka pun jalan tanpa internet. Murottal tidak ikut: diunduh sendiri oleh pengguna.
// Satu berkas pada satu waktu, isinya dicocokkan dengan sidiknya, dan yang sudah ada tidak diunduh lagi. Daftarnya dibuat uji/bekal.mjs.
import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:crypto/crypto.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/gestures.dart';

import 'berkas.dart';
import 'hp.dart';

/// [selesai] dan [total] dalam byte; total 0 = daftarnya belum terbaca. [penuh]: ruang HP habis.
typedef StatusBekal = ({int selesai, int total, bool jalan, bool jeda, bool penuh});

abstract final class Bekal {
  static const _kunci = 'mq:bekal', _kunciJeda = 'mq:bekal-jeda', _daftar = 'bekal.json';
  static final status = ValueNotifier<StatusBekal>((selesai: 0, total: 0, jalan: false, jeda: false, penuh: false));
  static bool get lengkap => status.value.total > 0 && status.value.selesai >= status.value.total;

  static Timer? _jam;
  static int _gagal = 0;
  static bool _sedang = false, _latar = false, _penuh = false;
  static DateTime? _dicek; // terakhir semua isi cocok dengan daftar server

  @visibleForTesting
  static Future<void> Function(String nama, File ke)? sumberUji;
  @visibleForTesting
  static Duration sela = const Duration(milliseconds: 250);

  static bool _dipantau = false;
  static DateTime? _sentuh; // terakhir layar disentuh

  /// Unduhan menunggu layar tidak disentuh 3 detik (paling lama 1 menit), supaya gulir dan ketukan tetap lancar.
  static Future<void> _tenang() async {
    for (var n = 0; n < 120 && !_latar; n++) {
      final t = _sentuh;
      if (t == null || DateTime.now().difference(t).inSeconds >= 3) return;
      await Future<void>.delayed(const Duration(milliseconds: 500));
    }
  }

  static bool get _jeda => Hp.teks(_kunciJeda) == '1';

  /// Dipanggil saat aplikasi terbuka. Layar pertama didahulukan, unduhannya menyusul.
  static void mulai([Duration tunda = const Duration(seconds: 8)]) {
    if (Berkas.uji && sumberUji == null) return;
    if (!_dipantau) {
      _dipantau = true;
      GestureBinding.instance.pointerRouter.addGlobalRoute((_) => _sentuh = DateTime.now());
    }
    _latar = false;
    if (_sedang || (_dicek != null && DateTime.now().difference(_dicek!).inHours < 12)) return;
    _jam?.cancel();
    _jam = Timer(tunda, jalan);
  }

  /// Aplikasi ditinggalkan: berhenti sesudah berkas yang sedang diunduh.
  static void istirahat() {
    _latar = true;
    _jam?.cancel();
  }

  /// Pengguna mengosongkan isi di Penyimpanan HP: jangan diunduh lagi sampai ia memintanya.
  static Future<void> kosongkan() async {
    await Hp.siap();
    await Hp.tulis(_kunciJeda, '1');
    await Hp.tulis(_kunci, null);
    _dicek = null;
    await Berkas.kosongkan();
    _kabar(0, 0, false);
  }

  static Future<void> lanjutkan() async {
    await Hp.siap();
    await Hp.tulis(_kunciJeda, null);
    _penuh = _latar = false;
    _gagal = 0;
    unawaited(jalan());
  }

  static void _kabar(int selesai, int total, bool jalan) => status.value = (selesai: selesai, total: total, jalan: jalan, jeda: _jeda, penuh: _penuh);

  static Future<void> _unduh(String nama, File ke) => sumberUji?.call(nama, ke) ?? Berkas.unduh(Berkas.alamatHp(nama), ke);

  static Future<void> jalan() async {
    if (_sedang || _latar || _penuh) return;
    _sedang = true;
    _jam?.cancel();
    try {
      await Hp.siap();
      if (_jeda) return _kabar(0, 0, false);
      final d = await Berkas.folder('bekal');
      final daftar = await _bacaDaftar(d);
      final punya = Hp.peta(_kunci), total = daftar.fold(0, (n, x) => n + x.byte);
      var selesai = 0;
      final antre = <_Isi>[];
      for (final x in daftar) {
        if (punya[x.nama] == x.sidik && await _masihAda(x.nama)) {
          selesai += x.byte;
        } else {
          antre.add(x);
        }
      }
      _kabar(selesai, total, antre.isNotEmpty);
      for (final x in antre) {
        await _tenang();
        if (_latar || _jeda) return _kabar(selesai, total, false);
        await _satu(x, d);
        if (_jeda) return; // dikosongkan selagi mengunduh
        await Hp.tulis(_kunci, {...Hp.peta(_kunci), x.nama: x.sidik});
        _kabar(selesai += x.byte, total, true);
        _gagal = 0;
        await Future<void>.delayed(sela); // memberi giliran ke layar
      }
      _dicek = DateTime.now();
      _kabar(selesai, total, false);
    } catch (e) {
      debugPrint('bekal: $e');
      _penuh = e is FileSystemException && e.osError?.errorCode == 28;
      _kabar(status.value.selesai, status.value.total, false);
      // sinyal putus: dicoba lagi 1, 2, 4, lalu tiap 15 menit; berkas yang sudah selesai tidak diulang
      if (!_penuh && !_latar) _jam = Timer(Duration(minutes: _gagal > 3 ? 15 : 1 << _gagal), jalan);
      _gagal++;
    } finally {
      _sedang = false;
    }
  }

  /// Daftar terbaru dari server.
  static Future<List<_Isi>> _bacaDaftar(Directory d) async {
    final f = File('${d.path}/$_daftar');
    await _unduh('$_daftar.gz', f);
    final m = jsonDecode(utf8.decode(gzip.decode(await f.readAsBytes()))) as Map;
    if (m['v'] != 1) return const []; // bentuk baru untuk aplikasi yang lebih baru
    return [for (final x in m['isi'] as List) _Isi('${(x as List)[0]}', (x[1] as num).toInt(), '${x[2]}')];
  }

  static bool _paket(String nama) => nama.startsWith('bekal-');
  static Future<File> _tempat(String nama) async => File('${(await Berkas.folder()).path}/hp_${nama.replaceAll(RegExp(r'\.(json\.gz|bin)$'), '')}');

  static Future<bool> _masihAda(String nama) async => _paket(nama) || (await _tempat(nama)).existsSync();

  static Future<void> _satu(_Isi x, Directory d) async {
    final paket = _paket(x.nama), ke = await _tempat(x.nama);
    // sudah terunduh saat menunya dibuka: cukup dicocokkan
    if (!paket && ke.existsSync() && ke.lengthSync() == x.byte && await compute(_sidik, ke.path) == x.sidik) return;
    final f = File('${d.path}/${x.nama}');
    try {
      await _unduh(x.nama, f);
      if (await compute(_sidik, f.path) != x.sidik) throw FormatException('isi berubah: ${x.nama}'); // sedang diganti di server: dicoba lagi nanti
      if (paket) {
        await compute(_bongkar, (f.path, {for (final n in const ['isi', 'gambar', 'suara-kuis']) n: (await Berkas.folder(n)).path}));
      } else {
        await f.rename(ke.path);
        await Hp.tulis('berkas:hp/${ke.uri.pathSegments.last.substring(3)}', null); // umurnya kini mengikuti daftar
      }
    } finally {
      if (f.existsSync()) f.deleteSync();
    }
  }

  static Future<String> _sidik(String jalan) async => (await sha256.bind(File(jalan).openRead()).first).toString().substring(0, 32);

  static void _bongkar((String, Map<String, String>) x) {
    final f = File(x.$1).openSync();
    try {
      final k = f.readSync(8);
      if (latin1.decode(k.sublist(0, 4)) != 'MQP1') throw const FormatException('bukan paket');
      final daftar = jsonDecode(utf8.decode(gzip.decode(f.readSync(ByteData.sublistView(k).getUint32(4, Endian.little))))) as List;
      for (final d in daftar) {
        final [String folder, String nama, int n] = d as List;
        final dir = x.$2[folder], isi = f.readSync(n);
        if (dir == null || nama.contains('/') || isi.length != n) throw FormatException('paket rusak: $nama');
        final ke = File('$dir/$nama');
        if (ke.existsSync() && ke.lengthSync() == n) {
          final lama = ke.readAsBytesSync();
          if (listEquals(lama, isi)) continue;
        }
        File('$dir/$nama.baru')
          ..writeAsBytesSync(isi)
          ..renameSync(ke.path);
      }
    } finally {
      f.closeSync();
    }
  }

  @visibleForTesting
  static void ulangUji() {
    _jam?.cancel();
    _gagal = 0;
    _sedang = _latar = _penuh = false;
    _dicek = null;
    _kabar(0, 0, false);
  }
}

class _Isi {
  const _Isi(this.nama, this.byte, this.sidik);
  final String nama, sidik;
  final int byte;
}
