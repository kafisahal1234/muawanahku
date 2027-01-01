// Poster bergeser di Beranda tamu (src/poster_tamu.js, psb_tamu.js): gedung dan motto pondok, penerimaan santri baru,
// jadwal gelombang, lalu poster buatan Admin dari salinan umum mk_publik/slide-tamu.

import 'alat_layar.dart';
import 'data.dart';
import 'layar_bap.dart' show gambarSimpan;
import 'layar_situs.dart' show statusPoster;
import 'material.dart';

/// Tahun depan cukup ganti isi di sini, sama seperti PSB di web.
abstract final class Psb {
  static const tahun = '2027/2028', tingkat = 'SMP & SMA', tayangSampai = '2027-06-30';
  static const web = 'https://muawanahqu.com/daftar'; // halaman Daftar di website pondok
  static const aktif = true; // tombol Daftar SMA/SMP untuk tamu
  static const daftar = {'SMA': 'https://daftarsma-muawanahqu.web.app', 'SMP': 'https://daftarsmp-muawanahqu.web.app'};
  static const biaya = 250000, bank = 'BSI', rekening = '7158558558', atasNama = 'Yayasan Wakaf Hartati Suyoko';
  static final dibuat = DateTime.parse('2026-12-22T12:00:00Z').millisecondsSinceEpoch;
  static const gelombang = [
    (n: 1, a: '2026-10-01', z: '2026-12-31', t: ('1 Okt – 31 Des', '2026'), ket: ''),
    (n: 2, a: '2027-01-01', z: '2027-03-31', t: ('1 Jan – 31 Mar', '2027'), ket: ''),
    (n: 3, a: '2027-04-01', z: '', t: ('Mulai 1 April', '2027'), ket: 'sampai kuota terpenuhi'),
  ];

  /// Keterangan dan poster khusus selama satu gelombang dibuka (web: PSB.gelombang[].info dan .poster); gambarnya dari situs, `tamu/<nama>.webp`.
  static const info = {2: "Gratis biaya bangunan bagi yang memiliki hafalan Al-Qur'an minimal 5 juz."};

  /// Gelombang yang punya spanduk melebar sendiri, paling depan selama dibuka (web v27.8: PSB.gelombang[].spanduk).
  static const spanduk = {2: '1 Januari – 31 Maret 2027'};
  static const posterUmum = [('psb1', 'Poster penerimaan santri baru'), ('psb2', 'Poster jadwal dan informasi PSB')];
  static const posterGelombang = {
    2: [
      ('gel2-1', 'Poster Gelombang 2 sudah dibuka'),
      ('gel2-4', 'Poster daftar sekarang, dengan kode QR pendaftaran'),
      ('gel2-2', 'Poster visi dan misi pondok'),
      ('gel2-3', "Poster alasan memilih Kampung Qur'an Al Muawanah"),
    ],
  };

  static bool tayang([String? hari]) => (hari ?? L.today()).compareTo(tayangSampai) <= 0;

  static ({int kini, String teks}) status([String? hari]) {
    final t = hari ?? L.today();
    int beda(String a, String b) => DateTime.parse('${b}T00:00:00Z').difference(DateTime.parse('${a}T00:00:00Z')).inDays;
    final g = gelombang.where((x) => t.compareTo(x.a) >= 0 && (x.z.isEmpty || t.compareTo(x.z) <= 0)).firstOrNull, nx = gelombang.where((x) => x.a.compareTo(t) > 0).firstOrNull;
    if (g == null) return (kini: 0, teks: nx != null ? 'Gelombang ${nx.n} dibuka ${beda(t, nx.a)} hari lagi' : 'Pendaftaran ditutup');
    final s = g.z.isEmpty ? -1 : beda(t, g.z);
    return (kini: g.n, teks: s < 0 ? 'Gelombang ${g.n} dibuka, kuota terbatas' : s == 0 ? 'Gelombang ${g.n} ditutup hari ini' : 'Gelombang ${g.n} ditutup $s hari lagi');
  }
}

bool _tentangPsb(Dok s) => RegExp(r'psb|ppdb|santri[\s_-]*baru|daftar', caseSensitive: false).hasMatch([s['judul'], s['kecil'], s['ket'], s['link']].join(' '));
bool _bergambar(Dok s) => const {'poster', 'video', 'foto'}.contains(s['tipe']);

const maksPoster = 5; // MAKS_SLIDE di web

/// Isi awal lama (foto gedung dan hadits bawaan), sudah digantikan poster gedung bawaan: tidak pernah tampil.
bool posterLama(Dok s) => s['foto'] == 'bawaan:gedung' || s['id'] == 'bawaan2' || (s['tipe'] == 'polos' && s['judul'] == _haditsLama);
const _haditsLama = "Sebaik-baik kalian adalah yang belajar Al-Qur'an dan mengajarkannya";

/// Satu susunan untuk halaman tamu dan layar pengaturan, supaya keduanya selalu sama (susunPoster di web v26.6).
/// Urutan: spanduk gelombang yang dibuka (menggantikan slide PSB umum), gedung, PSB, jadwal PSB, lalu poster pengelola. Poster PSB yang lebih baru dari bawaan menggantikannya, yang lebih lama tidak tampil.
/// lewat = tersimpan tetapi tidak dilihat tamu, sebabnya: status, psb, atau penuh.
({List<Dok> tampil, List<({Dok s, String sebab})> lewat}) susunPoster(List<Dok> semua) {
  const kenali = <String, dynamic>{'id': 'kenali', 'bawaan': 'kenali'};
  final lewat = <({Dok s, String sebab})>[];
  bool buang(Dok s, String sebab) {
    lewat.add((s: s, sebab: sebab));
    return false;
  }

  bool psb(Dok s) => _bergambar(s) && _tentangPsb(s);
  final isi = [for (final s in semua) if (!posterLama(s)) s]..sort(urutPoster);
  var l = [for (final s in isi) if (statusPoster({'aktif': true, ...s}).$1 == 'Tampil' || buang(s, 'status')) s];
  if (Psb.tayang()) l = [for (final s in l) if (!psb(s) || (angka(s['ts']) ?? 0) > Psb.dibuat || buang(s, 'psb')) s];
  l = [for (final (n, s) in l.indexed) if (n < maksPoster || buang(s, 'penuh')) s];
  if (!Psb.tayang()) return (tampil: [kenali, ...l], lewat: lewat);
  final adm = [for (final s in l) if (psb(s)) s], glb = Psb.spanduk.containsKey(Psb.status().kini);
  return (
    tampil: [
      if (glb) const <String, dynamic>{'id': 'gelombang', 'bawaan': 'gelombang'},
      kenali,
      if (adm.isEmpty && !glb) const <String, dynamic>{'id': 'psb', 'bawaan': 'psb'} else ...adm,
      const <String, dynamic>{'id': 'jadwal', 'bawaan': 'jadwal'},
      for (final s in l) if (!psb(s)) s,
    ],
    lewat: lewat,
  );
}

int urutPoster(Dok a, Dok b) {
  final n = (angka(a['urut']) ?? 0).compareTo(angka(b['urut']) ?? 0);
  return n != 0 ? n : (angka(a['ts']) ?? 0).compareTo(angka(b['ts']) ?? 0);
}

List<Dok> daftarPosterTamu(List<Dok> admin) => susunPoster(admin).tampil;

const _hijauPsb = Color(0xFF0A5148), _tuaPsb = Color(0xFF0A3A34);

/// Bagian yang muncul bergiliran: geser sedikit sambil memudar masuk.
class _Muncul extends StatelessWidget {
  const _Muncul({required this.t, required this.mulai, this.dx = 0, this.dy = 0, required this.anak});
  final Animation<double> t; // 0..1 selama satu poster (8 detik)
  final double mulai, dx, dy; // detik
  final Widget anak;

  @override
  Widget build(BuildContext context) => AnimatedBuilder(
        animation: t,
        child: anak,
        builder: (_, a) {
          final v = Curves.easeOutCubic.transform(((t.value * 8 - mulai) / 1).clamp(0.0, 1.0));
          return Opacity(opacity: v, child: Transform.translate(offset: Offset(dx * (1 - v), dy * (1 - v)), child: a));
        },
      );
}

/// Satu poster dengan [t] = gerakannya (0..1).
Widget _satuPoster(BuildContext context, Dok s, Animation<double> t, double w, double atas, VoidCallback keProfil) {
  final tinggi = w * .47;
  if (s['bawaan'] == 'kenali') return InkWell(onTap: keProfil, child: _Kenali(t: t, w: w, atas: atas));
  if (s['bawaan'] != null) {
    return Semantics(
      button: true,
      label: 'Penerimaan santri baru ${Psb.tahun}, tingkat ${Psb.tingkat}. ${Psb.status().teks}. Buka website pendaftaran',
      excludeSemantics: true,
      child: InkWell(onTap: () => bukaTautan(context, Psb.web), child: s['bawaan'] == 'gelombang' ? _SlideGelombang(t: t, w: w, atas: atas) : s['bawaan'] == 'psb' ? _SlidePsb(t: t, w: w, atas: atas) : _SlideJadwal(t: t, w: w, atas: atas)),
    );
  }
  final link = '${s['link'] ?? ''}'.trim().startsWith('https://') ? '${s['link']}'.trim() : _tentangPsb(s) ? Psb.web : '';
  final teks = [s['kecil'], s['arab'], s['judul'], s['ket']].any(ada), polos = s['tipe'] == 'polos', pas = s['mode'] == 'pas' && s['tipe'] != 'foto';
  return InkWell(
    onTap: link.isEmpty ? null : () => bukaTautan(context, link),
    child: Stack(fit: StackFit.expand, children: [
      const ColoredBox(color: _hijauPsb),
      if (!polos && s['tipe'] != 'video') Padding(padding: EdgeInsets.only(top: pas ? atas : 0, bottom: pas ? 20 : 0), child: _GambarSlide(s, fit: pas ? BoxFit.contain : BoxFit.cover)),
      if (s['tipe'] == 'video') const Center(child: Icon(Icons.play_circle_outline, size: 54, color: Colors.white)),
      if (teks)
        Align(
          alignment: polos ? Alignment.center : Alignment.bottomLeft,
          child: Container(
            width: double.infinity,
            padding: polos ? EdgeInsets.fromLTRB(24, atas, 24, 26) : const EdgeInsets.fromLTRB(16, 44, 16, 36),
            decoration: polos ? null : const BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0x00101820), Color(0xDB101820)])),
            child: FittedBox(
              fit: BoxFit.scaleDown,
              alignment: polos ? Alignment.center : Alignment.bottomLeft,
              child: ConstrainedBox(
                constraints: BoxConstraints(maxWidth: w - 48),
                child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: polos ? CrossAxisAlignment.center : CrossAxisAlignment.start, children: [
                  if (ada(s['kecil'])) Text('${s['kecil']}', style: const TextStyle(fontSize: 13.5, color: Colors.white)),
                  if (ada(s['arab'])) Text('${s['arab']}', textDirection: TextDirection.rtl, textAlign: TextAlign.center, style: const TextStyle(fontFamily: 'LPMQ', fontSize: 22, height: 1.8, color: Colors.white)),
                  if (ada(s['judul'])) Text('${s['judul']}', textAlign: polos ? TextAlign.center : TextAlign.start, style: const TextStyle(fontSize: 19, height: 1.25, fontWeight: FontWeight.w700, color: Colors.white)),
                  if (ada(s['ket'])) Text('${s['ket']}', textAlign: polos ? TextAlign.center : TextAlign.start, style: const TextStyle(fontSize: 13.5, height: 1.35, color: Colors.white)),
                ]),
              ),
            ),
          ),
        ),
      SizedBox(height: tinggi),
    ]),
  );
}

/// Pratinjau diam di layar pengaturan: gambarnya sama dengan yang dilihat tamu, tidak bisa diketuk.
class PratinjauPoster extends StatelessWidget {
  const PratinjauPoster(this.s, {super.key});
  final Dok s;

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
        child: IgnorePointer(
          child: MediaQuery(
            data: MediaQuery.of(context).copyWith(textScaler: TextScaler.noScaling),
            child: LayoutBuilder(
              builder: (context, c) => ClipRRect(
                borderRadius: BorderRadius.circular(14),
                child: SizedBox(width: c.maxWidth, height: c.maxWidth * .47 + 20, child: Material(color: _hijauPsb, child: _satuPoster(context, s, const AlwaysStoppedAnimation(1), c.maxWidth, 0, () {}))),
              ),
            ),
          ),
        ),
      );
}

class PosterGeser extends StatefulWidget {
  const PosterGeser({super.key, required this.admin, required this.keProfil});
  final List<Dok> admin;
  final VoidCallback keProfil;

  @override
  State<PosterGeser> createState() => _PosterGeserState();
}

class _PosterGeserState extends State<PosterGeser> with SingleTickerProviderStateMixin {
  late final _t = AnimationController(vsync: this, duration: const Duration(seconds: 8))..addStatusListener(_habis);
  int i = 0;
  bool tekan = false;

  void _habis(AnimationStatus s) {
    if (s == AnimationStatus.completed && mounted && !MediaQuery.disableAnimationsOf(context)) _ke(i + 1);
  }

  void _ke(int n) {
    setState(() => i = n % daftarPosterTamu(widget.admin).length);
    _mulai();
  }

  void _mulai() {
    if (MediaQuery.disableAnimationsOf(context)) {
      _t.value = 1;
    } else if (TickerMode.valuesOf(context).enabled) {
      _t.forward(from: 0);
    }
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_t.value == 0 && !_t.isAnimating) _mulai();
  }

  @override
  void dispose() {
    _t.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => LayoutBuilder(builder: (context, c) {
        final l = daftarPosterTamu(widget.admin), w = c.maxWidth, atas = MediaQuery.paddingOf(context).top, m = i % l.length;
        return MediaQuery(
          // tulisan di gambar mengikuti lebar poster, seperti gambar biasa
          data: MediaQuery.of(context).copyWith(textScaler: TextScaler.noScaling),
          child: Listener(
            onPointerDown: (_) => _t.stop(),
            onPointerUp: (_) => _t.isAnimating || _t.isCompleted ? null : _t.forward(),
            onPointerCancel: (_) => _t.isAnimating || _t.isCompleted ? null : _t.forward(),
            child: GestureDetector(
              onHorizontalDragEnd: (d) => (d.primaryVelocity ?? 0).abs() > 120 ? _ke(m + ((d.primaryVelocity ?? 0) < 0 ? 1 : l.length - 1)) : null,
              child: SizedBox(
                key: const Key('poster-tamu'),
                height: atas + w * .47 + 20,
                child: Stack(fit: StackFit.expand, children: [
                  AnimatedSwitcher(
                    duration: MediaQuery.disableAnimationsOf(context) ? Duration.zero : const Duration(milliseconds: 900),
                    layoutBuilder: (kini, lama) => Stack(fit: StackFit.expand, children: [...lama, if (kini != null) kini]),
                    child: KeyedSubtree(key: ValueKey('${l[m]['id']}'), child: Material(color: _hijauPsb, child: _satuPoster(context, l[m], _t, w, atas, widget.keProfil))),
                  ),
                  if (l.length > 1)
                    Positioned(
                      left: 0,
                      right: 0,
                      bottom: 23,
                      child: Center(
                        child: Semantics(
                          label: 'Poster ${m + 1} dari ${l.length}',
                          child: Container(
                            height: 14,
                            padding: const EdgeInsets.symmetric(horizontal: 5),
                            decoration: BoxDecoration(color: const Color(0x80062824), borderRadius: BorderRadius.circular(9)),
                            child: Row(mainAxisSize: MainAxisSize.min, children: [
                              for (var k = 0; k < l.length; k++)
                                Container(
                                  width: k == m ? 24 : 6,
                                  height: 6,
                                  margin: const EdgeInsets.symmetric(horizontal: 4),
                                  clipBehavior: Clip.antiAlias,
                                  alignment: Alignment.centerLeft,
                                  decoration: BoxDecoration(color: const Color(0x99FFFFFF), borderRadius: BorderRadius.circular(9)),
                                  child: k != m
                                      ? null
                                      : AnimatedBuilder(
                                          animation: _t,
                                          builder: (_, __) => FractionallySizedBox(widthFactor: _t.value, child: const DecoratedBox(decoration: BoxDecoration(color: Color(0xFFFFC94D)), child: SizedBox.expand())),
                                        ),
                                ),
                            ]),
                          ),
                        ),
                      ),
                    ),
                ]),
              ),
            ),
          ),
        );
      });
}

class _GambarSlide extends StatefulWidget {
  const _GambarSlide(this.s, {required this.fit});
  final Dok s;
  final BoxFit fit;

  @override
  State<_GambarSlide> createState() => _GambarSlideState();
}

class _GambarSlideState extends State<_GambarSlide> {
  late final Future<Object?> f = ada(widget.s['fotoRef']) ? Data.satu('publikFoto', '${widget.s['fotoRef']}').then((d) => d?['foto']) : Future.value(widget.s['foto']);

  @override
  Widget build(BuildContext context) => FutureBuilder(future: f, builder: (_, x) => ada(x.data) ? gambarSimpan(x.data, fit: widget.fit, label: 'Poster pondok') : const SizedBox());
}

/// Gedung pondok dengan motto. Tulisannya di langit, tidak menutupi gedung.
class _Kenali extends StatelessWidget {
  const _Kenali({required this.t, required this.w, required this.atas});
  final Animation<double> t;
  final double w, atas;

  @override
  Widget build(BuildContext context) {
    const bayang = [Shadow(blurRadius: 9, color: Color(0x99081C3E))];
    final besar = TextStyle(fontSize: (w * .0505).clamp(17.0, 34.0), height: 1.2, fontWeight: FontWeight.w700, letterSpacing: -.1, color: Colors.white, shadows: bayang);
    final kecil = TextStyle(fontSize: (w * .0335).clamp(12.0, 22.0), height: 1.34, fontWeight: FontWeight.w700, color: const Color(0xFFFFEFC2), shadows: bayang);
    return Semantics(
      label: "Gedung Kampung Qur'an Al Muawanah. Mencetak Generasi Qur'ani yang Kokoh Imannya, Mulia Akhlaknya, Terampil dan Mandiri",
      excludeSemantics: true,
      child: Stack(fit: StackFit.expand, children: [
        AnimatedBuilder(
          animation: t,
          builder: (_, a) => Transform.scale(scale: 1.06 - .06 * Curves.easeOut.transform(t.value), child: a),
          child: Image.asset('assets/gedung.webp', fit: BoxFit.cover),
        ),
        const DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.center, colors: [Color(0x8C0C2C5C), Color(0x000C2C5C)]))),
        Positioned(
          left: 16,
          top: atas + w * .012,
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(children: [for (final (k, x) in const ['Mencetak ', 'Generasi ', "Qur'ani"].indexed) _Muncul(t: t, mulai: .3 + k * .3, dy: 6, anak: Text(x, style: besar))]),
            SizedBox(height: w * .011),
            _Muncul(t: t, mulai: 1.5, dy: 6, anak: Text('yang Kokoh Imannya, Mulia Akhlaknya,', style: kecil)),
            _Muncul(t: t, mulai: 2.1, dy: 6, anak: Text('Terampil dan Mandiri', style: kecil)),
          ]),
        ),
      ]),
    );
  }
}

class _Atap extends CustomPainter {
  const _Atap(this.u, this.atas);
  final double u, atas;
  @override
  void paint(Canvas c, Size s) {
    final h = atas + 5 * u;
    c.drawPath(
      Path()
        ..lineTo(s.width, 0)
        ..lineTo(s.width, h - 5 * u + 1)
        ..lineTo(0, h)
        ..close(),
      Paint()..shader = const LinearGradient(colors: [_hijauPsb, Color(0xFF0E8472), Color(0xFF0A6A5C)], stops: [0, .55, 1]).createShader(Rect.fromLTWH(0, 0, s.width, h)),
    );
  }

  @override
  bool shouldRepaint(_Atap l) => l.u != u || l.atas != atas;
}

const _anton = TextStyle(fontFamily: 'Anton', fontWeight: FontWeight.w400, height: 1.1);

Widget _judulPsb(String s, double u, double ukuran, List<Color> w) => ShaderMask(
      blendMode: BlendMode.srcIn,
      shaderCallback: (r) => LinearGradient(colors: w, stops: const [.28, .28, .52, .52, .74, .74], begin: Alignment.topLeft, end: Alignment.bottomRight).createShader(r),
      child: Text(s, style: _anton.copyWith(fontSize: ukuran * u, color: Colors.white)),
    );
const _wHijau = [Color(0xFF0A6A5C), Color(0xFF0E8472), Color(0xFF0E8472), Color(0xFF0B7364), Color(0xFF0B7364), Color(0xFF109080)];
const _wEmas = [Color(0xFFF59E0B), Color(0xFFFBB21F), Color(0xFFFBB21F), Color(0xFFF5A211), Color(0xFFF5A211), Color(0xFFFDBE3C)];
const _latarPsb = BoxDecoration(gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, stops: [.3, 1], colors: [Colors.white, Color(0xFFDDEBE8)]));

class _SlidePsb extends StatelessWidget {
  const _SlidePsb({required this.t, required this.w, required this.atas});
  final Animation<double> t;
  final double w, atas;

  @override
  Widget build(BuildContext context) {
    final u = w * .00836;
    return DecoratedBox(
      decoration: _latarPsb,
      child: Stack(clipBehavior: Clip.hardEdge, children: [
        Positioned.fill(child: CustomPaint(painter: _Atap(u, atas))),
        Positioned(right: 0, top: atas + .2 * u, width: 60.5 * u, child: _Muncul(t: t, mulai: 1.2, dy: 2.4 * u, anak: Image.asset('assets/psb-santri.webp', fit: BoxFit.fitWidth))),
        Positioned(
          left: 4.5 * u,
          top: atas + 11.2 * u,
          child: Transform(
            alignment: Alignment.bottomLeft,
            transform: Matrix4.rotationZ(-.105)..multiply(Matrix4.skewX(-.105)),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              _Muncul(t: t, mulai: .4, dx: -4 * u, anak: _judulPsb('PENERIMAAN', u, 11.4, _wHijau)),
              _Muncul(t: t, mulai: .8, dx: -4 * u, anak: _judulPsb('SANTRI BARU', u, 11.4, _wEmas)),
            ]),
          ),
        ),
        Positioned(left: 6 * u, top: atas + 36.4 * u, width: 15 * u, child: _Muncul(t: t, mulai: 2.6, dy: u, anak: Image.asset('assets/psb-kuas.webp', fit: BoxFit.fitWidth))),
        Positioned(
          left: -2 * u,
          right: -2 * u,
          top: atas + 43.5 * u,
          height: 20 * u,
          child: Transform.rotate(
            angle: -.0646,
            child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              Expanded(
                flex: 57,
                child: _Muncul(
                  t: t,
                  mulai: 1.8,
                  dx: -5 * u,
                  anak: Container(
                    padding: EdgeInsets.fromLTRB(6.5 * u, 1.4 * u, 0, 0),
                    decoration: const BoxDecoration(gradient: LinearGradient(colors: [Color(0xFFFDC02F), Color(0xFFF9AE14), Color(0xFFFCB926)], stops: [.4, .4, .7])),
                    child: Text('TINGKAT ${Psb.tingkat}', maxLines: 1, softWrap: false, overflow: TextOverflow.visible, style: _anton.copyWith(fontSize: 5.5 * u, color: _tuaPsb)),
                  ),
                ),
              ),
              Expanded(
                flex: 43,
                child: _Muncul(
                  t: t,
                  mulai: 2.1,
                  dx: 5 * u,
                  anak: Container(
                    padding: EdgeInsets.fromLTRB(6 * u, 1.4 * u, 0, 0),
                    decoration: const BoxDecoration(gradient: LinearGradient(colors: [_hijauPsb, Color(0xFF0C6256)], stops: [.45, .45])),
                    child: Text(Psb.tahun.replaceAll('/', '–'), maxLines: 1, softWrap: false, overflow: TextOverflow.visible, style: _anton.copyWith(fontSize: 5.5 * u, color: Colors.white)),
                  ),
                ),
              ),
            ]),
          ),
        ),
      ]),
    );
  }
}

/// Spanduk gelombang yang sedang dibuka: gedung pondok, dua santri, tulisan di bidang hijau (SlideGelombang di web).
class _SlideGelombang extends StatelessWidget {
  const _SlideGelombang({required this.t, required this.w, required this.atas});
  final Animation<double> t;
  final double w, atas;

  @override
  Widget build(BuildContext context) {
    final u = w * .00836, n = Psb.status().kini, kiri = 4.5 * u > 16 ? 4.5 * u : 16.0, kecil = 3.9 * u > 13 ? 3.9 * u : 13.0;
    Widget judul(String x, Color warna) => Text(x, maxLines: 1, softWrap: false, style: _anton.copyWith(fontSize: 10.4 * u, height: 1.16, color: warna));
    return Stack(clipBehavior: Clip.hardEdge, children: [
      Positioned.fill(child: Image.asset('assets/gedung.webp', fit: BoxFit.cover, alignment: const Alignment(.2, .4))),
      const Positioned.fill(
        child: DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(colors: [Color(0xFF07483F), Color(0xDB07483F), Color(0x1F07483F)], stops: [.3, .47, .78]))),
      ),
      Positioned(right: -3 * u, bottom: 0, width: 57 * u, child: _Muncul(t: t, mulai: .5, dy: 2 * u, anak: Image.asset('assets/psb-santri.webp', fit: BoxFit.fitWidth))),
      Positioned(
        left: kiri,
        top: atas + 6 * u,
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          _Muncul(t: t, mulai: .3, dx: -4 * u, anak: judul('GELOMBANG $n', const Color(0xFFFFC233))),
          _Muncul(t: t, mulai: .6, dx: -4 * u, anak: judul('SUDAH DIBUKA', Colors.white)),
        ]),
      ),
      Positioned(
        left: kiri,
        top: atas + 31.6 * u,
        child: _Muncul(t: t, mulai: 1, dy: 2 * u, anak: Text(Psb.spanduk[n] ?? '', style: TextStyle(fontSize: kecil, height: 1.3, fontWeight: FontWeight.w700, color: Colors.white))),
      ),
      Positioned(
        left: kiri,
        top: atas + 39 * u,
        child: _Muncul(
          t: t,
          mulai: 1.4,
          dy: 2 * u,
          anak: Container(
            padding: EdgeInsets.symmetric(horizontal: 4.4 * u, vertical: 2.1 * u),
            decoration: BoxDecoration(color: const Color(0xFFFFC233), borderRadius: BorderRadius.circular(99)),
            child: Text('Daftar sekarang', style: TextStyle(fontSize: kecil, height: 1.3, fontWeight: FontWeight.w700, color: _tuaPsb)),
          ),
        ),
      ),
    ]);
  }
}

class _SlideJadwal extends StatelessWidget {
  const _SlideJadwal({required this.t, required this.w, required this.atas});
  final Animation<double> t;
  final double w, atas;

  @override
  Widget build(BuildContext context) {
    final u = w * .00836, s = Psb.status();
    double huruf(double kecil, double x) => x * u > kecil ? x * u : kecil;
    return DecoratedBox(
      decoration: _latarPsb,
      child: Stack(clipBehavior: Clip.hardEdge, children: [
        Positioned.fill(
          top: atas + 18 * u,
          child: ShaderMask(
            blendMode: BlendMode.dstIn,
            shaderCallback: (r) => const LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0x00000000), Color(0xFF000000)], stops: [0, .6]).createShader(r),
            child: Image.asset('assets/gedung.webp', fit: BoxFit.cover, alignment: const Alignment(0, .64)),
          ),
        ),
        Positioned.fill(child: CustomPaint(painter: _Atap(u, atas))),
        Positioned(
          left: 4.5 * u,
          top: atas + 10.6 * u,
          child: _Muncul(t: t, mulai: .4, dx: -4 * u, anak: Transform(alignment: Alignment.bottomLeft, transform: Matrix4.rotationZ(-.105)..multiply(Matrix4.skewX(-.105)), child: _judulPsb('JADWAL PSB', u, 8.8, _wHijau))),
        ),
        Positioned(
          right: 5.5 * u,
          top: atas + 8.6 * u,
          child: _Muncul(
            t: t,
            mulai: .8,
            dx: 4 * u,
            anak: Transform.rotate(angle: -.105, child: Container(color: _hijauPsb, padding: EdgeInsets.symmetric(horizontal: 2.6 * u, vertical: 1.1 * u), child: Text(Psb.tahun, style: _anton.copyWith(fontSize: 5.4 * u, height: 1.2, color: Colors.white)))),
          ),
        ),
        Positioned(
          left: 4 * u,
          right: 4 * u,
          top: atas + 21.8 * u,
          child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            for (final g in Psb.gelombang) ...[
              if (g.n > 1) SizedBox(width: 2 * u),
              Expanded(
                child: _Muncul(
                  t: t,
                  mulai: 1.1 + (g.n - 1) * .38,
                  dy: 2.6 * u,
                  anak: Column(children: [
                    Container(
                      width: double.infinity,
                      constraints: BoxConstraints(minHeight: 18 * u),
                      padding: EdgeInsets.fromLTRB(.6 * u, 2 * u, .6 * u, u),
                      decoration: BoxDecoration(borderRadius: BorderRadius.circular(3 * u), gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: g.n == s.kini ? const [_hijauPsb, Color(0xFF0E8472)] : const [Color(0xFF0B5FA3), Color(0xFF0C93A8)])),
                      child: Column(children: [
                        Text('GELOMBANG ${g.n}', style: _anton.copyWith(fontSize: 4.3 * u, height: 1.2, color: Colors.white)),
                        SizedBox(height: u),
                        FittedBox(fit: BoxFit.scaleDown, child: Text('${g.t.$1}\n${g.t.$2}', textAlign: TextAlign.center, style: TextStyle(fontSize: huruf(12, 3.05), height: 1.35, fontWeight: FontWeight.w700, color: Colors.white))),
                      ]),
                    ),
                    if (g.n == s.kini)
                      Transform.translate(
                        offset: const Offset(0, -2),
                        child: FittedBox(
                          child: Container(
                            padding: EdgeInsets.symmetric(horizontal: 2.2 * u, vertical: .9 * u),
                            decoration: BoxDecoration(color: const Color(0xFFFDB825), borderRadius: BorderRadius.circular(20)),
                            child: Text('Sedang dibuka', style: TextStyle(fontSize: huruf(11.5, 2.85), height: 1.25, fontWeight: FontWeight.w700, color: _tuaPsb)),
                          ),
                        ),
                      ),
                  ]),
                ),
              ),
            ],
          ]),
        ),
        Positioned(
          right: 4 * u,
          bottom: 20 + 5 * u,
          child: _Muncul(
            t: t,
            mulai: 2.8,
            dy: 2 * u,
            anak: Container(
              padding: EdgeInsets.symmetric(horizontal: 4 * u, vertical: 1.5 * u),
              decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(30)),
              child: Text(s.teks, style: TextStyle(fontSize: huruf(13, 3.4), height: 1.35, fontWeight: FontWeight.w700, color: _tuaPsb)),
            ),
          ),
        ),
      ]),
    );
  }
}
