// Data menu Fiqih: topik, soal dan jawabannya, istilah, simpanan, dan riwayat pertanyaan. Disusun uji/isi_fiqih.mjs dari sumber web.
import 'dart:ui' show Color;

import 'package:flutter/foundation.dart';

import 'berkas.dart';
import 'cari_teks.dart';
import 'coretan_kitab.dart';
import 'hp.dart';
import 'maktabah.dart';
import 'tanya.dart';

String _t(Object? x) => x == null ? '' : '$x';

class SoalFiqih {
  SoalFiqih(Map m)
      : id = _t(m['id']),
        bab = _t(m['bab']),
        sub = _t(m['sub']),
        tanya = _t(m['t']),
        ringkas = _t(m['r']),
        beda = m['beda'] == 1,
        vonis = m['v'] is List ? (_t((m['v'] as List)[0]), _t((m['v'] as List)[1])) : null,
        istilah = [for (final x in m['ist'] as List? ?? const []) _t(x)],
        kitab = [for (final x in m['kt'] as List? ?? const []) _t(x)];
  final String id, bab, sub, tanya, ringkas;
  final bool beda;
  final (String, String)? vonis;
  final List<String> istilah, kitab;
  late final teksCari = lipatEjaan('$tanya $sub $ringkas');
}

typedef RujukKitab = ({String judul, String bagian, String k, int n, String tepat});
List<RujukKitab> _ruj(Object? l) => [for (final x in l as List? ?? const []) (judul: _t((x as Map)['sb']), bagian: _t(x['jd']), k: _t(x['k']), n: (x['n'] as num).toInt(), tepat: _t(x['p']))];

class TopikFiqih {
  TopikFiqih(Map m)
      : id = _t(m['id']),
        judul = _t(m['judul']),
        ar = _t(m['ar']),
        ket = _t(m['ket']),
        fasal = [
          for (final x in m['fasal'] as List) (k: _t((x as Map)['k']), nama: _t(x['nama']), isi: [for (final y in x['l'] as List) ((y as List)[0] as num, _t(y[1]))].map((y) => (y.$1.toInt(), y.$2)).toList()),
        ],
        teks = [for (final x in m['teks'] as List) (k: _t((x as List)[0]), judul: _t(x[1]), n: (x[2] as num).toInt())],
        baca = _ruj(m['baca']),
        banding = _ruj(m['banding']),
        pokok = [for (final x in m['pokok'] as List) (_t((x as List)[0]), _ruj(x[1]))];
  final String id, judul, ar, ket;
  final List<({String k, String nama, List<(int, String)> isi})> fasal;
  final List<({String k, String judul, int n})> teks;
  final List<RujukKitab> baca, banding;
  final List<(String, List<RujukKitab>)> pokok;
}

typedef DalilKitab = ({String kitab, String judul, String k, int n, int b, String ar, String tr, String sumber});

class ButirJawab {
  ButirJawab(Map m)
      : t = _t(m['t']),
        k = _t(m['k']),
        no = (m['no'] as num?)?.toInt() ?? 0,
        btr = m['btr'] == 1,
        anak = m['anak'] == 1;
  final String t, k;
  final int no;
  final bool btr, anak;
}

typedef BagianJawab = ({String judul, String jenis, List<ButirJawab> isi});

/// Jawaban satu soal: inti, bagian-bagiannya, dalil, dan perbandingan mazhab.
class JawabanFiqih {
  JawabanFiqih(Map m)
      : inti = _t((m['s'] as Map)['inti']),
        bagian = [for (final b in (m['s'] as Map)['bagian'] as List) (judul: _t((b as Map)['j']), jenis: _t(b['jenis']), isi: [for (final x in b['isi'] as List) ButirJawab(x as Map)])],
        dasar = _dalil(m['dasar']),
        luas = _dalil(m['luas']),
        kutip = m['kutip'] is Map ? (ar: _t((m['kutip'] as Map)['ar']), tr: _t((m['kutip'] as Map)['tr']), ruj: _ruj((m['kutip'] as Map)['ruj'])) : null,
        rujukan = _ruj(m['ruj']),
        banding = _ruj(m['banding']),
        mazhab = {for (final e in (m['mazhab'] as Map? ?? const {}).entries) _t(e.key): _t(e.value)},
        vonis = {for (final e in (m['vonis'] as Map? ?? const {}).entries) _t(e.key): _t(e.value)},
        indo = [for (final x in m['indo'] as List? ?? const []) (_t((x as List)[0]), _t(x[1]), x.length > 2 ? _t(x[2]) : '')],
        kait = [for (final x in m['kait'] as List? ?? const []) _t(x)],
        tajwid = _t(m['tj']);
  static List<DalilKitab> _dalil(Object? l) => [
        for (final x in l as List? ?? const []) (kitab: _t((x as Map)['sb']), judul: _t(x['jd']), k: _t(x['k']), n: (x['n'] as num).toInt(), b: (x['b'] as num).toInt(), ar: _t(x['ar']), tr: _t(x['tr']), sumber: _t(x['sumber'])),
      ];
  final String inti, tajwid;
  final List<BagianJawab> bagian;
  final List<String> kait; // soal lain yang paling banyak membicarakan hal yang sama
  final List<DalilKitab> dasar, luas;
  final ({String ar, String tr, List<RujukKitab> ruj})? kutip;
  final List<RujukKitab> rujukan, banding;
  final Map<String, String> mazhab, vonis;
  final List<(String, String, String)> indo;
}

/// Teks tebal dan tanda rujukan dibuang, untuk pesan dan cuplikan.
String polosJawab(String t) => t.replaceAll(RegExp(r'\s*\[S\d+\]'), '').replaceAllMapped(RegExp(r'\*\*(.+?)\*\*'), (m) => m[1]!).trim();

abstract final class Fiqih {
  static List<TopikFiqih> topik = const [];
  static List<(String, List<String>)> kelompok = const [];
  static List<SoalFiqih> soal = const [];
  static Map<String, SoalFiqih> _soal = const {};
  static Map<String, (String, String)> istilah = const {};
  static List<(String, String, Color)> mazhab = const [];
  /// Kitab Fiqih yang bisa dibaca: nomor kitab di Maktabah dan keterangannya (KITAB_FQ di web).
  static List<(String, String)> peran = const [];
  static List<String> subTajwid = const [];
  static bool get siap => soal.isNotEmpty;

  static Color _warna(Object? x) => Color(int.parse('FF${'$x'.substring(1)}', radix: 16));

  static Future<void> muat() async {
    await Maktabah.muat();
    if (siap) return;
    final d = await Berkas.json<Map>('hp/fiqih');
    topik = [for (final x in d['bab'] as List) TopikFiqih(x as Map)];
    kelompok = [for (final x in d['kelompok'] as List) (_t((x as List)[0]), [for (final y in x[1] as List) _t(y)])];
    istilah = {for (final e in (d['istilah'] as Map).entries) _t(e.key): (_t((e.value as List)[0]), _t((e.value as List)[1]))};
    mazhab = [for (final x in d['mazhab'] as List) (_t((x as List)[0]), _t(x[1]), _warna(x[2]))];
    peran = [for (final x in d['peran'] as List) if ((x as List).length > 3 && x[3] != '') (_t(x[3]), _t(x[1]))];
    subTajwid = [for (final x in d['subTajwid'] as List) _t(x)];
    soal = [for (final x in d['soal'] as List) SoalFiqih(x as Map)];
    _soal = {for (final s in soal) s.id: s};
  }

  static SoalFiqih? cari(String id) => _soal[id];
  static TopikFiqih? topikDari(String id) => topik.where((t) => t.id == id).firstOrNull;
  static List<SoalFiqih> soalTopik(String id) => [for (final s in soal) if (s.bab == id) s];

  static Future<JawabanFiqih> jawaban(SoalFiqih s) async => JawabanFiqih((await Berkas.json<Map>('hp/jawab-${s.bab}'))[s.id] as Map);

  /// Lima soal yang berganti tiap hari, masing-masing dari topik berbeda.
  static List<SoalFiqih> harian(DateTime wib, {int n = 5, bool tajwid = false, int ke = 0}) {
    final h = DateTime.utc(wib.year, wib.month, wib.day).millisecondsSinceEpoch ~/ 864e5 + ke * n;
    final l = tajwid ? subTajwid : const ['sholat', 'thaharah', 'adabquran', 'hati', 'puasa', 'muamalah', 'adabilmu', 'nikah', 'aqidah', 'makanan', 'sirah', 'zakat'];
    return [
      for (var i = 0; i < n; i++)
        if ([for (final s in soal) if (tajwid ? s.bab == 'tajwid' && s.sub == l[(h + i) % l.length] : s.bab == l[(h + i) % l.length]) s] case final k when k.isNotEmpty) k[(h * 7 + i * 3) % k.length],
    ];
  }

  static List<SoalFiqih> terkait(JawabanFiqih j, [int n = 4]) => [for (final x in j.kait.take(n)) if (_soal[x] case final s?) s];

  /// Lima soal berikutnya dari [topik]; topik kosong = soal harian. Mulai dari awal lagi bila habis.
  static List<SoalFiqih> putar(DateTime wib, String topik, int ke, [int n = 5]) {
    if (topik.isEmpty) return harian(wib, n: n, ke: ke);
    final l = soalTopik(topik);
    return l.isEmpty ? l : l.skip(ke * n % ((l.length / n).ceil() * n)).take(n).toList();
  }

  /// Soal yang memuat semua kata yang diketik, dan yang maksudnya paling dekat didahulukan.
  static List<SoalFiqih> cariSoal(String q, {bool ketik = true, int maks = 12}) {
    final dekat = [for (final x in Tanya.cari(q, maks: 6, ketik: ketik)) if (Tanya.dekat(x)) if (_soal[x.id] case final s?) s];
    final kata = [for (final w in lipatEjaan(q).split(' ')) if (w.length > 2 && !_buang.contains(w)) w];
    if (kata.isEmpty) return dekat;
    return [...dekat, for (final s in soal) if (!dekat.contains(s) && kata.every((k) => memuat(s.teksCari, k))) s].take(maks).toList();
  }

  static const _buang = {'apa', 'apakah', 'bagaimana', 'gimana', 'hukum', 'hukumnya', 'yang', 'dan', 'dari', 'itu', 'ini', 'saat', 'ketika', 'dengan', 'untuk', 'bila', 'kalau', 'jika', 'atau', 'dalam', 'pada', 'ada', 'tidak', 'boleh', 'bolehkah', 'harus', 'wajib', 'cara', 'berapa', 'kapan', 'sah', 'sahkah', 'islam', 'menurut'};

  // ---------- simpanan di HP ----------
  static final berubah = ValueNotifier(0);
  static List<String> _l(String k) => [for (final x in Hp.peta(k)['l'] as List? ?? const []) _t(x)];
  static List<SoalFiqih> get simpanan => [for (final x in _l('mq:fq-simpan')) if (_soal[x] case final s?) s];
  static List<SoalFiqih> get riwayat => [for (final x in _l('mq:fq-riwayat')) if (_soal[x] case final s?) s];
  static bool tersimpan(String id) => _l('mq:fq-simpan').contains(id);
  static bool gantiSimpan(String id) {
    final l = _l('mq:fq-simpan'), ada = l.contains(id);
    Hp.tulis('mq:fq-simpan', {'l': ada ? [for (final x in l) if (x != id) x] : [id, ...l].take(200).toList()});
    berubah.value++;
    return !ada;
  }

  static void catat(String id) => Hp.tulis('mq:fq-riwayat', {'l': [id, for (final x in _l('mq:fq-riwayat')) if (x != id) x].take(30).toList()});

  /// Percakapan Tanya Kitab: pertanyaan dan id soal yang menjawabnya.
  static String get _kunciTanya => 'mq:tk-tanya${Coretan.pelaku.isEmpty ? '' : '@${Coretan.pelaku}'}';
  static List<(String, String)> get pertanyaan => [for (final x in Hp.peta(_kunciTanya)['l'] as List? ?? const []) (_t((x as List)[0]), _t(x[1]))];
  static void catatPertanyaan(String q, String id) {
    Hp.tulis(_kunciTanya, {'l': [[q, id], for (final x in pertanyaan) if (x.$1 != q) [x.$1, x.$2]].take(20).toList()});
    berubah.value++;
  }

  /// Menghapus satu pertanyaan, atau semuanya bila [q] kosong.
  static void hapusPertanyaan([String? q]) {
    Hp.tulis(_kunciTanya, {'l': [if (q != null) for (final x in pertanyaan) if (x.$1 != q) [x.$1, x.$2]]});
    berubah.value++;
  }

  static bool get sudahPaham => Hp.teks('mq:paham-bukan-fatwa:${Coretan.pelaku}') == '1';
  static Future<void> paham() async {
    final j = Hp.tulis('mq:paham-bukan-fatwa:${Coretan.pelaku}', '1');
    berubah.value++;
    await j;
  }
}
