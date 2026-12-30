// Membaca dari server dengan cadangan simpanan HP, mengirim antrean, dan membuka akun tanpa internet.
part of 'data.dart';

abstract final class Luring {
  static const _profil = 'mk_akun_luring';

  /// Dipasang main.dart: akun ini sudah dikeluarkan, atau profilnya (peran, nama) berubah di server.
  static void Function(Pengguna? baru)? akunBerubah;

  /// Kegagalan karena sinyal, bukan karena hak akun.
  static bool gangguan(Object e) => e is TimeoutException || (e is FirebaseException && const {'unavailable', 'deadline-exceeded', 'network-request-failed', 'cancelled', 'aborted'}.contains(e.code));

  // ---------- akun ----------
  /// Akun terakhir di HP ini yang masih boleh dibuka tanpa internet; null = harus tersambung dulu.
  static Future<Pengguna?> akun() async {
    await Hp.siap();
    return akunDari(Hp.peta(_profil), DateTime.now());
  }

  @visibleForTesting
  static Pengguna? akunDari(Map<String, Object?> m, DateTime kini) {
    final w = m['w'], id = '${m['id'] ?? ''}', dok = m['dok'];
    if (w is! int || id.isEmpty || dok is! Map) return null;
    if (kini.difference(DateTime.fromMillisecondsSinceEpoch(w)) > Simpanan.umurMaks) return null;
    final d = dok.cast<String, dynamic>();
    return m['jenis'] == 'wali' ? Data.penggunaWali(id, d) : Data.penggunaStaf(id, d, '${m['u']}');
  }

  static Future<void> buka(Pengguna p, {bool dariServer = true}) async {
    if (Data._dokAkun case final d? when dariServer) await Hp.tulis(_profil, {...d, 'w': DateTime.now().millisecondsSinceEpoch});
    await Simpanan.buka(p.id);
    await Antrean.buka(p.id, kirim);
    Sambungan.periksa = _periksa;
    Sambungan.pulih
      ..removeListener(Antrean.kirimSemua)
      ..addListener(Antrean.kirimSemua);
    if (dariServer) {
      Sambungan.berhasil();
      unawaited(Antrean.kirimSemua());
    } else {
      Sambungan.gagal();
    }
  }

  /// Sesinya diperiksa ulang setiap sambungan pulih: akun yang dinonaktifkan tidak bisa terus memakai salinan di HP.
  static Future<void> _periksa() async {
    final lama = Data.aktif;
    if (lama == null) return;
    Pengguna? p;
    try {
      p = await Data._sesiServer();
    } on GagalMasuk {
      if (Data.aktif?.id != lama.id) return;
      await hapus();
      akunBerubah?.call(null);
      return;
    }
    if (Sambungan.periksa == null) return; // sudah keluar selama menunggu
    if (p == null || p.id != lama.id) {
      await tutup();
      akunBerubah?.call(null);
      return;
    }
    await Hp.tulis(_profil, {...Data._dokAkun!, 'w': DateTime.now().millisecondsSinceEpoch});
    if (p.nama != lama.nama || '${p.peran}${p.ajar}${p.pondok}' != '${lama.peran}${lama.ajar}${lama.pondok}') {
      akunBerubah?.call(p);
    } else {
      Data.aktif = lama;
    }
  }

  static Future<void> _lepas() async {
    Sambungan.pulih.removeListener(Antrean.kirimSemua);
    Sambungan.tutup();
    await Hp.siap();
    await Hp.tulis(_profil, null);
    Data._dokAkun = null;
  }

  /// Keluar akun atau sesi berakhir di server: salinan data dibuang, isian yang belum terkirim tetap menunggu akun yang sama.
  static Future<void> tutup() async {
    await _lepas();
    await Antrean.tutup();
    await Simpanan.hapusSemua();
  }

  /// Akun dinonaktifkan pondok: semuanya dihapus, termasuk isian yang belum terkirim.
  static Future<void> hapus() async {
    await _lepas();
    await Antrean.hapusSemua();
    await Simpanan.hapusSemua();
  }

  // ---------- membaca ----------
  /// Jawaban server lewat [f], disimpan di HP bila boleh. Saat sinyal gagal, isi terakhir di HP dipakai dan ditandai umurnya.
  static Future<Map<String, Dok>> ambil(String kunci, Future<Map<String, Dok>> Function() f) async {
    Future<Map<String, Dok>?> cadangan() async {
      final s = await Simpanan.baca(kunci);
      if (s == null) return null;
      Simpanan.tandaiBasi(kunci, s.waktu);
      return s.isi;
    }

    final ada = Simpanan.ada(kunci), sesi = Simpanan.sesi;
    if (ada && Sambungan.putus.value) {
      if (await cadangan() case final x?) return x;
    }
    final kerja = f().then((m) {
      if (sesi != Simpanan.sesi) return m; // akunnya sudah ditutup
      Sambungan.berhasil();
      Simpanan.tandaiSegar(kunci);
      unawaited(Simpanan.simpan(kunci, m));
      return m;
    });
    try {
      return await kerja.timeout(Duration(seconds: ada ? 6 : 15));
    } catch (e) {
      if (!gangguan(e)) {
        // haknya dicabut: salinannya ikut dibuang
        if (e is FirebaseException && e.code == 'permission-denied') unawaited(Simpanan.hapus(kunci));
        rethrow;
      }
      kerja.ignore();
      Sambungan.gagal();
      if (ada) {
        if (await cadangan() case final x?) return x;
      }
      rethrow;
    }
  }

  static Future<Dok?> dokumen(String kol, String id) async => (await ambil('$kol@d:$id', () async {
        final d = (await Data._tunggu(Data._db.collection('mk_$kol').doc(id).get(const GetOptions(source: Source.server)))).data();
        return {if (d != null) id: d};
      }))[id];

  /// Absen satu sesi. Tanpa internet dan belum pernah dibaca: dianggap belum diisi; bila ternyata sudah, isiannya menjadi bentrok
  /// saat dikirim, tidak menimpa.
  static Future<Map<String, Dok>> absen(String id) async {
    final kunci = 'absenHalaqah@d:$id';
    if (!Sambungan.putus.value || Simpanan.ada(kunci)) {
      try {
        final d = await dokumen('absenHalaqah', id).timeout(const Duration(seconds: 8));
        return {if (d != null) id: d};
      } catch (e) {
        if (!gangguan(e)) rethrow;
        Sambungan.gagal();
      }
    }
    final b = await Simpanan.baca('absenHalaqah@beranda');
    return {if (b?.isi[id] case final d?) id: d};
  }

  // ---------- mengirim ----------
  static Future<Map<String, Dok>> _setoranServer(String sid) async =>
      {for (final e in (await Data._koleksi(Data._db.collection('mk_setoran').where('santri', isEqualTo: sid))).entries) e.key: {...e.value, 'id': e.key}};

  /// Mengirim satu isian antrean. null = tersimpan (atau ternyata sudah tersimpan); teks = alasan tidak bisa disimpan.
  static Future<String?> kirim(Isian x) async {
    final ref = Data._db.collection('mk_${x.col}').doc(x.id);
    try {
      if (x.jenis == 'setoran') {
        final sid = '${x.data['santri']}';
        final r = await Future.wait([_setoranServer(sid), Data._koleksi(Data._db.collection('mk_dataAwal').where(FieldPath.documentId, isEqualTo: sid))]);
        if (r[0].containsKey(x.id)) return null; // kiriman sebelumnya sudah sampai, hanya jawabannya yang hilang
        final kini = urutWaktu(r[0].values), alasan = alasanTolak(x.data, hafalan(r[1][sid] ?? x.awal, kini), kini);
        if (alasan != null) return alasan;
      }
      return await Data._tunggu(Data._db.runTransaction<String?>((t) async {
        final ada = (await t.get(ref)).data();
        if (ada != null) {
          final p = putusAbsen(ada, x.data);
          if (x.jenis != 'absen' || p == PutusAbsen.sama) return null;
          if (p == PutusAbsen.lain) return 'Absen ini sudah diisi lebih dulu oleh ustadz lain atau lewat web.';
          t.update(ref, {'status': x.data['status'], 'diubah': {'oleh': Data.aktif!.id, 'ts': DateTime.now().millisecondsSinceEpoch}});
          return null;
        }
        t.set(ref, x.data);
        for (final i in x.ikut) {
          t.set(Data._db.collection('mk_${i['col']}').doc('${i['id']}'), (i['data'] as Map).cast<String, dynamic>());
        }
        return null;
      }, timeout: const Duration(seconds: 14)));
    } on FirebaseException catch (e) {
      if (e.code == 'permission-denied') throw KirimanDitolak('Akun ini belum diizinkan menyimpan data tersebut. Hubungi Admin pondok.');
      if (!gangguan(e)) throw KirimanDitolak('Server belum bisa menerima isian ini. Ketuk Coba kirim lagi nanti.');
      rethrow;
    }
  }
}

/// [sama]: isian ini juga. [koreksi]: isian ini, lalu diperbaiki sebelum jawabannya diterima. [lain]: milik orang lain.
enum PutusAbsen { sama, koreksi, lain }

PutusAbsen putusAbsen(Dok ada, Dok kirim) {
  if (ada['guru'] != kirim['guru'] || (ada['ts'] as num?)?.toInt() != (kirim['ts'] as num?)?.toInt()) return PutusAbsen.lain;
  final a = (ada['status'] as Map?) ?? const {}, b = (kirim['status'] as Map?) ?? const {};
  return a.length == b.length && b.entries.every((e) => a[e.key] == e.value) ? PutusAbsen.sama : PutusAbsen.koreksi;
}

/// Setoran diperiksa terhadap keadaan santri di server. null = boleh disimpan.
String? alasanTolak(Dok d, Hafalan h, List<Dok> kini) {
  final juz = (d['juz'] as num?)?.toInt();
  switch (d['jenis']) {
    case 'ziyadah':
      if (kunciZiyadah(h, kini, '${d['tanggal']}', '') case final k?) return '${k.alasan}.';
      if (h.aktif != juz || h.baris != (d['sebelum'] as num?)?.toInt()) return 'Posisi hafalan santri ini sudah berubah: sekarang ${posLabel(h.aktif, h.baris)}.';
    case 'manzil':
      if (manzilPekan(kini, '${d['pekan']}')?.lulus != false) return 'Manzil pekan itu sudah lulus atau datanya sudah berubah.';
    case 'tasmi':
      if (!(h.siapTasmi && h.aktif == juz) && !h.belumTasmi.contains(juz)) return "Juz $juz sudah ditasmi' atau posisinya sudah berubah.";
    case 'lewatiTasmi':
      if (!h.siapTasmi || h.aktif != juz) return 'Posisi hafalan santri ini sudah berubah.';
  }
  return null;
}
