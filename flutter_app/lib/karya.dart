// Karyaku: hasil menggambar, mewarnai, dan menulis disimpan di HP ini saja, tidak dikirim ke mana pun (src/gi_karya.js).
// Tiap karya bisa disimpan sebagai gambar atau PDF satu halaman berbingkai; beberapa karya bisa dijadikan satu buku PDF.
import 'dart:convert';
import 'dart:io';
import 'dart:math';
import 'dart:ui' as ui;

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:share_plus/share_plus.dart';

import 'berkas.dart';
import 'jpeg.dart';

typedef Karya = ({String id, int t, String j, String jn, int w, int h, Uint8List g});

/// Menggambar di kanvas [w] x [h] menjadi satu gambar.
Future<ui.Image> gambarkan(int w, int h, void Function(Canvas) f) {
  final r = ui.PictureRecorder();
  f(Canvas(r, Rect.fromLTWH(0, 0, w.toDouble(), h.toDouble())));
  final p = r.endRecording();
  return p.toImage(w, h).whenComplete(p.dispose);
}

Future<ui.Image> bukaGambar(Uint8List isi) async => (await (await ui.instantiateImageCodec(isi)).getNextFrame()).image;

abstract final class Karyaku {
  static const batas = 60;
  static final berubah = ValueNotifier(0);
  static List<Karya>? _l;

  static Future<File> _daftar() async => File('${(await Berkas.folder('karya')).path}/daftar.json');

  /// Semua karya, yang terbaru dulu.
  static Future<List<Karya>> semua() async {
    if (_l != null) return _l!;
    if (Berkas.uji) return _l = [];
    final f = await _daftar(), out = <Karya>[];
    try {
      if (f.existsSync()) {
        for (final x in (jsonDecode(await f.readAsString()) as List).cast<Map>()) {
          final g = File('${f.parent.path}/${x['id']}.jpg');
          if (g.existsSync()) out.add((id: '${x['id']}', t: (x['t'] as num).toInt(), j: '${x['j']}', jn: '${x['jn']}', w: (x['w'] as num).toInt(), h: (x['h'] as num).toInt(), g: await g.readAsBytes()));
        }
      }
    } catch (e) {
      debugPrint('karya: $e');
    }
    return _l = out..sort((a, b) => b.t - a.t);
  }

  static Future<void> _catat() async {
    berubah.value++;
    if (Berkas.uji) return;
    await (await _daftar()).writeAsString(jsonEncode([for (final k in _l!) {'id': k.id, 't': k.t, 'j': k.j, 'jn': k.jn, 'w': k.w, 'h': k.h}]));
  }

  /// Menyimpan satu gambar di atas kertas putih, sisi terpanjang 1200.
  static Future<Karya> simpan(ui.Image kv, String j, String jn) async {
    final l = await semua(), s = min(1.0, 1200 / max(kv.width, kv.height)), w = (kv.width * s).round(), h = (kv.height * s).round();
    final g = await gambarkan(w, h, (c) {
      c.drawColor(const Color(0xFFFFFFFF), BlendMode.src);
      c.drawImageRect(kv, Rect.fromLTWH(0, 0, kv.width.toDouble(), kv.height.toDouble()), Rect.fromLTWH(0, 0, w.toDouble(), h.toDouble()), Paint()..filterQuality = FilterQuality.medium);
    });
    final isi = await jpegDari(g, mutu: 90, maks: 900000), t = DateTime.now().millisecondsSinceEpoch;
    g.dispose();
    final k = (id: '${t.toRadixString(36)}${Random().nextInt(9999).toRadixString(36)}', t: t, j: j, jn: jn, w: w, h: h, g: isi);
    if (!Berkas.uji) await File('${(await Berkas.folder('karya')).path}/${k.id}.jpg').writeAsBytes(isi);
    l.insert(0, k);
    while (l.length > batas) {
      await _buang(l.removeLast());
    }
    await _catat();
    return k;
  }

  static Future<void> _buang(Karya k) async {
    if (Berkas.uji) return;
    final f = File('${(await Berkas.folder('karya')).path}/${k.id}.jpg');
    if (f.existsSync()) await f.delete();
  }

  static Future<void> hapus(Karya k) async {
    (await semua()).removeWhere((x) => x.id == k.id);
    await _buang(k);
    await _catat();
  }

  @visibleForTesting
  static void ulang() => _l = null;
}

// ---------- halaman A4 berbingkai ----------
const _lb = 1240.0, _tg = 1754.0;
const bingkaiKarya = [('galeri', 'Galeri', 0xFFC79A3C), ('taman', 'Taman', 0xFF5DB84E), ('malam', 'Malam', 0xFF28407A), ('polos', 'Polos', 0xFF5E6E7A)];
double Function() _acak(int b) {
  var a = b;
  return () => (a = (a * 16807) % 2147483647) / 2147483647;
}

Path bintangPath(double a, double b, double r, {int n = 5, double dalam = .45}) => Path()..addPolygon([for (var i = 0; i < n * 2; i++) Offset(a + (i.isOdd ? r * dalam : r) * cos(-pi / 2 + i * pi / n), b + (i.isOdd ? r * dalam : r) * sin(-pi / 2 + i * pi / n))], true);

void _bunga(Canvas c, double a, double b, double r, Color w) {
  for (var i = 0; i < 6; i++) {
    c.drawCircle(Offset(a + r * .62 * cos(i * pi / 3), b + r * .62 * sin(i * pi / 3)), r * .42, Paint()..color = w);
  }
  c.drawCircle(Offset(a, b), r * .36, Paint()..color = const Color(0xFFF8D24A));
}

void _daun(Canvas c, double a, double b, double r, double s) => c
  ..save()
  ..translate(a, b)
  ..rotate(s)
  ..drawPath(Path()..quadraticBezierTo(r * .6, -r * .5, r * 1.3, 0)..quadraticBezierTo(r * .6, r * .5, 0, 0), Paint()..color = r.floor().isOdd ? const Color(0xFF5DB84E) : const Color(0xFF3F9C4B))
  ..restore();

void _latar(Canvas c, String b) {
  final r = _acak(97);
  const kotak = Rect.fromLTWH(0, 0, _lb, _tg);
  Paint isi(Color w) => Paint()..color = w;
  Paint turun(List<Color> w) => Paint()..shader = LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: w).createShader(kotak);
  switch (b) {
    case 'galeri':
      c.drawRect(kotak, turun(const [Color(0xFFF3E7D3), Color(0xFFE6D3B4)]));
      c.drawPath(Path()..addPolygon(const [Offset(420, 0), Offset(820, 0), Offset(1180, 1300), Offset(60, 1300)], true), isi(const Color(0x59FFFFFF)));
      c.drawRect(const Rect.fromLTWH(0, _tg - 170, _lb, 170), isi(const Color(0xFFB98A5B)));
      c.drawRect(const Rect.fromLTWH(0, _tg - 196, _lb, 34), isi(const Color(0xFFFBF4E8)));
    case 'taman':
      c.drawRect(kotak, isi(const Color(0xFFEFFAEA)));
      const wb = [Color(0xFFF08DB5), Color(0xFFF59A2F), Color(0xFF8A4FB8), Color(0xFFE5493B), Color(0xFF4FB3DF)];
      for (var i = 0; i < 64; i++) {
        final sisi = i % 4, u = r(), a = sisi < 2 ? u * _lb : sisi == 2 ? r() * 74 : _lb - r() * 74, y = sisi == 0 ? r() * 74 : sisi == 1 ? _tg - r() * 74 : u * _tg;
        _daun(c, a, y, 40.0 + (r() * 24).floor(), r() * 6.3);
        if (i.isOdd) _bunga(c, a, y, 34 + r() * 20, wb[(r() * 5).floor()]);
      }
    case 'malam':
      c.drawRect(kotak, turun(const [Color(0xFF152452), Color(0xFF4B4C93)]));
      for (var i = 0; i < 90; i++) {
        c.drawPath(bintangPath(r() * _lb, r() * _tg, 5 + r() * 15), isi(const [Color(0xFFFFF3C4), Color(0xFFFFE08A), Color(0xFFC9D6FF)][i % 3]));
      }
      c.drawCircle(const Offset(1090, 130), 78, isi(const Color(0xFFFFE9A6)));
      c.drawCircle(const Offset(1126, 108), 70, isi(const Color(0xFF1C2C5E)));
    default:
      c.drawRect(kotak, isi(const Color(0xFFFFFFFF)));
  }
}

/// Satu baris teks yang dikecilkan sampai muat.
void tulisMuat(Canvas c, String t, double a, double b, double u, Color w, double lebar) {
  TextPainter tp;
  do {
    tp = TextPainter(text: TextSpan(text: t, style: TextStyle(fontSize: u, fontWeight: FontWeight.w800, color: w)), textDirection: TextDirection.ltr, maxLines: 1)..layout();
    u -= 2;
  } while (tp.width > lebar && u > 18);
  tp.paint(c, Offset(a - tp.width / 2, b - tp.height * .78));
}

void _bayang(Canvas c, RRect r, double tebal) => c.drawRRect(r.shift(Offset(0, tebal / 2)), Paint()..color = const Color(0x55281909)..maskFilter = MaskFilter.blur(BlurStyle.normal, tebal / 2));

void _lukisan(Canvas c, ui.Image g, Rect k, String bk) {
  Paint isi(Color w) => Paint()..color = w;
  if (bk == 'galeri') {
    final r = k.inflate(44);
    _bayang(c, RRect.fromRectAndRadius(r, const Radius.circular(10)), 34);
    c.drawRRect(RRect.fromRectAndRadius(r, const Radius.circular(10)), Paint()..shader = const LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [Color(0xFFE9C368), Color(0xFFB98427), Color(0xFFEFCF7C)]).createShader(r));
    c.drawRect(r.deflate(13), Paint()..style = PaintingStyle.stroke..strokeWidth = 4..color = const Color(0x8C5A3708));
    c.drawRect(k.inflate(16), isi(const Color(0xFFFFFDF7)));
  } else {
    final polos = bk == 'polos', r = RRect.fromRectAndRadius(k.inflate(polos ? 5 : 22), Radius.circular(polos ? 14 : 30));
    if (!polos) _bayang(c, r, 34);
    c.drawRRect(r, isi(polos ? const Color(0xFFC6D0D7) : const Color(0xFFFFFFFF)));
  }
  c.drawImageRect(g, Rect.fromLTWH(0, 0, g.width.toDouble(), g.height.toDouble()), k, Paint()..filterQuality = FilterQuality.medium);
}

/// Satu halaman karya berbingkai.
Future<ui.Image> halamanKarya(Karya k, String bk, String oleh) async {
  final g = await bukaGambar(k.g), galeri = bk == 'galeri', mw = galeri ? 960.0 : 1010.0, mh = galeri ? 1160.0 : 1250.0, s = min(mw / g.width, mh / g.height), w = g.width * s, h = g.height * s, b = 130 + (mh - h) / 2;
  final hasil = await gambarkan(_lb.toInt(), _tg.toInt(), (c) {
    _latar(c, bk);
    _lukisan(c, g, Rect.fromLTWH((_lb - w) / 2, b, w, h), bk);
    final y = galeri ? min(b + h + 108, 1340.0) : min(b + h + 70, 1430.0);
    const lp = 760.0;
    if (galeri || bk == 'taman') {
      final r = RRect.fromRectAndRadius(Rect.fromLTWH((_lb - lp) / 2, y, lp, oleh.isEmpty ? 116 : 170), const Radius.circular(16));
      _bayang(c, r, 16);
      c.drawRRect(r, Paint()..color = const Color(0xFFFFFFFF));
    }
    tulisMuat(c, k.j, _lb / 2, y + 74, 54, bk == 'malam' ? const Color(0xFFFFF3C4) : const Color(0xFF24323E), lp - 60);
    if (oleh.isNotEmpty) tulisMuat(c, 'Karya $oleh', _lb / 2, y + 132, 36, bk == 'malam' ? const Color(0xFFD5DCFF) : const Color(0xFF6A5A3A), lp - 60);
  });
  g.dispose();
  return hasil;
}

Future<ui.Image> _sampul(List<Karya> l, String bk, String oleh) async {
  final g = [for (final k in l.take(4)) await bukaGambar(k.g)];
  final p = switch (g.length) { 1 => const [(.5, 1090.0, 0.0, 760.0)], 2 => const [(.33, 960.0, -6.0, 600.0), (.67, 1240.0, 5.0, 600.0)], _ => const [(.3, 860.0, -7.0, 520.0), (.7, 900.0, 6.0, 520.0), (.32, 1370.0, 5.0, 520.0), (.7, 1390.0, -5.0, 520.0)] };
  final hasil = await gambarkan(_lb.toInt(), _tg.toInt(), (c) {
    final malam = bk == 'malam';
    _latar(c, bk == 'polos' ? 'taman' : bk);
    for (final (i, q) in g.indexed) {
      final (a, b, r, u) = p[i];
      final s = u / max(q.width, q.height);
      c
        ..save()
        ..translate(a * _lb, b)
        ..rotate(r * pi / 180);
      _lukisan(c, q, Rect.fromCenter(center: Offset.zero, width: q.width * s, height: q.height * s), 'foto');
      c.restore();
    }
    final r = RRect.fromRectAndRadius(Rect.fromLTWH(130, 130, 980, oleh.isEmpty ? 240 : 330), const Radius.circular(44));
    _bayang(c, r, 20);
    c.drawRRect(r, Paint()..color = malam ? const Color(0xFF24377A) : const Color(0xFFFFFFFF));
    tulisMuat(c, 'Buku Karyaku', _lb / 2, 290, 128, malam ? const Color(0xFFFFE08A) : const Color(0xFFC2542B), 900);
    if (oleh.isNotEmpty) tulisMuat(c, oleh, _lb / 2, 400, 66, malam ? const Color(0xFFFFFFFF) : const Color(0xFF24323E), 860);
  });
  for (final x in g) {
    x.dispose();
  }
  return hasil;
}

/// Semua halaman sebagai JPEG; [tiap] dipanggil setiap satu halaman jadi dan menghentikan bila mengembalikan false.
Future<List<(Uint8List, int, int)>?> halamanPdf(List<Karya> l, String bk, String oleh, {bool buku = false, required bool Function(Uint8List) tiap}) async {
  final out = <(Uint8List, int, int)>[];
  for (var i = buku ? -1 : 0; i < l.length; i++) {
    final g = i < 0 ? await _sampul(l, bk, oleh) : await halamanKarya(l[i], bk, oleh), j = await jpegDari(g, mutu: 88, maks: 1500000);
    out.add((j, g.width, g.height));
    g.dispose();
    if (!tiap(j)) return null;
  }
  return out;
}

String namaBerkas(String j) {
  final t = j.replaceAll(RegExp(r'[^\p{L}\p{N} ]', unicode: true), '').trim();
  return t.isEmpty ? 'Karyaku' : t.substring(0, min(40, t.length));
}

/// Membuka lembar simpan atau kirim bawaan HP.
Future<void> kirimBerkas(BuildContext context, Uint8List isi, String nama, String jenis) async {
  final kotak = context.findRenderObject() as RenderBox?, f = File('${(await Berkas.folder('kirim')).path}/$nama');
  await f.writeAsBytes(isi);
  await SharePlus.instance.share(ShareParams(files: [XFile(f.path, mimeType: jenis)], sharePositionOrigin: kotak == null ? null : kotak.localToGlobal(Offset.zero) & kotak.size));
}
