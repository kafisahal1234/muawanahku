// Permainan seni Games Islami (src/gi_gambar.js, gi_studio.js): mewarnai, papan gambar, belajar menggambar, kaligrafi, hubungkan titik, gosok, dan menulis.
// Hasilnya masuk Karyaku di HP ini (karya.dart), tidak dikirim ke mana pun. Komik dan cerita ada di gi_tulis.dart.
import 'dart:async';
import 'dart:math';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';

import 'adegan.dart';
import 'alat_layar.dart';
import 'bagian_kuis.dart';
import 'berkas.dart';
import 'gi.dart';
import 'gi_tulis.dart';
import 'karya.dart';
import 'layar_gi.dart';
import 'layar_karya.dart';
import 'lukisan.dart';
import 'suara_kuis.dart';
import 'tema.dart';
import 'tulis_huruf.dart';

const catGi = [0xFFE5493B, 0xFFF59A2F, 0xFFF8D24A, 0xFFA7D129, 0xFF3FA34D, 0xFF1F8F7A, 0xFF4FB3DF, 0xFF2F62C1, 0xFF8A4FB8, 0xFFF08DB5, 0xFF8B5A33, 0xFFF0C9A0, 0xFF8794A0, 0xFF2B3440, 0xFFFFFFFF];
const _namaCat = ['Merah', 'Jingga', 'Kuning', 'Hijau muda', 'Hijau', 'Hijau laut', 'Biru muda', 'Biru', 'Ungu', 'Merah muda', 'Cokelat', 'Krem', 'Abu-abu', 'Hitam', 'Putih'];
const _sorak = 'Wah, berwarna sekali! Aku suka!';

// gambar yang baru saja muncul tidak keluar lagi pada giliran berikutnya
final _lalu = <String, List<String>>{};
T giliranGi<T>(String kunci, List<T> l, Dadu d, String Function(T) nama) {
  final s = [for (final x in l) if (!(_lalu[kunci] ?? const []).contains(nama(x))) x], a = s.isEmpty ? l : s, x = a[d.n(a.length)];
  _lalu[kunci] = [nama(x), ...?_lalu[kunci]].take(max(0, min(3, l.length - 1))).toList();
  return x;
}

// ---------- alat bersama ----------
class PaletGi extends StatelessWidget {
  const PaletGi(this.w, this.pilih, {super.key, this.daftar = catGi});
  final int w;
  final void Function(int) pilih;
  final List<int> daftar;

  @override
  Widget build(BuildContext context) => Wrap(alignment: WrapAlignment.center, spacing: 8, runSpacing: 8, children: [
        for (final c in daftar)
          Semantics(
            button: true,
            selected: w == c,
            label: catGi.contains(c) ? _namaCat[catGi.indexOf(c)] : 'Warna',
            child: GestureDetector(
              onTap: () {
                SuaraKuis.bunyi('ketuk');
                pilih(c);
              },
              child: AnimatedContainer(
                duration: gerak(context, 160),
                width: 46,
                height: 46,
                decoration: BoxDecoration(color: Color(c), shape: BoxShape.circle, border: Border.all(color: w == c ? Warna.tinta : Warna.garisTipis, width: w == c ? 4 : 1.5)),
              ),
            ),
          ),
      ]);
}

/// Deret pilihan berbentuk pil.
class PilGi<T> extends StatelessWidget {
  const PilGi(this.l, this.v, this.set, {super.key, this.label = ''});
  final List<(T, String)> l;
  final T v;
  final void Function(T) set;
  final String label;

  @override
  Widget build(BuildContext context) => Semantics(
        container: true,
        label: label.isEmpty ? null : label,
        child: Wrap(alignment: WrapAlignment.center, spacing: 8, runSpacing: 8, children: [
          for (final (id, n) in l)
            TekanKuis(
              key: Key('pil-$id'),
              ketuk: () {
                SuaraKuis.bunyi('ketuk');
                set(id);
              },
              child: Container(
                constraints: const BoxConstraints(minHeight: 44),
                padding: const EdgeInsets.symmetric(horizontal: 15, vertical: 10),
                decoration: BoxDecoration(color: v == id ? kuningKuis : Warna.kartu, borderRadius: BorderRadius.circular(22), border: Border.all(color: v == id ? kuningTua : Warna.garisTipis, width: 1.5)),
                child: Text(n, style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: v == id ? teksKuning : Warna.tinta)),
              ),
            ),
        ]),
      );
}

/// Kertas persegi tempat menggambar, dengan tombol urung di sudutnya.
class _Kertas extends StatelessWidget {
  const _Kertas({required this.child, this.urung, this.bisa = false, this.label = '', this.warna});
  final Widget child;
  final VoidCallback? urung;
  final bool bisa;
  final String label;
  final Color? warna;

  @override
  Widget build(BuildContext context) => Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 480),
          child: AspectRatio(
            aspectRatio: 1,
            child: Semantics(
              label: label,
              child: Stack(children: [
                Positioned.fill(child: DecoratedBox(decoration: BoxDecoration(color: warna ?? const Color(0xFFFFFFFF), borderRadius: BorderRadius.circular(24), boxShadow: const [BoxShadow(color: Color(0x24000000), blurRadius: 10, offset: Offset(0, 4))]))),
                Positioned.fill(child: ClipRRect(borderRadius: BorderRadius.circular(24), child: child)),
                if (urung != null)
                  Positioned(
                    right: 8,
                    top: 8,
                    child: IconButton(key: const Key('seni-urung'), tooltip: 'Batalkan yang terakhir', onPressed: bisa ? urung : null, icon: const Icon(Icons.undo_rounded), style: IconButton.styleFrom(minimumSize: const Size(46, 46), backgroundColor: const Color(0xE6FFFFFF), foregroundColor: const Color(0xFF24323E), disabledBackgroundColor: const Color(0x80FFFFFF), disabledForegroundColor: const Color(0x6624323E))),
                  ),
              ]),
            ),
          ),
        ),
      );
}

/// Tombol setelah karya jadi: simpan PDF atau lanjut.
class TombolKarya extends StatelessWidget {
  const TombolKarya(this.k, this.maju, {super.key});
  final Karya? k;
  final VoidCallback maju;

  @override
  Widget build(BuildContext context) => Column(children: [
        TombolKuis('Lanjut', key: const Key('seni-lanjut'), ketuk: maju),
        if (k != null)
          TextButton.icon(
            key: const Key('karya-simpan'),
            onPressed: () {
              SuaraKuis.bunyi('pilih');
              bukaLembarKarya(context, [k!]);
            },
            icon: const Icon(Icons.download_rounded),
            label: const Text('Simpan PDF atau kirim'),
            style: TextButton.styleFrom(minimumSize: const Size.fromHeight(52)),
          ),
      ]);
}

const _sela = SizedBox(height: 14);

// ================= MEWARNAI =================
/// [n] nama, [d] daerah yang bisa diwarnai, [g] garis hiasan, [k] kelompok yang bergerak (gerak, dari, sampai, poros, garis).
typedef LembarWarna = ({String n, List<Path> d, Path g, List<(String, int, int, Offset, Path)>? k});

LembarWarna lembarDari(List x) => (
      n: '${x[0]}',
      d: [for (final s in x[1] as List) jalurRingkas('$s')],
      g: '${x[2]}'.isEmpty ? Path() : jalurRingkas('${x[2]}'),
      k: x[3] == null ? null : [for (final a in (x[3] as List).cast<List>()) ('${a[0]}', (a[1] as num).toInt(), (a[2] as num).toInt(), Offset((a[3] as num).toDouble(), (a[4] as num).toDouble()), '${a[5]}'.isEmpty ? Path() : jalurRingkas('${a[5]}'))],
    );

const _motif = [('polos', 'Polos'), ('gradasi', 'Gradasi'), ('titik', 'Titik'), ('garis', 'Garis'), ('bintang', 'Bintang'), ('sisik', 'Sisik')];
Color _muda(int w, double p) {
  final c = [w >> 16 & 255, w >> 8 & 255, w & 255], putih = c[0] + c[1] + c[2] > 620;
  final h = [for (final v in c) (putih ? v * (1 - p * .45) : v + (255 - v) * p).round()];
  return Color.fromARGB(255, h[0], h[1], h[2]);
}

/// Satu petak motif 16 x 16 yang diulang.
void _petak(Canvas c, int w, String mt) {
  final a = _muda(w, .55), isi = Paint()..color = a, garis = Paint()..color = a..style = PaintingStyle.stroke;
  c.drawRect(const Rect.fromLTWH(0, 0, 16, 16), Paint()..color = Color(w));
  switch (mt) {
    case 'titik':
      c
        ..drawCircle(const Offset(4, 4), 2.6, isi)
        ..drawCircle(const Offset(12, 12), 2.6, isi);
    case 'garis':
      garis.strokeWidth = 4;
      c
        ..drawLine(const Offset(-4, 4), const Offset(4, -4), garis)
        ..drawLine(const Offset(0, 16), const Offset(16, 0), garis)
        ..drawLine(const Offset(12, 20), const Offset(20, 12), garis);
    case 'bintang':
      c.drawPath(bintangPath(8, 8, 5.4), isi);
    case 'sisik':
      garis.strokeWidth = 2.2;
      c
        ..drawArc(const Rect.fromLTWH(0, -8, 16, 16), 0, pi, false, garis)
        ..drawArc(const Rect.fromLTWH(-8, 0, 16, 16), 0, pi, false, garis)
        ..drawArc(const Rect.fromLTWH(8, 0, 16, 16), 0, pi, false, garis);
  }
}

final _petakJadi = <String, ui.Image>{};
Future<ui.Image> _muatPetak(int w, String mt) async => _petakJadi['$mt$w'] ??= await gambarkan(64, 64, (c) {
      c.scale(4);
      _petak(c, w, mt);
    });

Paint _cat(int w, String mt, Rect kotak) {
  if (mt == 'gradasi') return Paint()..shader = LinearGradient(begin: Alignment.topLeft, end: const Alignment(-.4, 1), colors: [_muda(w, .7), Color(w)]).createShader(kotak);
  final g = mt == 'polos' ? null : _petakJadi['$mt$w'];
  return g == null ? (Paint()..color = Color(w)) : (Paint()..shader = ImageShader(g, TileMode.repeated, TileMode.repeated, Matrix4.diagonal3Values(.25, .25, 1).storage));
}

class _LukisWarna extends CustomPainter {
  const _LukisWarna(this.l, this.isi, this.waktu, this.hidup);
  final LembarWarna l;
  final Map<int, (int, String)> isi;
  final double waktu; // detik sejak gambarnya hidup
  final bool hidup;
  static final _tepi = Paint()
    ..color = const Color(0xFF2B3440)
    ..style = PaintingStyle.stroke
    ..strokeWidth = 3
    ..strokeCap = StrokeCap.round
    ..strokeJoin = StrokeJoin.round;

  /// Nilai bolak-balik halus -1 sampai 1.
  double _ayun(double lama, int i) => -cos((waktu + i * .37) / lama * pi);

  void _gerak(Canvas c, String g, int i, Offset p) {
    c.translate(p.dx, p.dy);
    final a = _ayun(switch (g) { 'renang' => 3, 'geser' => 4, 'terbang' => 1.9, 'kelip' => .9, 'jalan' => 2.8, 'lompat' => .7, 'utuh' => 1.1, _ => 2.4 }, i), b = (a + 1) / 2;
    switch (g) {
      case 'renang':
        c
          ..translate(13 * a, -5 * a)
          ..rotate(4 * a * pi / 180);
      case 'ayun':
        c
          ..rotate(7 * a * pi / 180)
          ..translate(0, -5 * b);
      case 'naik':
        c.translate(0, 9 - 24 * b);
      case 'goyang':
        c.skew(tan(6 * a * pi / 180), 0);
      case 'putar':
        c.rotate(waktu / 14 * 2 * pi);
      case 'geser':
        c.translate(18 * a, 0);
      case 'terbang':
        c
          ..translate(1 + 10 * a, -2.5 - 10.5 * a)
          ..scale(1 + .04 * b, .94 + .06 * b);
      case 'kelip':
        c
          ..scale(.72 + .46 * b)
          ..rotate(14 * b * pi / 180);
      case 'jalan':
        c.translate(24 * a, 0);
      case 'lompat':
        c
          ..translate(0, -22 * b)
          ..scale(1.05 - .08 * b, .93 + .12 * b);
      case 'utuh':
        c
          ..rotate(3 * a * pi / 180)
          ..scale(.96 + .03 * b);
    }
    c.translate(-p.dx, -p.dy);
  }

  void _bagian(Canvas c, int a, int b) {
    for (var i = a; i < b; i++) {
      final v = isi[i], p = l.d[i];
      c
        ..drawPath(p, v == null ? (Paint()..color = const Color(0xFFFFFFFF)) : _cat(v.$1, v.$2, p.getBounds()))
        ..drawPath(p, _tepi);
    }
  }

  @override
  void paint(Canvas c, Size z) {
    c
      ..clipRect(Offset.zero & z)
      ..scale(z.width / 300);
    final k = l.k;
    if (k == null) {
      c.save();
      if (hidup) _gerak(c, 'utuh', 0, const Offset(150, 260));
      _bagian(c, 0, l.d.length);
      c
        ..drawPath(l.g, _tepi)
        ..restore();
      return;
    }
    for (final (i, (g, a, b, p, h)) in k.indexed) {
      c.save();
      if (hidup) _gerak(c, g, i, p);
      _bagian(c, a, b);
      c
        ..drawPath(h, _tepi)
        ..restore();
    }
    c.drawPath(l.g, _tepi);
  }

  @override
  bool shouldRepaint(_LukisWarna o) => true;
}

class _Warnai extends StatefulWidget {
  const _Warnai(this.b, this.l);
  final BabakGi b;
  final LembarWarna l;

  @override
  State<_Warnai> createState() => _WarnaiState();
}

class _WarnaiState extends State<_Warnai> with SingleTickerProviderStateMixin {
  int w = catGi.first;
  String mt = 'polos';
  Map<int, (int, String)> isi = {};
  final riwayat = <Map<int, (int, String)>>[];
  int _tarik = -1;
  bool jadi = false;
  Karya? karya;
  late final AnimationController _jam = AnimationController(vsync: this, duration: const Duration(seconds: 168));

  @override
  void initState() {
    super.initState();
    _siapkan();
  }

  @override
  void dispose() {
    _jam.dispose();
    super.dispose();
  }

  Future<void> _siapkan() async {
    for (final (m, _) in _motif) {
      if (m != 'polos' && m != 'gradasi') await _muatPetak(w, m);
    }
    if (mounted) setState(() {});
  }

  int _daerah(Offset p, double sisi) {
    final q = p * (300 / sisi);
    for (var i = widget.l.d.length - 1; i >= 0; i--) {
      if (widget.l.d[i].contains(q)) return i;
    }
    return -1;
  }

  void _isi(int i, bool baru) {
    if (jadi || widget.b.ok || i < 0) return;
    final v = isi[i], sama = v?.$1 == w && v?.$2 == mt;
    if (!baru && sama) return;
    if (baru) {
      riwayat.add(isi);
      if (riwayat.length > 40) riwayat.removeAt(0);
    }
    SuaraKuis.bunyi('petik', 1 + i % 6);
    SuaraKuis.getar();
    setState(() {
      isi = {...isi};
      sama ? isi.remove(i) : isi[i] = (w, mt);
    });
  }

  Future<void> _selesai() async {
    SuaraKuis.bunyi('pilih');
    setState(() => jadi = true);
    if (!MediaQuery.disableAnimationsOf(context)) unawaited(_jam.repeat());
    widget.b.benar(const [_sorak], 0);
    try {
      final g = await gambarkan(1000, 1000, (c) {
        c.drawColor(const Color(0xFFFFFFFF), BlendMode.src);
        _LukisWarna(widget.l, isi, 0, false).paint(c, const Size(1000, 1000));
      });
      final k = await Karyaku.simpan(g, widget.l.n, 'warna');
      g.dispose();
      if (mounted) setState(() => karya = k);
    } catch (e) {
      debugPrint('warnai: $e');
    }
  }

  @override
  Widget build(BuildContext context) {
    final n = widget.l.d.length, perlu = min(n, widget.b.m == 'balita' ? 3 : (n * .5).ceil());
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      _Kertas(
        label: 'Gambar ${widget.l.n}, ${isi.length} dari $n bagian sudah diwarnai',
        urung: jadi
            ? null
            : () {
                SuaraKuis.bunyi('batal');
                setState(() => isi = riwayat.removeLast());
              },
        bisa: riwayat.isNotEmpty,
        child: LayoutBuilder(
          builder: (_, k) => BidangJari(
            key: const Key('seni-bidang'),
            tekan: (p) => _isi(_tarik = _daerah(p, k.maxWidth), true),
            geser: (p) {
              final i = _daerah(p, k.maxWidth);
              if (i >= 0 && i != _tarik) _isi(_tarik = i, false);
            },
            child: AnimatedBuilder(animation: _jam, builder: (_, __) => CustomPaint(size: Size.infinite, painter: _LukisWarna(widget.l, isi, _jam.value * 168, jadi && !MediaQuery.disableAnimationsOf(context)))),
          ),
        ),
      ),
      _sela,
      if (jadi)
        TombolKarya(karya, widget.b.maju)
      else ...[
        PaletGi(w, (c) {
          setState(() => w = c);
          _siapkan();
        }),
        _sela,
        Wrap(alignment: WrapAlignment.center, spacing: 10, runSpacing: 10, children: [
          for (final (id, l) in _motif)
            Semantics(
              button: true,
              selected: mt == id,
              label: 'Motif $l',
              child: GestureDetector(
                key: Key('motif-$id'),
                onTap: () {
                  SuaraKuis.bunyi('ketuk');
                  setState(() => mt = id);
                },
                child: Container(
                  width: 48,
                  height: 48,
                  padding: const EdgeInsets.all(3),
                  decoration: BoxDecoration(shape: BoxShape.circle, border: Border.all(color: mt == id ? Warna.tinta : const Color(0x00FFFFFF), width: 3)),
                  child: ClipOval(child: CustomPaint(painter: _Contoh(w == 0xFFFFFFFF && id != 'polos' ? 0xFFDCE3E8 : w, id))),
                ),
              ),
            ),
        ]),
        _sela,
        TombolKuis('Hidupkan gambarku', key: const Key('seni-selesai'), ketuk: isi.length < perlu || widget.b.ok ? null : _selesai),
      ],
    ]);
  }
}

class _Contoh extends CustomPainter {
  const _Contoh(this.w, this.mt);
  final int w;
  final String mt;

  @override
  void paint(Canvas c, Size z) {
    final k = Offset.zero & z;
    if (mt == 'polos' || mt == 'gradasi') {
      c.drawRect(k, _cat(w, mt, k));
      if (w == 0xFFFFFFFF) c.drawOval(k.deflate(.5), Paint()..style = PaintingStyle.stroke..color = const Color(0xFFC6D0D7));
      return;
    }
    for (var x = 0.0; x < z.width; x += 16) {
      for (var y = 0.0; y < z.height; y += 16) {
        c
          ..save()
          ..translate(x, y)
          ..clipRect(const Rect.fromLTWH(0, 0, 16, 16));
        _petak(c, w, mt);
        c.restore();
      }
    }
  }

  @override
  bool shouldRepaint(_Contoh o) => o.w != w || o.mt != mt;
}

// ================= HUBUNGKAN TITIK =================
/// Menambah titik di sisi terpanjang sampai [n] titik.
List<Offset> pecahTitik(List<(double, double)> t, int n) {
  final l = [for (final (x, y) in t) Offset(x, y)];
  while (l.length < n) {
    var j = 0, m = 0.0;
    for (var i = 0; i < l.length; i++) {
      final d = (l[(i + 1) % l.length] - l[i]).distance;
      if (d > m) {
        m = d;
        j = i;
      }
    }
    if (m < 13) break;
    l.insert(j + 1, (l[j] + l[(j + 1) % l.length]) / 2);
  }
  return l;
}

typedef SoalTitik = ({String n, List<Offset> t, int x, int w});

class _Titik extends StatefulWidget {
  const _Titik(this.b, this.q);
  final BabakGi b;
  final SoalTitik q;

  @override
  State<_Titik> createState() => _TitikState();
}

class _TitikState extends State<_Titik> {
  int n = 0;
  Timer? _tunda;

  @override
  void dispose() {
    _tunda?.cancel();
    super.dispose();
  }

  void _ambil(int i) {
    final q = widget.q;
    if (widget.b.ok || i != n) return;
    setState(() => n++);
    SuaraKuis.getar();
    SuaraKuis.bunyi('kata', n % 8);
    if (q.x == 1 && i < 10) SuaraKuis.bicara(angkaGi[i], 100);
    if (n == q.t.length) _tunda = Timer(Duration(milliseconds: q.x == 1 && n < 11 ? 650 : 200), () => widget.b.benar(['${q.n}!'], 2500));
  }

  int _dekat(Offset p, double sisi) {
    final o = p * (108 / sisi) - const Offset(4, 4);
    var b = -1, j = 9.0;
    for (final (i, t) in widget.q.t.indexed) {
      final d = (t - o).distance;
      if (d < j && (i >= n || b < 0)) {
        j = d;
        b = i;
      }
    }
    return b;
  }

  @override
  Widget build(BuildContext context) => _Kertas(
        label: n >= widget.q.t.length ? widget.q.n : '${widget.q.t.length} titik, titik berikutnya nomor ${(n + 1) * widget.q.x}',
        warna: Warna.kartu,
        child: LayoutBuilder(
          builder: (_, k) => BidangJari(
            key: const Key('seni-bidang'),
            tekan: (p) {
              final i = _dekat(p, k.maxWidth);
              if (i > n) {
                widget.b.coba('t$i.$n');
              } else {
                _ambil(i);
              }
            },
            geser: (p) => _ambil(_dekat(p, k.maxWidth)),
            child: CustomPaint(size: Size.infinite, painter: _LukisTitik(widget.q, n, Warna.tinta, Warna.redup)),
          ),
        ),
      );
}

class _LukisTitik extends CustomPainter {
  const _LukisTitik(this.q, this.n, this.tinta, this.redup);
  final SoalTitik q;
  final int n;
  final Color tinta, redup;

  @override
  void paint(Canvas c, Size z) {
    c
      ..scale(z.width / 108)
      ..translate(4, 4);
    final habis = n >= q.t.length, g = Paint()..color = const Color(0xFF1F8F7A)..style = PaintingStyle.stroke..strokeWidth = 2.4..strokeCap = StrokeCap.round..strokeJoin = StrokeJoin.round;
    if (habis) c.drawPath(Path()..addPolygon(q.t, true), Paint()..color = Color(q.w));
    if (n > 0) c.drawPath(Path()..addPolygon(q.t.sublist(0, n), habis), g);
    if (habis) return;
    for (final (i, p) in q.t.indexed) {
      final kini = i == n, d = p - const Offset(50, 50), pj = max(1.0, d.distance), a = Offset((p.dx - d.dx / pj * 6.4).clamp(0.0, 100.0), (p.dy - d.dy / pj * 6.4).clamp(2.0, 99.0));
      c.drawCircle(p, kini ? 3.6 : 2.4, Paint()..color = i < n ? const Color(0xFF1F8F7A) : kini ? const Color(0xFFF59A2F) : redup);
      final t = TextPainter(text: TextSpan(text: '${(i + 1) * q.x}', style: TextStyle(fontSize: kini ? 6.4 : 5.2, fontWeight: FontWeight.w800, color: i < n ? redup : tinta)), textDirection: TextDirection.ltr)..layout();
      t.paint(c, a - Offset(t.width / 2, t.height / 2));
    }
  }

  @override
  bool shouldRepaint(_LukisTitik o) => o.n != n || o.q != q || o.tinta != tinta;
}

// ================= GOSOK DAN TEBAK =================
typedef SoalGosok = ({String a, double t, List<String> op});

class _Gosok extends StatefulWidget {
  const _Gosok(this.b, this.q);
  final BabakGi b;
  final SoalGosok q;

  @override
  State<_Gosok> createState() => _GosokState();
}

class _GosokState extends State<_Gosok> {
  final gores = <List<Offset>>[];
  double _jatah = 0;

  void _gosok(Offset p, double sisi, bool baru) {
    if (widget.b.ok) return;
    final q = p * (320 / sisi);
    if (baru || gores.isEmpty) gores.add([]);
    if (gores.last.isNotEmpty) _jatah += (q - gores.last.last).distance;
    if (_jatah > 150) {
      _jatah = 0;
      SuaraKuis.bunyi('geser');
    }
    setState(() => gores.last.add(q));
  }

  @override
  Widget build(BuildContext context) {
    final b = widget.b, q = widget.q;
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      Center(
        child: SizedBox.square(
          dimension: 270,
          child: ClipRRect(
            borderRadius: BorderRadius.circular(28),
            child: ColoredBox(
              color: Warna.kartu,
              child: Stack(alignment: Alignment.center, children: [
                Gb(q.a, s: 200),
                Positioned.fill(
                  child: IgnorePointer(
                    ignoring: b.ok,
                    child: AnimatedOpacity(
                      duration: gerak(context, 500),
                      opacity: b.ok ? 0 : 1,
                      child: Semantics(
                        label: 'Gosok dengan jari untuk melihat gambarnya',
                        child: BidangJari(key: const Key('seni-bidang'), tekan: (p) => _gosok(p, 270, true), geser: (p) => _gosok(p, 270, false), child: CustomPaint(painter: _LukisGosok(gores, q.t))),
                      ),
                    ),
                  ),
                ),
              ]),
            ),
          ),
        ),
      ),
      const SizedBox(height: 18),
      jajarGi(kolom: q.op.length > 4 ? 3 : 2, [
        for (final a in q.op) PilihGi(key: Key('gosok-$a'), label: a, nada: b.nada(a == q.a, a), ketuk: () => a == q.a ? b.benar() : b.coba(a), child: Gb(a, s: 74)),
      ]),
    ]);
  }
}

class _LukisGosok extends CustomPainter {
  const _LukisGosok(this.g, this.t);
  final List<List<Offset>> g;
  final double t;

  @override
  void paint(Canvas c, Size z) {
    const k = Rect.fromLTWH(0, 0, 320, 320);
    c
      ..scale(z.width / 320)
      ..saveLayer(k, Paint())
      ..drawRect(k, Paint()..shader = const LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [Color(0xFFF2836B), Color(0xFFF6B94A), Color(0xFF7CC36A), Color(0xFF4DB2C9), Color(0xFF8C78D8)]).createShader(k));
    for (var i = 0; i < 90; i++) {
      c.drawCircle(Offset((i * 73) % 320, (i * 127) % 320), 9, Paint()..color = const Color(0x52FFFFFF));
    }
    final p = Paint()..blendMode = BlendMode.dstOut..style = PaintingStyle.stroke..strokeWidth = t..strokeCap = StrokeCap.round..strokeJoin = StrokeJoin.round;
    for (final l in g) {
      c.drawPath(Path()..moveTo(l.first.dx, l.first.dy)..lineTo(l.first.dx + .01, l.first.dy)..addPolygon(l, false), p);
    }
    c.restore();
  }

  @override
  bool shouldRepaint(_LukisGosok o) => true;
}

// ================= MENULIS =================
typedef SoalTulis = ({String a, bool latin, String kata, String? gb, int i, int n});
const _abc = [
  ['A', 'I', 'L', 'T', 'H', 'O'],
  ['1', '2', '3', '4', '5', '7', '0'],
  ['B', 'C', 'D', 'E', 'F', 'J', 'K', 'M', 'N', 'P', 'U', 'V'],
  ['6', '8', '9', 'G', 'Q', 'R', 'S', 'W', 'X', 'Y', 'Z'],
  ['a', 'b', 'd', 'e', 'g', 'k', 'm', 'n', 'r', 's', 't', 'u'],
];
const _hijaiyah = [
  ['ا', 'ب', 'ت', 'ث', 'ن'],
  ['د', 'ذ', 'ر', 'ز', 'و', 'ل'],
  ['ج', 'ح', 'خ', 'س', 'ش', 'ك'],
  ['ص', 'ض', 'ط', 'ظ', 'ف', 'ق'],
  ['ع', 'غ', 'م', 'ه', 'ي'],
];

List<SoalTulis> buatAbc(int k, Dadu d, String m, int l) {
  if (m == 'anak' && l >= 4) {
    final kt = d.ambil([for (final x in Gi.kata) if (l == 4 ? x.$2.length < 5 : x.$2.length == 5) x], 3);
    return [for (final (i, (gb, a)) in kt.indexed) (a: a, latin: true, kata: '${a[0]}${a.substring(1).toLowerCase()}!', gb: gb, i: i, n: kt.length)];
  }
  final h = d.ambil(_abc[l - 1], m == 'balita' ? 3 : 5), abjad = Gi.abjad;
  return [
    for (final (i, a) in h.indexed)
      if (int.tryParse(a) case final no?)
        (a: a, latin: true, kata: no == 0 ? 'Nol' : angkaGi[no - 1], gb: null, i: i, n: h.length)
      else
        (a: a, latin: true, kata: abjad[a.toUpperCase()] ?? '', gb: abjad[a.toUpperCase()]?.replaceAll(RegExp(r'.* |\.$'), ''), i: i, n: h.length),
  ];
}

List<SoalTulis> buatHijaiyah(int k, Dadu d, String m, int l) {
  final h = d.ambil([for (final a in _hijaiyah[l - 1]) if (a == 'ا' || Gi.huruf.contains(a)) a], m == 'balita' ? 3 : 5);
  return [for (final (i, a) in h.indexed) (a: a, latin: false, kata: '', gb: null, i: i, n: h.length)];
}

// huruf yang sudah ditulis dikumpulkan; setelah huruf terakhir menjadi satu lembar di Karyaku
List<(ui.Image, String?)> _tulisan = [];

class _Menulis extends StatelessWidget {
  const _Menulis(this.b, this.q);
  final BabakGi b;
  final SoalTulis q;

  Future<void> _kumpul(ui.Image g) async {
    if (q.i == 0) _tulisan = [];
    _tulisan.add((g, q.gb));
    if (q.i == q.n - 1) {
      final l = _tulisan;
      _tulisan = [];
      try {
        await lembarTulisan(l, q.latin);
      } catch (e) {
        debugPrint('lembar tulisan: $e');
      }
    }
  }

  @override
  Widget build(BuildContext context) => BidangTulis(
        teks: q.a,
        latin: q.latin,
        sudah: b.ok,
        muncul: q.gb == null ? null : Gb(q.gb!, s: 84),
        jadi: _kumpul,
        selesai: () => b.benar([q.kata.isEmpty ? 'Hebat, hurufnya jadi.' : q.kata]),
      );
}

Future<void> lembarTulisan(List<(ui.Image, String?)> l, bool latin) async {
  final kata = l.first.$1.width > l.first.$1.height, kol = !kata && l.length > 3 ? 2 : 1, brs = (l.length / kol).ceil(), sw = 840 / kol, sh = kata ? 260.0 : min(sw, 330.0), h = (60 + brs * sh).round();
  final gb = [for (final (_, n) in l) n == null ? null : await gambarBenda(n)];
  final g = await gambarkan(900, h, (c) {
    c.drawColor(const Color(0xFFFFFDF6), BlendMode.src);
    for (var y = 60.0; y < h; y += 52) {
      c.drawLine(Offset(0, y), Offset(900, y), Paint()..color = const Color(0xFFCFE3EE)..strokeWidth = 2);
    }
    for (final (i, (k, _)) in l.indexed) {
      final a = 30 + (i % kol) * sw, b = 30 + (i ~/ kol) * sh, benda = gb[i], lg = benda == null ? 0.0 : sw * .34, s = min((sw - lg - 20) / k.width, (sh - 20) / k.height), w = k.width * s, x = a + (sw - w - lg * .8) / 2;
      c.drawImageRect(k, Rect.fromLTWH(0, 0, k.width.toDouble(), k.height.toDouble()), Rect.fromLTWH(x, b + (sh - k.height * s) / 2, w, k.height * s), Paint()..filterQuality = FilterQuality.medium);
      final u = min(lg * .75, sh * .6);
      if (benda != null) tempelGambar(c, benda, Rect.fromLTWH(x + w + 8, b + (sh - u) / 2, u, u));
    }
  });
  await Karyaku.simpan(g, kata ? 'Kata yang kutulis' : latin ? 'Aku bisa menulis' : 'Tulisan hijaiyahku', 'tulis');
  g.dispose();
}

// ================= PAPAN GAMBAR =================
/// [a] ajakan, [s] simetri, [nm] dan [lk] nama serta langkah belajar menggambar, [pena] kata kaligrafi dan artinya.
typedef SoalPapan = ({String a, int s, String nm, List<List<Path>>? lk, (String, String)? pena});
const _kuas = [('kuas', 'Kuas'), ('krayon', 'Krayon'), ('neon', 'Neon'), ('pelangi', 'Pelangi'), ('kilau', 'Kilau'), ('semprot', 'Semprot'), ('ember', 'Ember'), ('stiker', 'Stiker'), ('hapus', 'Hapus')];
const _stiker = ['bintang', 'bulan', 'matahari', 'bunga', 'kupu', 'awan', 'pohon', 'ikan', 'kucing', 'mobil', 'burung', 'apel', 'rumah', 'masjid', 'pelangi', 'roket'];

class _Papan extends StatefulWidget {
  const _Papan(this.b, this.q);
  final BabakGi b;
  final SoalPapan q;

  @override
  State<_Papan> createState() => _PapanState();
}

class _PapanState extends State<_Papan> with SingleTickerProviderStateMixin {
  late final Lukisan l = Lukisan(simetri: q.s);
  late int w = q.pena != null ? 0xFFF0C75E : q.lk != null ? 0xFF2B3440 : catGi[7];
  late String alat = q.pena != null ? 'pena' : 'kuas';
  late double tebal = q.pena != null ? 34 : adik ? 28 : 14;
  String stk = 'bintang', kt = 'putih';
  int ada = 0, ls = 0, ls0 = 0;
  Goresan? _kini;
  double _pj = 0;
  bool jadi = false;
  Karya? karya;
  late final AnimationController _tuntun = AnimationController(vsync: this, duration: const Duration(milliseconds: 1100))..forward();

  SoalPapan get q => widget.q;
  bool get adik => widget.b.m == 'balita';
  bool get belajar => q.lk != null && ls < q.lk!.length;
  String get judul => q.pena != null ? 'Kaligrafi: ${q.pena!.$2}' : q.lk != null ? q.nm : besarkan(q.a.replaceFirst(RegExp('^Gambar '), '').replaceFirst(RegExp(r'[.!].*$'), ''));

  @override
  void initState() {
    super.initState();
    l
      ..addListener(_segar)
      ..muatStiker(_stiker).catchError((Object e) => debugPrint('stiker: $e'));
  }

  bool _bisa = false, _sibuk = false;
  void _segar() {
    if (mounted && (l.bisaUrung != _bisa || l.sibuk != _sibuk)) {
      setState(() {
        _bisa = l.bisaUrung;
        _sibuk = l.sibuk;
      });
    }
  }

  @override
  void dispose() {
    l
      ..removeListener(_segar)
      ..dispose();
    _tuntun.dispose();
    super.dispose();
  }

  void _turun(Offset p, double sisi) {
    if (widget.b.ok || jadi || l.sibuk) return;
    final g = Goresan(j: alat, w: Color(w), b: alat == 'stiker' ? 24 + tebal : tebal, s: Random().nextInt(1000000), n: stk)..p.add(p * (sisiLukis / sisi));
    l
      ..ingat()
      ..goresan.add(g);
    if (alat == 'ember') {
      SuaraKuis.bunyi('petik', 2);
      SuaraKuis.getar();
      l.siram(g);
    } else {
      if (alat == 'stiker') {
        SuaraKuis.bunyi('pilih');
        SuaraKuis.getar();
      } else {
        _kini = g;
      }
      _pj = l.gores(g, 0, 1);
    }
    setState(() => ada++);
  }

  void _geser(Offset p, double sisi) {
    final g = _kini, t = p * (sisiLukis / sisi);
    if (g == null || (t - g.p.last).distance <= 2) return;
    g.p.add(t);
    _pj = l.gores(g, g.p.length - 1, g.p.length, _pj);
  }

  void _lepas() {
    _kini = null;
    l.satukan();
  }

  void _lanjutLangkah() {
    SuaraKuis.bunyi('petik', ls % 6);
    setState(() {
      ls++;
      ls0 = ada;
      if (!belajar) {
        alat = 'ember';
        w = catGi[2];
      }
    });
    _tuntun.forward(from: 0);
  }

  Future<void> _selesai() async {
    SuaraKuis.bunyi('pilih');
    setState(() => jadi = true);
    widget.b.benar([q.pena != null ? 'MasyaAllah, bagus sekali gambarnya!' : _sorak], 0);
    try {
      final kertas = q.pena != null ? null : await gambarKertas(Gi.kertas.firstWhere((x) => x.$1 == kt).$3);
      final g = await gambarkan(sisiLukis.toInt(), sisiLukis.toInt(), (c) {
        if (kertas != null) tempelGambar(c, kertas, const Rect.fromLTWH(0, 0, sisiLukis, sisiLukis));
        if (q.pena != null) latarEmas(c);
        l.lukis(c);
        if (q.pena != null) tulisMuat(c, q.pena!.$2, sisiLukis / 2, sisiLukis - 74, 28, const Color(0xFFE9D9AE), 500);
      });
      final k = await Karyaku.simpan(g, judul, q.pena != null ? 'kaligrafi' : q.lk != null ? 'belajar' : 'gambar');
      g.dispose();
      if (mounted) setState(() => karya = k);
    } catch (e) {
      debugPrint('papan: $e');
    }
  }

  @override
  Widget build(BuildContext context) {
    if (jadi) {
      return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        if (q.pena != null) _Kertas(label: judul, child: CustomPaint(painter: _LatarEmas(q.pena!, false), foregroundPainter: PelukisLukisan(l))) else PentasGi(l, judul: judul),
        _sela,
        TombolKarya(karya, widget.b.maju),
      ]);
    }
    final pena = q.pena, alatnya = pena != null ? const <(String, String)>[] : [for (final x in _kuas) if (!(adik && x.$1 == 'semprot') && !(belajar && x.$1 != 'kuas' && x.$1 != 'hapus')) x];
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      if (q.lk != null) ketGi(belajar ? 'Langkah ${ls + 1} dari ${q.lk!.length}: tebalkan garis putus-putus' : 'Sekarang warnai! Ketuk bagian gambarnya dengan ember', key: const Key('langkah-ket')),
      _Kertas(
        label: q.lk != null ? 'Papan belajar menggambar ${q.nm}' : pena != null ? 'Papan kaligrafi' : 'Papan gambar',
        bisa: l.bisaUrung,
        urung: () {
          SuaraKuis.bunyi('batal');
          l.urung();
          setState(() => ada = max(0, ada - 1));
        },
        child: LayoutBuilder(
          builder: (_, k) => Stack(fit: StackFit.expand, children: [
            if (pena != null) CustomPaint(painter: _LatarEmas(pena, true)) else SvgPicture.string(svgKertas(Gi.kertas.firstWhere((x) => x.$1 == kt).$3), excludeFromSemantics: true),
            if (belajar) AnimatedBuilder(animation: _tuntun, builder: (_, __) => CustomPaint(painter: _LukisTuntun(q.lk!, ls, MediaQuery.disableAnimationsOf(context) ? 1 : _tuntun.value))),
            if (q.s > 1 && ada == 0) CustomPaint(painter: _LukisSimetri(q.s)),
            BidangJari(key: const Key('seni-bidang'), tekan: (p) => _turun(p, k.maxWidth), geser: (p) => _geser(p, k.maxWidth), lepas: _lepas, child: RepaintBoundary(child: CustomPaint(size: Size.infinite, painter: PelukisLukisan(l)))),
          ]),
        ),
      ),
      _sela,
      if (belajar)
        TombolKuis(ls + 1 < q.lk!.length ? 'Langkah berikutnya' : 'Mulai mewarnai', key: const Key('langkah-lanjut'), ketuk: ada <= ls0 ? null : _lanjutLangkah)
      else ...[
        if (alatnya.isNotEmpty) ...[
          Wrap(alignment: WrapAlignment.center, spacing: 6, runSpacing: 6, children: [for (final (id, n) in alatnya) _alat(id, n)]),
          _sela,
        ],
        if (alat == 'stiker')
          Wrap(alignment: WrapAlignment.center, spacing: 8, runSpacing: 8, children: [
            for (final s in _stiker)
              TekanKuis(
                key: Key('stiker-$s'),
                label: 'Stiker $s',
                ketuk: () {
                  SuaraKuis.bunyi('ketuk');
                  setState(() => stk = s);
                },
                child: Container(width: 54, height: 54, alignment: Alignment.center, decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(16), border: Border.all(color: stk == s ? kuningTua : Warna.garisTipis, width: stk == s ? 3 : 1.5)), child: Gb(s, s: 38)),
              ),
          ])
        else if (alat != 'pelangi' && alat != 'hapus')
          PaletGi(w, (c) => setState(() => w = c), daftar: pena != null ? const [0xFFF0C75E, 0xFFFFFFFF, 0xFF8FE0C9, 0xFFFF9E80, 0xFF9EC5FF, 0xFFE7A6FF] : catGi),
        _sela,
        if (alat != 'ember')
          Row(mainAxisAlignment: MainAxisAlignment.center, spacing: 8, children: [
            for (final t in pena != null ? const [22.0, 34.0, 48.0] : const [7.0, 14.0, 28.0, 48.0])
              TekanKuis(
                key: Key('tebal-${t.toInt()}'),
                label: 'Ukuran ${t.toInt()}',
                ketuk: () {
                  SuaraKuis.bunyi('ketuk');
                  setState(() => tebal = t);
                },
                child: Container(width: 48, height: 48, alignment: Alignment.center, decoration: BoxDecoration(shape: BoxShape.circle, color: Warna.kartu, border: Border.all(color: tebal == t ? kuningTua : Warna.garisTipis, width: tebal == t ? 3 : 1.5)), child: Container(width: t * .5 + 5, height: t * .5 + 5, decoration: BoxDecoration(shape: BoxShape.circle, color: Warna.tinta))),
              ),
          ]),
        if (pena == null && q.lk == null) ...[
          _sela,
          Wrap(alignment: WrapAlignment.center, spacing: 8, runSpacing: 8, children: [
            for (final (id, n, isi) in Gi.kertas)
              Semantics(
                button: true,
                selected: kt == id,
                label: n,
                child: GestureDetector(
                  key: Key('kertas-$id'),
                  onTap: () {
                    SuaraKuis.bunyi('ketuk');
                    setState(() => kt = id);
                  },
                  child: Container(width: 48, height: 48, clipBehavior: Clip.antiAlias, decoration: BoxDecoration(borderRadius: BorderRadius.circular(14)), foregroundDecoration: BoxDecoration(borderRadius: BorderRadius.circular(14), border: Border.all(color: kt == id ? kuningTua : Warna.garisTipis, width: kt == id ? 4 : 1.5)), child: SvgPicture.string(svgKertas(isi), excludeFromSemantics: true)),
                ),
              ),
          ]),
        ],
        const SizedBox(height: 18),
        TombolKuis(pena != null ? 'Selesai' : 'Hidupkan gambarku', key: const Key('seni-selesai'), ketuk: ada - ls0 < (q.lk != null ? 1 : 3) || l.sibuk || widget.b.ok ? null : _selesai),
      ],
    ]);
  }

  Widget _alat(String id, String n) => TekanKuis(
        key: Key('alat-$id'),
        label: 'Alat $n',
        ketuk: () {
          SuaraKuis.bunyi('ketuk');
          setState(() => alat = id);
        },
        child: Container(
          width: 66,
          padding: const EdgeInsets.fromLTRB(4, 7, 4, 6),
          decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(16), border: Border.all(color: alat == id ? kuningTua : Warna.garisTipis, width: alat == id ? 3 : 1.5)),
          child: Column(children: [
            SizedBox(width: 40, height: 26, child: id == 'stiker' ? const Gb('bintang', s: 26) : id == 'hapus' ? const Icon(Icons.auto_fix_normal_rounded, size: 24) : id == 'ember' ? Icon(Icons.format_color_fill_rounded, size: 26, color: w == 0xFFFFFFFF ? const Color(0xFFC9D3DA) : Color(w)) : CustomPaint(painter: _LambangKuas(id, w == 0xFFFFFFFF ? 0xFFC9D3DA : w))),
            const SizedBox(height: 3),
            FittedBox(child: Text(n, style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700))),
          ]),
        ),
      );
}

class _LambangKuas extends CustomPainter {
  const _LambangKuas(this.j, this.w);
  final String j;
  final int w;

  @override
  void paint(Canvas c, Size z) {
    final p = Path()..moveTo(4, 17)..quadraticBezierTo(12, 5, 20, 14)..quadraticBezierTo(28, 23, 36, 9), warna = Color(w);
    Paint g(Color x, double t) => Paint()..color = x..style = PaintingStyle.stroke..strokeWidth = t..strokeCap = StrokeCap.round;
    switch (j) {
      case 'pelangi':
        for (final (i, x) in const [0xFFE5493B, 0xFFF59A2F, 0xFF4FB04A, 0xFF2F8FD0].indexed) {
          c.drawPath(p.shift(Offset(0, i * 3.2 - 5)), g(Color(x), 3.3));
        }
      case 'krayon':
        c.drawPath(putusPutus(p, isi: 1.6, sela: 1.2), g(warna, 8)..strokeCap = StrokeCap.butt);
      case 'semprot':
        for (var i = 0; i < 26; i++) {
          c.drawCircle(Offset(20 + cos(i * 2.4) * (2 + i * .55), 13 + sin(i * 2.4) * (1 + i * .36)), 1.3, Paint()..color = warna);
        }
      default:
        c.drawPath(p, g(j == 'neon' ? warna.withValues(alpha: .45) : warna, 7));
        if (j == 'neon') c.drawPath(p, g(const Color(0xFFFFFFFF), 2.5));
        if (j == 'kilau') {
          c
            ..drawPath(bintangPath(12, 9, 6, n: 4, dalam: .35), Paint()..color = const Color(0xFFFFD95A))
            ..drawPath(bintangPath(29, 14, 4.4, n: 4, dalam: .35), Paint()..color = const Color(0xFFFFD95A));
        }
    }
  }

  @override
  bool shouldRepaint(_LambangKuas o) => o.j != j || o.w != w;
}

class _LukisTuntun extends CustomPainter {
  const _LukisTuntun(this.lk, this.ls, this.v);
  final List<List<Path>> lk;
  final int ls;
  final double v;

  @override
  void paint(Canvas c, Size z) {
    c.scale(z.width / 300);
    for (var i = 0; i <= ls; i++) {
      final p = Paint()..color = i == ls ? const Color(0xFFE2703A) : const Color(0xFFC9D6DC)..style = PaintingStyle.stroke..strokeWidth = i == ls ? 4 : 3..strokeCap = StrokeCap.round;
      for (final d in lk[i]) {
        c.drawPath(i == ls ? putusPutus(d, sampai: v) : d, p);
      }
    }
  }

  @override
  bool shouldRepaint(_LukisTuntun o) => o.v != v || o.ls != ls;
}

class _LukisSimetri extends CustomPainter {
  const _LukisSimetri(this.n);
  final int n;

  @override
  void paint(Canvas c, Size z) {
    final o = z.center(Offset.zero), p = Paint()..color = const Color(0x809BB0BD)..strokeWidth = 2;
    for (var i = 0; i < n; i++) {
      final a = -pi / 2 + i * 2 * pi / n;
      c.drawLine(o, o + Offset(cos(a), sin(a)) * z.width, p);
    }
  }

  @override
  bool shouldRepaint(_LukisSimetri o) => o.n != n;
}

// ---------- kaligrafi ----------
/// Papan hijau tua dengan pinggir emas, ukuran 720 x 720.
void latarEmas(Canvas c) {
  const s = sisiLukis, k = Rect.fromLTWH(0, 0, s, s);
  c.drawRect(k, Paint()..shader = const RadialGradient(radius: .72, colors: [Color(0xFF1E4D45), Color(0xFF0C2925)]).createShader(k));
  Paint g(double t) => Paint()..color = const Color(0xFFD9B04C)..style = PaintingStyle.stroke..strokeWidth = t;
  c
    ..drawRect(k.deflate(24), g(5))
    ..drawRect(k.deflate(36), g(1.6));
  for (final o in const [Offset(36, 36), Offset(s - 36, 36), Offset(36, s - 36), Offset(s - 36, s - 36)]) {
    for (final (r, w) in const [(34.0, 0xFF0E302B), (28.0, 0xFFD9B04C), (17.0, 0xFF0E302B), (9.0, 0xFFD9B04C)]) {
      c.drawPath(bintangPath(o.dx, o.dy, r, n: 8, dalam: .76), Paint()..color = Color(w));
    }
  }
}

class _LatarEmas extends CustomPainter {
  const _LatarEmas(this.p, this.contoh);
  final (String, String) p;
  final bool contoh; // huruf contoh yang ditebalkan

  static TextPainter _tp(String t, double u, Paint p) => TextPainter(text: TextSpan(text: t, style: TextStyle(fontFamily: 'LPMQ', fontFamilyFallback: const ['Naskh'], fontSize: u, height: 1.7, foreground: p)), textAlign: TextAlign.center, textDirection: TextDirection.rtl)..layout();

  @override
  void paint(Canvas c, Size z) {
    c
      ..save()
      ..scale(z.width / sisiLukis);
    latarEmas(c);
    tulisMuat(c, p.$2, sisiLukis / 2, sisiLukis - 74, 28, const Color(0xFFE9D9AE), 500);
    if (contoh) {
      final k = p.$1.split(' '), t = k.length > 2 ? '${k.first}\n${k.skip(1).join(' ')}' : p.$1;
      var u = t.contains('\n') ? 190.0 : 330.0, a = _tp(t, u, Paint());
      while ((a.width > sisiLukis - 170 || a.height > sisiLukis - 150) && u > 40) {
        a = _tp(t, u -= 8, Paint());
      }
      final o = Offset((sisiLukis - a.width) / 2, (sisiLukis - a.height) / 2 - 20);
      _tp(t, u, Paint()..color = const Color(0x33FFFFFF)).paint(c, o);
      _tp(t, u, Paint()..color = const Color(0xD9F0D796)..style = PaintingStyle.stroke..strokeWidth = 2).paint(c, o);
    }
    c.restore();
  }

  @override
  bool shouldRepaint(_LatarEmas o) => o.p != p || o.contoh != contoh;
}

// ================= PANGGUNG =================
const _tempat = [('jalan', 'Halaman'), ('padang', 'Padang'), ('malam', 'Malam'), ('pasar', 'Pasar'), ('kamar', 'Kamar')];
const _gerakan = [('lompat', 'Lompat'), ('terbang', 'Terbang'), ('goyang', 'Goyang'), ('jalan', 'Jalan'), ('putar', 'Putar')];

/// Goresan diputar ulang dari awal, lalu gambarnya bergerak di tempat yang dipilih.
class PentasGi extends StatefulWidget {
  const PentasGi(this.l, {super.key, required this.judul});
  final Lukisan l;
  final String judul;

  @override
  State<PentasGi> createState() => _PentasGiState();
}

class _PentasGiState extends State<PentasGi> with SingleTickerProviderStateMixin {
  late final Lukisan ulang = Lukisan(simetri: widget.l.simetri)..stiker.addAll(widget.l.stiker);
  late final AnimationController _jam = AnimationController(vsync: this, duration: const Duration(seconds: 120));
  Rect? kotak;
  String tp = 'jalan', gr = 'lompat';
  bool hidup = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _putar());
  }

  @override
  void dispose() {
    _jam.dispose();
    ulang.dispose();
    super.dispose();
  }

  Future<void> _putar() async {
    final tenang = MediaQuery.disableAnimationsOf(context);
    try {
      final k = await widget.l.tepi();
      if (!mounted) return;
      setState(() => kotak = k);
      if (!tenang && !Berkas.uji) {
        final n = widget.l.goresan.fold(0, (t, g) => t + g.p.length + 6), langkah = max(1, (n / min(260, 55 + n * .3)).ceil());
        for (final g in widget.l.goresan) {
          if (g.j == 'ember') {
            await ulang.siram(g);
          } else {
            var d = 0.0;
            for (var i = 0; i < g.p.length; i += langkah) {
              d = ulang.gores(g, i, min(g.p.length, i + langkah), d);
              await Future<void>.delayed(const Duration(milliseconds: 16));
              if (!mounted) return;
            }
          }
          if (!mounted) return;
        }
      }
    } catch (e) {
      debugPrint('panggung: $e');
    }
    if (!mounted) return;
    setState(() => hidup = true);
    SuaraKuis.bunyi('lulus', 2);
    if (!tenang) unawaited(_jam.repeat());
  }

  /// Letak tokoh (bagian dari ukurannya), lalu gerak badannya.
  Widget _bergerak(double w, double h, Widget anak) => AnimatedBuilder(
        animation: _jam,
        child: anak,
        builder: (_, a) {
          final t = _jam.value * 120;
          double bolak(double lama) => (1 - cos(t / lama * pi)) / 2;
          var letak = Offset.zero, skala = 1.0, pekat = 1.0;
          final m = Matrix4.identity();
          var poros = Alignment.bottomCenter;
          if (_jam.isAnimating) {
            switch (gr) {
              case 'lompat':
                final f = t / 1.05 % 1, y = f < .18 || f > .82 ? 0.0 : sin((f - .18) / .64 * pi), pijak = f < .18 ? 1 - f / .18 : f > .82 ? (f - .82) / .18 : 0.0;
                m
                  ..translateByDouble(0, -h * .17 * y, 0, 1)
                  ..scaleByDouble(1 + .07 * pijak - .04 * (1 - pijak) * (1 - y), 1 - .1 * pijak + .05 * (1 - pijak) * (1 - y), 1, 1);
                skala = 1 - .3 * y;
                pekat = 1 - .5 * y;
              case 'terbang':
                final f = t / 5.2 * 2 * pi;
                letak = Offset(w * .17 * -cos(f), h * (-.24 + .09 * cos(f * 2)));
                m
                  ..rotateZ(-cos(f) * 5 * pi / 180)
                  ..scaleByDouble(1 + .03 * bolak(.9), 1 - .05 * bolak(.9), 1, 1);
                pekat = .35;
              case 'goyang':
                final a = bolak(1.3) * 2 - 1;
                m
                  ..rotateZ(9 * a * pi / 180)
                  ..setEntry(0, 1, m.entry(0, 1) - tan(4 * a * pi / 180));
              case 'jalan':
                final f = t / 6 % 1, kiri = f >= .5, g = kiri ? (f - .5) * 2 : f * 2;
                letak = Offset(w * (kiri ? .26 - .52 * g : -.26 + .52 * g), 0);
                m
                  ..scaleByDouble(kiri ? -1 : 1, 1, 1, 1)
                  ..translateByDouble(0, -h * .04 * bolak(.42), 0, 1)
                  ..rotateZ((bolak(.42) * 7 - 3.5) * pi / 180);
              case 'putar':
                poros = Alignment.center;
                m.rotateZ(Curves.easeInOut.transform(t / 3.2 % 1) * 2 * pi);
            }
          }
          return Transform.translate(
            offset: letak,
            child: Stack(clipBehavior: Clip.none, children: [
              Positioned(left: w * .12, right: w * .12, bottom: -h * .04, height: h * .09, child: Transform.scale(scale: skala, child: DecoratedBox(decoration: BoxDecoration(borderRadius: BorderRadius.all(Radius.elliptical(w * .38, h * .045)), color: Color.fromRGBO(20, 30, 40, .24 * pekat))))),
              Transform(transform: m, alignment: poros, child: a),
            ]),
          );
        },
      );

  @override
  Widget build(BuildContext context) => Column(children: [
        Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 480),
            child: AspectRatio(
              aspectRatio: 360 / 250,
              child: ClipRRect(
                borderRadius: BorderRadius.circular(26),
                child: LayoutBuilder(builder: (context, b) {
                  final k = kotak, r = k == null ? 1.0 : k.height / k.width, sk = min(1.0, 1.2 * r), h = r > .95 ? b.maxHeight * .74 : b.maxWidth * .58 * max(.7, sk) * r, w = h / r;
                  return Stack(alignment: Alignment.bottomCenter, children: [
                    const Positioned.fill(child: ColoredBox(color: Color(0xFFCFE6EC))),
                    Positioned.fill(child: AnimatedSwitcher(duration: gerak(context, 400), child: SizedBox.expand(key: ValueKey(tp), child: GambarSitus('adegan/$tp.webp', fit: BoxFit.cover)))),
                    if (k != null)
                      Positioned(
                        bottom: b.maxHeight * .07,
                        width: w,
                        height: h,
                        child: Semantics(label: 'Gambar ${widget.judul} bergerak', child: _bergerak(w, h, SizedBox(width: w, height: h, child: CustomPaint(painter: PelukisLukisan(hidup ? widget.l : ulang, potong: k))))),
                      ),
                  ]);
                }),
              ),
            ),
          ),
        ),
        _sela,
        PilGi(_gerakan, gr, (v) => setState(() => gr = v), label: 'Pilih gerak'),
        const SizedBox(height: 10),
        PilGi([for (final (a, b) in _tempat) ('t-$a', b)], 't-$tp', (v) => setState(() => tp = v.substring(2)), label: 'Pilih tempat'),
      ]);
}

// ================= DAFTAR =================
SoalPapan _papan({String a = '', int s = 1, String nm = '', List<List<Path>>? lk, (String, String)? pena}) => (a: a, s: s, nm: nm, lk: lk, pena: pena);

final Map<String, JenisGi> seniGi = {
  'warnai': JenisGi<LembarWarna>(
    (k, d, m, l) => [lembarDari(k < 3 ? giliranGi('lembar$k', Gi.lembar(k), d, (x) => '${x[0]}') : k < 6 || d.r() < .5 ? giliranGi('pandang', Gi.pandang, d, (x) => '${x[0]}') : Gi.mozaik[(k - 5).clamp(1, 4) - 1])],
    _Warnai.new,
  ),
  'gambar': JenisGi<SoalPapan>((k, d, m, l) => [_papan(a: giliranGi('ide$m', Gi.ide(m), d, (x) => x), s: const [1, 1, 2, 6, 8][l - 1])], _Papan.new, tanya: (q) => q.a, ucap: (q) => [q.a]),
  'langkah': JenisGi<SoalPapan>(
    (k, d, m, l) {
      final x = giliranGi('langkah$l', [for (final x in Gi.langkah) if (x[1] == l) x], d, (x) => '${x[0]}');
      return [_papan(nm: '${x[0]}', lk: [for (final y in (x[2] as List).cast<List>()) [for (final z in y) jalurRingkas('$z')]])];
    },
    _Papan.new,
    tanya: (q) => 'Belajar menggambar ${q.nm.toLowerCase()}',
    ucap: (_) => const ['Ikuti garisnya, satu per satu!'],
  ),
  'kaligrafi': JenisGi<SoalPapan>((k, d, m, l) => [_papan(pena: giliranGi('kaligrafi$l', Gi.kaligrafi[l - 1], d, (x) => x.$1))], _Papan.new, tanya: (q) => q.pena!.$2, ucap: (_) => const ['Ikuti hurufnya pelan-pelan dengan pena.']),
  'komik': JenisGi<SoalKomik>(buatKomik, KomikGi.new, tanya: (q) => 'Bikin komik: ${q.jd}', ucap: (_) => const ['Ayo bikin komikmu sendiri!']),
  'cerita': JenisGi<SoalCerita>(buatCerita, CeritaGi.new, ucap: (_) => const ['Lihat gambarnya, lalu tulis ceritamu!']),
  'titik': JenisGi<SoalTitik>(
    (k, d, m, l) {
      final (a, b) = k <= 1 ? (0, 2) : k == 2 ? (0, 4) : k == 3 ? (2, 6) : k < 6 ? (4, 8) : (5, 10);
      final t = Gi.titik;
      return [for (final (n, p) in d.ambil(t.sublist(a, min(b, t.length)), 2)) (n: n, t: pecahTitik(p, kd(k, const [0, 0, 8, 12, 16, 20, 24])), x: k >= 7 ? 5 : k >= 6 ? 2 : 1, w: const [0xFFF6B92C, 0xFF4FB3DF, 0xFFF08DB5, 0xFF5DB84E][d.n(4)])];
    },
    _Titik.new,
  ),
  'abc': JenisGi<SoalTulis>(buatAbc, _Menulis.new),
  'tulis': JenisGi<SoalTulis>(buatHijaiyah, _Menulis.new),
  'gosok': JenisGi<SoalGosok>(
    (k, d, m, l) => [for (final a in d.ambil(bayangGi, 5)) (a: a, t: kd(k, const [80.0, 66.0, 54.0, 44.0, 34.0, 28.0, 24.0]), op: d.ak([a, ...d.ambil([for (final x in bayangGi) if (x != a) x], kd(k, const [1, 2, 2, 3, 3, 5, 5]))]))],
    _Gosok.new,
  ),
};
