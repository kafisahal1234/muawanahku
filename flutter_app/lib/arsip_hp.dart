// Hemat bacaan akun staf (sama tujuannya dengan src/arsip_hp.js, web v28.7): catatan yang lebih tua dari sepekan dipakai dari salinan
// '<koleksi>@toko' di HP, dan yang diunduh hanya yang baru. Isi Toko tetap LENGKAP, jadi tidak ada hitungan yang berubah.
// Perubahan pada catatan lama ditandai server di mk_ubahLama/<koleksi>~<id> {kol, id, ts} (tools/notif/ubah_lama.mjs); catatan itu dibaca ulang.
// Setiap salinan membawa jam SERVER saat isinya terakhir lengkap (CapArsip). Ragu sedikit saja: semuanya diunduh seperti biasa.
part of 'data.dart';

typedef ArsipLama = ({Map<String, Dok> isi, int jam});

mixin ArsipHp on ChangeNotifier {
  /// Koleksi dan kolom tanggalnya. Harus sama dengan KOL_ARSIP di tools/notif/ubah_lama.mjs.
  static const kolom = {'setoran': 'tanggal', 'absenHalaqah': 'tanggal', 'absenKelas': 'tanggal', 'motd': 'tanggal', 'mutabaah': 'tanggal', 'khidmah': 'tanggal', 'izin': 'ts'};
  static const _jamMs = 3600000, _hariMs = 24 * _jamMs, maksUbah = 300, maksHari = 30;

  static bool kena(String nama) => kolom.containsKey(nama) && !(Data.aktif?.wali ?? true);

  /// Tanggal awal yang tetap diunduh: 7 hari sebelum [jam]. Server menandai yang lebih tua dari 6 hari, jadi tidak ada yang terlewat.
  static String sejak(int jam) => DateTime.fromMillisecondsSinceEpoch(jam + 7 * _jamMs - 7 * _hariMs, isUtc: true).toIso8601String().substring(0, 10);
  static int _awalHari(String tgl) => DateTime.parse('${tgl}T00:00:00Z').millisecondsSinceEpoch - 7 * _jamMs;

  /// Catatan ini ikut diunduh sejak tanggal [tgl]; sama dengan saringan kuerinya.
  static bool baru(String nama, Dok d, String tgl) => switch ((kolom[nama], d[kolom[nama]])) {
        ('ts', final num v) => v >= _awalHari(tgl),
        ('tanggal', final String v) => v.compareTo(tgl) >= 0,
        _ => false,
      };

  Toko get _t => this as Toko;
  StreamSubscription<void>? _subUbah;
  Completer<void>? _ubahSiap;
  int _ubahSejak = 0;
  int _jamServer = 0; // penanda terbaru yang sudah selesai dipasang; 0 = belum terbukti server menandai
  final _tanda = <String, ({String kol, String id, int ts})>{};
  Future<void> _urutUbah = Future.value();

  /// Guru hanya membaca setoran santrinya: bila daftar santrinya berubah, salinannya tidak dilanjutkan.
  String _lingkup(String nama) => _sempit(nama) ? Simpanan.sidikAkun(([for (final s in L.lingkupSantri()) s.id]..sort()).join(',')) : '';
  bool _sempit(String nama) => Toko._perSantri.contains(nama) && !(Data.aktif?.peran.any(Toko._pimpinan.contains) ?? true);

  /// Jam HP yang terlalu maju tidak boleh ikut menentukan, karena itu yang dipakai yang paling tua.
  CapArsip? _cap(String nama, String lingkup, [int? jam]) =>
      !kena(nama) || (jam ?? _jamServer) == 0 ? null : (jam: min(DateTime.now().millisecondsSinceEpoch - _jamMs, jam ?? _jamServer), lingkup: lingkup);

  Future<ArsipLama?> _arsip(String nama, String lingkup) async {
    if (!kena(nama) || !Simpanan.ada('$nama@toko')) return null;
    final s = await Simpanan.baca('$nama@toko'), c = s?.cap;
    if (c == null || c.lingkup != lingkup || DateTime.now().millisecondsSinceEpoch - c.jam > maksHari * _hariMs) return null;
    return (isi: s!.isi, jam: c.jam);
  }

  Query<Map<String, dynamic>> get _refUbah => Data._db.collection('mk_ubahLama');

  /// Kueri catatan baru saja. Setoran guru: mengunduh sepekan setoran satu pondok hanya bila itu lebih sedikit daripada seluruh setoran
  /// santrinya (menyaring santri dan tanggal sekaligus perlu indeks tambahan di database); null = unduh seperti biasa.
  List<Query<Map<String, dynamic>>>? _kueriBaru(String nama, String tgl, Map<String, Dok> isi) {
    if (_sempit(nama)) {
      final baruKu = isi.values.where((d) => baru(nama, d, tgl)).length, santriKu = L.lingkupSantri().length;
      if (santriKu == 0 || max(baruKu, santriKu) * L.daftarSantri.length / santriKu * 1.5 > isi.length) return null;
    }
    final Object batas = kolom[nama] == 'ts' ? _awalHari(tgl) : tgl;
    return [Data._db.collection('mk_$nama').where(kolom[nama]!, isGreaterThanOrEqualTo: batas)];
  }

  Set<String>? _hanya(String nama) => _sempit(nama) ? {for (final s in L.lingkupSantri()) s.id} : null;

  /// Mendengar penanda server sejak [sejakJam] (null = dari bukti terakhir saja). Selesai = semua penanda sejak itu sudah dikenal.
  Future<void> _pantauUbah(int? sejakJam) async {
    final sesi = Simpanan.sesi;
    if (sejakJam == null) {
      if (_subUbah != null) return;
      try {
        final ts = (await Data._tunggu(Data._db.collection('mk_ubahLama').doc('_aktif').get(const GetOptions(source: Source.server)))).data()?['ts'];
        if (ts is! num || sesi != Simpanan.sesi || _subUbah != null) return; // belum ada: server belum terbukti menandai, jadi jangan menyimpan
        sejakJam = ts.toInt() - 1;
      } catch (e) {
        return debugPrint('ubahLama: $e');
      }
    }
    if (_subUbah != null && sejakJam >= _ubahSejak) return _ubahSiap!.future;
    _subUbah?.cancel();
    _ubahSejak = sejakJam;
    final siap = Completer<void>(), dulu = _ubahSiap;
    siap.future.ignore();
    if (dulu != null && !dulu.isCompleted) dulu.complete(siap.future);
    _ubahSiap = siap;
    _subUbah = _refUbah.where('ts', isGreaterThan: sejakJam).snapshots(includeMetadataChanges: true).listen((s) {
      if (s.metadata.isFromCache) return;
      var jam = 0;
      final datang = <String>[];
      // semua dokumen, bukan hanya perubahannya: perubahan yang datang bersama tanda "dari cache" tidak boleh terlewat
      for (final d in s.docs) {
        final x = d.data(), ts = x['ts'];
        if (ts is! num) continue;
        jam = max(jam, ts.toInt());
        if (d.id == '_aktif' || _tanda[d.id]?.ts == ts.toInt()) continue;
        _tanda[d.id] = (kol: '${x['kol']}', id: '${x['id']}', ts: ts.toInt());
        datang.add(d.id);
      }
      if (siap.isCompleted && datang.isEmpty && jam <= _jamServer) return;
      _urutUbah = _urutUbah.then((_) async {
        if (sesi != Simpanan.sesi) return;
        for (final nama in {for (final d in datang) _tanda[d]!.kol}) {
          final k = _t._kol[nama];
          if (k == null || !k.bagian.containsKey(-1)) continue; // yang diunduh penuh sudah mengikuti perubahannya sendiri
          final lama = {...k.bagian[-1]!}, ganti = await _bacaUbah(nama, {for (final d in datang) if (_tanda[d]!.kol == nama) _tanda[d]!.id});
          if (_t._kol[nama] != k || !k.bagian.containsKey(-1)) continue;
          if (ganti == null) {
            _t._penuh(nama, k);
            continue;
          }
          _tempel(nama, lama, ganti, k.sejak);
          for (final e in ganti.entries) {
            if (!lama.containsKey(e.key) && e.value != null) continue; // sudah menjadi catatan baru: pendengarnya yang mengurus
            for (final b in k.bagian.entries) {
              if (b.key >= 0) b.value.remove(e.key);
            }
          }
          k.bagian[-1] = lama;
          if (k.kurang <= 0) _t._tampil(nama, k, server: k.langsung);
        }
        final pertama = _jamServer == 0;
        _jamServer = max(_jamServer, jam);
        if (!siap.isCompleted) siap.complete();
        if (pertama && jam > 0) {
          for (final e in _t._kol.entries) {
            if (kena(e.key) && e.value.langsung && e.value.kurang <= 0) _t._segar(e.key, e.value);
          }
        }
      }).catchError((Object e) => debugPrint('ubahLama: $e'));
    }, onError: (Object e) {
      debugPrint('ubahLama: $e');
      _subUbah = null;
      _jamServer = 0;
      for (final x in [..._t._kol.entries]) {
        if (x.value.arsip) _t._penuh(x.key, x.value);
      }
      if (!siap.isCompleted) siap.completeError(e);
    });
    return siap.future;
  }

  /// Isi terbaru catatan bertanda; null di dalamnya = sudah dihapus. Hasil null = terlalu banyak atau ada yang gagal dibaca.
  Future<Map<String, Dok?>?> _bacaUbah(String nama, Set<String> id) async {
    if (id.length > maksUbah) return null;
    try {
      final ref = Data._db.collection('mk_$nama');
      return Map.fromEntries(await Future.wait([
        for (final x in id)
          Data._tunggu(ref.doc(x).get(const GetOptions(source: Source.server))).then((d) => MapEntry(x, d.exists ? {...(Toko._polos(d.data()) as Map).cast<String, dynamic>(), 'id': x} : null)),
      ]));
    } catch (e) {
      debugPrint('ubahLama $nama: $e');
      return null;
    }
  }

  /// Catatan lama yang sudah dibaca ulang dipasang ke [lama]; yang dihapus, yang kini termasuk baru, dan milik santri lain dilepas.
  void _tempel(String nama, Map<String, Dok> lama, Map<String, Dok?> ganti, String tgl) {
    final hanya = _hanya(nama);
    for (final e in ganti.entries) {
      final d = e.value;
      d == null || baru(nama, d, tgl) || hanya != null && !hanya.contains(d['santri']) ? lama.remove(e.key) : lama[e.key] = d;
    }
  }

  /// Memasang catatan lama dari HP sesudah semua penanda yang tertinggal dibaca.
  Future<void> _pasangLama(String nama, _Kol k, ArsipLama a, String tgl) async {
    k
      ..sejak = tgl
      ..hanya = _hanya(nama);
    final cek = a.jam - _jamMs;
    try {
      await _pantauUbah(cek);
      await (_urutUbah = _urutUbah.then((_) async {
        bool batal() => _t._kol[nama] != k || !k.arsip;
        if (batal()) return;
        final ganti = await _bacaUbah(nama, {for (final x in _tanda.values) if (x.kol == nama && x.ts > cek) x.id});
        if (batal()) return;
        if (ganti == null) return _t._penuh(nama, k);
        final lama = <String, Dok>{for (final e in a.isi.entries) if (!baru(nama, e.value, tgl)) e.key: {...e.value, 'id': e.key}};
        _tempel(nama, lama, ganti, tgl);
        _jamServer = max(_jamServer, a.jam); // tidak ada penanda baru: jam salinan ini masih berlaku
        k.bagian[-1] = lama;
        k.kurang--;
        if (k.kurang <= 0) _t._tampil(nama, k, server: true);
      }));
    } catch (e) {
      debugPrint('arsip $nama: $e');
      if (_t._kol[nama] == k && k.arsip) _t._penuh(nama, k);
    }
  }

  @visibleForTesting
  bool dariHpUji(String nama) => _t._kol[nama]?.arsip ?? false;

  @visibleForTesting
  Future<bool> bekaliUji(String nama) => _bekaliArsip(nama, _t._kueri(nama)!, Simpanan.sesi);

  /// Salinan untuk layar yang belum dibuka: hanya yang baru diunduh bila salinan lamanya masih bisa dilanjutkan.
  Future<bool> _bekaliArsip(String nama, List<Query<Map<String, dynamic>>> penuh, int sesi) async {
    Map<String, Dok> rapi(Map<String, Dok> m) => {for (final e in m.entries) e.key: {...(Toko._polos(e.value) as Map).cast<String, dynamic>(), 'id': e.key}};
    final lingkup = _lingkup(nama), a = await _arsip(nama, lingkup);
    Map<String, Dok>? isi;
    var jam = 0;
    if (a != null) {
      final tgl = sejak(a.jam), kueri = _kueriBaru(nama, tgl, a.isi), hanya = _hanya(nama);
      if (kueri != null) {
        final tanda = await Data._koleksi(_refUbah.where('ts', isGreaterThan: a.jam - _jamMs));
        final ganti = await _bacaUbah(nama, {for (final x in tanda.values) if (x['kol'] == nama) '${x['id']}'});
        if (ganti != null) {
          final lama = <String, Dok>{for (final e in a.isi.entries) if (!baru(nama, e.value, tgl)) e.key: e.value};
          _tempel(nama, lama, ganti, tgl);
          for (final q in kueri) {
            lama.addAll(rapi(await Data._koleksi(q))..removeWhere((_, d) => hanya != null && !hanya.contains(d['santri'])));
          }
          isi = lama;
          jam = [a.jam, for (final x in tanda.values) if (x['ts'] case final num t) t.toInt()].reduce(max);
        }
      }
    }
    if (isi == null) {
      // jam server dibaca SEBELUM isinya, supaya perubahan di antaranya tidak terlewat
      final ts = (await Data._tunggu(Data._db.collection('mk_ubahLama').doc('_aktif').get(const GetOptions(source: Source.server)))).data()?['ts'];
      if (ts is num) jam = ts.toInt();
      if (penuh.length == 1 && ((await Data._tunggu(penuh.single.count().get())).count ?? 0) > Simpanan.maks) return false;
      isi = {for (final q in penuh) ...rapi(await Data._koleksi(q))};
    }
    if (sesi != Simpanan.sesi) return false;
    await Simpanan.simpan('$nama@toko', isi, cap: _cap(nama, lingkup, jam));
    return true;
  }

  void _tutupUbah() {
    _subUbah?.cancel();
    _subUbah = null;
    _ubahSiap = null;
    _ubahSejak = _jamServer = 0;
    _tanda.clear();
  }
}
