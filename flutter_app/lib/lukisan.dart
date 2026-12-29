// Papan lukis Games Islami: kuas, ember, stiker, dan simetri di kanvas 720 x 720 (bagian kuas src/gi_studio.js).
// Goresan dicatat supaya bisa diputar ulang di panggung.
import 'dart:async';
import 'dart:math';
import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';

import 'karya.dart';
import 'kuis.dart';

const sisiLukis = 720.0;
const _kotak = Rect.fromLTWH(0, 0, sisiLukis, sisiLukis);

/// Path yang sudah diringkas menjadi M L Q C Z saja (uji/isi_main.mjs).
Path jalurRingkas(String d) {
  final t = d.split(' '), p = Path();
  var i = 0;
  double n() => double.parse(t[i++]);
  while (i < t.length) {
    switch (t[i++]) {
      case 'M':
        p.moveTo(n(), n());
      case 'L':
        p.lineTo(n(), n());
      case 'Q':
        p.quadraticBezierTo(n(), n(), n(), n());
      case 'C':
        p.cubicTo(n(), n(), n(), n(), n(), n());
      case 'Z':
        p.close();
    }
  }
  return p;
}

Path putusPutus(Path p, {double isi = 9, double sela = 7, double sampai = 1}) {
  final h = Path();
  for (final m in p.computeMetrics()) {
    for (var d = 0.0; d < m.length * sampai; d += isi + sela) {
      h.addPath(m.extractPath(d, min(d + isi, m.length * sampai)), Offset.zero);
    }
  }
  return h;
}

// ---------- gambar SVG ke kanvas ----------
final _svg = <String, Future<PictureInfo>>{};
Future<PictureInfo> _muatSvg(String isi) {
  final f = _svg[isi] ??= vg.loadPicture(SvgStringLoader(isi), null);
  f.then<void>((_) {}, onError: (Object _) => _svg.remove(isi));
  return f;
}

/// Gambar benda dari paket kuis, siap dilukis; null bila tidak ada.
Future<PictureInfo?> gambarBenda(String n) async {
  final isi = IsiKuis.gambar[n];
  return isi == null ? null : _muatSvg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">$isi</svg>');
}

String svgKertas(String isi) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300">$isi</svg>';
Future<PictureInfo> gambarKertas(String isi) => _muatSvg(svgKertas(isi));

void tempelGambar(Canvas c, PictureInfo g, Rect r) => c
  ..save()
  ..translate(r.left, r.top)
  ..scale(r.width / g.size.width, r.height / g.size.height)
  ..drawPicture(g.picture)
  ..restore();

// ---------- goresan ----------
/// [j] jenis kuas, [w] warna, [b] tebal, [s] benih acakan, [n] nama stiker, [p] titik yang dilewati jari.
class Goresan {
  Goresan({required this.j, required this.w, required this.b, required this.s, this.n = ''});
  final String j, n;
  final Color w;
  final double b;
  final int s;
  final List<Offset> p = [];
}

double Function() _acakan(int b) {
  var a = (b * 48271 + 11) % 2147483647;
  if (a == 0) a = 7;
  return () => (a = (a * 16807) % 2147483647) / 2147483647;
}

Paint _garis(Color w, double tebal) => Paint()
  ..color = w
  ..style = PaintingStyle.stroke
  ..strokeWidth = tebal
  ..strokeCap = StrokeCap.round
  ..strokeJoin = StrokeJoin.round;

/// Titik kecil banyak sekaligus dalam tiga kepekatan, supaya krayon dan semprot tetap lancar.
class _Serbuk {
  final _t = [<double>[], <double>[], <double>[]];
  void tambah(double x, double y, double pekat) => _t[(pekat * 3).floor().clamp(0, 2)].addAll([x, y]);
  void lukis(Canvas c, Color w, double ukuran, double a, double b) {
    for (final (i, l) in _t.indexed) {
      if (l.isNotEmpty) c.drawRawPoints(ui.PointMode.points, Float32List.fromList(l), Paint()..color = w.withValues(alpha: a + b * (i + .5) / 3)..strokeWidth = ukuran..strokeCap = StrokeCap.round);
    }
  }
}

/// Melukis goresan [g] dari titik ke-[i] sampai sebelum [k]; [d] = panjang yang sudah dilewati.
void _ruas(Canvas c, Goresan g, int i, int k, double d) {
  final p = g.p, awal = max(0, i - 1), jalur = Path()..moveTo(p[awal].dx, p[awal].dy);
  for (var j = i; j < k; j++) {
    jalur.lineTo(p[j].dx + .01, p[j].dy);
  }
  Iterable<(Offset, Offset, double, double Function())> potongan() sync* {
    for (var j = i; j < k; j++) {
      final a = p[max(0, j - 1)], b = p[j];
      yield (a, b, (b - a).distance, _acakan(g.s + j));
    }
  }

  switch (g.j) {
    case 'hapus':
      c.drawPath(jalur, _garis(const Color(0xFF000000), g.b * 2.4)..blendMode = BlendMode.dstOut);
    case 'krayon':
      final s = _Serbuk();
      for (final (a, b, pj, r) in potongan()) {
        final n = max(1, (pj / 3).ceil());
        for (var x = 0; x < n; x++) {
          final o = Offset.lerp(a, b, x / n)!;
          for (var y = 0; y < 7 + g.b * .55; y++) {
            final u = r() * 2 * pi, q = sqrt(r()) * g.b * .62;
            s.tambah(o.dx + q * cos(u), o.dy + q * sin(u), r());
          }
        }
      }
      s.lukis(c, g.w, 2.7, .25, .5);
    case 'neon':
      c
        ..drawPath(jalur, _garis(g.w, g.b * 1.3)..maskFilter = MaskFilter.blur(BlurStyle.normal, g.b * .85))
        ..drawPath(jalur, _garis(g.w, g.b * .8))
        ..drawPath(jalur, _garis(const Color(0xEBFFFFFF), max(2, g.b * .3)));
    case 'pelangi':
      var x = d;
      for (final (a, b, pj, _) in potongan()) {
        c.drawLine(a, b + const Offset(.01, 0), _garis(HSLColor.fromAHSL(1, (x * .7) % 360, .88, .56).toColor(), g.b));
        x += pj;
      }
    case 'kilau':
      c.drawPath(jalur, _garis(g.w, g.b));
      for (final (a, b, pj, r) in potongan()) {
        for (var x = 0; x < (pj / 14).ceil(); x++) {
          if (r() >= .8) continue;
          final o = Offset.lerp(a, b, r())! + Offset(r() - .5, r() - .5) * g.b * 1.9, u = 3 + r() * g.b * .34;
          c.drawPath(bintangPath(o.dx, o.dy, u, n: 4, dalam: .3), Paint()..color = const [Color(0xFFFFFFFF), Color(0xFFFFF1A8), Color(0xFFFFD95A)][min(2, (r() * 3).floor())]);
        }
      }
    case 'semprot':
      final s = _Serbuk();
      for (final (a, b, pj, r) in potongan()) {
        for (var x = 0; x < ((pj + 6) / 5).ceil() * 9; x++) {
          final o = Offset.lerp(a, b, r())!, u = r() * 2 * pi, q = r() * g.b * 1.7;
          s.tambah(o.dx + q * cos(u), o.dy + q * sin(u), r());
        }
      }
      s.lukis(c, g.w, 4.2, .35, .4);
    case 'pena':
      final u = Offset(cos(-pi / 4), sin(-pi / 4)) * (g.b / 2), isi = Paint()..color = g.w, tepi = _garis(g.w, 2);
      for (final (a, b, _, _) in potongan()) {
        final h = Path()..addPolygon([a - u, a + u, b + u, b - u], true);
        c
          ..drawPath(h, isi)
          ..drawPath(h, tepi);
      }
    default:
      c.drawPath(jalur, _garis(g.w, g.b));
  }
}

/// Mengulang lukisan ke [n] arah: 2 = cermin kiri kanan, 6 dan 8 = berputar.
void _tiru(Canvas c, int n, void Function() f) {
  if (n < 2) return f();
  if (n == 2) {
    f();
    c
      ..save()
      ..translate(sisiLukis, 0)
      ..scale(-1, 1);
    f();
    c.restore();
    return;
  }
  for (var i = 0; i < n; i++) {
    c
      ..save()
      ..translate(sisiLukis / 2, sisiLukis / 2)
      ..rotate(i * 2 * pi / n);
    if (i.isOdd) c.scale(1, -1);
    c.translate(-sisiLukis / 2, -sisiLukis / 2);
    f();
    c.restore();
  }
}

// ---------- ember ----------
/// Mengisi daerah yang tertutup garis dari titik (x, y) dengan warna [w] (RGBA8888, alpha dasar).
Uint8List siramWarna((Uint8List, int, int, int, int) a) {
  final (isi, sisi, x, y, w) = a;
  final d = Uint32List.sublistView(isi);
  if (x < 0 || y < 0 || x >= sisi || y >= sisi) return isi;
  final baru = 0xff000000 | ((w & 255) << 16) | (w & 0xff00) | ((w >> 16) & 255), a0 = d[y * sisi + x], a1 = a0 >> 24, kosong = a1 < 40;
  if (a0 == baru) return isi;
  int s(int v, int i) => (v >> i) & 255;
  bool beda(int v) => kosong ? s(v, 24) >= 150 : (s(v, 0) - s(a0, 0)).abs() + (s(v, 8) - s(a0, 8)).abs() + (s(v, 16) - s(a0, 16)).abs() + (s(v, 24) - a1).abs() > 90;
  final n = sisi * sisi, lihat = Uint8List(n), tumpuk = <int>[y * sisi + x];
  lihat[tumpuk.first] = 1;
  void cek(int j) {
    if (lihat[j] != 0) return;
    if (beda(d[j])) {
      lihat[j] = 2;
    } else {
      lihat[j] = 1;
      tumpuk.add(j);
    }
  }

  while (tumpuk.isNotEmpty) {
    final i = tumpuk.removeLast(), p = i % sisi;
    if (p > 0) cek(i - 1);
    if (p < sisi - 1) cek(i + 1);
    if (i >= sisi) cek(i - sisi);
    if (i < n - sisi) cek(i + sisi);
  }
  for (var i = 0; i < n; i++) {
    if (lihat[i] == 1 && !kosong) d[i] = baru;
    if (lihat[i] == 0 || !kosong) continue;
    // tepi garis yang tembus pandang ikut terisi supaya tidak ada celah putih; isi gambar sudah dikalikan alpha
    final al = d[i] >> 24;
    if (al == 255) continue;
    int k(int g) => min(255, s(d[i], g) + (s(baru, g) * (255 - al) / 255).round());
    d[i] = 0xff000000 | (k(16) << 16) | (k(8) << 8) | k(0);
  }
  return isi;
}

Future<ui.Image> gambarDariBita(Uint8List b, int w, int h) {
  final j = Completer<ui.Image>();
  ui.decodeImageFromPixels(b, w, h, ui.PixelFormat.rgba8888, j.complete);
  return j.future;
}

// ---------- papan ----------
/// Lapisan gambar yang tembus pandang: satu gambar dasar ditambah goresan baru yang belum disatukan.
class Lukisan extends ChangeNotifier {
  Lukisan({this.simetri = 1});
  final int simetri;
  final goresan = <Goresan>[];
  final stiker = <String, PictureInfo>{};
  final _jejak = <(ui.Image?, List<ui.Picture>)>[];
  ui.Image? _dasar;
  List<ui.Picture> _tunda = const [];
  int _versi = 0;
  bool _satukan = false, _tutup = false;

  /// Ember sedang menghitung; sentuhan menunggu.
  bool sibuk = false;
  bool get bisaUrung => _jejak.isNotEmpty && !sibuk;

  Future<void> muatStiker(Iterable<String> l) async {
    for (final n in l) {
      final g = await gambarBenda(n);
      if (g != null) stiker[n] = g;
    }
  }

  void ingat() {
    _jejak.add((_dasar, _tunda));
    if (_jejak.length > 10) _jejak.removeAt(0);
  }

  void urung() {
    if (!bisaUrung) return;
    final (d, t) = _jejak.removeLast();
    _versi++;
    _dasar = d;
    _tunda = t;
    if (goresan.isNotEmpty) goresan.removeLast();
    notifyListeners();
  }

  /// Menambah lukisan [g] dari titik ke-[i] sampai sebelum [k]. Mengembalikan panjang yang sudah dilewati.
  double gores(Goresan g, int i, int k, [double d = 0]) {
    final r = ui.PictureRecorder(), c = Canvas(r, _kotak);
    if (g.j == 'stiker') {
      final s = stiker[g.n], p = g.p.first;
      if (s != null) _tiru(c, simetri, () => tempelGambar(c, s, Rect.fromCenter(center: p, width: g.b * 6, height: g.b * 6)));
    } else {
      _tiru(c, simetri, () => _ruas(c, g, i, k, d));
    }
    _tunda = [..._tunda, r.endRecording()];
    if (_tunda.length > 24) unawaited(satukan());
    if (!_tutup) notifyListeners();
    for (var j = max(1, i); j < k; j++) {
      d += (g.p[j] - g.p[j - 1]).distance;
    }
    return d;
  }

  void lukis(Canvas c, [double skala = 1]) {
    c
      ..save()
      ..scale(skala)
      ..saveLayer(_kotak, Paint());
    if (_dasar != null) c.drawImage(_dasar!, Offset.zero, Paint());
    for (final p in _tunda) {
      c.drawPicture(p);
    }
    c
      ..restore()
      ..restore();
  }

  /// Semua goresan dijadikan satu gambar di belakang layar supaya melukis tetap ringan.
  Future<void> satukan() async {
    if (_satukan || _tunda.isEmpty) return;
    _satukan = true;
    final v = _versi, n = _tunda.length;
    try {
      final g = await gambarkan(sisiLukis.toInt(), sisiLukis.toInt(), lukis);
      if (v != _versi || _tutup) return g.dispose();
      _dasar = g;
      _tunda = _tunda.sublist(n);
      notifyListeners();
    } finally {
      _satukan = false;
    }
  }

  Future<ui.Image> gambar() => gambarkan(sisiLukis.toInt(), sisiLukis.toInt(), lukis);

  Future<void> siram(Goresan g) async {
    if (sibuk) return;
    sibuk = true;
    notifyListeners();
    try {
      final v = _versi, a = await gambar(), b = (await a.toByteData())!.buffer.asUint8List(), p = g.p.first;
      a.dispose();
      final h = await compute(siramWarna, (b, sisiLukis.toInt(), p.dx.floor(), p.dy.floor(), g.w.toARGB32() & 0xffffff));
      final jadi = await gambarDariBita(h, sisiLukis.toInt(), sisiLukis.toInt());
      if (v != _versi || _tutup) return jadi.dispose();
      _versi++;
      _dasar = jadi;
      _tunda = const [];
    } finally {
      sibuk = false;
      if (!_tutup) notifyListeners();
    }
  }

  /// Kotak pas sekeliling goresan, untuk panggung.
  Future<Rect> tepi() async {
    const n = 180, f = sisiLukis / n;
    final g = await gambarkan(n, n, (c) => lukis(c, n / sisiLukis)), d = (await g.toByteData())!;
    g.dispose();
    var a = n, b = n, p = 0, q = 0;
    for (var y = 0; y < n; y++) {
      for (var x = 0; x < n; x++) {
        if (d.getUint8((y * n + x) * 4 + 3) <= 20) continue;
        a = min(a, x);
        p = max(p, x);
        b = min(b, y);
        q = max(q, y);
      }
    }
    return p <= a ? _kotak : Rect.fromLTRB((a - 1) * f, (b - 1) * f, (p + 2) * f, (q + 2) * f).intersect(_kotak);
  }

  @override
  void dispose() {
    _tutup = true;
    super.dispose();
  }
}

class PelukisLukisan extends CustomPainter {
  PelukisLukisan(this.l, {this.potong}) : super(repaint: l);
  final Lukisan l;
  final Rect? potong;

  @override
  void paint(Canvas c, Size z) {
    final k = potong ?? _kotak, s = z.width / k.width;
    c
      ..save()
      ..scale(s)
      ..translate(-k.left, -k.top);
    l.lukis(c);
    c.restore();
  }

  @override
  bool shouldRepaint(PelukisLukisan o) => o.l != l || o.potong != potong;
}
