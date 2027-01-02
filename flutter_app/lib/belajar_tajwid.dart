// Tajwid & Iqra: kurikulum 15 bab, topik buku, bacaan, pencarian, soal, dan kemajuan belajar (hanya di HP ini). Disusun uji/isi_tajwid.mjs dari sumber web.
import 'dart:math' as math;
import 'dart:ui' show Color, Offset;

import 'package:flutter/foundation.dart';

import 'berkas.dart';
import 'cari_teks.dart' show hurufDasar, memuat;
import 'data.dart';
import 'hp.dart';
import 'maktabah.dart';
import 'quran.dart';

String _t(Object? x) => x == null ? '' : '$x';
int _n(Object? x) => (x as num?)?.toInt() ?? 0;
List<String> _l(Object? x) => [for (final y in x as List? ?? const []) _t(y)];
Color _w(Object? x) => Color(int.parse('FF${'$x'.substring(1)}', radix: 16));
final acakTajwid = math.Random();
List<T> acak<T>(Iterable<T> l) => l.toList()..shuffle(acakTajwid);
T ambil<T>(List<T> l) => l[acakTajwid.nextInt(l.length)];

/// Contoh ayat: surah, ayat, dan bagian huruf yang disorot (kelompok kata, awal, akhir).
typedef ContohAyat = ({int s, int a, List<(int, int, int)> sorot});
ContohAyat _ct(Object? x) => (s: _n((x as List)[0]), a: _n(x[1]), sorot: [for (final r in x[2] as List) (_n((r as List)[0]), _n(r[1]), _n(r[2]))]);
String qs(int s, int a) => 'QS. ${namaSurah(s)} : $a';

class MateriTajwid {
  MateriTajwid(Map m, Map r)
      : id = _t(m['id']),
        judul = _t(m['judul']),
        ar = _t(m['ar']),
        inti = _t(m['inti']),
        poin = _l(m['poin']),
        huruf = [for (final c in _t(m['huruf']).runes) String.fromCharCode(c)],
        rumus = _l(m['rumus']),
        ketukan = _t(m['ketukan']),
        gerak = _t(m['anim']),
        makhraj = _t(m['makhraj']),
        contoh = _t(m['contoh']),
        tema = _t(m['tema']),
        bait = _t(m['bait']),
        lihatMushaf = m['lihat'] == 'quranTajwid',
        bahasa = _t(r['bahasa']),
        istilah = _t(r['istilah']),
        cara = _l(r['cara']),
        awas = _l(r['awas']);
  final String id, judul, ar, inti, ketukan, gerak, makhraj, contoh, tema, bait, bahasa, istilah;
  final List<String> poin, huruf, rumus, cara, awas;
  final bool lihatMushaf;
  String get intiPendek => inti.split(RegExp(r'(?<=\.)\s')).first;
  int? get noBait => switch (RegExp(r'\d+').firstMatch(bait)) { final m? => int.parse(m[0]!), _ => null };
}

typedef SoalBab = ({String t, List<String> pilihan, int benar, String j});

class BabTajwid {
  BabTajwid(Map m, Map rinci, this.no)
      : id = _t(m['id']),
        judul = _t(m['judul']),
        ar = _t(m['ar']),
        bait = _t(m['bait']),
        ket = _t(m['ket']),
        diKitab = m['hal'] != null,
        warna = _w(m['warna']),
        materi = [for (final x in m['materi'] as List) MateriTajwid(x as Map, rinci['${m['id']}/${x['id']}'] as Map? ?? const {})],
        soal = [for (final x in m['soal'] as List? ?? const []) (t: _t((x as List)[0]), pilihan: _l(x[1]), benar: _n(x[2]), j: x.length > 3 ? _t(x[3]) : '')];
  final int no;
  final String id, judul, ar, bait, ket;
  final bool diKitab;
  final Color warna;
  final List<MateriTajwid> materi;
  final List<SoalBab> soal;
}

typedef HurufHijaiyah = ({String id, String ar, String nama, String makhraj});

/// Rujukan satu topik: bacaan (ebook) atau bait Al-Jazariyah.
typedef RujukTema = ({String ebook, String hal, int bait, String label});

class TemaTajwid {
  TemaTajwid(Map m)
      : id = _t(m['id']),
        grup = _t(m['grup']),
        judul = _t(m['judul']),
        ar = _t(m['ar']),
        ket = _t(m['ket']),
        ke = _l(m['ke']),
        ref = [
          for (final r in m['ref'] as List)
            if (_t((r as List)[0]) == 'jz') (ebook: '', hal: '', bait: _n(r[1]), label: _t(r[3])) else if (_t(r[0]).startsWith('eb:')) (ebook: _t(r[0]).substring(3), hal: _t(r[1]), bait: 0, label: _t(r[3])),
        ];
  final String id, grup, judul, ar, ket;
  final List<String> ke;
  final List<RujukTema> ref;
}

typedef PetaHukum = ({String id, String judul, String ar, String bab, List<String> awal, String tanya, List<(String, List<String>)> kel, Map<String, String> sisa, RegExp video});

class TitikMakhraj {
  TitikMakhraj(Map m)
      : nama = _t(m['n']),
        ar = _t(m['ar']),
        makhraj = _t(m['m']),
        gerak = _t(m['gerak']),
        sentuh = _t(m['sentuh']),
        cara = _t(m['cara']),
        ket = _t(m['ket']),
        zona = _t(m['z']),
        lidah = _t(m['l']),
        bibir = _t(m['d']),
        dengung = m['h'] == 1,
        letak = Offset((m['x'] as num).toDouble(), (m['y'] as num).toDouble()),
        langkah = _l(m['langkah']),
        depanLain = [for (final x in m['depanLain'] as List? ?? const []) (_t((x as List)[0]), _t(x[1]))];
  final String nama, ar, makhraj, gerak, sentuh, cara, ket, zona, lidah, bibir;
  final bool dengung;
  final Offset letak;
  final List<String> langkah;
  final List<(String, String)> depanLain;
}

typedef BentukBibir = ({double w, double h, bool bulat, bool gigiAtas, bool gigiBawah, bool lidah, bool lidahKeluar, bool gigiBibir, bool celah, bool ringan, String nama});
typedef GambarMateri = ({List<String> titik, List<(String, String)> bibir, String cat});
typedef MetaEbook = ({String id, String menu, String judul, String pendek, Color warna, int n, String ket});
typedef HalamanEbook = ({String id, String judul, String ar, List<Object?> blok});
typedef Ebook = ({String ar, String sumber, List<(String, int)> bagian, List<HalamanEbook> hal});

abstract final class Tajwid {
  static List<BabTajwid> bab = const [];
  static Map<String, String> label = const {};
  static List<List<String>> kelompokHukum = const [];
  static List<(String, List<String>)> kelompokBab = const [];
  static Map<String, List<ContohAyat>> contoh = const {}, soal = const {};
  static Map<String, (int, int, int)> tuhfah = const {};
  static List<(String, String)> topik = const [];
  static Map<String, RegExp> videoBab = const {}, videoMateri = const {};
  static List<(String, String)> tanyaBab = const [];
  static List<HurufHijaiyah> huruf = const [];
  static Map<String, (String, String, String)> makhraj = const {};
  static Map<String, Color> warnaMakhraj = const {};
  static List<TemaTajwid> tema = const [];
  static Map<String, String> grup = const {};
  static List<MetaEbook> ebook = const [];
  static List<String> kaitIqra = const [];
  static List<PetaHukum> peta = const [];
  static Map<String, String> warnaHukum = const {}, namaWarna = const {};
  static Map<String, TitikMakhraj> titik = const {};
  static Map<String, String> hurufTitik = const {};
  static Map<String, GambarMateri> gambar = const {};
  static Map<String, Offset> lidah = const {}, labelTitik = const {};
  static Map<String, BentukBibir> bentuk = const {};
  static Map<String, List<List<Offset>>> dasar = const {}, zona = const {};
  static Map<String, Set<String>> _sin = const {};
  static Set<String> _buang = const {};
  static bool get siap => bab.isNotEmpty && Quran.siap;

  static Future<void> muat() async {
    await Future.wait([Hp.siap(), Quran.muat(), Maktabah.muat()]);
    if (bab.isNotEmpty) return;
    final d = await Berkas.json<Map>('hp/tajwid');
    Map<String, T> peta_<T>(String k, T Function(Object?) f) => {for (final e in (d[k] as Map).entries) _t(e.key): f(e.value)};
    List<List<Offset>> jalur(Object? x) => [for (final p in x as List) [for (var i = 0; i + 1 < (p as List).length; i += 2) Offset((p[i] as num).toDouble(), (p[i + 1] as num).toDouble())]];
    Offset titik2(Object? x) => Offset(((x as List)[0] as num).toDouble(), (x[1] as num).toDouble());
    RegExp re(Object? x) => RegExp(_t(x), caseSensitive: false);
    label = peta_('label', _t);
    kelompokHukum = [for (final x in d['kelompokHukum'] as List) _l(x)];
    kelompokBab = [for (final x in d['kelompokBab'] as List) (_t((x as List)[0]), _l(x[1]))];
    contoh = peta_('contoh', (x) => [for (final y in x as List) _ct(y)]);
    soal = peta_('soal', (x) => [for (final y in x as List) _ct(y)]);
    tuhfah = peta_('tuhfah', (x) => (_n((x as List)[0]), _n(x[1]), _n(x[2])));
    topik = [for (final x in d['topik'] as List) (_t((x as List)[0]), _t(x[1]))];
    videoBab = peta_('videoBab', re);
    videoMateri = peta_('videoMateri', re);
    tanyaBab = [for (final x in d['tanyaBab'] as List) (_t((x as List)[0]), _t(x[1]))];
    huruf = [for (final x in d['huruf'] as List) (id: _t((x as Map)['id']), ar: _t(x['ar']), nama: _t(x['nama']), makhraj: _t(x['makhraj']))];
    makhraj = peta_('makhraj', (x) => (_t((x as List)[0]), _t(x[1]), _t(x[2])));
    warnaMakhraj = peta_('warnaMakhraj', _w);
    tema = [for (final x in d['tema'] as List) TemaTajwid(x as Map)];
    grup = peta_('grup', _t);
    ebook = [for (final e in (d['ebook'] as Map).entries) (id: _t(e.key), menu: _t((e.value as Map)['menu']), judul: _t((e.value as Map)['judul']), pendek: _t((e.value as Map)['pendek']), warna: _w((e.value as Map)['warna']), n: _n((e.value as Map)['n']), ket: _t((e.value as Map)['ket']))];
    kaitIqra = _l(d['kaitIqra']);
    peta = [
      for (final x in d['peta'] as List)
        (
          id: _t((x as Map)['id']),
          judul: _t(x['judul']),
          ar: _t(x['ar']),
          bab: _t(x['bab']),
          awal: _l(x['awal']),
          tanya: _t(x['tanya']),
          kel: [for (final k in x['kel'] as List) (_t((k as List)[0]), _l(k[1]))],
          sisa: {for (final e in (x['sisa'] as Map? ?? const {}).entries) _t(e.key): _t(e.value)},
          video: re(x['video']),
        ),
    ];
    warnaHukum = peta_('warnaHukum', _t);
    namaWarna = peta_('namaWarna', _t);
    titik = peta_('titik', (x) => TitikMakhraj(x as Map));
    hurufTitik = peta_('hurufTitik', _t);
    gambar = peta_('gambarMateri', (x) => (titik: _l((x as Map)['t']), bibir: [for (final y in x['d'] as List? ?? const []) (_t((y as List)[0]), _t(y[1]))], cat: _t(x['cat'])));
    lidah = peta_('lidah', titik2);
    labelTitik = peta_('labelTitik', titik2);
    bentuk = peta_('bentuk', (x) {
      final m = x as Map;
      bool b(String k) => m[k] == 1;
      return (w: (m['w'] as num).toDouble(), h: (m['h'] as num).toDouble(), bulat: b('bulat'), gigiAtas: b('gA'), gigiBawah: b('gB'), lidah: b('lid'), lidahKeluar: b('lidahKeluar'), gigiBibir: b('gigiBibir'), celah: b('celah'), ringan: b('ringan'), nama: _t(m['n']));
    });
    dasar = peta_('dasar', jalur);
    zona = peta_('zona', jalur);
    _buang = _l(d['buang']).toSet();
    final sin = <String, Set<String>>{};
    for (final g in d['sinonim'] as List) {
      final gs = [for (final w in g as List) normal(_t(w))];
      for (final w in gs) {
        (sin[w] ??= {}).addAll(gs);
      }
    }
    _sin = sin;
    bab = [for (final (i, x) in (d['bab'] as List).indexed) BabTajwid(x as Map, d['rinci'] as Map, i + 1)];
  }

  static BabTajwid? babDari(String id) => bab.where((b) => b.id == id).firstOrNull;
  static TemaTajwid? temaDari(String id) => tema.where((t) => t.id == id).firstOrNull;
  static PetaHukum? petaDari(String id) => peta.where((p) => p.id == id).firstOrNull;
  static MetaEbook? ebookDari(String id) => ebook.where((e) => e.id == id).firstOrNull;
  static HurufHijaiyah? hurufDari(String ar) => huruf.where((h) => h.ar == ar).firstOrNull;

  /// Bab dan nomor materi yang membahas sebuah hukum.
  static (BabTajwid, int)? materiDari(String hukum) {
    for (final b in bab) {
      final i = b.materi.indexWhere((m) => m.contoh == hukum || m.id == hukum);
      if (i >= 0) return (b, i);
    }
    return null;
  }

  static String inti(String hukum) => switch (materiDari(hukum)) { (final b, final i) => b.materi[i].inti, _ => '' };

  // ---------- pencarian ----------
  static String normal(String t) => hurufDasar(t).replaceAll(RegExp("['’`ʼ\\-]"), '').replaceAll(RegExp(r'\s+'), ' ').trim();
  static List<String> _varian(String w) => {w, for (final e in _sin.entries) if (e.key == w || (w.length >= 4 && e.key.startsWith(w))) ...e.value}.toList();

  /// Kata yang dicari beserta ejaan dan persamaannya; frasa dua kata ("nun mati") didahulukan.
  static List<List<String>> kataCari(String q) {
    final kata = normal(q).split(' ').where((x) => x.isNotEmpty).toList(), out = <List<String>>[];
    for (var i = 0; i < kata.length; i++) {
      final dua = i + 1 < kata.length ? '${kata[i]} ${kata[i + 1]}' : '';
      if (dua.isNotEmpty && _sin.containsKey(dua)) {
        out.add(_varian(dua));
        i++;
      } else if (!_buang.contains(kata[i])) {
        out.add(_varian(kata[i]));
      }
    }
    return out.isNotEmpty ? out : kata.map(_varian).toList();
  }

  static bool cocok(List<List<String>> vs, String teks) {
    final n = normal(teks);
    return vs.every((v) => v.any((x) => memuat(n, x)));
  }

  static List<({BabTajwid b, int i, int c})> cariMateri(String q) {
    final vs = kataCari(q), t = q.trim();
    if (vs.isEmpty) return const [];
    final l = <({BabTajwid b, int i, int c, int skor})>[];
    for (final b in bab) {
      for (final (i, m) in b.materi.indexed) {
        final f = [(normal(m.judul), 6), (normal('${b.judul} ${m.ar} ${m.id.replaceAll('-', ' ')}'), 4), (normal(m.inti), 3), (normal([...m.poin, m.bahasa, m.istilah, ...m.cara, ...m.awas].join(' ')), 1)];
        var skor = 0, c = 0;
        for (final v in vs) {
          final x = f.where((e) => v.any((k) => memuat(e.$1, k))).firstOrNull?.$2 ?? 0;
          if (x > 0) c++;
          skor += x;
        }
        if (m.ar.isNotEmpty && t.isNotEmpty && m.ar.contains(t)) {
          c = vs.length;
          skor += 8;
        }
        if (c >= math.max(1, (vs.length * .6).ceil())) l.add((b: b, i: i, c: c, skor: skor));
      }
    }
    final urut = l.indexed.toList()..sort((a, b) => b.$2.c != a.$2.c ? b.$2.c - a.$2.c : b.$2.skor != a.$2.skor ? b.$2.skor - a.$2.skor : a.$1 - b.$1);
    return [for (final x in urut.take(20)) (b: x.$2.b, i: x.$2.i, c: x.$2.c)];
  }

  // ---------- bacaan (ebook) ----------
  static Map<String, Ebook> buku = const {};
  static Map<String, (String, String)> sifat = const {};
  static Map<String, List<(int, int)>> latih = const {};
  static Future<void> muatEbook() async {
    await muat();
    if (buku.isNotEmpty) return;
    final d = await Berkas.json<Map>('hp/ebook');
    sifat = {for (final e in (d['SIFAT'] as Map).entries) _t(e.key): (_t((e.value as List)[0]), _t((e.value as List)[1]))};
    latih = {for (final e in (d['LATIH'] as Map).entries) _t(e.key): [for (final x in e.value as List) (_n((x as List)[0]), _n(x[1]))]};
    buku = {
      for (final e in (d['buku'] as Map).entries)
        _t(e.key): (
          ar: _t((e.value as Map)['ar']),
          sumber: _t((e.value as Map)['sumber']),
          bagian: [for (final x in (e.value as Map)['bagian'] as List) (_t((x as List)[0]), _n(x[1]))],
          hal: [for (final x in (e.value as Map)['halaman'] as List) (id: _t((x as Map)['id']), judul: _t(x['j']), ar: _t(x['ar']), blok: x['blok'] as List<Object?>)],
        ),
    };
  }
}

typedef StatusBab = ({int n, int dibaca, bool lulus, bool selesai});

/// Kemajuan belajar tajwid di HP ini: materi dibaca, nilai latihan, poin, target harian, dan lencana.
abstract final class MajuTajwid {
  static final berubah = ValueNotifier(0);
  static void _tulis(String k, Object isi) {
    Hp.tulis(k, isi);
    berubah.value++;
  }

  static String _hari([int geser = 0]) => DateTime.utc(Data.sekarang().year, Data.sekarang().month, Data.sekarang().day + geser).toIso8601String().substring(0, 10);

  static Map<String, Object?> get _materi => Hp.peta('mq:tj-materi');
  static bool sudah(BabTajwid b, MateriTajwid m) => _materi.containsKey('${b.id}/${m.id}');
  static int get dibaca => _materi.length;
  static void tandaiMateri(BabTajwid b, MateriTajwid m) {
    final o = _materi, k = '${b.id}/${m.id}';
    if (o.containsKey(k)) return;
    o[k] = 1;
    _tulis('mq:tj-materi', o);
    tambahPoin(5);
    catat('baca');
  }

  static ({int best, int n})? nilaiBab(String id) => switch (Hp.peta('mq:tj-bab')[id]) { final Map m => (best: _n(m['best']), n: _n(m['n'])), _ => null };
  static bool lulus(String id) => switch (nilaiBab(id)) { (:final best, :final n) when n > 0 => best / n >= .7, _ => false };
  static void simpanBab(String id, int skor, int n) {
    final o = Hp.peta('mq:tj-bab');
    o[id] = {'best': math.max(skor, nilaiBab(id)?.best ?? 0), 'n': n};
    _tulis('mq:tj-bab', o);
    if (skor / n >= .7) tambahPoin(25);
  }

  static StatusBab status(BabTajwid b) {
    final d = b.materi.where((m) => sudah(b, m)).length, l = lulus(b.id);
    return (n: b.materi.length, dibaca: d, lulus: l, selesai: d == b.materi.length && l);
  }

  /// Bab dan materi berikutnya; materi -1 = tinggal latihan bab.
  static (BabTajwid, int)? get berikut {
    for (final b in Tajwid.bab) {
      if (!status(b).selesai) return (b, b.materi.indexWhere((m) => !sudah(b, m)));
    }
    return null;
  }

  static double get persen {
    var t = 0, s = 0;
    for (final b in Tajwid.bab) {
      final x = status(b);
      t += x.n + 1;
      s += x.dibaca + (x.lulus ? 1 : 0);
    }
    return t == 0 ? 0 : s / t;
  }

  static const poinTingkat = 150;
  static const _tingkat = ['Pemula', 'Pelajar', 'Santri tekun', 'Penghafal makhraj', 'Ahli lafal', 'Mutqin'];
  static ({int poin, String tingkat, int sisa, int runtun}) get poin {
    final o = Hp.peta('mq:tj-xp'), x = _n(o['xp']), a = _t(o['akhir']);
    return (poin: x, tingkat: _tingkat[math.min(_tingkat.length - 1, x ~/ poinTingkat)], sisa: x % poinTingkat, runtun: a == _hari() || a == _hari(-1) ? _n(o['runtun']) : 0);
  }

  static void tambahPoin(int n) {
    final o = Hp.peta('mq:tj-xp'), h = _hari();
    if (o['akhir'] != h) {
      o['runtun'] = o['akhir'] == _hari(-1) ? _n(o['runtun']) + 1 : 1;
      o['akhir'] = h;
    }
    o['xp'] = _n(o['xp']) + n;
    _tulis('mq:tj-xp', o);
  }

  static const target = [('baca', 'Pelajari 1 materi', 1), ('main', 'Selesaikan 1 latihan', 1), ('benar', 'Jawab 10 soal benar', 10)];
  static Map<String, Object?> get harian => switch (Hp.peta('mq:tj-hari')) { final o when o['t'] == _hari() => o, _ => {'t': _hari()} };
  static int hitung(String k) => _n(harian[k]);
  static bool get tercapai => target.every((x) => hitung(x.$1) >= x.$3);

  /// Pesan singkat saat target harian baru tercapai.
  static final kabar = ValueNotifier('');
  static void catat(String k) {
    final dulu = tercapai, o = harian;
    o[k] = _n(o[k]) + 1;
    _tulis('mq:tj-hari', o);
    if (!dulu && tercapai) {
      tambahPoin(20);
      kabar.value = 'Target hari ini tercapai, 20 poin';
    }
  }

  static ({int best, int n})? skor(String k) => switch (Hp.peta('mq:bt-skor')[k]) { final Map m => (best: _n(m['best']), n: _n(m['n'])), _ => null };
  static void simpanSkor(String k, int nilai, int n) {
    final o = Hp.peta('mq:bt-skor');
    o[k] = {'best': math.max(nilai, skor(k)?.best ?? 0), 'n': n};
    _tulis('mq:bt-skor', o);
  }

  static bool temaDipelajari(String id) => Hp.peta('mq:bt-lihat').containsKey(id);
  static void tandaiTema(String id) {
    final o = Hp.peta('mq:bt-lihat');
    if (o.containsKey(id)) return;
    _tulis('mq:bt-lihat', o..[id] = 1);
  }

  static Set<String> bacaan(String k) => Hp.peta('mq:eb-baca:$k').keys.toSet();
  static void tandaiBacaan(String k, String id) {
    final o = Hp.peta('mq:eb-baca:$k');
    if (o.containsKey(id)) return;
    _tulis('mq:eb-baca:$k', o..[id] = 1);
  }

  static ({String k, String id, String judul})? terakhir(String menu) => switch (Hp.peta('mq:eb-akhir:$menu')) { final o when o.isNotEmpty => (k: _t(o['k']), id: _t(o['id']), judul: _t(o['j'])), _ => null };
  static void ingatTerakhir(String menu, String k, String id, String judul) => _tulis('mq:eb-akhir:$menu', {'k': k, 'id': id, 'j': judul});

  static List<(String, String, bool)> get lencana => [
        ('Langkah pertama', 'Mempelajari materi pertama', dibaca > 0),
        ('Ahli makhraj', 'Lulus latihan bab Makharijul Huruf', lulus('makhraj')),
        ('Hukum nun', 'Lulus latihan bab Nun Sukun & Tanwin', lulus('nun')),
        ('Hukum mad', 'Lulus latihan bab Hukum Mad', lulus('mad')),
        ('Teliti membaca', 'Cari Hukum di Ayat, 10 benar', (skor('buru')?.best ?? 0) >= 10),
        ('Tepat membedakan', 'Kelompokkan Hukum, 10 benar', (skor('sortir')?.best ?? 0) >= 10),
        ('Istiqamah', 'Belajar 7 hari berturut-turut', poin.runtun >= 7),
        ('Khatam pelajaran', 'Menyelesaikan semua bab', Tajwid.bab.every((b) => status(b).selesai)),
      ];
}
