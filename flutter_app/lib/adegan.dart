// Gambar adegan Petualangan dan Cerita, peraga praktik ibadah, dan tubuh untuk simulasi (src/adegan.js, peraga.js).
// Tokoh dan tempatnya gambar 3D buatan sendiri; diunduh saat pertama tampil lalu tersimpan di HP.
import 'dart:io';
import 'dart:math';

import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';

import 'bagian_kuis.dart' show Gb;
import 'berkas.dart';
import 'tema.dart';

/// Gambar webp dari situs pondok.
class GambarSitus extends StatelessWidget {
  const GambarSitus(this.alamat, {super.key, this.fit = BoxFit.fill, this.ganti = const SizedBox.expand()});
  final String alamat;
  final BoxFit fit;
  final Widget ganti;

  @override
  Widget build(BuildContext context) => Berkas.uji
      ? ganti
      : FutureBuilder<File>(
          future: Berkas.gambar(alamat),
          builder: (_, s) => s.data == null || s.data!.path.isEmpty ? ganti : Image.file(s.data!, fit: fit, gaplessPlayback: true, excludeFromSemantics: true, errorBuilder: (_, __, ___) => ganti),
        );
}

String _alamat(String n) => 'adegan/$n.webp';
const _pose = {'diam', 'sapa', 'duduk', 'tunjuk', 'ulur', 'senang', 'jalan', 'marah', 'doa', 'sedih', 'kaget'};
const _siapa = {'adik', 'teman', 'santri', 'musyrif', 'guru', 'ayah', 'kakek', 'kakak', 'ibu', 'putri', 'ustadzah', 'nenek'};
const _tempat = {'asrama', 'asramaMalam', 'halaqah', 'jalan', 'sekolah', 'masjid', 'malam', 'kamar', 'dapur', 'makan', 'pasar', 'wudhu', 'makkah', 'gua', 'padang', 'madinah'};
// saat berbicara tangannya ikut bergerak: pose kedua yang bergantian muncul
const _lawan = {'diam': 'ulur', 'sapa': 'diam', 'ulur': 'diam', 'tunjuk': 'diam', 'senang': 'sapa', 'kaget': 'ulur'};
const _meter = 360 / 4.865, _lebar = 1.7 * _meter, _tinggi = 2 * _meter, _dasar = .12 * _meter;

const _meja = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-64 -64 128 66"><path d="M-46 -28L-52 0M46 -28L52 0" stroke="#7A4A26" stroke-width="7" stroke-linecap="round"/><rect x="-62" y="-37" width="124" height="11" rx="5" fill="#A8663A"/><ellipse cx="-28" cy="-39" rx="19" ry="5" fill="#fff"/><ellipse cx="-28" cy="-42" rx="13" ry="6" fill="#D9A45B"/><ellipse cx="26" cy="-39" rx="21" ry="5" fill="#fff"/><path d="M10 -41Q26 -60 42 -41z" fill="#B86A32"/><circle cx="24" cy="-49" r="3" fill="#5BA84C"/></svg>';
const _paku = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-36 -26 72 36"><path d="M-34 0L30 -6L34 4L-30 9z" fill="#B57740"/><path d="M-14 -2V-20M6 -4V-22M22 -5V-20" stroke="#5E6B73" stroke-width="3.5" stroke-linecap="round"/></svg>';
const _uang = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-26 -16 52 32"><g transform="rotate(-8)"><rect x="-22" y="-11" width="44" height="22" rx="3" fill="#4F8FCB" stroke="#2E5E8C" stroke-width="1.5"/><circle cx="0" cy="0" r="6.5" fill="#BFD9EE"/></g></svg>';

const rasioAdegan = 360 / 210;

/// Satu adegan utuh pada kanvas 360 x 210 dengan lantai di 190. [aktif] = tokoh yang sedang berbicara.
class Adegan extends StatefulWidget {
  const Adegan(this.g, {super.key, this.aktif = '', this.ke = 0, this.kamera = false, this.sudut = 24});
  final Map g;
  final String aktif;
  final int ke; // urutan kalimat, untuk kamera
  final bool kamera;
  final double sudut;

  @override
  State<Adegan> createState() => _AdeganState();
}

class _AdeganState extends State<Adegan> with SingleTickerProviderStateMixin {
  late final a = AnimationController(vsync: this, duration: const Duration(milliseconds: 900));

  void _atur() {
    final jalan = widget.aktif.isNotEmpty && !MediaQuery.disableAnimationsOf(context);
    if (jalan && !a.isAnimating) a.repeat();
    if (!jalan && a.isAnimating) a.stop();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _atur();
  }

  @override
  void didUpdateWidget(Adegan o) {
    super.didUpdateWidget(o);
    _atur();
  }

  @override
  void dispose() {
    a.dispose();
    super.dispose();
  }

  /// Kamera sesekali mendekat ke yang sedang berbicara supaya gambarnya tidak diam.
  (double, Alignment) get _kamera {
    final g = widget.g, ke = widget.ke;
    if (!widget.kamera || ke <= 0 || g['foto'] != null || widget.aktif.isEmpty) return (1, Alignment.center);
    final t = ((g['i'] as List?) ?? const []).cast<List>().where((x) => x[0] == 'o' && x[1] == widget.aktif).firstOrNull;
    if (t == null || ke % 3 == 2) return (1.14, Alignment(ke.isOdd ? -.2 : .2, .6));
    final s = t.length > 3 && (t[3] as Map)['pose'] == 'duduk' ? 1.62 : 1.48, x = (((t[2] as num) / 360 - .5 / s) / (1 - 1 / s)).clamp(0.0, 1.0);
    return (s, Alignment(x * 2 - 1, .76));
  }

  @override
  Widget build(BuildContext context) {
    final g = widget.g;
    final (s, pusat) = _kamera;
    final isi = g['foto'] != null ? _foto(g) : _adegan(g);
    return ExcludeSemantics(
      child: ClipRRect(
        borderRadius: BorderRadius.circular(widget.sudut),
        child: AspectRatio(
          aspectRatio: rasioAdegan,
          child: AnimatedScale(scale: s, alignment: pusat, duration: gerak(context, 700), curve: Curves.easeInOut, child: isi),
        ),
      ),
    );
  }

  Widget _foto(Map g) => Stack(fit: StackFit.expand, children: [
        const ColoredBox(color: Color(0xFFCFE6EC)),
        GambarSitus('tamu/${g['foto']}.webp', fit: BoxFit.cover),
        if (g['ket'] != null)
          Positioned(
            left: 10,
            bottom: 10,
            child: Container(padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4), decoration: BoxDecoration(color: const Color(0x99000000), borderRadius: BorderRadius.circular(12)), child: Text('${g['ket']}', style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600, color: Colors.white))),
          ),
      ]);

  Widget _adegan(Map g) {
    final l = '${g['l']}', t = l == 'asrama' && g['malam'] == 1 ? 'asramaMalam' : _tempat.contains(l) ? l : 'jalan';
    Widget taruh(double x, double y, double w, double h, Widget c) => Positioned(left: x, top: y, width: w, height: h, child: c);
    return FittedBox(
      fit: BoxFit.fill,
      child: SizedBox(
        width: 360,
        height: 210,
        child: Stack(clipBehavior: Clip.hardEdge, children: [
          Positioned.fill(child: ColoredBox(color: t.contains('alam') || t == 'gua' ? const Color(0xFF22335C) : const Color(0xFFCFE6EC))),
          Positioned.fill(child: GambarSitus(_alamat(t))),
          for (final x in ((g['i'] as List?) ?? const []).cast<List>())
            switch (x[0]) {
              'o' => _orang(x),
              'g' => taruh((x[2] as num).toDouble(), (x[3] as num).toDouble(), (x[4] as num).toDouble(), (x[4] as num).toDouble(), FittedBox(child: Gb('${x[1]}'))),
              'meja' => taruh((x[1] as num) - 64, 126, 128, 66, SvgPicture.string(_meja)),
              'uang' => taruh((x[1] as num) - 26, 170, 52, 32, SvgPicture.string(_uang)),
              _ => taruh((x[1] as num) - 36, 164, 72, 36, SvgPicture.string(_paku)),
            },
        ]),
      ),
    );
  }

  Widget _orang(List x) {
    final o = x.length > 3 ? x[3] as Map : const {}, n = _siapa.contains(x[1]) ? '${x[1]}' : 'adik', p = _pose.contains(o['pose']) ? '${o['pose']}' : 'diam', s = ((o['s'] as num?) ?? 1).toDouble(), aktif = widget.aktif == x[1], l = aktif ? _lawan[p] : null;
    return Positioned(
      left: (x[2] as num) - _lebar * s / 2,
      top: 190 + (_dasar - _tinggi) * s,
      width: _lebar * s,
      height: _tinggi * s,
      child: Transform.flip(
        flipX: o['balik'] == 1,
        child: !aktif
            ? GambarSitus(_alamat('${n}_$p'))
            : AnimatedBuilder(
                animation: a,
                builder: (_, __) {
                  final v = a.value, kedua = l != null && v > .5;
                  return Transform.translate(
                    offset: Offset(0, -2.4 * sin(v * pi * 4).abs()),
                    child: Stack(fit: StackFit.expand, children: [
                      Opacity(opacity: kedua ? 0 : 1, child: GambarSitus(_alamat('${n}_$p'))),
                      if (l != null) Opacity(opacity: kedua ? 1 : 0, child: GambarSitus(_alamat('${n}_$l'))),
                    ]),
                  );
                },
              ),
      ),
    );
  }
}

// ---------- peraga sholat dan bersuci ----------
const _gerakSholat = {'berdiri', 'takbir', 'ruku', 'itidal', 'sujud', 'duduk'}, _gerakSuci = {'diam', 'niat', 'wajah', 'siku', 'kepala', 'kaki', 'tepuk'};
const _tetes = {'wajah': [(60, 62), (110, 60), (85, 90)], 'siku': [(56, 108), (114, 108), (85, 118)], 'kepala': [(62, 36), (108, 36), (85, 30)], 'kaki': [(60, 180), (110, 180), (85, 184)], 'tepuk': [(64, 184), (106, 184), (85, 188), (74, 180), (97, 180)]};

/// Peraga praktik: tampak samping untuk sholat, tampak depan untuk wudhu dan tayammum. Gerakannya berganti dengan pudar halus.
class Peraga extends StatelessWidget {
  const Peraga(this.g, {super.key, this.depan = false, this.debu = false, this.label = '', this.tinggi = 240});
  final String g, label;
  final bool depan, debu;
  final double tinggi;

  @override
  Widget build(BuildContext context) {
    final n = depan ? (_gerakSuci.contains(g) ? g : 'diam') : (_gerakSholat.contains(g) ? g : 'berdiri');
    return Semantics(
      image: true,
      label: label.isEmpty ? 'Peraga gerakan' : label,
      excludeSemantics: true,
      child: SizedBox(
        height: tinggi,
        child: FittedBox(
          child: SizedBox(
            width: 170,
            height: 200,
            child: Stack(children: [
              if (!depan)
                Positioned.fill(child: SvgPicture.string('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 170 200"><path d="M22 194L34 182H146L166 194z" fill="#B8323A"/><path d="M36 191L42 185H138L149 191z" fill="none" stroke="#F3BE52" stroke-width="1.6"/></svg>')),
              Positioned.fill(child: AnimatedSwitcher(duration: gerak(context, 420), child: GambarSitus(_alamat('peraga_$n'), key: ValueKey(n)))),
              if (depan)
                for (final (i, (x, y)) in (_tetes[n] ?? const <(int, int)>[]).indexed)
                  Positioned(
                    left: x - 7,
                    top: y - 8,
                    child: TweenAnimationBuilder<double>(
                      key: ValueKey('$n$i'),
                      tween: Tween(begin: 0, end: 1),
                      duration: gerak(context, 500 + i * 160),
                      curve: Curves.easeOutBack,
                      builder: (_, v, a) => Opacity(opacity: v.clamp(0, 1).toDouble(), child: Transform.translate(offset: Offset(0, 8 * (v - 1)), child: a)),
                      child: Icon(debu ? Icons.circle : Icons.water_drop, size: debu ? 9 : 15, color: debu ? const Color(0xFFD9A45B) : const Color(0xFF35B4F0)),
                    ),
                  ),
            ]),
          ),
        ),
      ),
    );
  }
}

// ---------- simulasi wudhu ----------
const urutWudhu = <(String, String, bool)>[
  ('telapak', 'kedua telapak tangan', false), ('mulut', 'mulut dan hidung', false), ('wajah', 'seluruh wajah', true), ('tkanan', 'tangan kanan sampai siku', true), ('tkiri', 'tangan kiri sampai siku', true),
  ('kepala', 'sebagian kepala', true), ('telinga', 'kedua telinga', false), ('kkanan', 'kaki kanan sampai mata kaki', true), ('kkiri', 'kaki kiri sampai mata kaki', true),
];
// daerah ketuk tiap bagian: x, y, jari-jari mendatar, tegak, putaran
const _daerah = <String, List<(double, double, double, double, double)>>{
  'kepala': [(150, 40, 34, 15, 0)], 'telinga': [(108, 78, 11, 15, 0), (192, 78, 11, 15, 0)], 'wajah': [(150, 78, 36, 30, 0)], 'mulut': [(150, 93, 19, 11, 0)], 'tkanan': [(89, 170, 15, 30, 24)], 'tkiri': [(211, 170, 15, 30, -24)],
  'telapak': [(76, 210, 17, 17, 0), (224, 210, 17, 17, 0)], 'kkanan': [(122, 290, 21, 17, 0)], 'kkiri': [(178, 290, 21, 17, 0)],
};
String _garis(String d, num w, String c) => '<path d="$d" stroke="$c" stroke-width="$w" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
const _kulit = '#D09A72', _kulit2 = '#BC855E';
final _tubuhWudhu = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 312"><ellipse cx="150" cy="300" rx="84" ry="9" fill="#141E28" fill-opacity=".14"/>'
    '${_garis('M124 224V280', 27, '#2F4858')}${_garis('M176 224V280', 27, '#2F4858')}${_garis('M124 264V286', 19, _kulit)}${_garis('M176 264V286', 19, _kulit)}<ellipse cx="120" cy="293" rx="20" ry="9" fill="$_kulit"/><ellipse cx="180" cy="293" rx="20" ry="9" fill="$_kulit"/>'
    '${_garis('M108 136L88 168L77 204', 22, _kulit)}${_garis('M192 136L212 168L223 204', 22, _kulit)}<circle cx="76" cy="210" r="14" fill="$_kulit"/><circle cx="224" cy="210" r="14" fill="$_kulit"/>'
    '<path d="M108 122Q150 104 192 122L200 236Q150 246 100 236z" fill="#2E9C8A"/>${_garis('M110 134L99 152', 27, '#2E9C8A')}${_garis('M190 134L201 152', 27, '#2E9C8A')}<rect x="138" y="104" width="24" height="16" rx="8" fill="$_kulit2"/>'
    '<circle cx="109" cy="78" r="9" fill="$_kulit2"/><circle cx="191" cy="78" r="9" fill="$_kulit2"/><circle cx="150" cy="74" r="41" fill="$_kulit"/><path d="M109 66Q108 32 150 31T191 66Q182 50 150 49T109 66z" fill="#2A211C"/>'
    '${_garis('M130 78q5 4 10 0M160 78q5 4 10 0', 3, '#2A211C')}${_garis('M142 96q8 6 16 0', 3, '#8A4B35')}</svg>';

/// Anak tampak depan; bagian yang diketuk menjadi basah.
class TubuhWudhu extends StatelessWidget {
  const TubuhWudhu({super.key, required this.kini, required this.kena, required this.sudah, required this.ketuk});
  final String kini, kena;
  final List<String> sudah;
  final void Function(String) ketuk;

  @override
  Widget build(BuildContext context) => AspectRatio(
        aspectRatio: 300 / 312,
        child: FittedBox(
          child: SizedBox(
            width: 300,
            height: 312,
            child: Stack(children: [
              Positioned.fill(child: ExcludeSemantics(child: SvgPicture.string(_tubuhWudhu))),
              for (final (t, x) in const [('Kanan', 22.0), ('Kiri', 238.0)]) Positioned(left: x, top: 132, child: Text(t, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: Warna.redup))),
              for (final e in _daerah.entries)
                for (final (i, (x, y, rx, ry, pt)) in e.value.indexed)
                  Positioned(
                    // mulut berada di dalam wajah, jadi daerahnya tidak dilebihkan
                    left: x - rx - (e.key == 'mulut' ? 0 : 4),
                    top: y - ry - (e.key == 'mulut' ? 0 : 4),
                    width: rx * 2 + (e.key == 'mulut' ? 0 : 8),
                    height: ry * 2 + (e.key == 'mulut' ? 0 : 8),
                    child: Semantics(
                      button: true,
                      label: urutWudhu.firstWhere((u) => u.$1 == e.key).$2,
                      child: GestureDetector(
                        key: Key('wudhu-${e.key}$i'),
                        behavior: HitTestBehavior.opaque,
                        onTap: () => ketuk(e.key),
                        child: Transform.rotate(
                          angle: pt * pi / 180,
                          child: AnimatedContainer(
                            duration: gerak(context, 220),
                            margin: EdgeInsets.all(e.key == 'mulut' ? 0 : 4),
                            alignment: Alignment.center,
                            decoration: BoxDecoration(
                              borderRadius: BorderRadius.all(Radius.elliptical(rx, ry)),
                              color: sudah.contains(e.key) || kena == e.key ? const Color(0x8035B4F0) : kini == e.key ? const Color(0x66FFD65C) : const Color(0x00FFFFFF),
                              border: Border.all(color: kini == e.key ? const Color(0xFFD99A1B) : sudah.contains(e.key) ? const Color(0xFF1C7FA6) : const Color(0x00FFFFFF), width: 2),
                            ),
                            child: sudah.contains(e.key) || kena == e.key ? const Icon(Icons.water_drop, size: 14, color: Color(0xFF1C7FA6)) : null,
                          ),
                        ),
                      ),
                    ),
                  ),
            ]),
          ),
        ),
      );
}

// ---------- tujuh anggota sujud ----------
const titikSujud = <String, (String, double, double)>{
  'dahi': ('Dahi', 150, 62), 'tka': ('Telapak tangan kanan', 214, 82), 'tki': ('Telapak tangan kiri', 86, 82), 'lka': ('Lutut kanan', 182, 176), 'lki': ('Lutut kiri', 118, 176), 'kka': ('Jari kaki kanan', 176, 250), 'kki': ('Jari kaki kiri', 124, 250),
};
const _lainSujud = <String, (String, double, double)>{'ska': ('Siku kanan', 230, 132), 'ski': ('Siku kiri', 70, 132), 'prt': ('Perut', 150, 142)};
final _tubuhSujud = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 290"><rect x="52" y="8" width="196" height="276" rx="14" fill="#A93A42"/><rect x="62" y="18" width="176" height="256" rx="9" fill="none" stroke="#E9B75B" stroke-width="3"/><path d="M92 66Q96 32 150 26Q204 32 208 66" fill="none" stroke="#E9B75B" stroke-width="3"/>'
    '${_garis('M124 178V244', 25, '#4B6B80')}${_garis('M176 178V244', 25, '#4B6B80')}<ellipse cx="124" cy="251" rx="13" ry="16" fill="$_kulit"/><ellipse cx="176" cy="251" rx="13" ry="16" fill="$_kulit"/>'
    '${_garis('M118 108L74 132L86 88', 20, '#DDEBE6')}${_garis('M182 108L226 132L214 88', 20, '#DDEBE6')}<circle cx="86" cy="82" r="14" fill="$_kulit"/><circle cx="214" cy="82" r="14" fill="$_kulit"/>'
    '<path d="M112 100Q150 78 188 100L194 200Q150 222 106 200z" fill="#F4F8F6"/><circle cx="150" cy="70" r="25" fill="$_kulit"/><path d="M125 74a25 25 0 0 1 50 0Q150 88 125 74z" fill="#1F2933"/></svg>';

/// Orang sujud dilihat dari atas; titik yang benar menjadi hijau.
class TubuhSujud extends StatelessWidget {
  const TubuhSujud({super.key, required this.dapat, required this.salah, required this.ketuk});
  final List<String> dapat;
  final String salah;
  final void Function(String id, bool ok, String nama) ketuk;

  @override
  Widget build(BuildContext context) => AspectRatio(
        aspectRatio: 300 / 290,
        child: FittedBox(
          child: SizedBox(
            width: 300,
            height: 290,
            child: Stack(children: [
              Positioned.fill(child: ExcludeSemantics(child: SvgPicture.string(_tubuhSujud))),
              for (final (m, ok) in const [(titikSujud, true), (_lainSujud, false)])
                for (final e in m.entries)
                  Positioned(
                    left: e.value.$2 - 24,
                    top: e.value.$3 - 24,
                    width: 48,
                    height: 48,
                    child: Semantics(
                      button: true,
                      label: e.value.$1,
                      child: GestureDetector(
                        key: Key('sujud-${e.key}'),
                        behavior: HitTestBehavior.opaque,
                        onTap: () => ketuk(e.key, ok, e.value.$1),
                        child: Center(
                          child: AnimatedContainer(
                            duration: gerak(context, 200),
                            width: 30,
                            height: 30,
                            decoration: BoxDecoration(
                              shape: BoxShape.circle,
                              color: dapat.contains(e.key) ? const Color(0xFF1F9A5F) : salah == e.key ? const Color(0xFFD2503F) : const Color(0xCCFFFFFF),
                              border: Border.all(color: dapat.contains(e.key) || salah == e.key ? Colors.white : const Color(0xFFD99A1B), width: 3),
                            ),
                            child: dapat.contains(e.key) ? const Icon(Icons.check, size: 18, color: Colors.white) : null,
                          ),
                        ),
                      ),
                    ),
                  ),
            ]),
          ),
        ),
      );
}
