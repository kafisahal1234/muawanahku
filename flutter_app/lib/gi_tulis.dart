// Menulis yang seru: Bikin komik (tempat, tokoh, gaya, dan balon kata dipilih sendiri) dan Tulis cerita dari gambar yang dikocok (src/gi_tulis.js).
// Yang ditulis anak tetap di HP ini; hasilnya masuk Karyaku.
import 'dart:math';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';

import 'adegan.dart';
import 'bagian_kuis.dart';
import 'berkas.dart';
import 'gi.dart';
import 'gi_seni.dart';
import 'karya.dart';
import 'kuis.dart';
import 'layar_gi.dart';
import 'lukisan.dart';
import 'suara_kuis.dart';
import 'tema.dart';

const _sorak = 'Wah, berwarna sekali! Aku suka!';

/// Gambar adegan dari situs, dibuka sekali; null bila belum bisa diunduh.
final _adegan = <String, ui.Image>{};
Future<ui.Image?> gambarAdegan(String n) async {
  if (Berkas.uji) return null;
  try {
    return _adegan[n] ??= await bukaGambar(await (await Berkas.gambar('adegan/$n.webp')).readAsBytes());
  } catch (e) {
    debugPrint('adegan $n: $e');
    return null;
  }
}

// ================= KOMIK =================
const _lb = 720.0, _tg = 420.0;
const _tempat = [('jalan', 'Halaman'), ('asrama', 'Asrama'), ('kamar', 'Kamar'), ('dapur', 'Dapur'), ('makan', 'Ruang makan'), ('pasar', 'Pasar'), ('sekolah', 'Kelas'), ('masjid', 'Masjid'), ('malam', 'Malam'), ('padang', 'Padang')];
const _tokoh = [('adik', 'Adik'), ('teman', 'Teman'), ('santri', 'Santri'), ('putri', 'Putri'), ('kakak', 'Kakak'), ('ibu', 'Ibu'), ('ayah', 'Ayah'), ('ustadzah', 'Ustadzah'), ('guru', 'Guru'), ('musyrif', 'Musyrif'), ('nenek', 'Nenek'), ('kakek', 'Kakek')];
const _gaya = [('diam', 'Berdiri'), ('sapa', 'Menyapa'), ('senang', 'Gembira'), ('marah', 'Kesal'), ('sedih', 'Sedih'), ('kaget', 'Kaget'), ('tunjuk', 'Menunjuk'), ('ulur', 'Memberi'), ('jalan', 'Berjalan'), ('duduk', 'Duduk'), ('doa', 'Berdoa')];
const _ide = {
  'anak': ['Sandal yang tertukar', 'Kucing masuk kelas', 'Bekal untuk teman', 'Hujan di tengah jalan', 'Rahasia kotak biru'],
  'remaja': ['Pesan yang salah kirim', 'Piket yang terlupa', 'Teman baru di asrama', 'Lomba tinggal satu hari', 'Uang yang ditemukan'],
  'dewasa': ['Antrean di pasar', 'Tetangga baru', 'Anak bertanya tentang bulan', 'Resep nenek', 'Satu hari tanpa ponsel'],
};
typedef SoalKomik = ({String jd, int n});
List<SoalKomik> buatKomik(int k, Dadu d, String m, int l) => [(jd: d.ak(_ide[m] ?? _ide['anak']!).first, n: const [2, 3, 4, 4, 6][l - 1])];

/// Satu kotak komik: tempat, dua tokoh (nama dan gayanya), kata, dan siapa yang bicara.
class KotakKomik {
  KotakKomik(int i)
      : l = _tempat[const [0, 1, 6, 5, 7, 3][i % 6]].$1,
        o = [('adik', 'sapa'), i.isOdd ? ('teman', 'diam') : null];
  String l, t = '';
  List<(String, String)?> o;
  int s = 0;

  List<String> get perlu => [l, for (final x in o) if (x != null) '${x.$1}_${x.$2}'];
}

/// Melukis satu kotak di kanvas 720 x 420; gambar yang belum siap dilewati.
void lukisKotak(Canvas c, KotakKomik p, Map<String, ui.Image> g, [int no = 0]) {
  const kotak = Rect.fromLTWH(0, 0, _lb, _tg);
  Rect utuh(ui.Image x) => Rect.fromLTWH(0, 0, x.width.toDouble(), x.height.toDouble());
  final halus = Paint()..filterQuality = FilterQuality.medium, latar = g[p.l];
  c
    ..save()
    ..clipRect(kotak)
    ..drawRect(kotak, Paint()..color = const Color(0xFFCFE6EC));
  if (latar != null) c.drawImageRect(latar, utuh(latar), kotak, halus);
  final dua = p.o[0] != null && p.o[1] != null, letak = dua ? const [_lb * .3, _lb * .7] : const [_lb / 2, _lb / 2];
  const t = 330.0, l = t * 510 / 600;
  for (final (i, x) in p.o.indexed) {
    final f = x == null ? null : g['${x.$1}_${x.$2}'];
    if (f == null) continue;
    c
      ..save()
      ..translate(letak[i], _tg - 14);
    if (i == 1) c.scale(-1, 1);
    c
      ..drawImageRect(f, utuh(f), const Rect.fromLTWH(-l / 2, -t * .94, l, t), halus)
      ..restore();
  }
  final kata = p.t.trim();
  if (kata.isNotEmpty) {
    var u = 40.0;
    TextPainter tp() => TextPainter(text: TextSpan(text: kata, style: TextStyle(fontSize: u, height: 1.2, fontWeight: FontWeight.w700, color: const Color(0xFF1F2933))), textAlign: TextAlign.center, textDirection: TextDirection.ltr)..layout(maxWidth: _lb - 110);
    var a = tp();
    while (a.height > u * 1.2 * 3.2 && u > 18) {
      u -= 2;
      a = tp();
    }
    final w = max(150.0, a.width) + 48, h = a.height + 26, sx = letak[p.o[p.s] != null ? p.s : p.o[0] != null ? 0 : 1], x = (sx - w / 2).clamp(16.0, max<double>(16.0, _lb - 16 - w)), uj = sx.clamp(x + 40, x + w - 40);
    final balon = Path.combine(PathOperation.union, Path()..addRRect(RRect.fromRectAndRadius(Rect.fromLTWH(x, 14, w, h), const Radius.circular(26))), Path()..addPolygon([Offset(uj - 17, 10 + h), Offset(uj + 4, 40 + h), Offset(uj + 15, 10 + h)], true));
    c
      ..drawPath(balon, Paint()..color = const Color(0xFFFFFFFF))
      ..drawPath(balon, Paint()..color = const Color(0xFF1F2933)..style = PaintingStyle.stroke..strokeWidth = 4..strokeJoin = StrokeJoin.round);
    a.paint(c, Offset(x + (w - a.width) / 2, 14 + (h - a.height) / 2));
  }
  if (no > 0) {
    c.drawCircle(const Offset(_lb - 34, _tg - 34), 22, Paint()..color = const Color(0xFFF8C81C));
    final n = TextPainter(text: TextSpan(text: '$no', style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w700, color: Color(0xFF1F2933))), textDirection: TextDirection.ltr)..layout();
    n.paint(c, Offset(_lb - 34 - n.width / 2, _tg - 34 - n.height / 2));
  }
  c.restore();
}

class _PelukisKotak extends CustomPainter {
  const _PelukisKotak(this.p, this.g, this.no);
  final KotakKomik p;
  final Map<String, ui.Image> g;
  final int no;

  @override
  void paint(Canvas c, Size z) {
    c.scale(z.width / _lb);
    lukisKotak(c, p, g, no);
  }

  @override
  bool shouldRepaint(_PelukisKotak o) => true;
}

class KomikGi extends StatefulWidget {
  const KomikGi(this.b, this.q, {super.key});
  final BabakGi b;
  final SoalKomik q;

  @override
  State<KomikGi> createState() => _KomikGiState();
}

class _KomikGiState extends State<KomikGi> {
  late final p = [for (var i = 0; i < widget.q.n; i++) KotakKomik(i)];
  late final _jd = TextEditingController(text: widget.q.jd);
  final _kata = TextEditingController(), g = <String, ui.Image>{};
  int i = 0;
  String tab = 'bicara';
  bool jadi = false;
  Karya? karya;

  @override
  void initState() {
    super.initState();
    _muat();
  }

  @override
  void dispose() {
    _jd.dispose();
    _kata.dispose();
    super.dispose();
  }

  Future<void> _muat() async {
    final perlu = {for (final x in p) ...x.perlu}.where((n) => !g.containsKey(n)).toList();
    for (final (j, x) in (await Future.wait(perlu.map(gambarAdegan))).indexed) {
      if (x != null) g[perlu[j]] = x;
    }
    if (mounted) setState(() {});
  }

  void _pilih(int j) {
    SuaraKuis.bunyi('ketuk');
    setState(() {
      i = j;
      _kata.text = p[j].t;
    });
  }

  void _tokohnya(int n, {String? siapa, String? gaya}) {
    final k = p[i], lama = k.o[n];
    final baru = siapa == '' ? null : (siapa ?? lama?.$1 ?? 'adik', gaya ?? lama?.$2 ?? 'diam');
    if (baru == null && k.o[1 - n] == null) return;
    setState(() {
      k.o[n] = baru;
      if (k.o[k.s] == null) k.s = 1 - k.s;
    });
    _muat();
  }

  Future<void> _selesai() async {
    SuaraKuis.bunyi('pilih');
    FocusScope.of(context).unfocus();
    setState(() => jadi = true);
    widget.b.benar(const [_sorak], 0);
    final judul = _jd.text.trim().isEmpty ? widget.q.jd : _jd.text.trim();
    try {
      await _muat();
      final kol = p.length > 3 ? 2 : 1, brs = (p.length / kol).ceil(), w = kol * _lb + (kol + 1) * 22, h = 118 + brs * (_tg + 22);
      final x = await gambarkan(w.round(), h.round(), (c) {
        c.drawColor(const Color(0xFFFFF6DC), BlendMode.src);
        tulisMuat(c, judul, w / 2, 78, 74, const Color(0xFFC2542B), w - 80);
        for (final (j, k) in p.indexed) {
          c
            ..save()
            ..translate(22 + (j % kol) * (_lb + 22), 118 + (j ~/ kol) * (_tg + 22));
          lukisKotak(c, k, g, j + 1);
          c
            ..drawRect(const Rect.fromLTWH(0, 0, _lb, _tg), Paint()..color = const Color(0xFF1F2933)..style = PaintingStyle.stroke..strokeWidth = 6)
            ..restore();
        }
      });
      final k = await Karyaku.simpan(x, judul, 'komik');
      x.dispose();
      if (mounted) setState(() => karya = k);
    } catch (e) {
      debugPrint('komik: $e');
    }
  }

  Widget _kotak(int j) => TekanKuis(
        key: Key('komik-$j'),
        label: 'Kotak ${j + 1}',
        ketuk: () => _pilih(j),
        child: Container(
          decoration: BoxDecoration(borderRadius: BorderRadius.circular(10), border: Border.all(color: j == i ? kuningTua : const Color(0xFF1F2933), width: j == i ? 5 : 3)),
          clipBehavior: Clip.antiAlias,
          child: AspectRatio(aspectRatio: _lb / _tg, child: CustomPaint(painter: _PelukisKotak(p[j], g, j + 1))),
        ),
      );

  Widget _gambar(List<(String, String)> l, String v, void Function(String) set, String Function(String) alamat, {double besar = 1, String label = ''}) => Semantics(
        container: true,
        label: label,
        child: SizedBox(
          height: 112,
          child: ListView(key: ValueKey('$tab$label'), scrollDirection: Axis.horizontal, children: [
            for (final (id, n) in l)
              Padding(
                padding: const EdgeInsets.only(right: 8),
                child: TekanKuis(
                  key: Key('komik-pilih-$id'),
                  label: n,
                  ketuk: () {
                    SuaraKuis.bunyi('ketuk');
                    set(id);
                  },
                  child: Container(
                    width: 88,
                    padding: const EdgeInsets.all(5),
                    decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(16), border: Border.all(color: v == id ? kuningTua : Warna.garisTipis, width: v == id ? 3 : 1.5)),
                    child: Column(children: [
                      Expanded(
                        child: ClipRRect(
                          borderRadius: BorderRadius.circular(10),
                          child: ColoredBox(
                            color: const Color(0x223E8E7E),
                            child: SizedBox.expand(child: id.isEmpty ? const Icon(Icons.remove_rounded) : Transform.scale(scale: besar, alignment: const Alignment(0, -.74), child: GambarSitus('adegan/${alamat(id)}.webp', fit: besar > 1 ? BoxFit.contain : BoxFit.cover))),
                          ),
                        ),
                      ),
                      const SizedBox(height: 4),
                      FittedBox(child: Text(n, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700))),
                    ]),
                  ),
                ),
              ),
          ]),
        ),
      );

  @override
  Widget build(BuildContext context) {
    if (jadi) return HasilKarya(karya, widget.b.maju);
    final k = p[i], kurang = [for (final x in p) if (x.t.trim().isEmpty) x].length, n = tab == 't1' ? 1 : 0;
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      TextField(controller: _jd, maxLength: 36, textAlign: TextAlign.center, style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w800), decoration: const InputDecoration(labelText: 'Judul komik', counterText: '')),
      const SizedBox(height: 12),
      if (p.length.isOdd) Padding(padding: const EdgeInsets.only(bottom: 9), child: _kotak(0)),
      for (var j = p.length.isOdd ? 1 : 0; j < p.length; j += 2) Padding(padding: const EdgeInsets.only(bottom: 9), child: Row(spacing: 9, children: [Expanded(child: _kotak(j)), Expanded(child: _kotak(j + 1))])),
      const SizedBox(height: 6),
      PilGi(const [('bicara', 'Kata'), ('t0', 'Tokoh kiri'), ('t1', 'Tokoh kanan'), ('tempat', 'Tempat')], tab, (v) => setState(() => tab = v), label: 'Mengatur kotak ${i + 1}'),
      const SizedBox(height: 12),
      if (tab == 'bicara') ...[
        TextField(key: const Key('komik-kata'), controller: _kata, maxLength: 90, minLines: 2, maxLines: 3, onChanged: (v) => setState(() => k.t = v), decoration: InputDecoration(hintText: 'Tulis yang diucapkan di kotak ${i + 1}', counterText: '')),
        if (k.o[0] != null && k.o[1] != null) Padding(padding: const EdgeInsets.only(top: 10), child: PilGi(const [(0, 'Kiri bicara'), (1, 'Kanan bicara')], k.s, (v) => setState(() => k.s = v), label: 'Siapa yang bicara')),
      ] else if (tab == 'tempat')
        _gambar(_tempat, k.l, (v) {
          setState(() => k.l = v);
          _muat();
        }, (v) => v, label: 'Pilih tempat')
      else ...[
        _gambar([('', 'Tidak ada'), ..._tokoh], k.o[n]?.$1 ?? '', (v) => _tokohnya(n, siapa: v), (v) => '${v}_diam', besar: 2.5, label: 'Pilih tokoh'),
        if (k.o[n] != null) Padding(padding: const EdgeInsets.only(top: 8), child: _gambar(_gaya, k.o[n]!.$2, (v) => _tokohnya(n, gaya: v), (v) => '${k.o[n]!.$1}_$v', besar: 1.15, label: 'Pilih gaya')),
      ],
      const SizedBox(height: 16),
      TombolKuis(kurang > 0 ? 'Isi $kurang kotak lagi' : 'Komikku jadi', key: const Key('seni-selesai'), ketuk: kurang > 0 || widget.b.ok ? null : _selesai),
    ]);
  }
}

/// Gambar karya yang baru jadi beserta tombolnya.
class HasilKarya extends StatelessWidget {
  const HasilKarya(this.k, this.maju, {super.key});
  final Karya? k;
  final VoidCallback maju;

  @override
  Widget build(BuildContext context) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        if (k == null) const SizedBox(height: 220, child: Center(child: CircularProgressIndicator())) else ConstrainedBox(constraints: BoxConstraints(maxHeight: MediaQuery.sizeOf(context).height * .62), child: Image.memory(k!.g, fit: BoxFit.contain, semanticLabel: k!.j)),
        const SizedBox(height: 16),
        TombolKarya(k, maju),
      ]);
}

// ================= TULIS CERITA =================
const _gambarCerita = ['kucing', 'gajah', 'unta', 'lebah', 'burung', 'ikan', 'kelinci', 'bulan', 'matahari', 'hujan', 'pelangi', 'pohon', 'bunga', 'rumah', 'masjid', 'pasar', 'buku', 'pensil', 'roti', 'madu', 'apel', 'payung', 'perahu', 'bus', 'roket', 'mobil', 'bola', 'lampu', 'kunci', 'topi'];
const _awalan = {
  'anak': ['Pada suatu pagi,', 'Tiba-tiba', 'Aku punya teman bernama', 'Di balik pohon itu'],
  'remaja': ['Tidak ada yang tahu bahwa', 'Malam itu,', 'Seandainya aku bisa mengulang hari itu,', 'Semua bermula ketika'],
  'dewasa': ['Saya masih ingat ketika', 'Ibu pernah berkata,', 'Perjalanan itu dimulai', 'Hari ini saya belajar'],
};
typedef SoalCerita = ({int n, int min, List<String> aw});
List<SoalCerita> buatCerita(int k, Dadu d, String m, int l) => [(n: const [2, 3, 3, 4, 5][l - 1], min: (m == 'remaja' || m == 'dewasa' ? const [90, 140, 200, 280, 380] : const [40, 60, 90, 130, 180])[l - 1], aw: _awalan[m] ?? _awalan['anak']!)];

class CeritaGi extends StatefulWidget {
  const CeritaGi(this.b, this.q, {super.key});
  final BabakGi b;
  final SoalCerita q;

  @override
  State<CeritaGi> createState() => _CeritaGiState();
}

class _CeritaGiState extends State<CeritaGi> {
  final _isi = TextEditingController(), _jd = TextEditingController(), _fokus = FocusNode(), _d = Dadu(DateTime.now().microsecondsSinceEpoch & 0x7fffffff);
  late List<String> g = _kocok();
  bool jadi = false;
  Karya? karya;

  List<String> _kocok() => _d.ambil([for (final x in _gambarCerita) if (IsiKuis.gambar[x] != null) x], widget.q.n);

  @override
  void dispose() {
    _isi.dispose();
    _jd.dispose();
    _fokus.dispose();
    super.dispose();
  }

  Future<void> _selesai() async {
    SuaraKuis.bunyi('pilih');
    FocusScope.of(context).unfocus();
    setState(() => jadi = true);
    widget.b.benar(const [_sorak], 0);
    final judul = _jd.text.trim().isEmpty ? 'Ceritaku' : _jd.text.trim();
    try {
      const w = 1000.0, th = 58.0, atas = 372.0;
      final tp = TextPainter(text: TextSpan(text: _isi.text.trim(), style: const TextStyle(fontSize: 36, height: th / 36, fontWeight: FontWeight.w600, color: Color(0xFF24323E))), textDirection: TextDirection.ltr, strutStyle: const StrutStyle(fontSize: 36, height: th / 36, forceStrutHeight: true))..layout(maxWidth: w - 170);
      final h = max(1180.0, atas + tp.height + 70), gb = [for (final x in g) await gambarBenda(x)], s = min(170.0, (w - 120) / g.length - 20);
      final x = await gambarkan(w.toInt(), h.ceil(), (c) {
        c
          ..drawColor(const Color(0xFFFFFDF4), BlendMode.src)
          ..drawRect(const Rect.fromLTWH(0, 0, w, 350), Paint()..color = const Color(0xFFFBE7C2));
        for (var y = atas + th - 8; y < h - 30; y += th) {
          c.drawLine(Offset(60, y), Offset(w - 60, y), Paint()..color = const Color(0xFFCFE0EA)..strokeWidth = 2);
        }
        c.drawLine(const Offset(70, 350), Offset(70, h), Paint()..color = const Color(0xFFF3B0A6)..strokeWidth = 2);
        tulisMuat(c, judul, w / 2, 96, 66, const Color(0xFF8A4B14), w - 120);
        for (final (i, b) in gb.indexed) {
          if (b == null) continue;
          c
            ..save()
            ..translate(w / 2 + (i - (gb.length - 1) / 2) * (s + 24), 226)
            ..rotate(i.isOdd ? .07 : -.07);
          tempelGambar(c, b, Rect.fromCenter(center: Offset.zero, width: s, height: s));
          c.restore();
        }
        tp.paint(c, const Offset(86, atas));
      });
      final k = await Karyaku.simpan(x, judul, 'cerita');
      x.dispose();
      if (mounted) setState(() => karya = k);
    } catch (e) {
      debugPrint('cerita: $e');
    }
  }

  @override
  Widget build(BuildContext context) {
    if (jadi) return HasilKarya(karya, widget.b.maju);
    final n = _isi.text.trim().length, siap = n >= widget.q.min;
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      Wrap(alignment: WrapAlignment.center, spacing: 12, runSpacing: 12, children: [
        for (final (i, x) in g.indexed)
          TweenAnimationBuilder<double>(
            key: ValueKey('$x${g.join()}'),
            tween: Tween(begin: 0, end: 1),
            duration: gerak(context, 380 + i * 110),
            curve: Curves.easeOutBack,
            builder: (_, v, a) => Transform.rotate(angle: (1 - v) * (i.isOdd ? 1.2 : -1.2), child: Transform.scale(scale: v, child: a)),
            child: Container(width: 86, height: 86, alignment: Alignment.center, decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(22), boxShadow: const [BoxShadow(color: Wg(0xFFDCE6E0), offset: Offset(0, 4))]), child: Gb(x, s: 62)),
          ),
      ]),
      TextButton.icon(
        key: const Key('cerita-kocok'),
        onPressed: () {
          SuaraKuis.bunyi('pilih');
          setState(() => g = _kocok());
        },
        icon: const Icon(Icons.casino_outlined),
        label: const Text('Kocok gambarnya'),
        style: TextButton.styleFrom(minimumSize: const Size.fromHeight(50)),
      ),
      TextField(controller: _jd, maxLength: 40, textAlign: TextAlign.center, style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w800), decoration: const InputDecoration(labelText: 'Judul ceritaku', counterText: '')),
      const SizedBox(height: 12),
      TextField(key: const Key('cerita-isi'), controller: _isi, focusNode: _fokus, minLines: 7, maxLines: null, maxLength: 1500, onChanged: (_) => setState(() {}), style: const TextStyle(fontSize: 17, height: 1.6), decoration: const InputDecoration(hintText: 'Masukkan semua gambar tadi ke dalam ceritamu.', counterText: '')),
      if (_isi.text.isEmpty)
        Padding(
          padding: const EdgeInsets.only(top: 12),
          child: PilGi([for (final a in widget.q.aw) (a, a)], '', (a) {
            _isi.value = TextEditingValue(text: '$a ', selection: TextSelection.collapsed(offset: a.length + 1));
            _fokus.requestFocus();
            setState(() {});
          }, label: 'Awal cerita'),
        ),
      const SizedBox(height: 16),
      TombolKuis(siap ? 'Ceritaku jadi' : 'Tulis ${widget.q.min - n} huruf lagi', key: const Key('seni-selesai'), ketuk: siap && !widget.b.ok ? _selesai : null),
    ]);
  }
}
