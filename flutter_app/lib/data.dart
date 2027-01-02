// Sambungan ke database pondok yang sama dengan web. Cara masuk mengikuti src/cloud.js dan firestore.rules.
import 'dart:async';
import 'dart:convert';
import 'dart:io' show Platform;
import 'dart:math';

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:crypto/crypto.dart' show sha256;
import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter/foundation.dart';

import 'absen.dart';
import 'antrean.dart';
import 'akun_wali.dart';
import 'beranda.dart';
import 'catat.dart';
import 'harian.dart';
import 'hp.dart';
import 'jadwal_inti.dart';
import 'pendaftaran.dart';
import 'peran.dart';
import 'koreksi.dart';
import 'data_web.dart';
import 'gaya.dart' show tglPendek, tglRingkas;
import 'jejak.dart';
import 'kehadiran.dart';
import 'logika.dart';
import 'menu.dart';
import 'mutabaah.dart';
import 'sambungan.dart';
import 'simpanan.dart';
import 'tiga_arah.dart';
import 'tahfidz.dart';
import 'waktu.dart';

export 'absen.dart' show Dok;
export 'kehadiran.dart';
export 'antrean.dart' show HasilKirim;

part 'aturan.dart';
part 'data_asrama.dart';
part 'data_izin.dart';
part 'data_mapel.dart';
part 'bekal_data.dart';
part 'luring.dart';
part 'arsip_hp.dart';
part 'toko.dart';

class Pengguna {
  Pengguna({this.id = '', required this.wali, required this.nama, required this.keterangan, required this.menu, required this.tab, this.peran = const [], this.pondok, this.mudirPondok, this.ajar = const []}) : ajarAkun = ajar;
  final List<(String, String)> ajarAkun; // yang tertulis di akunnya
  List<(String, String)> ajar; // (mapel, kelas) yang diampu, termasuk dari jadwal
  final List<String> peran;
  final String? pondok, mudirPondok;
  final String id; // id staf (mk_staffEdit)
  final bool wali;
  final String nama, keterangan;
  List<Menu> menu;
  final List<String> tab;

  /// Yang mengajar di jadwal otomatis menjadi pengampu, sehingga menu Mapel, nilai, dan silabusnya terbuka (L.STAFF di web).
  void pakaiJadwal(Map<String, Dok> jadwal) {
    if (wali) return;
    final baru = {...ajarAkun, ...ajarDariJadwal(susunJadwal(jadwal).where(jadwalKini), id)}.toList();
    if (listEquals(baru, ajar)) return;
    ajar = baru;
    menu = _menuAkun(peran, ajar, tab);
  }

  /// Menu yang sudah ada di tab bawah tidak diulang di Beranda.
  static List<Menu> _menuAkun(List<String> peran, List<(String, String)> ajar, List<String> tab) => [
        for (final m in menuStaf(peran, ajar.isNotEmpty || peran.contains('guru_tahfidz'), mapel: [for (final (m, _) in ajar) m]))
          if (!const ['Tim', 'Kalender', 'Data Master'].any((x) => m.label == x && tab.contains(x))) m
      ];

  /// Akun Server, atau Admin selama Akun Server belum aktif.
  bool get konten => !wali && bolehKonten(peran);
  bool get sistem => !wali && akunSistem(peran);

  /// Memakai menu umum (Al-Qur'an, kitab, games, infaq); Server dan Admin tanpa rangkapan tidak.
  bool get umum => wali || !hanyaPengurus(peran, mengajar: ajar.isNotEmpty);
  bool get akunSaja => !wali && adminAkunSaja(peran, mengajar: ajar.isNotEmpty);
}

class Absen {
  Absen(this.status, this.guru, this.ts, {this.menunggu = false});
  final bool menunggu; // masih di HP ini, belum sampai ke server
  final Map<String, String> status;
  final String guru;
  final int? ts;
}

class SantriHafalan {
  SantriHafalan(this.santri, this.awal, this.setoran, this.iqra) : h = hafalan(awal, setoran);
  final Santri santri;
  final Dok? awal;
  final List<Dok> setoran;
  final bool iqra;
  final Hafalan h;
}

class Tahfidz {
  Tahfidz(this.halaqah, this.santri);
  final Halaqah halaqah;
  final List<SantriHafalan> santri;
}

class Halaqah {
  Halaqah({required this.id, required this.nama, required this.idGuru, required this.tanggal, required this.santri, required this.sesi, required this.alasanLibur, required this.surat, this.pondok, this.kalender = const {}});
  final String? pondok;
  final Map<String, Dok> kalender;
  final String id, nama, idGuru, alasanLibur;
  final DateTime tanggal;
  final List<Santri> santri;
  final List<String> sesi;
  final SuratIzin surat;
  String jam(String sesi) => jamSesiDi(kalender, sesi);

  /// Surat izin yang mengunci isian santri itu pada sesi ini.
  Dok? kunci(String sid, String sesi) => surat.pada(sid, ymd(tanggal), jam(sesi));

  /// Santri yang sedang izin (pulang, keluar, skorsing) pada [tgl]: tidak ditagih setoran.
  Dok? pulang(String sid, String tgl) {
    final k = Data.sekarang();
    return surat.pada(sid, tgl, tgl == ymd(k) ? '${k.hour}.${k.minute}' : '20.00');
  }

  String awal(String sid, String sesi) => surat.awal(sid, ymd(tanggal), jam(sesi));
}

/// Data yang tampil masih dari simpanan HP, jadi belum boleh dipakai untuk menulis.
class BelumTersambung implements Exception {
  const BelumTersambung();
}

/// Isian yang baru disimpan tidak cocok dengan isi server atau ditolak; [pesan] untuk ditampilkan.
class IsianBentrok implements Exception {
  IsianBentrok(this.pesan);
  final String pesan;
}

class GagalMasuk implements Exception {
  GagalMasuk(this.pesan);
  final String pesan;
}

/// Hanya untuk uji otomatis (build debug): alamat komputer yang menjalankan emulator Firebase.
const _emulator = String.fromEnvironment('EMULATOR');
String get alamatEmulator => _emulator;

class Data {
  static bool get uji => _uji;

  /// Data contoh, di emulator maupun di uji otomatis: tanpa ajakan yang muncul sendiri.
  static bool get contoh => _uji || Toko.i._uji;
  static bool get _uji => kDebugMode && _emulator.isNotEmpty;

  static Future<void> mulai() async {
    // Konfigurasi publik yang sama dengan FIREBASE_CONFIG di src/cloud.js (bukan rahasia).
    // Aplikasi HP belum didaftarkan di Firebase Console, jadi appId-nya masih pengganti sampai pendaftaran.dart terisi.
    await Firebase.initializeApp(
      options: FirebaseOptions(
        apiKey: Pendaftaran.kunci.isNotEmpty ? Pendaftaran.kunci : 'AIzaSyAlbrPGcntByPXrXrT9IYZNs58R3p61bZ8',
        appId: Pendaftaran.appId.isNotEmpty ? Pendaftaran.appId : !kIsWeb && Platform.isIOS ? '1:520791575014:ios:0000000000000000' : '1:520791575014:web:a051c5bc28993ebb9dae27',
        messagingSenderId: '520791575014',
        projectId: _uji ? 'demo-mq' : 'muawanahku-15687',
        iosBundleId: 'com.muawanahqu.app.asli',
      ),
    );
    // Simpanan bawaan Firestore tetap mati: ia menyimpan SEMUA yang dibaca, termasuk BAP dan kesehatan. Yang boleh ada di HP
    // dipilih satu per satu di simpanan.dart, dan isian yang belum terkirim di antrean.dart.
    FirebaseFirestore.instance.settings = const Settings(persistenceEnabled: false);
    if (_uji) {
      await FirebaseAuth.instance.useAuthEmulator(_emulator, 9099);
      FirebaseFirestore.instance.useFirestoreEmulator(_emulator, 8085);
    }
  }

  @visibleForTesting
  static FirebaseFirestore? dbUji;
  static FirebaseFirestore get _db => dbUji ?? FirebaseFirestore.instance;

  static Future<T> _tunggu<T>(Future<T> f) => f.timeout(const Duration(seconds: 15));

  static Future<DocumentReference<Map<String, dynamic>>> _refSesi() async {
    final auth = FirebaseAuth.instance;
    final user = auth.currentUser ?? (await _tunggu(auth.signInAnonymously())).user!;
    return _db.collection('mk_sesi').doc(user.uid);
  }

  /// Lanjutkan sesi yang masih berlaku; null = harus masuk dulu.
  static Future<Pengguna?> lanjutkan() async {
    if (FirebaseAuth.instance.currentUser == null) return null;
    await Hp.siap();
    if (Hp.teks(_tundaKeluar) == '1') {
      // pernah keluar saat tanpa internet: sesi di server dihapus dulu, jangan masuk lagi sendiri
      await _hapusSesi();
      return null;
    }
    final tersimpan = await Luring.akun();
    try {
      final p = await _sesiServer().timeout(Duration(seconds: tersimpan == null ? 15 : 3));
      if (p == null) {
        // sesinya sudah tidak ada: salinan data dibuang, isian yang belum terkirim menunggu akun yang sama masuk lagi
        await Luring.tutup();
        return null;
      }
      await Luring.buka(p);
      return p;
    } on GagalMasuk {
      await keluar(dinonaktifkan: true);
      return null;
    } catch (e) {
      if (tersimpan == null || !Luring.gangguan(e)) rethrow;
      aktif = tersimpan;
      await Luring.buka(tersimpan, dariServer: false);
      return tersimpan;
    }
  }

  /// Sesi dan profil akun menurut server; null = belum masuk atau sudah dikeluarkan.
  static Future<Pengguna?> _sesiServer() async {
    final s = (await _tunggu((await _refSesi()).get(const GetOptions(source: Source.server)))).data();
    if (s == null) return null;
    _catatSandi(s['h']);
    if (s['jenis'] == 'wali') return _muatWali('${s['kode']}');
    final p = (await _muatStaf('${s['u']}')).$2;
    unawaited(aktifkanServer(p));
    return p;
  }

  static Future<Pengguna> masuk(String username, String sandi) async {
    final p = await _masuk(username, sandi);
    await Hp.siap();
    await Hp.tulis(_tundaKeluar, null);
    await Luring.buka(p);
    return p;
  }

  /// Potongan sidik sandi yang sedang dipakai, hanya untuk mengetahui "kata sandi sudah berganti".
  static String tandaSandi = '';
  static void _catatSandi(Object? h) => tandaSandi = h is String && h.length >= 12 ? h.substring(0, 12) : '';

  static Future<Pengguna> _masuk(String username, String sandi) async {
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
    _catatSandi(sesi['h']);
    await _tulisSesi(sesi, 'Username atau kata sandi salah.');
    try {
      final (id, pengguna) = await _muatStaf(u);
      // `sid` dipakai aturan database untuk mengenali pelaku.
      await _tulisSesi({...sesi, 'sid': id}, 'Akun ini belum bisa dipakai. Hubungi Admin pondok.');
      unawaited(aktifkanServer(pengguna));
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

  /// Sandi atau username akun sendiri baru diganti: sesi HP ini ikut diperbarui supaya tidak terkeluar.
  static Future<void> perbaruiSesi(String u, String sidikBaru) async {
    if (Toko.i._uji) return;
    _catatSandi(sidikBaru);
    await _tulisSesi({'jenis': 'staff', 'u': u, 'h': sidikBaru, 'sid': aktif!.id}, 'Sesi belum bisa diperbarui. Masuk lagi dengan sandi baru.');
  }

  /// Nomor acak HP ini di Firebase (bukan id akun atau santri).
  static String get uid => Toko.i._uji ? 'uji' : FirebaseAuth.instance.currentUser?.uid ?? '';

  static final _foto = <String, Future<String?>>{};

  /// Foto profil: id staf, atau "s_<id santri>". Dibaca sekali per foto.
  static Future<String?> fotoProfil(String id, {bool ulang = false}) {
    if (ulang) _foto.remove(id);
    return _foto[id] ??= () async {
      if (Toko.i._uji) return L.get('profil', id)?['foto'] as String?;
      try {
        return (await _tunggu(_db.collection('mk_profil').doc(id).get())).data()?['foto'] as String?;
      } catch (e) {
        debugPrint('foto $id: $e');
        _foto.remove(id);
        return null;
      }
    }();
  }

  /// Dokumen terbaru sebuah koleksi, dibaca sekali saat layarnya dibuka (dengarTerbaru di web).
  static Future<List<Dok>> terbaru(String kol, String urut, int maks, {num? sejak}) async {
    if (Toko.i._uji) return [for (final d in L.all(kol)) if (sejak == null || (angka(d[urut]) ?? 0) >= sejak) d]..sort((a, b) => ((b[urut] ?? 0) as num).compareTo((a[urut] ?? 0) as num));
    Query<Map<String, dynamic>> c = _db.collection('mk_$kol');
    if (sejak != null) c = c.where(urut, isGreaterThanOrEqualTo: sejak);
    final q = await _tunggu(c.orderBy(urut, descending: true).limit(maks).get());
    return [for (final d in q.docs) {...(Toko._polos(d.data()) as Map).cast<String, dynamic>(), 'id': d.id}];
  }

  /// Dokumen dengan [kolom] bernilai salah satu dari [nilai].
  static Future<List<Dok>> cari(String kol, String kolom, List<Object> nilai) async {
    if (Toko.i._uji) return [for (final d in L.all(kol)) if (nilai.contains(d[kolom])) d];
    final q = await _tunggu(_db.collection('mk_$kol').where(kolom, whereIn: nilai).get());
    return [for (final d in q.docs) {...(Toko._polos(d.data()) as Map).cast<String, dynamic>(), 'id': d.id}];
  }

  static Future<Map<String, Dok>> _ambil(Query<Map<String, dynamic>> q) async =>
      {for (final d in (await _tunggu(q.get())).docs) d.id: {...(Toko._polos(d.data()) as Map).cast<String, dynamic>(), 'id': d.id}};

  /// Setoran yang bisa menjadi kabar: tasmi' dan ujung juz saja, bukan seluruh setoran.
  static Future<List<Dok>> setoranKabar() async {
    if (Toko.i._uji) return [...L.all('setoran')];
    final k = _db.collection('mk_setoran');
    final r = await Future.wait([_ambil(k.where('jenis', isEqualTo: 'tasmi')), _ambil(k.where('sesudah', isGreaterThanOrEqualTo: 300))]);
    return [...{...r[0], ...r[1]}.values];
  }

  /// Profil ustadz yang berisi tanggal lahir (milad) atau disembunyikan dari wali.
  static Future<Map<String, Dok>> profilKabar() async {
    if (Toko.i._uji) return {for (final d in L.all('profil')) '${d['id']}': d};
    final k = _db.collection('mk_profil');
    final r = await Future.wait([_ambil(k.where('tglLahir', isGreaterThan: '')), _ambil(k.where('privatKabar', isEqualTo: true))]);
    return {
      for (final e in {...r[0], ...r[1]}.entries)
        e.key: {for (final x in const ['tglLahir', 'privatKabar']) x: e.value[x]}
    };
  }

  static Future<Dok?> satu(String kol, String id) async {
    if (Toko.i._uji) return L.get(kol, id);
    final d = await _tunggu(_db.collection('mk_$kol').doc(id).get());
    return d.exists ? {...(Toko._polos(d.data()) as Map).cast<String, dynamic>(), 'id': id} : null;
  }

  /// Mengikuti perubahan satu dokumen.
  static Stream<Dok?> dengar(String kol, String id) => Toko.i._uji
      ? Stream.value(L.get(kol, id))
      : _db.collection('mk_$kol').doc(id).snapshots().map((d) => d.exists ? {...(Toko._polos(d.data()) as Map).cast<String, dynamic>(), 'id': id} : null);

  /// Penilaian aplikasi: satu per HP, idnya uid sesi HP ini.
  static Future<void> tulisUlasan(Dok d) async {
    if (Toko.i._uji) return Toko.i._tulisUji('ulasan', 'uji', d);
    final u = (await _refSesi()).id;
    await tulis((t) => t.set(_db.collection('mk_ulasan').doc(u), {...d, 'ubah': FieldValue.serverTimestamp()}));
  }

  /// Akun yang sedang masuk (untuk hak koreksi dan riwayat perubahan). Wali: id w_<santri>, tanpa peran.
  static Pengguna? aktif;

  static Future<(String, Pengguna)> _muatStaf(String u) async {
    final q = await _tunggu(_db.collection('mk_staffEdit').where('username', isEqualTo: u).get());
    if (q.docs.isEmpty) throw GagalMasuk('Profil akun belum ada di database. Masuk sekali lewat web, atau hubungi Admin.');
    if (akunTinggi([...?q.docs.first.data()['roles'] as List?].whereType<String>())) {
      try {
        serverAktif = (await _tunggu(_db.collection('mk_server').doc('aktif').get(const GetOptions(source: Source.server)))).exists;
      } catch (e) {
        debugPrint('akun server: $e'); // yang terakhir diketahui tetap dipakai; haknya diputuskan database
      }
    }
    return (q.docs.first.id, aktif = penggunaStaf(q.docs.first.id, q.docs.first.data(), u));
  }

  /// Aturan database yang mengenal Akun Server menutup mk_serverUji untuk siapa pun; aturan lama membukanya untuk staf.
  /// 'siap', 'lama', atau 'putus' (src/server_akun.js).
  static Future<String> aturanServer() async {
    if (Toko.i._uji) return 'siap';
    try {
      await _tunggu(_db.collection('mk_serverUji').doc('x').get(const GetOptions(source: Source.server)));
      return 'lama';
    } on FirebaseException catch (e) {
      return e.code == 'permission-denied' ? 'siap' : 'putus';
    } catch (_) {
      return 'putus';
    }
  }

  static bool _mengaktifkan = false;

  /// Akun Server masuk pertama kali: akun Admin yang ada ditandai dulu (sandinya lalu hanya diatur Server), kemudian pembagiannya berlaku.
  static Future<void> aktifkanServer(Pengguna p) async {
    if (_mengaktifkan || serverAktif || !p.peran.contains('server') || Toko.i._uji) return;
    _mengaktifkan = true;
    try {
      if (await aturanServer() != 'siap') return;
      final r = await Future.wait([_ambil(_db.collection('mk_staffEdit')), _ambil(_db.collection('mk_akun'))]);
      for (final g in r[0].values) {
        final peran = L.peran(g), u = '${g['username'] ?? ''}';
        if (g['id'] == p.id || !akunTinggi(peran) || !r[1].containsKey(u)) continue;
        await _tunggu(_db.collection('mk_akun').doc(u).set({'tk': peran.contains('server') ? 'server' : 'admin'}, SetOptions(merge: true)));
      }
      await _tunggu(_db.collection('mk_server').doc('aktif').set({'oleh': p.id, 'ts': DateTime.now().millisecondsSinceEpoch}));
      serverAktif = true;
    } catch (e) {
      debugPrint('Akun Server belum aktif: $e'); // dicoba lagi saat aplikasi dibuka atau sambungan pulih
    } finally {
      _mengaktifkan = false;
    }
  }

  /// Akun staf dari isi mk_staffEdit, baik dari server maupun dari simpanan di HP.
  static Pengguna penggunaStaf(String id, Dok d, String u) {
    if (d['hapus'] == true || d['nonaktif'] == true) throw GagalMasuk('Username atau kata sandi salah.');
    final peran = (d['roles'] as List? ?? const []).whereType<String>().toList();
    final mengajar = (d['ajar'] as List? ?? const []).isNotEmpty || peran.contains('guru_tahfidz');
    final ajar = [
      for (final a in (d['ajar'] as List? ?? const []))
        if (a is List && a.length > 1) ('${a[0]}', '${a[1]}') else if (a is Map && a['_arr'] is List) ('${(a['_arr'] as List)[0]}', '${(a['_arr'] as List)[1]}')
    ];
    final tab = tabStaf(peran, mengajar);
    _dokAkun = {'jenis': 'staff', 'id': id, 'u': u, 'server': serverAktif, 'dok': Simpanan.saring('staffEdit', {id: d})[id]};
    return Pengguna(
        id: id,
        wali: false,
        nama: (d['pendek'] ?? d['nama'] ?? u) as String,
        keterangan: peran.map((r) => namaPeran[r]).whereType<String>().join(' · '),
        menu: Pengguna._menuAkun(peran, ajar, tab),
        tab: tab,
        peran: peran,
        pondok: d['pondok'] as String?,
        mudirPondok: d['mudirPondok'] as String?,
        ajar: ajar,
      );
  }

  /// Keterangan akun yang sedang terbuka, untuk membukanya lagi tanpa internet. Tanpa sandi dan tanpa kode wali.
  static Map<String, dynamic>? _dokAkun;

  static Future<Pengguna> _muatWali(String kode) async {
    final k = await _tunggu(_db.collection('mk_kodeWali').doc(kode).get());
    final santri = k.data()?['santri'] as String?;
    if (santri == null) throw GagalMasuk('Username atau kata sandi salah.');
    final d = (await _tunggu(_db.collection('mk_santriEdit').doc(santri).get())).data() ?? const {};
    return aktif = penggunaWali(santri, d);
  }

  static Pengguna penggunaWali(String santri, Dok d) {
    final kelas = d['kelas'];
    _dokAkun = {'jenis': 'wali', 'id': santri, 'dok': {for (final k in const ['nama', 'panggilan', 'kelas']) if (d[k] != null) k: d[k]}};
    return Pengguna(
      id: 'w_$santri',
      wali: true,
      nama: (d['panggilan'] ?? d['nama'] ?? 'Ananda') as String,
      keterangan: 'Wali santri${kelas != null ? ' · Kelas $kelas' : ''}',
      menu: menuWali(),
      tab: tabWali,
    );
  }

  /// Tanggal & jam pondok. Uji otomatis memakai tanggal tetap (hari Senin tanpa libur) agar hasilnya tidak bergantung hari.
  static DateTime sekarang() => jamUji ?? (_uji ? DateTime.utc(2027, 1, 11, 5, 30) : sekarangWib());
  static DateTime? jamUji;

  /// Jam berjalan untuk kartu sholat; saat uji mengikuti tanggal tetap.
  static DateTime sekarangJalan() => _uji ? sekarang() : sekarangWib();

  /// Seluruh koleksi [kol] (tanpa awalan mk_), atau yang lolos [saring]; saat uji tanpa server dibaca dari data contoh.
  /// [kunci] = nama simpanan di HP untuk kueri tersaring; tanpa itu hasil tersaring tidak bisa dibuka luring.
  static Future<Map<String, Dok>> _isi(String kol, [Query<Map<String, dynamic>> Function(Query<Map<String, dynamic>>)? saring, bool Function(Dok)? cocok, String? kunci]) async {
    if (Toko.i._uji) return {for (final d in L.all(kol)) if (cocok == null || cocok(d)) '${d['id']}': d};
    final q = _db.collection('mk_$kol');
    return saring != null && kunci == null ? _koleksi(saring(q)) : Luring.ambil(kunci ?? kol, () => _koleksi(saring == null ? q : saring(q)));
  }

  /// Surat izin yang masih berlaku dan yang keluarnya 45 hari terakhir: cukup untuk mengunci absen tanpa membaca seluruh koleksi.
  static Future<Map<String, Dok>> _izinDekat() async {
    if (Toko.i._uji) return _isi('izin');
    final sejak = sekarang().subtract(const Duration(days: 45, hours: 7)).toIso8601String(), l = await Future.wait([
      _isi('izin', (q) => q.where('keluar', isGreaterThanOrEqualTo: sejak), null, 'izin@dekat'),
      _isi('izin', (q) => q.where('status', isEqualTo: 'aktif'), null, 'izin@aktif'),
    ]);
    return {...l[0], ...l[1]};
  }

  static Future<Map<String, Dok>> _koleksi(Query<Map<String, dynamic>> q) async {
    // Harus dari server: daftar santri atau kalender yang tidak lengkap bisa membuat absen salah.
    final hasil = await _tunggu(q.get(const GetOptions(source: Source.server)));
    return {for (final d in hasil.docs) d.id: d.data()};
  }

  /// Sama dengan web: nama halaqah mengikuti nama pendek gurunya, kecuali Admin menetapkan namanya.
  static Future<String> _namaHalaqah(Dok h, String idGuru) async {
    if (h['namaTetap'] != true) {
      final staf = Toko.i._uji ? L.get('staffEdit', idGuru) : await Luring.dokumen('staffEdit', idGuru);
      final pendek = '${staf?['pendek'] ?? ''}';
      if (pendek.isNotEmpty) return 'Halaqah $pendek';
    }
    return '${h['nama'] ?? 'Halaqah'}';
  }

  /// Halaqah yang dipegang guru ini beserta santrinya; null = akun ini tidak punya halaqah. [halaqah] = halaqah ustadz yang sedang
  /// digantikan; [sid] = santri yang diisi, dipakai bila ia tidak ada di halaqah guru ini.
  static Future<Halaqah?> muatHalaqah(String idGuru, {String? halaqah, String? sid, String? tanggal}) async {
    final edit = await _isi('halaqahEdit');
    final semua = gabungMaster(halaqahBawaan, edit);
    var h = semua.where((x) => halaqah != null ? x['id'] == halaqah : x['guru'] == idGuru).firstOrNull;
    if (h == null && sid == null) return null;
    final asrama = gabungMaster(asramaBawaan, await _isi('asramaEdit')), daftar = await _isi('santriEdit');
    var santri = h == null ? <Santri>[] : santriHalaqah(h['id'] as String, daftar, semua, asrama);
    if (sid != null && !santri.any((s) => s.id == sid)) {
      h = semua.where((x) => santriHalaqah('${x['id']}', daftar, semua, asrama).any((s) => s.id == sid)).firstOrNull;
      if (h == null) return null;
      santri = santriHalaqah('${h['id']}', daftar, semua, asrama);
    }
    if (h == null) return null;
    final tgl = tanggal == null ? sekarang() : DateTime.parse('${tanggal}T00:00:00Z');
    final kalender = await _isi('kalender');
    final izin = tanggal == null ? await _izinDekat() : await _isi('izin');
    final s = sesiAktif(tgl, pondokHalaqah(h, asrama), kalender);
    return Halaqah(
      id: h['id'] as String,
      nama: await _namaHalaqah(h, '${h['guru'] ?? idGuru}'),
      idGuru: idGuru,
      tanggal: tgl,
      santri: santri,
      sesi: s.sesi,
      alasanLibur: s.alasan,
      surat: SuratIzin(izin),
      pondok: pondokHalaqah(h, asrama),
      kalender: kalender,
    );
  }

  /// Dokumen milik santri halaqah ini (kueri `in` dibatasi 30 nilai).
  static Future<Map<String, Dok>> _milikSantri(String koleksi, List<String> ids) async {
    if (Toko.i._uji) return _isi(koleksi.substring(3), null, (d) => ids.contains(d['santri']));
    final urut = [...ids]..sort(), kol = koleksi.substring(3);
    final hasil = await Luring.ambil('$kol@${Simpanan.sidikAkun(urut.join(','))}', () async {
      final hasil = <String, Dok>{};
      for (var i = 0; i < urut.length; i += 30) {
        hasil.addAll(await _koleksi(_db.collection(koleksi).where('santri', whereIn: urut.sublist(i, min(i + 30, urut.length)))));
      }
      return hasil;
    });
    return Antrean.tempel(kol, hasil, (d) => ids.contains(d['santri']));
  }

  /// Halaqah beserta data tahfidz santrinya.
  static Future<Tahfidz?> muatTahfidz(String idGuru, {String? halaqah, String? sid}) async {
    final h = await muatHalaqah(idGuru, halaqah: halaqah, sid: sid);
    if (h == null) return null;
    final ids = [for (final s in h.santri) s.id];
    final setoran = {for (final e in (await _milikSantri('mk_setoran', ids)).entries) e.key: {...e.value, 'id': e.key}};
    final tahsin = await _milikSantri('mk_tahsin', ids);
    final dataAwal = await _isi('dataAwal');
    final tahsinAwal = await _isi('tahsinAwal');
    return Tahfidz(h, [
      for (final s in h.santri)
        SantriHafalan(
          s,
          dataAwal[s.id] ?? (s.data['awal'] as Map?)?.cast<String, dynamic>(),
          urutWaktu(setoran.values.where((r) => r['santri'] == s.id)),
          masihIqra(tahsinAwal[s.id] ?? (s.data['tahsin'] as Map?)?.cast<String, dynamic>(), urutWaktu(tahsin.values.where((r) => r['santri'] == s.id))),
        ),
    ]);
  }

  /// Simpan satu setoran lewat antrean: tertulis di HP dulu, lalu dikirim. [id] dibuat sekali saat formulirnya dibuka, jadi
  /// menekan Simpan berulang tetap satu catatan. Sebelum masuk ke server, data santri dibaca ulang ([Luring.kirim]).
  static Future<HasilKirim> simpanSetoran(SantriHafalan s, String id, Map<String, dynamic> isi, String judul) => Antrean.tambah(Isian(
      jenis: 'setoran', col: 'setoran', id: id, judul: judul, awal: s.awal, data: {...isi, 'santri': s.santri.id, 'ts': DateTime.now().millisecondsSinceEpoch}));

  /// Peran yang boleh mengoreksi isian orang lain (PENGAWAS di src/s_koreksi.js).
  static const _pengawas = ['mudir', 'wadir_tahfidz', 'wadir_kurikulum', 'wadir_kesantrian'];
  /// Riwayat perubahan satu data (mk_log), terbaru dulu. Kolom 'id' tetap id data yang diubah.
  static Future<List<Dok>> jejakData(String col, String id) async {
    if (Toko.i._uji) return [for (final d in L.all('log')) if (d['id'] == id && d['col'] == col) d];
    final q = await _db.collection('mk_log').where('id', isEqualTo: id).get();
    return [for (final d in q.docs) if (d.data()['col'] == col) d.data()]..sort((a, b) => ((b['ts'] as num?) ?? 0).compareTo((a['ts'] as num?) ?? 0));
  }

  static bool bolehUbah(Dok r) => aktif != null && (r['guru'] == aktif!.id || r['oleh'] == aktif!.id || aktif!.peran.any(_pengawas.contains));

  /// Koreksi ([baru] diisi) atau hapus ([baru] null) satu setoran, sekaligus mencatatnya di riwayat perubahan (mk_log),
  /// dengan bentuk yang sama dengan web. false = tidak jadi: datanya sudah berubah, atau ada setoran yang lebih baru.
  static Future<bool> koreksiSetoran(SantriHafalan s, Dok lama, Map<String, dynamic>? baru, String ket) async {
    final id = '${lama['id']}';
    final kini = await _koleksi(_db.collection('mk_setoran').where('santri', isEqualTo: s.santri.id));
    final dok = kini[id];
    if (dok == null || !sidikIsi(dok, lama) || !setoranTerakhir({...dok, 'id': id}, [for (final e in kini.entries) {...e.value, 'id': e.key}])) return false;
    final ref = _db.collection('mk_setoran').doc(id);
    final log = _catatan(baru == null ? 'hapus' : 'ubah', id, ket, s,
        pemilik: '${dok['guru'] ?? dok['oleh'] ?? ''}', beda: baru == null ? const [] : bedaSetoran(dok, baru), data: baru == null ? salinanHapus(dok) : null), rl = _db.collection('mk_log').doc(idBaru('l'));
    await tulis((t) {
      baru == null ? t.delete(ref) : t.set(ref, baru);
      t.set(rl, log);
    });
    return true;
  }

  static Map<String, dynamic> _catatan(String aksi, String id, String ket, SantriHafalan s, {String pemilik = '', List<Map<String, String>> beda = const [], Map<String, dynamic>? data}) {
    return {
      'aksi': aksi,
      'col': 'setoran',
      'id': id,
      'ket': ket.length > 200 ? ket.substring(0, 200) : ket,
      'pemilik': pemilik,
      'santri': s.santri.id,
      'pondok': pondokSantri({'kelas': s.santri.kelas}),
      'beda': beda.take(40).toList(),
      'nBeda': beda.length,
      if (data != null) 'data': data,
      'oleh': aktif!.id,
      'ts': DateTime.now().millisecondsSinceEpoch,
    };
  }

  /// "Lewati tasmi' dulu": juz tetap tercatat belum ditasmi'.
  static Future<HasilKirim> lewatiTasmi(SantriHafalan s, String id, String tanggal, String guru, String ket) => Antrean.tambah(Isian(
      jenis: 'setoran', col: 'setoran', id: id, judul: ket, awal: s.awal,
      data: {'santri': s.santri.id, 'jenis': 'lewatiTasmi', 'tanggal': tanggal, 'juz': s.h.aktif, 'guru': guru, 'ts': DateTime.now().millisecondsSinceEpoch},
      ikut: [{'col': 'log', 'id': idBaru('l'), 'data': _catatan('tambah', '', ket, s)}]));

  static Future<void> simpanRencana(String sid, String pekan, int baris, List<int> murojaah) async {
    final id = '${sid}_$pekan', dasar = Antrean.tempel('rencana', {if (await Luring.dokumen('rencana', id) case final d?) id: d})[id];
    await Luring.isian('rencana', id, dasar: dasar, judul: 'Rencana pekan $pekan',
        data: {'santri': sid, 'pekan': pekan, 'baris': baris, 'murojaah': murojaah, 'oleh': aktif!.id, 'ts': DateTime.now().millisecondsSinceEpoch});
  }

  static Future<void> pakaiUsulan(String sid, String pekan) => tulis((t) => t.delete(_db.collection('mk_rencana').doc('${sid}_$pekan')));

  /// Isian yang sudah tersimpan untuk sesi ini (dari web atau aplikasi), termasuk yang masih menunggu dikirim; null = belum diisi.
  static Future<Absen?> absenTersimpan(Halaqah h, String sesi) async {
    final id = '${h.id}_${ymd(h.tanggal)}_$sesi';
    final d = Toko.i._uji ? L.get('absenHalaqah', id) : Antrean.tempel('absenHalaqah', await Luring.absen(id))[id];
    if (d == null) return null;
    final ts = d['ts'];
    final t = ymd(h.tanggal), jam = h.jam(sesi);
    return Absen({
      for (final sid in {for (final s in h.santri) s.id, for (final k in ((d['status'] as Map?) ?? const {}).keys) '$k'})
        if (h.surat.status(d, sid, t, jam) case final v?) sid: v
    }, '${d['guru'] ?? ''}', ts is num ? ts.toInt() : null, menunggu: d['_antre'] == true);
  }

  /// Simpan absen baru dengan bentuk dokumen yang sama dengan web. Tidak pernah menimpa isian orang lain: bila sudah ada,
  /// hasilnya bentrok dan isian ini menunggu keputusan ustadz. [ts] = waktu isian lama saat yang masih menunggu diperbaiki.
  static Future<HasilKirim> simpanAbsen(Halaqah h, String sesi, Map<String, String> status, {int? ts}) {
    final x = statusSimpan(status), t = ymd(h.tanggal), jam = h.jam(sesi);
    final surat = {for (final e in status.entries) if (h.surat.tanda(null, e.key, e.value, t, jam) case final id?) e.key: id};
    return Antrean.tambah(Isian(
      jenis: 'absen', col: 'absenHalaqah', id: '${h.id}_${ymd(h.tanggal)}_$sesi', judul: 'Absen $sesi · ${h.nama} · ${tglPendek(h.tanggal)}',
      data: {'halaqah': h.id, 'tanggal': ymd(h.tanggal), 'sesi': sesi, 'status': x.status, if (x.telat.isNotEmpty) 'telat': x.telat, if (surat.isNotEmpty) 'surat': surat, 'guru': h.idGuru, 'ts': ts ?? DateTime.now().millisecondsSinceEpoch}));
  }

  /// Konfirmasi infaq: bentuk dokumen sama dengan web (mk_infaq, mk_infaqBukti). Uangnya tidak lewat aplikasi.
  static Future<void> kirimInfaq({required String nama, required bool sembunyi, required String hp, required String email, required int jumlah, required String peran, List<int>? bukti}) async {
    String potong(String s, int n) => s.length > n ? s.substring(0, n) : s;
    final ts = DateTime.now().millisecondsSinceEpoch;
    final isi = {
      'bukti': bukti != null, 'nama': potong(nama, 60), 'sembunyi': sembunyi, 'hp': potong(hp, 20), 'email': potong(email, 120),
      'ket': '', 'jml': jumlah, 'ts': ts, 'peran': peran, 'status': 'baru',
    };
    final foto = bukti == null ? null : base64Encode(bukti);
    await Simpan.sekali('inf', {...isi, 'foto': foto}, (id) async {
      final ulang = !_infaqDicoba.add(id);
      try {
        await tulis((t) {
          if (foto != null) t.set(_db.collection('mk_infaqBukti').doc(id), {'foto': 'data:image/jpeg;base64,$foto', 'ts': ts});
          t.set(_db.collection('mk_infaq').doc(id), isi);
        });
      } on FirebaseException catch (e) {
        // kiriman ulang yang ditolak = yang pertama sudah sampai (konfirmasi tidak boleh ditulis dua kali)
        if (e.code != 'permission-denied') rethrow;
        if (!ulang) {
          _infaqDicoba.remove(id);
          rethrow;
        }
      }
    });
  }

  static final _infaqDicoba = <String>{};

  /// Infaq yang sudah diterima (hanya nama dan jumlah), terbaru dulu: 50 terakhir, atau semuanya [sejak] waktu itu. null = belum bisa dimuat.
  static Future<List<Dok>?> infaqTerbaru({int? sejak}) async {
    if (Toko.i._uji) return [for (final x in L.all('infaqTampil')) if ((x['ts'] as num) >= (sejak ?? 0)) x]..sort((a, b) => (b['ts'] as num).compareTo(a['ts'] as num));
    try {
      final k = _db.collection('mk_infaqTampil').orderBy('ts', descending: true);
      final q = await _tunggu((sejak == null ? k.limit(50) : k.where('ts', isGreaterThanOrEqualTo: sejak)).get());
      return [for (final d in q.docs) d.data()];
    } catch (e) {
      debugPrint('infaq terbaru: $e');
      return null;
    }
  }

  /// Angka merah dan "Tugas hari ini" untuk Beranda staf. Hanya membaca.
  static Future<IsiBeranda> muatBeranda(Pengguna p) async {
    final b = BahanBeranda()
      ..id = p.id
      ..peran = p.peran
      ..pondok = p.pondok
      ..mudirPondok = p.mudirPondok
      ..kini = sekarang();
    final tgl = ymd(b.kini);
    // Koleksi yang tidak boleh dibaca peran ini dianggap kosong; kegagalan lain (tanpa sinyal) diteruskan.
    final contoh = Toko.i._uji; // gambar layar tanpa server: isi dari Toko
    Future<Map<String, Dok>> baca(String kol, [Query<Map<String, dynamic>> Function(Query<Map<String, dynamic>>)? saring]) async {
      if (contoh) return {for (final d in L.all(kol)) '${d['id']}': d};
      try {
        final q = _db.collection('mk_$kol'), ambil = saring == null ? q : saring(q);
        final isi = await Luring.ambil(saring == null ? kol : '$kol@beranda', () => _koleksi(ambil));
        return kol == 'absenHalaqah' ? Antrean.tempel(kol, isi) : isi;
      } on FirebaseException catch (e) {
        if (e.code != 'permission-denied') rethrow;
        debugPrint('beranda: ${e.message}');
        return {};
      } catch (_) {
        // catatan sakit dan cek kesehatan memang tidak disimpan di HP; tanpa internet bagian itu kosong, sisanya tetap tampil
        if (Simpanan.kolom.containsKey(kol) || !Sambungan.putus.value) rethrow;
        return {};
      }
    }

    Future<Dok?> satu(String koleksi, String id) async => contoh ? L.get(koleksi.substring(3), id) : await Luring.dokumen(koleksi.substring(3), id);
    final dasar = await Future.wait([
      baca('halaqahEdit'),
      baca('asramaEdit'),
      baca('santriEdit'),
      baca('kalender'),
      _izinDekat(),
      baca('izinGuru'),
      baca('jadwal'),
      baca('absenHalaqah', (q) => q.where('tanggal', isGreaterThanOrEqualTo: tambahHari(tgl, -21))),
      baca('absenKelas', (q) => q.where('tanggal', isGreaterThanOrEqualTo: tambahHari(tgl, -21))),
      baca('staffEdit'),
      baca('sakit'),
      baca('mutLibur'),
    ]);
    pasangKoreksiHijri(dasar[3]['setelan']?['hijriAwal']);
    p.pakaiJadwal(dasar[6]);
    b
      ..halaqah = gabungMaster(halaqahBawaan, dasar[0])
      ..asrama = gabungMaster(asramaBawaan, dasar[1])
      ..santri = dasar[2]
      ..kalender = dasar[3]
      ..izin = dasar[4]
      ..izinGuru = dasar[5]
      ..jadwal = dasar[6]
      ..absenHalaqah = dasar[7]
      ..absenKelas = dasar[8]
      ..staf = dasar[9]
      ..sakit = dasar[10]
      ..mutLibur = dasar[11];
    // Santri halaqah sendiri dan halaqah yang digantikan hari ini.
    final guru = {p.id, for (final i in b.izinGuru.values) if (i['pengganti'] == p.id && i['tanggal'] == tgl) '${i['guru']}'};
    final ids = <String>[
      for (final h in b.halaqah)
        if (guru.contains(h['guru']))
          for (final s in santriHalaqah(h['id'] as String, b.santri, b.halaqah, b.asrama)) s.id
    ];
    if (ids.isNotEmpty) {
      b
        ..setoran = contoh ? {for (final d in L.all('setoran')) if (ids.contains(d['santri'])) '${d['id']}': d} : await _milikSantri('mk_setoran', ids)
        ..dataAwal = await baca('dataAwal');
    }
    final asrama = b.asrama.where((a) => a['musyrif'] == p.id).firstOrNull;
    if (asrama != null) {
      final anggota = [for (final e in b.santri.entries) if (e.value['hapus'] != true && e.value['asrama'] == asrama['id']) e.key];
      final isi = await Future.wait([for (final s in anggota) satu('mk_mutabaah', '${s}_$tgl')]);
      b
        ..mutabaah = {for (var i = 0; i < anggota.length; i++) if (isi[i] != null) '${anggota[i]}_$tgl': isi[i]!}
        ..khidmah = await satu('mk_khidmah', '${p.id}_$tgl');
    }
    if (p.peran.any(const ['wadir_kesantrian', 'musyrif', 'petugas_kesehatan'].contains)) {
      b.cekSehat = await baca('cekSehat', (q) => q.where('bulan', isEqualTo: tgl.substring(0, 7)));
    }
    return susunBeranda(b);
  }

  /// Isi kartu Kuis dan Kajian Islami. Gagal dibaca = kartunya kosong, Beranda tetap jalan.
  static Future<({int? skor, List<Map<String, dynamic>> video, List<Map<String, dynamic>> artikel})> muatKartu(String id) async {
    Future<Dok?> satu(String koleksi, String dok) async {
      if (Toko.i._uji) return L.get(koleksi.substring(3), dok);
      try {
        return (await _tunggu(_db.collection(koleksi).doc(dok).get())).data();
      } catch (e) {
        debugPrint('kartu $koleksi: $e');
        return null;
      }
    }

    final d = await Future.wait([
      satu('mk_kuis', '${putaranKuis(sekarang()).putaran}__$id'),
      satu('mk_video', 'daftar'),
      satu('mk_video', 'manual'),
      satu('mk_artikel', 'daftar'),
      satu('mk_artikel', 'manual'),
    ]);
    List<Map<String, dynamic>> isi(Dok? x, String k) => [for (final v in (x?[k] as List?) ?? const []) if (v is Map) v.cast<String, dynamic>()];
    int waktu(Map<String, dynamic> x) => (x['t'] as num?)?.toInt() ?? 0;
    final sembunyi = {...((d[2]?['sembunyi'] as List?) ?? const [])};
    final sudah = <Object?>{};
    final video = [for (final v in [...isi(d[2], 'item'), ...isi(d[1], 'item')]) if (!sembunyi.contains(v['i']) && sudah.add(v['i']) && !(v['l'] == 1 || v['l'] == true || ((v['d'] as num?) ?? 0) > 3600)) v]..sort((a, b) => waktu(b) - waktu(a)); // Beranda tanpa siaran langsung dan video lebih dari 1 jam
    final artikel = [...isi(d[3], 'item'), ...isi(d[4], 'item')]..sort((a, b) => waktu(b) - waktu(a));
    return (skor: (d[0]?['skor'] as num?)?.toInt(), video: video, artikel: artikel);
  }

  // ---------- tanpa akun (tamu): hanya salinan umum mk_publik yang dibaca ----------
  /// Kabar umum terbaru. Diikuti terus supaya jumlah suka dan kabar baru ikut berubah.
  static Stream<List<Dok>> publik(int n) => Toko.i._uji
      ? Stream.value(([for (final x in L.all('publik')) if ((x['waktu'] as num) >= 0) x]..sort((a, b) => (b['waktu'] as num).compareTo(a['waktu'] as num))).take(n).toList())
      : _db.collection('mk_publik').where('waktu', isGreaterThanOrEqualTo: 0).orderBy('waktu', descending: true).limit(n).snapshots().map((s) => [
            for (final d in s.docs) {...(Toko._polos(d.data()) as Map).cast<String, dynamic>(), 'id': d.id},
          ]);

  /// Nomor acak HP ini; sesi tanpa nama dibuat bila belum ada.
  static Future<String> sesiTamu() async => Toko.i._uji ? 'uji' : (await _refSesi()).id;

  /// Suka dari tamu: satu per HP, ditulis bersama jumlahnya (aturan database menolak bila tidak sepasang).
  static Future<void> sukaTamu(String kabar, bool ya) async {
    if (Toko.i._uji) return;
    final u = (await _refSesi()).id, r = _db.collection('mk_sukaTamu').doc('${kabar}__$u');
    await tulis((t) {
      ya ? t.set(r, {'kabar': kabar, 'uid': u, 'ts': DateTime.now().millisecondsSinceEpoch}) : t.delete(r);
      t.update(_db.collection('mk_publik').doc(kabar), {'nTamu': FieldValue.increment(ya ? 1 : -1)});
    });
  }

  /// Nama tamu (ditanya sekali sebelum Games Islami), hanya dibaca pemiliknya dan Admin.
  static Future<void> tulisTamu(Dok d) async {
    if (Toko.i._uji) return;
    final u = (await _refSesi()).id;
    await tulis((t) => t.set(_db.collection('mk_tamu').doc(u), d));
  }

  /// Dokumen kecil milik HP atau akun ini (alamat notifikasi, tautan Google): langsung ke server, tidak pernah diantrekan. null = hapus.
  static Future<void> tulisLangsung(String kol, String id, Dok? isi) async {
    if (Toko.i._uji) return;
    final ref = _db.collection('mk_$kol').doc(id);
    await tulis((t) => isi == null ? t.delete(ref) : t.set(ref, isi));
  }

  /// Menambah angka-angka [naik] (boleh bertingkat) di satu dokumen, jadi beberapa HP satu akun terjumlah (tambahDoc di web).
  static Future<void> tambahAngka(String kol, String id, Dok tetap, Map<String, Object?> naik) async {
    if (Toko.i._uji) return;
    Object ubah(Object? v) => v is num ? FieldValue.increment(v) : {for (final e in (v as Map).entries) '${e.key}': ubah(e.value)};
    await tulis((t) => t.set(_db.collection('mk_$kol').doc(id), {...tetap, for (final e in naik.entries) e.key: ubah(e.value)}, SetOptions(merge: true)));
  }

  /// Menitipkan permintaan di kotak HP ini dan menunggu jawaban server: `mk_[kol]/<HP ini>/m/[id]`, jawabannya di kolom `hasil`.
  static Future<Dok> mintaServer(String kol, String id, Dok isi) async {
    final ref = _db.collection('mk_$kol').doc((await _refSesi()).id).collection('m').doc(id);
    await tulis((t) => t.set(ref, isi));
    final d = await ref.snapshots().map((x) => x.data()?['hasil']).firstWhere((h) => h is Map).timeout(const Duration(seconds: 25));
    return (d as Map).cast<String, dynamic>();
  }

  /// Hitungan pertanyaan Asisten AI hari ini di server: hanya boleh naik satu-satu (firestore.rules).
  static Future<void> tambahJatahAi(String id, int hari, int maks) async {
    if (Toko.i._uji) return;
    final ref = _db.collection('mk_aiJatah').doc(id);
    await _tunggu(_db.runTransaction<void>((t) async {
      final n = (angka((await t.get(ref)).data()?['n']) ?? 0).toInt() + 1;
      if (n <= maks) t.set(ref, {'n': n, 'hari': hari});
    }));
  }

  static Future<void> keluar({bool dinonaktifkan = false}) async {
    await Catat.tutup();
    Toko.i.tutup();
    _foto.clear();
    tandaSandi = '';
    // salinan di HP dihapus lebih dulu, supaya tetap bersih walau tanpa internet
    await Hp.siap();
    await Hp.tulis(_tundaKeluar, '1');
    await Hp.tulis('mk_ai_obrolan', null);
    await (dinonaktifkan ? Luring.hapus() : Luring.tutup());
    await _hapusSesi();
  }

  static const _tundaKeluar = 'mk_keluar_tertunda';

  static Future<void> _hapusSesi() async {
    try {
      final ref = await _refSesi();
      await tulis((t) => t.delete(ref)).timeout(const Duration(seconds: 6));
      await Hp.tulis(_tundaKeluar, null);
    } catch (e) {
      debugPrint('sesi belum terhapus: $e');
    }
  }

  /// Satu-satunya jalan menulis ke database: berhasil utuh di server atau galat. `set()` dan `commit()` biasa tidak dipakai karena
  /// kirimannya tetap menunggu di memori sesudah layar berkata "belum tersimpan", lalu terkirim diam-diam menjadi catatan dobel.
  /// Apakah catatan itu sudah ada di server; yang tidak boleh dibaca akun ini dianggap belum ada.
  static Future<bool> adaDiServer(String kol, String id) async {
    if (Toko.i._uji) return L.get(kol, id) != null;
    try {
      return (await _tunggu(_db.collection('mk_$kol').doc(id).get(const GetOptions(source: Source.server)))).exists;
    } on FirebaseException catch (e) {
      if (e.code == 'permission-denied') return false;
      rethrow;
    }
  }

  static Future<void> tulis(void Function(Transaction t) isi) =>
      _tunggu(_db.runTransaction<void>((t) async => isi(t), timeout: const Duration(seconds: 14)));
}
