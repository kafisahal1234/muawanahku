// Isi berat (Al-Qur'an, tafsir, kitab, dzikir) tidak ikut di dalam aplikasi. Semuanya diunduh sendiri di belakang layar (bekal.dart);
// yang menunya dibuka lebih dulu daripada unduhannya diambil langsung di sini. Sesudah itu dibaca dari HP.
import 'dart:convert';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:path_provider/path_provider.dart';

import 'hp.dart';

class GagalMuat implements Exception {
  const GagalMuat(this.pesan);
  final String pesan;
  @override
  String toString() => pesan;
}

abstract final class Berkas {
  static const _asal = 'https://login.muawanahqu.com/';

  /// Isi yang disusun khusus untuk aplikasi HP (kitab, pelajaran): satu berkas kecil per kitab, dimampatkan.
  static const _asalHp = String.fromEnvironment('ASAL_HP', defaultValue: 'https://github.com/kafisahal1234/muawanahku/releases/download/flutter-uji/');
  static Uri alamatHp(String nama) => Uri.parse('$_asalHp$nama');
  static Uri _uri(String alamat) => Uri.parse(alamat.startsWith('hp/') ? '$_asalHp${alamat.substring(3)}.${alamat.startsWith('hp/buku-') ? 'bin' : 'json.gz'}' : '$_asal$alamat');
  static const pesanGagal = 'Isi ini belum bisa dimuat. Periksa internet lalu coba lagi. Isinya terunduh sendiri saat ada internet, lalu bisa dibaca kapan saja.';

  /// Dipakai uji: membaca isi dari folder repo, bukan dari internet.
  @visibleForTesting
  static Future<List<int>> Function(String alamat)? sumberUji;

  static final _json = <String, Object?>{};
  static final _jalan = <String, Future<Object?>>{};
  static Directory? _folder;

  @visibleForTesting
  static set folderUji(Directory? d) => _folder = d;

  static Future<Directory> folder([String anak = 'isi']) async {
    _folder ??= await getApplicationSupportDirectory();
    final d = Directory('${_folder!.path}/$anak');
    if (!d.existsSync()) d.createSync(recursive: true);
    return d;
  }

  static bool get uji => sumberUji != null;

  static Future<File> _file(String alamat) async => File('${(await folder()).path}/${alamat.replaceAll('/', '_')}');

  static Future<bool> ada(String alamat) async => _json.containsKey(alamat) || (sumberUji == null && (await _file(alamat)).existsSync());

  /// Isi berkas JSON. Yang sudah pernah dibuka langsung dari HP.
  static Future<T> json<T>(String alamat) async {
    if (_json.containsKey(alamat)) {
      final x = _json.remove(alamat); // yang baru dipakai pindah ke urutan terakhir
      return (_json[alamat] = x) as T;
    }
    final f = _jalan[alamat] ??= _muat(alamat);
    try {
      final x = _json[alamat] = (await f) as T;
      _ringkas(alamat);
      return x;
    } finally {
      _jalan.remove(alamat);
    }
  }

  /// Isi yang datang sepotong-sepotong (tafsir per surah, jawaban fiqih per bab) tidak ditumpuk di memori: hanya yang terakhir dibuka.
  static const _paling = {'tafsir/': 8, 'hp/jawab-': 4};
  static void _ringkas(String alamat) {
    for (final MapEntry(:key, :value) in _paling.entries) {
      if (!alamat.startsWith(key)) continue;
      final l = [for (final k in _json.keys) if (k.startsWith(key)) k];
      l.take(l.length > value ? l.length - value : 0).forEach(_json.remove);
    }
  }

  /// Membaca isi lalu menyusunnya dengan [susun] di belakang layar. Hasilnya tidak disimpan di sini.
  static Future<R> olah<R>(String alamat, R Function(Object? isi) susun) async => await _muat(alamat, susun) as R;

  /// Hitungan berat di belakang layar (di uji langsung dijalankan, karena uji layar tidak menunggu proses lain).
  static Future<R> belakang<M, R>(R Function(M) kerja, M isi) async => uji ? kerja(isi) : compute(kerja, isi);

  /// Gambar dari situs, diunduh sekali saat pertama tampil lalu dibaca dari HP.
  static Future<File> gambar(String alamat) {
    final f = _gbr[alamat] ??= () async {
      final f = File('${(await folder('gambar')).path}/${alamat.replaceAll('/', '_')}');
      if (!f.existsSync()) await unduh(Uri.parse('$_asal$alamat'), f);
      return f;
    }();
    f.catchError((Object _) {
      _gbr.remove(alamat);
      return File('');
    });
    return f;
  }

  static final _gbr = <String, Future<File>>{};

  /// Halaman kode web (lembar cetak, pembaca PDF): diunduh sekali, dibuka ke folder yang sama, lalu dipakai dari HP. Hasilnya nama folder itu.
  static Future<String> pasang(List<String> paket) async {
    final d = await folder('cetak');
    for (final nama in paket) {
      final x = await json<Map<String, dynamic>>('hp/$nama'), tanda = File('${d.path}/$nama.versi');
      lupakan('hp/$nama');
      if (tanda.existsSync() && tanda.readAsStringSync() == x['v']) continue;
      for (final MapEntry(:key, :value) in (x['berkas'] as Map).entries) {
        await File('${d.path}/$key').writeAsString('$value');
      }
      await tanda.writeAsString('${x['v']}');
    }
    return d.path;
  }

  /// Isi yang sudah ada di memori, untuk dipakai langsung saat menggambar layar.
  static T? siap<T>(String alamat) => _json[alamat] as T?;

  static void lupakan(String alamat) => _json.remove(alamat);

  static Future<Object?> _muat(String alamat, [Object? Function(Object?)? susun]) async {
    final uji = sumberUji;
    if (uji != null) return susun == null ? _uraiBita(await uji(alamat)) : susun(_uraiBita(await uji(alamat)));
    final f = await _file(alamat);
    if (f.existsSync()) {
      try {
        final isi = await compute(_uraiSusun, (f.path, susun));
        _perbarui(alamat, f);
        return isi;
      } catch (_) {
        await f.delete().catchError((_) => f);
      }
    }
    try {
      await unduh(_uri(alamat), f);
      await Hp.tulis('berkas:$alamat', DateTime.now().toIso8601String());
      return await compute(_uraiSusun, (f.path, susun));
    } catch (e) {
      debugPrint('berkas $alamat: $e');
      if (f.existsSync()) f.deleteSync();
      throw const GagalMuat(pesanGagal);
    }
  }

  /// Ruang yang dipakai isi yang sudah terunduh (di luar suara murottal).
  static Future<int> besar() async {
    var n = 0;
    if (sumberUji != null) return n;
    for (final x in _isiHp) {
      await for (final f in (await folder(x)).list()) {
        if (f is File) n += await f.length();
      }
    }
    return n;
  }

  static const _isiHp = ['isi', 'gambar', 'suara-kuis'];

  static Future<void> kosongkan() async {
    if (sumberUji != null) return;
    for (final x in _isiHp) {
      await for (final f in (await folder(x)).list()) {
        if (f is File) await f.delete();
      }
    }
    _json.clear();
    _gbr.clear();
  }

  /// Menghapus isi tersimpan yang namanya berawalan [awal] (bentuk lama yang tidak dipakai lagi).
  static Future<void> buang(String awal) async {
    if (uji) return;
    try {
      for (final f in (await folder()).listSync().whereType<File>()) {
        if (f.uri.pathSegments.last.startsWith(awal)) f.deleteSync();
      }
    } catch (_) {/* dicoba lagi saat dibuka berikutnya */}
  }

  /// Isi yang belum dipegang [Bekal] diperiksa paling sering sekali sepekan; yang baru dipakai saat dibuka berikutnya.
  static Future<void> _perbarui(String alamat, File f) async {
    final kunci = 'berkas:$alamat';
    try {
      await Hp.siap();
      final lama = DateTime.tryParse(Hp.teks(kunci) ?? '');
      if (lama == null) return; // dari unduhan belakang layar, yang memperbaruinya lewat daftar
      if ( DateTime.now().difference(lama).inDays < 7) return;
      final baru = File('${f.path}.baru');
      await unduh(_uri(alamat), baru);
      await compute(_urai, baru.path);
      await baru.rename(f.path);
      await Hp.tulis(kunci, DateTime.now().toIso8601String());
    } catch (_) {/* tanpa internet: isi lama tetap dipakai */}
  }

  static Object? _uraiSusun((String, Object? Function(Object?)?) x) => x.$2 == null ? _urai(x.$1) : x.$2!(_urai(x.$1));
  static Object? _urai(String jalan) => _uraiBita(File(jalan).readAsBytesSync());
  static Object? _uraiBita(List<int> b) {
    if (b.length > 12 && b[0] == 0x4d && b[1] == 0x51 && b[2] == 0x31 && b[3] == 0) {
      final u = b is Uint8List ? b : Uint8List.fromList(b); // berkas kitab: dibuka per halaman oleh Maktabah
      if (ByteData.sublistView(u).getUint32(4, Endian.little) != u.length) throw const FormatException('berkas kitab tidak utuh');
      return u;
    }
    return jsonDecode(utf8.decode(b.length > 2 && b[0] == 0x1f && b[1] == 0x8b ? gzip.decode(b) : b));
  }

  /// Mengunduh satu berkas utuh ke [ke]. Ditulis dulu ke berkas sementara supaya tidak pernah setengah jadi.
  static Future<int> unduh(Uri alamat, File ke) async {
    final klien = HttpClient()..connectionTimeout = const Duration(seconds: 20);
    final sementara = File('${ke.path}.sedang');
    try {
      final j = await (await klien.getUrl(alamat)).close().timeout(const Duration(seconds: 30));
      if (j.statusCode != 200) throw HttpException('status ${j.statusCode}', uri: alamat);
      final tulis = sementara.openWrite();
      await j.timeout(const Duration(seconds: 30)).pipe(tulis);
      final n = await sementara.length();
      if (n == 0) throw HttpException('kosong', uri: alamat);
      await sementara.rename(ke.path);
      return n;
    } finally {
      klien.close(force: true);
      if (sementara.existsSync()) sementara.deleteSync();
    }
  }
}
