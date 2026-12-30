// Bagian Data untuk Izin Guru (src/s_tahfidz.js IzinGuru, src/pengganti.js).
part of 'data.dart';

class DataIzin {
  static CollectionReference<Map<String, dynamic>> get _izin => Data._db.collection('mk_izinGuru');

  /// Izin milik saya, terbaru dulu.
  static Future<List<Dok>> punyaSaya() async {
    final d = await Data._koleksi(_izin.where('guru', isEqualTo: Data.aktif!.id));
    return [for (final e in d.entries) {...e.value, 'id': e.key}]..sort((a, b) => ((b['ts'] as num?) ?? 0).compareTo((a['ts'] as num?) ?? 0));
  }

  /// Ustadz yang bisa menggantikan pada [tgl]: id → nama. [terpilih] tetap tampil.
  static Future<Map<String, String>> pengganti(String tgl, String terpilih) async {
    final izin = {for (final d in (await Data._koleksi(_izin.where('tanggal', isEqualTo: tgl))).values) '${d['guru']}'};
    final staf = await Data._koleksi(Data._db.collection('mk_staffEdit'));
    final l = [
      for (final e in staf.entries)
        if (e.key != Data.aktif!.id &&
            e.value['hapus'] != true &&
            e.value['nonaktif'] != true &&
            '${e.value['nama'] ?? ''}'.isNotEmpty &&
            (e.key == terpilih || !izin.contains(e.key)) &&
            ((e.value['roles'] as List?) ?? const []).any((r) => r != 'yayasan' && r != 'admin'))
          (e.key, '${e.value['nama']}')
    ]..sort((a, b) => a.$2.toLowerCase().compareTo(b.$2.toLowerCase()));
    return {for (final (id, nama) in l) id: nama};
  }

  /// Simpan izin baru ([lama] null) atau ubah. Perubahan dicatat di mk_log seperti web.
  static Future<void> simpan(Dok? lama, {required String idBaruIzin, required String tanggal, required String jenis, required String alasan, required String pengganti, required String ket}) async {
    final kini = DateTime.now().millisecondsSinceEpoch;
    final ganti = <String, dynamic>{
      'pengganti': pengganti,
      if (pengganti.isNotEmpty) 'penggantiTs': lama != null && lama['pengganti'] == pengganti ? lama['penggantiTs'] ?? kini : kini,
    };
    final isi = <String, dynamic>{'tanggal': tanggal, 'jenis': jenis, 'alasan': alasan};
    if (lama == null) {
      await Data.tulis((t) => t.set(_izin.doc(idBaruIzin), {'guru': Data.aktif!.id, ...isi, ...ganti, 'ts': kini}));
      return;
    }
    final asal = salinanHapus(lama);
    final baru = <String, dynamic>{...asal, ...isi, ...ganti, 'diubah': {'oleh': Data.aktif!.id, 'ts': kini}};
    final rl = Data._db.collection('mk_log').doc(idBaru('l')), log = _catatan('ubah', '${lama['id']}', ket, '${lama['guru']}', beda: bedaSetoran(asal, baru));
    await Data.tulis((t) => t..set(_izin.doc('${lama['id']}'), baru)..set(rl, log));
  }

  static Future<void> hapus(Dok lama, String ket) async {
    final rl = Data._db.collection('mk_log').doc(idBaru('l')), log = _catatan('hapus', '${lama['id']}', ket, '${lama['guru']}', data: salinanHapus(lama));
    await Data.tulis((t) => t..delete(_izin.doc('${lama['id']}'))..set(rl, log));
  }

  static Map<String, dynamic> _catatan(String aksi, String id, String ket, String pemilik, {List<Map<String, String>> beda = const [], Map<String, dynamic>? data}) {
    return {
      'aksi': aksi,
      'col': 'izinGuru',
      'id': id,
      'ket': ket.length > 200 ? ket.substring(0, 200) : ket,
      'pemilik': pemilik,
      'santri': '',
      'pondok': '',
      'beda': beda.take(40).toList(),
      'nBeda': beda.length,
      if (data != null) 'data': data,
      'oleh': Data.aktif!.id,
      'ts': DateTime.now().millisecondsSinceEpoch,
    };
  }
}
