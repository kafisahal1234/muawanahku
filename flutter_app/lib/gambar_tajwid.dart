// Gambar tempat keluar huruf: penampang kepala, titik makhraj, dan bentuk bibir. Bentuknya sama dengan web, digambar langsung di layar.
import 'dart:math' as math;

import 'package:flutter/material.dart';

import 'belajar_tajwid.dart';
import 'layar_fiqih.dart' show wadahFiqih;
import 'quran.dart' show WarnaQuran;
import 'tema.dart' show gerak;

const kreditPenampang = 'Gambar penampang: "VocalTract withNumbers", Wikimedia Commons (CC BY 3.0), diwarnai ulang.';
const gayaArab = TextStyle(fontFamily: 'LPMQ', fontFamilyFallback: ['Naskh']);

Path _jalur(List<List<Offset>> l) {
  final p = Path();
  for (final x in l) {
    p.addPolygon(x, true);
  }
  return p;
}

const _depan = {'lam', 'ra', 'nun', 'tha', 'shad', 'tsa', 'fa', 'bibir'};

class _LukisKepala extends CustomPainter {
  _LukisKepala({required this.gelap, this.aktif = '', this.sub = '', this.titik = '', this.semua = const [], required this.denyut}) : super(repaint: denyut);
  final bool gelap;
  final String aktif, sub, titik;
  final List<String> semua;
  final Animation<double> denyut;
  static Rect bingkai(String titik) => _depan.contains(titik) ? const Rect.fromLTWH(32, 186, 90, 80) : const Rect.fromLTWH(14, 130, 196, 214);

  @override
  void paint(Canvas c, Size s) {
    final b = bingkai(titik), k = math.min(s.width / b.width, s.height / b.height);
    c.save();
    c.clipRect(Offset.zero & s);
    c.translate((s.width - b.width * k) / 2 - b.left * k, (s.height - b.height * k) / 2 - b.top * k);
    c.scale(k);
    final garis = Paint()
      ..style = PaintingStyle.stroke
      ..strokeJoin = StrokeJoin.round
      ..strokeWidth = 1
      ..color = gelap ? const Color(0xFFC9A98A) : const Color(0xFF6E5444);
    for (final (n, t, g) in const [('kepala', 0xFFF3DCCB, 0xFF4A3A31), ('atas', 0xFFF3DCCB, 0xFF4A3A31), ('bawah', 0xFFEFCFBE, 0xFF56423A), ('laring', 0xFFE8D4C2, 0xFF4F3F35)]) {
      final p = _jalur(Tajwid.dasar[n]!);
      c.drawPath(p, Paint()..color = Color(gelap ? g : t));
      c.drawPath(p, garis);
    }
    c.drawPath(_jalur(Tajwid.dasar['pita']!), Paint()..color = garis.color);
    void daerah(String z, Color w, double isi, double tepi, double tebal) {
      final p = _jalur(Tajwid.zona[z]!);
      c.drawPath(p, Paint()..color = w.withValues(alpha: isi));
      c.drawPath(
          p,
          Paint()
            ..style = PaintingStyle.stroke
            ..strokeWidth = tebal
            ..color = w.withValues(alpha: tepi));
    }

    final d = denyut.value;
    if (titik.isEmpty) {
      for (final z in const ['jauf', 'khaisyum', 'halq', 'lisan', 'syafatain']) {
        final w = Tajwid.warnaMakhraj[z]!, on = z == aktif;
        daerah(z, w, on ? .62 - .22 * d : z == 'jauf' ? .06 : .1, on ? 1 : z == 'jauf' ? .2 : .35, on ? 1.1 : .6);
      }
      if (sub.isNotEmpty) {
        c.drawPath(_jalur(Tajwid.zona[sub]!), Paint()..color = Tajwid.warnaMakhraj['halq']!);
        c.drawPath(
            _jalur(Tajwid.zona[sub]!),
            Paint()
              ..style = PaintingStyle.stroke
              ..strokeWidth = 1.2
              ..color = Colors.white);
      }
      c.restore();
      return;
    }
    final t = Tajwid.titik[titik]!, w = Tajwid.warnaMakhraj[t.makhraj]!, depan = _depan.contains(titik), r = depan ? 2.3 : 3.8, fs = depan ? 5.2 : 9.0, p = t.letak;
    if (t.zona.isNotEmpty) daerah(t.zona, w, .42 - .14 * d, 1, .8);
    if (t.dengung && t.zona != 'khaisyum') daerah('khaisyum', const Color(0xFF8A5CC2), .3 - .1 * d, 1, .8);
    for (final x in semua) {
      if (x == titik || _depan.contains(x) != depan || Tajwid.titik[x] == null) continue;
      c.drawCircle(Tajwid.titik[x]!.letak, r * .62, Paint()..color = Colors.white);
      c.drawCircle(
          Tajwid.titik[x]!.letak,
          r * .62,
          Paint()
            ..style = PaintingStyle.stroke
            ..strokeWidth = .5
            ..color = const Color(0xFF9AA9A2));
    }
    if (Tajwid.lidah[t.lidah] case final a?) {
      final q = Offset((a.dx + p.dx) / 2 + (depan ? 3 : 6), (a.dy + p.dy) / 2 + (depan ? 1 : 4)), z = p.translate(0, r * .9), garisPanah = Paint()
        ..color = w
        ..strokeWidth = depan ? .7 : 1.3
        ..strokeCap = StrokeCap.round;
      Offset di(double x) => a * (1 - x) * (1 - x) + q * 2 * x * (1 - x) + z * x * x;
      // garis putus yang bergerak dari bagian lidah ke tempat sentuhnya
      for (var i = 0.0; i < 1; i += .16) {
        final x = (i + d * .16) % 1;
        c.drawLine(di(x), di(math.min(1, x + .08)), garisPanah);
      }
      c.drawCircle(a, r * .55, Paint()..color = w.withValues(alpha: .55));
    }
    c.drawCircle(p, r * (1.4 + .9 * d), Paint()..color = w.withValues(alpha: .4 * (1 - d)));
    c.drawCircle(p, r, Paint()..color = w);
    c.drawCircle(
        p,
        r,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = .7
          ..color = Colors.white);
    // label huruf di ruang kosong, dihubungkan garis tipis ke titiknya
    final tp = TextPainter(text: TextSpan(text: t.ar, style: gayaArab.copyWith(fontSize: fs * 1.25, height: 1.3, color: Colors.white)), textDirection: TextDirection.rtl)..layout();
    final di = depan ? const Offset(88, 204) : Tajwid.labelTitik[titik] ?? p.translate(-30, -30), kotak = Rect.fromLTWH(di.dx, di.dy, tp.width + fs * .9, tp.height + fs * .2);
    c.drawLine(
        kotak.center,
        p,
        Paint()
          ..color = w
          ..strokeWidth = depan ? .5 : .9);
    c.drawRRect(RRect.fromRectAndRadius(kotak, Radius.circular(fs * .4)), Paint()..color = w);
    tp.paint(c, Offset(kotak.center.dx - tp.width / 2, kotak.center.dy - tp.height / 2));
    c.restore();
  }

  @override
  bool shouldRepaint(_LukisKepala l) => l.gelap != gelap || l.aktif != aktif || l.sub != sub || l.titik != titik;
}

/// Penampang kepala. Tanpa [titik]: lima daerah makhraj yang bisa diketuk. Dengan [titik]: letak satu huruf.
class PenampangKepala extends StatefulWidget {
  const PenampangKepala({super.key, this.aktif = '', this.sub = '', this.titik = '', this.semua = const [], this.pilih, required this.label});
  final String aktif, sub, titik, label;
  final List<String> semua;
  final ValueChanged<String>? pilih;
  @override
  State<PenampangKepala> createState() => _PenampangKepalaState();
}

class _PenampangKepalaState extends State<PenampangKepala> with SingleTickerProviderStateMixin {
  late final c = AnimationController(vsync: this, duration: const Duration(milliseconds: 1500));

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    gerak(context, 1) == Duration.zero ? c.stop() : c.repeat(reverse: widget.titik.isEmpty);
  }

  @override
  void dispose() {
    c.dispose();
    super.dispose();
  }

  void _ketuk(Offset o, Size s) {
    final b = _LukisKepala.bingkai(widget.titik), k = math.min(s.width / b.width, s.height / b.height), p = Offset((o.dx - (s.width - b.width * k) / 2) / k + b.left, (o.dy - (s.height - b.height * k) / 2) / k + b.top);
    if (widget.titik.isNotEmpty) {
      final x = widget.semua.where((x) => Tajwid.titik[x] != null).toList()..sort((x, y) => (Tajwid.titik[x]!.letak - p).distance.compareTo((Tajwid.titik[y]!.letak - p).distance));
      if (x.isNotEmpty && (Tajwid.titik[x.first]!.letak - p).distance * k < 26) widget.pilih?.call(x.first);
      return;
    }
    for (final z in const ['syafatain', 'lisan', 'halq', 'khaisyum', 'jauf']) {
      if (_jalur(Tajwid.zona[z]!).contains(p)) return widget.pilih?.call(z);
    }
  }

  @override
  Widget build(BuildContext context) => LayoutBuilder(
        builder: (context, b) {
          final s = b.biggest;
          return Semantics(
            image: true,
            label: widget.label,
            child: GestureDetector(
              onTapUp: widget.pilih == null ? null : (d) => _ketuk(d.localPosition, s),
              child: RepaintBoundary(child: CustomPaint(size: s, painter: _LukisKepala(gelap: Theme.of(context).brightness == Brightness.dark, aktif: widget.aktif, sub: widget.sub, titik: widget.titik, semua: widget.semua, denyut: c))),
            ),
          );
        },
      );
}

class _LukisBibir extends CustomPainter {
  const _LukisBibir(this.b);
  final BentukBibir b;

  @override
  void paint(Canvas c, Size s) {
    final k = s.width / 136;
    c.scale(k);
    c.translate(-12, -10);
    c.clipRRect(RRect.fromRectAndRadius(const Rect.fromLTWH(12, 10, 136, 86), const Radius.circular(10)));
    c.drawRect(const Rect.fromLTWH(12, 10, 136, 86), Paint()..color = const Color(0xFFFBF3EC));
    const cx = 80.0, cy = 52.0, l = 54.0;
    final w = b.w, h = b.h, tb = b.bulat ? 13.0 : 10.0;
    c.drawPath(
        Path()
          ..moveTo(16, 52)
          ..quadraticBezierTo(16, 14, 80, 13)
          ..quadraticBezierTo(144, 14, 144, 52)
          ..quadraticBezierTo(144, 92, 80, 94)
          ..quadraticBezierTo(16, 92, 16, 52),
        Paint()..color = const Color(0xFFF1D3BC));
    void gigi(double y, double t) {
      for (var i = 0; i < 8; i++) {
        final r = RRect.fromRectAndRadius(Rect.fromLTWH(cx - 28 + i * 7, y, 7, t), const Radius.circular(1.6));
        c.drawRRect(r, Paint()..color = Colors.white);
        c.drawRRect(
            r,
            Paint()
              ..style = PaintingStyle.stroke
              ..strokeWidth = .6
              ..color = const Color(0xFFD9D2CC));
      }
    }

    void lidah(double y, double rx, double ry, [int w = 0xFFE07A82]) => c.drawOval(Rect.fromCenter(center: Offset(cx, y), width: rx * 2, height: ry * 2), Paint()..color = Color(w));
    if (h > 0) {
      final buka = Path()
        ..moveTo(cx - w, cy)
        ..quadraticBezierTo(cx, cy - 2 * h, cx + w, cy)
        ..quadraticBezierTo(cx, cy + 2 * h, cx - w, cy);
      c.drawPath(buka, Paint()..color = const Color(0xFF5C1F25));
      c.save();
      c.clipPath(buka);
      if (b.lidah) lidah(cy + h * 1.15, w * .78, h * .75);
      if (b.lidahKeluar) lidah(cy + 1, 13, 4.5);
      if (b.gigiAtas) gigi(cy - 2 * h - 2, b.celah ? 2 * h - 2 : h + 2);
      if (b.gigiBawah) gigi(b.celah ? cy + 1.6 : cy + h - 1, 2 * h);
      if (b.lidahKeluar) lidah(cy + .5, 10, 3, 0xFFEA8F96);
      c.restore();
    }
    final hd = h > 0 ? 2 * h : 3.0;
    final atas = Path(), bawah = Path();
    if (b.bulat) {
      atas
        ..moveTo(cx - w - tb, cy)
        ..quadraticBezierTo(cx - w - tb, cy - h - tb - 4, cx, cy - h - tb - 3)
        ..quadraticBezierTo(cx + w + tb, cy - h - tb - 4, cx + w + tb, cy);
      bawah
        ..moveTo(cx + w + tb, cy)
        ..quadraticBezierTo(cx + w + tb, cy + h + tb + 5, cx, cy + h + tb + 4)
        ..quadraticBezierTo(cx - w - tb, cy + h + tb + 5, cx - w - tb, cy);
    } else {
      atas
        ..moveTo(cx - l, cy + 1)
        ..quadraticBezierTo(cx - l * .55, cy - 15 - h, cx - 8, cy - 13 - h)
        ..quadraticBezierTo(cx, cy - 10 - h, cx + 8, cy - 13 - h)
        ..quadraticBezierTo(cx + l * .55, cy - 15 - h, cx + l, cy + 1);
      bawah
        ..moveTo(cx + l, cy + 1)
        ..quadraticBezierTo(cx + l * .5, cy + 20 + h, cx, cy + 19 + h)
        ..quadraticBezierTo(cx - l * .5, cy + 20 + h, cx - l, cy + 1);
    }
    atas
      ..lineTo(cx + w, cy)
      ..quadraticBezierTo(cx, cy - hd, cx - w, cy)
      ..close();
    bawah
      ..lineTo(cx - w, cy)
      ..quadraticBezierTo(cx, cy + hd, cx + w, cy)
      ..close();
    final tepi = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = .8
      ..strokeJoin = StrokeJoin.round
      ..color = const Color(0xFF9E3B43);
    c.drawPath(atas, Paint()..color = Color(b.ringan ? 0xFFD06C73 : 0xFFC9575F));
    c.drawPath(atas, tepi);
    c.drawPath(bawah, Paint()..color = Color(b.ringan ? 0xFFD06C73 : 0xFFD2646C));
    c.drawPath(bawah, tepi);
    final garis = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.4
      ..strokeCap = StrokeCap.round
      ..color = const Color(0xFF7E2B33);
    if (b.gigiBibir) {
      gigi(cy - 7, 10);
      c.drawPath(
          Path()
            ..moveTo(cx - 30, cy + 3)
            ..quadraticBezierTo(cx, cy + 6, cx + 30, cy + 3),
          garis);
    }
    if (h == 0) {
      c.drawPath(
          Path()
            ..moveTo(cx - w, cy)
            ..quadraticBezierTo(cx, cy + (b.ringan ? 1.5 : .5), cx + w, cy),
          garis);
    }
    if (b.celah) {
      for (final (y, p) in const [(48.0, 10.0), (53.0, 13.0), (58.0, 9.0)]) {
        c.drawLine(
            Offset(128, y),
            Offset(128 + p, y),
            Paint()
              ..strokeWidth = 1.6
              ..strokeCap = StrokeCap.round
              ..color = const Color(0xFF4C8FB8));
      }
    }
  }

  @override
  bool shouldRepaint(_LukisBibir l) => l.b != b;
}

class GambarBibir extends StatelessWidget {
  const GambarBibir(this.jenis, this.label, {super.key, required this.w});
  final String jenis, label;
  final WarnaQuran w;
  @override
  Widget build(BuildContext context) {
    final b = Tajwid.bentuk[jenis] ?? Tajwid.bentuk['buka']!;
    return Semantics(
      image: true,
      label: b.nama,
      child: ExcludeSemantics(
        child: Column(children: [
          AspectRatio(aspectRatio: 136 / 86, child: CustomPaint(painter: _LukisBibir(b))),
          const SizedBox(height: 4),
          Text(label, textDirection: TextDirection.rtl, textAlign: TextAlign.center, textScaler: TextScaler.noScaling, style: gayaArab.copyWith(fontSize: 21, height: 1.5, color: w.tinta)),
          Text(b.nama, textAlign: TextAlign.center, style: TextStyle(fontSize: 12, height: 1.3, color: w.redup)),
        ]),
      ),
    );
  }
}

/// Kartu "Posisi mulut dan lidah": pilih huruf, lihat letaknya, bentuk bibirnya, dan cara melatihnya.
class PosisiMulut extends StatefulWidget {
  const PosisiMulut({super.key, required this.titik, required this.w, this.bibir = const [], this.cat = '', this.judul = 'Posisi mulut & lidah'});
  final List<String> titik;
  final List<(String, String)> bibir;
  final String cat, judul;
  final WarnaQuran w;
  @override
  State<PosisiMulut> createState() => _PosisiMulutState();
}

class _PosisiMulutState extends State<PosisiMulut> {
  late String k = widget.titik.first;

  @override
  Widget build(BuildContext context) {
    if (!widget.titik.contains(k)) k = widget.titik.first;
    final t = Tajwid.titik[k], w = widget.w;
    if (t == null) return const SizedBox.shrink();
    final dasar = Tajwid.warnaMakhraj[t.makhraj]!, c = w.gelap ? Color.lerp(dasar, Colors.white, .35)! : dasar;
    final bibir = widget.bibir.isNotEmpty ? widget.bibir : t.depanLain.isNotEmpty ? t.depanLain : [if (t.bibir.isNotEmpty) (t.bibir, t.ar)];
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      Text(widget.judul, style: TextStyle(fontSize: 15.5, fontWeight: FontWeight.w700, color: w.tinta)),
      const SizedBox(height: 8),
      if (widget.titik.length > 1)
        Directionality(
          textDirection: TextDirection.rtl,
          child: Wrap(spacing: 8, runSpacing: 4, children: [
            for (final x in widget.titik)
              if (Tajwid.titik[x] case final y?) ChoiceChip(showCheckmark: false, selected: x == k, onSelected: (_) => setState(() => k = x), label: Text(y.ar, textScaler: TextScaler.noScaling, style: gayaArab.copyWith(fontSize: 19, height: 1.4))),
          ]),
        ),
      const SizedBox(height: 8),
      Center(child: ConstrainedBox(constraints: const BoxConstraints(maxWidth: 340), child: AspectRatio(aspectRatio: 1.12, child: PenampangKepala(titik: k, semua: widget.titik, pilih: (x) => setState(() => k = x), label: 'Letak ${t.nama}')))),
      const SizedBox(height: 10),
      Text.rich(TextSpan(children: [TextSpan(text: '${t.nama}  '), TextSpan(text: t.ar, style: gayaArab.copyWith(fontSize: 22, fontWeight: FontWeight.w400))]), style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: c)),
      const SizedBox(height: 6),
      wadahFiqih(w, [
        for (final (j, x) in [('Yang bekerja', t.gerak), ('Bertemu dengan', t.sentuh), ('Caranya', t.cara)])
          Padding(padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10), child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [Text(j, style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: c)), Text(x, style: TextStyle(fontSize: 14.5, height: 1.5, color: w.tinta))])),
      ]),
      const SizedBox(height: 10),
      Text(t.ket, style: TextStyle(fontSize: 14.5, height: 1.6, color: w.tinta)),
      if (widget.cat.isNotEmpty) Container(margin: const EdgeInsets.only(top: 10), padding: const EdgeInsets.all(12), decoration: BoxDecoration(color: WarnaQuran.emas.withValues(alpha: .15), borderRadius: BorderRadius.circular(12)), child: Text(widget.cat, style: TextStyle(fontSize: 14, height: 1.5, color: w.tinta))),
      if (bibir.isNotEmpty)
        Padding(
          padding: const EdgeInsets.only(top: 14),
          child: Row(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [for (final (j, l) in bibir) Flexible(child: ConstrainedBox(constraints: const BoxConstraints(maxWidth: 210), child: Padding(padding: const EdgeInsets.symmetric(horizontal: 4), child: GambarBibir(j, l, w: w))))]),
        ),
      if (t.langkah.isNotEmpty) ...[
        const SizedBox(height: 12),
        Text('Cara melatihnya', style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700, color: w.tinta)),
        for (final (i, x) in t.langkah.indexed) Padding(padding: const EdgeInsets.only(top: 5), child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [SizedBox(width: 24, child: Text('${i + 1}.', style: TextStyle(fontSize: 14.5, height: 1.5, color: w.redup))), Expanded(child: Text(x, style: TextStyle(fontSize: 14.5, height: 1.5, color: w.tinta)))])),
      ],
      Padding(padding: const EdgeInsets.only(top: 8), child: Text('$kreditPenampang Gambar bibir: buatan MuawanahQu.', style: TextStyle(fontSize: 11.5, height: 1.4, color: w.redup))),
    ]);
  }
}

/// Peta makhraj yang bisa diketuk: lima daerah, dan tiga bagian tenggorokan.
class PetaMakhraj extends StatefulWidget {
  const PetaMakhraj({super.key, required this.w, required this.bukaHuruf});
  final WarnaQuran w;
  final ValueChanged<String> bukaHuruf;
  @override
  State<PetaMakhraj> createState() => _PetaMakhrajState();
}

class _PetaMakhrajState extends State<PetaMakhraj> {
  String z = 'halq', sub = '';

  @override
  Widget build(BuildContext context) {
    final w = widget.w, c = Tajwid.warnaMakhraj[z]!;
    final (nama, ar, ket) = Tajwid.makhraj[z]!;
    final hs = z == 'jauf' ? [for (final x in const ['h-alif', 'h-waw', 'h-ya']) Tajwid.huruf.firstWhere((h) => h.id == x)] : [for (final h in Tajwid.huruf) if (h.makhraj == z) h];
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      Text('Ketuk bagian gambar', style: TextStyle(fontSize: 13, color: w.redup)),
      const SizedBox(height: 6),
      Center(child: SizedBox(width: 270, height: 290, child: PenampangKepala(aktif: z, sub: sub, label: 'Peta makhraj, $nama', pilih: (x) => setState(() => _pilih(x))))),
      Wrap(alignment: WrapAlignment.center, spacing: 8, runSpacing: 0, children: [
        for (final e in Tajwid.makhraj.entries) ChoiceChip(showCheckmark: false, selected: z == e.key, onSelected: (_) => setState(() => _pilih(e.key)), avatar: Center(child: Container(width: 10, height: 10, decoration: BoxDecoration(color: Tajwid.warnaMakhraj[e.key], shape: BoxShape.circle))), label: Text(e.value.$1.replaceFirst(RegExp('^(A[ls]-|Asy-)'), ''))),
      ]),
      const SizedBox(height: 8),
      Text.rich(TextSpan(children: [TextSpan(text: '$nama  '), TextSpan(text: ar, style: gayaArab.copyWith(fontSize: 21, fontWeight: FontWeight.w400))]), style: TextStyle(fontSize: 16.5, fontWeight: FontWeight.w700, color: w.gelap ? Color.lerp(c, Colors.white, .35) : c)),
      Text(ket, style: TextStyle(fontSize: 14.5, height: 1.5, color: w.tinta)),
      const SizedBox(height: 8),
      if (z == 'halq')
        for (final (k, t, h) in const [('halq1', 'Pangkal (aqshal halq)', 'ء ه'), ('halq2', 'Tengah (wasathul halq)', 'ع ح'), ('halq3', 'Ujung (adnal halq)', 'غ خ')])
          ListTile(
            dense: true,
            contentPadding: const EdgeInsets.symmetric(horizontal: 6),
            leading: Icon(sub == k ? Icons.radio_button_checked : Icons.radio_button_off, color: c),
            title: Text(t, style: TextStyle(fontSize: 14.5, color: w.tinta)),
            trailing: Text(h, textScaler: TextScaler.noScaling, style: gayaArab.copyWith(fontSize: 22, color: w.tinta)),
            onTap: () => setState(() => sub = sub == k ? '' : k),
          )
      else
        Directionality(
          textDirection: TextDirection.rtl,
          child: Wrap(spacing: 8, runSpacing: 8, children: [
            for (final h in hs)
              Material(
                color: c.withValues(alpha: .16),
                borderRadius: BorderRadius.circular(12),
                child: InkWell(borderRadius: BorderRadius.circular(12), onTap: () => widget.bukaHuruf(h.id), child: Semantics(label: 'Huruf ${h.nama}', button: true, child: SizedBox(width: 48, height: 50, child: Center(child: ExcludeSemantics(child: Text(h.ar, textScaler: TextScaler.noScaling, style: gayaArab.copyWith(fontSize: 24, height: 1.3, color: w.tinta))))))),
              ),
          ]),
        ),
      Padding(padding: const EdgeInsets.only(top: 8), child: Text(kreditPenampang, style: TextStyle(fontSize: 11.5, height: 1.4, color: w.redup))),
    ]);
  }

  void _pilih(String x) {
    z = x;
    sub = '';
  }
}
