// Data Maktabah: katalog kitab, isi per kitab, dan catatan pembaca di HP. Isi disusun uji/isi.mjs dari sumber web tanpa
// mengubah teksnya; tiap kitab diunduh hanya saat dibuka.
import 'dart:ui' show Color;

import 'package:flutter/foundation.dart';

import 'berkas.dart';
import 'cari_teks.dart';
import 'coretan_kitab.dart';
import 'hp.dart';

String _t(Object? x) => x == null ? '' : '$x';

class Kitab {
  Kitab(Map m)
      : k = _t(m['k']),
        judul = _t(m['judul']),
        ar = _t(m['ar']),
        lengkapLatin = _t(m['jl']),
        lengkapArab = _t(m['jlAr']),
        hubungan = _t(m['hub']),
        fan = _t(m['fan']),
        status = _t(m['status']),
        src = _t(m['src']),
        pengarang = _t(m['pg']),
        jenis = _t(m['jenis']),
        mazhab = _t(m['mazhab']),
        isi = _t(m['isi']),
        sumber = _t(m['sumber']),
        terjemah = _t(m['terjemah']),
        cetakan = m['cet'] is List ? 'Mengikuti cetakan ${(m['cet'] as List)[0]}, halaman ${(m['cet'] as List)[1]}–${(m['cet'] as List)[2]}' : '',
        nCetak = m['cet'] is List ? ((m['cet'] as List)[3] as num).toInt() : 0,
        n = (m['n'] as num?)?.toInt() ?? 0,
        byte = (m['byte'] as num?)?.toInt() ?? 0,
        warna = Color(int.parse('FF${_t(m['w']).substring(1)}', radix: 16)),
        tautan = [for (final x in m['link'] as List? ?? const []) (_t((x as List)[0]), _t(x[1]))];
  final String k, judul, ar, lengkapLatin, lengkapArab, hubungan, fan, status, src, pengarang, jenis, mazhab, isi, sumber, terjemah, cetakan;
  final int n, nCetak, byte;
  final Color warna;
  final List<(String, String)> tautan;
  bool get bisaDibaca => n > 0;
  String get satuan => k == 'arbain' ? 'hadits' : 'halaman';
}

class Bidang {
  Bidang(Map m)
      : id = _t(m['id']),
        judul = _t(m['j']),
        ar = _t(m['ar']),
        ket = _t(m['ket']),
        warna = Color(int.parse('FF${_t(m['w']).substring(1)}', radix: 16));
  final String id, judul, ar, ket;
  final Color warna;
}

typedef Pengarang = ({String id, String nama, String ar, String wafat, String asal, String bio});

/// Satu halaman kitab.
class HalamanKitab {
  HalamanKitab(Map m)
      : n = (m['n'] as num).toInt(),
        cetak = (m['hlm'] as num?)?.toInt() ?? 0,
        bab = _t(m['bab']),
        babAr = _t(m['babAr']),
        kepala = _t(m['kepala']),
        judul = _t(m['judul']),
        judulAr = _t(m['judulAr']),
        lanjutan = m['ke'] != null && m['ke'] != 0 && m['ke'] != false,
        awalBab = m['awalBab'] == true,
        jenis = _t(m['jns']),
        nilaiDi = (m['ib'] as num?)?.toInt() ?? (m['n'] as num).toInt(),
        polos = m['polos'] == 1,
        tanpaHarakat = m['tanpaHarakat'] == 1,
        sumber = _t(m['sumber']),
        surah = (m['qs'] as num?)?.toInt() ?? 0,
        pengantar = [for (final x in m['pengantar'] as List? ?? const []) _t(x)],
        kait = m['kait'] is Map ? (k: _t((m['kait'] as Map)['k']), n: ((m['kait'] as Map)['n'] as num).toInt(), t: _t((m['kait'] as Map)['t'])) : null,
        dzikir = m['dz'] is Map ? (k: _t((m['dz'] as Map)['k']), s: _t((m['dz'] as Map)['s']), i: ((m['dz'] as Map)['i'] as num).toInt()) : null,
        jelas = m['jelas'] is Map ? (k: _t((m['jelas'] as Map)['k']), n: ((m['jelas'] as Map)['n'] as num).toInt()) : null,
        tajwid = _t(m['tj']),
        di = const [],
        selesai = [(m['n'] as num).toInt()],
        mulai = [(m['n'] as num).toInt()],
        asal = const [],
        blok = [for (final b in m['blok'] as List) BlokKitab(b as Map)];

  /// Halaman menurut cetakan: potongan dari satu atau beberapa fasal (halamanCetak di src/halaman_cetak.js).
  HalamanKitab.cetakan(Map m, List<HalamanKitab> satuan, HalamanKitab u)
      : n = (m['n'] as num).toInt(),
        cetak = (m['hlm'] as num).toInt(),
        bab = u.bab,
        babAr = u.babAr,
        kepala = u.kepala,
        judul = u.judul,
        judulAr = u.judulAr,
        lanjutan = m['ke'] != 0,
        awalBab = m['ke'] == 0 && u.awalBab,
        jenis = u.jenis,
        nilaiDi = u.nilaiDi,
        polos = u.polos,
        tanpaHarakat = u.tanpaHarakat,
        sumber = _t(m['sumber']),
        surah = 0,
        pengantar = m['ke'] == 0 ? u.pengantar : const [],
        kait = null,
        dzikir = null,
        jelas = null,
        tajwid = '',
        di = [for (final x in m['di'] as List) satuan[(x as num).toInt()]],
        mulai = [for (final x in m['mulai'] as List) (x as num).toInt()],
        selesai = [for (final x in m['selesai'] as List) (x as num).toInt()],
        asal = [for (final b in m['blok'] as List) _asal(b as Map)],
        blok = [for (final b in m['blok'] as List) (b as Map).length > 1 ? BlokKitab(b) : satuan[_asal(b).$1].blok[_asal(b).$2]];
  static (int, int, int) _asal(Map b) {
    final o = [for (final x in b['o'] as List) (x as num).toInt()];
    return (o[0], o[1], o[2]);
  }

  /// Fasal yang termuat di halaman ini; di kitab tanpa halaman cetakan, halaman ini sendiri.
  List<HalamanKitab> get fasal => di.isEmpty ? [this] : di;

  /// Fasal yang judulnya jatuh di tengah halaman, tepat sebelum paragraf ke-[j].
  HalamanKitab? kepalaDi(int j, List<HalamanKitab> satuan) => j > 0 && j < asal.length && asal[j].$2 == 0 && asal[j].$3 == 0 ? satuan[asal[j].$1] : null;
  final int n, cetak, surah, nilaiDi;
  final String bab, babAr, kepala, judul, judulAr, jenis, sumber;
  final bool lanjutan, awalBab, polos, tanpaHarakat;
  final List<String> pengantar;
  final ({String k, int n, String t})? kait;
  final ({String k, String s, int i})? dzikir;
  final ({String k, int n})? jelas;
  final String tajwid;
  final List<HalamanKitab> di;
  final List<int> mulai, selesai;
  final List<(int, int, int)> asal;
  final List<BlokKitab> blok;
}

/// Satu paragraf, bait, atau judul di dalam halaman.
class BlokKitab {
  BlokKitab(Map m)
      : bait = m['bait'] is List ? [for (final x in m['bait'] as List) _t(x)] : null,
        pasang = m['p'] is List ? [for (final x in m['p'] as List) (_t((x as List)[0]), _t(x[1]))] : [(_t(m['ar']), _t(m['tr']))],
        nomor = (m['no'] as num?)?.toInt() ?? 0,
        syair = m['syair'] == 1,
        matan = m['matan'] == 1,
        judul = m['jd'] == 1,
        tutup = m['tutup'] == 1,
        jelas = _t(m['j']),
        ringkas = _t(m['r']),
        kataJudul = m['kj'] is num ? (0, (m['kj'] as num).toInt()) : m['kj'] is List ? (((m['kj'] as List)[0] as num).toInt(), ((m['kj'] as List)[1] as num).toInt()) : null;
  final List<String>? bait;

  /// Potongan teks Arab dengan terjemahnya.
  final List<(String, String)> pasang;
  final int nomor;
  final bool syair, matan, judul, tutup;
  final String jelas, ringkas;

  /// Judul yang tertulis di dalam paragraf: mulai kata ke- dan jumlah katanya.
  final (int, int)? kataJudul;
  String get arab => bait != null ? bait!.join(' ') : pasang.map((x) => x.$1).join(' ');
  String get terjemah => pasang.map((x) => x.$2).where((x) => x.isNotEmpty).join(' ');
}

final _harakat = RegExp('[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed]');
String tanpaHarakat(String t) => t.replaceAll(_harakat, '');
String normArab(String t) => tanpaHarakat(t).replaceAll(RegExp('[\u0623\u0625\u0622\u0671]'), '\u0627').replaceAll('\u0649', '\u064a').replaceAll('\u0629', '\u0647').replaceAll('\u0640', '');
bool adaArab(String t) => RegExp('[\u0600-\u06ff]').hasMatch(t);
String normLatin(String t) => hurufDasar(t).replaceAll(RegExp("[^a-z0-9 ]"), '').replaceAll(RegExp(' +'), ' ').trim();

abstract final class Maktabah {
  static List<Kitab> kitab = const [];
  static List<Bidang> bidang = const [];
  static Map<String, Pengarang> pengarang = const {};
  static final _isi = <String, List<HalamanKitab>>{};
  static final _cetak = <String, List<HalamanKitab>>{};
  static final _pengantar = <String, Map>{};
  static bool get siap => kitab.isNotEmpty;

  static Future<void> muat() async {
    await Hp.siap();
    if (siap) return;
    final d = await Berkas.json<Map>('hp/katalog');
    bidang = [for (final x in d['fan'] as List) Bidang(x as Map)];
    pengarang = {for (final e in (d['pengarang'] as Map).entries) _t(e.key): (id: _t(e.key), nama: _t((e.value as Map)['nama']), ar: _t((e.value as Map)['ar']), wafat: _t((e.value as Map)['wafat']), asal: _t((e.value as Map)['asal']), bio: _t((e.value as Map)['bio']))};
    kitab = [for (final x in d['kitab'] as List) Kitab(x as Map)];
  }

  static Kitab? cari(String k) => kitab.where((x) => x.k == k).firstOrNull;
  static Bidang bidangDari(String id) => bidang.firstWhere((b) => b.id == id, orElse: () => bidang.first);
  static String namaPengarang(String id) => pengarang[id]?.nama ?? '';

  static List<HalamanKitab>? isi(String k) => _isi[k];
  static Map? pengantar(String k) => _pengantar[k];

  /// Soal kuis yang sudah disiapkan untuk kitab ini: tulisan tangan, lalu Kuis Islami yang dasarnya di kitab ini.
  static (List<List>, List<List>) soal(String k) => _soal[k] ?? (const [], const []);
  static final _soal = <String, (List<List>, List<List>)>{};

  static Future<List<HalamanKitab>> buka(String k) async {
    await muat();
    if (_isi[k] case final x?) return x;
    final d = await Berkas.json<Map>('hp/kitab-$k');
    Berkas.lupakan('hp/kitab-$k');
    if (d['pengantar'] is Map) _pengantar[k] = d['pengantar'] as Map;
    _soal[k] = ([for (final x in d['soal'] as List? ?? const []) x as List], [for (final x in d['bank'] as List? ?? const []) x as List]);
    Coretan.pasangGeser(k, [for (final x in d['geser'] as List? ?? const []) x as List]);
    if (_isi.length > 3) _cetak.remove(_isi.keys.first);
    if (_isi.length > 3) _isi.remove(_isi.keys.first);
    final l = _isi[k] = [for (final x in d['hal'] as List) HalamanKitab(x as Map)];
    if (d['cet'] case final List c) _cetak[k] = [for (final x in c) HalamanKitab.cetakan(x as Map, l, l[(x['sat'] as num).toInt()])];
    return l;
  }

  /// Halaman untuk layar baca: mengikuti cetakan bila ada. Kuis, pencarian, dan daftar isi tetap per fasal ([buka]).
  static Future<List<HalamanKitab>> halaman(String k) async {
    final l = await buka(k);
    return _cetak[k] ?? l;
  }

  /// Letak "fasal bernomor [n], paragraf ke-[blok]" di layar baca: urutan halaman dan paragrafnya (cariHalaman di web).
  static ({int i, int? blok}) letak(List<HalamanKitab> hal, List<HalamanKitab> asli, int? n, [int? blok]) {
    var i = hal.indexWhere((h) => h.mulai.contains(n));
    if (i < 0) i = hal.indexWhere((h) => h.n == n);
    final s = asli.indexWhere((u) => u.n == n);
    if (blok != null && s >= 0) {
      for (final (x, h) in hal.indexed) {
        final b = h.asal.indexWhere((y) => y.$1 == s && y.$2 == blok);
        if (b >= 0) return (i: x, blok: b);
      }
    }
    return (i: i < 0 ? 0 : i, blok: blok);
  }

  /// Kitab yang isinya sudah tersimpan di HP.
  static Future<Set<String>> tersimpan() async => {for (final m in kitab) if (m.bisaDibaca && await Berkas.ada('hp/kitab-${m.k}')) m.k};

  /// Cari kalimat Arab atau terjemah di halaman kitab. Hasil: nomor halaman, nomor blok, cuplikan Arab, cuplikan terjemah.
  static List<({int i, int j, String ar, String tr})> cariDi(List<HalamanKitab> hal, String q, {int maks = 80}) {
    final arab = adaArab(q), k = arab ? normArab(q.trim()) : normLatin(q), hasil = <({int i, int j, String ar, String tr})>[];
    if (k.length < (arab ? 2 : 3)) return hasil;
    for (final (i, h) in hal.indexed) {
      for (final (j, b) in h.blok.indexed) {
        final t = arab ? normArab(b.arab) : normLatin('${b.terjemah} ${b.jelas}'), x = t.indexOf(k);
        if (x < 0) continue;
        final a = (x - 40).clamp(0, t.length), z = (x + k.length + 70).clamp(0, t.length), cuplik = '${a > 0 ? '…' : ''}${t.substring(a, z)}${z < t.length ? '…' : ''}';
        hasil.add((i: i, j: j, ar: arab ? cuplik : '', tr: arab ? '' : cuplik));
        if (hasil.length >= maks) return hasil;
      }
    }
    return hasil;
  }
}

/// Garis pena: warna, tebal, lebar halaman saat digambar, dan titik-titiknya.
typedef Garis = ({int c, double w, double lebar, List<(double, double)> titik});

/// Pilihan baca, riwayat, tanda, catatan, stabilo, dan coretan di HP ini.
abstract final class AturKitab {
  static final berubah = ValueNotifier(0);

  static Future<void> _tulis(String k, Object? isi) async {
    await Hp.siap();
    final j = Hp.tulis(k, isi);
    berubah.value++;
    await j;
  }

  static const _a = 'mq:mk-atur2';
  static int get ukuran => (Hp.peta(_a)['uk'] as num? ?? 100).toInt();
  static bool get harakat => Hp.peta(_a)['harakat'] != 0;
  static String get huruf => '${Hp.peta(_a)['huruf'] ?? 'naskh'}';
  static bool get semuaTerjemah => Hp.peta(_a)['terj'] == 1;
  static String? get tema => Hp.teks('mq:kitab.tema');
  static Future<void> atur(Map<String, Object?> o) => _tulis(_a, {...Hp.peta(_a), ...o});
  static Future<void> gantiTema(String? t) => _tulis('mq:kitab.tema', t);
  static String get fontArab => switch (huruf) { 'lpmq' => 'LPMQ', 'amiri' => 'Amiri', _ => 'Naskh' };

  static List<({String k, int n, String j})> get riwayat => [
        for (final x in Hp.peta('mq:mk-akhir')['l'] as List? ?? const []) (k: _t((x as Map)['k']), n: (x['n'] as num).toInt(), j: _t(x['j'])),
      ];
  static void catatAkhir(String k, int n, String judul) {
    final l = riwayat;
    if (l.isNotEmpty && l.first.k == k && l.first.n == n) return;
    Hp.tulis('mq:mk-akhir', {
      'l': [{'k': k, 'n': n, 'j': judul}, for (final x in l) if (x.k != k) {'k': x.k, 'n': x.n, 'j': x.j}].take(8).toList(),
    });
  }

  static List<String> get simpanan => [for (final x in Hp.peta('mq:mk-simpan')['l'] as List? ?? const []) _t(x)];
  static Future<void> gantiSimpan(String k) => _tulis('mq:mk-simpan', {'l': simpanan.contains(k) ? [for (final x in simpanan) if (x != k) x] : [k, ...simpanan]});

  static String _k(String jenis, String k) => Coretan.kunci(jenis, k);
  static Future<void> _coret(String jenis, String k, Map<String, Object?> o) {
    final j = _tulis(_k(jenis, k), o);
    Coretan.berubah(k);
    return j;
  }
  static Map<String, Object?> _peta(String jenis, String k) => Hp.peta(_k(jenis, k));

  static bool ditandai(String k, int i) => _peta('tanda', k)['$i'] != null;
  static List<int> tanda(String k) => [for (final x in _peta('tanda', k).keys) int.parse(x)]..sort();
  static Future<void> gantiTanda(String k, int i) {
    final o = _peta('tanda', k);
    o['$i'] == null ? o['$i'] = DateTime.now().millisecondsSinceEpoch : o.remove('$i');
    return _coret('tanda', k, o);
  }

  static String catatan(String k, int i) => _t(_peta('catat', k)['$i']);
  static List<int> berCatatan(String k) => [for (final x in _peta('catat', k).keys) int.parse(x)]..sort();
  static Future<void> simpanCatatan(String k, int i, String t) {
    final o = _peta('catat', k), x = t.trim();
    x.isEmpty ? o.remove('$i') : o['$i'] = x.length > 1000 ? x.substring(0, 1000) : x;
    return _coret('catat', k, o);
  }

  /// Warna stabilo per kata pada satu blok: nomor kata → nomor warna.
  static Map<int, int> stabilo(String k, int i, int j) => {
        for (final e in (_peta('stb', k)['$i-$j'] as Map? ?? const {}).entries) int.parse('${e.key}'): (e.value as num).toInt(),
      };
  static Future<void> beriStabilo(String k, int i, int j, int a, int b, int warna) {
    final o = _peta('stb', k), m = {for (final e in stabilo(k, i, j).entries) '${e.key}': e.value};
    for (var w = a < b ? a : b; w <= (a < b ? b : a); w++) {
      m['$w'] = warna;
    }
    o['$i-$j'] = m;
    return _coret('stb', k, o);
  }

  /// Menghapus satu rangkaian stabilo sewarna yang memuat kata [w].
  static Future<void> hapusStabilo(String k, int i, int j, int w) {
    final o = _peta('stb', k), m = stabilo(k, i, j), c = m[w];
    if (c == null) return Future.value();
    var a = w, b = w;
    while (m[a - 1] == c) {
      a--;
    }
    while (m[b + 1] == c) {
      b++;
    }
    m.removeWhere((x, _) => x >= a && x <= b);
    m.isEmpty ? o.remove('$i-$j') : o['$i-$j'] = {for (final e in m.entries) '${e.key}': e.value};
    return _coret('stb', k, o);
  }

  static List<(int, int)> berStabilo(String k) {
    final l = [for (final x in _peta('stb', k).keys) if (x.split('-') case [final a, final b]) (int.parse(a), int.parse(b))];
    return l..sort((a, b) => a.$1 != b.$1 ? a.$1 - b.$1 : a.$2 - b.$2);
  }

  static Future<void> gantiStabilo(String k, int i, int j, Map<int, int> m) {
    final o = _peta('stb', k);
    m.isEmpty ? o.remove('$i-$j') : o['$i-$j'] = {for (final e in m.entries) '${e.key}': e.value};
    return _coret('stb', k, o);
  }

  static List<int> berPena(String k) => [for (final x in _peta('pena', k).keys) int.parse(x)]..sort();
  static List<Garis> pena(String k, int i) => [
        for (final g in _peta('pena', k)['$i'] as List? ?? const [])
          (c: ((g as Map)['c'] as num).toInt(), w: (g['w'] as num).toDouble(), lebar: (g['W'] as num).toDouble(), titik: [for (final p in g['p'] as List) (((p as List)[0] as num).toDouble(), (p[1] as num).toDouble())]),
      ];
  static Future<void> simpanPena(String k, int i, List<Garis> l) {
    final o = _peta('pena', k);
    // ditulis dengan bentuk yang sama dengan web
    l.isEmpty
        ? o.remove('$i')
        : o['$i'] = [
            for (final g in l) {'c': g.c, 'w': g.w, 'W': g.lebar, 'p': [for (final (x, y) in g.titik) [double.parse(x.toStringAsFixed(1)), double.parse(y.toStringAsFixed(1))]]},
          ];
    return _coret('pena', k, o);
  }

  // ---------- belajar tiap hari ----------
  static Map<String, Object?> belajar(String k) => _peta('belajar', k);
  static int targetBelajar(String k) => (belajar(k)['t'] as num? ?? 0).toInt();
  static Future<void> _ubahBelajar(String k, void Function(Map<String, Object?>) f) {
    final o = belajar(k);
    f(o);
    return _coret('belajar', k, o);
  }

  static Future<void> mulaiBelajar(String k, int t, int n) => _ubahBelajar(k, (o) => o..['t'] = t..['m'] = n);
  static Future<void> gantiTarget(String k, int t) => _ubahBelajar(k, (o) => o['t'] = t);
  static Future<void> berhentiBelajar(String k) => _ubahBelajar(k, (o) => o.remove('t'));
  static bool sudahDibaca(String k, int n) => belajar(k)['b$n'] != null;
  static Future<void> tandaiDibaca(String k, int n, bool ya) => _ubahBelajar(k, (o) => ya ? o['b$n'] ??= DateTime.now().millisecondsSinceEpoch : o.remove('b$n'));
  static int? nilaiKuis(String k, int id) => (belajar(k)['k$id'] as num?)?.toInt();
  static Future<void> simpanNilai(String k, int id, int persen) => _ubahBelajar(k, (o) => o['k$id'] = persen > (nilaiKuis(k, id) ?? 0) ? persen : nilaiKuis(k, id) ?? 0);

  static List<({int i, List<String> kata, String teks})> laporan(String k) => [
        for (final x in Hp.peta('mq:mk-lapor:$k')['l'] as List? ?? const []) (i: ((x as Map)['i'] as num).toInt(), kata: [for (final y in x['kata'] as List) _t(y)], teks: _t(x['teks'])),
      ];
  static Future<void> catatLaporan(String k, int i, List<String> kata, String teks) =>
      _tulis('mq:mk-lapor:$k', {'l': [{'i': i, 'kata': kata, 'teks': teks}, ...(Hp.peta('mq:mk-lapor:$k')['l'] as List? ?? const [])].take(50).toList()});
}
