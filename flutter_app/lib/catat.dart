// Catatan otomatis aplikasi untuk Admin: pemakaian (mk_hadir, mk_pakai), HP yang masuk (mk_perangkat), dan kesalahan aplikasi
// (mk_galat). Bentuk datanya sama dengan src/pakai.js, src/perangkat.js, dan src/galat.js di web, jadi terbaca di kedua tempat.
// Tidak pernah berisi data santri, dan tidak pernah menahan layar: bila gagal, dicoba lagi nanti.
import 'dart:async';
import 'dart:io';
import 'dart:math';

import 'package:flutter/foundation.dart';
import 'package:flutter/gestures.dart';
import 'package:flutter/widgets.dart';

import 'data.dart';
import 'data_web.dart' show bantuanLayar;
import 'hp.dart';
import 'layar_akun.dart' show versiHp;
import 'logika.dart' show sidik;

typedef Siapa = ({String pelaku, String jenis, String uid});

/// Menjumlahkan angka di dalam peta bertingkat: {h: {30: {b: 1}}} + {h: {30: {d: 20}}}.
Map<String, Object?> jumlahPeta(Map<String, Object?> a, Map<String, Object?> b) => {
      ...a,
      for (final e in b.entries)
        e.key: e.value is num ? ((a[e.key] as num?) ?? 0) + (e.value as num) : jumlahPeta(((a[e.key] as Map?) ?? const {}).cast<String, Object?>(), (e.value as Map).cast<String, Object?>()),
    };

abstract final class Catat {
  static const _antre = 'mq:pakai-antre', _denyut = 5 * 60000, _diam = 5 * 60000, _kirim = 15 * 60000, _bukaLagi = 30 * 60000;
  static Timer? _jam;
  static bool _hidup = true, _on = false, _ditolak = false, _sibuk = false;
  static int _sentuh = 0, _tikAkhir = 0, _terlihat = 0, _hadirTs = 0, _sejak = 0, _kirimTs = 0;
  static String _akun = '';
  static final _layar = <String>[];

  static int get _kini => DateTime.now().millisecondsSinceEpoch;
  static String get _tgl => DateTime.now().toUtc().add(const Duration(hours: 7)).toIso8601String().substring(0, 10);
  static String get layarKini => _layar.lastOrNull ?? '';

  /// Dipanggil sekali saat aplikasi dibuka.
  static void mulai() {
    if (_jam != null) return;
    _sentuh = _kini;
    GestureBinding.instance.pointerRouter.addGlobalRoute((_) => _sentuh = _kini);
    Timer(const Duration(seconds: 5), _tik);
    _jam = Timer.periodic(const Duration(seconds: 20), (_) => _tik());
  }

  static Siapa? siapa() {
    final a = Data.aktif, uid = Data.uid;
    if (uid.isEmpty) return null;
    if (a == null) return (pelaku: 't_$uid', jenis: 'tamu', uid: uid);
    return (pelaku: a.id, jenis: a.wali ? 'wali' : 'staff', uid: uid);
  }

  static void _tambah(Map<String, Object?> isi) {
    final s = siapa();
    if (s == null || _jam == null) return;
    final bln = _tgl.substring(0, 7), id = '${s.pelaku}_$bln', l = Hp.peta(_antre), o = (l[id] as Map?)?.cast<String, Object?>();
    l[id] = {'pelaku': s.pelaku, 'jenis': s.jenis, 'bln': bln, 'isi': jumlahPeta(((o?['isi'] as Map?) ?? const {}).cast<String, Object?>(), isi)};
    unawaited(Hp.tulis(_antre, l));
  }

  /// Layar berkunci [bantuanLayar] dibuka: dihitung sebagai menu, dan menjadi keterangan bila ada kesalahan.
  static void menu(String kunci) {
    _layar.add(kunci);
    if (bantuanLayar.containsKey(kunci)) _tambah({'mn': {kunci: 1}});
  }

  static void tutupMenu(String kunci) {
    final i = _layar.lastIndexOf(kunci);
    if (i >= 0) _layar.removeAt(i);
  }

  static void tanya() => _tambah({'tanya': 1});
  static void ai(String model, int masuk, int keluar) => masuk + keluar == 0 ? null : _tambah({'ai': {model: {'n': 1, 'i': masuk, 'o': keluar}}});

  static bool _tolakan(Object e) => '$e'.contains('permission-denied');

  static Future<void> _kirimPakai() async {
    final s = siapa();
    if (s == null || _ditolak || _sibuk) return;
    _sibuk = true;
    _kirimTs = _kini;
    try {
      for (final e in Hp.peta(_antre).entries.toList()) {
        final o = (e.value as Map).cast<String, Object?>();
        if (o['pelaku'] != s.pelaku) {
          if ('${o['bln']}'.compareTo(_tgl.substring(0, 7)) < 0) await Hp.tulis(_antre, Hp.peta(_antre)..remove(e.key));
          continue; // milik akun lain di HP ini: menunggu akun itu dibuka lagi
        }
        final isi = ((o['isi'] as Map?) ?? const {}).cast<String, Object?>();
        await Hp.tulis(_antre, Hp.peta(_antre)..remove(e.key));
        try {
          await Data.tambahAngka('pakai', e.key, {'pelaku': o['pelaku'], 'jenis': o['jenis'], 'bln': o['bln'], 'ts': _kini}, isi);
        } catch (x) {
          _ditolak = _tolakan(x);
          final l = Hp.peta(_antre), baru = (l[e.key] as Map?)?.cast<String, Object?>(); // dikembalikan bersama angka yang masuk selama mengirim
          l[e.key] = {...o, 'isi': jumlahPeta(isi, ((baru?['isi'] as Map?) ?? const {}).cast<String, Object?>())};
          await Hp.tulis(_antre, l);
        }
      }
    } finally {
      _sibuk = false;
    }
  }

  static Future<void> _hadir(bool nyala) async {
    final s = siapa();
    if (s == null || _ditolak) return;
    final t = _kini;
    if (nyala && !_on) _sejak = t;
    _on = nyala;
    _hadirTs = t;
    try {
      await Data.tulisLangsung('hadir', s.uid, {'pelaku': s.jenis == 'tamu' ? '' : s.pelaku, 'jenis': s.jenis, 'on': nyala, 'sejak': _sejak, 'ts': t, 'versi': versiHp});
    } catch (e) {
      _ditolak = _tolakan(e);
    }
  }

  static void _berhenti() {
    _terlihat = _kini;
    if (_on) unawaited(_hadir(false));
    _tikAkhir = 0;
    if (_kini - _kirimTs > 3 * 60000) unawaited(_kirimPakai());
  }

  static void _tik() {
    final t = _kini, s = siapa();
    if (!_hidup || s == null) {
      _tikAkhir = 0;
      return;
    }
    if (s.pelaku != _akun) {
      _akun = s.pelaku;
      _on = false;
      _ditolak = false;
      _terlihat = _tikAkhir = _kirimTs = 0;
      unawaited(_perangkat(s));
    }
    if (t - _sentuh > _diam) {
      if (_tikAkhir > 0) _berhenti();
      return;
    }
    final hari = _tgl.substring(8);
    if (_tikAkhir == 0) {
      if (t - _terlihat > _bukaLagi) _tambah({'h': {hari: {'b': 1}}});
    } else {
      _tambah({'h': {hari: {'d': min(90, ((t - _tikAkhir) / 1000).round())}}});
    }
    _tikAkhir = _terlihat = t;
    if (!_on || t - _hadirTs >= _denyut) unawaited(_hadir(true));
    if (_kirimTs == 0 || t - _kirimTs >= _kirim) unawaited(_kirimPakai());
  }

  static void latar() {
    _hidup = false;
    if (_jam != null) _berhenti();
  }

  static void tampil() {
    _hidup = true;
    if (_jam == null) return;
    _sentuh = _kini;
    Timer(const Duration(milliseconds: 800), _tik);
  }

  // ---------- HP yang masuk ----------
  static const _kunciHp = 'mq:perangkat-catat';
  static Future<void> _perangkat(Siapa s) async {
    final tanda = '${s.pelaku}|$_tgl|$versiHp';
    if (s.jenis == 'tamu' || Hp.teks(_kunciHp) == tanda) return;
    try {
      await Data.tulisLangsung('perangkat', s.uid, {'pelaku': s.pelaku, 'hp': await namaHp(), 'versi': versiHp, 'ts': _kini});
      await Hp.tulis(_kunciHp, tanda);
    } catch (e) {
      debugPrint('perangkat: $e');
    }
  }

  static String? _nama;

  /// "Android 16 · Samsung SM-S731B · Aplikasi HP"
  static Future<String> namaHp() async {
    if (_nama != null) return _nama!;
    var n = Platform.isIOS ? 'iOS · iPhone' : 'Android';
    if (Platform.isAndroid) {
      try {
        Future<String> isi(String k) async => '${(await Process.run('getprop', [k])).stdout}'.trim();
        final v = await isi('ro.build.version.release'), m = await isi('ro.product.manufacturer'), t = await isi('ro.product.model');
        n = 'Android $v · ${t.toLowerCase().startsWith(m.toLowerCase()) || m.isEmpty ? t : '${m[0].toUpperCase()}${m.substring(1)} $t'}';
      } catch (e) {
        debugPrint('nama hp: $e');
      }
    }
    final p = '$n · Aplikasi HP';
    return _nama = p.length > 80 ? p.substring(0, 80) : p;
  }

  /// Sebelum keluar akun, selagi sesinya masih berlaku. Dibatasi waktu supaya keluar akun tetap cepat.
  static Future<void> tutup() async {
    final s = siapa();
    _akun = '';
    if (_jam == null || s == null || s.jenis == 'tamu') return;
    await Hp.tulis(_kunciHp, null);
    await Future.wait([_kirimPakai(), if (_on) _hadir(false), Data.tulisLangsung('perangkat', s.uid, null)])
        .timeout(const Duration(seconds: 3))
        .then<void>((_) {}, onError: (Object e) => debugPrint('tutup catatan: $e'));
    _on = false;
  }

  // ---------- kesalahan aplikasi ----------
  static final _baru = <String, int>{}, _hitung = <String, int>{};
  // bukan kesalahan aplikasi: jaringan putus, dibatalkan, atau ditolak karena sesi sudah berakhir
  static final _abai = RegExp(r'SocketException|HttpException|ClientException|HandshakeException|TimeoutException|Failed host|network|unavailable|permission-denied|connection|cancel|abort|interrupted|deadline', caseSensitive: false);

  /// Isi catatan kesalahan, atau null bila bukan kesalahan aplikasi. Hanya baris pertama pesannya, dan isi yang sedang dibaca
  /// (FormatException) tidak ikut, supaya tidak ada data pondok yang terbawa.
  @visibleForTesting
  static ({String sig, String pesan, String lokasi, String stack})? ringkasGalat(Object e, StackTrace? st) {
    var p = e is FormatException ? 'FormatException: ${e.message}' : '$e'.split('\n').first;
    p = p.replaceAll(RegExp(r'\s+'), ' ').trim();
    if (p.isEmpty || _abai.hasMatch('${e.runtimeType} $p')) return null;
    if (p.length > 300) p = p.substring(0, 300);
    final baris = '${st ?? ''}'.split('\n'), kode = [for (final b in baris) if (b.startsWith('#') || b.startsWith('    #')) b.trim()];
    String alamat(String b) => b.replaceFirst(RegExp(r'^#\d+\s+'), '').replaceFirst(RegExp(r'^abs [0-9a-f]+ '), '');
    final letak = kode.isEmpty ? '' : alamat(kode.firstWhere((b) => b.contains('package:muawanahqu'), orElse: () => kode.first));
    final s = [for (final b in baris) if (b.startsWith('build_id') || b.startsWith('isolate_dso_base')) b, ...kode].join('\n');
    return (sig: sidik('$p|$letak').substring(0, 12), pesan: p, lokasi: letak.length > 160 ? letak.substring(0, 160) : letak, stack: s.length > 2000 ? s.substring(0, 2000) : s);
  }

  static Future<void> galat(Object e, StackTrace? st) async {
    try {
      final g = ringkasGalat(e, st), uid = Data.uid, t = _kini;
      if (g == null || uid.isEmpty || t - (_baru[g.sig] ?? 0) < 600000) return;
      _baru[g.sig] = t;
      final j = Hp.peta('mq:galat-jatah'), n = j['h'] == _tgl ? (j['n'] as num).toInt() : 0;
      if (n >= 30) return;
      await Hp.tulis('mq:galat-jatah', {'h': _tgl, 'n': n + 1});
      final id = '${g.sig}_hp${uid.substring(0, min(12, uid.length))}', k = _hitung[id] = (_hitung[id] ?? 0) + 1, a = Data.aktif, l = layarKini;
      await Data.tulisLangsung('galat', id, {
        'pesan': g.pesan, 'lokasi': g.lokasi, 'stack': g.stack, 'layar': l.length > 60 ? l.substring(0, 60) : l, 'versi': versiHp, //
        'jenis': a == null ? 'tamu' : a.wali ? 'wali' : 'staff', 'akun': a?.id ?? '', 'hp': await namaHp(), 'n': k, 'pertama': t, 'ts': t,
      });
    } catch (x) {
      debugPrint('catat galat: $x');
    }
  }

  /// Hanya di aplikasi yang dibagikan; saat menguji, kesalahan tetap menggagalkan ujinya.
  static void pasangGalat() {
    if (!kReleaseMode) return;
    final lama = FlutterError.onError;
    FlutterError.onError = (d) {
      lama?.call(d);
      if (!d.silent) unawaited(galat(d.exception, d.stack));
    };
    PlatformDispatcher.instance.onError = (e, st) {
      unawaited(galat(e, st));
      return false;
    };
  }
}

/// Penanda tanpa rupa di kepala layar: mencatat menu mana yang dibuka.
class TandaMenu extends StatefulWidget {
  const TandaMenu(this.kunci, {super.key});
  final String kunci;

  @override
  State<TandaMenu> createState() => _TandaMenuState();
}

class _TandaMenuState extends State<TandaMenu> {
  @override
  void initState() {
    super.initState();
    Catat.menu(widget.kunci);
  }

  @override
  void dispose() {
    Catat.tutupMenu(widget.kunci);
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => const SizedBox.shrink();
}
