// Halaman mushaf 15 baris: satu ukuran huruf per halaman, tiap baris rata kanan dan kiri seperti mushaf cetak, dan baris yang
// longgar diratakan dengan memanjangkan sambungan huruf (kasyidah). Aturannya sama dengan src/quran.js; teks ayat tidak diubah.
import 'dart:math' as math;

import 'material.dart';
import 'murottal.dart';
import 'quran.dart';
import 'quran_meta.dart';
import 'tajwid.dart';

/// Huruf ayat: LPMQ Isep Misbah milik Kemenag, keluarga huruf yang juga dipakai NU Online.
const _huruf = TextStyle(fontFamily: 'LPMQ', fontFamilyFallback: ['Naskh'], height: 1);

/// Huruf ditinggikan sedikit supaya seimbang dengan lebarnya (sama dengan web).
const _tinggiHuruf = 1.12;

/// Bentuk lebar bawaan hurufnya: ekor nun dan sin yang memanjang, serta kaf panjang.
const _fiturLebar = [FontFeature('ss01')];

/// Jarak antarkata paling rapat, terhadap ukuran huruf.
const _sela = .24;

/// Menebalkan huruf sedikit supaya sejelas mushaf cetak.
List<Shadow> _tebal(Color c) => [Shadow(color: c, offset: const Offset(.35, 0))];

/// Potongan [p] dengan warna tajwid; teksnya tidak diubah.
List<InlineSpan> rentangAyat(Iterable<Potong> p, Color? Function(String) warna, double ukuran) => [
      for (final x in p)
        ...() {
          final c = x.k.isEmpty ? null : warna(x.k), gaya = c == null ? null : TextStyle(color: c, shadows: _tebal(c));
          final l = <InlineSpan>[];
          var n = 0;
          for (final m in _tandaWaqaf.allMatches(x.t)) {
            if (m.start > n) l.add(TextSpan(text: x.t.substring(n, m.start), style: gaya));
            l.addAll(_rentangWaqaf(m[0]!, ukuran, _ujungTinggi.hasMatch(x.t.substring(0, m.start)) ? .2 : 0));
            // tandanya tidak terpisah dari katanya; baris baru dimulai sesudahnya
            if (m.end < x.t.length && x.t[m.end] != ' ') l.add(const TextSpan(text: '\u200b'));
            n = m.end;
          }
          if (n < x.t.length) l.add(TextSpan(text: x.t.substring(n), style: gaya));
          return l;
        }(),
    ];

// Tanda waqaf ditulis kecil di kiri atas ujung kata seperti NU Online: tidak menimpa huruf terakhir, dan boleh menjorok ke jarak antarkata.
final _tandaWaqaf = RegExp('(?:[ \u00a0]?[\u06d5-\u06dc\u08d6])+');
const _ukWaqaf = .74, _spasiHuruf = 508 / 2048;
const _badanWaqaf = {0x6d6: 1227, 0x6d7: 1061, 0x6d8: 896, 0x6d9: 630, 0x6da: 543, 0x6db: 542, 0x6dc: 1058, 0x8d6: 260}; // lebar gambarnya, per 2048

/// Mad atau mim kecil di ujung kata setinggi tanda waqaf: tandanya digeser sedikit supaya tidak menimpa.
final _ujungTinggi = RegExp('[\u0653\u06e2\u06e4]\$');

List<String> _pisahWaqaf(String t) => [for (final x in t.split(RegExp('[ \u00a0]'))) if (x.isNotEmpty) x];

/// Jarak sebelum satu tanda (kali ukuran huruf): selebar gambarnya, karena tanda digambar mundur ke arah kata.
double _maju(String t) => (_badanWaqaf[t.codeUnitAt(0)] ?? 200) / 2048 * _ukWaqaf;

List<InlineSpan> _rentangWaqaf(String t, double ukuran, double geser) => [
      for (final (i, x) in _pisahWaqaf(t).indexed) TextSpan(text: '\u00a0$x', style: TextStyle(fontSize: ukuran * _ukWaqaf, wordSpacing: (_maju(x) + (i == 0 ? geser : 0) - _spasiHuruf * _ukWaqaf) * ukuran, letterSpacing: 0)),
    ];

/// Tempat yang dipakai tanda waqaf pada huruf 20; sebagian menjorok ke jarak antarkata.
double _lebarWaqaf(String t) {
  var n = 0.0;
  for (final x in _pisahWaqaf(t)) {
    n += _maju(x) * 20 + (x.codeUnitAt(0) == 0x6d5 ? 587 / 2048 * _ukWaqaf * 20 : 0);
  }
  return n == 0 ? 0 : math.max(n - 3.2, 4);
}

/// Angka ayat di akhir ayat.
class AkhirAyat extends StatelessWidget {
  const AkhirAyat(this.n, {super.key, required this.ukuran, required this.w});
  final int n;
  final double ukuran;
  final WarnaQuran w;

  static double lebar(double ukuran) => ukuran * 1.5;

  @override
  Widget build(BuildContext context) => SizedBox(
        width: lebar(ukuran),
        height: ukuran * 1.5,
        child: CustomPaint(
          painter: BingkaiAyat(w.gelap ? const Color(0xFFCBA878) : const Color(0xFF9A7443)),
          child: Center(child: Text(angkaArab(n), textDirection: TextDirection.rtl, textScaler: TextScaler.noScaling, style: TextStyle(fontFamily: 'Naskh', height: 1, fontWeight: FontWeight.w700, fontSize: ukuran * (n > 99 ? .5 : .6), color: w.gelap ? const Color(0xFFE2C79A) : const Color(0xFF6E5636)))),
        ),
      );
}

/// Bingkai nomor ayat: dua lingkaran berisi garis miring seperti tali, dengan simpul kecil di atas dan bawah. Digambar sendiri supaya tajam.
class BingkaiAyat extends CustomPainter {
  const BingkaiAyat(this.warna);
  final Color warna;

  @override
  void paint(Canvas canvas, Size size) {
    final c = size.center(Offset.zero), r = size.shortestSide * .43, d = r * .84;
    final garis = Paint()
      ..color = warna
      ..style = PaintingStyle.stroke
      ..isAntiAlias = true;
    canvas
      ..drawCircle(c, r, garis..strokeWidth = r * .05)
      ..drawCircle(c, d, garis);
    final tali = Path();
    for (var i = 0; i < 40; i++) {
      final a = i * math.pi / 20;
      tali
        ..moveTo(c.dx + math.cos(a) * d, c.dy + math.sin(a) * d)
        ..lineTo(c.dx + math.cos(a + .16) * r, c.dy + math.sin(a + .16) * r);
    }
    canvas.drawPath(tali, garis);
    final isi = Paint()..color = warna;
    for (final y in const [-1.0, 1.0]) {
      final o = c + Offset(0, y * r * 1.02);
      canvas.drawPath(Path()..addPolygon([o + Offset(0, r * .17), o + Offset(r * .26, 0), o - Offset(0, r * .17), o - Offset(r * .26, 0)], true), isi);
    }
  }

  @override
  bool shouldRepaint(BingkaiAyat lama) => lama.warna != warna;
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
              ...rentangAyat([for (final (i, k) in Quran.tajwid(s, a).indexed) ...[if (i > 0) (t: ' ', k: ''), ...k]], w.tajwid, ukuran)
            else
              ...rentangAyat([(t: Quran.teks(s, a), k: '')], w.tajwid, ukuran),
            // spasi tak terputus: nomor ayat tidak turun sendirian ke baris baru
            const TextSpan(text: '\u00a0'),
            if (nomor) WidgetSpan(alignment: PlaceholderAlignment.middle, child: AkhirAyat(a, ukuran: ukuran, w: w)),
          ]),
          textDirection: TextDirection.rtl,
          textAlign: rata,
          textScaler: TextScaler.noScaling,
          semanticsLabel: Quran.teks(s, a),
          style: _huruf.copyWith(fontSize: ukuran, height: 2.1, color: w.tinta, shadows: _tebal(w.tinta)),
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

/// Lebar kata pada huruf 20. Diukur pada huruf besar karena lebar teks selalu dibulatkan ke atas.
double _lebarKata(String t, [bool lebar = false]) {
  if (_lebar.length > 9000) _lebar.clear();
  return _lebar[lebar ? '+$t' : t] ??= () {
    final p = TextPainter(text: TextSpan(text: t, style: _huruf.copyWith(fontSize: 200, fontFeatures: lebar ? _fiturLebar : null)), textDirection: TextDirection.rtl, maxLines: 1)..layout();
    final w = p.width / 10;
    p.dispose();
    return w;
  }();
}

/// Satu butir di baris: kata (dengan sisipan kasyidah atau bentuk lebar) atau angka akhir ayat.
class _Butir {
  _Butir.kata(this.s, this.a, this.i, this.teks) : lebar = _lebarTampil(teks);
  _Butir.nomor(this.s, this.a)
      : i = -1,
        teks = '',
        lebar = AkhirAyat.lebar(20);
  final int s, a, i;
  String teks;
  int buang = 0; // tanda waqaf di awal kata yang ditulis di akhir kata sebelumnya
  String waqaf = '';
  double lebar; // pada huruf 20, termasuk panjang tambahannya
  int sisip = -1, tarik = 0;
  bool luas = false;

  String get tampil => tarik == 0 ? teks : teks.substring(0, sisip) + _tatwil * tarik + teks.substring(sisip);
  double rongga = 0; // supaya ekor huruf tidak menyentuh kata sesudahnya
  void ukur() => lebar = _lebarTampil(tampil, luas) + rongga;
}

/// Kata tanpa tanda waqaf di ujungnya, dan tandanya.
(String, String) _pecahWaqaf(String t) {
  final m = _tandaWaqaf.allMatches(t).lastOrNull;
  return m == null || m.end != t.length ? (t, '') : (t.substring(0, m.start), m[0]!);
}

double _lebarTampil(String t, [bool luas = false]) {
  final (kata, tanda) = _pecahWaqaf(t);
  return _lebarKata(kata, luas) + (tanda.isEmpty ? (kata.endsWith('\u06d4') ? 3 : 0) : _lebarWaqaf(tanda) + (_ujungTinggi.hasMatch(kata) ? 4 : 0));
}

class _Baris {
  _Baris(this.butir, this.tengah);
  final List<_Butir> butir;
  final bool tengah;
  double ukuran = 20, sela = _sela;
  double lebar(_Butir x) => x.lebar * ukuran / 20;
  double get isi => butir.fold(0.0, (t, b) => t + b.lebar);
  double get alami => isi + (butir.length - 1) * 20 * sela;
}

class _Tata {
  _Tata(this.ukuran, this.tinggi, this.baris);
  final double ukuran, tinggi;
  final List<Object> baris; // BarisKepala, BarisBasmalah, atau _Baris
}

/// Halaman yang ekor hurufnya tepat di atas huruf tinggi baris berikutnya (hasil uji/tabrakan.py): hurufnya sedikit lebih kecil supaya renggang.
const _ekorBersentuhan = {22, 76, 108, 170, 201};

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
      // Di sebagian ayat tanda waqaf tertulis di awal kata berikutnya; letaknya di mushaf di atas akhir kata sebelumnya.
      _Butir? lalu;
      for (final x in teks.expand((b) => b.butir)) {
        final m = x.i < 0 ? null : _waqafAwal.stringMatch(x.teks);
        if (m != null && lalu != null && lalu.i >= 0) {
          lalu
            ..waqaf = m
            ..teks += m
            ..ukur();
          x
            ..buang = m.length
            ..teks = x.teks.substring(m.length)
            ..ukur();
        }
        lalu = x;
      }
      for (final b in teks) {
        for (var i = 1; i < b.butir.length; i++) {
          final x = b.butir[i - 1];
          if (x.i < 0 || b.butir[i].i < 0 || !_berekor.hasMatch(x.teks) || !_rendah.hasMatch(b.butir[i].teks)) continue;
          x
            ..rongga = 2.6
            ..ukur();
        }
      }
      final tb = tinggi / (tengah ? 11 : math.max(letak.length, 1));
      // ukuran terbesar yang membuat baris terpanjang muat; hanya satu baris terketat boleh dikecilkan sendiri (paling banyak 6%)
      final muat = [for (final b in teks) 20 * w / math.max(b.alami, 1)]..sort();
      final batas = math.min(tb / 2.25, 40.0);
      double pas() => math.min(batas, muat.isEmpty ? 24.0 : muat.length > 1 ? math.min(muat[1], muat[0] * 1.06) : muat[0]);
      var fs = pas();
      // Layar kecil dan banyak ayat pendek (akhir juz 30): nomor ayat dan jaraknya dirapatkan supaya hurufnya tetap terbaca.
      if (fs < 14.6 && fs < batas) {
        for (final b in teks) {
          b.sela = .13;
          for (final x in b.butir) {
            x.i < 0 ? x.lebar = 23 : (x..rongga = math.min(x.rongga, 1)..ukur());
          }
        }
        muat
          ..setAll(0, [for (final b in teks) 20 * w / math.max(b.alami, 1)])
          ..sort();
        fs = pas();
      }
      if (_ekorBersentuhan.contains(p)) fs *= .955;
      for (final b in teks) {
        b.ukuran = math.min(fs, 20 * w / math.max(b.alami, 1));
        if (!b.tengah && b.butir.length > 1) _ratakan(b, w);
      }
      return _Tata(fs, tengah ? tb : math.min(tb, fs * 2.75), isi);
    }();

/// Untuk uji: ukuran huruf, tinggi baris, dan baris terlebar halaman [p] pada ruang yang tersedia.
@visibleForTesting
({double huruf, double tinggi, double terlebar, int baris}) ukurHalaman(int p, double lebar, double tinggi) {
  final t = _hitung(p, lebar, tinggi), l = t.baris.whereType<_Baris>();
  double isi(_Baris b) => b.butir.fold(0.0, (x, y) => x + b.lebar(y)) + (b.butir.length - 1) * b.ukuran * b.sela;

  return (huruf: t.ukuran, tinggi: t.tinggi, terlebar: l.isEmpty ? 0 : l.map(isi).reduce(math.max), baris: t.baris.length);
}

final _waqafAwal = RegExp('^[\u06d6-\u06dc\u08d6]+');

/// Kata berekor (ن س ص ع ح ج ي م) yang diikuti kata berawalan huruf rendah (و ر ز) atau tanda waqaf.
final _berekor = RegExp('[\u0646\u0633\u0634\u0635\u0636\u0639\u063a\u062d\u062e\u062c\u064a\u0649\u0645][\u064b-\u0670\u06d5-\u06ed\u08d6 ]*\$'), _rendah = RegExp('^[\u06d6-\u06ed]*[\u0648\u0631\u0632]');
// sesudah ya, ekornya digambar melewati tempatnya sendiri, jadi tidak dipakai
final _ekor = RegExp('(?<!\u064a[\u064b-\u0652]*)[\u0646\u0633\u0634\u0635\u0636][\u064b-\u0652]*\$'), _kaf = RegExp('\u0643[\u064b-\u065f\u0670]*[\u0620-\u064a]');

/// Mengisi ruang longgar satu baris dengan memanjangkan huruf: bentuk lebar bawaan hurufnya dulu, lalu kasyidah. Sisanya jarak antarkata.
void _ratakan(_Baris b, double w) {
  final fs = b.ukuran, longgar = (w * 20 / fs) - b.isi - (b.butir.length - 1) * 20 * .4; // pada huruf 20
  var sisa = longgar;
  if (sisa < 7) return;

  bool pakai(_Butir x) {
    final tambah = _lebarTampil(x.teks, true) + x.rongga - x.lebar;
    if (tambah < 4 || tambah > sisa) return false;
    x
      ..luas = true
      ..ukur();
    sisa -= tambah;
    return true;
  }

  // ekor panjang paling banyak satu, diutamakan sebelum nomor ayat
  final kata = [for (final x in b.butir) if (x.i >= 0) x];
  final ekor = [for (final (n, x) in b.butir.indexed) if (x.i >= 0 && _ekor.hasMatch(x.teks)) (x: x, utama: n + 1 < b.butir.length && b.butir[n + 1].i < 0)];
  for (final e in ekor.where((e) => e.utama).followedBy(longgar > 60 ? ekor.where((e) => !e.utama) : const [])) {
    if (pakai(e.x)) break;
  }
  var kaf = 0;
  for (final x in kata) {
    if (kaf < 2 && !x.luas && !_berekor.hasMatch(x.teks) && _kaf.hasMatch(x.teks) && pakai(x)) kaf++;
  }

  final cal = [
    for (final x in kata)
      if (!x.luas)
        if (titikKasyidah(x.teks) case final t?) (x: x, j: t.j, n: t.n),
  ]..sort((a, c) => a.n != c.n ? c.n - a.n : c.x.teks.length - a.x.teks.length);
  // satu tarikan per kata dulu supaya merata, baru diperpanjang
  for (final batas in const [1, 2, 3]) {
    for (final c in cal) {
      if (sisa < 4) return;
      if (c.n < 3 && batas > 1) continue;
      final x = c.x, lama = x.lebar, n = x.tarik;
      x
        ..sisip = c.j
        ..tarik = batas
        ..ukur();
      if (x.lebar - lama > sisa) {
        x
          ..tarik = n
          ..ukur();
      } else {
        sisa -= x.lebar - lama;
      }
    }
  }
}

/// Untuk uji tabrakan: letak setiap kata halaman [p] (kanan ke kiri dari tepi kanan).
@visibleForTesting
List<Map<String, Object>> letakKata(int p, double lebar, double tinggi) {
  final t = _hitung(p, lebar, tinggi);
  return [
    for (final (n, b) in t.baris.indexed)
      if (b is _Baris)
        {
          'n': n,
          'fs': b.ukuran,
          'tb': t.tinggi,
          'k': () {
            final isi = b.isi * b.ukuran / 20, sela = b.tengah || b.butir.length < 2 ? b.ukuran * b.sela : (lebar - isi) / (b.butir.length - 1);
            var x = b.tengah ? (lebar - isi - sela * (b.butir.length - 1)) / 2 : 0.0;
            return [
              for (final y in b.butir)
                ...() {
                  final (kata, tanda) = _pecahWaqaf(y.tampil);
                  final o = <List<Object>>[[x, b.lebar(y), y.i < 0 ? '' : kata, y.luas ? 1 : 0]];
                  var pena = x + _lebarKata(kata, y.luas) * b.ukuran / 20 + (_ujungTinggi.hasMatch(kata) ? .2 * b.ukuran : 0);
                  for (final z in _pisahWaqaf(tanda)) {
                    pena += _maju(z) * b.ukuran;
                    o.add([pena, 0, z, 2]);
                    if (z.codeUnitAt(0) == 0x6d5) pena += 587 / 2048 * _ukWaqaf * b.ukuran;
                  }
                  x += b.lebar(y) + sela;
                  return o;
                }(),
            ];
          }(),
        },
  ];
}

class HalamanMushaf extends StatelessWidget {
  const HalamanMushaf(this.p, {super.key, required this.w, required this.ketuk});
  final int p;
  final WarnaQuran w;
  final void Function(Ayat) ketuk;

  static List<Potong> _geserWaqaf(List<Potong> l, _Butir b) {
    if (b.buang == 0 && b.waqaf.isEmpty) return l;
    var buang = b.buang;
    return [
      for (final x in l)
        () {
          final n = math.min(buang, x.t.length);
          buang -= n;
          return (t: x.t.substring(n), k: x.k);
        }(),
      if (b.waqaf.isNotEmpty) (t: b.waqaf, k: ''),
    ];
  }

  static List<InlineSpan> _potong(_Butir b, WarnaQuran w, double ukuran) {
    final potong = AturQuran.tajwid ? _geserWaqaf(Quran.tajwid(b.s, b.a)[b.i], b) : <Potong>[(t: b.teks, k: '')];
    if (b.tarik == 0) return rentangAyat(potong, w.tajwid, ukuran);
    final hasil = <Potong>[];
    var pos = 0;
    for (final x in potong) {
      final akhir = pos + x.t.length;
      hasil.add(b.sisip > pos && b.sisip <= akhir ? (t: x.t.substring(0, b.sisip - pos) + _tatwil * b.tarik + x.t.substring(b.sisip - pos), k: x.k) : x);
      pos = akhir;
    }
    return rentangAyat(hasil, w.tajwid, ukuran);
  }

  // latar ayat yang sedang dibaca: satu bidang per baris, dari kata pertama sampai nomor ayatnya; huruf dan warna tajwidnya tetap
  static (double kanan, double lebar)? _bidang(_Baris b, double lebar, StatusMurottal m) {
    final n = b.butir.length, isi = b.butir.fold(0.0, (x, c) => x + b.lebar(c));
    final sela = b.tengah ? b.ukuran * b.sela : n > 1 ? (lebar - isi) / (n - 1) : 0.0;
    var x = b.tengah ? (lebar - isi - sela * (n - 1)) / 2 : 0.0;
    double? awal;
    var akhir = 0.0;
    for (final c in b.butir) {
      if (_disorot(m, c)) {
        awal ??= x;
        akhir = x + b.lebar(c);
      }
      x += b.lebar(c) + sela;
    }
    return awal == null ? null : (awal - 4, akhir - awal + 8);
  }

  Widget _barisTeks(_Baris b, double tinggi, double lebar, StatusMurottal m) {
    final s = _bidang(b, lebar, m), baris = _isiBaris(b, tinggi);
    if (s == null) return baris;
    return Stack(clipBehavior: Clip.none, children: [
      Positioned(right: s.$1, width: s.$2, top: tinggi * .05, bottom: tinggi * .05, child: DecoratedBox(decoration: BoxDecoration(color: w.sorotDasar, borderRadius: BorderRadius.circular(9)))),
      baris,
    ]);
  }

  Widget _isiBaris(_Baris b, double tinggi) => SizedBox(
        height: tinggi,
        child: Row(
          textDirection: TextDirection.rtl,
          mainAxisAlignment: b.tengah ? MainAxisAlignment.center : MainAxisAlignment.spaceBetween,
          children: [
            for (final (n, x) in b.butir.indexed) ...[
              if (b.tengah && n > 0) SizedBox(width: b.ukuran * b.sela),
              if (x.i < 0)
                SizedBox(width: b.lebar(x), child: AkhirAyat(x.a, ukuran: b.lebar(x) / AkhirAyat.lebar(1), w: w))
              else
                // lebarnya sudah dihitung; dibagi rata oleh Row membuat kata yang panjang menindih tetangganya
                SizedBox(
                  width: b.lebar(x),
                  child: OverflowBox(
                    maxWidth: double.infinity,
                    alignment: Alignment.centerRight,
                    child: GestureDetector(
                      behavior: HitTestBehavior.opaque,
                      onTap: () => ketuk((x.s, x.a)),
                      child: Transform.scale(scaleY: _tinggiHuruf, child: Text.rich(
                        TextSpan(children: _potong(x, w, b.ukuran)),
                        textDirection: TextDirection.rtl,
                        textScaler: TextScaler.noScaling,
                        maxLines: 1,
                        softWrap: false,
                        overflow: TextOverflow.visible,
                        style: _huruf.copyWith(fontSize: b.ukuran, fontFeatures: x.luas ? _fiturLebar : null, color: w.tinta, shadows: _tebal(w.tinta)),
                      )),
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
          final tinggi = k.maxHeight - 34, lebar = math.min(k.maxWidth - 24, math.max(480.0, math.min(tinggi * .6, 900.0)));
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
                      final _Baris x => _barisTeks(x, t.tinggi, lebar, m),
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
  Widget build(BuildContext context) => ListView(padding: EdgeInsets.fromLTRB(16, 12, 16, 20 + ruangBawah(context)), children: [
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
