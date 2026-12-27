// Halaman mushaf 15 baris: satu ukuran huruf per halaman, tiap baris rata kanan dan kiri seperti mushaf cetak, dan baris yang
// longgar diratakan dengan memanjangkan sambungan huruf (kasyidah). Aturannya sama dengan src/quran.js; teks ayat tidak diubah.
import 'dart:math' as math;

import 'package:flutter/material.dart';

import 'murottal.dart';
import 'quran.dart';
import 'quran_meta.dart';
import 'tajwid.dart';

const _huruf = TextStyle(fontFamily: 'LPMQ', fontFamilyFallback: ['Naskh'], height: 1);

/// Angka ayat di akhir ayat.
class AkhirAyat extends StatelessWidget {
  const AkhirAyat(this.n, {super.key, required this.ukuran, required this.w});
  final int n;
  final double ukuran;
  final WarnaQuran w;

  @override
  Widget build(BuildContext context) => Container(
        width: ukuran * .92,
        height: ukuran * .92,
        margin: EdgeInsets.symmetric(horizontal: ukuran * .06),
        alignment: Alignment.center,
        decoration: BoxDecoration(shape: BoxShape.circle, border: Border.all(color: WarnaQuran.emas, width: 1.4)),
        child: Text(angkaArab(n), textDirection: TextDirection.rtl, textScaler: TextScaler.noScaling, style: _huruf.copyWith(fontSize: ukuran * (n > 99 ? .4 : .5), color: w.gelap ? const Color(0xFFE2C79A) : const Color(0xFF6E5636))),
      );
}

/// Kepala surah: jenis, nama Arab, jumlah ayat.
class KepalaSurah extends StatelessWidget {
  const KepalaSurah(this.s, {super.key, this.tinggi, this.ukuran = 22});
  final int s;
  final double? tinggi;
  final double ukuran;

  @override
  Widget build(BuildContext context) {
    final x = daftarSurah[s - 1];
    Widget tepi(String t, TextAlign a) => Expanded(child: Text(t, textAlign: a, maxLines: 1, textScaler: TextScaler.noScaling, style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w600)));
    return Container(
      height: tinggi,
      padding: EdgeInsets.symmetric(horizontal: 12, vertical: tinggi == null ? 8 : 0),
      decoration: BoxDecoration(color: const Color(0xFF1E4A3C), borderRadius: BorderRadius.circular(6), border: Border.all(color: const Color(0xFF6FA791), width: 1.4)),
      child: Row(children: [
        tepi(x.jenis, TextAlign.left),
        Container(
          padding: EdgeInsets.symmetric(horizontal: 18, vertical: tinggi == null ? 6 : 2),
          decoration: BoxDecoration(color: const Color(0xFF14251E), borderRadius: BorderRadius.circular(30), border: Border.all(color: const Color(0xFFD9C39A), width: 1.4)),
          child: Text('\u0633\u064f\u0648\u0631\u064e\u0629\u064f ${x.arab}', textDirection: TextDirection.rtl, textScaler: TextScaler.noScaling, style: _huruf.copyWith(fontSize: ukuran, height: 1.35, color: const Color(0xFFF3E6C8))),
        ),
        tepi('${x.ayat} Ayat', TextAlign.right),
      ]),
    );
  }
}

/// Teks satu ayat dengan atau tanpa warna tajwid, mengalir biasa (tampilan per ayat).
class TeksAyat extends StatelessWidget {
  const TeksAyat(this.s, this.a, {super.key, required this.ukuran, required this.w, this.rata = TextAlign.right, this.nomor = true});
  final int s, a;
  final double ukuran;
  final WarnaQuran w;
  final TextAlign rata;
  final bool nomor;

  @override
  Widget build(BuildContext context) => SizedBox(
        width: double.infinity,
        child: Text.rich(
          TextSpan(children: [
            if (AturQuran.tajwid)
              for (final k in Quran.tajwid(s, a)) ...[
                for (final p in k) TextSpan(text: p.t, style: p.k.isEmpty ? null : TextStyle(color: w.tajwid(p.k))),
                const TextSpan(text: ' '),
              ]
            else
              TextSpan(text: '${Quran.teks(s, a)} '),
            if (nomor) WidgetSpan(alignment: PlaceholderAlignment.middle, child: AkhirAyat(a, ukuran: ukuran, w: w)),
          ]),
          textDirection: TextDirection.rtl,
          textAlign: rata,
          textScaler: TextScaler.noScaling,
          semanticsLabel: Quran.teks(s, a),
          style: _huruf.copyWith(fontSize: ukuran, height: 2.1, color: w.tinta),
        ),
      );
}

const _tatwil = '\u0640';
final _harakat = RegExp('[\u064b-\u065f\u0670\u06d6-\u06ed]'), _dasar = RegExp('[\u0620-\u064a\u0671-\u06d3\u0640]'), _dasarTanpaTatwil = RegExp('[\u0620-\u063f\u0641-\u064a\u0671-\u06d3]');
final _sambung = '\u0628\u062a\u062b\u062c\u062d\u062e\u0633\u0634\u0635\u0636\u0637\u0638\u0639\u063a\u0641\u0642\u0643\u0644\u0645\u0646\u0647\u064a\u0626\u0649\u0640'.split('').toSet();
final _alif = '\u0627\u0623\u0625\u0622\u0671'.split('').toSet(), _sin = '\u0633\u0634\u0635\u0636'.split('').toSet(), _akhirTarik = '\u0627\u0644\u0643\u062f\u0647\u0629\u0637\u0623\u0625\u0622'.split('').toSet();

/// Tempat terbaik memanjangkan sambungan huruf pada satu kata, atau null.
({int j, int n})? titikKasyidah(String t) {
  if (t.replaceAll(_harakat, '').contains('\u0644\u0644\u0647')) return null;
  final h = [for (var k = 0; k < t.length; k++) if (_dasar.hasMatch(t[k])) k];
  ({int j, int n})? terbaik;
  for (var x = 0; x < h.length - 1; x++) {
    final k = h[x], c = t[k];
    if (!_sambung.contains(c)) continue;
    var j = k + 1;
    while (j < t.length && _harakat.hasMatch(t[j])) {
      j++;
    }
    if (j >= t.length || !_dasarTanpaTatwil.hasMatch(t[j])) continue;
    if (c == '\u0644' && _alif.contains(t[j])) continue;
    final akhir = h[x + 1] == j && x + 1 == h.length - 1;
    final n = _sin.contains(c) ? 5 : c == '\u0643' ? 4 : akhir && _akhirTarik.contains(t[j]) ? 3 : x == 0 ? 0 : 1;
    if (n > 0 && (terbaik == null || n >= terbaik.n)) terbaik = (j: j, n: n);
  }
  return terbaik;
}

final _lebar = <String, double>{};
double _lebarKata(String t) => _lebar[t] ??= () {
      final p = TextPainter(text: TextSpan(text: t, style: _huruf.copyWith(fontSize: 20)), textDirection: TextDirection.rtl, maxLines: 1)..layout();
      final w = p.width;
      p.dispose();
      return w;
    }();

/// Satu butir di baris: kata (dengan sisipan kasyidah) atau angka akhir ayat.
class _Butir {
  _Butir.kata(this.s, this.a, this.i, this.teks) : lebar = _lebarKata(teks);
  _Butir.nomor(this.s, this.a)
      : i = -1,
        teks = '',
        lebar = 20 * 1.04;
  final int s, a, i;
  final String teks;
  final double lebar; // pada huruf 20
  int sisip = -1, tarik = 0;
}

class _Baris {
  _Baris(this.butir, this.tengah);
  final List<_Butir> butir;
  final bool tengah;
  double ukuran = 20;
  double get alami => butir.fold(0.0, (t, b) => t + b.lebar) + (butir.length - 1) * 20 * .16;
}

class _Tata {
  _Tata(this.ukuran, this.tinggi, this.baris);
  final double ukuran, tinggi;
  final List<Object> baris; // BarisKepala, BarisBasmalah, atau _Baris
}

final _tata = <String, _Tata>{};

_Tata _hitung(int p, double lebar, double tinggi) => _tata['$p|${lebar.round()}|${tinggi.round()}'] ??= () {
      if (_tata.length > 40) _tata.remove(_tata.keys.first);
      final letak = Quran.letak(p), tengah = p <= 2, w = lebar - 2;
      final isi = <Object>[
        for (final l in letak)
          l is BarisTeks
              ? _Baris([
                  for (final (s, a, dari, sampai) in l.bagian) ...[
                    for (var i = dari; i < sampai; i++) _Butir.kata(s, a, i, Quran.kelompok(s, a)[i]),
                    if (sampai >= Quran.kelompok(s, a).length) _Butir.nomor(s, a),
                  ],
                ], tengah || l.tutup)
              : l,
      ];
      final teks = isi.whereType<_Baris>().toList();
      final tb = tinggi / (tengah ? 11 : math.max(letak.length, 1));
      // ukuran terbesar yang membuat baris terpanjang muat; hanya satu baris terketat boleh dikecilkan sendiri (paling banyak 6%)
      final muat = [for (final b in teks) 20 * w / math.max(b.alami, 1)]..sort();
      final batas = math.min(tb / 1.62, 40.0);
      final fs = math.min(batas, muat.isEmpty ? 24.0 : muat.length > 1 ? math.min(muat[1], muat[0] * 1.06) : muat[0]);
      final tatwil = _lebarKata(_tatwil * 10) / 10;
      for (final b in teks) {
        b.ukuran = math.min(fs, 20 * w / math.max(b.alami, 1));
        if (!b.tengah && b.butir.length > 1) _ratakan(b, w, tatwil);
      }
      return _Tata(fs, tengah ? tb : math.min(tb, fs * 2.75), isi);
    }();

/// Untuk uji: ukuran huruf, tinggi baris, dan baris terlebar halaman [p] pada ruang yang tersedia.
@visibleForTesting
({double huruf, double tinggi, double terlebar, int baris}) ukurHalaman(int p, double lebar, double tinggi) {
  final t = _hitung(p, lebar, tinggi), l = t.baris.whereType<_Baris>();
  double isi(_Baris b) {
    final tatwil = _lebarKata(_tatwil * 10) / 10;
    return b.butir.fold(0.0, (x, y) => x + y.lebar + y.tarik * tatwil) * b.ukuran / 20;
  }

  return (huruf: t.ukuran, tinggi: t.tinggi, terlebar: l.isEmpty ? 0 : l.map(isi).reduce(math.max), baris: t.baris.length);
}

void _ratakan(_Baris b, double w, double tatwil20) {
  final fs = b.ukuran, isi = b.butir.fold(0.0, (t, x) => t + x.lebar) * fs / 20;
  final longgar = w - isi - (b.butir.length - 1) * fs * .5;
  if (tatwil20 <= 0 || longgar < fs * .45) return;
  var sisa = (longgar * .85 / (tatwil20 * fs / 20)).floor();
  if (sisa <= 0) return;
  final cal = [
    for (final x in b.butir)
      if (x.i >= 0)
        if (titikKasyidah(x.teks) case final t?) (x: x, j: t.j, n: t.n),
  ]..sort((a, c) => a.n != c.n ? c.n - a.n : c.x.teks.length - a.x.teks.length);
  void bagi(int utama, int cadangan) {
    for (final c in cal) {
      if (sisa <= 0) return;
      final tambah = math.min((c.n >= 3 ? utama : cadangan) - c.x.tarik, sisa);
      if (tambah <= 0) continue;
      c.x
        ..sisip = c.j
        ..tarik += tambah;
      sisa -= tambah;
    }
  }

  bagi(4, 2);
  bagi(7, 3);
}

class HalamanMushaf extends StatelessWidget {
  const HalamanMushaf(this.p, {super.key, required this.w, required this.ketuk});
  final int p;
  final WarnaQuran w;
  final void Function(Ayat) ketuk;

  static List<InlineSpan> _potong(_Butir b, WarnaQuran w, Color? sorot) {
    final potong = AturQuran.tajwid && sorot == null ? Quran.tajwid(b.s, b.a)[b.i] : <Potong>[(t: b.teks, k: '')];
    if (b.tarik == 0) return [for (final x in potong) TextSpan(text: x.t, style: x.k.isEmpty ? null : TextStyle(color: w.tajwid(x.k)))];
    final hasil = <InlineSpan>[];
    var pos = 0;
    for (final x in potong) {
      final akhir = pos + x.t.length;
      final t = b.sisip > pos && b.sisip <= akhir ? x.t.substring(0, b.sisip - pos) + _tatwil * b.tarik + x.t.substring(b.sisip - pos) : x.t;
      hasil.add(TextSpan(text: t, style: x.k.isEmpty ? null : TextStyle(color: w.tajwid(x.k))));
      pos = akhir;
    }
    return hasil;
  }

  Widget _barisTeks(_Baris b, double tinggi, StatusMurottal m) => SizedBox(
        height: tinggi,
        child: Row(
          textDirection: TextDirection.rtl,
          mainAxisAlignment: b.tengah ? MainAxisAlignment.center : MainAxisAlignment.spaceBetween,
          children: [
            for (final (n, x) in b.butir.indexed) ...[
              if (b.tengah && n > 0) SizedBox(width: b.ukuran * .16),
              if (x.i < 0)
                SizedBox(width: b.ukuran * 1.04, child: AkhirAyat(x.a, ukuran: b.ukuran, w: w))
              else
                Flexible(
                  child: GestureDetector(
                    behavior: HitTestBehavior.opaque,
                    onTap: () => ketuk((x.s, x.a)),
                    child: Text.rich(
                      TextSpan(children: _potong(x, w, _disorot(m, x) ? w.sorot : null)),
                      textDirection: TextDirection.rtl,
                      textScaler: TextScaler.noScaling,
                      maxLines: 1,
                      softWrap: false,
                      overflow: TextOverflow.visible,
                      style: _huruf.copyWith(fontSize: b.ukuran, color: _disorot(m, x) ? w.sorot : w.tinta),
                    ),
                  ),
                ),
            ],
          ],
        ),
      );

  static bool _disorot(StatusMurottal m, _Butir x) => (m.main || m.muat) && !m.basmalah && m.s == x.s && m.a == x.a;

  @override
  Widget build(BuildContext context) => LayoutBuilder(
        builder: (context, k) {
          final lebar = math.min(k.maxWidth - 20, 620.0), tinggi = k.maxHeight - 34;
          if (lebar < 100 || tinggi < 150) return const SizedBox.shrink();
          final t = _hitung(p, lebar, tinggi);
          return Center(
            child: SizedBox(
              width: lebar,
              child: ValueListenableBuilder(
                valueListenable: Murottal.kini,
                builder: (context, m, _) => Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                  for (final b in t.baris)
                    switch (b) {
                      final BarisKepala x => SizedBox(height: t.tinggi, child: Center(child: KepalaSurah(x.s, tinggi: t.tinggi * .86, ukuran: math.min(t.ukuran * .9, t.tinggi * .5)))),
                      BarisBasmalah() => SizedBox(height: t.tinggi, child: Center(child: Text(basmalah, textDirection: TextDirection.rtl, textScaler: TextScaler.noScaling, style: _huruf.copyWith(fontSize: t.ukuran * 1.04, color: w.tinta)))),
                      final _Baris x => _barisTeks(x, t.tinggi, m),
                      _ => const SizedBox.shrink(),
                    },
                  const SizedBox(height: 4),
                  Text('$p', textScaler: TextScaler.noScaling, style: TextStyle(fontSize: 12.5, color: w.redup)),
                ]),
              ),
            ),
          );
        },
      );
}

/// Halaman dengan ukuran huruf pilihan sendiri; bisa digulir bila tidak muat satu layar.
class HalamanKhusus extends StatelessWidget {
  const HalamanKhusus(this.p, {super.key, required this.w, required this.ketuk});
  final int p;
  final WarnaQuran w;
  final void Function(Ayat) ketuk;

  @override
  Widget build(BuildContext context) => ListView(padding: const EdgeInsets.fromLTRB(16, 12, 16, 20), children: [
        for (final (s, a) in Quran.isiHalaman(p)) ...[
          if (a == 1) ...[
            const SizedBox(height: 6),
            KepalaSurah(s),
            if (adaBasmalah(s)) Padding(padding: const EdgeInsets.only(top: 12), child: Text(basmalah, textAlign: TextAlign.center, textDirection: TextDirection.rtl, textScaler: TextScaler.noScaling, style: _huruf.copyWith(fontSize: AturQuran.ukuran, height: 1.6, color: w.tinta))),
          ],
          InkWell(
            onTap: () => ketuk((s, a)),
            child: ValueListenableBuilder(
              valueListenable: Murottal.kini,
              builder: (context, m, _) => ColoredBox(color: (m.main || m.muat) && !m.basmalah && m.s == s && m.a == a ? w.sorotDasar : Colors.transparent, child: TeksAyat(s, a, ukuran: AturQuran.ukuran, w: w)),
            ),
          ),
        ],
        const SizedBox(height: 8),
        Text('$p', textAlign: TextAlign.center, style: TextStyle(color: w.redup)),
      ]);
}
