// Bagian Data untuk menu Mapel: absen kelas dan jurnal mengajar (src/s_mapel.js).
part of 'data.dart';

class Mapel {
  Mapel(this.id);
  final String id;
  Map<String, Dok> santri = {}, absen = {}, kalender = {}, jadwal = {}, izin = {}, sakit = {}, staf = {}, silabus = {};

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
  static Future<Map<String, Dok>> _baca(Query<Map<String, dynamic>> q) async {
    try {
      return await Data._koleksi(q);
    } on FirebaseException catch (e) {
      if (e.code != 'permission-denied') rethrow;
      debugPrint('mapel: ${e.message}');
      return {};
    }
  }

  static Future<Mapel> muat(String id) async {
    final db = Data._db;
    final sejak = tambahHari(ymd(Data.sekarang()), -15);
    final isi = await Future.wait([
      _baca(db.collection('mk_santriEdit')),
      _baca(db.collection('mk_absenKelas').where('tanggal', isGreaterThanOrEqualTo: sejak)),
      _baca(db.collection('mk_kalender')),
      _baca(db.collection('mk_jadwal')),
      _baca(db.collection('mk_izin')),
      _baca(db.collection('mk_sakit')),
      _baca(db.collection('mk_staffEdit')),
      _baca(db.collection('mk_silabus')),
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

  static DocumentReference<Map<String, dynamic>> _ref(String jid, String tgl) => Data._db.collection('mk_absenKelas').doc('${jid}_$tgl');

  /// Simpan absen kelas. [koreksi] = false: hanya membuat baru (false bila sudah diisi orang lain).
  static Future<bool> simpanAbsen(String jid, String kelas, String mapel, String tgl, Map<String, String> status, {required bool koreksi, required String ket}) async {
    final ref = _ref(jid, tgl);
    final saya = Data.aktif!.id;
    return Data._tunggu(Data._db.runTransaction<bool>((t) async {
      final cur = (await t.get(ref)).data();
      if (cur != null && !koreksi) return false;
      final kini = DateTime.now().millisecondsSinceEpoch;
      t.set(ref, {
        ...?cur,
        'jadwal': jid,
        'kelas': kelas,
        'mapel': mapel,
        'guru': cur?['guru'] ?? saya,
        'tanggal': tgl,
        'status': status,
        'materi': cur?['materi'] ?? '',
        'target': cur?['target'] ?? '',
        'ts': cur?['ts'] ?? kini,
        if (cur != null) 'diubah': {'oleh': saya, 'ts': kini},
      });
      if (cur != null) t.set(Data._db.collection('mk_log').doc(idBaru('l')), _log('absenKelas', ref.id, ket, kelas, cur));
      return true;
    }));
  }

  /// Jurnal disimpan pada pertemuan yang sama; status absen tidak disentuh.
  static Future<void> simpanJurnal(String jid, String kelas, String tgl, Map<String, dynamic> isi, {required String ket}) async {
    final ref = _ref(jid, tgl);
    await Data._tunggu(Data._db.runTransaction<void>((t) async {
      final cur = (await t.get(ref)).data();
      if (cur == null) throw StateError('absen belum diisi');
      final lama = '${cur['materi'] ?? ''}'.isNotEmpty;
      t.update(ref, {...isi, if (lama) 'diubah': {'oleh': Data.aktif!.id, 'ts': DateTime.now().millisecondsSinceEpoch}});
      if (lama) t.set(Data._db.collection('mk_log').doc(idBaru('l')), _log('absenKelas', ref.id, ket, kelas, cur));
    }));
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
