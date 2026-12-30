// Data dan pilihan Al-Qur'an. Teks, terjemah, catatan kaki, dan letak baris sama dengan web (Mushaf Kemenag, 604 halaman).

import 'berkas.dart';
import 'hp.dart';
import 'material.dart';
import 'quran_meta.dart';
import 'tajwid.dart';

const basmalah = '\u0628\u0650\u0633\u0652\u0645\u0650 \u0627\u0644\u0644\u0651\u0670\u0647\u0650 \u0627\u0644\u0631\u064e\u0651\u062d\u0652\u0645\u0670\u0646\u0650 \u0627\u0644\u0631\u064e\u0651\u062d\u0650\u064a\u0652\u0645\u0650';

typedef Ayat = (int s, int a);

String namaSurah(int s) => daftarSurah[s - 1].nama;
int jumlahAyat(int s) => daftarSurah[s - 1].ayat;
bool adaBasmalah(int s) => s != 1 && s != 9;

int juzDari(int s, int a) {
  var j = 1;
  for (var i = 0; i < awalJuz.length; i++) {
    final (js, ja) = awalJuz[i];
    if (s > js || (s == js && a >= ja)) j = i + 1;
  }
  return j;
}

/// Ayat terakhir juz [j].
Ayat akhirJuz(int j) {
  if (j == 30) return (114, 6);
  final (s, a) = awalJuz[j];
  return a > 1 ? (s, a - 1) : (s - 1, jumlahAyat(s - 1));
}

Ayat? ayatSesudah(int s, int a) => a < jumlahAyat(s) ? (s, a + 1) : s < 114 ? (s + 1, 1) : null;
Ayat? ayatSebelum(int s, int a) => a > 1 ? (s, a - 1) : s > 1 ? (s - 1, jumlahAyat(s - 1)) : null;

String angkaArab(int n) => [for (final d in '$n'.codeUnits) String.fromCharCode(d - 48 + 0x660)].join();
String labelAyat(Ayat x) => 'QS. ${namaSurah(x.$1)}: Ayat ${x.$2} (Juz ${juzDari(x.$1, x.$2)})';

/// Isi satu baris mushaf 15 baris.
sealed class BarisMushaf {}

class BarisKepala extends BarisMushaf {
  BarisKepala(this.s);
  final int s;
}

class BarisBasmalah extends BarisMushaf {}

class BarisTeks extends BarisMushaf {
  BarisTeks(this.bagian, this.tutup);

  /// Potongan ayat: surah, ayat, kelompok kata dari dan sampai.
  final List<(int, int, int, int)> bagian;

  /// Baris terakhir sebuah surah ditulis rata tengah.
  final bool tutup;
}

abstract final class Quran {
  static const _arab = 'quran/arab.json', _terjemah = 'quran/terjemah.json', _catatan = 'quran/catatan.json', _baris = 'quran/baris.json';

  static List<List<String>> _a = const [];
  static List<List<int>> _h = const [];
  static List<List<Ayat>> _hal = const [];
  static List<List<String>> _t = const [];
  static Map<String, Object?> _c = const {};
  static final _letak = <int, List<BarisMushaf>>{};
  static final _kelompok = <int, List<String>>{};
  static final _tajwid = <int, List<List<Potong>>>{};

  static bool get siap => _a.isNotEmpty;
  static bool get siapTerjemah => _t.isNotEmpty;

  static Future<void> muat({bool terjemah = false}) async {
    await Hp.siap();
    await Future.wait([_muatArab(), if (terjemah) _muatTerjemah()]);
  }

  static Future<void> _muatArab() async {
    if (siap) return;
    final hasil = await Future.wait([Berkas.json<Map>(_arab), Berkas.json<List>(_baris)]);
    if (siap) return;
    final d = hasil[0] as Map;
    _h = [for (final l in d['h'] as List) List<int>.from(l as List)];
    final hal = List.generate(605, (_) => <Ayat>[]);
    for (var s = 0; s < _h.length; s++) {
      for (var a = 0; a < _h[s].length; a++) {
        hal[_h[s][a]].add((s + 1, a + 1));
      }
    }
    _hal = hal;
    _a = [for (final l in d['a'] as List) List<String>.from(l as List)];
  }

  static Future<void> _muatTerjemah() async {
    if (siapTerjemah) return;
    final t = await Berkas.json<List>(_terjemah);
    try {
      _c = Map<String, Object?>.from(await Berkas.json<Map>(_catatan));
    } catch (_) {/* tanpa catatan kaki */}
    _t = [for (final l in t) List<String>.from(l as List)];
  }

  static String teks(int s, int a) => _a[s - 1][a - 1];
  static String terjemah(int s, int a) => siapTerjemah ? _t[s - 1][a - 1] : '';

  /// Terjemah dengan tanda [[n]] dan catatan kakinya; tanpa catatan = daftar kosong.
  static (String, List<(int, String)>) terjemahLengkap(int s, int a) {
    final c = _c['$s:$a'];
    if (c is! List) return (terjemah(s, a), const []);
    return (c[0] as String, [for (final x in c[1] as List) ((x as List)[0] as int, x[1] as String)]);
  }

  static int halaman(int s, int a) => siap ? _h[s - 1][a - 1] : 1;
  static List<Ayat> isiHalaman(int p) => _hal[p];

  static final _spasi = RegExp(r'\s+'), _huruf = RegExp('[\u0621-\u064a]');

  /// Kelompok kata ayat: kata beserta tanda waqaf sesudahnya (sama dengan web).
  static List<String> kelompok(int s, int a) => _kelompok[s * 1000 + a] ??= kelompokKata(teks(s, a));

  static List<String> kelompokKata(String teks) {
    final g = <String>[];
    for (final x in teks.split(_spasi)) {
      if (x.isEmpty) continue;
      if (_huruf.hasMatch(x) && !(g.isNotEmpty && !_huruf.hasMatch(g.last))) {
        g.add(x);
      } else if (g.isNotEmpty) {
        g.last = '${g.last} $x';
      } else {
        g.add(x);
      }
    }
    return g;
  }

  static List<List<Potong>> tajwid(int s, int a) => _tajwid[s * 1000 + a] ??= warnaiAyat(kelompok(s, a), muqathaah: pembukaSurah(s, a));

  static List<BarisMushaf> letak(int p) => _letak[p] ??= _susun(p);

  static List<BarisMushaf> _susun(int p) {
    final b = (Berkas.siap<List>(_baris)!)[p] as List;
    return [
      for (var i = 0; i < b.length; i++)
        switch ((b[i] as List)[0]) {
          's' => BarisKepala((b[i] as List)[1] as int),
          'b' => BarisBasmalah(),
          _ => _barisTeks(b, i),
        },
    ];
  }

  static BarisTeks _barisTeks(List b, int i) {
    final l = [for (final x in b[i] as List) ((x as List)[0] as int, x[1] as int, x[2] as int, x[3] as int)];
    final (s, a, _, sampai) = l.last;
    final kepala = i + 1 < b.length && (b[i + 1] as List)[0] == 's';
    return BarisTeks(l, kepala || (a == jumlahAyat(s) && sampai >= kelompok(s, a).length));
  }

  static final _tandaBaca = RegExp('[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u08d3-\u08ff]');
  static final _alif = RegExp('[\u0623\u0625\u0622\u0671]');
  static String tanpaHarakat(String t) => t.replaceAll(_tandaBaca, '').replaceAll(_alif, '\u0627').replaceAll('\u0649', '\u064a').replaceAll('\u0629', '\u0647');

  /// Cari di teks Arab atau terjemah, paling banyak [maks] hasil.
  static List<Ayat> cari(String q, {required bool arab, int maks = 60}) {
    final k = arab ? tanpaHarakat(q) : q.toLowerCase(), hasil = <Ayat>[];
    for (var s = 1; s <= 114; s++) {
      for (var a = 1; a <= jumlahAyat(s); a++) {
        if ((arab ? tanpaHarakat(teks(s, a)) : terjemah(s, a).toLowerCase()).contains(k)) {
          hasil.add((s, a));
          if (hasil.length >= maks) return hasil;
        }
      }
    }
    return hasil;
  }
}

/// Pilihan dan penanda bacaan di HP ini (kunci dan isinya sama dengan web).
abstract final class AturQuran {
  static const _kunci = 'mq:quran';
  static final berubah = ValueNotifier(0);
  static Map<String, Object?> get _d => Hp.peta(_kunci);

  static Object? baca(String k) => _d[k];
  static Future<void> tulis(Map<String, Object?> o) async {
    await Hp.siap();
    final d = {..._d, ...o}..removeWhere((_, v) => v == null);
    final jalan = Hp.tulis(_kunci, d);
    berubah.value++;
    await jalan;
  }

  static String? get mode => baca('mode') as String?;
  static String? get tema => baca('tema') as String?;
  static bool get tajwid => baca('tajwid') == true;
  static bool get terjemah => baca('terjemah') != false;
  static bool get otomatis => baca('otomatis') != false;
  static bool get pemutar => baca('pemutar') != false;
  static bool get khusus => baca('tampilHal') == 'khusus';
  static double get ukuran => (baca('ukuran') as num? ?? 28).toDouble();
  static double get ukuranTafsir => (baca('ukTf') as num? ?? 15).toDouble();
  static String get tabTafsir => baca('tfTab') as String? ?? 'terjemah';
  static String get qori => baca('qori') as String? ?? 'alafasy';

  static Ayat? _ayat(Object? x) => x is Map ? ((x['s'] as num).toInt(), (x['a'] as num).toInt()) : null;
  static List<Ayat> _daftar(String k) => [for (final x in baca(k) as List? ?? const []) _ayat(x)!];

  static Ayat? get akhir => _ayat(baca('akhir'));
  static Ayat? get akhirTafsir => _ayat(baca('tfAkhir'));
  static List<Ayat> get riwayat => _daftar('riwayat');
  static List<Ayat> get tersimpan => _daftar('simpan');
  static bool disimpan(int s, int a) => tersimpan.contains((s, a));

  static Map<String, Object?> _isi(int s, int a) => {'s': s, 'a': a, 't': DateTime.now().millisecondsSinceEpoch};

  static void catat(int s, int a, {bool paksa = false}) {
    if (!paksa && !otomatis) return;
    if (akhir == (s, a)) return;
    final lama = [for (final x in baca('riwayat') as List? ?? const []) if ((x as Map)['s'] != s) x];
    tulis({'akhir': _isi(s, a), 'riwayat': [_isi(s, a), ...lama].take(5).toList()});
  }

  /// Menyimpan atau menghapus ayat tersimpan; hasilnya kalimat untuk ditampilkan.
  static String gantiSimpan(int s, int a) {
    final l = baca('simpan') as List? ?? const [], ada = disimpan(s, a);
    tulis({
      'simpan': ada ? [for (final x in l) if (_ayat(x) != (s, a)) x] : [_isi(s, a), ...l],
    });
    return ada ? 'Ayat dihapus dari tersimpan' : 'Ayat disimpan';
  }
}

/// Warna layar Al-Qur'an. Terang atau gelapnya berdiri sendiri, tidak mengubah tema aplikasi.
class WarnaQuran {
  const WarnaQuran._(this.gelap, this.kertas, this.kepala, this.tinta, this.redup, this.garis, this.isi, this.sorot, this.sorotDasar);
  final bool gelap;
  final Color kertas, kepala, tinta, redup, garis, isi, sorot, sorotDasar;

  static const emas = Color(0xFFB08A57), tombol = Color(0xFF2E8B6E);
  static const terang = WarnaQuran._(false, Color(0xFFFFFDF6), Color(0xFFFFFDF6), Color(0xFF1C1A14), Color(0xFF5E6B65), Color(0xFFE6E9E4), Color(0xFFF2F5F3), Color(0xFF8A5A12), Color(0x33C9A35C));
  static const malam = WarnaQuran._(true, Color(0xFF161616), Color(0xFF0B0B0B), Color(0xFFEDEDED), Color(0xFFA9B3AD), Color(0xFF333333), Color(0xFF2A2A2A), Color(0xFFF2C46B), Color(0x22F2C46B));

  // layar belajar di web: Fiqih, Kitab, Tajwid (.tja) serta Dzikir (.dz); `isi` di sini = kartu putih bergaris
  static const belajar = WarnaQuran._(false, Color(0xFFF3F6F4), Color(0xFFF3F6F4), Color(0xFF0E1A13), Color(0xFF5B6A63), Color(0xFFDDE5E1), Color(0xFFFFFFFF), Color(0xFF8A5A12), Color(0x33C9A35C));
  static const belajarMalam = WarnaQuran._(true, Color(0xFF0E1712), Color(0xFF0E1712), Color(0xFFE3EDE7), Color(0xFFA3B4AB), Color(0xFF2A3732), Color(0xFF18201D), Color(0xFFF2C46B), Color(0x22F2C46B));
  static const dzikir = WarnaQuran._(false, Color(0xFFF4F6F5), Color(0xFFF4F6F5), Color(0xFF16201B), Color(0xFF66736C), Color(0xFFE1E7E4), Color(0xFFFFFFFF), Color(0xFF8A5A12), Color(0x33C9A35C));
  static const dzikirMalam = WarnaQuran._(true, Color(0xFF1C1C1E), Color(0xFF000000), Color(0xFFEDEDED), Color(0xFFA9B3AD), Color(0xFF333333), Color(0xFF1E1E1E), Color(0xFFF2C46B), Color(0x22F2C46B));

  /// Hijau tombol dan tautan layar belajar.
  static const hijau = Color(0xFF0F6B4A);
  Color get tautan => gelap ? const Color(0xFF7FD3AE) : hijau;
  Color get arab => gelap ? const Color(0xFFF0928C) : const Color(0xFFA3262A); // huruf Arab penanda

  static WarnaQuran kini(BuildContext context) => dari(context, AturQuran.tema);
  static WarnaQuran dari(BuildContext context, String? tema) => switch (tema) {
        'gelap' => malam,
        'terang' => terang,
        _ => Theme.of(context).brightness == Brightness.dark ? malam : terang,
      };

  Color tajwid(String k) => switch (k) {
        'gn' => gelap ? const Color(0xFFF062D0) : const Color(0xFFD11F9C),
        'ik' || 'mj' => gelap ? const Color(0xFF62CC3A) : const Color(0xFF2C9418),
        'iq' => gelap ? const Color(0xFF8C9BFF) : const Color(0xFF4656D6),
        'ib' || 'bs' => const Color(0xFF8E949A),
        'ql' => gelap ? const Color(0xFF4F86FF) : const Color(0xFF1E5BDB),
        'mw' => gelap ? const Color(0xFF4EE3F0) : const Color(0xFF0793B0),
        'ml' => gelap ? const Color(0xFFFF5C4D) : const Color(0xFFD33A2C),
        _ => tinta,
      };
}
