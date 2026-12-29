// Santri di atas kotak masuk (src/santri_masuk.js): mengintip lalu muncul dan melambai, membaca saat username diketik, menutup mata
// saat kata sandi diisi, sedih bila gagal, tertawa bila dicolek. Hiasan saja, cara masuk tidak berubah.
// Letak memakai koordinat gambar asli (lebar 1162, tepi kotak di y = 860). Gambarnya milik pondok, dipotong menjadi lapisan.
import 'dart:async';
import 'dart:math';

import 'package:flutter/material.dart';

const _l = 1162.0, _t = 860.0;

typedef _Aksi = (String gerak, int ms, List<String> kata);
const _masuk = <_Aksi>[('ngintip', 1900, ['Eh, ada siapa ya?', 'Ssst… ada yang datang!', 'Masih di sini, kan?']), ('datang', 2700, ["Assalamu'alaikum!", 'Ahlan wa sahlan!'])];
const _pulang = <_Aksi>[('pamit', 1500, ['Sebentar ya…', 'Aku sembunyi dulu!']), ('turun', 700, [''])];
const _aksi = <List<_Aksi>>[
  [('tutup', 1300, ['Cilukk…']), ('intip', 1100, ['Ciluuuk…']), ('geli', 1500, ['Baaa! Hehehe'])],
  [('kaget', 2200, ['Masya Allah, ada tamu!', 'Eh, kaget aku!']), ('malu', 1900, ['Hehe, jadi malu'])],
  [('mikir', 3000, ['Hmm… tadi mau apa ya?', "Hmm… sudah muroja'ah belum ya?", 'Hmm… sandinya apa ya?']), ('kerling', 1700, ['Oh iya, ingat!'])],
  [('malu', 2500, ['Malu ah, dilihat terus', 'Hehe… jangan dilihat terus'])],
  [('kerling', 2200, ['Semangat ya!', 'Yuk, masuk!'])],
  [('joget', 2800, ['Yuk, masuk! Yuk!', 'Senangnya hari ini!'])],
  [('sedih', 2800, ['Kok belum masuk juga?', 'Jangan lama-lama ya…']), ('kerling', 1700, ['Hehe, bercanda!'])],
  [('kantuk', 3600, ['Hoaaam… ngantuk', 'Zzz… eh, tidak tidur kok!'])],
];
const _ucap = {
  'baca0': ['Siapa namanya?', 'Tulis username-nya ya'], 'baca': ['Hmm, siapa ya ini?', 'Oh, aku kenal!'], 'tutup': ['Aku tidak lihat, kok!', 'Aman, aku tutup mata'], 'intip': ['Eh, kelihatan sedikit…'],
  'sedih': ['Yah, belum bisa. Coba lagi ya!'], 'senang': ['Alhamdulillah, berhasil!'], 'geli': ['Hihihi, geli!', 'Hahaha, sudah, sudah!', 'Eh, jangan dicolek!'],
};

/// Nilai pada bingkai kunci [k] = (letak 0..1, nilai), dihaluskan di antaranya.
double bingkai(double p, List<(double, double)> k) {
  if (p <= k.first.$1) return k.first.$2;
  for (var i = 1; i < k.length; i++) {
    if (p <= k[i].$1) {
      final f = (p - k[i - 1].$1) / (k[i].$1 - k[i - 1].$1);
      return k[i - 1].$2 + (k[i].$2 - k[i - 1].$2) * Curves.easeInOut.transform(f.clamp(0.0, 1.0));
    }
  }
  return k.last.$2;
}

class SantriMasuk extends StatefulWidget {
  const SantriMasuk({super.key, this.gerak = 'diam', this.huruf = 0, this.lebar = 200});

  /// diam, baca, tutup, intip, sedih, atau senang.
  final String gerak;
  final int huruf;
  final double lebar;

  @override
  State<SantriMasuk> createState() => _SantriMasukState();
}

class _SantriMasukState extends State<SantriMasuk> with SingleTickerProviderStateMixin {
  late final _jalan = AnimationController(vsync: this, duration: const Duration(hours: 1));
  final _r = Random();
  Timer? _jam, _jamColek;
  (String, String) sendiri = ('ngintip', '');
  List<int> urut = [];
  int ke = 0;
  bool colek = false, mulai = false;
  String _k = '', _kunciUcap = '', _kata = '';
  double _sejak = 0;
  // letak tangan bergerak halus menuju sasarannya: 1 = menutup mata
  double kiri = 0, kanan = 0, _lalu = 0;

  String _acak(List<String> a) => a[_r.nextInt(a.length)];
  double get detik => (_jalan.lastElapsedDuration?.inMicroseconds ?? 0) / 1e6;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (mulai) return;
    mulai = true;
    if (MediaQuery.disableAnimationsOf(context)) {
      sendiri = ('', '');
    } else {
      _jalan.repeat();
      _putar(_masuk, awal: true);
    }
  }

  void _putar(List<_Aksi> l, {bool awal = false}) {
    _jam?.cancel();
    final m = l.first, sisa = l.sublist(1);
    void isi() => sendiri = (m.$1, _acak(m.$3));
    awal ? isi() : setState(isi);
    _jam = Timer(Duration(milliseconds: m.$2), () {
      if (!mounted) return;
      if (sisa.isNotEmpty) return _putar(sisa);
      setState(() => sendiri = ('', ''));
      _jam = Timer(const Duration(milliseconds: 1500), _lanjut);
    });
  }

  void _lanjut() {
    if (!mounted) return;
    if (++ke > 4) {
      ke = 0;
      return _putar([..._pulang, ..._masuk]);
    }
    if (urut.isEmpty) urut = [for (var i = 0; i < _aksi.length; i++) i]..shuffle(_r);
    _putar(_aksi[urut.removeLast()]);
  }

  void _dicolek() {
    if (widget.gerak == 'senang') return;
    _jamColek?.cancel();
    setState(() {
      colek = true;
      _kunciUcap = '';
    });
    _jamColek = Timer(const Duration(milliseconds: 1500), () => mounted ? setState(() => colek = false) : null);
  }

  @override
  void dispose() {
    _jam?.cancel();
    _jamColek?.cancel();
    _jalan.dispose();
    super.dispose();
  }

  Widget _g(String n, double x0, double y0, double x1, double y1, double s, {double opasitas = 1}) => Positioned(
        left: x0 * s,
        top: y0 * s,
        width: (x1 - x0) * s,
        height: (y1 - y0) * s,
        child: Opacity(opacity: opasitas, child: Image.asset('assets/santri/$n.webp', fit: BoxFit.fill, gaplessPlayback: true, excludeFromSemantics: true)),
      );

  @override
  Widget build(BuildContext context) {
    final diam = widget.gerak == 'diam', k = colek ? 'geli' : diam ? (sendiri.$1.isEmpty ? 'diam' : sendiri.$1) : widget.gerak;
    final kunci = colek ? 'geli' : widget.gerak == 'baca' ? (widget.huruf > 0 ? 'baca' : 'baca0') : widget.gerak;
    if (_kunciUcap != kunci) {
      _kunciUcap = kunci;
      _kata = _ucap[kunci] == null ? '' : _acak(_ucap[kunci]!);
    }
    final kata = colek || !diam ? _kata : sendiri.$2, w = widget.lebar, h = w * _t / _l, s = w / _l;
    return ExcludeSemantics(
      child: SizedBox(
        width: w,
        height: h,
        child: AnimatedBuilder(
          animation: _jalan,
          builder: (context, _) {
            final t = detik;
            if (_k != k) {
              _k = k;
              _sejak = t;
            }
            final dt = t - _sejak, tetap = !_jalan.isAnimating, p = tetap ? 9.0 : dt;
            final langkah = tetap ? 1.0 : min(1.0, (t - _lalu).abs() * 7);
            _lalu = t;
            kiri += ((k == 'tutup' || k == 'intip' ? 1 : 0) - kiri) * langkah;
            kanan += ((k == 'tutup' ? 1 : k == 'intip' ? .82 : 0) - kanan) * langkah;

            double bolak(double detik) => .5 - .5 * cos(pi * p / detik);
            final lx = k == 'baca' ? min(1.0, widget.huruf / 16) * 2 - 1 : 0.0, ly = k == 'baca' || k == 'intip' ? 1.0 : 0.0;
            // badan seluruhnya: muncul dan turun (persen tinggi), miring
            var my = 0.0, mx = 0.0, mr = 0.0;
            switch (k) {
              case 'ngintip':
                my = bingkai(p / 1.9, const [(0, 1.12), (.22, .6), (.6, .6), (.74, .68), (.86, .6)]);
              case 'datang':
                my = p < .7 ? .6 * (1 - Curves.easeOutBack.transform((p / .7).clamp(0.0, 1.0))) : 0;
              case 'turun':
                my = 1.12 * Curves.easeInBack.transform((p / .6).clamp(0.0, 1.0));
              case 'senang' || 'geli':
                my = bingkai(p / .75, const [(0, 0), (.3, -.06), (.6, 0), (.8, -.025), (1, 0)]);
              case 'kaget':
                my = bingkai(p / .6, const [(0, 0), (.3, -.07), (.55, .01), (.75, -.015), (1, 0)]);
              case 'joget':
                final v = bolak(.7);
                mx = -.035 + .07 * v;
                mr = -4 + 8 * v;
                my = -.03 * sin(pi * v);
            }
            final napas = k == 'sedih' ? bingkai((p % 1.6) / 1.6, const [(0, 0), (.1, -.016), (.18, -.002), (.28, -.016), (.4, 0)]) : tetap ? 0.0 : -.012 * (.5 - .5 * cos(2 * pi * t / 6.8));
            // kepala: derajat dan persen
            var kr = lx * 4, ky = ly * .006;
            switch (k) {
              case 'diam':
                if (!tetap) kr = bingkai((p % 7) / 7, const [(0, 0), (.12, 0), (.2, 5), (.4, 5), (.5, 0), (.62, 0), (.7, -5), (.9, -5), (1, 0)]);
              case 'sedih':
                kr = p < .8 ? bingkai(p / .8, const [(0, 0), (.25, -9), (.5, 5), (.75, -9), (1, -6)]) : -6;
                ky = .014;
              case 'senang' || 'geli':
                kr = -3.5 + 7 * bolak(.36);
              case 'datang':
                kr = bingkai((p - .6) / 1.5, const [(0, 0), (.25, 6), (.5, 2), (.75, 6), (1, 0)]);
              case 'kaget':
                ky = -.015;
              case 'mikir':
                kr = 7;
              case 'kerling':
                kr = -7;
              case 'malu':
                kr = -5 + 10 * bolak(1.1);
                ky = .014;
              case 'joget':
                kr = 7 - 14 * bolak(.7);
              case 'pamit':
                kr = 5;
              case 'kantuk':
                final q = p / 3.6;
                kr = bingkai(q, const [(0, 0), (.25, 0), (.5, 7), (.56, 5), (.77, 12), (.83, -4), (.92, 0)]);
                ky = bingkai(q, const [(0, 0), (.25, 0), (.5, .02), (.77, .032), (.83, -.025), (.92, 0)]);
            }
            // mata: geser iris (bagian dari lebar iris)
            var ix = lx * .26, iy = ly * .13;
            if (k == 'diam' && !tetap) ix = bingkai((p % 9) / 9, const [(0, 0), (.2, 0), (.24, .24), (.4, .24), (.44, 0), (.6, 0), (.64, -.24), (.8, -.24), (.84, 0)]);
            if (k == 'ngintip') ix = bingkai((p - .3) / 1.5, const [(0, -.26), (.25, -.26), (.45, .26), (.7, .26), (1, 0)]);
            if (k == 'mikir') {
              ix = bingkai(p / 3, const [(0, 0), (.12, .24), (.45, .24), (.55, -.24), (.88, -.24), (1, 0)]);
              iy = p < 3 ? -.14 : 0;
            }
            final raut = switch (k) { 'sedih' => 'sedih', 'senang' || 'geli' || 'joget' => 'senang', 'kaget' || 'mikir' || 'kerling' || 'malu' => k, _ => '' };
            final kd = (t % 3.9) / 3.9;
            final kedip = k == 'tutup'
                ? 1.0
                : k == 'kantuk'
                    ? bingkai(p / 3.6, const [(.09, 0), (.13, 1), (.18, 1), (.22, 0), (.28, 0), (.34, 1), (.78, 1), (.81, 0)])
                    : raut.isNotEmpty || tetap
                        ? 0.0
                        : (kd > .92 && kd < .938) || (kd > .957 && kd < .972) ? 1.0 : 0.0;
            // tangan melambai: naik dari bawah, bergoyang, turun
            final lb = k == 'datang' ? (p - .5) / 2 : k == 'pamit' ? p / 1.5 : 2.0;
            final sapaY = lb < 0 || lb > 1 ? 1.0 : bingkai(lb, const [(0, 1), (.16, 0), (.84, 0), (1, 1)]), sapaR = lb < 0 || lb > 1 ? 0.0 : bingkai(lb, const [(.16, 0), (.3, 12), (.44, -9), (.58, 12), (.72, -9), (.84, 0)]);

            Widget tangan(double v, bool cermin) {
              final x0 = cermin ? 429.0 : -38.0, lw = 773 * s, lh = 1031 * s;
              return Positioned(
                left: x0 * s,
                top: 78 * s,
                width: lw,
                height: lh,
                child: Transform(
                  alignment: Alignment.center,
                  transform: Matrix4.diagonal3Values(cermin ? -1 : 1, 1, 1)
                    ..multiply(Matrix4.translationValues(-.14 * lw * (1 - v), .84 * lh * (1 - v), 0))
                    ..rotateZ(-14 * pi / 180 * (1 - v)),
                  child: Image.asset('assets/santri/tutup.webp', fit: BoxFit.fill, gaplessPlayback: true, excludeFromSemantics: true),
                ),
              );
            }

            final mata = Rect.fromLTRB(472 * s, 278 * s, 700 * s, 326 * s);
            Widget iris(double kiriPersen) => Positioned(
                  left: mata.width * (kiriPersen + .167 * ix),
                  top: mata.height * (.083 + .792 * iy),
                  width: mata.width * .167,
                  height: mata.height * .792,
                  child: Transform.scale(scale: k == 'kaget' ? .8 : 1, child: Image.asset('assets/santri/iris.webp', fit: BoxFit.fill, gaplessPlayback: true, excludeFromSemantics: true)),
                );
            Widget air(double x, double tunda) {
              final q = p < tunda ? 0.0 : ((p - tunda) % 1.6) / 1.6;
              return Positioned(
                left: x * w,
                top: (.385 + .042 * bingkai(q, const [(0, 0), (.25, 0), (.8, 1.9), (1, 2.3)])) * h,
                width: .021 * w,
                height: .042 * h,
                child: Opacity(
                  opacity: k != 'sedih' || p < tunda ? 0 : bingkai(q, const [(0, 0), (.25, 1), (.8, 1), (1, 0)]),
                  child: const DecoratedBox(decoration: BoxDecoration(borderRadius: BorderRadius.all(Radius.circular(20)), gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [Colors.white, Color(0xFFA9DDF8), Color(0xFF6DBCEB)]))),
                ),
              );
            }

            const pusatKepala = Alignment(.004, .12);
            return Stack(clipBehavior: Clip.none, children: [
              Positioned(
                left: -90,
                right: -90,
                top: -90,
                bottom: 0,
                child: ClipRect(
                  child: Stack(clipBehavior: Clip.none, children: [
                    Positioned(
                      left: 90,
                      top: 90,
                      width: w,
                      height: h,
                      child: Stack(clipBehavior: Clip.none, children: [
                        Transform(
                          alignment: k == 'joget' ? Alignment.bottomCenter : Alignment.center,
                          transform: Matrix4.translationValues(mx * w, my * h, 0)..rotateZ(mr * pi / 180),
                          child: Transform.translate(
                            offset: Offset(0, napas * h),
                            child: SizedBox(
                              width: w,
                              height: h,
                              child: Stack(clipBehavior: Clip.none, children: [
                                _g('leher', 470, 440, 690, 635, s),
                                Positioned.fill(
                                  child: Transform(
                                    alignment: const Alignment(.004, .148),
                                    transform: Matrix4.translationValues(0, .012 * h, 0)..multiply(Matrix4.diagonal3Values(1.26, 1.26, 1)),
                                    child: Transform(
                                      alignment: pusatKepala,
                                      transform: Matrix4.rotationZ(kr * pi / 180)..multiply(Matrix4.translationValues(0, ky * h, 0)),
                                      child: GestureDetector(
                                        key: const Key('santri-kepala'),
                                        behavior: HitTestBehavior.deferToChild,
                                        onTap: _dicolek,
                                        child: Stack(clipBehavior: Clip.none, children: [
                                          _g('kepala', 400, 25, 760, 505, s),
                                          Positioned.fromRect(
                                            rect: mata,
                                            child: ClipPath(
                                              clipper: const _BukaanMata(),
                                              child: Stack(clipBehavior: Clip.none, children: [Positioned.fill(child: Image.asset('assets/santri/mata.webp', fit: BoxFit.fill, gaplessPlayback: true, excludeFromSemantics: true)), iris(.164), iris(.659)]),
                                            ),
                                          ),
                                          if (kedip > 0) _g('kedip', 462, 262, 710, 338, s, opasitas: kedip),
                                          if (raut.isNotEmpty) _g(raut, 456, 216, 712, 482, s),
                                          if (k == 'sedih') ...[air(.416, .4), air(.566, 1.1)],
                                        ]),
                                      ),
                                    ),
                                  ),
                                ),
                                _g('badan', 0, 470, 1162, 1130, s),
                              ]),
                            ),
                          ),
                        ),
                        if (kiri > .01) tangan(kiri, false),
                        if (kanan > .01) tangan(kanan, true),
                        if (sapaY < 1)
                          Positioned(
                            left: 735 * s,
                            top: 225 * s,
                            width: 672 * s,
                            height: 896 * s,
                            child: Transform(
                              alignment: const Alignment(-.1, .9),
                              transform: Matrix4.translationValues(0, sapaY * 896 * s, 0)
                                ..rotateZ(sapaR * pi / 180)
                                ..multiply(Matrix4.diagonal3Values(-1, 1, 1)),
                              child: Image.asset('assets/santri/sapa.webp', fit: BoxFit.fill, gaplessPlayback: true, excludeFromSemantics: true),
                            ),
                          ),
                      ]),
                    ),
                  ]),
                ),
              ),
              if (kata.isNotEmpty)
                Positioned(
                  left: k == 'datang' || k == 'pamit' ? null : .69 * w,
                  right: k == 'datang' || k == 'pamit' ? .69 * w : null,
                  bottom: (k == 'ngintip' ? .34 : .6) * h,
                  child: _Ucapan(kata, key: ValueKey('$k$kata'), kiri: k == 'datang' || k == 'pamit'),
                ),
            ]);
          },
        ),
      ),
    );
  }
}

class _Ucapan extends StatelessWidget {
  const _Ucapan(this.t, {super.key, required this.kiri});
  final String t;
  final bool kiri; // gelembungnya di kiri santri

  @override
  Widget build(BuildContext context) => TweenAnimationBuilder<double>(
        tween: Tween(begin: MediaQuery.disableAnimationsOf(context) ? 1 : 0, end: 1),
        duration: const Duration(milliseconds: 280),
        curve: Curves.easeOutBack,
        builder: (_, v, a) => Opacity(opacity: v.clamp(0.0, 1.0), child: Transform.scale(scale: .4 + .6 * v, alignment: kiri ? Alignment.bottomRight : Alignment.bottomLeft, child: a)),
        child: Container(
          constraints: const BoxConstraints(maxWidth: 150),
          padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 7),
          decoration: BoxDecoration(
            color: Colors.white,
            border: Border.all(color: const Color(0xFF10291D), width: 2),
            borderRadius: BorderRadius.only(topLeft: const Radius.circular(17), topRight: const Radius.circular(17), bottomLeft: Radius.circular(kiri ? 17 : 3), bottomRight: Radius.circular(kiri ? 3 : 17)),
          ),
          child: Text(t, textAlign: TextAlign.center, textScaler: TextScaler.noScaling, style: const TextStyle(fontSize: 13, height: 1.3, fontWeight: FontWeight.w700, color: Color(0xFF10291D))),
        ),
      );
}

/// Bukaan kedua mata: iris tidak keluar dari kelopaknya.
class _BukaanMata extends CustomClipper<Path> {
  const _BukaanMata();
  static const _p = [
    39.6, 71.3, 38.0, 73.8, 34.1, 74.5, 30.0, 75.2, 25.5, 75.9, 21.3, 74.8, 17.4, 72.0, 14.1, 68.1, 11.5, 63.1, 9.7, 58.9, 8.8, 55.4, 9.4, 49.7, 11.5, 41.9, 13.7, 35.5, 16.1, 30.6, 18.8, 27.0, 21.8, 24.9, 25.0, 24.5, 28.6, 26.0, 31.6, 30.6, //
    34.0, 38.4, 36.1, 47.9, 37.9, 59.2, 39.1, 67.0, 39.6, 71.3, 60.5, 65.2, 62.3, 56.7, 64.1, 48.9, 65.9, 41.8, 67.8, 35.8, 69.9, 30.9, 72.3, 27.7, 75.0, 26.3, 77.7, 27.7, 80.3, 31.9, 82.9, 37.2, 85.3, 43.6, 87.4, 50.3, 89.1, 57.4, //
    89.0, 63.1, 86.9, 67.3, 84.4, 71.2, 81.4, 74.8, 78.1, 76.9, 74.5, 77.6, 70.5, 77.2, 66.0, 75.8, 62.7, 73.7, 60.7, 70.9, 60.5, 65.2,
  ];

  @override
  Path getClip(Size s) {
    final p = Path();
    for (var i = 0; i < _p.length; i += 2) {
      final x = _p[i] / 100 * s.width, y = _p[i + 1] / 100 * s.height;
      i == 0 ? p.moveTo(x, y) : p.lineTo(x, y);
    }
    return p..close();
  }

  @override
  bool shouldReclip(_BukaanMata l) => false;
}
