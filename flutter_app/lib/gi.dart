// Permainan Games Islami tiap mode (Balita, Anak-anak, Remaja, Dewasa): daftar, level, bintang, dan penyusun soalnya.
// Sama dengan web (src/gi_main.js, gi_isi.js, gi_pikir.js, gi_gerak.js): lima level yang semuanya boleh langsung dibuka; keliru hanya mengurangi bintang.
import 'dart:math';

import 'berkas.dart';
import 'kuis.dart';

typedef MainGi = ({String id, String n, String r, int w, String a, Set<String> m});

/// Sumber acak satu permainan.
class Dadu {
  Dadu(int benih) : _r = pengacak(benih);
  final double Function() _r;
  double r() => _r();
  int n(int maks) => (_r() * maks).floor();
  List<T> ak<T>(Iterable<T> l) => acakDaftar(l, (_r() * 1e9).floor());
  List<T> ambil<T>(Iterable<T> l, int n) => ak(l).take(n).toList();
}

/// Nilai menurut tingkat 1 sampai 9; tingkat di atas daftar memakai nilai terakhir.
T kd<T>(int k, List<T> v) => v[min(v.length, max(1, k)) - 1];
String besarkan(String t) => t.isEmpty ? t : t[0].toUpperCase() + t.substring(1);

const levelGi = ['Mudah sekali', 'Mudah', 'Sedang', 'Sulit', 'Paling sulit'];
const dasarGi = {'balita': 0, 'anak': 2, 'remaja': 4, 'dewasa': 4};
const buahGi = [('apel', 'apel'), ('pisang', 'pisang'), ('jeruk', 'jeruk'), ('stroberi', 'stroberi'), ('semangka', 'semangka'), ('bintang', 'bintang'), ('balon', 'balon'), ('ikan', 'ikan')];
const bayangGi = ['gajah', 'unta', 'sapi', 'kucing', 'kelinci', 'katak', 'ular', 'masjid', 'bulan', 'payung', 'bus', 'perahu', 'apel', 'pisang', 'anggur', 'ayam', 'ikan', 'burung'];
const kembarGi = ['masjid', 'bulan', 'matahari', 'lebah', 'ikan', 'kucing', 'apel', 'anggur', 'balon', 'unta', 'perahu', 'ayam'];
const warnaGi = ['merah', 'kuning', 'biru', 'hijau', 'jingga', 'ungu', 'merah muda', 'cokelat'], bentukGi = ['lingkaran', 'segitiga', 'persegi', 'bintang', 'hati', 'belah ketupat'];
const serupaGi = [('kucing', 'singa'), ('apel', 'stroberi'), ('pisang', 'semangka'), ('ikan', 'burung'), ('bulan', 'bintang'), ('balon', 'payung'), ('bus', 'perahu'), ('kelinci', 'ayam'), ('matahari', 'bulan'), ('mobil', 'sepeda'), ('buku', 'pensil'), ('kupu', 'lebah')];
const angkaGi = ['Satu', 'Dua', 'Tiga', 'Empat', 'Lima', 'Enam', 'Tujuh', 'Delapan', 'Sembilan', 'Sepuluh'];

abstract final class Gi {
  static Map _d = const {};
  static List<MainGi> main = const [];
  static bool get siap => main.isNotEmpty;
  static Future<void> muat() async {
    if (siap) return;
    final d = await Berkas.json<Map>('hp/main');
    _d = d;
    main = [for (final x in (d['main'] as List).cast<Map>()) (id: '${x['id']}', n: '${x['n']}', r: '${x['r']}', w: int.parse('FF${'${x['w']}'.substring(1)}', radix: 16), a: '${x['a']}', m: '${x['m']}'.split(' ').toSet())];
  }

  static List<List> _l(String k) => (_d[k] as List).cast<List>();
  static List<(String, String)> get ruang => [for (final x in _l('ruang')) ('${x[0]}', '${x[1]}')];
  static List<({String gb, String n, List<String> t, List<String> lain})> get siapa => [for (final x in _l('siapa')) (gb: '${x[0]}', n: '${x[1]}', t: List<String>.from(x[3] as List), lain: List<String>.from(x[4] as List))];
  static Map<String, String> get cuaca => {for (final e in (_d['cuaca'] as Map).entries) '${e.key}': '${(e.value as List)[0]}'};
  static List<({String o, String l, String t, String c, List<String> b, String j})> hati(String m) =>
      [for (final x in ((_d['hati'] as Map)[m] as List).cast<Map>()) (o: '${x['o']}', l: '${x['l']}', t: '${x['t']}', c: '${x['c']}', b: List<String>.from(x['b'] as List), j: '${x['j']}')];
  static List<({String gb, String n, bool apung, String j})> get apung => [for (final x in _l('apung')) (gb: '${x[0]}', n: '${x[1]}', apung: x[2] == 1, j: '${x[3]}')];
  static List<Makanan> get makan => [for (final x in _l('makan')) (h: '${x[0]}', n: '${x[1]}', m: '${x[2]}', nm: '${x[3]}')];
  static List<(String, String)> get kata => [for (final x in _l('kata')) ('${x[0]}', '${x[1]}')];
  static List<(String, String)> tebakKata(int l) => [for (final x in ((_d['tebakkata'] as List)[l - 1] as List).cast<List>()) ('${x[0]}', '${x[1]}')];
  static List<(String, int)> get barang => [for (final x in _l('barang')) ('${x[0]}', (x[2] as num).toInt())];
  static List<List<String>> get campuran => [for (final x in _l('campuran')) List<String>.from(x)];
  static List<(String, List<(double, double)>)> get titik => [for (final x in _l('titik')) ('${x[0]}', [for (final p in (x[1] as List).cast<List>()) ((p[0] as num).toDouble(), (p[1] as num).toDouble())])];
  static List<String> ide(String m) => List<String>.from((_d['ide'] as Map)[m] as List);
  static Map<String, String> get abjad => Map<String, String>.from(_d['abjad'] as Map);
  // bahan seni: [nama, daerah, garis hiasan, kelompok gerak]
  static List<List> lembar(int k) => [for (final x in (_d['lembar'] as List).cast<List>().sublist(k < 2 ? 0 : 2, k < 2 ? 2 : 3)) ...x.cast<List>()];
  static List<List> get pandang => _l('pandang');
  static List<List> get mozaik => _l('mozaik');
  static List<List> get langkah => _l('langkah');
  static List<List<(String, String)>> get kaligrafi => [for (final x in _l('kaligrafi')) [for (final y in x.cast<List>()) ('${y[0]}', '${y[1]}')]];
  static List<(String, String, String)> get kertas => _kertas ??= [for (final x in _l('kertas')) ('${x[0]}', '${x[1]}', '${x[2]}')];
  static List<(String, String, String)>? _kertas;
  static List<String> get huruf => List<String>.from(_d['huruf'] as List);

  static MainGi cari(String id) => main.firstWhere((x) => x.id == id);
  static List<MainGi> mode(String m) => [for (final x in main) if (x.m.contains(m)) x];

  // ---------- bintang ----------
  static Map _b(String g, String m) => ((MainKuis.data['gi'] as Map?)?['$g.$m'] as Map?) ?? const {};
  static int bintang(String g, String m, int l) => ((_b(g, m)['$l'] as num?) ?? 0).toInt();
  static int jumlah(String g, String m) => [for (var l = 1; l <= 5; l++) bintang(g, m, l)].reduce((a, b) => a + b);

  /// Level berikutnya yang belum pernah selesai.
  static int level(String g, String m) {
    for (var l = 1; l <= 5; l++) {
      if (bintang(g, m, l) == 0) return l;
    }
    return 5;
  }

  /// Satu level selesai: bintang dari jumlah keliru, poin 10 (15 bila baru pertama tiga bintang).
  static ({int b, int poin, String naik}) selesai(String g, String m, int l, int keliru) {
    final b = keliru <= 1 ? 3 : keliru <= 4 ? 2 : 1, lalu = bintang(g, m, l), poin = 10 + (b == 3 && lalu < 3 ? 5 : 0);
    MainKuis.data['gi'] = {...?(MainKuis.data['gi'] as Map?), '$g.$m': {..._b(g, m), '$l': max(lalu, b)}};
    final naik = MainKuis.catatMain(poin);
    MainKuis.catatMisi('g');
    MainKuis.klaimMisi();
    return (b: b, poin: poin, naik: naik);
  }

  /// Permainan pilihan hari ini: didahulukan yang belum pernah dimainkan.
  static MainGi hariIni(String m, int hari) {
    final l = mode(m), sisa = [for (final x in l) if (jumlah(x.id, m) == 0) x], a = sisa.isEmpty ? l : sisa;
    return a[hari % a.length];
  }
}

typedef Makanan = ({String h, String n, String m, String nm});
String kalimatAntar(Makanan b) => '${b.n} lapar! Mana ${b.nm}nya?';
String kalimatCampur(List<String> c) => '${besarkan(c[0])} dicampur ${c[1]}, jadi apa?';

// ================= PIKIR =================
typedef QSiapa = ({({String gb, String n, List<String> t, List<String> lain}) x, List<String> op});
List<QSiapa> buatSiapa(int k, Dadu d, String m, int l) => [for (final x in d.ambil(Gi.siapa, 5)) (x: x, op: d.ak([x.gb, ...d.ambil(x.lain, m == 'balita' ? kd(l, const [1, 2, 2, 3, 3]) : kd(l, const [2, 3, 3, 5, 5]))]))];

typedef QHati = ({({String o, String l, String t, String c, List<String> b, String j}) x, List<String> c, List<String> b});
List<QHati> buatHati(int k, Dadu d, String m, int l) {
  final s = Gi.hati(m), cc = Gi.cuaca.keys;
  return [
    for (var i = 0; i < 3; i++)
      if (s[((l - 1) * 3 + i) % s.length] case final x)
        (x: x, c: d.ak([x.c, ...d.ambil(cc.where((c) => c != x.c && !(x.c == 'cerah' && c == 'pelangi') && !(x.c == 'pelangi' && c == 'cerah')), kd(l, const [1, 2, 2, 3, 4]))]), b: d.ak(x.b.take(m == 'balita' ? 2 : kd(l, const [2, 3, 3, 4, 4]))))
  ];
}

typedef QKata = ({String gb, String kata, List<String> h});
List<QKata> buatKata(int k, Dadu d) {
  final p = kd(k, const [3, 3, 4, 4, 5, 5, 6, 7, 8]), l = [for (final x in Gi.kata) if (x.$2.length <= p && x.$2.length >= p - 1) x], z = l.length >= 5 ? l : [for (final x in Gi.kata) if (x.$2.length >= p - 2) x];
  return [for (final (gb, kata) in d.ambil(z, 5)) (gb: gb, kata: kata, h: d.ak([...kata.split(''), ...d.ambil('AIUEOKNTSRMBL'.split('').where((h) => !kata.contains(h)), kd(k, const [0, 0, 0, 1, 2, 3, 3, 4, 5]))]))];
}

List<(String, String)> buatTebakKata(Dadu d, String m, int l) => d.ambil(Gi.tebakKata(l), m == 'dewasa' && l > 1 ? 2 : 1);

/// Nilai tiap huruf tebakan: 2 tepat, 1 ada tetapi beda tempat, 0 tidak ada.
List<int> nilaiKata(String t, String j) {
  final n = j.split(''), r = List.filled(t.length, 0);
  for (var i = 0; i < t.length; i++) {
    if (t[i] != j[i]) continue;
    r[i] = 2;
    n[i] = '';
  }
  for (var i = 0; i < t.length; i++) {
    final p = r[i] == 2 ? -1 : n.indexOf(t[i]);
    if (p < 0) continue;
    r[i] = 1;
    n[p] = '';
  }
  return r;
}

typedef QWarung = ({List<(String, int)> b, int total, int bayar, bool kembali, bool bantu, List<int> u});
List<QWarung> buatWarung(int k, Dadu d) => [
      for (var i = 0; i < 4; i++)
        () {
          final b = [for (final (gb, h) in d.ambil(Gi.barang.where((x) => k > 5 || x.$2 <= 8), kd(k, const [1, 1, 1, 1, 2, 2, 2, 3, 3]))) (gb, h * 1000 + (k >= 4 && d.r() < .5 ? 500 : 0))], total = b.fold(0, (a, x) => a + x.$2);
          return (
            b: b,
            total: total,
            kembali: k >= 7 || (k == 6 && d.r() < .5),
            bayar: const [10000, 20000, 50000, 100000].firstWhere((x) => x > total),
            bantu: k < 6,
            u: k < 4 ? const [1000, 2000, 5000] : k < 6 ? const [500, 1000, 2000, 5000, 10000] : const [500, 1000, 2000, 5000, 10000, 20000],
          );
        }()
    ];

typedef QSudoku = ({int n, int bw, List<int> j, List<int> s, List<String> g});
const _isiSudoku = [
  ['apel', 'pisang', 'anggur', 'jeruk', 'stroberi', 'nanas'],
  ['kucing', 'ayam', 'kelinci', 'ikan', 'kupu', 'bebek'],
  ['masjid', 'bulan', 'matahari', 'bintang', 'payung', 'pohon'],
  ['mobil', 'bus', 'sepeda', 'kereta', 'perahu', 'pesawat'],
];

/// Jumlah jawaban papan ini, dihitung sampai [maks].
int jumlahSudoku(List<int> p, int n, int bw, int maks) {
  const bh = 2;
  bool boleh(int i, int v) {
    final y = i ~/ n, x = i % n, y0 = y - y % bh, x0 = x - x % bw;
    for (var k = 0; k < n; k++) {
      if (p[y * n + k] == v || p[k * n + x] == v) return false;
    }
    for (var a = 0; a < bh; a++) {
      for (var b = 0; b < bw; b++) {
        if (p[(y0 + a) * n + x0 + b] == v) return false;
      }
    }
    return true;
  }

  var t = -1;
  List<int>? pil;
  for (var i = 0; i < n * n; i++) {
    if (p[i] >= 0) continue;
    final o = [for (var v = 0; v < n; v++) if (boleh(i, v)) v];
    if (pil == null || o.length < pil.length) {
      t = i;
      pil = o;
    }
  }
  if (t < 0) return 1;
  var c = 0;
  for (final v in pil!) {
    p[t] = v;
    c += jumlahSudoku(p, n, bw, maks - c);
    p[t] = -1;
    if (c >= maks) break;
  }
  return c;
}

List<QSudoku> buatSudoku(int k, Dadu d) {
  final n = k < 7 ? 4 : 6, bw = n == 4 ? 2 : 3, simbol = d.ak([for (var i = 0; i < n; i++) i]);
  const bh = 2;
  final baris = [for (final b in d.ak([for (var i = 0; i < n ~/ bh; i++) i])) ...[for (final i in d.ak(const [0, 1])) b * bh + i]], kolom = [for (final b in d.ak([for (var i = 0; i < n ~/ bw; i++) i])) ...[for (final i in d.ak([for (var i = 0; i < bw; i++) i])) b * bw + i]];
  final j = [for (final y in baris) for (final x in kolom) simbol[(bw * (y % bh) + y ~/ bh + x) % n]], s = [...j];
  var sisa = kd(k, const [4, 5, 6, 7, 8, 10, 14, 18, 22]);
  for (final i in d.ak([for (var i = 0; i < n * n; i++) i])) {
    if (sisa == 0) break;
    final v = s[i];
    s[i] = -1;
    if (jumlahSudoku([...s], n, bw, 2) == 1) {
      sisa--;
    } else {
      s[i] = v;
    }
  }
  return [(n: n, bw: bw, j: j, s: s, g: d.ak(d.ak(_isiSudoku).first))];
}

typedef QCermin = ({int n, int t, List<String> w, Map<(int, int), String> p});
List<QCermin> buatCermin(int k, Dadu d) {
  final n = kd(k, const [2, 3, 3, 4, 4, 4, 5, 5, 6]), t = kd(k, const [4, 4, 5, 5, 6, 7, 8, 9, 9]), w = d.ambil(const ['merah', 'biru', 'kuning', 'hijau', 'ungu'], kd(k, const [1, 1, 1, 2, 2, 3, 3, 4, 4]));
  return [(n: n, t: t, w: w, p: {for (final (j, i) in d.ambil([for (var i = 0; i < n * t; i++) i], (n * t * .44).round()).indexed) (i ~/ n, i % n): w[j % w.length]})];
}

typedef Petak = (int, int);
const arahGi = <String, (int, int, double)>{'atas': (0, -1, -90), 'bawah': (0, 1, 90), 'kiri': (-1, 0, 180), 'kanan': (1, 0, 0)};
typedef QLebah = ({int n, Petak a, Petak b, Petak? t, Set<Petak> batu, int maks});

/// Jalan terpendek di kebun; null bila buntu.
List<String>? jalanPendek(int n, Set<Petak> batu, Petak a, Petak b) {
  final antre = [(a, <String>[])], lihat = {a};
  for (var i = 0; i < antre.length; i++) {
    final (p, j) = antre[i];
    if (p == b) return j;
    for (final e in arahGi.entries) {
      final c = (p.$1 + e.value.$1, p.$2 + e.value.$2);
      if (c.$1 < 0 || c.$2 < 0 || c.$1 >= n || c.$2 >= n || batu.contains(c) || !lihat.add(c)) continue;
      antre.add((c, [...j, e.key]));
    }
  }
  return null;
}

QLebah _lebah(int k, Dadu d) {
  final n = k < 4 ? 4 : k < 7 ? 5 : 6, kurang = min(4 + (k / 1.6).floor(), n * 2 - 2), dua = k >= 6;
  for (var c = 0; c < 400; c++) {
    final l = d.ak([for (var i = 0; i < n * n; i++) (i % n, i ~/ n)]), a = l[0], b = l[1], t = l[2], batu = {...l.skip(3).take(min(n * n ~/ 3, 2 + k))};
    final j = dua ? [jalanPendek(n, batu, a, t), jalanPendek(n, batu, t, b)] : [jalanPendek(n, batu, a, b)];
    if (j.any((x) => x == null)) continue;
    final p = j.fold(0, (s, x) => s + x!.length);
    if (p >= kurang && p <= kurang + 3) return (n: n, a: a, b: b, t: dua ? t : null, batu: batu, maks: p + 3);
  }
  return (n: n, a: (0, 0), b: (n - 1, 0), t: null, batu: const {}, maks: n + 3);
}

List<QLebah> buatLebah(int k, Dadu d) => [for (var i = 0; i < (k < 5 ? 3 : 2); i++) _lebah(k, d)];

typedef QIrama = ({int pad, List<int> l, int awal, int laju});
List<QIrama> buatIrama(int k, Dadu d) {
  final pad = kd(k, const [3, 3, 4, 4, 4, 5, 5, 6, 6]), n = kd(k, const [3, 4, 4, 5, 6, 6, 7, 8, 9]), l = <int>[];
  while (l.length < n) {
    final x = d.n(pad);
    if (l.length < 2 || !(l.last == x && l[l.length - 2] == x)) l.add(x);
  }
  return [(pad: pad, l: l, awal: kd(k, const [1, 2, 2, 2, 3, 3, 3, 4, 4]), laju: kd(k, const [760, 700, 640, 600, 560, 520, 480, 440, 400]))];
}

typedef QCampur = ({List<String> x, List<String> op});
List<QCampur> buatCampur(int k, Dadu d) => [
      for (final x in d.ambil(Gi.campuran.take(k < 3 ? 3 : 6), k < 2 ? 3 : 5)) (x: x, op: d.ak([x[2], ...d.ambil(const ['jingga', 'hijau', 'ungu', 'merah muda', 'abu-abu', 'cokelat', 'biru', 'kuning'].where((w) => !x.contains(w)), kd(k, const [1, 2, 2, 3, 3, 3, 5, 5, 5]))]))
    ];

List<({String gb, String n, bool apung, String j})> buatApung(int k, Dadu d) => d.ambil(Gi.apung, kd(k, const [3, 4, 4, 5, 5, 6, 7, 7, 7]));

typedef QBayang = ({String a, List<String> op});
List<QBayang> buatBayang(int k, Dadu d) => [for (final a in d.ambil(bayangGi, 5)) (a: a, op: d.ak([a, ...d.ambil(bayangGi.where((x) => x != a), kd(k, const [1, 2, 3, 3, 5]))]))];

typedef QBeda = ({int k, List<String> l});
List<QBeda> buatBeda(int k, Dadu d) => [
      for (final (a, b) in d.ambil(serupaGi, 5))
        () {
          final n = kd(k, const [3, 4, 6, 9, 9, 12, 16]), j = d.n(n), t = d.r() < .5;
          return (k: j, l: [for (var i = 0; i < n; i++) (i == j) != t ? b : a]);
        }()
    ];

typedef QPola = ({List<(String, String)> p, int jw, List<(String, String)> isi, List<int> op});
const _kodePola = [
  [([0, 1, 0, 1, 0], 1)],
  [([0, 1, 0, 1, 0], 1), ([0, 0, 1, 0, 0], 1)],
  [([0, 1, 2, 0, 1], 2), ([0, 1, 1, 0, 1], 1)],
  [([0, 1, 2, 0, 1], 2), ([0, 0, 1, 1, 0], 0)],
  [([0, 1, 2, 2, 1], 0), ([0, 1, 2, 1, 0], 1), ([0, 0, 1, 0, 0], 1)],
  [([0, 1, 2, 2, 1], 0), ([0, 1, 0, 2, 0], 1)],
  [([0, 1, 0, 2, 0], 1), ([2, 1, 0, 2, 1], 0), ([0, 1, 2, 2, 1], 0)],
];
List<QPola> buatPola(int k, Dadu d) => [
      for (var i = 0; i < 5; i++)
        () {
          final w = d.ambil(warnaGi, 3), b = i.isOdd && k > 1 ? d.ambil(bentukGi, 3) : List.filled(3, d.ak(bentukGi).first), isi = [for (var x = 0; x < 3; x++) (b[x], w[x])];
          final (kod, jw) = d.ak(_kodePola[min(6, k - 1)]).first;
          return (p: [for (final x in kod) isi[x]], jw: jw, isi: isi, op: d.ak(const [0, 1, 2]));
        }()
    ];

typedef QHitung = ({String gb, String nama, int n, List<int> op});
List<QHitung> buatHitung(int k, Dadu d) => [
      for (final (gb, nama) in d.ambil(buahGi, 5))
        () {
          final (a, z) = kd(k, const [(1, 3), (2, 5), (4, 7), (6, 9), (8, 10)]);
          final n = a + d.n(z - a + 1), op = {n};
          while (op.length < 3) {
            final x = n + d.n(5) - 2;
            if (x > 0 && x <= 12) op.add(x);
          }
          return (gb: gb, nama: nama, n: n, op: op.toList()..sort());
        }()
    ];

// ================= GERAK =================
typedef QLabirin = ({int w, int h, Set<(Petak, Petak)> buka, Petak tuju});
QLabirin buatLabirin(int w, int h, Dadu d) {
  final buka = <(Petak, Petak)>{}, tumpuk = <Petak>[(0, 0)], jauh = <Petak, int>{(0, 0): 0};
  while (tumpuk.isNotEmpty) {
    final p = tumpuk.last, t = [for (final (a, b) in const [(1, 0), (-1, 0), (0, 1), (0, -1)]) if ((p.$1 + a, p.$2 + b) case final c when c.$1 >= 0 && c.$2 >= 0 && c.$1 < w && c.$2 < h && !jauh.containsKey(c)) c];
    if (t.isEmpty) {
      tumpuk.removeLast();
      continue;
    }
    final c = t[d.n(t.length)];
    jauh[c] = tumpuk.length;
    buka.addAll([(p, c), (c, p)]);
    tumpuk.add(c);
  }
  var tuju = (w - 1, h - 1);
  for (final e in jauh.entries) {
    if ((e.key.$1 == w - 1 || e.key.$2 == h - 1) && e.value > jauh[tuju]!) tuju = e.key;
  }
  return (w: w, h: h, buka: buka, tuju: tuju);
}

List<QLabirin> buatLabirinSemua(int k, Dadu d) {
  final (w, h) = kd(k, const [(3, 3), (4, 4), (5, 5), (6, 6), (7, 7), (8, 9), (9, 11), (10, 13), (12, 15)]);
  return [for (var i = 0; i < (k < 5 ? 3 : 2); i++) buatLabirin(w, h, d)];
}

typedef QTangkap = ({List<String> b, int n, double v, int jeda, double jebak, double lebar});
const buahTangkap = ['apel', 'pisang', 'anggur', 'jeruk', 'stroberi', 'semangka', 'nanas', 'mangga'], bukanBuah = ['sepatu', 'kunci', 'bola', 'buku', 'payung'];
List<QTangkap> buatTangkap(int k, Dadu d) => [
      (b: d.ambil(buahTangkap, 4), n: kd(k, const [5, 6, 8, 10, 12, 14, 16]), v: kd(k, const [.2, .26, .31, .37, .43, .5, .58]), jeda: kd(k, const [2100, 1750, 1450, 1200, 1050, 900, 780]), jebak: kd(k, const [0.0, 0.0, .16, .2, .25, .3, .34]), lebar: kd(k, const [.17, .15, .14, .13, .125]))
    ];

typedef QMakan = ({List<Makanan> l, List<String> m});
List<QMakan> buatMakan(int k, Dadu d) {
  final n = kd(k, const [1, 1, 2, 2, 3, 3, 4]), lain = kd(k, const [1, 2, 1, 2, 1, 2, 2]);
  return [
    for (var i = 0; i < (n == 1 ? 4 : 3); i++)
      if (d.ak(Gi.makan) case final a) (l: a.take(n).toList(), m: d.ak([for (final x in a.take(n + lain)) x.m]))
  ];
}

typedef QPuzzle = ({Map g, int x, int y, List<int> p, bool contoh});
const _lukis = <Map>[
  {'l': 'jalan', 'i': [['o', 'adik', 120, {'pose': 'sapa'}], ['o', 'teman', 230, {'balik': 1}]]},
  {'l': 'masjid', 'i': [['o', 'ayah', 120, <String, Object>{}], ['o', 'adik', 210, {'balik': 1}]]},
  {'l': 'pasar', 'i': [['o', 'ibu', 110, {'pose': 'ulur'}], ['o', 'kakek', 250, {'balik': 1}]]},
  {'l': 'makan', 'i': [['o', 'ibu', 80, <String, Object>{}], ['o', 'adik', 280, {'balik': 1}]]},
  {'l': 'sekolah', 'i': [['o', 'guru', 90, {'pose': 'tunjuk'}], ['o', 'teman', 270, {'balik': 1}]]},
  {'l': 'dapur', 'i': [['o', 'kakak', 130, {'pose': 'tunjuk'}], ['o', 'adik', 220, {'balik': 1, 'pose': 'sapa'}]]},
  {'l': 'halaqah', 'i': [['o', 'musyrif', 100, {'pose': 'duduk'}], ['o', 'santri', 230, {'balik': 1, 'pose': 'duduk'}]]},
];
List<QPuzzle> buatPuzzle(int k, Dadu d) {
  final (x, y) = kd(k, const [(2, 1), (2, 2), (3, 2), (3, 3), (4, 3), (4, 4), (5, 4), (5, 5), (6, 5)]);
  final n = x * y;
  return [
    for (final g in d.ambil(_lukis, k < 4 ? 2 : 1))
      () {
        List<int> p;
        do {
          p = d.ak([for (var i = 0; i < n; i++) i]);
        } while (n > 3 ? p.indexed.any((e) => e.$1 == e.$2) : p.indexed.every((e) => e.$1 == e.$2));
        return (g: g, x: x, y: y, p: p, contoh: k < 7 && n > 2);
      }()
  ];
}

typedef QKembar = ({int x, List<String> l});
List<QKembar> buatKembar(int k, Dadu d) => [
      for (var i = 0; i < (k < 3 ? 2 : 1); i++) (x: kd(k, const [2, 3, 4]), l: d.ak([for (final v in d.ambil(const [...kembarGi, 'kelinci', 'bunga', 'roket', 'payung'], kd(k, const [2, 3, 4, 6, 6, 8, 8, 10, 12]))) ...[v, v]]))
    ];

typedef QCari = ({int x, List<String> t, int jml, List<({String n, double dx, double dy, double p, double s})> l});
const _semuaBenda = ['apel', 'pisang', 'anggur', 'bola', 'buku', 'kunci', 'sepatu', 'payung', 'jam', 'lampu', 'roti', 'pensil', 'tas', 'kursi', 'mobil', 'roket', 'kucing', 'kelinci', 'ayam', 'ikan', 'katak', 'kura', 'siput', 'kupu', 'lebah', 'bunga', 'bintang', 'balon', 'bus', 'perahu', 'sepeda', 'telur', 'madu', 'wortel', 'jagung'];
List<QCari> buatCari(int k, Dadu d) {
  final x = kd(k, const [3, 3, 4, 4, 5, 5, 6, 6, 6]), y = kd(k, const [3, 4, 4, 5, 6, 7, 7, 8, 9]), nt = kd(k, const [1, 2, 2, 3, 3, 4, 4, 5, 5]), jml = kd(k, const [3, 4, 5, 6, 7, 8, 9, 10, 10]);
  return [
    for (var b = 0; b < 2; b++)
      () {
        final s = d.ak(_semuaBenda), t = s.take(nt).toList(), sisa = s.skip(nt).take(kd(k, const [4, 6, 9, 12, 14, 18, 22, 26, 30])).toList(), isi = [for (var i = 0; i < jml; i++) t[i % nt]];
        while (isi.length < x * y) {
          isi.add(sisa[d.n(sisa.length)]);
        }
        return (x: x, t: t, jml: jml, l: [for (final n in d.ak(isi)) (n: n, dx: (d.r() - .5) * .24, dy: (d.r() - .5) * .24, p: (d.r() - .5) * 70, s: .8 + d.r() * .35)]);
      }()
  ];
}

typedef QBalon = ({String w, int n, List<String> b});
List<QBalon> buatBalon(int k, Dadu d) => [
      for (final w in d.ambil(warnaGi, 5))
        () {
          final n = kd(k, const [2, 2, 3, 4, 5]), lain = d.ambil(warnaGi.where((x) => x != w), kd(k, const [1, 2, 3, 4, 6]));
          return (w: w, n: n, b: d.ak([for (var i = 0; i < n; i++) w, for (var i = 0; i < kd(k, const [2, 4, 5, 6, 7]); i++) lain[d.n(lain.length)]]));
        }()
    ];
