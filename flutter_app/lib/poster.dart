// Poster Kabar 1080 x 1350 dengan tata letak yang sama seperti src/poster.js: Tasmi', selesai juz, milad, dan informasi.
import 'dart:convert';
import 'dart:math';
import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:flutter/services.dart';
import 'package:path_parsing/path_parsing.dart';

import 'data.dart';
import 'jpeg.dart';
import 'kabar.dart';
import 'layar_bap.dart' show gambarSimpan, isiGambar;
import 'material.dart';

const _w = 1080.0, _h = 1350.0, _c = _w / 2;
const _kuning = [Color(0xFFFFF4C2), Color(0xFFEAB84B), Color(0xFFB07A1C)];
const _kertas = [Color(0xFFFFE9A0), Color(0xFFE0A93A), Color(0xFFB8801F)];

class _Jalur extends PathProxy {
  final Path p = Path();
  @override
  void close() => p.close();
  @override
  void cubicTo(double x1, double y1, double x2, double y2, double x3, double y3) => p.cubicTo(x1, y1, x2, y2, x3, y3);
  @override
  void lineTo(double x, double y) => p.lineTo(x, y);
  @override
  void moveTo(double x, double y) => p.moveTo(x, y);
}

Path _baca(String d) {
  final j = _Jalur();
  writeSvgPathDataToPath(d, j);
  return j.p;
}

class _Aset {
  _Aset(this.gedung, this.yayasan, this.pondok, this.arab, this.ig, this.tiktok);
  final ui.Image gedung, yayasan, pondok;
  final Map<String, ({double em, double lebar, Path jalur})> arab;
  final Path ig, tiktok;

  static Future<_Aset>? _siap;
  static _Aset? ada;
  static Future<_Aset> muat() => _siap ??= () async {
        try {
          final g = await Future.wait([for (final n in const ['gedung', 'yayasan', 'pondok']) rootBundle.load('assets/poster/$n.webp').then((b) => _gambar(b.buffer.asUint8List()))]);
          final j = jsonDecode(await rootBundle.loadString('assets/poster/jalur.json')) as Map<String, dynamic>;
          return ada = _Aset(g[0], g[1], g[2], {
            for (final e in (j['arab'] as Map<String, dynamic>).entries)
              e.key: (em: ((e.value as Map)['upm'] as num).toDouble(), lebar: ((e.value as Map)['w'] as num).toDouble(), jalur: _baca('${(e.value as Map)['d']}')),
          }, _baca('${j['ig']}'), _baca('${j['tiktok']}'));
        } catch (_) {
          _siap = null;
          rethrow;
        }
      }();
}

/// Gambar latar dan tulisan Arab poster dimuat sekali; dipanggil lebih dulu oleh uji.
Future<void> siapkanPoster() async {
  _foto.clear();
  await _Aset.muat();
}

Future<ui.Image> _gambar(Uint8List b) async => (await (await ui.instantiateImageCodec(b)).getNextFrame()).image;

typedef _Foto = ({ui.Image? foto, ui.Image? masker});

/// Foto setengah badan tanpa latar bila ada, selain itu foto profil biasa. Hanya beberapa yang terakhir disimpan di memori: satu foto terbuka bisa 5 MB.
final _foto = <String, Future<_Foto>>{};
Future<_Foto> _fotoPoster(String id) {
  final lama = _foto.remove(id);
  if (_foto.length >= 12) _foto.remove(_foto.keys.first);
  return _foto[id] = lama ??
      () async {
        try {
          final p = id.startsWith('publik:') ? await Data.satu('publikFoto', id.substring(7)) : await Data.satu('profil', id), badan = isiGambar(p?['fotoBadan']), masker = isiGambar(p?['fotoMasker']), biasa = isiGambar(p?['foto']);
          if (badan != null && masker != null) return (foto: await _gambar(badan), masker: await _gambar(masker));
          return (foto: biasa == null ? null : await _gambar(biasa), masker: null);
        } catch (e) {
          debugPrint('foto poster: $e');
          _foto.remove(id);
          return (foto: null, masker: null);
        }
      }();
}

/// Pecah teks menjadi baris menurut jumlah huruf (pecah di poster.js).
List<String> pecahBaris(String t, int maks, [int baris = 9]) {
  final o = <String>[];
  var b = '';
  for (final k in t.replaceAll(RegExp(r'\s+'), ' ').trim().split(' ')) {
    if ('$b $k'.trim().length > maks && b.isNotEmpty) {
      o.add(b);
      b = k;
    } else {
      b = '$b $k'.trim();
    }
  }
  if (b.isNotEmpty) o.add(b);
  if (o.length <= baris) return o;
  return [...o.take(baris - 1), '${o[baris - 1].replaceFirst(RegExp(r'[\s,.;:]*\S*$'), '')}…'];
}

String singkatNama(String n) {
  n = n.trim();
  if (n.length <= 24) return n;
  final semua = n.split(' '), p = [...semua];
  while (p.join(' ').length > 24 && p.length > 2) {
    p.removeLast();
  }
  final s = p.join(' ');
  return s.length <= 24 ? '$s ${semua.skip(p.length).where((x) => x.isNotEmpty).map((x) => '${x[0]}.').join(' ')}' : '${s.substring(0, 23)}…';
}

/// Poster sebuah kabar, selebar tempatnya (4:5).
class PosterKabar extends StatefulWidget {
  const PosterKabar({super.key, required this.x});
  final Kabar x;

  @override
  State<PosterKabar> createState() => _PosterKabarState();
}

class _PosterKabarState extends State<PosterKabar> {
  _Aset? aset = _Aset.ada;
  _Foto foto = (foto: null, masker: null);

  @override
  void initState() {
    super.initState();
    if (aset == null) {
      _Aset.muat().then((a) {
        if (mounted) setState(() => aset = a);
      }, onError: (Object e) => debugPrint('poster: $e'));
    }
    _muat();
  }

  @override
  void didUpdateWidget(PosterKabar lama) {
    super.didUpdateWidget(lama);
    if (lama.x.idFoto != widget.x.idFoto) _muat();
  }

  Future<void> _muat() async {
    final id = widget.x.idFoto;
    final f = id == null ? (foto: null, masker: null) as _Foto : await _fotoPoster(id);
    if (mounted && id == widget.x.idFoto) setState(() => foto = f);
  }

  @override
  Widget build(BuildContext context) => AspectRatio(
        aspectRatio: _w / _h,
        child: Semantics(
          image: true,
          label: 'Poster: ${widget.x.judul}',
          child: aset == null
              ? const ColoredBox(color: Color(0xFF0F5A3C))
              : RepaintBoundary(child: ClipRect(child: CustomPaint(painter: _LukisPoster(widget.x, aset!, foto)))),
        ),
      );
}

/// Poster sebagai foto JPG untuk dibagikan.
Future<Uint8List> gambarPoster(Kabar x) async {
  final a = await _Aset.muat(), f = x.idFoto == null ? (foto: null, masker: null) as _Foto : await _fotoPoster(x.idFoto!);
  final r = ui.PictureRecorder();
  _LukisPoster(x, a, f).paint(Canvas(r), const Size(_w, _h));
  final g = await r.endRecording().toImage(_w.round(), _h.round()), b = await jpegDari(g, mutu: 92, maks: 3000000);
  g.dispose();
  return b;
}

const _pengingat = <String, ({String atas, List<String> judul, String arab, List<String> kotak})>{
  'kahfi': (atas: "PENGINGAT JUM'AT", judul: ["JUM'AT", 'BERKAH'], arab: 'سُوْرَةُ الْكَهْفِ', kotak: ["Siapa membaca Surah Al-Kahfi pada hari Jum'at,", "ia diterangi cahaya di antara dua Jum'at.", '(HR. Al-Hakim)']),
  'dzpagi': (atas: 'PENGINGAT PAGI', judul: ['DZIKIR', 'PAGI'], arab: 'أَذْكَارُ الصَّبَاحِ', kotak: []),
  'dzpetang': (atas: 'PENGINGAT PETANG', judul: ['DZIKIR', 'PETANG'], arab: 'أَذْكَارُ الْمَسَاءِ', kotak: []),
};

typedef _WarnaMilad = ({int a, int b, int angka, int aksen, int tinta});
const _warnaMilad = <_WarnaMilad>[
  (a: 0xFF0F8F83, b: 0xFF0A5F5A, angka: 0xFF3FB5A6, aksen: 0xFFFFD15C, tinta: 0xFF0A4A46),
  (a: 0xFF2F6FB5, b: 0xFF173F73, angka: 0xFF6BA3DC, aksen: 0xFFFFC857, tinta: 0xFF14335C),
  (a: 0xFFE57A4E, b: 0xFFA9432A, angka: 0xFFF6A57F, aksen: 0xFFFFE3A3, tinta: 0xFF7A2C1A),
];
const _sage = Color(0xFF6E8B5E), _emasMilad = Color(0xFFE2B21C);

/// Kalimat menjadi baris yang panjangnya hampir sama (barisRata di poster.js).
List<String> barisRata(String t, int maks) {
  final n = pecahBaris(t, maks).length;
  var m = (t.length / n).ceil();
  while (pecahBaris(t, m).length > n) {
    m++;
  }
  return pecahBaris(t, m);
}

String inisialMilad(String n) => n.replaceFirst(RegExp(r'^(ust(adz|\.)?|kh\.?|h\.?)\s+', caseSensitive: false), '').replaceFirst(RegExp(r',.*$'), '').split(' ').where((k) => RegExp('^[a-zA-Z]').hasMatch(k)).take(2).map((k) => k[0].toUpperCase()).join();

final _bintang = _baca('M0 -30 Q4 -4 30 0 Q4 4 0 30 Q-4 4 -30 0 Q-4 -4 0 -30Z');

class _LukisPoster extends CustomPainter {
  _LukisPoster(this.x, this.a, this.f);
  final Kabar x;
  final _Aset a;
  final _Foto f;

  @override
  bool shouldRepaint(_LukisPoster o) => o.x.id != x.id || o.x.judul != x.judul || o.x.isi != x.isi || o.x.umur != x.umur || o.f != f || o.a != a;

  Shader _emas(double y, double t) => const LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: _kuning, stops: [0, .45, 1]).createShader(Rect.fromLTWH(0, y - t, _w, t * 1.1));

  @override
  void paint(Canvas c, Size s) {
    c.save();
    c.scale(s.width / _w, s.height / _h);
    switch (x.tipe) {
      case 'tasmi':
        const t = Color(0xFF0C5A6B);
        _latar(c, .28, const [(0, 0xF7ECF8FA), (.3, 0xCCAAE2E4), (.62, 0x8C5ABABE), (.92, 0xE0B0E8AA), (1, 0xF2C6F0BE)]);
        _logo(c, 40);
        _arab(c, 'الْحَمْدُ لِلّٰهِ رَبِّ الْعَالَمِيْنَ', 268, 74, const Color(0xFF0E5A4A));
        _judul(c, 390, 100, 880, const [('SELAMAT ', t), ("TASMI'", null)]);
        _judul(c, 500, 112, min(460, 130 + x.juz.length * 84), [('JUZ ${x.juz}', t)]);
        _bawah(c, 468, const Color(0xFF11778A), const ['Semoga senantiasa istiqomah dalam menjaga dan', "mengamalkan nilai-nilai Al-Qur'an di setiap langkah."], const Color(0xFF0C4F47));
      case 'khatam':
        const t = Color(0xFF0B5D3B);
        _latar(c, .28, const [(0, 0xF7FCF8E8), (.3, 0xCCEDD89A), (.62, 0x9E2E8054), (1, 0xF20A5034)]);
        _logo(c, 40);
        _arab(c, 'بَارَكَ اللّٰهُ فِيْكَ', 268, 78, const Color(0xFF7A5210));
        _judul(c, 386, 92, 960, const [('SELESAI ', t), ('HAFALAN', null)]);
        _judul(c, 500, 112, min(460, 130 + x.juz.length * 84), [('JUZ ${x.juz}', t)]);
        _bawah(c, 468, const Color(0xFFB58322), const ['Satu juz telah terjaga di dada. Semoga Allah', "mudahkan menuju Tasmi' dan juz berikutnya."], const Color(0xFFF2F8F3));
      case 'milad':
        x.id.startsWith('milad-staff') ? _miladUstadz(c) : _milad(c);
      default:
        _info(c);
    }
    c.restore();
  }

  static const _penuh = Rect.fromLTWH(0, 0, _w, _h);
  static Shader _tegak(List<Color> w, Rect r, [List<double>? di]) => LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: w, stops: di).createShader(r);

  /// Tulisan Anton di tengah [x], paling lebar [maks].
  void _anton(Canvas c, String t, double x, double y, double ukuran, Color warna, double maks) => _geser(c, x - _c, () => _tengah(c, t, y, ukuran, warna, huruf: 'Anton', tebal: FontWeight.w400, maks: maks));

  void _geser(Canvas c, double dx, VoidCallback gambar) {
    c.save();
    c.translate(dx, 0);
    gambar();
    c.restore();
  }

  void _fotoPenuh(Canvas c, Rect r) {
    final g = f.foto!, k = max(r.width / g.width, r.height / g.height), l = r.width / k, t = r.height / k;
    c.drawImageRect(g, Rect.fromLTWH((g.width - l) / 2, 0, l, t), r, Paint()..filterQuality = FilterQuality.medium);
  }

  void _bayang(Canvas c, Offset p, double rx, double ry, int warna) {
    c.save();
    c.translate(p.dx, p.dy);
    c.scale(rx, ry);
    c.drawCircle(Offset.zero, 1, Paint()..shader = RadialGradient(colors: [Color(warna), Color(warna & 0xFFFFFF)]).createShader(Rect.fromCircle(center: Offset.zero, radius: 1)));
    c.restore();
  }

  /// Poster milad santri (web v27.2): angka umur besar di belakang foto; tanpa umur memakai huruf awal nama.
  void _milad(Canvas c) {
    final w = _warnaMilad[jumlahHuruf(x.nama) % _warnaMilad.length], potong = f.foto != null && f.masker != null, ada = f.foto != null, aksen = Color(w.aksen);
    c.drawRect(_penuh, Paint()..shader = _tegak([Color(w.a), Color(w.b)], _penuh));
    _tengah(c, 'Selamat milad', 178, 118, Colors.white, huruf: 'PosterMiring', tebal: FontWeight.w400);
    final besar = x.umur > 0 ? '${x.umur}' : inisialMilad(x.nama);
    if (besar.isNotEmpty) {
      final p = _teks([TextSpan(text: besar)], 100, 'Anton', FontWeight.w400), ub = min(ada ? 760.0 : 700.0, 860 / max(.4, p.width / 100)).floorToDouble();
      p.dispose();
      _anton(c, besar, _c, ada ? 250 + ub * .86 : 620 + ub * .43, ub, ada ? Color(w.angka) : aksen, 900);
    }
    for (final (a, b, s) in const [(96.0, 300.0, 1.0), (984.0, 268.0, 1.3), (956.0, 800.0, .8), (110.0, 740.0, 1.1)]) {
      c.save();
      c.translate(a, b);
      c.scale(s);
      c.drawPath(_bintang, Paint()..color = aksen);
      c.restore();
    }
    if (potong) {
      _orang(c, const Rect.fromLTWH(_c - 312, 290, 624, 780));
      const r = Rect.fromLTWH(0, 880, _w, 470);
      c.drawRect(r, Paint()..shader = _tegak([Color(w.b & 0xFFFFFF), Color(w.b), Color(w.b)], r, const [0, .4, 1]));
    } else if (ada) {
      final r = Rect.fromCircle(center: const Offset(_c, 770), radius: 262);
      c.drawCircle(r.center, 276, Paint()..color = aksen);
      c.save();
      c.clipPath(Path()..addOval(r));
      _fotoPenuh(c, r);
      c.restore();
    }
    _anton(c, singkatNama(x.nama), _c, 1184, 104, Colors.white, 900);
    final lb = x.umur > 0 ? 340.0 : 500.0;
    c.drawRRect(RRect.fromRectAndRadius(Rect.fromLTWH(_c - lb / 2, 1218, lb, 72), const Radius.circular(36)), Paint()..color = aksen);
    if (x.umur > 0) {
      _anton(c, 'yang ke-${x.umur}', _c, 1268, 42, Color(w.tinta), 300);
    } else {
      _tengah(c, 'Barakallahu fii umrik', 1268, 40, Color(w.tinta), huruf: 'PosterMiring', tebal: FontWeight.w400);
    }
  }

  /// Poster milad ustadz (konsep pilihan Kafi 1 Jan 2027): foto keluar dari lengkung emas, judul besar di kanan, doa di kotak bawah.
  void _miladUstadz(Canvas c) {
    const x1 = 76.0, x2 = 520.0, y1 = 350.0, y2 = 976.0, r = (x2 - x1) / 2, cx = x1 + r, kn = 1004.0, lb = 456.0, ck = kn - lb / 2;
    final potong = f.foto != null && f.masker != null;
    c.drawRect(_penuh, Paint()..color = const Color(0xFFF6F6F2));
    for (final (a, b, d, e) in const [(150.0, 130.0, 300.0, 150.0), (960.0, 90.0, 260.0, 170.0), (1010.0, 640.0, 200.0, 260.0), (60.0, 820.0, 180.0, 240.0), (520.0, 1240.0, 420.0, 130.0), (990.0, 1210.0, 220.0, 170.0)]) {
      _bayang(c, Offset(a, b), d, e, 0x175B6652);
    }
    for (final (t, y, u, k) in const [('Keluarga Besar', 112.0, 28.0, _sage), ('Al Muawanah', 146.0, 24.0, Color(0xCC6E8B5E))]) {
      final p = _teks([TextSpan(text: t, style: TextStyle(color: k))], u, 'PosterIsi', FontWeight.w700);
      p.paint(c, Offset(x1, y - p.computeDistanceToActualBaseline(TextBaseline.alphabetic)));
      p.dispose();
    }
    final lg = a.pondok, kl = min(140 / lg.width, 100 / lg.height);
    c.drawImageRect(lg, Rect.fromLTWH(0, 0, lg.width.toDouble(), lg.height.toDouble()), Rect.fromLTWH(kn - lg.width * kl, 66 + (100 - lg.height * kl) / 2, lg.width * kl, lg.height * kl), Paint()..filterQuality = FilterQuality.medium);
    _bayang(c, const Offset(cx, y2 + 4), 235, 24, 0x4D000000);
    final lengkung = Path()
      ..moveTo(x1, y2)
      ..lineTo(x1, y1 + r)
      ..arcToPoint(const Offset(x2, y1 + r), radius: const Radius.circular(r))
      ..lineTo(x2, y2)
      ..close();
    c.drawPath(lengkung, Paint()..color = _emasMilad);
    c.save();
    if (potong) {
      c.clipPath(Path()
        ..addPolygon(const [Offset(x1, y2), Offset(x1, y1 + r), Offset(0, y1 + r), Offset.zero, Offset(600, 0), Offset(600, y1 + r), Offset(x2, y1 + r), Offset(x2, y2)], true));
      _orang(c, const Rect.fromLTWH(cx - 316, y2 - 790, 632, 790));
    } else if (f.foto != null) {
      c.clipPath(lengkung);
      _fotoPenuh(c, const Rect.fromLTRB(x1, y1, x2, y2));
    } else {
      _anton(c, inisialMilad(x.nama), cx, 760, 240, Colors.white, 330);
    }
    c.restore();
    _geser(c, ck - _c, () => _arab(c, 'بَارَكَ اللّٰهُ فِيْ عُمْرِكَ', 424, 74, _sage));
    _anton(c, 'SELAMAT', ck, 592, 134, _sage, 470);
    _anton(c, 'MILAD', ck, 784, 193, _sage, 470);
    c.drawRect(const Rect.fromLTWH(kn - lb, 810, lb, 70), Paint()..color = _emasMilad);
    final n = x.nama.trim(), pn = _teks([TextSpan(text: n)], 100, 'Anton', FontWeight.w400), un = min(46.0, (lb - 40) / max(1, pn.width / 100));
    pn.dispose();
    _anton(c, n, ck, 845 + un * .42, un, Colors.white, lb - 30);
    _geser(c, ck - _c, () => _tengah(c, x.jabatan.isEmpty ? "Kampung Qur'an Al Muawanah" : '${x.jabatan} Al Muawanah', x.umur > 0 ? 912 : 926, x.umur > 0 ? 21 : 26, _sage, maks: lb));
    if (x.umur > 0) _anton(c, 'yang ke-${x.umur}', ck, 976, 56, _sage, lb);
    _bayang(c, const Offset(_c, 1258), 400, 22, 0x4D000000);
    const kotak = Rect.fromLTWH(x1 + 3, 1050, kn - x1 - 6, 204);
    final rk = RRect.fromRectAndRadius(kotak, const Radius.circular(26));
    c.drawRRect(rk, Paint()..shader = const LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [Color(0xFF64825A), Color(0xFF86A172)]).createShader(kotak));
    c.drawRRect(
        rk,
        Paint()
          ..color = _emasMilad
          ..style = PaintingStyle.stroke
          ..strokeWidth = 7);
    final doa = barisRata(doaMilad('staff', x.nama), 49), yd = 1152 - (doa.length - 1) * 22 + 11;
    for (final (i, t) in doa.indexed) {
      _tengah(c, '${i == 0 ? '“' : ''}$t${i == doa.length - 1 ? '”' : ''}', yd + i * 44.0, 31, Colors.white, maks: 860);
    }
  }

  void _latar(Canvas c, double jenuh, List<(double, int)> warna, {bool gelap = false}) {
    final g = a.gedung, k = max(_w / g.width, _h / g.height), sr = Size(_w / k, _h / k);
    const r = .2126, h = .7152, b = .0722;
    final j = jenuh;
    c.drawImageRect(
        g,
        Rect.fromCenter(center: Offset(g.width / 2, g.height / 2), width: sr.width, height: sr.height),
        const Rect.fromLTWH(0, 0, _w, _h),
        Paint()
          ..filterQuality = FilterQuality.medium
          ..colorFilter = ColorFilter.matrix([
            r + (1 - r) * j, h * (1 - j), b * (1 - j), 0, 0, //
            r * (1 - j), h + (1 - h) * j, b * (1 - j), 0, 0, //
            r * (1 - j), h * (1 - j), b + (1 - b) * j, 0, 0, //
            0, 0, 0, 1, 0,
          ]));
    const penuh = Rect.fromLTWH(0, 0, _w, _h);
    c.drawRect(penuh, Paint()..shader = LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [for (final x in warna) Color(x.$2)], stops: [for (final x in warna) x.$1]).createShader(penuh));
    if (gelap) return;
    c.drawPath(
        Path()
          ..moveTo(0, _h * .2)
          ..lineTo(_w, _h * .06)
          ..lineTo(_w, _h * .09)
          ..lineTo(0, _h * .235)
          ..close(),
        Paint()..color = const Color(0x2EFFFFFF));
  }

  void _logo(Canvas c, double y, {bool plat = false}) {
    const t = 108.0, wy = 180.0, wp = 163.0, sela = 44.0, x0 = (_w - wy - sela - wp) / 2;
    if (plat) c.drawRRect(RRect.fromLTRBR(x0 - 30, y - 16, x0 + wy + sela + wp + 30, y + t + 16, const Radius.circular(30)), Paint()..color = Colors.white);
    final p = Paint()..filterQuality = FilterQuality.medium;
    for (final (g, x, w) in [(a.yayasan, x0, wy), (a.pondok, x0 + wy + sela, wp)]) {
      final k = min(w / g.width, t / g.height);
      c.drawImageRect(g, Rect.fromLTWH(0, 0, g.width.toDouble(), g.height.toDouble()), Rect.fromCenter(center: Offset(x + w / 2, y + t / 2), width: g.width * k, height: g.height * k), p);
    }
  }

  void _arab(Canvas c, String t, double y, double ukuran, Color warna) {
    final g = a.arab[t];
    if (g == null) return;
    final k = ukuran / g.em;
    c.save();
    c.translate(_c - g.lebar * k / 2, y);
    c.scale(k);
    c.drawPath(g.jalur, Paint()..color = warna);
    c.drawPath(
        g.jalur,
        Paint()
          ..color = warna
          ..style = PaintingStyle.stroke
          ..strokeJoin = StrokeJoin.round
          ..strokeWidth = g.em * .012);
    c.restore();
  }

  /// Teks satu baris; [y] garis dasar huruf, seperti di SVG.
  TextPainter _teks(List<InlineSpan> isi, double ukuran, String huruf, FontWeight tebal, [double renggang = 0]) => TextPainter(
        text: TextSpan(style: TextStyle(fontFamily: huruf, fontWeight: tebal, fontSize: ukuran, height: 1.2, letterSpacing: renggang), children: isi),
        textDirection: TextDirection.ltr,
        maxLines: 1,
      )..layout();

  void _judul(Canvas c, double y, double ukuran, double lebar, List<(String, Color?)> bagian, {bool garis = true}) {
    TextPainter buat(Paint Function(Color?) cat) => _teks([for (final b in bagian) TextSpan(text: b.$1, style: TextStyle(foreground: cat(b.$2)))], ukuran, 'PosterJudul', FontWeight.w900);
    final isi = buat((w) => w == null ? (Paint()..shader = _emas(ukuran, ukuran)) : (Paint()..color = w));
    final dasar = isi.computeDistanceToActualBaseline(TextBaseline.alphabetic);
    c.save();
    c.translate(_c - lebar / 2, y - dasar);
    c.scale(lebar / max(1, isi.width), 1);
    if (garis) {
      final tepi = buat((_) => Paint()
        ..color = Colors.white
        ..style = PaintingStyle.stroke
        ..strokeJoin = StrokeJoin.round
        ..strokeWidth = 16);
      tepi.paint(c, Offset.zero);
      tepi.dispose();
    }
    isi.paint(c, Offset.zero);
    c.restore();
    isi.dispose();
  }

  void _tengah(Canvas c, String t, double y, double ukuran, Color warna, {String huruf = 'PosterIsi', FontWeight tebal = FontWeight.w700, double renggang = 0, double maks = 1000}) {
    if (t.isEmpty) return;
    final p = _teks([TextSpan(text: t, style: TextStyle(color: warna))], ukuran, huruf, tebal, renggang), k = min(1.0, maks / max(1, p.width));
    c.save();
    c.translate(_c - p.width * k / 2, y - p.computeDistanceToActualBaseline(TextBaseline.alphabetic) * k);
    c.scale(k);
    p.paint(c, Offset.zero);
    c.restore();
    p.dispose();
  }

  void _bawah(Canvas c, double atasFoto, Color pita, List<String> doa, Color warnaDoa) {
    for (final (x, y, r, w) in const [(150.0, 640.0, -24.0, 46.0), (930.0, 640.0, 24.0, 46.0), (108.0, 905.0, 16.0, 54.0), (972.0, 905.0, -16.0, 54.0), (92.0, 1100.0, -20.0, 46.0), (988.0, 1100.0, 20.0, 46.0)]) {
      c.save();
      c.translate(x, y);
      c.rotate(r * pi / 180);
      final k = Rect.fromCenter(center: Offset.zero, width: w, height: 22);
      c.drawRRect(RRect.fromRectAndRadius(k, const Radius.circular(3)), Paint()..shader = const LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: _kertas).createShader(k));
      c.restore();
    }
    _fotoOrang(c, atasFoto, 1122);
    // pita nama
    const y = 1010.0, x1 = 150.0, x2 = _w - 150, t = 116.0, m = 36.0;
    c.drawPath(
        Path()
          ..moveTo(x1, y)
          ..lineTo(x2, y)
          ..lineTo(x2 - m, y + t / 2)
          ..lineTo(x2, y + t)
          ..lineTo(x1, y + t)
          ..lineTo(x1 + m, y + t / 2)
          ..close(),
        Paint()..color = pita);
    c.drawLine(const Offset(x1 + 40, y), const Offset(x2 - 40, y), Paint()
      ..color = const Color(0x40FFFFFF)
      ..strokeWidth = 2);
    final n = singkatNama(x.nama), u = max(34, min(60, 680 / (max(8, n.length) * .66))).floorToDouble();
    _tengah(c, n, x.ayah.isEmpty ? y + 74 : y + 58, u, Colors.white, huruf: 'PosterNama', maks: 690);
    if (x.ayah.isNotEmpty) _tengah(c, 'bin ${singkatNama(x.ayah)}', y + 98, 30, const Color(0xF2FFFFFF), huruf: 'PosterNama', maks: 690);
    for (final (i, d) in doa.indexed) {
      _tengah(c, d, 1170 + i * 36, 28, warnaDoa);
    }
    _kaki(c, .94);
  }

  /// Foto setengah badan tanpa latar. Masker: terang = tampak (mask SVG memakai kecerahan).
  void _orang(Canvas c, Rect kotak) {
    final g = f.foto!, m = f.masker!, q = Paint()..filterQuality = FilterQuality.medium;
    Rect penuh(ui.Image i) => Rect.fromLTWH(0, 0, i.width.toDouble(), i.height.toDouble());
    c.saveLayer(kotak.inflate(60), Paint());
    c.drawImageRect(g, penuh(g), kotak, q);
    c.saveLayer(kotak.inflate(60), Paint()
      ..blendMode = BlendMode.dstIn
      ..colorFilter = const ColorFilter.matrix([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, .2126, .7152, .0722, 0, 0]));
    c.drawImageRect(m, penuh(m), kotak, q);
    c.restore();
    c.restore();
  }

  void _fotoOrang(Canvas c, double y0, double y1) {
    final h = y1 - y0, w = h * .8, kotak = Rect.fromLTWH(_c - w / 2, y0, w, h), g = f.foto, q = Paint()..filterQuality = FilterQuality.medium;
    if (g != null && f.masker != null) {
      c.saveLayer(kotak.inflate(80), Paint()
        ..imageFilter = ui.ImageFilter.blur(sigmaX: 14, sigmaY: 14)
        ..colorFilter = const ColorFilter.mode(Color(0x4700302A), BlendMode.srcIn));
      c.translate(0, 10);
      _orang(c, kotak);
      c.restore();
      _orang(c, kotak);
      return;
    }
    final r = min(w, h) * .44, p = Offset(_c, y0 + h * .46), bulat = Rect.fromCircle(center: p, radius: r);
    if (g != null) {
      final s = min(g.width, g.height).toDouble();
      c.saveLayer(bulat, Paint());
      c.drawImageRect(g, Rect.fromLTWH((g.width - s) / 2, 0, s, s), bulat, q);
      c.drawRect(bulat, Paint()
        ..blendMode = BlendMode.dstIn
        ..shader = const RadialGradient(colors: [Colors.white, Colors.white, Color(0x00FFFFFF)], stops: [0, .72, 1]).createShader(bulat));
      c.restore();
      return;
    }
    final x = kotak.left, putih = Paint()..color = const Color(0xC4FFFFFF);
    c.drawCircle(Offset(x + w / 2, y0 + h * .3), w * .17, putih);
    c.drawRRect(RRect.fromRectAndRadius(Rect.fromLTWH(x + w * .35, y0 + h * .11, w * .3, h * .07), const Radius.circular(10)), Paint()..color = const Color(0xE62F4A43));
    c.drawPath(
        Path()
          ..moveTo(x + w * .06, y0 + h)
          ..cubicTo(x + w * .1, y0 + h * .62, x + w * .3, y0 + h * .52, x + w / 2, y0 + h * .52)
          ..cubicTo(x + w * .7, y0 + h * .52, x + w * .9, y0 + h * .62, x + w * .94, y0 + h)
          ..close(),
        putih);
  }

  void _kaki(Canvas c, double tampak) {
    c.drawRRect(RRect.fromRectAndCorners(const Rect.fromLTWH(0, _h - 84, _w, 84), topLeft: const Radius.circular(34), topRight: const Radius.circular(34)), Paint()..color = Color.fromRGBO(255, 255, 255, tampak));
    const s = 34.0, sela = 70.0, tinta = Color(0xFF111111);
    final teks = [for (final t in const ['www.muawanahqu.com', 'muawanah.official', 'muawanah.id']) _teks([TextSpan(text: t, style: const TextStyle(color: Color(0xFF1E3B33)))], 23, 'PosterIsi', FontWeight.w700)];
    var x = (_w - teks.fold<double>(0, (n, t) => n + s + 12 + t.width) - sela * 2) / 2;
    for (final (i, t) in teks.indexed) {
      const y = _h - 42 - s / 2;
      final hitam = Paint()..color = tinta, garis = Paint()
        ..color = tinta
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2.4;
      if (i == 0) {
        final m = Offset(x + s / 2, y + s / 2);
        c.drawCircle(m, s / 2 - 1.5, garis);
        c.drawOval(Rect.fromCenter(center: m, width: s * .4, height: s - 3), garis);
        for (final (f, d) in const [(.5, .04), (.28, .12), (.72, .12)]) {
          c.drawLine(Offset(x + s * d, y + s * f), Offset(x + s * (1 - d), y + s * f), garis);
        }
      } else {
        c.save();
        if (i == 1) {
          c.translate(x, y);
          c.scale(s / 24);
          c.drawPath(a.ig, hitam);
        } else {
          c.drawCircle(Offset(x + s / 2, y + s / 2), s / 2, hitam);
          c.translate(x + s * .22, y + s * .2);
          c.scale(s * .58 / 24);
          c.drawPath(a.tiktok, Paint()..color = Colors.white);
        }
        c.restore();
      }
      t.paint(c, Offset(x + s + 12, _h - 33 - t.computeDistanceToActualBaseline(TextBaseline.alphabetic)));
      x += s + 12 + t.width + sela;
      t.dispose();
    }
  }

  void _info(Canvas c) {
    const emas = Color(0xFFF2C14E);
    final p = _pengingat[x.ingat], judul = p?.judul ?? [for (final t in pecahBaris(x.judul, 15, 3)) t.toUpperCase()];
    final u = p != null ? 112.0 : judul.length == 1 ? 96.0 : judul.length == 2 ? 84.0 : 72.0, jarak = (u * 1.05).roundToDouble();
    final kotak = p?.kotak ?? const <String>[], isi = pecahBaris(x.isi, 34, kotak.isNotEmpty ? 3 : 6);
    final tJudul = jarak * judul.length, tArab = p != null ? 170.0 : 46.0, tIsi = isi.isEmpty ? 0.0 : isi.length * 52.0 + 10, tKotak = kotak.isEmpty ? 0.0 : 172.0;
    const atas = 230.0, bawah = _h - 170;
    var y = atas + max(0, (bawah - atas - (44 + 26 + tJudul + tArab + tIsi + (tKotak > 0 ? tKotak + 26 : 0))) / 2);
    _latar(c, .55, const [(0, 0xED063424), (.45, 0xB808482E), (1, 0xF2063424)], gelap: true);
    _logo(c, 54, plat: true);
    _tengah(c, p?.atas ?? x.label.toUpperCase(), y + 30, 30, emas, renggang: 9);
    y += 44 + 26;
    for (final (i, t) in judul.indexed) {
      _judul(c, y + u * .8 + i * jarak, u, min(960, max(260, t.length * u * .74)), [(t, i == judul.length - 1 && judul.length > 1 ? null : Colors.white)], garis: false);
    }
    y += tJudul;
    if (p != null) {
      _arab(c, p.arab, y + 112, 100, const Color(0xFFF6DA92));
    } else {
      c.drawLine(Offset(_c - 60, y + 26), Offset(_c + 60, y + 26), Paint()
        ..color = emas
        ..strokeCap = StrokeCap.round
        ..strokeWidth = 5);
    }
    y += tArab;
    for (final (i, t) in isi.indexed) {
      _tengah(c, t, y + 36 + i * 52, 36, const Color(0xFFF2F8F3));
    }
    y += tIsi;
    if (kotak.isNotEmpty) {
      final r = RRect.fromLTRBR(130, y + 10, 950, y + 10 + tKotak, const Radius.circular(28));
      c.drawRRect(r, Paint()..color = const Color(0x38000000));
      c.drawRRect(r, Paint()
        ..color = const Color(0x8CF2C14E)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2);
      for (final (i, t) in kotak.indexed) {
        _tengah(c, t, y + 68 + i * 42, 28, const Color(0xFFE6F2EA), maks: 780);
      }
    }
    _tengah(c, x.tglLabel.replaceAll(RegExp(r'\bJumat\b'), "Jum'at"), _h - 124, 28, emas);
    _kaki(c, .96);
  }
}

/// Gambar sebuah kabar: foto album, poster unggahan Admin, atau poster otomatis.
class SampulKabar extends StatelessWidget {
  const SampulKabar({super.key, required this.x});
  final Kabar x;

  @override
  Widget build(BuildContext context) {
    if (x.tipe != 'album') {
      return x.poster.isEmpty
          ? PosterKabar(x: x)
          : AspectRatio(aspectRatio: 4 / 5, child: Image.network(x.poster, fit: BoxFit.cover, semanticLabel: 'Poster ${x.judul}', errorBuilder: (_, __, ___) => PosterKabar(x: x)));
    }
    return AspectRatio(
      aspectRatio: 4 / 5,
      child: FotoKabar(x: x, isi: (l) => Stack(fit: StackFit.expand, children: [
            gambarSimpan(l.first, fit: BoxFit.cover, label: x.judul),
            if (l.length > 1) const Positioned(top: 6, right: 6, child: Icon(Icons.collections, size: 18, color: Colors.white, shadows: [Shadow(blurRadius: 6)])),
          ])),
    );
  }
}

/// Foto salinan umum ditulis "ref:kunci" dan disimpan terpisah.
Future<List<String>> fotoRef(List<String> l) async {
  final o = <String>[];
  for (final f in l) {
    Object? x = f;
    if (f.startsWith('ref:')) {
      final d = await Data.satu('publikFoto', f.substring(4));
      x = d?['foto'];
    }
    if (x is String && x.isNotEmpty) o.add(x);
  }
  return o;
}

/// Foto album dibaca saat dibutuhkan.
class FotoKabar extends StatefulWidget {
  const FotoKabar({super.key, required this.x, required this.isi});
  final Kabar x;
  final Widget Function(List<String>) isi;

  @override
  State<FotoKabar> createState() => _FotoKabarState();
}

class _FotoKabarState extends State<FotoKabar> {
  late Future<List<String>> foto = _ambil();
  Future<List<String>> _ambil() => widget.x.album == null ? fotoRef(widget.x.foto) : KabarData.fotoAlbum(widget.x.album!);

  @override
  void didUpdateWidget(FotoKabar lama) {
    super.didUpdateWidget(lama);
    if (lama.x.id != widget.x.id) foto = _ambil();
  }

  @override
  Widget build(BuildContext context) => FutureBuilder(
        future: foto,
        builder: (context, s) => s.hasError
            ? ColoredBox(
                color: const Color(0xFFE3EAE5),
                child: Center(child: TextButton(onPressed: () => setState(() {
                  foto = _ambil();
                }), child: const Text('Foto belum termuat. Coba lagi', textAlign: TextAlign.center))),
              )
            : (s.data ?? const []).isEmpty
                ? ColoredBox(color: const Color(0xFFE3EAE5), child: s.hasData ? const Icon(Icons.image_not_supported_outlined) : null)
                : widget.isi(s.data!),
      );
}
