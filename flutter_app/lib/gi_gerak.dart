// Permainan gerak jari (src/gi_gerak.js): Jalan berliku, Tangkap buah, Beri makan, Puzzle, Kartu kembar, Cari benda, dan Pecah balon.
// Semua bisa dimainkan dengan satu jari; yang diseret juga bisa cukup diketuk (benda, lalu tujuannya).
import 'dart:async';
import 'dart:math';

import 'package:flutter/scheduler.dart';

import 'adegan.dart';
import 'bagian_kuis.dart';
import 'gi.dart';
import 'layar_gi.dart';
import 'layar_permainan.dart' show Goyang;
import 'kembali.dart';
import 'material.dart';
import 'suara_kuis.dart';
import 'tema.dart';

final Map<String, JenisGi> gerakGi = {
  'labirin': JenisGi<QLabirin>((k, d, m, l) => buatLabirinSemua(k, d), (b, q) => _Labirin(b, q)),
  'tangkap': JenisGi<QTangkap>((k, d, m, l) => buatTangkap(k, d), (b, q) => _Tangkap(b, q)),
  'makan': JenisGi<QMakan>((k, d, m, l) => buatMakan(k, d), (b, q) => _Makan(b, q), tanya: (q) => q.l.length == 1 ? kalimatAntar(q.l.first) : 'Antar makanan ke teman yang lapar!'),
  'puzzle': JenisGi<QPuzzle>((k, d, m, l) => buatPuzzle(k, d), (b, q) => _Puzzle(b, q)),
  'kembar': JenisGi<QKembar>((k, d, m, l) => buatKembar(k, d), (b, q) => _Kembar(b, q)),
  'cari': JenisGi<QCari>((k, d, m, l) => buatCari(k, d), (b, q) => _Cari(b, q)),
  'balon': JenisGi<QBalon>((k, d, m, l) => buatBalon(k, d), (b, q) => _Balon(b, q), tanya: (q) => 'Pecahkan balon ${q.w}!'),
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

// ---------- tangkap buah ----------
class _Jatuh {
  _Jatuh(this.n, this.jebak, this.x, this.v, this.p);
  final String n;
  final bool jebak;
  final double x, v, p;
  double y = -.14;
  bool kena = false;
}

class _Tangkap extends StatefulWidget {
  const _Tangkap(this.b, this.q);
  final BabakGi b;
  final QTangkap q;

  @override
  State<_Tangkap> createState() => _TangkapState();
}

class _TangkapState extends State<_Tangkap> with SingleTickerProviderStateMixin {
  late final Ticker _t = createTicker(_langkah);
  final acak = Random(), l = <_Jatuh>[];
  double x = .5, tunggu = 0;
  Duration lalu = Duration.zero;
  int dapat = 0, hap = 0;

  @override
  void initState() {
    super.initState();
    _t.start();
  }

  @override
  void dispose() {
    _t.dispose();
    super.dispose();
  }

  void _langkah(Duration kini) {
    final q = widget.q, dt = min(50, (kini - lalu).inMicroseconds / 1000).toDouble();
    lalu = kini;
    if (dapat >= q.n) return;
    tunggu += dt;
    if (tunggu > q.jeda || (l.isEmpty && tunggu > 400)) {
      tunggu = 0;
      final jebak = acak.nextDouble() < q.jebak;
      l.add(_Jatuh(jebak ? bukanBuah[acak.nextInt(bukanBuah.length)] : q.b[acak.nextInt(q.b.length)], jebak, .09 + acak.nextDouble() * .82, q.v * (.85 + acak.nextDouble() * .35), acak.nextDouble() * 6));
    }
    for (final o in l) {
      o.y += o.v * dt / 1000;
      if (o.kena || o.y < .7 || o.y > .84 || (o.x - x).abs() >= q.lebar) continue;
      o.kena = true;
      if (o.jebak) {
        widget.b.coba(o);
        continue;
      }
      dapat++;
      hap++;
      SuaraKuis.bunyi('kata', dapat % 8);
      SuaraKuis.getar();
      if (dapat % 4 == 1 && dapat < q.n) SuaraKuis.bicara('Hap!');
      if (dapat >= q.n) widget.b.benar(const [], 2300);
    }
    l.removeWhere((o) => o.kena || o.y > 1.05);
    setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    final q = widget.q;
    return ClipRRect(
      borderRadius: BorderRadius.circular(28),
      child: SizedBox(
        height: min(520, MediaQuery.sizeOf(context).height * .6),
        child: LayoutBuilder(builder: (context, b) {
          final w = b.maxWidth, h = b.maxHeight;
          return Semantics(
            label: 'Geser keranjang untuk menangkap buah',
            child: BidangJari(
              key: const Key('tangkap'),
              geser: (o) => setState(() => x = (o.dx / w).clamp(.1, .9).toDouble()),
              child: Stack(children: [
                const Positioned.fill(child: DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0xFF8FD3F2), Color(0xFFDDF3E0), Color(0xFFA9D48C)], stops: [0, .78, .79])))),
                for (final o in l) Positioned(left: o.x * w - 32, top: o.y * h, child: Transform.rotate(angle: sin(o.y * 5 + o.p) * .24, child: Gb(o.n, s: 64))),
                Positioned(
                  left: x * w - 62,
                  top: h * .78,
                  child: TweenAnimationBuilder<double>(key: ValueKey(hap), tween: Tween(begin: hap == 0 ? 0 : 1, end: 0), duration: gerak(context, 260), builder: (_, v, a) => Transform.scale(scale: 1 + v * .14, child: a), child: const CustomPaint(size: Size(124, 80), painter: _Keranjang())),
                ),
                Positioned(left: 14, top: 14, child: Container(padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6), decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(18)), child: Text('$dapat dari ${q.n}', key: const Key('tangkap-dapat'), style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w900, color: Color(0xFF1B2B25))))),
              ]),
            ),
          );
        }),
      ),
    );
  }
}

class _Keranjang extends CustomPainter {
  const _Keranjang();

  @override
  void paint(Canvas c, Size z) {
    c.scale(z.width / 120);
    Paint g(Color w, double t) => Paint()..style = PaintingStyle.stroke..strokeWidth = t..color = w;
    c.drawPath(Path()..moveTo(14, 22)..quadraticBezierTo(60, -22, 106, 22), g(const Color(0xFF7A4A22), 7));
    c.drawPath(Path()..moveTo(6, 22)..lineTo(114, 22)..lineTo(101, 68)..quadraticBezierTo(99, 76, 91, 76)..lineTo(29, 76)..quadraticBezierTo(21, 76, 19, 68)..close(), Paint()..color = const Color(0xFFC98A45));
    c.drawPath(Path()..moveTo(10, 38)..lineTo(110, 38)..moveTo(15, 54)..lineTo(105, 54)..moveTo(36, 24)..lineTo(42, 74)..moveTo(60, 24)..lineTo(60, 74)..moveTo(84, 24)..lineTo(78, 74), g(const Color(0xFFA56A2C), 4));
    c.drawRRect(RRect.fromRectAndRadius(const Rect.fromLTWH(2, 16, 116, 13), const Radius.circular(6.5)), Paint()..color = const Color(0xFFE0A55D));
  }

  @override
  bool shouldRepaint(_Keranjang o) => false;
}

// ---------- beri makan ----------
class _Makan extends StatefulWidget {
  const _Makan(this.b, this.q);
  final BabakGi b;
  final QMakan q;

  @override
  State<_Makan> createState() => _MakanState();
}

class _MakanState extends State<_Makan> {
  final kenyang = <String>[];
  String? pilih;
  String geleng = '';
  int ke = 0;

  void _antar(String m, String h) {
    if (widget.b.ok || kenyang.contains(h)) return;
    final x = widget.q.l.firstWhere((b) => b.h == h);
    if (x.m != m) {
      setState(() {
        pilih = null;
        geleng = h;
        ke++;
      });
      return widget.b.coba('$h$m$ke');
    }
    setState(() {
      pilih = null;
      kenyang.add(h);
    });
    SuaraKuis.bunyi('kata', kenyang.length + 2);
    SuaraKuis.getar();
    kenyang.length == widget.q.l.length ? widget.b.benar(const ['Nyam, nyam! Terima kasih!'], 2500) : SuaraKuis.bicara('Nyam, nyam! Terima kasih!');
  }

  @override
  Widget build(BuildContext context) {
    final q = widget.q, n = q.l.length;
    return Column(children: [
      jajarGi(kolom: n == 1 ? 1 : 2, [
        for (final x in q.l)
          DragTarget<String>(
            onAcceptWithDetails: (d) => _antar(d.data, x.h),
            builder: (context, siap, _) {
              final sudah = kenyang.contains(x.h);
              return Goyang(
                ke: geleng == x.h ? ke : 0,
                child: PilihGi(
                  key: Key('hewan-${x.h}'),
                  label: '${x.n}, ${sudah ? 'sudah kenyang' : 'lapar'}',
                  tinggi: n == 1 ? 210 : 150,
                  nada: sudah ? 'benar' : '',
                  warna: siap.isNotEmpty || pilih != null && !sudah ? const Wl(0xFFFFF3CF) : null,
                  ketuk: () {
                    if (pilih case final String p) _antar(p, x.h);
                  },
                  child: Stack(clipBehavior: Clip.none, alignment: Alignment.center, children: [
                    Gb(x.h, s: n == 1 ? 160 : 104),
                    Positioned(right: -10, top: -8, child: Container(width: 52, height: 52, alignment: Alignment.center, decoration: BoxDecoration(color: Colors.white, shape: BoxShape.circle, border: Border.all(color: sudah ? benarKuis : kuningTua, width: 3)), child: sudah ? Gb(x.m, s: 34) : const Text('?', style: TextStyle(fontSize: 26, fontWeight: FontWeight.w900, color: Color(0xFF7A4E00))))),
                  ]),
                ),
              );
            },
          ),
      ]),
      const SizedBox(height: 12),
      Wrap(alignment: WrapAlignment.center, spacing: 14, runSpacing: 14, children: [
        for (final m in q.m)
          () {
            final habis = q.l.any((x) => x.m == m && kenyang.contains(x.h)), kotak = AnimatedContainer(duration: gerak(context, 150), width: 96, height: 96, alignment: Alignment.center, decoration: BoxDecoration(color: pilih == m ? const Wl(0xFFFFE9AE) : Warna.kartu, borderRadius: BorderRadius.circular(26), border: Border.all(color: pilih == m ? kuningTua : Warna.garisTipis, width: pilih == m ? 3 : 1.5)), child: Gb(m, s: 70));
            return Opacity(
              opacity: habis ? .25 : 1,
              child: IgnorePointer(
                ignoring: habis,
                child: Semantics(
                  button: true,
                  selected: pilih == m,
                  label: m,
                  child: GestureDetector(
                    key: Key('makanan-$m'),
                    onTap: () {
                      SuaraKuis.bunyi('ketuk');
                      setState(() => pilih = pilih == m ? null : m);
                    },
                    child: TanpaGeserKembali(child: Draggable<String>(data: m, feedback: Gb(m, s: 88), childWhenDragging: Opacity(opacity: .3, child: kotak), child: kotak)),
                  ),
                ),
              ),
            );
          }(),
      ]),
      ketGi('Seret makanannya, atau ketuk makanan lalu hewannya.'),
    ]);
  }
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

// ---------- pecah balon ----------
class _Balon extends StatefulWidget {
  const _Balon(this.b, this.q);
  final BabakGi b;
  final QBalon q;

  @override
  State<_Balon> createState() => _BalonState();
}

class _BalonState extends State<_Balon> {
  final pecah = <int>{};
  int goyang = -1, ke = 0;
  Timer? _t;

  @override
  void dispose() {
    _t?.cancel();
    super.dispose();
  }

  void _ketuk(int i) {
    final q = widget.q;
    if (widget.b.ok || pecah.contains(i) || pecah.length == q.n) return;
    if (q.b[i] != q.w) {
      SuaraKuis.bunyi('salah');
      SuaraKuis.getar(true);
      return setState(() {
        goyang = i;
        ke++;
      });
    }
    setState(() => pecah.add(i));
    SuaraKuis.bunyi('letus');
    SuaraKuis.getar();
    if (pecah.length == q.n) {
      _t = Timer(const Duration(milliseconds: 260), widget.b.benar);
    } else {
      SuaraKuis.bicara(angkaGi[pecah.length - 1], 120);
    }
  }

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(gradient: const LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0xFF8FD3F2), Color(0xFFE6F6FD)]), borderRadius: BorderRadius.circular(28)),
        child: LayoutBuilder(builder: (context, c) {
          final s = c.maxWidth / 3;
          return Wrap(alignment: WrapAlignment.center, runSpacing: 6, children: [
            for (final (i, w) in widget.q.b.indexed)
              SizedBox(
                width: s,
                height: s * 1.36,
                child: Semantics(
                  button: true,
                  label: 'Balon $w',
                  child: Goyang(
                    ke: goyang == i ? ke : 0,
                    child: GestureDetector(
                      key: Key('balon-$i'),
                      behavior: HitTestBehavior.opaque,
                      onTap: () => _ketuk(i),
                      child: TweenAnimationBuilder<double>(tween: Tween(end: pecah.contains(i) ? 1 : 0), duration: gerak(context, 300), builder: (_, v, __) => CustomPaint(painter: _LukisBalon(warnaRupa[w]!, v))),
                    ),
                  ),
                ),
              ),
          ]);
        }),
      );
}

class _LukisBalon extends CustomPainter {
  const _LukisBalon(this.w, this.pecah);
  final Color w;
  final double pecah;

  @override
  void paint(Canvas c, Size z) {
    final s = min(z.width / 86, z.height / 124);
    c
      ..translate((z.width - 80 * s) / 2, 0)
      ..scale(s);
    final cat = Paint()..color = w;
    if (pecah > 0) {
      if (pecah >= 1) return;
      for (var k = 0; k < 8; k++) {
        final a = k * pi / 4, r = 22 + pecah * 34;
        c.drawCircle(Offset(40 + cos(a) * r, 43 + sin(a) * r), 7 * (1 - pecah), cat);
      }
      return;
    }
    c.drawPath(Path()..moveTo(40, 84)..cubicTo(33, 96, 48, 100, 40, 120), Paint()..style = PaintingStyle.stroke..strokeWidth = 2.5..strokeCap = StrokeCap.round..color = const Color(0xFF8A979F));
    c.drawPath(Path()..moveTo(34, 88)..lineTo(46, 88)..lineTo(40, 79)..close(), cat);
    c.drawOval(const Rect.fromLTWH(6, 3, 68, 80), cat);
    c
      ..save()
      ..translate(28, 27)
      ..rotate(24 * pi / 180)
      ..drawOval(const Rect.fromLTWH(-8, -12, 16, 24), Paint()..color = const Color(0x80FFFFFF))
      ..restore();
  }

  @override
  bool shouldRepaint(_LukisBalon o) => o.pecah != pecah || o.w != w;
}
