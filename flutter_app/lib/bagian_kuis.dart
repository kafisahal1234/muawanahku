// Bagian tampilan yang dipakai semua layar Games Islami (src/kuis_dasar.js, kuis_rupa.js): panggung berwarna, gambar, soal, dan jawabannya.
import 'dart:math';

import 'package:flutter/services.dart';
import 'package:flutter_svg/flutter_svg.dart';

import 'gaya.dart' show atasKepala;
import 'kebun.dart';
import 'kuis.dart';
import 'material.dart';
import 'suara_kuis.dart';
import 'tema.dart';

const kuningKuis = Color(0xFFFFD65C), kuningTua = Color(0xFFD99A1B), teksKuning = Color(0xFF3D2A00);
const benarKuis = Color(0xFF1F9A5F), salahKuis = Color(0xFFD2503F);
const _dasarBenar = Wl(0xFFDDF5E6), _dasarSalah = Wl(0xFFFDE6E1);
const gayaJudulKuis = TextStyle(fontWeight: FontWeight.w800, letterSpacing: -.2);
bool arabSaja(String t) => RegExp(r'^[\u0600-\u06FF\s]+$').hasMatch(t);
Color gelapkan(Color c, [double n = .2]) => Color.lerp(c, Colors.black, n)!;

/// Layar permainan: warna tema di atas, isi di bawahnya, musik sesuai layarnya.
class RangkaKuis extends StatelessWidget {
  const RangkaKuis({super.key, required this.judul, required this.warna, required this.isi, this.atas, this.kanan, this.ruas, this.lagu = 'main', this.bawah, this.gulir, this.kunciIsi, this.kembali});
  final String judul, lagu;
  final Color warna;
  final Widget? atas, kanan, bawah;
  final List<String>? ruas; // ok, no, kini, atau kosong
  final List<Widget> isi;
  final ScrollController? gulir;
  final Key? kunciIsi;
  final VoidCallback? kembali;

  @override
  Widget build(BuildContext context) => SuasanaKuis(
        lagu: lagu,
        child: Scaffold(
          body: Column(children: [
            Expanded(
              child: CustomScrollView(
                key: kunciIsi,
                controller: gulir,
                slivers: [
                  SliverPersistentHeader(pinned: true, delegate: _KepalaTetap(warna: warna, tinggi: atasKepala(context, 8) + 56, anak: KepalaKuis(judul: judul, kanan: kanan, kembali: kembali))),
                  SliverToBoxAdapter(
                    child: Container(
                      color: warna,
                      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                        if (ruas != null) RuasKuis(ruas!),
                        if (atas != null) DefaultTextStyle.merge(style: const TextStyle(color: Colors.white), child: Padding(padding: const EdgeInsets.fromLTRB(18, 8, 18, 22), child: atas)),
                      ]),
                    ),
                  ),
                  SliverPadding(
                    padding: EdgeInsets.fromLTRB(16, 18, 16, 28 + (bawah == null ? MediaQuery.paddingOf(context).bottom : 0)),
                    sliver: SliverList(delegate: SliverChildListDelegate(isi)),
                  ),
                ],
              ),
            ),
            if (bawah != null) bawah!,
          ]),
        ),
      );
}

class _KepalaTetap extends SliverPersistentHeaderDelegate {
  const _KepalaTetap({required this.warna, required this.tinggi, required this.anak});
  final Color warna;
  final double tinggi;
  final Widget anak;
  @override
  double get minExtent => tinggi;
  @override
  double get maxExtent => tinggi;
  @override
  Widget build(BuildContext context, double geser, bool tumpuk) => ColoredBox(color: warna, child: anak);
  @override
  bool shouldRebuild(_KepalaTetap o) => true;
}

class KepalaKuis extends StatelessWidget {
  const KepalaKuis({super.key, required this.judul, this.kanan, this.warna = Colors.white, this.kembali});
  final String judul;
  final Widget? kanan;
  final Color warna;
  final VoidCallback? kembali;

  @override
  Widget build(BuildContext context) => AnnotatedRegion<SystemUiOverlayStyle>(
        value: (warna == Colors.white ? SystemUiOverlayStyle.light : SystemUiOverlayStyle.dark).copyWith(statusBarColor: Colors.transparent),
        child: Padding(
          padding: EdgeInsets.fromLTRB(6, atasKepala(context, 8), 6, 4),
          child: SizedBox(
            height: 52,
            child: Row(children: [
              IconButton(key: const Key('kembali'), tooltip: 'Kembali', onPressed: kembali ?? () => Navigator.of(context).maybePop(), icon: Icon(Icons.chevron_left, size: 28, color: warna)),
              Expanded(child: Text(judul, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: warna))),
              if (kanan != null) kanan!,
              TombolSuaraKuis(warna: warna),
            ]),
          ),
        ),
      );
}

/// Ruas kemajuan: hijau benar, merah belum tepat, terang = soal ini.
class RuasKuis extends StatelessWidget {
  const RuasKuis(this.isi, {super.key});
  final List<String> isi;

  @override
  Widget build(BuildContext context) => Semantics(
        label: 'Soal ${isi.where((x) => x == 'ok' || x == 'no').length + 1 > isi.length ? isi.length : isi.where((x) => x == 'ok' || x == 'no').length + 1} dari ${isi.length}, ${isi.where((x) => x == 'ok').length} benar',
        child: Padding(
          padding: const EdgeInsets.fromLTRB(18, 2, 18, 6),
          child: Row(children: [
            for (final (i, x) in isi.indexed) ...[
              if (i > 0) const SizedBox(width: 5),
              Expanded(
                child: AnimatedContainer(
                  duration: gerak(context, 300),
                  height: 8,
                  decoration: BoxDecoration(borderRadius: BorderRadius.circular(8), color: switch (x) { 'ok' => const Color(0xFF8CF0B4), 'no' => const Color(0xFFFFB3A3), 'kini' => const Color(0x9EFFFFFF), _ => const Color(0x42FFFFFF) }),
                ),
              ),
            ],
          ]),
        ),
      );
}

/// Tombol permainan yang tebal dan turun saat ditekan.
class TombolKuis extends StatefulWidget {
  const TombolKuis(this.teks, {super.key, required this.ketuk, this.ikon, this.warna = kuningKuis, this.warnaTeks = teksKuning, this.lebar = true, this.kecil = false});
  final String teks;
  final VoidCallback? ketuk;
  final IconData? ikon;
  final Color warna, warnaTeks;
  final bool lebar, kecil;

  @override
  State<TombolKuis> createState() => _TombolKuisState();
}

class _TombolKuisState extends State<TombolKuis> {
  bool tekan = false;

  @override
  Widget build(BuildContext context) {
    final mati = widget.ketuk == null;
    return Semantics(
      button: true,
      enabled: !mati,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTapDown: mati ? null : (_) => setState(() => tekan = true),
        onTapCancel: mati ? null : () => setState(() => tekan = false),
        onTapUp: mati ? null : (_) => setState(() => tekan = false),
        onTap: widget.ketuk,
        child: Opacity(
          opacity: mati ? .45 : 1,
          child: AnimatedContainer(
            duration: gerak(context, 90),
            margin: EdgeInsets.only(top: tekan ? 4 : 0, bottom: tekan ? 1 : 5),
            width: widget.lebar ? double.infinity : null,
            constraints: BoxConstraints(minHeight: widget.kecil ? 46 : 56),
            padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 8),
            decoration: BoxDecoration(color: widget.warna, borderRadius: BorderRadius.circular(18), boxShadow: [BoxShadow(color: gelapkan(widget.warna, .24), offset: Offset(0, tekan ? 1 : 5))]),
            child: Row(mainAxisSize: widget.lebar ? MainAxisSize.max : MainAxisSize.min, mainAxisAlignment: MainAxisAlignment.center, children: [
              if (widget.ikon != null) ...[Icon(widget.ikon, size: 22, color: widget.warnaTeks), const SizedBox(width: 8)],
              Flexible(child: Text(widget.teks, textAlign: TextAlign.center, style: TextStyle(fontSize: widget.kecil ? 16 : 18.5, fontWeight: FontWeight.w800, color: widget.warnaTeks))),
            ]),
          ),
        ),
      ),
    );
  }
}

/// Isi yang membesar atau mengecil halus; langsung berganti bila gerak dikurangi di HP.
class Mekar extends StatelessWidget {
  const Mekar({super.key, required this.child});
  final Widget child;

  @override
  Widget build(BuildContext context) => MediaQuery.disableAnimationsOf(context) ? child : AnimatedSize(duration: const Duration(milliseconds: 230), alignment: Alignment.topCenter, child: child);
}

/// Bidang yang mengecil sedikit saat ditekan (kartu tema, pintu, ubin).
class TekanKuis extends StatefulWidget {
  const TekanKuis({super.key, required this.ketuk, required this.child, this.label});
  final VoidCallback? ketuk;
  final Widget child;
  final String? label;

  @override
  State<TekanKuis> createState() => _TekanKuisState();
}

class _TekanKuisState extends State<TekanKuis> {
  bool tekan = false;

  @override
  Widget build(BuildContext context) => Semantics(
        button: true,
        label: widget.label,
        excludeSemantics: widget.label != null,
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTapDown: (_) => setState(() => tekan = true),
          onTapCancel: () => setState(() => tekan = false),
          onTapUp: (_) => setState(() => tekan = false),
          onTap: widget.ketuk,
          child: AnimatedScale(scale: tekan ? .965 : 1, duration: gerak(context, 120), child: widget.child),
        ),
      );
}

// ---------- gambar ----------
const warnaRupa = {'merah': Color(0xFFE5342B), 'kuning': Color(0xFFF8C81C), 'biru': Color(0xFF2467D8), 'hijau': Color(0xFF2E9E46), 'jingga': Color(0xFFF5841F), 'ungu': Color(0xFF7E3FB5), 'merah muda': Color(0xFFF48FB8), 'cokelat': Color(0xFF7A4B2A), 'hitam': Color(0xFF1E1E1E), 'putih': Color(0xFFFFFFFF), 'abu-abu': Color(0xFF9AA0A6)};

/// Gambar benda atau hewan dari paket kuis.
class Gb extends StatelessWidget {
  const Gb(this.nama, {super.key, this.s = 64, this.putar = 0});
  final String nama;
  final double s, putar;

  @override
  Widget build(BuildContext context) {
    final isi = IsiKuis.gambar[nama];
    if (isi == null) return SizedBox(width: s, height: s);
    return Transform.rotate(angle: putar, child: SvgPicture.string('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">$isi</svg>', width: s, height: s, excludeFromSemantics: true));
  }
}

class Bangun extends StatelessWidget {
  const Bangun(this.b, this.w, {super.key, this.s = 64});
  final String b, w;
  final double s;

  @override
  Widget build(BuildContext context) => CustomPaint(size: Size.square(s), painter: _LukisBangun(b, w));
}

class _LukisBangun extends CustomPainter {
  const _LukisBangun(this.b, this.w);
  final String b, w;

  static Path _segi(int n, [double r = 46, double p = -90]) => Path()..addPolygon([for (var i = 0; i < n; i++) Offset(50 + r * cos((p + i * 360 / n) * pi / 180), 50 + r * sin((p + i * 360 / n) * pi / 180))], true);

  static Path _jalur(String b) => switch (b) {
        'segitiga' => Path()..addPolygon(const [Offset(50, 7), Offset(95, 90), Offset(5, 90)], true),
        'persegi' => Path()..addRect(const Rect.fromLTWH(9, 9, 82, 82)),
        'persegi panjang' => Path()..addRect(const Rect.fromLTWH(3, 24, 94, 52)),
        'oval' => Path()..addOval(const Rect.fromLTWH(3, 20, 94, 60)),
        'bintang' => Path()..addPolygon([for (var i = 0; i < 10; i++) Offset(50 + (i.isOdd ? 20 : 47) * cos((-90 + i * 36) * pi / 180), 52 + (i.isOdd ? 20 : 47) * sin((-90 + i * 36) * pi / 180))], true),
        'belah ketupat' => Path()..addPolygon(const [Offset(50, 3), Offset(88, 50), Offset(50, 97), Offset(12, 50)], true),
        'segi lima' => _segi(5),
        'segi enam' => _segi(6, 46, 0),
        'hati' => Path()
          ..moveTo(50, 91)
          ..cubicTo(18, 66, 5, 50, 5, 32)
          ..cubicTo(5, 18, 16, 8, 28, 8)
          ..cubicTo(38, 8, 46, 14, 50, 22)
          ..cubicTo(54, 14, 62, 8, 72, 8)
          ..cubicTo(84, 8, 95, 18, 95, 32)
          ..cubicTo(95, 50, 82, 66, 50, 91)
          ..close(),
        'tetes' => Path()
          ..moveTo(50, 4)
          ..cubicTo(68, 28, 82, 44, 82, 63)
          ..arcToPoint(const Offset(18, 63), radius: const Radius.circular(32))
          ..cubicTo(18, 44, 32, 28, 50, 4)
          ..close(),
        _ => Path()..addOval(const Rect.fromLTWH(6, 6, 88, 88)),
      };

  @override
  void paint(Canvas c, Size z) {
    c
      ..scale(z.width / 106)
      ..translate(3, 3);
    final p = _jalur(b);
    c.drawPath(p, Paint()..color = warnaRupa[w] ?? const Color(0xFF2467D8));
    if (w == 'putih') c.drawPath(p, Paint()..style = PaintingStyle.stroke..strokeWidth = 3..color = const Color(0xFFB9C2CA));
  }

  @override
  bool shouldRepaint(_LukisBangun o) => o.b != b || o.w != w;
}

class GambarRupa extends StatelessWidget {
  const GambarRupa(this.o, {super.key, this.s = 110});
  final Rupa o;
  final double s;

  @override
  Widget build(BuildContext context) {
    Widget tanda(String t) => Text(t, style: TextStyle(fontSize: s * .3, fontWeight: FontWeight.w800));
    if (o.gb case final String g) return Gb(g, s: s);
    if (o.bg case (final b, final w)) return Bangun(b, w, s: s);
    if (o.hit case (final g, final n)) return Wrap(alignment: WrapAlignment.center, spacing: 8, runSpacing: 8, children: [for (var i = 0; i < n; i++) Gb(g, s: n > 6 ? s * .42 : s * .5)]);
    if (o.campur case (final a, final b)) return FittedBox(child: Row(mainAxisSize: MainAxisSize.min, spacing: 10, children: [Bangun('tetes', a, s: s * .62), tanda('+'), Bangun('tetes', b, s: s * .62), tanda('= ?')]));
    return FittedBox(child: Row(mainAxisSize: MainAxisSize.min, spacing: 8, children: [for (final (b, w) in o.pola ?? const <(String, String)>[]) Bangun(b, w, s: s * .42), tanda('?')]));
  }
}

// ---------- soal ----------
/// Jawaban satu soal: pilihan ke-i, urutan yang disusun, atau banyaknya keliru saat memasangkan.
class JawabKuis {
  const JawabKuis(this.ok, {this.i = -1, this.u = const [], this.keliru = 0});
  final bool ok;
  final int i, keliru;
  final List<String> u;
}

class TanyaKuis extends StatelessWidget {
  const TanyaKuis(this.q, {super.key, this.sudah = false});
  final SoalKuis q;
  final bool sudah;

  @override
  Widget build(BuildContext context) {
    final besar = q.rumus ? 54.0 : q.t.length > 74 ? 20.0 : 23.5;
    Widget kotak(Widget w) => Container(margin: const EdgeInsets.only(top: 14), padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12), decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20)), child: w);
    return Column(crossAxisAlignment: q.rumus ? CrossAxisAlignment.center : CrossAxisAlignment.stretch, children: [
      Text(q.t, key: const Key('kuis-tanya'), textAlign: q.rumus ? TextAlign.center : TextAlign.start, style: TextStyle(fontSize: besar, height: 1.3, fontWeight: FontWeight.w800, color: Colors.white)),
      if (!sudah) Align(alignment: q.rumus ? Alignment.center : Alignment.centerLeft, child: TombolBacakan(q.ucap ?? q.t)),
      if (q.gb case final Rupa g) Padding(padding: const EdgeInsets.only(top: 14), child: Center(child: Container(padding: const EdgeInsets.all(14), decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(24)), child: DefaultTextStyle.merge(style: const TextStyle(color: WarnaDasar.tinta), child: GambarRupa(g))))),
      if (q.ar case final String a)
        kotak(Text(a, textDirection: TextDirection.rtl, textAlign: q.tengah ? TextAlign.center : TextAlign.right, style: TextStyle(fontFamily: 'LPMQ', fontFamilyFallback: const ['Naskh'], fontSize: q.tengah ? 46 : a.length > 90 ? 24 : 29, height: 1.9, color: WarnaDasar.tinta))),
      if (q.lt case final String l) Padding(padding: const EdgeInsets.only(top: 9), child: Text(l, style: const TextStyle(fontSize: 15.5, height: 1.5, fontStyle: FontStyle.italic, color: Color(0xEBFFFFFF)))),
      if (q.kutip case final String k) kotak(Text(k, style: const TextStyle(fontSize: 17.5, height: 1.5, fontWeight: FontWeight.w600, color: WarnaDasar.tinta))),
    ]);
  }
}

/// Satu tombol jawaban.
class OpsiJawab extends StatelessWidget {
  const OpsiJawab({super.key, required this.child, this.ketuk, this.nada = '', this.tinggi = 64, this.tanda = false, this.rapat = const EdgeInsets.symmetric(horizontal: 16, vertical: 10), this.warnaPasang});
  final Widget child;
  final VoidCallback? ketuk;
  final String nada; // benar, salah, redup, pilih, pasang
  final double tinggi;
  final bool tanda; // centang atau silang di kanan
  final EdgeInsets rapat;
  final int? warnaPasang;

  static const _pasang = [(Color(0xFF2F7FC1), Wl(0xFFE2EFFA)), (Color(0xFFC8860D), Wl(0xFFFCF0D4)), (Color(0xFF7A5BC0), Wl(0xFFEEE8FA)), (Color(0xFF1E8A6B), Wl(0xFFDDF3EA))];

  @override
  Widget build(BuildContext context) {
    final (g, d) = warnaPasang != null
        ? _pasang[warnaPasang! % 4]
        : switch (nada) { 'benar' => (benarKuis, _dasarBenar), 'salah' => (salahKuis, _dasarSalah), 'pilih' => (Warna.hijau, Warna.hijauMuda), _ => (Warna.garisTipis, Warna.kartu) };
    return Opacity(
      opacity: nada == 'redup' ? .45 : 1,
      child: Semantics(
        button: true,
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: ketuk,
          child: AnimatedContainer(
            duration: gerak(context, 200),
            constraints: BoxConstraints(minHeight: tinggi),
            padding: rapat,
            alignment: Alignment.center,
            decoration: BoxDecoration(color: d, borderRadius: BorderRadius.circular(18), border: Border.all(color: g, width: 2), boxShadow: [BoxShadow(color: g, offset: const Offset(0, 4))]),
            child: tanda && (nada == 'benar' || nada == 'salah')
                ? Row(children: [Expanded(child: child), const SizedBox(width: 8), Icon(nada == 'benar' ? Icons.check_circle : Icons.cancel, size: 24, color: g)])
                : child,
          ),
        ),
      ),
    );
  }
}

class JawabanKuis extends StatelessWidget {
  const JawabanKuis({super.key, required this.q, required this.jw, required this.jawab, this.hilang = const []});
  final SoalKuis q;
  final JawabKuis? jw;
  final void Function(JawabKuis) jawab;
  final List<int> hilang;

  @override
  Widget build(BuildContext context) => switch (q.k) {
        'b' => _benarSalah(),
        'u' => _Urutkan(key: ValueKey('u${q.kunci}'), q: q, jw: jw, jawab: jawab),
        'm' => _Pasangkan(key: ValueKey('m${q.kunci}'), q: q, jw: jw, jawab: jawab),
        _ => _pilihan(context),
      };

  String _nada(int i, int benar) => jw == null ? (hilang.contains(i) ? 'redup' : '') : i == benar ? 'benar' : i == jw!.i ? 'salah' : 'redup';

  Widget _benarSalah() => Row(spacing: 12, children: [
        for (final (v, t, i, w) in const [(0, 'Salah', Icons.close, salahKuis), (1, 'Benar', Icons.check, benarKuis)])
          Expanded(
            child: OpsiJawab(
              key: Key('jawab-$v'),
              nada: _nada(v, q.benar),
              tinggi: 116,
              ketuk: jw != null ? null : () => jawab(JawabKuis(v == q.benar, i: v)),
              child: Column(mainAxisSize: MainAxisSize.min, spacing: 6, children: [CircleAvatar(radius: 21, backgroundColor: w, child: Icon(i, color: Colors.white, size: 26)), Text(t, style: const TextStyle(fontSize: 21, fontWeight: FontWeight.w800))]),
            ),
          ),
      ]);

  Widget _pilihan(BuildContext context) {
    final gambar = q.opsi.any((o) => o.rupa != null), dua = gambar || q.angka;
    Widget satu(int i) {
      final o = q.opsi[i], ar = o.ar ?? (arabSaja(o.t) && o.t.isNotEmpty ? o.t : null), nada = _nada(i, q.benar);
      return OpsiJawab(
        key: Key('jawab-$i'),
        nada: nada,
        tanda: !dua,
        tinggi: gambar ? 128 : q.angka ? 88 : 64,
        ketuk: jw != null || hilang.contains(i) ? null : () => jawab(JawabKuis(i == q.benar, i: i)),
        child: o.rupa != null
            ? Semantics(label: o.t, child: GambarRupa(o.rupa!, s: 92))
            : ar != null
                ? Text(ar, textDirection: TextDirection.rtl, textAlign: ar.length < 14 ? TextAlign.center : TextAlign.right, style: TextStyle(fontFamily: 'LPMQ', fontFamilyFallback: const ['Naskh'], fontSize: ar.length < 14 ? 32 : 25, height: 1.8))
                : q.angka
                    ? Text(o.t, style: const TextStyle(fontSize: 38, fontWeight: FontWeight.w800))
                    : Row(children: [
                        Expanded(child: Text(o.t, style: const TextStyle(fontSize: 18, height: 1.35, fontWeight: FontWeight.w600))),
                        if (o.ark != null) Flexible(child: Text(o.ark!, textDirection: TextDirection.rtl, style: const TextStyle(fontFamily: 'LPMQ', fontFamilyFallback: ['Naskh'], fontSize: 22, height: 1.6, color: Warna.redup))),
                      ]),
      );
    }

    if (dua) {
      return Column(spacing: 14, children: [
        for (var i = 0; i < q.opsi.length; i += 2) Row(spacing: 12, children: [for (var k = i; k < i + 2; k++) Expanded(child: k < q.opsi.length ? satu(k) : const SizedBox.shrink())]),
      ]);
    }
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, spacing: 14, children: [for (var i = 0; i < q.opsi.length; i++) satu(i)]);
  }
}

Widget _cara(String t) => t.isEmpty ? const SizedBox.shrink() : Padding(padding: const EdgeInsets.only(bottom: 12), child: Text(t, style: const TextStyle(fontSize: 14.5, height: 1.45, color: Warna.redup)));
TextStyle _gayaIsi(String t, double besar) => arabSaja(t) ? TextStyle(fontFamily: 'LPMQ', fontFamilyFallback: const ['Naskh'], fontSize: besar + 9, height: 1.7) : TextStyle(fontSize: besar, height: 1.35, fontWeight: FontWeight.w600);

class _Urutkan extends StatefulWidget {
  const _Urutkan({super.key, required this.q, required this.jw, required this.jawab});
  final SoalKuis q;
  final JawabKuis? jw;
  final void Function(JawabKuis) jawab;

  @override
  State<_Urutkan> createState() => _UrutkanState();
}

class _UrutkanState extends State<_Urutkan> {
  late var u = [...?widget.jw?.u];

  @override
  Widget build(BuildContext context) {
    final q = widget.q, jw = widget.jw;
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      _cara(jw != null ? '' : 'Ketuk satu per satu dari yang pertama. Ketuk lagi untuk membatalkan.'),
      for (final (i, x) in (jw != null ? q.o : q.tampil).indexed)
        () {
          final n = u.indexOf(x), tepat = jw != null && i < u.length && u[i] == x;
          return Padding(
            padding: const EdgeInsets.only(bottom: 14),
            child: OpsiJawab(
              key: Key('urut-$i'),
              nada: jw != null ? (tepat ? 'benar' : 'salah') : n >= 0 ? 'pilih' : '',
              ketuk: jw != null
                  ? null
                  : () {
                      SuaraKuis.bunyi(n >= 0 ? 'batal' : 'kata', u.length);
                      setState(() => n >= 0 ? u.removeAt(n) : u.add(x));
                    },
              child: Row(children: [
                CircleAvatar(radius: 17, backgroundColor: n >= 0 || jw != null ? WarnaDasar.hijau : Warna.latar, child: Text(jw != null ? '${i + 1}' : n >= 0 ? '${n + 1}' : '', style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w800))),
                const SizedBox(width: 12),
                Expanded(child: Text(x, style: _gayaIsi(x, 17.5))),
                if (jw != null && !tepat) Text('Anda: nomor ${n + 1}', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: Warna.merah)),
              ]),
            ),
          );
        }(),
      if (jw == null) TombolKuis('Periksa urutan', key: const Key('kuis-periksa'), ketuk: u.length < q.o.length ? null : () => widget.jawab(JawabKuis([for (var i = 0; i < u.length; i++) u[i] == q.o[i]].every((x) => x), u: u))),
    ]);
  }
}

class _Pasangkan extends StatefulWidget {
  const _Pasangkan({super.key, required this.q, required this.jw, required this.jawab});
  final SoalKuis q;
  final JawabKuis? jw;
  final void Function(JawabKuis) jawab;

  @override
  State<_Pasangkan> createState() => _PasangkanState();
}

class _PasangkanState extends State<_Pasangkan> {
  late final pas = widget.jw == null ? <String>[] : [for (final x in widget.q.pas) x.$1];
  String kiri = '', goyang = '';
  int keliru = 0;

  void _kanan(String v) {
    if (widget.jw != null || kiri.isEmpty) return;
    if (widget.q.pas.any((x) => x.$1 == kiri && x.$2 == v)) {
      SuaraKuis.getar();
      setState(() {
        pas.add(kiri);
        kiri = '';
      });
      if (pas.length < widget.q.pas.length) {
        SuaraKuis.bunyi('kata', pas.length);
      } else {
        widget.jawab(JawabKuis(keliru <= 1, keliru: keliru));
      }
    } else {
      SuaraKuis.bunyi('salah');
      SuaraKuis.getar(true);
      setState(() {
        keliru++;
        goyang = v;
      });
      Future<void>.delayed(const Duration(milliseconds: 420), () {
        if (mounted) setState(() => goyang = '');
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final jw = widget.jw, q = widget.q;
    int ke(String v) => pas.indexWhere((p) => q.pas.any((x) => x.$1 == p && x.$2 == v));
    Widget kolom(List<String> l, bool k) => Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, spacing: 12, children: [
            for (final (i, a) in l.indexed)
              () {
                final n = k ? pas.indexOf(a) : ke(a);
                return OpsiJawab(
                  key: Key('${k ? 'kiri' : 'kanan'}-$i'),
                  warnaPasang: n >= 0 ? n : null,
                  nada: k && kiri == a ? 'pilih' : !k && goyang == a ? 'salah' : '',
                  rapat: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                  ketuk: n >= 0
                      ? null
                      : !k
                          ? () => _kanan(a)
                          : () {
                              SuaraKuis.bunyi('pilih');
                              setState(() => kiri = kiri == a ? '' : a);
                            },
                  child: Text(a, textAlign: TextAlign.center, textDirection: arabSaja(a) ? TextDirection.rtl : null, style: _gayaIsi(a, 15.5)),
                );
              }(),
          ]),
        );
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      _cara(jw != null ? (jw.keliru > 1 ? 'Selesai dengan ${jw.keliru} kali keliru. Paling banyak 1 supaya dihitung benar.' : '') : kiri.isNotEmpty ? 'Sekarang pilih pasangan "$kiri" di kanan.' : 'Pilih yang kiri dulu, lalu pasangannya di kanan.'),
      Row(crossAxisAlignment: CrossAxisAlignment.start, spacing: 12, children: [kolom([for (final x in q.pas) x.$1], true), kolom(q.kanan, false)]),
    ]);
  }
}

const _puji = ['Benar', 'Tepat sekali', 'Alhamdulillah, benar', 'Bagus, benar', 'Betul'];
String pujiKuis(int i, int run) => run >= 3 ? 'MasyaAllah, $run benar beruntun' : _puji[i % _puji.length];

/// Kaki sesudah menjawab: benar atau belum, penjelasan, sumber, dan tombol lanjut.
class KakiKuis extends StatelessWidget {
  const KakiKuis({super.key, required this.ok, required this.judul, required this.lanjut, required this.teksLanjut, this.kanan = '', this.isi = '', this.sumber = '', this.ayat, this.tambahan});
  final bool ok;
  final String judul, kanan, isi, sumber, teksLanjut;
  final (int, int)? ayat;
  final Widget? tambahan;
  final VoidCallback lanjut;

  @override
  Widget build(BuildContext context) {
    final w = ok ? benarKuis : salahKuis;
    return TweenAnimationBuilder<double>(
      tween: Tween(begin: 1, end: 0),
      duration: gerak(context, 280),
      curve: Curves.easeOutCubic,
      builder: (_, v, a) => FractionalTranslation(translation: Offset(0, v * .5), child: Opacity(opacity: 1 - v * .7, child: a)),
      child: Container(
        width: double.infinity,
        constraints: BoxConstraints(maxHeight: MediaQuery.sizeOf(context).height * .6),
        decoration: BoxDecoration(color: ok ? _dasarBenar : _dasarSalah, borderRadius: const BorderRadius.vertical(top: Radius.circular(26)), boxShadow: const [BoxShadow(color: Color(0x2E0A1E28), blurRadius: 24, offset: Offset(0, -6))]),
        child: SafeArea(
          top: false,
          child: SingleChildScrollView(
            padding: const EdgeInsets.fromLTRB(18, 16, 18, 14),
            child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              Row(children: [
                Expanded(child: Text(judul, key: const Key('kuis-hasil'), style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800, color: Color.lerp(w, Warna.tinta, .25)))),
                if (kanan.isNotEmpty) Text(kanan, style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: Color.lerp(w, Warna.tinta, .25))),
              ]),
              if (isi.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 4), child: Text(isi, style: const TextStyle(fontSize: 16, height: 1.5))),
              if (sumber.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 5), child: Text(sumber, style: const TextStyle(fontSize: 13.5, height: 1.4, color: Warna.redup))),
              if (ayat case (final s, final a)) Align(alignment: Alignment.centerLeft, child: Padding(padding: const EdgeInsets.only(top: 10), child: TombolAyat(s, a, label: 'Dengarkan lanjutannya'))),
              if (tambahan != null) Padding(padding: const EdgeInsets.only(top: 10), child: tambahan),
              const SizedBox(height: 14),
              TombolKuis(teksLanjut, key: const Key('kuis-lanjut'), ketuk: lanjut),
            ]),
          ),
        ),
      ),
    );
  }
}

class BeruntunKuis extends StatelessWidget {
  const BeruntunKuis(this.n, {super.key});
  final int n;

  @override
  Widget build(BuildContext context) => TweenAnimationBuilder<double>(
        key: ValueKey(n),
        tween: Tween(begin: .7, end: 1),
        duration: gerak(context, 420),
        curve: Curves.elasticOut,
        builder: (_, v, a) => Transform.scale(scale: v, child: a),
        child: Container(padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 6), decoration: BoxDecoration(color: kuningKuis, borderRadius: BorderRadius.circular(20)), child: Text('$n beruntun', style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w800, color: teksKuning))),
      );
}

class BarisBintang extends StatelessWidget {
  const BarisBintang(this.n, {super.key, this.s = 18});
  final int n;
  final double s;

  @override
  Widget build(BuildContext context) => Semantics(label: '$n dari 3 bintang', child: Row(mainAxisSize: MainAxisSize.min, children: [for (var i = 1; i <= 3; i++) Icon(Icons.star_rounded, size: s, color: i <= n ? const Color(0xFFE09A10) : Warna.rel)]));
}

/// Tiga bintang besar yang muncul satu per satu, dengan bunyi dan kelopak bila sempurna.
class RayakanKuis extends StatefulWidget {
  const RayakanKuis(this.b, {super.key, this.naik = false, this.ucap = '', this.diam = false});
  final int b;
  final bool naik, diam;
  final String ucap;

  @override
  State<RayakanKuis> createState() => _RayakanKuisState();
}

class _RayakanKuisState extends State<RayakanKuis> with SingleTickerProviderStateMixin {
  late final a = AnimationController(vsync: this, duration: const Duration(milliseconds: 1100));

  @override
  void initState() {
    super.initState();
    if (widget.diam) {
      a.value = 1;
      return;
    }
    final b = widget.b;
    for (var i = 0; i < b; i++) {
      SuaraKuis.bunyi('bintang', i, 240 + i * 220);
    }
    SuaraKuis.bunyi(b > 0 ? 'lulus' : 'kurang', b, b > 0 ? 1050 : 250);
    if (widget.naik) SuaraKuis.bunyi('tingkat', 0, 2700);
    SuaraKuis.sorak(widget.ucap == 'surah' && b > 0 ? 'surah' : b == 3 ? 'menang' : b > 0 ? 'selesai' : 'gagal', b > 0 ? 1500 : 500);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      if (MediaQuery.disableAnimationsOf(context)) {
        a.value = 1;
      } else {
        a.forward();
      }
    });
  }

  @override
  void dispose() {
    a.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Semantics(
        label: '${widget.b} dari 3 bintang',
        child: Row(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.end, children: [
          for (var i = 1; i <= 3; i++)
            ScaleTransition(
              scale: i <= widget.b ? CurvedAnimation(parent: a, curve: Interval(.2 * i, (.2 * i + .4).clamp(0, 1), curve: Curves.elasticOut)) : const AlwaysStoppedAnimation(1),
              child: Padding(padding: EdgeInsets.only(bottom: i == 2 ? 12 : 0), child: Icon(Icons.star_rounded, size: i == 2 ? 76 : 60, color: i <= widget.b ? kuningKuis : const Color(0x40FFFFFF), shadows: i <= widget.b ? const [Shadow(color: Color(0x40000000), offset: Offset(0, 3), blurRadius: 2)] : null)),
            ),
        ]),
      );
}

/// Angka yang menghitung naik sekali saat tampil.
class AngkaNaik extends StatelessWidget {
  const AngkaNaik(this.n, {super.key, this.awal = '', required this.gaya});
  final int n;
  final String awal;
  final TextStyle gaya;

  @override
  Widget build(BuildContext context) => TweenAnimationBuilder<double>(
        tween: Tween(begin: 0, end: n.toDouble()),
        duration: gerak(context, 1100),
        curve: Curves.easeOutCubic,
        builder: (_, v, __) => Text('$awal${ribuan(v.round())}', style: gaya),
      );
}

String ribuan(int n) => '$n'.replaceAllMapped(RegExp(r'(\d)(?=(\d{3})+$)'), (m) => '${m[1]}.');

/// Pohon di pojok panggung saat bermain, dengan tambahan poin yang melayang.
class PohonMain extends StatelessWidget {
  const PohonMain({super.key, required this.tema, required this.bt, this.isi, this.tambah = 0, this.ke = 0});
  final String tema;
  final List<int> bt;
  final (int, double)? isi;
  final int tambah, ke;

  @override
  Widget build(BuildContext context) => SizedBox(
        width: 96,
        height: 104,
        child: Stack(clipBehavior: Clip.none, children: [
          Pohon(tema, bt: bt, isi: isi, lebar: 96),
          if (tambah > 0)
            TweenAnimationBuilder<double>(
              key: ValueKey('p$ke'),
              tween: Tween(begin: 0, end: 1),
              duration: const Duration(milliseconds: 1100),
              builder: (_, v, __) => Positioned(right: 4, top: 30 - v * 34, child: Opacity(opacity: v < .7 ? 1 : ((1 - v) / .3).clamp(0, 1).toDouble(), child: Text('+$tambah', style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800, color: kuningKuis, shadows: [Shadow(color: Color(0x80000000), blurRadius: 3)])))),
            ),
        ]),
      );
}
