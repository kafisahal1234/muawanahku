// Menu Kamus Bahasa (src/kamus_bahasa.js, bahasa_app.js, bahasa_gaya.js): kotak cari selalu tampil, daftar A sampai Z, ruang bergambar,
// kelompok, halaman kata, dan latihan. Isi kamus tidak ikut pilihan bahasa menu, jadi memakai Text bawaan, sama seperti web.
import 'package:flutter/material.dart' as asli show Text;
import 'package:flutter/services.dart';

import 'ikon.dart' show LukisGaris, jalurBebas;
import 'kamus_bahasa.dart';
import 'material.dart' hide Text;
import 'tema.dart' show gerak;

typedef Text = asli.Text;

const _tinta = Color(0xFF1B2A33), _kuning = Color(0xFFF0AE2C), _huruf = 'Baloo';

class _W {
  const _W(this.gelap);
  final bool gelap;
  Color _p(int a, int b) => Color(gelap ? b : a);
  Color get sampul => _p(0xFFB6432D, 0xFF7E2C1D);
  Color get dasar => _p(0xFFFFFFFF, 0xFF152026);
  Color get teks => _p(0xFF1B2A33, 0xFFEDF2F3);
  Color get redup => _p(0xFF50646E, 0xFFA9BBC2);
  Color get garis => _p(0xFFD9DFE1, 0xFF31424B);
  Color get sorot => _p(0xFFFFE08A, 0xFF7A5712);
  Color get tanda => _p(0xFFB6432D, 0xFFF2A08C);
  Color get tombol => _p(0xFF1B2A33, 0xFFF0AE2C);
  Color get teksTombol => _p(0xFFFFFFFF, 0xFF1B2A33);
  Color get kertas => _p(0xFFFFFFFF, 0xFFF6EFDC);
  Color get rel => _p(0xFFF1F3F3, 0xFF1E2C33);
  Color get utama => _p(0xFFFFF3D3, 0xFF22323A);
  Color get garisUtama => _p(0xFFE2CD93, 0xFF40545E);
  Color get langit => _p(0xFFBFE3EE, 0xFF2B4A5C);
  Color get rumput => _p(0xFF7FB069, 0xFF3E6B45);
  Color get tanah => _p(0xFFD9A866, 0xFF6A4E30);
  Color get balas => _p(0xFFEFF2F2, 0xFF22323A);
  Color get betul => _p(0xFFCBE7B8, 0xFF3C6A3A);
  Color get bukan => _p(0xFFFBD3C6, 0xFF7E2C1D);

  /// dinding, bagian bawah dinding, garis ubin, lantai, garis lantai
  ({Color dd, Color dado, Color ubin, Color lantai, Color nat}) nada(String t) => switch (t) {
        'rumah' => (dd: _p(0xFFFFE4A0, 0xFFA88B4C), dado: _p(0xFFFFF6E0, 0xFFC9B78C), ubin: _p(0xFFEBD3A0, 0xFFB09C6C), lantai: _p(0xFFDD9276, 0xFF9C5C45), nat: _p(0xFFC4755A, 0xFF814835)),
        'sekolah' => (dd: _p(0xFFE4EFC4, 0xFF7E9560), dado: _p(0xFFA9CC82, 0xFF5F7F48), ubin: Colors.transparent, lantai: _p(0xFFDDB98C, 0xFF96754E), nat: _p(0xFFC39D6D, 0xFF7C5E3C)),
        'kantor' => (dd: _p(0xFFD5DCF3, 0xFF6F7DA6), dado: _p(0xFFD5DCF3, 0xFF6F7DA6), ubin: _p(0xFFC5CEEA, 0xFF64719A), lantai: _p(0xFFC7B6A2, 0xFF827263), nat: _p(0xFFAE9B85, 0xFF6B5C4F)),
        _ => (dd: _p(0xFFCDE8DF, 0xFF5F918B), dado: _p(0xFF7CBFB4, 0xFF447772), ubin: Colors.transparent, lantai: _p(0xFFE8AE74, 0xFFA97749), nat: _p(0xFFCE8F54, 0xFF8B5F37)),
      };
}

TextStyle _t(double u, Color w, [int tebal = 500, double tinggi = 1.4]) =>
    TextStyle(fontFamily: _huruf, fontFamilyFallback: const ['Naskh'], fontSize: u, height: tinggi, color: w, fontWeight: FontWeight.values[tebal ~/ 100 - 1], letterSpacing: 0);

class _Ar extends StatelessWidget {
  const _Ar(this.t, this.warna, {this.u = 25, this.tinggi = 1.5, this.rata = TextAlign.right, this.baris});
  final String t;
  final Color warna;
  final double u, tinggi;
  final TextAlign rata;
  final int? baris;
  @override
  Widget build(BuildContext context) => Text(t, textDirection: TextDirection.rtl, textAlign: rata, maxLines: baris, softWrap: baris != 1, style: TextStyle(fontFamily: 'Naskh', fontFamilyFallback: const ['Amiri', _huruf], fontWeight: FontWeight.w700, fontSize: u, height: tinggi, color: warna));
}

// ---------- gambar ----------
final _jalur = <String, Path>{};
Path _p(String d) => _jalur[d] ??= jalurBebas(d);

void _gores(Canvas c, List<Goresan> l) {
  for (final (d, isi, tebal) in l) {
    final p = _p(d);
    if (isi != null) {
      c.drawPath(p, Paint()..color = Colors.white);
      c.drawPath(p.shift(const Offset(1.4, 1.6)), Paint()..color = isi);
    }
    if (tebal > 0) c.drawPath(p, _garis(tebal));
  }
}

Paint _garis(double tebal, [Color w = _tinta]) => Paint()
  ..style = PaintingStyle.stroke
  ..strokeCap = StrokeCap.round
  ..strokeJoin = StrokeJoin.round
  ..strokeWidth = tebal
  ..color = w;

class _LukisBenda extends CustomPainter {
  const _LukisBenda(this.k, this.b);
  final String k;
  final (Size, List<Goresan>) b;
  @override
  void paint(Canvas c, Size s) {
    final u = b.$1;
    c.scale(s.width / (u.width + 6), s.height / (u.height + 6));
    c.translate(3, 3);
    _gores(c, b.$2);
  }

  @override
  bool shouldRepaint(_LukisBenda l) => l.k != k;
}

class _Benda extends StatelessWidget {
  const _Benda(this.k, {this.rata = Alignment.center});
  final String k;
  final Alignment rata;
  @override
  Widget build(BuildContext context) {
    final b = KamusBahasa.siap!.gambar[k]!;
    return ExcludeSemantics(
      child: Align(
        alignment: rata,
        child: AspectRatio(aspectRatio: (b.$1.width + 6) / (b.$1.height + 6), child: RepaintBoundary(child: CustomPaint(painter: _LukisBenda(k, b)))),
      ),
    );
  }
}

class _LukisRuang extends CustomPainter {
  const _LukisRuang(this.t, this.w);
  final String t;
  final _W w;
  @override
  void paint(Canvas c, Size s) {
    final km = KamusBahasa.siap!, n = w.nada(t);
    c
      ..clipRect(Offset.zero & s)
      ..scale(s.width / 390, s.height / 540)
      ..drawRect(const Rect.fromLTWH(0, 0, 390, 400), Paint()..color = n.dd);
    for (final (kelas, d, tebal) in km.tembok[t]!) {
      c.drawPath(_p(d), kelas == 'dado' ? (Paint()..color = n.dado) : _garis(tebal, kelas == 'gr' ? _tinta : n.ubin));
    }
    c.drawRect(const Rect.fromLTWH(0, 388, 390, 152), Paint()..color = n.lantai);
    c.drawPath(_p('M0 420h390M0 462h390M0 510h390M48 388L-30 540M118 388L78 540M195 388v152M272 388L312 540M342 388L420 540'), _garis(1.6, n.nat));
    c.drawPath(_p('M0 388q98-1.500 195 0t195 0'), _garis(2.6));
    _gores(c, km.latar[const {'pondok': 'kamar', 'rumah': 'dapur', 'sekolah': 'kelas'}[t] ?? 'kantor']!);
    for (final e in km.tempat[t]!.ruang.values.firstWhere((r) => r.letak != null).letak!.entries) {
      final b = km.gambar[e.key]!;
      final [x, y, z, ...] = e.value;
      c
        ..save()
        ..translate(x, y)
        ..scale(z);
      _gores(c, b.$2);
      c.restore();
    }
  }

  @override
  bool shouldRepaint(_LukisRuang l) => l.t != t || l.w.gelap != w.gelap;
}

/// Kartu putih bergaris tinta, sedikit miring.
class _Label extends StatelessWidget {
  const _Label({required this.anak, this.isi = const EdgeInsets.symmetric(horizontal: 8), this.tebal = 2.6, this.bayang = const Offset(3, 4)});
  final Widget anak;
  final EdgeInsets isi;
  final double tebal;
  final Offset bayang;
  @override
  Widget build(BuildContext context) => Transform.rotate(
        angle: -.021,
        child: Container(padding: isi, decoration: BoxDecoration(color: Colors.white, border: Border.all(color: _tinta, width: tebal), boxShadow: [BoxShadow(color: const Color(0x4D1B2A33), offset: bayang)]), child: anak),
      );
}

// ---------- keadaan layar ----------
enum _V { awal, ruang, kata, kumpul, uji, pilih }

class _Latih {
  _Latih(this.isi, {this.ruang});
  final List<String> isi;
  final String? ruang;
  int i = 0, salah = 0;
  final jadi = <String>{}, sulit = <String>[];
  (bool, String)? balas; // betul?, kata yang disentuh
  String? tunjuk;
}

typedef _Jejak = ({_V v, String t, String r, String? k, String? kumpul, String kiri, String q, double y});

class LayarBahasa extends StatefulWidget {
  const LayarBahasa({super.key});
  @override
  State<LayarBahasa> createState() => _LayarBahasaState();
}

class _LayarBahasaState extends State<LayarBahasa> {
  KamusBahasa? km;
  bool gagal = false;
  final kotak = TextEditingController(), fokus = FocusNode();
  ScrollController gulir = ScrollController();
  _V v = _V.awal;
  String t = 'pondok', r = 'kamar', bhs = 'ar', kiri = '', urut = 'id'; // kiri: '' tidak, 'cari', 'daftar'
  String? k, kumpul;
  bool daftar = false;
  _Latih? latih;
  final jejak = <_Jejak>[];
  late _W w;

  String get q => kotak.text;

  @override
  void initState() {
    super.initState();
    _muat();
    fokus.addListener(() {
      if (fokus.hasFocus && kiri.isEmpty) {
        setState(() {
          _simpan();
          kiri = 'cari';
          _gulirBaru();
        });
      }
    });
  }

  Future<void> _muat() async {
    try {
      km = await KamusBahasa.muat();
      gagal = false;
    } catch (e) {
      debugPrint('kamus: $e');
      gagal = true;
    }
    if (mounted) setState(() {});
  }

  @override
  void dispose() {
    kotak.dispose();
    fokus.dispose();
    gulir.dispose();
    super.dispose();
  }

  bool get _dalam => v != _V.awal || kiri.isNotEmpty;

  /// Tiap layar mulai dari atas (atau dari posisi terakhirnya saat kembali).
  void _gulirBaru([double y = 0]) {
    final lama = gulir;
    gulir = ScrollController(initialScrollOffset: y);
    WidgetsBinding.instance.addPostFrameCallback((_) => lama.dispose());
  }

  void _simpan() => jejak.add((v: v, t: t, r: r, k: k, kumpul: kumpul, kiri: kiri, q: q, y: gulir.hasClients ? gulir.offset : 0));

  void _balik() {
    fokus.unfocus();
    setState(() {
      if (jejak.isEmpty) {
        v = _V.awal;
        kiri = '';
        kotak.clear();
        _gulirBaru();
      } else {
        final j = jejak.removeLast();
        v = j.v;
        t = j.t;
        r = j.r;
        k = j.k;
        kumpul = j.kumpul;
        kiri = j.kiri;
        kotak.text = j.q;
        _gulirBaru(j.y);
      }
    });
  }

  void _ke(_V ke, VoidCallback ubah) {
    fokus.unfocus();
    setState(() {
      _simpan();
      ubah();
      v = ke;
      kiri = '';
      kotak.clear();
      _gulirBaru();
    });
  }

  void _kata(String x) => _ke(_V.kata, () {
        k = x;
        km!.catat(x);
      });

  void _mulaiUji() {
    final u = km!.tempat[t]!.ruang[r]!, ada = {for (final x in u.letak!.keys) km!.alih[x] ?? x}, l = latih?.ruang == '$t/$r' ? latih : null, lama = l?.isi ?? const <String>[];
    final isi = {
      ...?l?.sulit,
      for (final x in km!.dibuka) if (ada.contains(x.k) && !lama.contains(x.k)) x.k,
      for (final x in ada) if (!lama.contains(x)) x,
      ...ada,
    }.take(5).toList();
    void f() => latih = _Latih(isi, ruang: '$t/$r');
    v == _V.uji ? setState(() { f(); _gulirBaru(); }) : _ke(_V.uji, f);
  }

  void _mulaiPilih() {
    final s = [for (final x in km!.dibuka.take(5)) x.k];
    for (final x in const ['jendela', 'lampu', 'baca', 'besar']) {
      if (s.length < 5 && !s.contains(x)) s.add(x);
    }
    void f() => latih = _Latih(s);
    v == _V.pilih ? setState(() { f(); _gulirBaru(); }) : _ke(_V.pilih, f);
  }

  void _jawab(String x) {
    final l = latih!, betul = l.isi[l.i];
    if (l.balas?.$1 == true || (v == _V.uji && l.jadi.contains(x))) return;
    HapticFeedback.selectionClick();
    setState(() {
      if (x == betul) {
        l.balas = (true, x);
        l.jadi.add(x);
        l.tunjuk = null;
      } else {
        l.salah++;
        if (!l.sulit.contains(betul)) l.sulit.add(betul);
        l.balas = (false, x);
        if (l.salah > 1) l.tunjuk = betul;
      }
    });
  }

  void _lanjut() => setState(() {
        final l = latih!;
        l.i++;
        l.balas = null;
        l.salah = 0;
        l.tunjuk = null;
        if (l.i >= l.isi.length) _gulirBaru();
      });

  // ---------- bagian bersama ----------
  Widget _ketuk({required VoidCallback? f, required Widget anak, Key? kunci, String? label}) => Semantics(button: true, label: label, child: InkWell(key: kunci, onTap: f, child: anak));
  Widget _panah([String n = 'right', Color? c]) => CustomPaint(size: const Size.square(22), painter: LukisGaris(n, c ?? w.teks, tebal: 2.8));

  InlineSpan _sorot(String s, [TextStyle? g]) {
    final x = q.trim().toLowerCase(), i = x.isEmpty ? -1 : s.toLowerCase().indexOf(x);
    if (i < 0) return TextSpan(text: s, style: g);
    return TextSpan(style: g, children: [TextSpan(text: s.substring(0, i)), TextSpan(text: s.substring(i, i + x.length), style: TextStyle(backgroundColor: w.sorot)), TextSpan(text: s.substring(i + x.length))]);
  }

  /// Satu baris kamus: Indonesia, Inggris, Arab. [tetap] = tinggi pasti (daftar A sampai Z).
  Widget _baris(Kata x, {Hasil? h, bool tetap = false}) {
    final ket = _t(14, w.redup, 500, 1.3);
    return _ketuk(
      kunci: Key('kata-${x.k}'),
      f: () => _kata(x.k),
      anak: Container(
        constraints: const BoxConstraints(minHeight: 54),
        padding: EdgeInsets.fromLTRB(16, 3, tetap ? 12 : 16, 3),
        decoration: BoxDecoration(border: Border(bottom: BorderSide(color: w.garis))),
        child: Row(children: [
          Expanded(
            flex: 112,
            child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
              Text.rich(_sorot(x.id), maxLines: tetap ? 2 : null, overflow: tetap ? TextOverflow.ellipsis : null, style: _t(18, w.teks, 700, 1.2)),
              if (h?.alias case final a?)
                Text.rich(TextSpan(children: [const TextSpan(text: 'juga '), _sorot(a)]), style: ket)
              else if (h?.lewat == 'ar' && !KamusBahasa.adaArab(q))
                Text.rich(_sorot(x.lat), style: ket)
              else if (h?.lewat == 'bentuk')
                Text('dari ${x['jm'] ?? x['ub'] ?? x['pr']}', style: ket),
            ]),
          ),
          const SizedBox(width: 10),
          Expanded(flex: 95, child: Text.rich(_sorot(x.en), maxLines: tetap ? 2 : null, overflow: tetap ? TextOverflow.ellipsis : null, style: _t(17, w.redup, 500, 1.2))),
          const SizedBox(width: 10),
          Expanded(flex: 93, child: tetap ? FittedBox(fit: BoxFit.scaleDown, alignment: Alignment.centerRight, child: _Ar(x.ar, w.teks, tinggi: 1.4, baris: 1)) : _Ar(x.ar, w.teks, tinggi: 1.4)),
        ]),
      ),
    );
  }

  Widget _kolom({bool aktif = false}) => Container(
        padding: EdgeInsets.fromLTRB(16, 0, aktif ? 42 : 16, 0),
        decoration: BoxDecoration(color: w.dasar, border: Border(bottom: BorderSide(color: w.teks, width: 2))),
        child: Row(children: [
          for (final (i, (u, n, f)) in const [('id', 'Indonesia', 112), ('en', 'Inggris', 95), ('ar', 'Arab', 93)].indexed) ...[
            if (i > 0) const SizedBox(width: 10),
            Expanded(
              flex: f,
              child: () {
                final isi = Container(
                  constraints: const BoxConstraints(minHeight: 44),
                  alignment: i == 2 ? Alignment.centerRight : Alignment.centerLeft,
                  decoration: BoxDecoration(border: Border(bottom: BorderSide(color: aktif && urut == u ? _kuning : Colors.transparent, width: 5))),
                  child: FittedBox(fit: BoxFit.scaleDown, child: Text(n, style: _t(16, aktif && urut == u ? w.teks : w.redup, 700))),
                );
                return aktif
                    ? Semantics(
                        selected: urut == u,
                        child: _ketuk(
                          kunci: Key('urut-$u'),
                          f: () => setState(() {
                            urut = u;
                            _gulirBaru();
                          }),
                          anak: isi,
                        ),
                      )
                    : isi;
              }(),
            ),
          ],
        ]),
      );

  Widget _judul(String s, [double u = 21, EdgeInsets isi = const EdgeInsets.symmetric(horizontal: 16)]) => Padding(padding: isi, child: Semantics(header: true, child: Text(s, style: _t(u, w.teks, 800, 1.15))));
  Widget _tautan(String s, VoidCallback f, {Key? kunci}) => _ketuk(
        kunci: kunci,
        f: f,
        anak: Container(constraints: const BoxConstraints(minHeight: 44), alignment: Alignment.center, child: Text(s, style: _t(17, w.teks, 700).copyWith(decoration: TextDecoration.underline, decorationThickness: 2, decorationColor: w.teks))),
      );
  Widget _tombol(String s, VoidCallback f, {bool garis = false, Key? kunci}) => Material(
        color: garis ? Colors.transparent : w.tombol,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(5), side: garis ? BorderSide(color: w.teks, width: 2) : BorderSide.none),
        child: InkWell(
          key: kunci,
          onTap: f,
          child: Padding(padding: const EdgeInsets.symmetric(horizontal: 22, vertical: 13), child: Text(s, style: _t(18, garis ? w.teks : w.teksTombol, 700))),
        ),
      );
  Widget _ket(String s, [EdgeInsets isi = const EdgeInsets.fromLTRB(16, 14, 16, 6)]) => Padding(padding: isi, child: Text(s, style: _t(16, w.redup)));

  // ---------- pencarian ----------
  List<Widget> _hasil() {
    final h = km!.cari(q);
    if (h.isi.isEmpty) {
      return [
        const SizedBox(height: 28),
        _judul('“${q.trim()}” belum ada di kamus', 23),
        _ket('Coba kata lain yang artinya dekat. Kamus ini berisi ${'${km!.kata.length}'.replaceAllMapped(RegExp(r'(\d)(?=\d{3}$)'), (m) => '${m[1]}.')} kata dan masih ditambah.'),
      ];
    }
    final a = h.isi.first.w, id = km!.urut['id']!, i = id.indexOf(a);
    final dekat = [for (final y in id.sublist(i < 2 ? 0 : i - 2, i + 4 > id.length ? id.length : i + 4)) if (!h.isi.any((z) => z.w == y)) y];
    return [
      if (h.mirip)
        _ket('Tidak ada “${q.trim()}”. Mungkin maksudmu:')
      else
        _ketuk(
          kunci: const Key('kata-utama'),
          f: () => _kata(a.k),
          anak: Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(color: w.utama, border: Border(bottom: BorderSide(color: w.teks, width: 2))),
            child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              Row(children: [
                if (a.gambar != null) ...[SizedBox(width: 72, height: 92, child: _Benda(a.gambar!)), const SizedBox(width: 16)],
                Expanded(
                  flex: 3,
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text.rich(_sorot(a.id), style: _t(28, w.teks, 800, 1.1)), Text.rich(_sorot(a.en), style: _t(19, w.teks)), Text.rich(_sorot(a.lat), style: _t(17, w.redup))]),
                ),
                const SizedBox(width: 16),
                Flexible(flex: 2, child: FittedBox(fit: BoxFit.scaleDown, alignment: Alignment.centerRight, child: _Ar(a.ar, w.teks, u: 44, baris: 1))),
              ]),
              if (a.daftar('ct') case final c?) ...[
                Container(margin: const EdgeInsets.only(top: 12, bottom: 8), height: 1, color: w.garisUtama),
                _Ar(c[0], w.teks, u: 26),
                Text(c[1], style: _t(17, w.teks)),
              ],
            ]),
          ),
        ),
      for (final x in h.mirip ? h.isi : h.isi.skip(1)) _baris(x.w, h: x),
      if (dekat.isNotEmpty && h.isi.length < 7 && !h.mirip) ...[_ket('Kata di dekatnya'), for (final y in dekat) _baris(y)],
    ];
  }

  Widget _abjad(BuildContext context) {
    final l = km!.urut[urut]!, skala = MediaQuery.textScalerOf(context), tb = skala.scale(18) * 2.4 + 11, tinggiBaris = tb < 54 ? 54.0 : tb, tinggiHuruf = skala.scale(27) * 1.2 + 16;
    String huruf(Kata x) => (urut == 'ar' ? x.polosArab : urut == 'en' ? x.polosEn : x.id).substring(0, 1).toLowerCase();
    final isi = <Object>[], letak = <String, double>{};
    var y = 0.0;
    for (final x in l) {
      final h = huruf(x);
      if (!letak.containsKey(h)) {
        letak[h] = y;
        isi.add(h);
        y += tinggiHuruf;
      }
      isi.add(x);
      y += tinggiBaris;
    }
    Widget tanda(String h, double u, Color c) => urut == 'ar' ? _Ar(h, c, u: u + 3, tinggi: 1.1) : Text(h.toUpperCase(), style: _t(u, c, 800, 1));
    return Column(children: [
      _kolom(aktif: true),
      Expanded(
        child: Row(children: [
          Expanded(
            child: ListView.builder(
              key: ValueKey('daftar-$urut'),
              controller: gulir,
              padding: EdgeInsets.only(bottom: MediaQuery.paddingOf(context).bottom),
              itemCount: isi.length,
              itemExtentBuilder: (i, _) => i >= isi.length ? null : isi[i] is String ? tinggiHuruf : tinggiBaris,
              itemBuilder: (context, i) => switch (isi[i]) {
                final Kata x => _baris(x, tetap: true),
                final h => Container(alignment: Alignment.bottomLeft, padding: const EdgeInsets.symmetric(horizontal: 16), child: MediaQuery.withClampedTextScaling(maxScaleFactor: 2, child: tanda('$h', 27, w.tanda))),
              },
            ),
          ),
          Container(
            width: 30,
            color: w.rel,
            padding: EdgeInsets.only(bottom: MediaQuery.paddingOf(context).bottom),
            child: Column(children: [
              for (final h in letak.keys)
                Expanded(
                  child: _ketuk(
                    kunci: Key('huruf-$h'),
                    label: 'Huruf $h',
                    f: () => gulir.jumpTo(letak[h]!.clamp(0, gulir.position.maxScrollExtent)),
                    anak: ExcludeSemantics(child: Center(child: FittedBox(child: MediaQuery.withNoTextScaling(child: tanda(h, 13, w.teks))))),
                  ),
                ),
            ]),
          ),
        ]),
      ),
    ]);
  }

  // ---------- halaman awal ----------
  Widget _gedung(String x) {
    final p = km!.tempat[x]!;
    return _ketuk(
      kunci: Key('tempat-$x'),
      f: () => _ke(_V.ruang, () {
        t = x;
        r = p.ruang.keys.first;
        daftar = false;
      }),
      anak: Column(children: [
        ConstrainedBox(constraints: const BoxConstraints(maxWidth: 172, maxHeight: 138, minHeight: 138), child: _Benda(p.gambar, rata: Alignment.bottomCenter)),
        Transform.translate(
          offset: const Offset(0, -3),
          child: Container(
            constraints: const BoxConstraints(minHeight: 42),
            padding: const EdgeInsets.symmetric(horizontal: 12),
            decoration: BoxDecoration(color: Colors.white, border: Border.all(color: _tinta, width: 2.6)),
            child: FittedBox(fit: BoxFit.scaleDown, child: Row(mainAxisSize: MainAxisSize.min, children: [_Ar(p.ar, _tinta, u: 23), const SizedBox(width: 10), Text(p.nama, style: _t(18, _tinta, 700))])),
          ),
        ),
        const SizedBox(height: 6),
      ]),
    );
  }

  Widget _jalan(List<String> l, Color tanah) => Container(
        decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: _tinta, width: 2.6))),
        child: Stack(children: [
          Positioned(left: 0, right: 0, bottom: 0, height: 31, child: ColoredBox(color: tanah)),
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 14, 12, 0),
            child: Row(crossAxisAlignment: CrossAxisAlignment.end, children: [Expanded(child: _gedung(l[0])), const SizedBox(width: 10), Expanded(child: _gedung(l[1]))]),
          ),
        ]),
      );

  List<Widget> _awal() {
    final d = km!.dibuka;
    void ke(String x) => _ke(_V.kumpul, () => kumpul = x);
    Widget kelompok(Kelompok c) => _ketuk(
          kunci: Key('kumpul-${c.k}'),
          f: () => ke(c.k),
          anak: Container(
            constraints: const BoxConstraints(minHeight: 64),
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            decoration: BoxDecoration(border: Border(bottom: BorderSide(color: w.garis))),
            child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [Text(c.nama, style: _t(18, w.teks, 700, 1.2)), Text('${c.isi.length} kata', style: _t(15, w.redup, 500, 1.3))]),
          ),
        );
    final l = km!.kelompok.skip(1).toList();
    return [
      if (d.isNotEmpty) ...[
        Padding(padding: const EdgeInsets.fromLTRB(16, 8, 16, 0), child: Row(children: [Expanded(child: _judul('Terakhir dibuka', 21, EdgeInsets.zero)), const SizedBox(width: 8), Flexible(child: _tautan('Latih kata ini', _mulaiPilih, kunci: const Key('latih-akhir')))])),
        for (final x in d.take(3)) _baris(x),
      ],
      _ketuk(
        kunci: const Key('semua-kata'),
        f: () => setState(() {
          fokus.unfocus();
          _simpan();
          kotak.clear();
          kiri = 'daftar';
          _gulirBaru();
        }),
        anak: Container(
          constraints: const BoxConstraints(minHeight: 54),
          padding: const EdgeInsets.symmetric(horizontal: 16),
          child: Row(children: [Expanded(child: Text('Semua kata dari A sampai Z', style: _t(18, w.teks, 700))), _panah()]),
        ),
      ),
      ColoredBox(
        color: w.langit,
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          const SizedBox(height: 20),
          _judul('Cari menurut tempat'),
          _jalan(const ['pondok', 'rumah'], w.rumput),
          _jalan(const ['sekolah', 'kantor'], w.tanah),
        ]),
      ),
      const SizedBox(height: 20),
      _judul('Cari menurut kelompok', 21, const EdgeInsets.fromLTRB(16, 0, 16, 6)),
      _ketuk(
        kunci: const Key('kumpul-quran'),
        f: () => ke('quran'),
        anak: Container(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
          decoration: BoxDecoration(border: Border(bottom: BorderSide(color: w.garis))),
          child: Row(children: [const SizedBox(width: 76, height: 62, child: _Benda('bquran')), const SizedBox(width: 14), Expanded(child: Text(km!.quran.nama, style: _t(18, w.teks, 700))), _panah()]),
        ),
      ),
      for (var i = 0; i < l.length; i += 2) Row(crossAxisAlignment: CrossAxisAlignment.start, children: [Expanded(child: kelompok(l[i])), Expanded(child: i + 1 < l.length ? kelompok(l[i + 1]) : const SizedBox())]),
      Padding(padding: const EdgeInsets.fromLTRB(16, 18, 16, 26), child: Text('Kata, harakat, dan kalimatnya disusun dengan bantuan AI dan belum diperiksa guru bahasa. Ayat dan terjemahnya dari Kemenag.', style: _t(15, w.redup))),
    ];
  }

  // ---------- ruang ----------
  Widget _adegan(bool uji) => Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 460),
          child: AspectRatio(
            aspectRatio: 390 / 540,
            child: LayoutBuilder(builder: (context, b) {
              final s = b.maxWidth / 390, u = km!.tempat[t]!.ruang[r]!, l = latih, benda = <Widget>[], label = <Widget>[];
              for (final e in u.letak!.entries) {
                final x = km!.alih[e.key] ?? e.key, a = km!.peta[x]!, g = km!.gambar[e.key]!.$1;
                final [px, py, z, lx, ly] = e.value;
                final lebar = g.width * z < 48 ? 48.0 : g.width * z, tinggi = g.height * z < 48 ? 48.0 : g.height * z, cx = px + g.width * z / 2, cy = py + g.height * z / 2;
                void f() => uji ? _jawab(x) : _kata(x);
                benda.add(Positioned(
                  left: (cx - lebar / 2) * s,
                  top: (cy - tinggi / 2) * s,
                  width: lebar * s,
                  height: tinggi * s,
                  child: Semantics(
                    button: true,
                    label: uji ? 'benda' : a.id,
                    child: GestureDetector(
                      key: Key('benda-${e.key}'),
                      behavior: HitTestBehavior.opaque,
                      onTap: f,
                      child: uji && l!.tunjuk == x ? DecoratedBox(decoration: BoxDecoration(border: Border.all(color: const Color(0xFFB6432D), width: 4))) : null,
                    ),
                  ),
                ));
                if (uji && !l!.jadi.contains(x)) continue;
                final bahasa = uji ? 'ar' : bhs;
                label.add(Positioned(
                  left: lx * s,
                  top: ly * s,
                  child: FractionalTranslation(
                    translation: const Offset(-.5, -.5),
                    child: ExcludeSemantics(
                      child: GestureDetector(
                        onTap: f,
                        child: MediaQuery.withNoTextScaling(
                          child: _Label(tebal: 2, bayang: const Offset(1.5, 2), anak: bahasa == 'ar' ? _Ar(a.ar, _tinta, u: 21 * s.clamp(.85, 1.2), tinggi: 1.52, baris: 1) : Text(bahasa == 'en' ? a.polosAsliEn : a.id, style: _t(15.5 * s.clamp(.85, 1.2), _tinta, 700, 1.7))),
                        ),
                      ),
                    ),
                  ),
                ));
              }
              return Stack(clipBehavior: Clip.hardEdge, children: [
                Positioned.fill(child: RepaintBoundary(child: CustomPaint(painter: _LukisRuang(t, w)))),
                if (t == 'sekolah') Positioned(left: b.maxWidth * .15, top: b.maxHeight * .22, child: MediaQuery.withNoTextScaling(child: _Ar('مَا هٰذَا؟', const Color(0xFFF4F7F2), u: 38 * s))),
                ...benda,
                ...label,
              ]);
            }),
          ),
        ),
      );

  Widget _rak(List<String> l, String t) {
    final n = w.nada(t);
    return Column(children: [
      for (var i = 0; i < l.length; i += 4)
        Padding(
          padding: const EdgeInsets.only(bottom: 14),
          child: Stack(children: [
            Positioned(left: 0, right: 0, top: 0, height: 96, child: ColoredBox(color: n.dd)),
            const Positioned(left: 0, right: 0, top: 96, height: 2.5, child: ColoredBox(color: _tinta)),
            Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              for (var j = i; j < i + 4; j++)
                Expanded(
                  child: j >= l.length
                      ? const SizedBox()
                      : _ketuk(
                          kunci: Key('rak-${l[j]}'),
                          f: () => _kata(l[j]),
                          anak: Column(children: [
                            Container(height: 96, padding: const EdgeInsets.fromLTRB(8, 12, 8, 0), child: _Benda(km!.peta[l[j]]!.gambar!, rata: Alignment.bottomCenter)),
                            const SizedBox(height: 6),
                            _Ar(km!.peta[l[j]]!.ar, w.teks, u: 21, tinggi: 1.4, rata: TextAlign.center),
                            Padding(padding: const EdgeInsets.symmetric(horizontal: 2), child: Text(km!.peta[l[j]]!.id, textAlign: TextAlign.center, style: _t(16, w.teks, 500, 1.2))),
                          ]),
                        ),
                ),
            ]),
          ]),
        ),
    ]);
  }

  List<Widget> _ruang() {
    final p = km!.tempat[t]!, u = p.ruang[r]!, ada = u.letak != null, gbr = ada && !daftar, digambar = ada ? {for (final x in u.letak!.keys) km!.alih[x] ?? x} : const <String>{};
    final lain = [for (final x in u.isi) if (!gbr || !digambar.contains(x)) km!.peta[x]!], brg = [if (!ada) for (final x in lain) if (x.gambar != null) x.k];
    return [
      Padding(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
        child: Wrap(crossAxisAlignment: WrapCrossAlignment.center, spacing: 12, children: [_judul(p.nama, 27, EdgeInsets.zero), _Ar(p.ar, w.teks, u: 27, tinggi: 1.4)]),
      ),
      Container(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        decoration: BoxDecoration(border: Border(bottom: BorderSide(color: w.teks, width: 2))),
        child: Wrap(spacing: 20, children: [
          for (final e in p.ruang.entries)
            Semantics(
              selected: e.key == r,
              child: _ketuk(
                kunci: Key('ruang-${e.key}'),
                f: () => setState(() {
                  r = e.key;
                  _gulirBaru();
                }),
                anak: Container(
                  height: MediaQuery.textScalerOf(context).scale(24) + 22,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(border: Border(bottom: BorderSide(color: e.key == r ? _kuning : Colors.transparent, width: 5))),
                  child: Text(e.value.nama, style: _t(17, e.key == r ? w.teks : w.redup, 700)),
                ).lebarIsi,
              ),
            ),
        ]),
      ),
      if (ada)
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
          child: Wrap(alignment: daftar ? WrapAlignment.end : WrapAlignment.spaceBetween, crossAxisAlignment: WrapCrossAlignment.center, children: [
            if (!daftar)
              Container(
                decoration: BoxDecoration(border: Border.all(color: w.teks, width: 2)),
                child: Row(mainAxisSize: MainAxisSize.min, children: [
                  for (final (i, (b, n)) in const [('ar', 'Arab'), ('en', 'Inggris'), ('id', 'Indonesia')].indexed)
                    Flexible(
                      child: Semantics(
                        selected: bhs == b,
                        child: _ketuk(
                          kunci: Key('bhs-$b'),
                          f: () => setState(() => bhs = b),
                          anak: Container(
                            height: 40,
                            alignment: Alignment.center,
                            padding: const EdgeInsets.symmetric(horizontal: 10),
                            decoration: BoxDecoration(color: bhs == b ? w.teks : null, border: i > 0 ? Border(left: BorderSide(color: w.teks, width: 2)) : null),
                            child: FittedBox(fit: BoxFit.scaleDown, child: Text(n, style: _t(16, bhs == b ? w.dasar : w.teks, 700))),
                          ).lebarIsi,
                        ),
                      ),
                    ),
                ]),
              ),
            _tautan(daftar ? 'Lihat gambar' : 'Lihat daftar', () => setState(() => daftar = !daftar), kunci: const Key('ubah-tampil')).lebarIsi,
          ]),
        ),
      if (gbr) ...[_adegan(false), _ket('Sentuh bendanya untuk membuka arti dan kalimatnya.'), _judul('Kata lain di ${u.nama.toLowerCase()}', 20, const EdgeInsets.fromLTRB(16, 12, 16, 4))],
      if (brg.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 14), child: _rak(brg, t)),
      for (final x in lain) if (!brg.contains(x.k)) _baris(x),
      if (ada) Padding(padding: const EdgeInsets.fromLTRB(16, 16, 16, 0), child: Align(alignment: Alignment.centerLeft, child: _tombol('Latihan di ${u.nama.toLowerCase()} ini', _mulaiUji, kunci: const Key('latihan-ruang')))),
      const SizedBox(height: 26),
    ];
  }

  List<Widget> _kumpul() {
    final c = km!.kelompok.firstWhere((x) => x.k == kumpul);
    return [_judul(c.nama, 27, const EdgeInsets.fromLTRB(16, 12, 16, 0)), _kolom(), for (final x in c.isi) _baris(km!.peta[x]!), const SizedBox(height: 26)];
  }

  // ---------- kata ----------
  static const _jenis = {'benda': 'benda', 'kerja': 'kata kerja', 'sifat': 'kata sifat', 'angka': 'angka', 'waktu': 'keterangan waktu', 'tanya': 'kata tanya', 'ungkapan': 'ungkapan', 'ganti': 'kata ganti', 'hubung': 'kata penghubung'};

  Widget _pentas(Kata x, String t) {
    final n = w.nada(t);
    final pjg = [x.ar, x['ub'], x['am'], x['pr']].any((y) => y != null && y.replaceAll(RegExp('[\u064B-\u0652\u0670]'), '').length > 7);
    Widget kartu(String a, String l, double u, EdgeInsets isi, [double lu = 18]) => _Label(isi: isi, anak: Column(mainAxisSize: MainAxisSize.min, children: [_Ar(a, _tinta, u: u, tinggi: 1.6, rata: TextAlign.center, baris: 1), Text(l, style: _t(lu, _tinta, 500, 1.1))]));
    final jemur = x.jenis == 'kerja' ? [(x.ar, x.lat, 'sudah'), if (x['ub'] != null) (x['ub'], x['ul'], 'sedang'), if (x['am'] != null) (x['am'], x['al'], 'perintah')] : x.jenis == 'sifat' ? [(x.ar, x.lat, 'mudzakkar'), (x['pr'], x['pl'], 'muannats')] : const <(String?, String?, String)>[];
    final Widget isi;
    if (x.gambar != null) {
      isi = Padding(
        padding: const EdgeInsets.fromLTRB(16, 20, 16, 24),
        child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
          Flexible(flex: 46, child: _Benda(x.gambar!, rata: Alignment.bottomCenter)),
          const SizedBox(width: 20),
          Flexible(flex: 54, child: FittedBox(fit: BoxFit.scaleDown, child: kartu(x.ar, x.lat, pjg ? 32 : 52, const EdgeInsets.fromLTRB(18, 0, 18, 9)))),
        ]),
      );
    } else if (jemur.isNotEmpty) {
      isi = Center(
        child: Padding(
          padding: const EdgeInsets.only(bottom: 20),
          child: Stack(children: [
            const Positioned(left: 0, right: 0, top: 12, height: 2.6, child: ColoredBox(color: _tinta)),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12),
              child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                for (final (i, (a, l, nama)) in jemur.indexed) ...[
                  if (i > 0) SizedBox(width: jemur.length > 2 ? 10 : 22),
                  Flexible(
                    child: Column(mainAxisSize: MainAxisSize.min, children: [
                      Stack(alignment: Alignment.topCenter, children: [
                        Padding(padding: const EdgeInsets.only(top: 22), child: FittedBox(fit: BoxFit.scaleDown, child: kartu(a ?? '', l ?? '', jemur.length > 2 ? (pjg ? 25 : 32) : (pjg ? 32 : 38), EdgeInsets.fromLTRB(jemur.length > 2 ? 7 : 12, 4, jemur.length > 2 ? 7 : 12, 8), jemur.length > 2 ? 15.5 : 18))),
                        Container(margin: const EdgeInsets.only(top: 3), width: 9, height: 26, decoration: BoxDecoration(color: const Color(0xFFD08F4A), border: Border.all(color: _tinta, width: 2))),
                      ]),
                      const SizedBox(height: 10),
                      Text(nama, style: _t(16, _tinta, 700)),
                    ]),
                  ),
                ],
              ]),
            ),
          ]),
        ),
      );
    } else {
      isi = Center(child: Padding(padding: const EdgeInsets.fromLTRB(16, 0, 16, 10), child: FittedBox(fit: BoxFit.scaleDown, child: kartu(x.ar, x.lat, pjg ? 44 : 72, const EdgeInsets.fromLTRB(28, 0, 28, 9)))));
    }
    return MediaQuery.withNoTextScaling(
      child: SizedBox(
        height: 264,
        child: Stack(children: [
          Positioned.fill(child: Column(children: [Expanded(child: ColoredBox(color: n.dd, child: const SizedBox.expand())), Container(height: 2.5, color: _tinta), Container(height: 43.5, color: n.lantai)])),
          Positioned.fill(child: isi),
        ]),
      ),
    );
  }

  List<Widget> _halKata() {
    final x = km!.peta[k]!, a = x.di, t = a?.$1 ?? 'pondok', u = a == null ? null : km!.tempat[a.$1]!.ruang[a.$2]!;
    final sama = [if (u != null && x.jenis == 'benda') ...[for (final y in u.isi) if (y != x.k && km!.peta[y]!.gambar != null) y].take(4)];
    final c = km!.kelompokDari(x.k), j = c?.isi.indexOf(x.k) ?? 0, saudara = [if (sama.length < 2 && c != null) for (final z in const [1, 2, 3]) c.isi[(j + z) % c.isi.length]];
    final id = km!.urut['id']!, i = id.indexOf(x), sblm = i > 0 ? id[i - 1] : null, ssdh = i + 1 < id.length ? id[i + 1] : null;
    Widget dua(String s, String ar, [String? ket]) => Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          child: Row(children: [
            Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(s, style: _t(17, w.teks)), if (ket != null) Text(ket, style: _t(15, w.redup))])),
            const SizedBox(width: 12),
            Flexible(child: _Ar(ar, w.teks, u: 30)),
          ]),
        );
    final bentuk = [
      if (x['jm'] case final y?) dua('kalau banyak', y, x['jl']),
      if (x['ak'] case final y?) dua('huruf asal', y),
      if (x.satuAkar.isNotEmpty) ...[Padding(padding: const EdgeInsets.fromLTRB(16, 10, 16, 0), child: Text('Satu akar kata', style: _t(17, w.teks, 700))), for (final y in x.satuAkar) _baris(km!.peta[y]!)],
    ];
    final qr = x.daftar('qr'), kt = x.daftar('kt'), ct = x.daftar('ct'), beda = x.daftar('bd');
    Widget paragraf(String s, [Color? c]) => Padding(padding: const EdgeInsets.symmetric(horizontal: 16), child: Text(s, style: _t(17, c ?? w.teks)));
    final kutipan = [
      if (qr != null) ...[
        Padding(padding: const EdgeInsets.symmetric(horizontal: 16), child: Text(qr[0], textDirection: TextDirection.rtl, textAlign: TextAlign.right, style: TextStyle(fontFamily: 'LPMQ', fontSize: 25, height: 2.1, color: w.teks))),
        paragraf(qr[1]),
        paragraf(qr[2], w.redup),
      ],
      if (kt != null) ...[Padding(padding: const EdgeInsets.symmetric(horizontal: 16), child: _Ar(kt[0], w.teks, u: 29)), paragraf(kt[1])],
    ];
    return [
      _pentas(x, t),
      _judul(x.id, 38, const EdgeInsets.fromLTRB(16, 16, 16, 0)),
      Padding(
        padding: const EdgeInsets.fromLTRB(16, 0, 16, 14),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(x.en, style: _t(22, w.teks)), Text('${_jenis[x.jenis] ?? x.jenis}${x.lain.isEmpty ? '' : ', juga: ${x.lain.join(', ')}'}', style: _t(16, w.redup))]),
      ),
      // kapan kata ini dipakai; kata Arab di dalamnya memakai huruf Naskh
      if (x['pk'] case final pk?)
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 0, 16, 14),
          child: Text.rich(
            TextSpan(children: [
              for (final m in RegExp('[\u0600-\u06FF]+|[^\u0600-\u06FF]+').allMatches(pk))
                TextSpan(text: m[0], style: KamusBahasa.adaArab(m[0]!) ? const TextStyle(fontFamily: 'Naskh', fontWeight: FontWeight.w700, fontSize: 21) : null),
            ]),
            style: _t(17, w.teks),
          ),
        ),
      if (ct != null)
        Container(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 14),
          decoration: BoxDecoration(border: Border(top: BorderSide(color: w.garis))),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [_Ar(ct[0], w.teks, u: 29, tinggi: 1.7), Text(ct[1], style: _t(17, w.teks)), Text(ct[2], style: _t(17, w.redup))]),
        ),
      if (bentuk.isNotEmpty) _Lipat('Bentuk lain', bentuk, w, key: ValueKey('b-${x.k}')),
      if (kutipan.isNotEmpty) _Lipat(qr != null && kt != null ? "Di Al-Qur'an dan kitab" : qr != null ? "Di Al-Qur'an" : 'Di kitab', kutipan, w, key: ValueKey('q-${x.k}')),
      if (sama.length > 1 || saudara.isNotEmpty || beda != null) Container(height: 1, color: w.garis),
      if (beda != null) ...[_judul('Bedakan dengan', 20, const EdgeInsets.fromLTRB(16, 18, 16, 10)), for (final y in beda) _baris(km!.peta[y]!)],
      if (sama.length > 1) ...[_judul('Di ${u!.nama.toLowerCase()} juga ada', 20, const EdgeInsets.fromLTRB(16, 18, 16, 10)), _rak(sama, t)],
      if (saudara.isNotEmpty && beda == null) ...[_judul('${c!.nama} lainnya', 20, const EdgeInsets.fromLTRB(16, 18, 16, 10)), for (final y in saudara) _baris(km!.peta[y]!)],
      if (x.d['cek'] == null) Padding(padding: const EdgeInsets.fromLTRB(16, 14, 16, 0), child: Text('Kata ini belum diperiksa guru bahasa.', style: _t(15, w.redup))),
      Container(
        margin: const EdgeInsets.only(top: 18, bottom: 20),
        padding: const EdgeInsets.symmetric(horizontal: 10),
        decoration: BoxDecoration(border: Border(top: BorderSide(color: w.teks, width: 2))),
        child: Row(children: [
          Expanded(child: sblm == null ? const SizedBox() : _ketuk(kunci: const Key('kata-sebelum'), f: () => _kata(sblm.k), anak: ConstrainedBox(constraints: const BoxConstraints(minHeight: 52), child: Row(children: [_panah('left'), const SizedBox(width: 6), Flexible(child: Text(sblm.id, style: _t(17, w.teks, 700, 1.2)))])))),
          Expanded(child: ssdh == null ? const SizedBox() : _ketuk(kunci: const Key('kata-sesudah'), f: () => _kata(ssdh.k), anak: ConstrainedBox(constraints: const BoxConstraints(minHeight: 52), child: Row(mainAxisAlignment: MainAxisAlignment.end, children: [Flexible(child: Text(ssdh.id, textAlign: TextAlign.right, style: _t(17, w.teks, 700, 1.2))), const SizedBox(width: 6), _panah()])))),
        ]),
      ),
    ];
  }

  // ---------- latihan ----------
  Widget _balas(Kata x, String awal, String Function(Kata) bukan) {
    final b = latih!.balas;
    final g = _t(17, w.teks, 500, 1.3), ar = TextStyle(fontFamily: 'Naskh', fontFamilyFallback: const ['Amiri', _huruf], fontWeight: FontWeight.w700, fontSize: 22, height: 1.4, color: w.teks);
    return Semantics(
      liveRegion: true,
      child: Container(
        width: double.infinity,
        constraints: const BoxConstraints(minHeight: 72),
        padding: EdgeInsets.fromLTRB(16, 9, 16, 9 + MediaQuery.paddingOf(context).bottom),
        decoration: BoxDecoration(color: b == null ? w.balas : b.$1 ? w.betul : w.bukan, border: const Border(top: BorderSide(color: _tinta, width: 2.6))),
        child: Row(children: [
          Expanded(
            child: b == null
                ? Text(awal, style: g)
                : b.$1
                    ? Text.rich(TextSpan(children: [const TextSpan(text: 'Betul. ', style: TextStyle(fontWeight: FontWeight.w700)), TextSpan(text: x.ar, style: ar), TextSpan(text: ' artinya ${x.id}.')]), style: g)
                    : Text.rich(TextSpan(children: [const TextSpan(text: 'Bukan. ', style: TextStyle(fontWeight: FontWeight.w700)), TextSpan(text: bukan(km!.peta[b.$2]!)), TextSpan(text: km!.peta[b.$2]!.ar, style: ar), TextSpan(text: '. ${v == _V.uji && latih!.salah > 1 ? 'Lihat benda yang ditandai.' : 'Coba lagi.'}')]), style: g),
          ),
          if (b?.$1 == true) ...[const SizedBox(width: 12), _tombol('Lanjut', _lanjut, kunci: const Key('lanjut'))],
        ]),
      ),
    );
  }

  Widget _uji() {
    final l = latih!, x = km!.peta[l.isi[l.i]]!;
    return Column(children: [
      Expanded(
        child: ListView(controller: gulir, padding: EdgeInsets.zero, children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 10, 20, 12),
            child: Row(children: [
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text('Sentuh benda yang namanya ini', style: _t(18, w.teks, 700, 1.25)), Text('${l.i + 1} dari ${l.isi.length}', style: _t(16, w.redup))])),
              const SizedBox(width: 12),
              _Label(isi: const EdgeInsets.fromLTRB(18, 0, 18, 2), anak: _Ar(x.ar, _tinta, u: 38, tinggi: 1.6)),
            ]),
          ),
          _adegan(true),
        ]),
      ),
      _balas(x, 'Cari bendanya di gambar.', (y) => 'Yang kamu sentuh ${y.id}, '),
    ]);
  }

  Widget _pilih() {
    final l = latih!, x = km!.peta[l.isi[l.i]]!, sm = [for (final y in km!.kata) if (y.k != x.k && y.jenis == x.jenis && y.ar != x.ar && y.id != x.id) y], n = (km!.kata.indexOf(x) * 3 + l.i * 5) % sm.length;
    final o = [x.k, sm[n].k, sm[(n + 1 + (l.i % 2)) % sm.length].k]..sort(), b = l.balas;
    return Column(children: [
      Expanded(
        child: ListView(controller: gulir, padding: EdgeInsets.zero, children: [
          const SizedBox(height: 26),
          Text('Apa artinya?', textAlign: TextAlign.center, style: _t(18, w.teks, 700, 1.25)),
          const SizedBox(height: 14),
          Center(child: Padding(padding: const EdgeInsets.symmetric(horizontal: 16), child: FittedBox(fit: BoxFit.scaleDown, child: _Label(isi: const EdgeInsets.fromLTRB(28, 0, 28, 10), anak: Column(children: [_Ar(x.ar, _tinta, u: 66, tinggi: 1.6, baris: 1), Text(x.lat, style: _t(18, _tinta, 500, 1.1))]))))),
          const SizedBox(height: 14),
          Text('${l.i + 1} dari ${l.isi.length}', textAlign: TextAlign.center, style: _t(16, w.redup)),
          const SizedBox(height: 26),
          for (final y in o)
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 0, 16, 10),
              child: Material(
                color: b?.$2 == y ? (b!.$1 ? w.betul : w.bukan) : Colors.transparent,
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(5), side: BorderSide(color: w.teks, width: 2)),
                child: InkWell(
                  key: Key('jawab-$y'),
                  onTap: b?.$1 == true ? null : () => _jawab(y),
                  child: Container(
                    constraints: const BoxConstraints(minHeight: 62),
                    padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
                    child: Row(children: [
                      Expanded(child: Text(km!.peta[y]!.id, style: _t(20, w.teks, 700).copyWith(decoration: b != null && !b.$1 && b.$2 == y ? TextDecoration.lineThrough : null))),
                      const SizedBox(width: 10),
                      Flexible(child: Text(km!.peta[y]!.en, textAlign: TextAlign.right, style: _t(17, w.redup))),
                    ]),
                  ),
                ),
              ),
            ),
          const SizedBox(height: 14),
        ]),
      ),
      _balas(x, 'Kata ini dari yang terakhir kamu buka.', (y) => '${y.id} itu '),
    ]);
  }

  List<Widget> _habis() {
    final l = latih!;
    return [
      _judul('Selesai, ${l.isi.length} kata.', 29, const EdgeInsets.fromLTRB(16, 24, 16, 0)),
      Padding(
        padding: const EdgeInsets.fromLTRB(16, 6, 16, 14),
        child: l.sulit.isEmpty
            ? Text('Tidak ada yang tertukar.', style: _t(17, w.teks))
            : Text.rich(TextSpan(children: [const TextSpan(text: 'Yang masih tertukar: '), TextSpan(text: [for (final x in l.sulit) km!.peta[x]!.id].join(', '), style: const TextStyle(fontWeight: FontWeight.w700)), const TextSpan(text: '. Kata itu muncul lebih dulu di latihan berikutnya.')]), style: _t(17, w.teks)),
      ),
      for (final x in l.isi) _baris(km!.peta[x]!),
      Padding(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 26),
        child: Wrap(spacing: 12, runSpacing: 12, children: [
          _tombol(v == _V.uji ? 'Latihan ruang ini lagi' : 'Lima kata lagi', v == _V.uji ? _mulaiUji : _mulaiPilih, kunci: const Key('latihan-lagi')),
          _tombol('Kembali ke kamus', _balik, garis: true, kunci: const Key('selesai-latihan')),
        ]),
      ),
    ];
  }

  // ---------- kerangka ----------
  Widget _kepala(BuildContext context) {
    final cari = Container(
      height: _dalam ? 50 : 56,
      padding: const EdgeInsets.only(left: 15),
      decoration: BoxDecoration(color: w.kertas, borderRadius: BorderRadius.circular(5), border: Border.all(color: fokus.hasFocus ? _kuning : w.kertas, width: 3)),
      child: Row(children: [
        const CustomPaint(size: Size.square(22), painter: LukisGaris('search', _tinta, tebal: 2.8)),
        const SizedBox(width: 10),
        Expanded(
          child: MediaQuery.withClampedTextScaling(
            maxScaleFactor: 1.3,
            child: TextField(
              key: const Key('cari-kata'),
              controller: kotak,
              focusNode: fokus,
              enabled: km != null,
              autocorrect: false,
              enableSuggestions: false,
              textInputAction: TextInputAction.search,
              cursorColor: _tinta,
              style: _t(19, _tinta, 500, 1.2),
              decoration: InputDecoration(hintText: 'Cari kata apa saja', hintStyle: _t(19, const Color(0xFF566A74), 500, 1.2), border: InputBorder.none, enabledBorder: InputBorder.none, focusedBorder: InputBorder.none, filled: false, isDense: true, contentPadding: EdgeInsets.zero),
              onChanged: (_) => setState(() {
                if (kiri.isEmpty) _simpan();
                kiri = 'cari';
                _gulirBaru();
              }),
              onSubmitted: (_) {
                if (km!.cari(q).isi.firstOrNull case final h?) _kata(h.w.k);
              },
            ),
          ),
        ),
        if (q.isNotEmpty)
          IconButton(
            key: const Key('hapus-cari'),
            tooltip: 'Hapus tulisan',
            onPressed: () => setState(() {
              kotak.clear();
              kiri = 'cari';
              fokus.requestFocus();
              _gulirBaru();
            }),
            icon: const CustomPaint(size: Size.square(22), painter: LukisGaris('x', _tinta, tebal: 2.8)),
          ),
      ]),
    );
    final atas = MediaQuery.paddingOf(context).top + 8;
    return AnnotatedRegion(
      value: SystemUiOverlayStyle.light.copyWith(statusBarColor: Colors.transparent),
      child: Container(
        color: w.sampul,
        padding: _dalam ? EdgeInsets.fromLTRB(6, atas, 12, 8) : EdgeInsets.fromLTRB(14, atas, 14, 16),
        child: _dalam
            ? Row(children: [
                IconButton(key: const Key('kembali'), tooltip: 'Kembali', onPressed: _balik, icon: _panah('left', Colors.white)),
                Expanded(child: cari),
              ])
            : Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                Align(
                  alignment: Alignment.centerLeft,
                  child: _ketuk(
                    kunci: const Key('kembali'),
                    label: 'Kembali ke MuawanahQu',
                    f: () => Navigator.of(context).maybePop(),
                    anak: ExcludeSemantics(child: SizedBox(height: 44, child: Row(mainAxisSize: MainAxisSize.min, children: [_panah('left', Colors.white), const SizedBox(width: 4), Text('MuawanahQu', style: _t(17, Colors.white)), const SizedBox(width: 12)]))),
                  ),
                ),
                Semantics(header: true, child: Text('Kamus Bahasa', style: _t(33, Colors.white, 800, 1.02).copyWith(letterSpacing: -.6))),
                const SizedBox(height: 2),
                Text('Indonesia, Arab, Inggris', style: _t(17, Colors.white)),
                const SizedBox(height: 12),
                cari,
              ]),
      ),
    );
  }

  Widget _isi(BuildContext context) {
    if (km == null) {
      return Center(
        child: gagal ? Column(mainAxisSize: MainAxisSize.min, children: [_ket('Kamus belum bisa dibuka.'), _tombol('Coba lagi', _muat)]) : CircularProgressIndicator(color: w.sampul),
      );
    }
    if (kiri == 'daftar' && q.trim().isEmpty) return _abjad(context);
    final l = latih, habis = l != null && l.i >= l.isi.length;
    if (kiri.isEmpty && !habis && v == _V.uji) return _uji();
    if (kiri.isEmpty && !habis && v == _V.pilih) return _pilih();
    final List<Widget> isi;
    if (kiri.isNotEmpty) {
      final d = km!.dibuka;
      isi = q.trim().isNotEmpty
          ? _hasil()
          : [
              if (d.isNotEmpty) ...[_ket('Terakhir dibuka'), for (final x in d.take(5)) _baris(x)],
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 14, 16, 6),
                child: Text.rich(TextSpan(children: [const TextSpan(text: 'Tulis dalam bahasa Indonesia, Arab, atau Inggris. Kata Arab boleh ditulis dengan huruf biasa, misalnya '), TextSpan(text: 'miftah', style: TextStyle(color: w.teks, fontWeight: FontWeight.w700)), const TextSpan(text: '.')]), style: _t(16, w.redup)),
              ),
            ];
    } else {
      isi = switch (v) { _V.awal => _awal(), _V.ruang => _ruang(), _V.kumpul => _kumpul(), _V.kata => _halKata(), _ => _habis() };
    }
    return ListView.builder(
      key: ValueKey((v, t, r, k, kumpul, kiri, jejak.length)),
      controller: gulir,
      keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
      padding: EdgeInsets.only(bottom: MediaQuery.paddingOf(context).bottom),
      itemCount: isi.length,
      itemBuilder: (_, i) => isi[i],
    );
  }

  @override
  Widget build(BuildContext context) {
    w = _W(Theme.of(context).brightness == Brightness.dark);
    return PopScope(
      canPop: !_dalam,
      onPopInvokedWithResult: (sudah, _) {
        if (!sudah) _balik();
      },
      child: Scaffold(
        backgroundColor: w.dasar,
        body: Material(
          color: w.dasar,
          child: Column(children: [
            _kepala(context),
            Expanded(child: Center(child: ConstrainedBox(constraints: const BoxConstraints(maxWidth: 720), child: _isi(context)))),
          ]),
        ),
      ),
    );
  }
}

/// Bagian yang dibuka dengan diketuk (details di web).
class _Lipat extends StatefulWidget {
  const _Lipat(this.judul, this.isi, this.w, {super.key});
  final String judul;
  final List<Widget> isi;
  final _W w;
  @override
  State<_Lipat> createState() => _LipatState();
}

class _LipatState extends State<_Lipat> {
  bool buka = false;
  @override
  Widget build(BuildContext context) => Container(
        decoration: BoxDecoration(border: Border(top: BorderSide(color: widget.w.garis))),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Semantics(
            button: true,
            expanded: buka,
            child: InkWell(
              key: Key('lipat-${widget.judul}'),
              onTap: () => setState(() => buka = !buka),
              child: Container(
                constraints: const BoxConstraints(minHeight: 54),
                padding: const EdgeInsets.symmetric(horizontal: 16),
                child: Row(children: [
                  Expanded(child: Text(widget.judul, style: _t(18, widget.w.teks, 700))),
                  AnimatedRotation(turns: buka ? .25 : 0, duration: gerak(context, 160), child: CustomPaint(size: const Size.square(22), painter: LukisGaris('right', widget.w.teks, tebal: 2.8))),
                ]),
              ),
            ),
          ),
          if (buka) ...[...widget.isi, const SizedBox(height: 14)],
        ]),
      );
}

extension on Widget {
  /// Selebar isinya (di dalam Wrap atau Row).
  Widget get lebarIsi => IntrinsicWidth(child: this);
}
