// Permainan gerak jari (src/gi_gerak.js): Jalan berliku, Tangkap buah, Beri makan, Puzzle, Kartu kembar, Cari benda, dan Pecah balon.
// Semua bisa dimainkan dengan satu jari; yang diseret juga bisa cukup diketuk (benda, lalu tujuannya).
import 'dart:async';
import 'dart:math';


import 'adegan.dart';
import 'bagian_kuis.dart';
import 'gi.dart';
import 'layar_gi.dart';
import 'material.dart';
import 'suara_kuis.dart';
import 'tema.dart';

final Map<String, JenisGi> gerakGi = {
  'labirin': JenisGi<QLabirin>((k, d, m, l) => buatLabirinSemua(k, d), (b, q) => _Labirin(b, q)),
  'puzzle': JenisGi<QPuzzle>((k, d, m, l) => buatPuzzle(k, d), (b, q) => _Puzzle(b, q)),
  'kembar': JenisGi<QKembar>((k, d, m, l) => buatKembar(k, d), (b, q) => _Kembar(b, q)),
  'cari': JenisGi<QCari>((k, d, m, l) => buatCari(k, d), (b, q) => _Cari(b, q)),
};

// ---------- jalan berliku ----------
class _Labirin extends StatefulWidget {
  const _Labirin(this.b, this.q);
  final BabakGi b;
  final QLabirin q;

  @override
  State<_Labirin> createState() => _LabirinState();
}

class _LabirinState extends State<_Labirin> {
  List<Petak> j = const [(0, 0)];

  /// Jalur mengikuti jari petak demi petak; mundur memendekkan jalur.
  void _ke(int x, int y) {
    final q = widget.q;
    if (widget.b.ok || x < 0 || y < 0 || x >= q.w || y >= q.h) return;
    var l = j;
    for (var c = 0; c < 12; c++) {
      final (a, b) = l.last;
      if (a == x && b == y) break;
      final lalu = l.indexOf((x, y));
      if (lalu >= 0) {
        l = l.sublist(0, lalu + 1);
        break;
      }
      final dx = (x - a).sign, dy = (y - b).sign, arah = (x - a).abs() >= (y - b).abs() ? [(dx, 0), (0, dy)] : [(0, dy), (dx, 0)];
      final n = [for (final (p, r) in arah) if ((p != 0 || r != 0) && q.buka.contains(((a, b), (a + p, b + r)))) (a + p, b + r)].firstOrNull;
      if (n == null) break;
      final ada = l.indexOf(n);
      l = ada >= 0 ? l.sublist(0, ada + 1) : [...l, n];
    }
    if (identical(l, j)) return;
    setState(() => j = l);
    if (l.length.isOdd) SuaraKuis.bunyi('petik', 1 + (l.length >> 1) % 6);
    if (l.last == q.tuju) widget.b.benar(const ['Lebah sampai ke bunga!'], 2500);
  }

  @override
  Widget build(BuildContext context) {
    final q = widget.q;
    return Column(children: [
      ConstrainedBox(
        constraints: BoxConstraints(maxWidth: 420, maxHeight: max(300, MediaQuery.sizeOf(context).height * .62)),
        child: AspectRatio(
          aspectRatio: q.w / q.h,
          child: LayoutBuilder(builder: (context, c) {
            final s = c.maxWidth / q.w, z = j.last;
            void jari(Offset o) => _ke((o.dx / s).floor(), (o.dy / s).floor());
            return Semantics(
              label: 'Labirin. Seret lebah ke bunga.',
              child: BidangJari(
                key: const Key('labirin'),
                geser: jari,
                child: Stack(clipBehavior: Clip.none, children: [
                  Positioned.fill(child: CustomPaint(painter: _LukisLabirin(q, j))),
                  Positioned(left: q.tuju.$1 * s, top: q.tuju.$2 * s, width: s, height: s, child: Center(child: Gb('bunga', s: s * .8))),
                  AnimatedPositioned(duration: gerak(context, 90), left: z.$1 * s, top: z.$2 * s, width: s, height: s, child: Center(child: Gb('lebah', s: s * .84))),
                ]),
              ),
            );
          }),
        ),
      ),
      ketGi('Seret lebah sampai ke bunga.'),
    ]);
  }
}

class _LukisLabirin extends CustomPainter {
  const _LukisLabirin(this.q, this.j);
  final QLabirin q;
  final List<Petak> j;

  @override
  void paint(Canvas c, Size z) {
    final s = z.width / q.w;
    c.drawRRect(RRect.fromRectAndRadius((Offset.zero & z).inflate(5), const Radius.circular(14)), Paint()..color = const Color(0xFFBFE3A6));
    for (var i = 0; i < min(14, q.w * 2); i++) {
      c.drawCircle(Offset(((i * 67) % (q.w * 10)) / 10 * s + s * .17, ((i * 43) % (q.h * 10)) / 10 * s + s * .22), s * (.04 + (i % 3) * .013), Paint()..color = const [Color(0xFFF6C945), Colors.white, Color(0xFFF29BB4)][i % 3]);
    }
    Offset t(Petak p) => Offset((p.$1 + .5) * s, (p.$2 + .5) * s);
    if (j.length > 1) {
      final jalur = Path()..moveTo(t(j.first).dx, t(j.first).dy);
      for (final p in j.skip(1)) {
        jalur.lineTo(t(p).dx, t(p).dy);
      }
      c.drawPath(jalur, Paint()..style = PaintingStyle.stroke..strokeWidth = s * .34..strokeCap = StrokeCap.round..strokeJoin = StrokeJoin.round..color = const Color(0xD9FFD65C));
    }
    final pagar = Path()..addRect(Offset.zero & z);
    for (var y = 0; y < q.h; y++) {
      for (var x = 0; x < q.w; x++) {
        if (x < q.w - 1 && !q.buka.contains(((x, y), (x + 1, y)))) pagar..moveTo((x + 1) * s, y * s)..relativeLineTo(0, s);
        if (y < q.h - 1 && !q.buka.contains(((x, y), (x, y + 1)))) pagar..moveTo(x * s, (y + 1) * s)..relativeLineTo(s, 0);
      }
    }
    c.drawPath(pagar, Paint()..style = PaintingStyle.stroke..strokeWidth = max(3, s * .1)..strokeCap = StrokeCap.round..color = const Color(0xFF3F7A45));
  }

  @override
  bool shouldRepaint(_LukisLabirin o) => o.j != j || o.q != q;
}

// ---------- puzzle ----------
class _Puzzle extends StatefulWidget {
  const _Puzzle(this.b, this.q);
  final BabakGi b;
  final QPuzzle q;

  @override
  State<_Puzzle> createState() => _PuzzleState();
}

class _PuzzleState extends State<_Puzzle> {
  late final p = [...widget.q.p];
  int pilih = -1;

  void _ketuk(int i) {
    if (widget.b.ok) return;
    if (pilih < 0 || pilih == i) {
      SuaraKuis.bunyi('ketuk');
      return setState(() => pilih = pilih == i ? -1 : i);
    }
    final a = pilih;
    setState(() {
      final v = p[a];
      p[a] = p[i];
      p[i] = v;
      pilih = -1;
    });
    SuaraKuis.getar();
    SuaraKuis.bunyi(p[i] == i || p[a] == a ? 'kata' : 'geser', p.indexed.where((e) => e.$1 == e.$2).length % 8);
    if (p.indexed.every((e) => e.$1 == e.$2)) widget.b.benar(const ['Pas! Gambarnya utuh lagi.'], 2700);
  }

  @override
  Widget build(BuildContext context) {
    final q = widget.q, ok = widget.b.ok;
    return Column(children: [
      if (q.contoh) Padding(padding: const EdgeInsets.only(bottom: 14), child: SizedBox(width: 170, child: Adegan(q.g, sudut: 14))),
      LayoutBuilder(builder: (context, c) {
        final lebar = c.maxWidth, tinggi = lebar / rasioAdegan, w = lebar / q.x, h = tinggi / q.y;
        return SizedBox(
          width: lebar,
          height: tinggi,
          child: Stack(children: [
            for (var i = 0; i < p.length; i++)
              Positioned(
                left: i % q.x * w,
                top: i ~/ q.x * h,
                width: w,
                height: h,
                child: Semantics(
                  button: true,
                  selected: pilih == i,
                  label: 'Kotak ${i + 1}, potongan ${p[i] + 1}',
                  child: GestureDetector(
                    key: Key('puzzle-$i'),
                    onTap: () => _ketuk(i),
                    child: AnimatedContainer(
                      duration: gerak(context, 160),
                      margin: EdgeInsets.all(ok ? 0 : 2),
                      foregroundDecoration: BoxDecoration(border: ok ? null : Border.all(color: pilih == i ? kuningKuis : p[i] == i ? benarKuis : const Color(0x33000000), width: pilih == i ? 4 : 1.5)),
                      child: ClipRect(
                        child: OverflowBox(
                          alignment: Alignment.topLeft,
                          minWidth: lebar,
                          maxWidth: lebar,
                          minHeight: tinggi,
                          maxHeight: tinggi,
                          child: Transform.translate(offset: Offset(-(p[i] % q.x) * w, -(p[i] ~/ q.x) * h), child: ExcludeSemantics(child: IgnorePointer(child: Adegan(q.g, sudut: 0)))),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
          ]),
        );
      }),
      ketGi(ok ? 'Gambarnya sudah utuh' : pilih < 0 ? 'Ketuk satu potongan, lalu ketuk tempatnya' : 'Sekarang ketuk tempat tujuannya'),
    ]);
  }
}

// ---------- kartu kembar ----------
class _Kembar extends StatefulWidget {
  const _Kembar(this.b, this.q);
  final BabakGi b;
  final QKembar q;

  @override
  State<_Kembar> createState() => _KembarState();
}

class _KembarState extends State<_Kembar> {
  final buka = <int>[], jadi = <int>{}, pernah = <int>{};
  Timer? _t;

  @override
  void dispose() {
    _t?.cancel();
    super.dispose();
  }

  void _ketuk(int i) {
    final l = widget.q.l;
    if (widget.b.ok || buka.length > 1 || buka.contains(i) || jadi.contains(i)) return;
    SuaraKuis.bunyi('kartu');
    setState(() => buka.add(i));
    if (buka.length < 2) return;
    final [a, b] = [...buka];
    if (l[a] == l[b]) {
      setState(() {
        jadi.addAll(buka);
        buka.clear();
      });
      SuaraKuis.getar();
      SuaraKuis.bunyi('benar', min(5, jadi.length ~/ 2));
      if (jadi.length == l.length) {
        widget.b.benar(const ['Hebat, semua ketemu.'], 2300);
      } else if (jadi.length == 2) {
        SuaraKuis.bicara('Sama.');
      }
    } else {
      // keliru hanya dihitung bila kedua kartunya sudah pernah dilihat dan hampir semua kartu sudah terbuka
      if (pernah.contains(a) && pernah.contains(b) && pernah.length > l.length * .8) widget.b.coba('k${DateTime.now().microsecondsSinceEpoch}');
      _t = Timer(const Duration(milliseconds: 850), () => setState(buka.clear));
    }
    pernah.addAll([a, b]);
  }

  @override
  Widget build(BuildContext context) {
    final q = widget.q;
    return Column(children: [
      for (var i = 0; i < q.l.length; i += q.x)
        Padding(
          padding: const EdgeInsets.only(bottom: 10),
          child: Row(mainAxisAlignment: MainAxisAlignment.center, spacing: 10, children: [
            for (var k = i; k < i + q.x; k++)
              Expanded(
                child: k >= q.l.length
                    ? const SizedBox.shrink()
                    : () {
                        final b = buka.contains(k) || jadi.contains(k);
                        return Semantics(
                          button: true,
                          label: b ? q.l[k] : 'Kartu ${k + 1}, tertutup',
                          child: GestureDetector(
                            key: Key('kembar-$k'),
                            onTap: () => _ketuk(k),
                            child: AspectRatio(
                              aspectRatio: .92,
                              child: TweenAnimationBuilder<double>(
                                tween: Tween(end: b ? 1 : 0),
                                duration: gerak(context, 320),
                                builder: (context, v, _) => Transform(
                                  alignment: Alignment.center,
                                  transform: Matrix4.identity()
                                    ..setEntry(3, 2, .0012)
                                    ..rotateY(v * pi),
                                  child: Container(
                                    alignment: Alignment.center,
                                    decoration: BoxDecoration(color: v < .5 ? const Color(0xFF9A6A0B) : jadi.contains(k) ? const Wl(0xFFDDF5E6) : Warna.kartu, borderRadius: BorderRadius.circular(20), border: Border.all(color: jadi.contains(k) ? benarKuis : const Color(0x33FFFFFF), width: 3)),
                                    child: v < .5 ? const Icon(Icons.auto_awesome, size: 34, color: Color(0x99FFFFFF)) : Transform.flip(flipX: true, child: FractionallySizedBox(widthFactor: .74, heightFactor: .74, child: FittedBox(child: Gb(q.l[k])))),
                                  ),
                                ),
                              ),
                            ),
                          ),
                        );
                      }(),
              ),
          ]),
        ),
    ]);
  }
}

// ---------- cari benda ----------
class _Cari extends StatefulWidget {
  const _Cari(this.b, this.q);
  final BabakGi b;
  final QCari q;

  @override
  State<_Cari> createState() => _CariState();
}

class _CariState extends State<_Cari> {
  final ketemu = <int>{};

  void _ketuk(int i) {
    final q = widget.q;
    if (widget.b.ok || ketemu.contains(i)) return;
    if (!q.t.contains(q.l[i].n)) return widget.b.coba(i);
    setState(() => ketemu.add(i));
    SuaraKuis.bunyi('kata', ketemu.length);
    SuaraKuis.getar();
    ketemu.length == q.jml ? widget.b.benar(const [], 2200) : SuaraKuis.bicara('Ketemu!');
  }

  @override
  Widget build(BuildContext context) {
    final q = widget.q;
    return Column(children: [
      Wrap(alignment: WrapAlignment.center, spacing: 10, runSpacing: 10, children: [
        for (final n in q.t)
          () {
            final s = [for (final (i, x) in q.l.indexed) if (x.n == n) i], d = s.where(ketemu.contains).length;
            return Container(padding: const EdgeInsets.fromLTRB(8, 5, 12, 5), decoration: BoxDecoration(color: d == s.length ? const Wl(0xFFDDF5E6) : Warna.kartu, borderRadius: BorderRadius.circular(18), border: Border.all(color: d == s.length ? benarKuis : Warna.garisTipis, width: 2)), child: Row(mainAxisSize: MainAxisSize.min, spacing: 6, children: [Gb(n, s: 42), Text('$d/${s.length}', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w900))]));
          }(),
      ]),
      const SizedBox(height: 14),
      LayoutBuilder(builder: (context, c) {
        final s = (c.maxWidth - 12) / q.x;
        return Container(
          padding: const EdgeInsets.all(6),
          decoration: BoxDecoration(color: const Wl(0xFFFFF7E0), borderRadius: BorderRadius.circular(24)),
          child: Wrap(children: [
            for (final (i, o) in q.l.indexed)
              Semantics(
                button: true,
                label: o.n,
                child: GestureDetector(
                  key: Key('cari-$i'),
                  behavior: HitTestBehavior.opaque,
                  onTap: () => _ketuk(i),
                  child: SizedBox(
                    width: s,
                    height: s,
                    child: Transform.translate(
                      offset: Offset(o.dx * s, o.dy * s),
                      child: Center(
                        child: AnimatedContainer(
                          duration: gerak(context, 200),
                          width: s * .84,
                          height: s * .84,
                          alignment: Alignment.center,
                          decoration: BoxDecoration(shape: BoxShape.circle, color: ketemu.contains(i) ? const Color(0x553FBF7F) : null, border: ketemu.contains(i) ? Border.all(color: benarKuis, width: 4) : widget.b.salah.contains(i) ? Border.all(color: salahKuis, width: 3) : null),
                          child: Transform.scale(scale: o.s, child: Gb(o.n, s: s * .72, putar: o.p * pi / 180)),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
          ]),
        );
      }),
    ]);
  }
}

