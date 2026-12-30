// Menyalin data pondok yang dipakai akun ini ke HP sesudah masuk, tanpa menunggu menunya dibuka, supaya siap saat sinyal hilang.
part of 'data.dart';

abstract final class BekalData {
  static const _stempel = 'mq:bekal-data', _gudang = FlutterSecureStorage(), _namaKunci = 'mq-simpanan';
  static bool _sedang = false;
  static Timer? _jam;

  /// Kunci enkripsi simpanan. Diganti setiap keluar akun, jadi salinan lama tidak bisa dibuka lagi.
  static Future<List<int>?> kunci({bool baru = false}) async {
    if (baru) {
      await _gudang.delete(key: _namaKunci);
      return null;
    }
    final ada = await _gudang.read(key: _namaKunci);
    if (ada != null) return base64Decode(ada);
    final acak = Random.secure(), k = [for (var i = 0; i < 32; i++) acak.nextInt(256)];
    await _gudang.write(key: _namaKunci, value: base64Encode(k));
    return k;
  }

  static void mulai({bool ulang = false}) {
    if (Toko.i._uji) return;
    _jam?.cancel();
    _jam = Timer(const Duration(seconds: 6), () => jalan(ulang: ulang)); // Beranda didahulukan
  }

  static const _induk = ['santriEdit', 'staffEdit', 'halaqahEdit', 'asramaEdit'];

  /// Koleksi yang dipakai layar-layar akun ini, yang paling sering dibuka lebih dulu.
  @visibleForTesting
  static List<String> koleksi(Pengguna p) {
    bool ada(List<String> l) => p.peran.any(l.contains);
    const kabar = ['santriRingkas', 'album', 'alumniKabar', 'kabarReaksi', 'kabarKomen', 'komenSuka', 'kabarAksi', 'story', 'storyLihat', 'sorotan', 'dokumen'];
    if (p.wali) {
      return [
        ..._induk.skip(1), 'kalender', 'jadwal', 'pengumuman', 'setoran', 'dataAwal', 'target', 'tahsin', 'tahsinAwal', 'absenHalaqah', 'absenKelas', 'izin', 'izinGuru',
        'mutabaah', 'mutLibur', 'bap', 'prestasi', 'izinAju', 'cekSehat', 'simakRumah', 'saran', 'survei', 'surveiJawab', ...kabar, //
      ];
    }
    final semua = ada(const ['mudir', 'yayasan', 'wadir_tahfidz', 'wadir_kurikulum', 'wadir_kesantrian']);
    return {
      ..._induk, 'kalender', 'jadwal', 'izin', 'izinGuru', 'pengumuman', 'sakit',
      if (semua || ada(const ['guru_tahfidz', 'musyrif'])) ...['absenHalaqah', 'setoran', 'dataAwal', 'tahsinAwal', 'tahsin', 'target', 'rencana', 'nilaiTahfidz'],
      if (semua || ada(const ['guru_mapel'])) ...['absenKelas', 'nilaiMapel', 'silabus'],
      if (semua || ada(const ['musyrif'])) ...['mutabaah', 'mutLibur', 'khidmah', 'izinAju', 'prestasi', 'raporCatatan', 'absenKelas', 'nilaiMapel'],
      // aturan database menolak yang tidak berhak, dan yang ditolak tidak pernah tersimpan
      if (ada(const ['wadir_kesantrian', 'musyrif'])) ...['bap', 'kesehatan'],
      if (ada(const ['wadir_kesantrian', 'musyrif', 'petugas_kesehatan'])) 'cekSehat',
      if (semua || ada(const ['musyrif', 'petugas_kesehatan'])) 'rekapPimpinan',
      if (semua) ...['tindakLanjut', 'kinerjaApresiasi', 'rapat'],
      'prestasi', 'simakRumah', 'survei', 'surveiJawab', 'saran', ...kabar, //
    }.toList();
  }

  static Future<void> jalan({bool ulang = false}) async {
    final p = Data.aktif, sesi = Simpanan.sesi;
    if (_sedang || p == null || !Simpanan.terbuka || Sambungan.putus.value) return;
    _sedang = true;
    bool berhenti() => sesi != Simpanan.sesi || Sambungan.putus.value;
    try {
      // setoran guru disaring menurut santrinya, jadi data induk harus sudah ada
      await Toko.i.siapkan(p.wali ? const ['santriEdit'] : _induk);
      for (final k in koleksi(p)) {
        if (berhenti()) return;
        await _coba(() async {
          if (await Toko.i._bekali(k)) await Future<void>.delayed(const Duration(milliseconds: 300));
        }, k);
      }
      if (p.wali || berhenti()) return;
      // yang memang tidak boleh dibaca akun ini dicatat kosong, supaya layar yang memintanya tetap terbuka tanpa internet
      for (final k in const {'bap', 'kesehatan', 'cekSehat'}.difference(koleksi(p).toSet())) {
        if (Simpanan.berkas('$k@toko') == null) await Simpanan.simpan('$k@toko', const {});
      }
      // layar yang memakai bacaan tersaring sendiri: dimuat sekali sehari
      final cap = '${p.id}|${DateTime.now().toIso8601String().substring(0, 10)}';
      if (!ulang && Hp.teks(_stempel) == cap) return;
      for (final f in <Future<void> Function()>[
        () async {
          final t = await Data.muatTahfidz(p.id);
          if (t != null) await Future.wait([for (final s in t.santri) Data.muatRencana(t.halaqah, s)]);
        },
        if (p.peran.contains('musyrif')) DataAsrama.muat,
        if (p.ajar.isNotEmpty) () => DataMapel.muat(p.id),
        DataIzin.punyaSaya,
      ]) {
        if (berhenti()) return;
        await _coba(f, 'layar');
      }
      if (!berhenti()) await Hp.tulis(_stempel, cap);
    } catch (e) {
      debugPrint('bekal data: $e'); // dilanjutkan saat sambungan pulih atau aplikasi dibuka lagi
    } finally {
      _sedang = false;
    }
  }

  /// Yang tidak boleh dibaca akun ini dilewati; sinyal putus menghentikan semuanya.
  static Future<void> _coba(Future<void> Function() f, String nama) async {
    try {
      await f();
    } catch (e) {
      if (Luring.gangguan(e)) rethrow;
      if (e is FirebaseException && e.code == 'permission-denied') await Simpanan.simpan('$nama@toko', const {});
      debugPrint('bekal $nama: $e');
    }
  }
}
