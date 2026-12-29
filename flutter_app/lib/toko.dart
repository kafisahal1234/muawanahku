// Salinan hidup data pondok selama aplikasi terbuka, seperti S.data di src/store.js: tiap koleksi dibaca sekali dari
// server lalu mengikuti perubahannya. Hanya di memori; ditutup saat keluar akun.
part of 'data.dart';

class _Kol {
  final bagian = <int, Map<String, Dok>>{};
  final sub = <StreamSubscription<void>>[];
  Map<String, Dok> isi = const {};
  final siap = Completer<void>();
  int kurang = 1;
}

class Toko extends ChangeNotifier {
  Toko._();
  static final Toko i = Toko._();

  final _kol = <String, _Kol>{};
  int versi = 0;

  /// Koleksi yang isinya bisa banyak: guru hanya membaca milik santri yang ia bimbing (hemat kuota dan sinyal).
  static const _perSantri = {'setoran', 'tahsin'};
  static const _milikAnanda = {'cekSehat', 'kesehatan', 'prestasi', 'mutabaah', 'izin', 'bap', 'raporCatatan', 'nilaiTahfidz', 'tahsin', 'setoran', 'izinAju', 'simakRumah', 'saran', 'surveiJawab'};
  static const _tanpaWali = {'rekapPimpinan', 'sakit', 'nilaiMapel', 'rencana', 'log', 'khidmah', 'ttd', 'kinerjaNilai', 'kinerjaApresiasi', 'silabus', 'akun', 'hapusAkun', 'umpanAI', 'alumni', 'tindakLanjut', 'rapat', 'infaq', 'arsip'};
  static const _pimpinan = ['admin', 'yayasan', 'mudir', 'wadir_tahfidz', 'wadir_kurikulum', 'wadir_kesantrian'];

  /// Minta layar membaca ulang isinya, dipakai saat pengaturan di HP ini berubah.
  void segarkan() {
    versi++;
    notifyListeners();
  }

  Map<String, Dok> operator [](String nama) => _kol[nama]?.isi ?? const {};
  bool sudahSiap(String nama) => _kol[nama]?.siap.isCompleted ?? false;
  Dok? dok(String nama, String id) => this[nama][id];
  Iterable<Dok> semua(String nama) => this[nama].values;

  static Object? _polos(Object? v) {
    if (v is Map) {
      if (v.length == 1 && v['_arr'] is List) return _polos(v['_arr']);
      return {for (final e in v.entries) '${e.key}': _polos(e.value)};
    }
    if (v is List) return [for (final x in v) _polos(x)];
    return v;
  }

  /// Siapkan koleksi yang dipakai sebuah layar. Gagal = tidak ada jawaban server dalam 15 detik.
  Future<void> siapkan(Iterable<String> nama) async {
    final dulu = [for (final n in nama) if (!_perSantri.contains(n)) n], nanti = [for (final n in nama) if (_perSantri.contains(n)) n];
    await Future.wait([for (final n in {...dulu, if (nanti.isNotEmpty) ...const ['santriEdit', 'halaqahEdit', 'asramaEdit', 'staffEdit']}) _satu(n)]);
    await Future.wait([for (final n in nanti) _satu(n)]);
  }

  /// Layar ditarik ke bawah. Data memang diikuti terus; di sini yang gagal dimuat dicoba lagi dan server dipastikan terjawab.
  Future<bool> tarik(Iterable<String> nama) async {
    if (_uji) return true;
    try {
      await siapkan(nama);
      await Data._tunggu(Data._db.collection('mk_profil').doc(Data.aktif?.id ?? '-').get(const GetOptions(source: Source.server)));
      return true;
    } catch (e) {
      debugPrint('tarik: $e');
      return e is FirebaseException && e.code == 'permission-denied'; // server menjawab
    }
  }

  Future<void> _satu(String nama) async {
    final ada = _kol[nama];
    if (ada != null) return Data._tunggu(ada.siap.future);
    final k = _kol[nama] = _Kol();
    if (_uji) return k.siap.complete();
    final ref = Data._db.collection('mk_$nama');
    final kueri = <Query<Map<String, dynamic>>>[];
    if (Data.aktif?.wali ?? false) {
      // wali hanya membaca catatan milik ananda; catatan kerja staf dianggap kosong (aturan database juga menolaknya)
      final sid = Data.aktif!.id.substring(2);
      if (_tanpaWali.contains(nama)) return k.siap.complete();
      if (nama == 'santriEdit') return _dokumen(k, nama, sid);
      kueri.add(_milikAnanda.contains(nama)
          ? ref.where('santri', isEqualTo: sid)
          : const {'absenHalaqah', 'absenKelas', 'motd'}.contains(nama)
              ? ref.where('status.$sid', isNull: false)
              : const {'story', 'dokumen'}.contains(nama)
                  ? ref.where('untuk', isEqualTo: 'semua')
                  : ref);
    } else if (_perSantri.contains(nama) && !(Data.aktif?.peran.any(_pimpinan.contains) ?? true)) {
      final ids = [for (final s in L.lingkupSantri()) s.id];
      for (var i = 0; i < ids.length; i += 30) {
        kueri.add(ref.where('santri', whereIn: ids.sublist(i, min(i + 30, ids.length))));
      }
    } else {
      kueri.add(ref);
    }
    k.kurang = kueri.length;
    if (kueri.isEmpty) k.siap.complete();
    for (final (n, q) in kueri.indexed) {
      k.sub.add(q.snapshots(includeMetadataChanges: true).listen((s) {
        if (s.docChanges.isEmpty && k.bagian.containsKey(n)) return;
        final baru = !k.bagian.containsKey(n);
        if (baru && s.metadata.isFromCache) return; // tunggu jawaban server: daftar yang belum lengkap bisa menyesatkan
        final m = baru ? <String, Dok>{} : k.bagian[n]!;
        if (baru) {
          for (final d in s.docs) {
            m[d.id] = {...(_polos(d.data()) as Map).cast<String, dynamic>(), 'id': d.id};
          }
        } else {
          for (final c in s.docChanges) {
            if (c.type == DocumentChangeType.removed) {
              m.remove(c.doc.id);
            } else {
              m[c.doc.id] = {...(_polos(c.doc.data()) as Map).cast<String, dynamic>(), 'id': c.doc.id};
            }
          }
        }
        k.bagian[n] = m;
        k.isi = {for (final b in k.bagian.values) ...b};
        if (nama == 'kalender') pasangKoreksiHijri(k.isi['setelan']?['hijriAwal']);
        if (baru && --k.kurang == 0 && !k.siap.isCompleted) k.siap.complete();
        versi++;
        L.segarkan();
        notifyListeners();
      }, onError: (Object e) {
        debugPrint('toko $nama: $e');
        // koleksi yang tidak boleh dibaca peran ini dianggap kosong, sama seperti di web
        if (e is FirebaseException && e.code == 'permission-denied') {
          if (!k.siap.isCompleted) k.siap.complete();
          return;
        }
        _kol.remove(nama);
        if (!k.siap.isCompleted) k.siap.completeError(e);
      }));
    }
    try {
      await Data._tunggu(k.siap.future);
    } catch (_) {
      if (_kol[nama] == k) _kol.remove(nama);
      for (final s in k.sub) {
        s.cancel();
      }
      rethrow;
    }
  }

  /// Satu dokumen saja (biodata ananda untuk akun wali).
  Future<void> _dokumen(_Kol k, String nama, String id) async {
    k.sub.add(Data._db.collection('mk_$nama').doc(id).snapshots().listen((d) {
      if (d.metadata.isFromCache && !d.exists) return;
      k.isi = {if (d.exists) id: {...(_polos(d.data()) as Map).cast<String, dynamic>(), 'id': id}};
      if (!k.siap.isCompleted) k.siap.complete();
      versi++;
      L.segarkan();
      notifyListeners();
    }, onError: (Object e) {
      debugPrint('toko $nama: $e');
      _kol.remove(nama);
      if (!k.siap.isCompleted) k.siap.completeError(e);
    }));
    await Data._tunggu(k.siap.future);
  }

  void tutup() {
    for (final k in _kol.values) {
      for (final s in k.sub) {
        s.cancel();
      }
    }
    _kol.clear();
    versi++;
    L.segarkan();
  }

  /// Isi langsung untuk uji hitungan (tanpa database).
  bool _uji = false;
  @visibleForTesting
  void isiUji(Map<String, Map<String, Dok>> data) {
    _uji = true;
    _kol.clear();
    for (final e in data.entries) {
      _kol[e.key] = _Kol()
        ..isi = {for (final d in e.value.entries) d.key: {...(_polos(d.value) as Map).cast<String, dynamic>(), 'id': d.key}}
        ..siap.complete();
    }
    versi++;
    L.segarkan();
  }

  /// Simpanan saat uji layar: masuk ke memori, bukan ke database.
  void _tulisUji(String kol, String id, Dok? isi) {
    final k = _kol[kol] ??= (_Kol()..siap.complete());
    k.isi = {for (final e in k.isi.entries) if (e.key != id) e.key: e.value, if (isi != null) id: {...(_polos(isi) as Map).cast<String, dynamic>(), 'id': id}};
    versi++;
    L.segarkan();
    notifyListeners();
  }
}

/// Simpan, koreksi, dan hapus dengan bentuk dokumen dan catatan perubahan (mk_log) yang sama dengan web (put/del + jejak.js).
class Simpan {
  /// Nilai khusus: kolom ini dihapus dari dokumen (hanya untuk [tulis] dengan gabung).
  static final hapusKolom = FieldValue.delete();

  static Object? _bungkus(Object? v, [bool dalamList = false]) {
    if (v is List) {
      final l = [for (final x in v) _bungkus(x, true)];
      return dalamList ? {'_arr': l} : l;
    }
    if (v is Map) return {for (final e in v.entries) '${e.key}': _bungkus(e.value)};
    return v;
  }

  static Map<String, dynamic> _bersih(Map<String, dynamic> isi) => {for (final e in isi.entries) if (e.key != 'id') e.key: _bungkus(e.value)};

  static Map<String, dynamic> _isiLog(String aksi, String col, String id, String ket, Dok? lama, Dok? baru) {
    final r = {...?lama, ...?baru};
    final sid = santriDariData(col, id, r);
    final rahasia = koleksiRahasia.contains(col);
    final beda = aksi == 'hapus' ? const <Map<String, String>>[] : bandingkan(lama, baru, col);
    final pondok = sid.isNotEmpty && L.santri(sid) != null
        ? L.pondokSantriDok(L.santri(sid)!)
        : RegExp(r'^(29|21)$').hasMatch('${r['pondok'] ?? ''}')
            ? '${r['pondok']}'
            : r['kelas'] is String
                ? pondokKelas('${r['kelas']}')
                : r['asrama'] is String
                    ? '${L.asrama('${r['asrama']}')?['pondok'] ?? ''}'
                    : r['halaqah'] is String
                        ? L.pondokHalaqahDok(L.halaqah('${r['halaqah']}')) ?? ''
                        : '';
    return {
      'aksi': aksi,
      'col': col,
      'id': id,
      // data rahasia: hanya siapa mengubah apa, tanpa isinya
      'ket': rahasia
          ? '${const {'bap': 'Berita acara pelanggaran', 'cekSehat': 'Cek kesehatan'}[col] ?? 'Catatan kesehatan'} ${L.santri(sid)?['nama'] ?? ''}'
          : ket.length > 200 ? ket.substring(0, 200) : ket,
      'pemilik': '${r['guru'] ?? r['pencatat'] ?? lama?['oleh'] ?? ''}',
      'santri': sid,
      'pondok': pondok,
      'beda': [
        for (final b in beda.take(40)) rahasia ? {'k': '${b['k']}', 'a': '(dirahasiakan)', 'b': '(dirahasiakan)'} : b
      ],
      'nBeda': beda.length,
      if (aksi == 'hapus' && !rahasia && lama != null) 'data': _bungkus(salinanJejak(lama)),
      'oleh': Data.aktif!.wali ? 'w:${Data.aktif!.id.substring(2)}' : Data.aktif!.id,
      'ts': DateTime.now().millisecondsSinceEpoch,
    };
  }

  /// Simpan satu dokumen. [ket] = judul di riwayat perubahan; dicatat hanya bila mengubah isian yang sudah ada
  /// (atau [catatBaru] untuk data induk). [gabung] = hanya kolom yang dikirim yang ditulis.
  static Future<void> tulis(String col, String id, Map<String, dynamic> isi, {bool gabung = false, String? ket, bool catatBaru = false}) async {
    final lama = Toko.i.dok(col, id);
    if (Toko.i._uji) {
      if (ket != null && (lama != null || catatBaru)) Toko.i._tulisUji('log', idBaru('l'), _isiLog(lama == null ? 'tambah' : 'ubah', col, id, ket, lama, gabung ? gabungDalam(lama, isi) : isi));
      return Toko.i._tulisUji(col, id, _bersih(gabung ? gabungDalam(lama, isi) : isi));
    }
    final ref = Data._db.collection('mk_$col').doc(id), bersih = _bersih(isi);
    final batch = Data._db.batch();
    batch.set(ref, bersih, gabung ? SetOptions(merge: true) : null);
    if (ket != null && (lama != null || catatBaru)) {
      batch.set(Data._db.collection('mk_log').doc(idBaru('l')), _isiLog(lama == null ? 'tambah' : 'ubah', col, id, ket, lama, gabung ? gabungDalam(lama, isi) : isi));
    }
    await Data._tunggu(batch.commit());
  }

  static Future<void> hapus(String col, String id, {required String ket}) async {
    final lama = Toko.i.dok(col, id);
    if (Toko.i._uji) {
      Toko.i._tulisUji('log', idBaru('l'), _isiLog('hapus', col, id, ket, lama, null));
      return Toko.i._tulisUji(col, id, null);
    }
    final batch = Data._db.batch()
      ..delete(Data._db.collection('mk_$col').doc(id))
      ..set(Data._db.collection('mk_log').doc(idBaru('l')), _isiLog('hapus', col, id, ket, lama, null));
    await Data._tunggu(batch.commit());
  }

  /// Satu baris riwayat perubahan tanpa isi data (untuk akun: sidik sandi tidak pernah ikut tercatat).
  static Future<void> catat(String aksi, String col, String id, String ket) async {
    final d = _isiLog(aksi, col, id, ket, null, null);
    if (Toko.i._uji) return Toko.i._tulisUji('log', idBaru('l'), d);
    await Data._tunggu(Data._db.collection('mk_log').doc(idBaru('l')).set(d));
  }

  /// Hapus tanpa riwayat (dokumen turunan, bukan catatan orang).
  static Future<void> buang(String col, String id) async {
    if (Toko.i._uji) return Toko.i._tulisUji(col, id, null);
    await Data._tunggu(Data._db.collection('mk_$col').doc(id).delete());
  }

  /// Data santri berubah: kunci masuk wali (mk_kodeWali) dan data ringkas (mk_santriRingkas) ikut, seperti selaraskan di web.
  static Future<void> selaraskanSantri(String sid, {required List<String> kunciLama, required List<String> kunciBaru, Dok? ringkas}) async {
    final dipakai = {for (final s in L.daftarSantri) if (s['id'] != sid) ...kunciWali(s)};
    final buangan = [for (final k in kunciLama) if (!kunciBaru.contains(k) && !dipakai.contains(k)) k], pasang = [for (final k in kunciBaru) if (!dipakai.contains(k)) k];
    if (Toko.i._uji) {
      for (final k in buangan) {
        Toko.i._tulisUji('kodeWali', k, null);
      }
      for (final k in pasang) {
        Toko.i._tulisUji('kodeWali', k, {'santri': sid});
      }
      return Toko.i._tulisUji('santriRingkas', sid, ringkas);
    }
    final db = Data._db, batch = db.batch(), ref = db.collection('mk_santriRingkas').doc(sid);
    for (final k in buangan) {
      batch.delete(db.collection('mk_kodeWali').doc(k));
    }
    for (final k in pasang) {
      batch.set(db.collection('mk_kodeWali').doc(k), {'santri': sid});
    }
    ringkas == null ? batch.delete(ref) : batch.set(ref, {...ringkas, 'ts': DateTime.now().millisecondsSinceEpoch});
    await Data._tunggu(batch.commit());
  }

  /// Gabungan dangkal-dalam untuk membandingkan isi sesudah simpan (gabungDalam di store.js).
  static Dok gabungDalam(Dok? lama, Map<String, dynamic> tambal) {
    final o = {...?lama};
    for (final e in tambal.entries) {
      final v = e.value;
      if (v is FieldValue) {
        o.remove(e.key);
      } else if (v is Map) {
        final a = o[e.key];
        o[e.key] = gabungDalam(a is Map ? a.cast<String, dynamic>() : null, v.cast<String, dynamic>());
      } else {
        o[e.key] = v;
      }
    }
    return o;
  }
}
