// Notifikasi HP saat aplikasi tertutup (src/notif.js): alamat HP disimpan di mk_pushToken, pengirimnya server pondok (tools/notif).
// Semuanya berjalan sendiri sesudah masuk akun: izin ditanyakan sekali oleh HP, alamatnya didaftarkan, lalu diperbarui bila berganti.
// Yang menggambar notifikasi adalah sistem HP, jadi aplikasi tidak perlu hidup di belakang layar (hemat RAM dan baterai).
import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:crypto/crypto.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/foundation.dart';

import 'adzan.dart';
import 'atur_sholat.dart';
import 'data.dart';
import 'hp.dart';
import 'pendaftaran.dart';

/// Pintu ke layanan notifikasi; uji otomatis memakai yang tiruan.
abstract class SaluranPush {
  Future<bool> izin();
  Future<String?> alamat();
  Stream<String> get berganti;
  Stream<Map<String, dynamic>> get diketuk;
  Future<Map<String, dynamic>?> pembuka();
}

class _Fcm implements SaluranPush {
  FirebaseMessaging get _m => FirebaseMessaging.instance;

  @override
  Future<bool> izin() async {
    final s = (await _m.requestPermission()).authorizationStatus;
    if (Platform.isIOS) await _m.setForegroundNotificationPresentationOptions(alert: true, badge: true, sound: true);
    return s == AuthorizationStatus.authorized || s == AuthorizationStatus.provisional;
  }

  @override
  Future<String?> alamat() => _m.getToken();
  @override
  Stream<String> get berganti => _m.onTokenRefresh;
  @override
  Stream<Map<String, dynamic>> get diketuk => FirebaseMessaging.onMessageOpenedApp.map((m) => m.data);
  @override
  Future<Map<String, dynamic>?> pembuka() async => (await _m.getInitialMessage())?.data;
}

enum StatusPush { takAda, aktif, ditolak, gagal, mati }

abstract final class Push {
  static SaluranPush saluran = _Fcm();
  static final status = ValueNotifier(StatusPush.takAda);

  /// Notifikasi yang diketuk dan belum dibuka layarnya.
  static final diketuk = ValueNotifier<Dok?>(null);
  static const _kunci = 'mk_push', _segar = 86400000;
  static StreamSubscription<void>? _a, _b;
  static bool _awal = false;

  static Future<void> Function(String id, Dok? isi) _tulis = _keServer;
  @visibleForTesting
  static set tulisUji(Future<void> Function(String id, Dok? isi)? f) => _tulis = f ?? _keServer;
  static Future<void> _keServer(String id, Dok? isi) => Data.tulisLangsung('pushToken', id, isi);

  static String idAlamat(String alamat, String uid) => '${sha256.convert(utf8.encode(alamat)).toString().substring(0, 40)}_${uid.replaceAll(RegExp(r'[^\w-]'), '')}';

  /// Pesan server menjadi bentuk yang dipakai kotak notifikasi: k kunci, j judul, i isi, b layar tujuan, c jenis.
  static Dok isiKotak(Map<String, dynamic> d) => {
        'k': '${d['tag'] ?? ''}', 'j': '${d['judul'] ?? 'Notifikasi'}', 'i': '${d['isi'] ?? ''}', 'c': '${d['c'] ?? ''}', //
        if (ada(d['buka'])) 'b': '${d['buka']}', 't': DateTime.now().millisecondsSinceEpoch,
      };

  static void _ketuk(Map<String, dynamic>? d) {
    if (d != null && (ada(d['tag']) || ada(d['buka']))) diketuk.value = isiKotak(d);
  }

  /// Dipanggil setiap akun selesai masuk. Tidak pernah menggagalkan apa pun: tanpa internet dicoba lagi saat aplikasi dibuka.
  static Future<void> mulai() async {
    final p = Data.aktif;
    if (!Pendaftaran.push || p == null) return;
    await Hp.siap();
    try {
      _a ??= saluran.diketuk.listen(_ketuk);
      if (!_awal) {
        _awal = true;
        _ketuk(await saluran.pembuka());
      }
      if (Hp.peta(_kunci)['mati'] == true) {
        status.value = StatusPush.mati;
        return;
      }
      if (!await saluran.izin()) {
        status.value = StatusPush.ditolak;
        return;
      }
      final alamat = await saluran.alamat();
      if (alamat == null) {
        status.value = StatusPush.gagal;
        return;
      }
      await _daftarkan(alamat, p);
      _b ??= saluran.berganti.listen((t) {
        final kini = Data.aktif;
        if (kini != null) _daftarkan(t, kini).catchError((Object e) => debugPrint('push: $e'));
      });
      status.value = StatusPush.aktif;
    } catch (e) {
      debugPrint('push: $e');
      status.value = StatusPush.gagal;
    }
  }

  /// Satu HP boleh terdaftar untuk beberapa akun yang pernah masuk, sama dengan web. {t: alamat, akun: {id: waktu}}
  static Future<void> _daftarkan(String alamat, Pengguna p) async {
    final uid = p.wali ? p.id.replaceFirst('w_', '') : p.id, simpan = Hp.peta(_kunci), kini = DateTime.now().millisecondsSinceEpoch;
    final sama = simpan['t'] == alamat, akun = {...?(simpan['akun'] as Map?)?.cast<String, dynamic>()};
    if (sama && kini - (angka(akun[uid]) ?? 0) < _segar) return;
    if (!sama && ada(simpan['t'])) {
      for (final x in akun.keys) {
        await _tulis(idAlamat('${simpan['t']}', x), null);
      }
      akun.clear();
    }
    await _tulis(idAlamat(alamat, uid), {'token': alamat, 'jenis': p.wali ? 'wali' : 'staff', 'uid': uid, 'perangkat': Platform.isIOS ? 'Aplikasi HP iPhone' : 'Aplikasi HP Android', if (Adzan.tanpaKiriman) 'adzan': true, 'sholat': sholatUntukServer(pengingatSholat), 'ts': kini}); // adzan: HP ini memberi tahu waktu sholat sendiri
    akun[uid] = kini;
    await Hp.tulis(_kunci, {'t': alamat, 'akun': akun});
  }

  /// Mendaftar ulang sekarang juga, mis. sesudah suara adzan dinyalakan atau dimatikan.
  static Future<void> segarkan() async {
    final simpan = Hp.peta(_kunci);
    if (status.value != StatusPush.aktif || !ada(simpan['t'])) return;
    await Hp.tulis(_kunci, {'t': simpan['t'], 'akun': {for (final x in [...?(simpan['akun'] as Map?)?.keys]) '$x': 0}});
    await mulai();
  }

  /// Dimatikan dari layar Notifikasi: semua akun di HP ini berhenti menerima.
  static Future<void> matikan() async {
    final simpan = Hp.peta(_kunci);
    for (final x in [...?(simpan['akun'] as Map?)?.keys]) {
      await _tulis(idAlamat('${simpan['t']}', '$x'), null);
    }
    await Hp.tulis(_kunci, {'mati': true});
    status.value = StatusPush.mati;
  }

  static Future<void> nyalakan() async {
    await Hp.tulis(_kunci, null);
    await mulai();
  }

  @visibleForTesting
  static void ulangUji() {
    _a?.cancel();
    _b?.cancel();
    _a = _b = null;
    _awal = false;
    status.value = StatusPush.takAda;
    diketuk.value = null;
  }
}
