// Sambungan ke database pondok yang sama dengan web. Cara masuk mengikuti src/cloud.js dan firestore.rules.
import 'dart:async';
import 'dart:io' show Platform;

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/foundation.dart';

import 'logika.dart';
import 'menu.dart';

class Pengguna {
  Pengguna({required this.wali, required this.nama, required this.keterangan, required this.menu, required this.tab});
  final bool wali;
  final String nama, keterangan;
  final List<Menu> menu;
  final List<String> tab;
}

class GagalMasuk implements Exception {
  GagalMasuk(this.pesan);
  final String pesan;
}

/// Hanya untuk uji otomatis (build debug): alamat komputer yang menjalankan emulator Firebase.
const _emulator = String.fromEnvironment('EMULATOR');

class Data {
  static bool get _uji => kDebugMode && _emulator.isNotEmpty;

  static Future<void> mulai() async {
    // Konfigurasi publik yang sama dengan FIREBASE_CONFIG di src/cloud.js (bukan rahasia).
    // iPhone: aplikasi iOS belum didaftarkan di Firebase Console, jadi appId-nya masih pengganti.
    await Firebase.initializeApp(
      options: FirebaseOptions(
        apiKey: 'AIzaSyAlbrPGcntByPXrXrT9IYZNs58R3p61bZ8',
        appId: !kIsWeb && Platform.isIOS ? '1:520791575014:ios:0000000000000000' : '1:520791575014:web:a051c5bc28993ebb9dae27',
        messagingSenderId: '520791575014',
        projectId: _uji ? 'demo-mq' : 'muawanahku-15687',
        iosBundleId: 'com.muawanahqu.app.asli',
      ),
    );
    // Belum menyimpan data pondok di HP (mode tanpa sinyal menyusul), jadi aman di HP yang dipakai bersama.
    FirebaseFirestore.instance.settings = const Settings(persistenceEnabled: false);
    if (_uji) {
      await FirebaseAuth.instance.useAuthEmulator(_emulator, 9099);
      FirebaseFirestore.instance.useFirestoreEmulator(_emulator, 8085);
    }
  }

  static FirebaseFirestore get _db => FirebaseFirestore.instance;

  static Future<T> _tunggu<T>(Future<T> f) => f.timeout(const Duration(seconds: 15));

  static Future<DocumentReference<Map<String, dynamic>>> _refSesi() async {
    final auth = FirebaseAuth.instance;
    final user = auth.currentUser ?? (await _tunggu(auth.signInAnonymously())).user!;
    return _db.collection('mk_sesi').doc(user.uid);
  }

  /// Lanjutkan sesi yang masih berlaku; null = harus masuk dulu.
  static Future<Pengguna?> lanjutkan() async {
    if (FirebaseAuth.instance.currentUser == null) return null;
    final sesi = await _tunggu((await _refSesi()).get(const GetOptions(source: Source.server)));
    final s = sesi.data();
    if (s == null) return null;
    try {
      return s['jenis'] == 'wali' ? await _muatWali('${s['kode']}') : (await _muatStaf('${s['u']}')).$2;
    } on GagalMasuk {
      await keluar();
      return null;
    }
  }

  static Future<Pengguna> masuk(String username, String sandi) async {
    try {
      switch (jenisMasuk(username, sandi)) {
        case Jenis.kosong:
          throw GagalMasuk('Isi username dan kata sandi.');
        case Jenis.nis:
          if (normSandi(sandi).isEmpty) throw GagalMasuk('Isi username dan kata sandi.');
          return await _masukWali(nisBersih(username) + normSandi(sandi), 'Username atau kata sandi salah.');
        case Jenis.kode:
          return await _masukWali(kodeBersih(username), 'Kode akses tidak dikenal. Periksa kembali kode dari wali asrama atau Admin pondok.');
        case Jenis.staf:
          return await _masukStaf(username.trim().toLowerCase(), sandi);
      }
    } on TimeoutException {
      throw GagalMasuk('Koneksi lambat. Coba lagi saat sinyal lebih baik.');
    } on FirebaseException catch (e) {
      debugPrint('masuk gagal: ${e.plugin}/${e.code} ${e.message}');
      throw GagalMasuk(e.code == 'network-request-failed' || e.code == 'unavailable'
          ? 'Belum tersambung ke database pondok. Periksa internet lalu coba lagi.'
          : 'Gagal tersambung (${e.code}).');
    }
  }

  static Future<Pengguna> _masukStaf(String u, String sandi) async {
    if (sandi.isEmpty) throw GagalMasuk('Isi username dan kata sandi.');
    if (u.contains('@')) throw GagalMasuk('Masuk memakai username, bukan email.');
    final sesi = <String, dynamic>{'jenis': 'staff', 'u': u, 'h': sidik('$u:$sandi')};
    await _tulisSesi(sesi, 'Username atau kata sandi salah.');
    try {
      final (id, pengguna) = await _muatStaf(u);
      // `sid` dipakai aturan database untuk mengenali pelaku.
      await _tulisSesi({...sesi, 'sid': id}, 'Akun ini belum bisa dipakai. Hubungi Admin pondok.');
      return pengguna;
    } catch (_) {
      await keluar();
      rethrow;
    }
  }

  static Future<Pengguna> _masukWali(String kode, String pesanSalah) async {
    await _tulisSesi({'jenis': 'wali', 'kode': kode}, pesanSalah);
    try {
      return await _muatWali(kode);
    } catch (_) {
      await keluar();
      rethrow;
    }
  }

  static Future<void> _tulisSesi(Map<String, dynamic> data, String pesanDitolak) async {
    try {
      await _tunggu((await _refSesi()).set({...data, 'ts': DateTime.now().millisecondsSinceEpoch}));
    } on FirebaseException catch (e) {
      if (e.code == 'permission-denied') throw GagalMasuk(pesanDitolak);
      rethrow;
    }
  }

  static Future<(String, Pengguna)> _muatStaf(String u) async {
    final q = await _tunggu(_db.collection('mk_staffEdit').where('username', isEqualTo: u).get());
    if (q.docs.isEmpty) throw GagalMasuk('Profil akun belum ada di database. Masuk sekali lewat web, atau hubungi Admin.');
    final d = q.docs.first.data();
    if (d['hapus'] == true || d['nonaktif'] == true) throw GagalMasuk('Username atau kata sandi salah.');
    final peran = (d['roles'] as List? ?? const []).whereType<String>().toList();
    final mengajar = (d['ajar'] as List? ?? const []).isNotEmpty || peran.contains('guru_tahfidz');
    return (
      q.docs.first.id,
      Pengguna(
        wali: false,
        nama: (d['pendek'] ?? d['nama'] ?? u) as String,
        keterangan: peran.map((r) => namaPeran[r]).whereType<String>().join(' · '),
        menu: menuStaf(peran, mengajar),
        tab: tabStaf(peran, mengajar),
      )
    );
  }

  static Future<Pengguna> _muatWali(String kode) async {
    final k = await _tunggu(_db.collection('mk_kodeWali').doc(kode).get());
    final santri = k.data()?['santri'] as String?;
    if (santri == null) throw GagalMasuk('Username atau kata sandi salah.');
    final d = (await _tunggu(_db.collection('mk_santriEdit').doc(santri).get())).data() ?? const {};
    final kelas = d['kelas'];
    return Pengguna(
      wali: true,
      nama: (d['panggilan'] ?? d['nama'] ?? 'Ananda') as String,
      keterangan: 'Wali santri${kelas != null ? ' · Kelas $kelas' : ''}',
      menu: menuWali(),
      tab: tabWali,
    );
  }

  static Future<void> keluar() async {
    try {
      await (await _refSesi()).delete().timeout(const Duration(seconds: 6));
    } catch (e) {
      debugPrint('sesi belum terhapus: $e');
    }
  }
}
