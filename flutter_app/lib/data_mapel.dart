// Bagian Data untuk menu Mapel: absen kelas dan jurnal mengajar (src/s_mapel.js).
part of 'data.dart';

class Mapel {
  Mapel(this.id);
  final String id;
  Map<String, Dok> santri = {}, absen = {}, kalender = {}, jadwal = {}, izin = {}, sakit = {}, staf = {}, silabus = {};

  late final surat = SuratIzin(izin);
  String get nama => mapelBawaan[id] ?? id;
  List<String> get kelas => [for (final (m, k) in Data.aktif!.ajar) if (m == id) k];
  List<Santri> santriKelas(String k) => [
        for (final e in santri.entries)
          if (e.value['hapus'] != true && '${e.value['kelas']}' == k) Santri(e.key, '${e.value['nama'] ?? '(tanpa nama)'}', k, e.value)
      ]..sort((a, b) => a.nama.toLowerCase().compareTo(b.nama.toLowerCase()));

  /// Jadwal saya pada [tgl] untuk mapel ini.
  List<Dok> slot(String tgl) => [for (final j in jadwalHari(tgl, jadwal, kalender)) if (j['guru'] == Data.aktif!.id && j['mapel'] == id) j]
    ..sort((a, b) => '${a['jam']}'.compareTo('${b['jam']}'));

  /// Libur KBM untuk kelas itu; null = ada pelajaran.
  String? libur(String tgl, String k) {
    final l = liburPada(tgl, pondokKelas(k), kalender).where((l) => const ['pondok', 'nasional', 'cuti', 'kbm'].contains(l.$1)).firstOrNull;
    if (l == null) return null;
    return '${l.$2['nama'] ?? liburNasional[tgl] ?? 'Libur'}';
  }

  /// Pertemuan saya 14 hari terakhir, terbaru dulu.
  List<Dok> pertemuan(String hariIni) {
    final batas = tambahHari(hariIni, -14);
    return [for (final d in absen.values) if (d['guru'] == Data.aktif!.id && d['mapel'] == id && '${d['tanggal']}'.compareTo(batas) >= 0) d]
      ..sort((a, b) => '${b['tanggal']}${b['jadwal']}'.compareTo('${a['tanggal']}${a['jadwal']}'));
  }

  /// Id silabus semester berjalan: <tp>_<ganjil|genap>_<mapel>_<kelas>.
  String idSilabus(String k, String tgl) {
    String st(String x) => '${kalender['setelan']?[x] ?? setelanBawaan[x] ?? ''}';
    final th = int.tryParse(st('ganjilMulai').split('-').first) ?? 2026;
    final smt = tgl.compareTo(st('genapMulai')) >= 0 ? 'genap' : 'ganjil';
    return '$th-${th + 1}_${smt}_${id}_$k';
  }
}

String pondokKelas(String k) => k.startsWith('7') || k.startsWith('8') ? '29' : '21';

class DataMapel {
  static Future<Map<String, Dok>> _baca(String kol, [Query<Map<String, dynamic>> Function(Query<Map<String, dynamic>>)? saring, bool Function(Dok)? cocok]) async {
    try {
      final d = await Luring.atauKosong(kol, () => Data._isi(kol, saring, cocok, saring == null ? null : '$kol@mapel'));
      return Toko.i._uji ? d : Antrean.tempel(kol, d, cocok);
    } on FirebaseException catch (e) {
      if (e.code != 'permission-denied') rethrow;
      debugPrint('mapel: ${e.message}');
      return {};
    }
  }

  static Future<Mapel> muat(String id) async {
    final sejak = tambahHari(ymd(Data.sekarang()), -15);
    final isi = await Future.wait([
      _baca('santriEdit'),
      _baca('absenKelas', (q) => q.where('tanggal', isGreaterThanOrEqualTo: sejak), (d) => '${d['tanggal']}'.compareTo(sejak) >= 0),
      _baca('kalender'),
      _baca('jadwal'),
      _baca('izin'),
      _baca('sakit'),
      _baca('staffEdit'),
      _baca('silabus'),
    ]);
    return Mapel(id)
      ..santri = isi[0]
      ..absen = isi[1]
      ..kalender = isi[2]
      ..jadwal = isi[3]
      ..izin = isi[4]
      ..sakit = isi[5]
      ..staf = isi[6]
      ..silabus = isi[7];
  }

  /// Jam mulai pertemuan itu; pertemuan di luar jadwal: jam kini (hari ini) atau jam pelajaran pertama.
  static String jamJadwal(Mapel m, String jid, String tgl) =>
      jamBawaan[gabungMaster(jadwalBawaan, m.jadwal).where((j) => j['id'] == jid).firstOrNull?['jam']]?.$1 ?? (tgl.compareTo(ymd(Data.sekarang())) >= 0 ? _jamKini : '10.15');
  static String get _jamKini => '${Data.sekarang().hour}'.padLeft(2, '0') + '.${'${Data.sekarang().minute}'.padLeft(2, '0')}';

  /// Simpan absen kelas lewat antrean. [lama] null = absen baru, tidak menimpa isian orang lain; diisi = koreksi.
  static Future<void> simpanAbsen(String jid, String kelas, String mapel, String tgl, Map<String, String> status, {required Dok? lama, required String ket, SuratIzin? surat, String jam = '12.00'}) async {
    final x = statusSimpan(status), sr = {for (final e in status.entries) if (surat?.tanda(lama, e.key, e.value, tgl, jam) case final id?) e.key: id};
    final saya = Data.aktif!.id, kini = DateTime.now().millisecondsSinceEpoch, id = '${jid}_$tgl';
    await Luring.isian('absenKelas', id, dasar: lama, judul: ket, log: lama == null ? null : _log('absenKelas', id, ket, kelas, lama), data: {
      ...?lama,
      'jadwal': jid,
      'kelas': kelas,
      'mapel': mapel,
      'guru': lama?['guru'] ?? saya,
      'tanggal': tgl,
      'status': x.status,
      'telat': x.telat,
      if (sr.isNotEmpty || lama?['surat'] != null) 'surat': sr,
      'materi': lama?['materi'] ?? '',
      'target': lama?['target'] ?? '',
      'ts': lama?['ts'] ?? kini,
      if (lama != null) 'diubah': {'oleh': saya, 'ts': kini},
    });
  }

  /// Jurnal disimpan pada pertemuan yang sama ([cur]); status absen tidak disentuh.
  static Future<void> simpanJurnal(String jid, String kelas, String tgl, Map<String, dynamic> isi, {required Dok cur, required String ket}) async {
    final id = '${jid}_$tgl', lama = '${cur['materi'] ?? ''}'.isNotEmpty;
    await Luring.isian('absenKelas', id, dasar: cur, judul: ket, log: lama ? _log('absenKelas', id, ket, kelas, cur) : null,
        data: {...cur, ...isi, if (lama) 'diubah': {'oleh': Data.aktif!.id, 'ts': DateTime.now().millisecondsSinceEpoch}});
  }

  static Map<String, dynamic> _log(String col, String id, String ket, String kelas, Dok lama) => {
        'aksi': 'ubah',
        'col': col,
        'id': id,
        'ket': ket.length > 200 ? ket.substring(0, 200) : ket,
        'pemilik': '${lama['guru'] ?? ''}',
        'santri': '',
        'pondok': pondokKelas(kelas),
        'beda': const <Object>[],
        'nBeda': 0,
        'oleh': Data.aktif!.id,
        'ts': DateTime.now().millisecondsSinceEpoch,
      };
}
