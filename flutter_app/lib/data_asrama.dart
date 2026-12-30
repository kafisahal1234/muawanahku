// Bagian Data untuk Asrama Saya: mutaba'ah, Ceklis Musyrif, izin & catatan. Bentuk dokumen sama dengan web.
part of 'data.dart';

class Asrama {
  Asrama(this.dok, this.santri, this.halaqahSantri);
  final Dok dok;
  final List<Santri> santri;
  final Map<String, String> halaqahSantri; // santri → halaqah
  Map<String, Dok> mutabaah = {}, absenHalaqah = {}, mutLibur = {}, izinGuru = {}, izin = {}, sakit = {}, kalender = {}, khidmah = {}, setoran = {}, staf = {}, bap = {};
  String? halaqahSaya; // halaqah yang saya pegang
  String get id => '${dok['id']}';
  String get nama => '${dok['nama']}';
  String? get pondok => dok['pondok'] as String?;
  String namaStaf(Object? i) => '${staf[i]?['pendek'] ?? staf[i]?['nama'] ?? 'Ustadz'}';
}

class DataAsrama {
  static Future<Map<String, Dok>> _baca(String kol, [Query<Map<String, dynamic>> Function(Query<Map<String, dynamic>>)? saring, bool Function(Dok)? cocok]) async {
    try {
      return await Data._isi(kol, saring, cocok);
    } on FirebaseException catch (e) {
      if (e.code != 'permission-denied') rethrow;
      debugPrint('asrama: ${e.message}');
      return {};
    }
  }

  /// null = akun ini belum memegang asrama.
  static Future<Asrama?> muat() async {
    final p = Data.aktif!;
    final semua = gabungMaster(asramaBawaan, await _baca('asramaEdit'));
    final a = semua.where((x) => x['musyrif'] == p.id).firstOrNull;
    if (a == null) return null;
    final halaqah = gabungMaster(halaqahBawaan, await _baca('halaqahEdit'));
    final santriEdit = await _baca('santriEdit');
    final anggota = [
      for (final e in santriEdit.entries)
        if (e.value['hapus'] != true && e.value['asrama'] == a['id']) Santri(e.key, '${e.value['nama'] ?? '(tanpa nama)'}', '${e.value['kelas'] ?? ''}', e.value)
    ]..sort((x, y) => x.nama.toLowerCase().compareTo(y.nama.toLowerCase()));
    String? halaqahDari(Santri s) {
      final h = s.data['halaqah'];
      if (h != null && halaqah.any((x) => x['id'] == h)) return '$h';
      return halaqah.where((x) => x['guru'] == a['musyrif']).firstOrNull?['id'] as String?;
    }

    final r = Asrama(a, anggota, {for (final s in anggota) if (halaqahDari(s) != null) s.id: halaqahDari(s)!})
      ..halaqahSaya = halaqah.where((x) => x['guru'] == p.id).firstOrNull?['id'] as String?;
    final sejak = tambahHari(ymd(Data.sekarang()), -rapelHari - 1);
    final isi = await Future.wait([
      _baca('mutabaah', (q) => q.where('tanggal', isGreaterThanOrEqualTo: sejak), (d) => '${d['tanggal']}'.compareTo(sejak) >= 0),
      _baca('absenHalaqah', (q) => q.where('tanggal', isGreaterThanOrEqualTo: sejak), (d) => '${d['tanggal']}'.compareTo(sejak) >= 0),
      _baca('mutLibur'),
      _baca('izinGuru'),
      _baca('izin'),
      _baca('sakit'),
      _baca('kalender'),
      _baca('khidmah', (q) => q.where('musyrif', isEqualTo: p.id), (d) => d['musyrif'] == p.id),
      _baca('setoran', (q) => q.where('tanggal', isGreaterThanOrEqualTo: sejak), (d) => '${d['tanggal']}'.compareTo(sejak) >= 0),
      _baca('staffEdit'),
    ]);
    return r
      ..mutabaah = isi[0]
      ..absenHalaqah = isi[1]
      ..mutLibur = isi[2]
      ..izinGuru = isi[3]
      ..izin = isi[4]
      ..sakit = isi[5]
      ..kalender = isi[6]
      ..khidmah = isi[7]
      ..setoran = isi[8]
      ..staf = isi[9];
  }

  static Future<Map<String, Dok>> bap() => _baca('bap');

  /// Simpan mutaba'ah. [lama] null = isian baru (tidak pernah menimpa isian orang lain: false bila sudah ada).
  /// [lama] diisi = koreksi, dicatat di riwayat perubahan seperti di web.
  static Future<bool> simpanMutabaah(Santri s, String tgl, List<int> ibadah, List<int> adab, Dok? lama, {required bool menyusul}) async {
    final ref = Data._db.collection('mk_mutabaah').doc('${s.id}_$tgl');
    final kini = DateTime.now().millisecondsSinceEpoch;
    final saya = Data.aktif!.id;
    final rec = <String, dynamic>{
      'santri': s.id,
      'tanggal': tgl,
      'ibadah': ibadah,
      'adab': adab,
      'guru': lama?['guru'] ?? saya,
      'ts': lama?['ts'] ?? kini,
      if (lama != null) 'diubah': {'oleh': saya, 'ts': kini},
      if (menyusul || lama?['menyusul'] == true) 'menyusul': true,
    };
    if (lama == null) {
      return Data._tunggu(Data._db.runTransaction<bool>((t) async {
        if ((await t.get(ref)).exists) return false;
        t.set(ref, rec);
        return true;
      }));
    }
    final log = _catatan('ubah', 'mutabaah', ref.id, "Mutaba'ah ${s.nama} $tgl", s, lama), rl = Data._db.collection('mk_log').doc(idBaru('l'));
    await Data.tulis((t) => t..set(ref, rec)..set(rl, log));
    return true;
  }

  static Future<void> hapusMutabaah(Santri s, String tgl, Dok lama) async {
    final ref = Data._db.collection('mk_mutabaah').doc('${s.id}_$tgl');
    final log = _catatan('hapus', 'mutabaah', ref.id, "Mutaba'ah ${s.nama} $tgl", s, lama), rl = Data._db.collection('mk_log').doc(idBaru('l'));
    await Data.tulis((t) => t..delete(ref)..set(rl, log));
  }

  static Map<String, dynamic> _catatan(String aksi, String col, String id, String ket, Santri s, Dok lama) {
    return {
      'aksi': aksi,
      'col': col,
      'id': id,
      'ket': ket.length > 200 ? ket.substring(0, 200) : ket,
      'pemilik': '${lama['guru'] ?? ''}',
      'santri': s.id,
      'pondok': pondokSantri({'kelas': s.kelas}),
      'beda': const <Object>[],
      'nBeda': 0,
      if (aksi == 'hapus') 'data': salinanHapus(lama),
      'oleh': Data.aktif!.id,
      'ts': DateTime.now().millisecondsSinceEpoch,
    };
  }

  static Future<void> tandaiTidakDinilai(String asrama, String tgl, String alasan, String ket) => Data.tulis((t) => t.set(Data._db.collection('mk_mutLibur').doc('${asrama}_$tgl'), {'asrama': asrama, 'tanggal': tgl, 'alasan': alasan, 'ket': ket, 'oleh': Data.aktif!.id, 'ts': DateTime.now().millisecondsSinceEpoch}));

  static Future<void> batalTidakDinilai(String asrama, String tgl) => Data.tulis((t) => t.delete(Data._db.collection('mk_mutLibur').doc('${asrama}_$tgl')));

  /// Ceklis tersimpan otomatis setiap dicentang.
  static Future<Dok> simpanCeklis(String asrama, String tgl, List<String> cek, Dok? lama, {required bool menyusul}) async {
    final kini = DateTime.now().millisecondsSinceEpoch;
    final saya = Data.aktif!.id;
    final rec = <String, dynamic>{'musyrif': saya, 'asrama': asrama, 'tanggal': tgl, 'cek': cek, 'ts': lama?['ts'] ?? kini, 'ubah': kini, if (menyusul) 'menyusul': true};
    await Data.tulis((t) => t.set(Data._db.collection('mk_khidmah').doc('${saya}_$tgl'), rec));
    return rec;
  }
}
