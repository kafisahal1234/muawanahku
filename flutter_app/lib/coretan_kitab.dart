// Stabilo, pena, tanda, catatan, dan kemajuan belajar kitab ikut akun: ditulis ke HP dulu, lalu disatukan dengan yang ada di
// mk_coretan/<pelaku>/kitab/<kitab>. Bentuk dan cara menyatukannya sama dengan src/coret_akun.js dan src/coret_gabung.js.
import 'dart:async';
import 'dart:convert';
import 'dart:math' as math;

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:crypto/crypto.dart';
import 'package:flutter/foundation.dart';

import 'data.dart';
import 'hp.dart';

typedef IsiCoret = Map<String, Map<String, Object?>>;

abstract final class Coretan {
  static const bidang = ['stb', 'pena', 'tanda', 'catat', 'belajar'];

  /// Bertambah saat isi dari HP lain masuk.
  static final masuk = ValueNotifier(0);

  static String get pelaku => Data.aktif?.id ?? '';
  static String kunci(String f, String k) => 'mq:mk-$f:$k${pelaku.isEmpty ? '' : '@$pelaku'}';

  static final _geser = <String, List<List>>{};
  static final _jam = <String, Timer>{};
  static final _terakhir = <String, DateTime>{};
  static bool _penuh = false;
  static String _ditolakUntuk = '';
  static bool get _ditolak => pelaku.isNotEmpty && _ditolakUntuk == pelaku;

  static int _tahap(String k) => (_geser[k] ?? const []).fold(0, (t, g) => math.max(t, (g[0] as num).toInt()));

  static void pasangGeser(String k, List<List> l) {
    _geser[k] = l;
    final kini = _tahap(k);
    if (kini == 0) return;
    final ku = 'mq:mk-geser:$k${pelaku.isEmpty ? '' : '@$pelaku'}', dulu = int.tryParse(Hp.teks(ku) ?? '') ?? 0;
    // HP yang sudah pernah menyimpan coretan dengan nomor halaman lama disesuaikan sekali
    if (dulu < kini) {
      for (final f in [...bidang.where((f) => f != 'belajar'), 'dasar']) {
        final o = Hp.peta(kunci(f, k));
        if (o.isEmpty) continue;
        Hp.tulis(kunci(f, k), f == 'dasar' ? {for (final e in o.entries) e.key: geserKunci(l, dulu, (e.value as Map).cast<String, Object?>())} : geserKunci(l, dulu, o));
      }
    }
    if (dulu != kini) Hp.tulis(ku, '$kini');
  }

  /// Menyesuaikan nomor halaman lama dengan halaman yang disisipkan atau dipecah sesudah tahap [sejak].
  static Map<String, Object?> geserKunci(List<List> geser, int sejak, Map<String, Object?> o) {
    var x = o;
    for (final g in geser) {
      if ((g[0] as num) <= sejak) continue;
      final y = <String, Object?>{};
      if (g[1] == 'pecah') {
        final lama = [for (final n in g[2] as List) (n as num).toInt()], baru = [for (final n in g[3] as List) (n as num).toInt()], awal = [0];
        for (final n in lama) {
          awal.add(awal.last + n);
        }
        for (final e in x.entries) {
          final b = e.key.split('-'), i = int.tryParse(b[0]);
          if (i == null || i >= awal.length) {
            y[e.key] = e.value;
            continue;
          }
          final p = awal[i] + (b.length > 1 ? int.parse(b[1]) : 0);
          var h = 0;
          while (h + 1 < baru.length && baru[h + 1] <= p) {
            h++;
          }
          y[b.length > 1 ? [h, p - baru[h], ...b.skip(2)].join('-') : '$h'] = e.value;
        }
      } else if (g[1] == 'peta') {
        // halaman mengikuti cetakan: tiap halaman lama = [halaman baru, letak baru tiap paragrafnya]
        final peta = g[2] as List;
        for (final e in x.entries) {
          final b = e.key.split('-'), i = int.tryParse(b[0]), p = i == null || i >= peta.length ? null : peta[i] as List;
          if (p == null) {
            y[e.key] = e.value;
            continue;
          }
          final j = b.length > 1 ? int.parse(b[1]) : null, l = p[1] as List;
          y[j == null ? '${p[0]}' : [...(j < l.length ? l[j] as List : [p[0], j]), ...b.skip(2)].join('-')] = e.value;
        }
      } else {
        final dari = (g[1] as num).toInt(), n = (g[2] as num).toInt();
        for (final e in x.entries) {
          final b = e.key.split('-'), i = int.tryParse(b[0]);
          y[i == null ? e.key : [i >= dari ? i + n : i, ...b.skip(1)].join('-')] = e.value;
        }
      }
      x = y;
    }
    return x;
  }

  static Object? _urut(Object? v) => v is Map ? {for (final k in v.keys.map((x) => '$x').toList()..sort()) k: _urut(v[k])} : v is List ? [for (final x in v) _urut(x)] : v is num ? v.toDouble() : v;
  static String sidik(Object? v) => v == null ? '' : md5.convert(utf8.encode(jsonEncode(_urut(v)))).toString().substring(0, 12);
  static IsiCoret sidikSemua(IsiCoret isi) => {for (final f in bidang) f: {for (final e in (isi[f] ?? const {}).entries) e.key: sidik(e.value)}};
  static bool sama(IsiCoret a, IsiCoret b) => bidang.every((f) {
        final x = a[f] ?? const {}, y = b[f] ?? const {};
        return x.length == y.length && x.keys.every((k) => sidik(x[k]) == sidik(y[k]));
      });

  static Object? _keduanya(String f, Object? di, Object? akun) {
    if (di == null) return akun;
    if (akun == null) return di;
    switch (f) {
      case 'stb':
        return {...akun as Map, ...di as Map};
      case 'pena':
        final ada = {for (final g in akun as List) sidik(g)};
        return [...akun, for (final g in di as List) if (!ada.contains(sidik(g))) g];
      case 'catat':
        final a = '$di', b = '$akun';
        if (a.contains(b)) return a;
        if (b.contains(a)) return b;
        final t = '$a\n$b';
        return t.length > 1000 ? t.substring(0, 1000) : t;
    }
    return math.max(di as num, akun as num);
  }

  /// [di] = isi di HP ini, [dasar] = sidik saat terakhir sama, [akun] = isi di akun. Yang diubah di dua tempat tidak dibuang.
  static IsiCoret gabung(IsiCoret di, IsiCoret dasar, IsiCoret akun) {
    final h = <String, Map<String, Object?>>{};
    for (final f in bidang) {
      final a = di[f] ?? const {}, b = akun[f] ?? const {}, d = dasar[f] ?? const {}, o = h[f] = {};
      for (final k in {...a.keys, ...b.keys}) {
        final sa = sidik(a[k]), sb = sidik(b[k]), sd = '${d[k] ?? ''}';
        final v = sa == sb ? a[k] : sa == sd ? b[k] : sb == sd ? a[k] : _keduanya(f, a[k], b[k]);
        if (v != null) o[k] = v;
      }
    }
    return h;
  }

  static IsiCoret _hp(String k) => {for (final f in bidang) f: Hp.peta(kunci(f, k))};
  static IsiCoret _dasar(String k) => {for (final e in Hp.peta(kunci('dasar', k)).entries) e.key: (e.value as Map).cast<String, Object?>()};

  static void berubah(String k) {
    if (pelaku.isEmpty || Data.uji || _ditolak) return;
    Hp.tulis(kunci('tunggu', k), '1');
    _jam[k]?.cancel();
    _jam[k] = Timer(const Duration(seconds: 4), () => sinkron(k));
  }

  /// Saat kitab dibuka: ambil coretan dari HP lain (tidak diulang dalam 5 menit).
  static Future<void> buka(String k) async {
    if (pelaku.isEmpty || Data.uji || _ditolak) return;
    final t = _terakhir[k];
    if (Hp.teks(kunci('tunggu', k)) != null || t == null || DateTime.now().difference(t).inMinutes >= 5) await sinkron(k);
  }

  static void tutup(String k) {
    if (_jam[k]?.isActive ?? false) sinkron(k);
  }

  static Future<void> sinkron(String k) async {
    _jam.remove(k)?.cancel();
    final siapa = pelaku, v = _tahap(k), geser = _geser[k] ?? const <List>[];
    if (siapa.isEmpty) return;
    final ref = FirebaseFirestore.instance.collection('mk_coretan').doc(siapa).collection('kitab').doc(k);
    try {
      late IsiCoret awal, hasil;
      var lewat = false, penuh = false;
      await FirebaseFirestore.instance.runTransaction((t) async {
        final d = (await t.get(ref)).data(), va = (d?['v'] as num? ?? 0).toInt();
        lewat = penuh = false;
        if (d != null && va > v) {
          lewat = true;
          return;
        }
        final IsiCoret akun = {
          for (final f in bidang) f: d == null ? {} : geserKunci(geser, va, _urai(d[f])),
        };
        awal = _hp(k);
        hasil = gabung(awal, _dasar(k), akun);
        if (sama(hasil, akun) && (d == null || va == v)) return;
        Map<String, Object?> kemas(Object? pena) => {'v': v, 'ts': DateTime.now().millisecondsSinceEpoch, for (final f in bidang) f: jsonEncode(f == 'pena' ? pena : hasil[f])};
        var o = kemas(hasil['pena']);
        if (bidang.fold(0, (n, f) => n + utf8.encode('${o[f]}').length) > 900000) {
          penuh = true;
          o = kemas(akun['pena']);
        }
        t.set(ref, o);
      }, timeout: const Duration(seconds: 15));
      if (lewat || siapa != pelaku) return;
      final kini = _hp(k), akhir = sama(kini, awal) ? hasil : gabung(kini, sidikSemua(awal), hasil), baru = !sama(akhir, kini);
      if (baru) {
        for (final f in bidang) {
          await Hp.tulis(kunci(f, k), akhir[f]);
        }
      }
      final dasar = sidikSemua(hasil);
      if (penuh) dasar['pena'] = _dasar(k)['pena'] ?? {};
      await Hp.tulis(kunci('dasar', k), dasar);
      _penuh = penuh;
      _terakhir[k] = DateTime.now();
      if (sama(akhir, hasil)) await Hp.tulis(kunci('tunggu', k), null);
      if (baru) masuk.value++;
    } on FirebaseException catch (e) {
      if (e.code == 'permission-denied') _ditolakUntuk = siapa;
      debugPrint('coretan $k: ${e.code}');
    } catch (e) {
      debugPrint('coretan $k: $e');
    }
  }

  static Map<String, Object?> _urai(Object? t) {
    try {
      return Map<String, Object?>.from(jsonDecode('${t ?? '{}'}') as Map);
    } catch (_) {
      return {};
    }
  }

  static String keterangan(String k) {
    if (pelaku.isEmpty) return 'Tersimpan di perangkat ini saja. Masuk dengan akun pondok supaya tetap ada saat ganti HP.';
    if (_ditolak) return 'Tersimpan di perangkat ini.';
    if (_penuh) return 'Coretan pena di kitab ini sudah terlalu banyak untuk akun, jadi hanya tersimpan di perangkat ini. Stabilo, tanda, dan catatan tetap ikut akun Anda.';
    return _terakhir[k] != null && Hp.teks(kunci('tunggu', k)) == null
        ? 'Coretan, catatan, dan kemajuan belajar tersimpan di akun Anda, jadi tetap ada saat ganti HP.'
        : 'Tersimpan di perangkat ini, dan dikirim ke akun Anda saat ada sinyal.';
  }
}
