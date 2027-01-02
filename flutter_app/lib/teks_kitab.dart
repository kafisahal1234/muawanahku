// Teks Arab kitab per kata: matan dalam kurung tebal, judul di dalam paragraf, stabilo per kata, serta lapisan coretan pena.
import 'package:flutter/gestures.dart';
import 'package:flutter/rendering.dart';

import 'maktabah.dart';
import 'kembali.dart';
import 'material.dart';
import 'quran.dart' show WarnaQuran;

const warnaStabilo = [('Kuning', Color(0xFFFFE073)), ('Hijau', Color(0xFFB4E7A8)), ('Merah muda', Color(0xFFF9B5CF)), ('Biru', Color(0xFFA8D7FF)), ('Oranye', Color(0xFFFFC47E))];
const warnaPena = [('Hitam', Color(0xFF16181D)), ('Merah', Color(0xFFE03A3A)), ('Biru', Color(0xFF2F6BDE)), ('Hijau', Color(0xFF24974A)), ('Ungu', Color(0xFF8A4CD6)), ('Oranye', Color(0xFFF08A1C))];
const tebalPena = [('Tipis', 2.0), ('Sedang', 4.0), ('Tebal', 7.0)];

final _spasi = RegExp(r'\s+');
List<String> kataArab(String t) => [for (final x in t.split(_spasi)) if (x.isNotEmpty) x];
int _buka(String t) => RegExp('[(﴿]').allMatches(t).length;
int _tutup(String t) => RegExp('[)﴾]').allMatches(t).length;

/// Sepotong teks yang ditulis bersama: kata pertama bernomor [mulai], judul atau bukan, dan kedalaman kurung di awalnya.
class PotongArab {
  PotongArab(this.kata, this.mulai, this.dalam, {this.judul = false});
  final List<String> kata;
  final int mulai, dalam;
  final bool judul;

  /// Memecah satu teks menurut judul di dalamnya.
  static List<PotongArab> dari(String teks, {int mulai = 0, int dalam = 0, (int, int)? judul}) {
    final k = kataArab(teks);
    if (judul == null || judul.$1 >= k.length) return [PotongArab(k, mulai, dalam)];
    final a = judul.$1, b = (a + judul.$2).clamp(a, k.length), l = <PotongArab>[];
    var d = dalam;
    for (final (x, y, j) in [(0, a, false), (a, b, true), (b, k.length, false)]) {
      if (x >= y) continue;
      final p = k.sublist(x, y);
      l.add(PotongArab(p, mulai + x, d, judul: j));
      final t = p.join(' ');
      d = (d + _buka(t) - _tutup(t)).clamp(0, 9);
    }
    return l;
  }
}

int sisaKurung(String t, int dalam) => (dalam + _buka(t) - _tutup(t)).clamp(0, 9);

class TeksKitab extends StatefulWidget {
  const TeksKitab({super.key, required this.isi, required this.w, required this.ukuran, this.harakat = true, this.stabilo = const {}, this.rujuk, this.rata = TextAlign.justify, this.geser, this.hapus, this.warnaGeser = 0, this.tebal = false});
  final PotongArab isi;
  final WarnaQuran w;
  final double ukuran;
  final bool harakat;

  /// Matan yang ditulis tersendiri: ditebalkan seluruhnya.
  final bool tebal;
  final Map<int, int> stabilo;

  /// Kata yang sedang ditunjuk dari hasil cari atau rujukan.
  final (int, int)? rujuk;
  final TextAlign rata;

  /// Mode stabilo: dipanggil saat jari diangkat (kata pertama dan terakhir). Null = teks biasa.
  final void Function(int a, int b)? geser;
  final ValueChanged<int>? hapus;
  final int warnaGeser;

  @override
  State<TeksKitab> createState() => _TeksKitabState();
}

class _TeksKitabState extends State<TeksKitab> {
  final _kunci = GlobalKey();
  var _awal = <int>[];
  int? a, b;

  int? _kataDi(Offset p) {
    final r = _kunci.currentContext?.findRenderObject();
    if (r is! RenderParagraph || _awal.isEmpty) return null;
    final o = r.getPositionForOffset(p).offset;
    var i = 0;
    while (i + 1 < _awal.length && _awal[i + 1] <= o) {
      i++;
    }
    return widget.isi.mulai + i;
  }

  TextSpan _susun() {
    final w = widget.w, isi = widget.isi, l = <InlineSpan>[], buf = StringBuffer();
    var dalam = isi.dalam, n = 0;
    (bool, int)? gaya;
    _awal = [];
    void tuang() {
      if (buf.isEmpty || gaya == null) return;
      final (tebal, c) = gaya;
      l.add(TextSpan(
        text: buf.toString(),
        style: TextStyle(
          fontWeight: tebal || isi.judul ? FontWeight.w700 : null,
          color: c >= 0 || c == -2 ? const Color(0xFF16181D) : isi.judul || tebal ? w.sorot : null,
          backgroundColor: c >= 0 ? warnaStabilo[c % warnaStabilo.length].$2 : c == -2 ? const Color(0xFFFFD43B) : null,
        ),
      ));
      buf.clear();
    }

    final x = a, y = b, p1 = x == null || y == null ? 1 << 30 : (x < y ? x : y), p2 = x == null || y == null ? -1 : (x < y ? y : x), r = widget.rujuk;
    for (final (i, k0) in isi.kata.indexed) {
      final k = widget.harakat ? k0 : tanpaHarakat(k0), no = isi.mulai + i;
      final tebal = widget.tebal || dalam > 0 || _buka(k0) > 0;
      dalam = (dalam + _buka(k0) - _tutup(k0)).clamp(0, 9);
      final c = no >= p1 && no <= p2 ? widget.warnaGeser : widget.stabilo[no] ?? (r != null && no >= r.$1 && no <= r.$2 ? -2 : -1);
      if (gaya != (tebal, c)) {
        // jarak antarkata ikut warna sebelumnya hanya bila keduanya sama
        tuang();
        gaya = (tebal, c);
      }
      _awal.add(n);
      final t = i < isi.kata.length - 1 ? '$k ' : k;
      buf.write(t);
      n += t.length;
    }
    tuang();
    return TextSpan(children: l, style: TextStyle(fontFamily: AturKitab.fontArab, fontFamilyFallback: const ['LPMQ', 'Naskh'], fontSize: isi.judul ? widget.ukuran * 1.08 : widget.ukuran, height: 1.95, color: w.tinta));
  }

  @override
  Widget build(BuildContext context) {
    final teks = RichText(key: _kunci, text: _susun(), textDirection: TextDirection.rtl, textAlign: widget.isi.judul ? TextAlign.center : widget.rata, textScaler: TextScaler.noScaling);
    if (widget.geser == null && widget.hapus == null) return Semantics(container: true, child: teks);
    return RawGestureDetector(
      behavior: HitTestBehavior.opaque,
      gestures: {
        PanGestureRecognizer: GestureRecognizerFactoryWithHandlers<PanGestureRecognizer>(
          PanGestureRecognizer.new,
          (g) => g
            ..dragStartBehavior = DragStartBehavior.down
            ..onDown = (d) {
              final k = _kataDi(d.localPosition);
              if (k == null) return;
              if (widget.hapus case final f?) return f(k);
              setState(() => a = b = k);
            }
            ..onUpdate = (d) {
              final k = _kataDi(d.localPosition);
              if (a != null && k != null && k != b) setState(() => b = k);
            }
            ..onEnd = ((_) => _selesai())
            ..onCancel = _selesai,
        ),
      },
      child: teks,
    );
  }

  void _selesai() {
    final x = a, y = b;
    if (x == null || y == null) return;
    setState(() => a = b = null);
    widget.geser?.call(x, y);
  }
}

/// Coretan pena di atas satu halaman; ikut membesar bila lebar halamannya berbeda dari saat digambar.
class GambarPena extends CustomPainter {
  GambarPena(this.garis, this.kini, this.gelap);
  final List<Garis> garis;
  final Garis? kini;
  final bool gelap;

  @override
  void paint(Canvas canvas, Size size) {
    for (final g in [...garis, if (kini != null) kini!]) {
      if (g.titik.isEmpty) continue;
      final s = g.lebar > 0 ? size.width / g.lebar : 1.0, p = [for (final (x, y) in g.titik) Offset(x * s, y * s)];
      final cat = Paint()
        ..color = gelap && g.c == 0 ? const Color(0xFFEDEDED) : warnaPena[g.c.clamp(0, warnaPena.length - 1)].$2
        ..strokeWidth = g.w * s
        ..style = PaintingStyle.stroke
        ..strokeCap = StrokeCap.round
        ..strokeJoin = StrokeJoin.round;
      if (p.length < 3) {
        canvas.drawLine(p.first, p.length == 1 ? p.first.translate(.1, .1) : p.last, cat);
        continue;
      }
      final j = Path()..moveTo(p.first.dx, p.first.dy);
      for (var i = 1; i < p.length - 1; i++) {
        final m = (p[i] + p[i + 1]) / 2;
        j.quadraticBezierTo(p[i].dx, p[i].dy, m.dx, m.dy);
      }
      canvas.drawPath(j..lineTo(p.last.dx, p.last.dy), cat);
    }
  }

  @override
  bool shouldRepaint(GambarPena lama) => lama.kini != kini || lama.garis != garis || lama.gelap != gelap;
}

/// Lapisan yang menerima coretan jari di atas halaman.
class LapisPena extends StatefulWidget {
  const LapisPena({super.key, required this.garis, required this.gelap, required this.warna, required this.tebal, this.simpan, this.hapus});
  final List<Garis> garis;
  final bool gelap;
  final int warna;
  final double tebal;
  final ValueChanged<Garis>? simpan;
  final ValueChanged<int>? hapus;

  @override
  State<LapisPena> createState() => _LapisPenaState();
}

class _LapisPenaState extends State<LapisPena> {
  Garis? kini;

  void _hapus(Offset p, double lebar) {
    for (final (i, g) in widget.garis.indexed) {
      final s = g.lebar > 0 ? lebar / g.lebar : 1.0, r = g.w * s / 2 + 12;
      if (g.titik.any((q) => (Offset(q.$1 * s, q.$2 * s) - p).distance < r)) return widget.hapus!(i);
    }
  }

  @override
  Widget build(BuildContext context) => LayoutBuilder(
        builder: (context, k) {
          final lebar = k.maxWidth, gambar = CustomPaint(size: Size.infinite, painter: GambarPena(widget.garis, kini, widget.gelap));
          if (widget.simpan == null && widget.hapus == null) return IgnorePointer(child: gambar);
          void tambah(Offset p) => widget.hapus != null
              ? _hapus(p, lebar)
              : setState(() => kini = (c: widget.warna, w: widget.tebal, lebar: lebar, titik: [...?kini?.titik, (p.dx, p.dy)]));
          return TanpaGeserKembali(child: GestureDetector(
            key: const Key('lapis-pena'),
            behavior: HitTestBehavior.opaque,
            dragStartBehavior: DragStartBehavior.down,
            onPanStart: (d) => tambah(d.localPosition),
            onPanUpdate: (d) {
              final t = kini?.titik.lastOrNull;
              if (t == null || (Offset(t.$1, t.$2) - d.localPosition).distance > 1.5) tambah(d.localPosition);
            },
            onPanEnd: (_) {
              final g = kini;
              setState(() => kini = null);
              if (g != null) widget.simpan?.call(g);
            },
            child: gambar,
          ));
        },
      );
}
