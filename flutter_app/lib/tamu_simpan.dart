// Simpan permanen milik tamu (src/tamu_id.js, tamu_gabung.js): akun Google tamu, bukan akun pondok. Kemajuan di HP disalin ke
// mk_tamuSimpan/<uid Google> yang juga dipakai web, jadi bentuknya mengikuti web. Hanya pemiliknya yang bisa membacanya.
import 'dart:async';
import 'dart:convert';

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/foundation.dart';

import 'data.dart';
import 'dzikir.dart' show AturDzikir;
import 'fiqih.dart' show Fiqih;
import 'google_masuk.dart';
import 'hp.dart';
import 'kajian.dart' show segarkanKajian;
import 'kuis.dart' show MainKuis, PapanKuis;
import 'maktabah.dart' show AturKitab;
import 'quran.dart' show AturQuran;
import 'tamu.dart';

typedef Simpanan = Map<String, String>;

/// Tempat simpanan tamu di server; di uji otomatis diganti tiruan.
abstract interface class GudangTamu {
  Future<void> siap();
  String? get email;
  String? get nama;
  Future<void> masuk(String bukti);
  Future<Map<String, dynamic>?> baca();
  Future<void> tulis(Map<String, dynamic> d);
  Future<void> hapus();
  Future<void> keluar();
}

/// Sesi terpisah dari sesi pondok dan dari sesi tanpa nama di HP yang sama.
class _Gudang implements GudangTamu {
  late FirebaseAuth _a;
  late FirebaseFirestore _d;
  bool _mulai = false;

  @override
  Future<void> siap() async {
    if (_mulai) return;
    final app = Firebase.apps.where((x) => x.name == 'tamu').firstOrNull ?? await Firebase.initializeApp(name: 'tamu', options: Firebase.app().options);
    _a = FirebaseAuth.instanceFor(app: app);
    _d = FirebaseFirestore.instanceFor(app: app)..settings = const Settings(persistenceEnabled: false);
    if (Data.uji) {
      await _a.useAuthEmulator(alamatEmulator, 9099);
      _d.useFirestoreEmulator(alamatEmulator, 8085);
    }
    await _a.authStateChanges().first.timeout(const Duration(seconds: 8));
    _mulai = true;
  }

  DocumentReference<Map<String, dynamic>> get _ref => _d.collection('mk_tamuSimpan').doc(_a.currentUser!.uid);
  static Future<T> _tunggu<T>(Future<T> f) => f.timeout(const Duration(seconds: 20));

  @override
  String? get email => _a.currentUser?.email;
  @override
  String? get nama => _a.currentUser?.displayName;
  @override
  Future<void> masuk(String bukti) => _tunggu(_a.signInWithCredential(GoogleAuthProvider.credential(idToken: bukti)));
  @override
  Future<Map<String, dynamic>?> baca() async => (await _tunggu(_ref.get(const GetOptions(source: Source.server)))).data();
  @override
  Future<void> tulis(Map<String, dynamic> d) => _tunggu(_d.runTransaction<void>((t) async => t.set(_ref, d), timeout: const Duration(seconds: 18)));
  @override
  Future<void> hapus() async {
    await _tunggu(_d.runTransaction<void>((t) async => t.delete(_ref), timeout: const Duration(seconds: 18)));
    await _tunggu(_a.currentUser!.delete());
  }

  @override
  Future<void> keluar() => _a.signOut();
}

// ---------- bentuk simpanan ----------
final _dibawa = RegExp(r'^mq:(quran$|dzikir|tasbih$|tj-(xp|hari|materi|bab|akhir)|bt-|fq-(riwayat|simpan)|kb-(baca|akhir):?|mk-(stb|pena|tanda|catat|belajar|akhir|simpan|geser)|kuis|artikel(Simpan|Dibaca|Minat)$|video(Simpan|Pos)$)');
final _akunLain = RegExp(r'^mq:(kuis:(?!tamu)|kuis[^:]+:|kuis-antre)');
bool _punyaTamu(String k) => _dibawa.hasMatch(k) && !k.contains('@') && !_akunLain.hasMatch(k);

/// Di HP dibungkus {"l": [...]}, di web daftar polos.
const _berbungkus = {'mq:fq-simpan', 'mq:fq-riwayat', 'mq:mk-akhir', 'mq:mk-simpan', 'mq:videoSimpan', 'mq:artikelSimpan'};
const _geser = 'mq:mk-geser', _skor = 'mq:bt-skor', _dzikir = 'mq:dzikir.simpan';

Object? _urai(String t) {
  try {
    return jsonDecode(t);
  } catch (_) {
    return null;
  }
}

/// Simpanan HP ini dalam bentuk web.
Simpanan bentukWeb(Map<String, String> hp) {
  final h = <String, String>{}, geser = <String, Object?>{};
  for (final k in hp.keys.where(_punyaTamu).toList()..sort()) {
    final v = hp[k]!;
    if (_berbungkus.contains(k)) {
      if (_urai(v) case {'l': final List l}) h[k] = jsonEncode(l);
    } else if (k == _dzikir) {
      h[k] = jsonEncode([for (final x in v.split('\n')) if (x.isNotEmpty) x]);
    } else if (k == _skor) {
      if (_urai(v) case final Map m) {
        for (final e in m.entries) {
          h['$_skor:${e.key}'] = jsonEncode(e.value);
        }
      }
    } else if (k.startsWith('$_geser:')) {
      geser[k.substring(_geser.length + 1)] = int.tryParse(v) ?? 0;
    } else {
      h[k] = v;
    }
  }
  if (geser.isNotEmpty) h[_geser] = jsonEncode(geser);
  return h;
}

/// Kebalikan [bentukWeb].
Map<String, String> bentukHp(Simpanan web) {
  final h = <String, String>{}, skor = <String, Object?>{};
  for (final MapEntry(key: k, value: v) in web.entries) {
    if (!_punyaTamu(k)) continue;
    if (_berbungkus.contains(k)) {
      if (_urai(v) case final List l) h[k] = jsonEncode({'l': l});
    } else if (k == _dzikir) {
      if (_urai(v) case final List l) h[k] = l.join('\n');
    } else if (k.startsWith('$_skor:')) {
      if (_urai(v) case final Map m) skor[k.substring(_skor.length + 1)] = m;
    } else if (k == _geser) {
      if (_urai(v) case final Map m) {
        for (final e in m.entries) {
          h['$_geser:${e.key}'] = '${e.value}';
        }
      }
    } else {
      h[k] = v;
    }
  }
  if (skor.isNotEmpty) h[_skor] = jsonEncode(skor);
  return h;
}

bool _sama(Object? a, Object? b) => switch ((a, b)) {
      (final Map x, final Map y) => x.length == y.length && x.keys.every((k) => y.containsKey(k) && _sama(x[k], y[k])),
      (final List x, final List y) => x.length == y.length && x.indexed.every((e) => _sama(e.$2, y[e.$1])),
      _ => a == b,
    };

/// Isi yang sama walau urutan tulisannya berbeda, supaya web dan HP tidak saling menimpa tanpa perubahan.
bool samaSimpanan(Simpanan a, Simpanan b) => a.length == b.length && a.keys.every((k) => b.containsKey(k) && (a[k] == b[k] || (_urai(a[k]!) != null && _sama(_urai(a[k]!), _urai(b[k]!)))));

int _tgl(Object? t) => t is String ? [for (final x in t.split('-')) int.tryParse(x) ?? 0].fold(0, (a, b) => a * 100 + b) : 0;

Object? _satu(Object? a, Object? b) {
  if (a == null) return b;
  if (b == null) return a;
  if (a is num && b is num) return a > b ? a : b;
  if (a is List && b is List) {
    final n = [a.length, b.length, 60].reduce((x, y) => x > y ? x : y);
    return [...a, for (final x in b) if (!a.any((y) => _sama(x, y))) x].take(n).toList();
  }
  if (a is Map && b is Map) {
    // catatan harian: yang harinya lebih baru dipakai utuh, bukan dicampur dengan hari lama
    for (final k in const ['tgl', 't']) {
      if (a[k] is String && b[k] is String && a[k] != b[k]) return _tgl(a[k]) > _tgl(b[k]) ? a : b;
    }
    return {...b, for (final e in a.entries) e.key: _satu(e.value, b[e.key])};
  }
  return a;
}

/// [a] dari server, [b] dari HP ini, keduanya berbentuk web. Tidak ada kemajuan yang hilang dari salah satunya.
Simpanan gabungTamu(Simpanan a, Simpanan b) {
  final o = {...b}, ga = _urai(a[_geser] ?? '{}'), gb = _urai(b[_geser] ?? '{}');
  // nomor halaman kitab yang beda tahap: coretan di HP ini dipertahankan, tidak dicampur
  bool beda(String k) {
    final m = RegExp(r'^mq:mk-(?:stb|pena|tanda|catat|belajar):(.+)$').firstMatch(k);
    return m != null && b.containsKey(k) && ((ga is Map ? ga[m[1]] : null) ?? 0) != ((gb is Map ? gb[m[1]] : null) ?? 0);
  }

  for (final MapEntry(key: k, value: v) in a.entries) {
    final kini = b[k];
    if (kini == null || kini == v) {
      o[k] = v;
    } else if (k == _geser) {
      o[k] = jsonEncode({if (ga is Map) ...ga, if (gb is Map) ...gb});
    } else if (!beda(k)) {
      final x = _urai(v), y = _urai(kini);
      if (x == null || y == null) {
        o[k] = v;
      } else if (k == 'mq:tj-xp' && x is Map && y is Map) {
        final baru = _tgl(x['akhir']) > _tgl(y['akhir']) ? x : y;
        o[k] = jsonEncode({...?_satu(x, y) as Map?, 'akhir': baru['akhir'], 'runtun': baru['runtun']});
      } else {
        o[k] = jsonEncode(_satu(x, y));
      }
    }
  }
  return o;
}

// ---------- akun ----------
class GagalSimpanTamu implements Exception {
  GagalSimpanTamu(this.pesan);
  final String pesan;
}

abstract final class SimpanTamu {
  static const _k = 'mq:tamu-akun', _tutup = 'mq:tamu-tutup', _hari = 86400000;
  static final berubah = ValueNotifier(0);

  @visibleForTesting
  static GudangTamu? gudangUji;
  static final GudangTamu _asli = _Gudang();
  static GudangTamu get _g => gudangUji ?? _asli;

  static int get _kini => DateTime.now().millisecondsSinceEpoch;
  static bool get ada => Google.ada;
  static bool get tertaut => Hp.teks(_k) != null;
  static String get email => tertaut ? '${Hp.peta(_k)['email'] ?? ''}' : '';

  /// Ajakan di Beranda, bisa ditutup 30 hari.
  static bool get ajak => ada && !tertaut && (int.tryParse(Hp.teks(_tutup) ?? '') ?? 0) <= _kini - 30 * _hari;
  static Future<void> tutupAjakan() async {
    await Hp.tulis(_tutup, '$_kini');
    berubah.value++;
  }

  static Simpanan _kumpul() {
    var h = bentukWeb(Hp.semua());
    // batas satu dokumen server; coretan pena yang paling besar tidak ikut bila terlampaui
    if (jsonEncode(h).length > 700000) h = {for (final e in h.entries) if (!e.key.startsWith('mq:mk-pena')) e.key: e.value};
    return h;
  }

  static Simpanan _isi(Object? teks) => switch (_urai('$teks')) { final Map m => {for (final e in m.entries) if (e.value is String) '${e.key}': e.value as String}, _ => {} };

  static Future<bool> _pasang(Simpanan server) async {
    final kini = _kumpul(), hasil = gabungTamu(server, kini);
    if (samaSimpanan(hasil, kini)) return false;
    for (final e in bentukHp(hasil).entries) {
      if (Hp.teks(e.key) != e.value) await Hp.tulis(e.key, e.value);
    }
    segarkanKajian();
    MainKuis.segarkan();
    for (final n in [AturQuran.berubah, AturDzikir.berubah, AturKitab.berubah, Fiqih.berubah]) {
      n.value++;
    }
    return true;
  }

  static bool _sibuk = false;

  /// Mengambil bila ditulis HP lain sejak terakhir, lalu mengirim bila ada yang berubah. true = isi HP ini bertambah.
  static Future<bool> _sinkron() async {
    if (_sibuk) return false;
    _sibuk = true;
    try {
      await Hp.siap();
      final a = Hp.peta(_k), t = (a['t'] as num?) ?? 0, hp = Data.uid.isEmpty ? 'hp' : Data.uid, d = await _g.baca();
      var baru = false;
      if (d != null && (d['hp'] != hp || t == 0) && ((d['ts'] as num?) ?? 0) > t) baru = await _pasang(_isi(d['isi']));
      if (NamaTamu.nama.isEmpty) {
        final n = NamaTamu.rapi('${d?['nama'] ?? _g.nama ?? (_g.email ?? '').split('@').first}');
        if (NamaTamu.sah(n)) await NamaTamu.catat(n);
      }
      var ts = (d?['ts'] as num?) ?? 0;
      final isi = _kumpul(), nama = NamaTamu.nama, gol = '${d?['gol'] ?? 'dewasa'}';
      if (nama.isNotEmpty && (d == null || d['nama'] != nama || !samaSimpanan(_isi(d['isi']), isi))) {
        ts = _kini;
        await _g.tulis({'nama': nama, 'gol': gol, 'isi': jsonEncode(isi), 'hp': hp, 'ts': ts});
      }
      await Hp.tulis(_k, {'email': _g.email ?? a['email'] ?? '', 't': ts});
      return baru;
    } finally {
      _sibuk = false;
    }
  }

  /// Berjalan sendiri selama tamu memakai aplikasi; diam bila tidak tertaut atau internet putus.
  static Future<void> latar() async {
    if (!ada || !tertaut || Data.aktif != null) return;
    try {
      await _g.siap();
      if (_g.email == null) {
        await Hp.tulis(_k, null);
        berubah.value++;
      } else if (await _sinkron()) {
        berubah.value++;
      }
    } catch (e) {
      debugPrint('simpanan tamu: ${e.runtimeType}');
    }
  }

  /// [bukti] kosong = pilihan akun Google dibuka dulu. Hasil: kalimat untuk ditampilkan.
  static Future<String> masuk({String? bukti}) => _coba(() async {
        await _g.siap();
        await _g.masuk(bukti ?? await Google.bukti());
        final baru = await _sinkron();
        unawaited(NamaTamu.kirim(segera: true));
        berubah.value++;
        return baru ? 'Data Anda sudah kembali' : 'Tersimpan permanen';
      });

  /// Akun tamu, simpanannya, dan namanya dihapus dari server. Catatan di HP ini tetap ada.
  static Future<void> hapusSemua() => _coba(() async {
        if (tertaut) {
          final lama = email;
          await _g.siap();
          await _g.masuk(await Google.bukti()); // server meminta masuk sekali lagi sebelum akun dihapus
          if (_g.email != lama) throw GagalSimpanTamu('Akun ini bukan yang dipakai di HP ini.');
          await _g.hapus();
        }
        await Data.tulisLangsung('tamu', Data.uid, null);
        await PapanKuis.lupakan();
        for (final k in const [NamaTamu.kunci, NamaTamu.kunciKirim, _k]) {
          await Hp.tulis(k, null);
        }
        berubah.value++;
      });

  static Future<T> _coba<T>(Future<T> Function() f) async {
    try {
      return await f();
    } on BatalGoogle {
      rethrow;
    } on GagalSimpanTamu {
      rethrow;
    } on GagalGoogle catch (e) {
      throw GagalSimpanTamu(e.pesan);
    } catch (e) {
      debugPrint('simpanan tamu: $e');
      throw GagalSimpanTamu(e is TimeoutException || '$e'.contains('network') || '$e'.contains('unavailable') ? 'Internet terputus. Periksa lalu coba lagi.' : 'Belum berhasil. Coba lagi sebentar.');
    }
  }
}
