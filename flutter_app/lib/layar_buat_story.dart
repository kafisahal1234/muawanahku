// Membuat story (teks, stiker, coretan, filter, tandai santri) dan posting album Admin (src/story_edit.js, src/tandai.js).
import 'dart:convert';
import 'dart:math';
import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:flutter/foundation.dart' show listEquals;
import 'package:flutter/services.dart';
import 'package:image_picker/image_picker.dart';

import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'gaya.dart';
import 'jpeg.dart';
import 'kabar.dart';
import 'layar_bap.dart' show gambarSimpan;
import 'layar_info.dart' show ambilGambar;
import 'layar_profil.dart' show FotoAkun, KotakCari;
import 'layar_story_video.dart';
import 'material.dart';
import 'tema.dart';
import 'waktu.dart';

const maksTandai = 10, maksFotoAlbum = 10;

Future<void> buatStory(BuildContext context) async {
  // video perlu penyimpanan berkas pondok (Pengaturan paket Blaze di web)
  final asal = !KabarData.simpanBerkas
      ? 'foto'
      : await lembar<String>(context, 'Buat story', (c, _) => [
            BarisDaftar(judul: 'Foto', ikon: Icons.image_outlined, ketuk: () => Navigator.pop(c, 'foto')),
            BarisDaftar(key: const Key('story-video'), judul: 'Video dari galeri', ket: 'Bisa dipotong, paling lama $maksDetikStory detik', ikon: Icons.video_library_outlined, ketuk: () => Navigator.pop(c, 'galeri')),
            BarisDaftar(judul: 'Rekam video', ket: 'Paling lama $maksDetikStory detik', ikon: Icons.videocam_outlined, ketuk: () => Navigator.pop(c, 'rekam')),
          ]);
  if (asal == null || !context.mounted) return;
  if (asal != 'foto') return pilihVideoStory(context, asal == 'rekam' ? ImageSource.camera : ImageSource.gallery);
  final f = await ambilGambar(context, 'Foto untuk story');
  if (f != null && context.mounted) await buka<void>(context, LayarEditStory(foto: base64Decode(f.split('base64,').last)));
}

// ---------- filter ----------
typedef Filter = ({String nama, double r, double g, double b, double terang, double kontras, double jenuh});
const daftarFilter = <Filter>[
  (nama: 'Asli', r: 1, g: 1, b: 1, terang: 1, kontras: 1, jenuh: 1),
  (nama: 'Hangat', r: 1.07, g: 1.01, b: .9, terang: 1, kontras: 1.05, jenuh: 1.1),
  (nama: 'Sejuk', r: .93, g: 1, b: 1.09, terang: 1, kontras: 1.03, jenuh: 1),
  (nama: 'Cerah', r: 1, g: 1, b: 1, terang: 1.1, kontras: 1.08, jenuh: 1.15),
  (nama: 'Lembut', r: 1, g: 1, b: 1, terang: 1.05, kontras: .9, jenuh: .85),
  (nama: 'Kontras', r: 1, g: 1, b: 1, terang: 1, kontras: 1.22, jenuh: 1.1),
  (nama: 'Hitam putih', r: 1, g: 1, b: 1, terang: 1, kontras: 1.12, jenuh: 0),
];

ColorFilter _saring(Filter f) {
  const y = [.299, .587, .114];
  final k = [f.r * f.terang * f.kontras, f.g * f.terang * f.kontras, f.b * f.terang * f.kontras], geser = 128 * (1 - f.kontras);
  return ColorFilter.matrix([
    for (var i = 0; i < 3; i++) ...[for (var j = 0; j < 3; j++) (y[j] * (1 - f.jenuh) + (i == j ? f.jenuh : 0)) * k[j], 0, geser],
    0, 0, 0, 1, 0, //
  ]);
}

// ---------- lapisan ----------
const _palet = [0xFFFFFFFF, 0xFF111111, 0xFFF6C445, 0xFFFF8A3D, 0xFFE8453C, 0xFFF06BA3, 0xFFA65BF0, 0xFF3B82F6, 0xFF22B5C9, 0xFF22B573, 0xFF0B5D3B, 0xFF8B5E3C];
const _huruf = [('Modern', 'Inter', FontWeight.w700), ('Tegas', 'PosterJudul', FontWeight.w900), ('Klasik', 'serif', FontWeight.w700), ('Mesin ketik', 'monospace', FontWeight.w700), ('Neon', 'Inter', FontWeight.w700)];
const _gaya = <String, (int, int)>{
  'hijau': (0xFF0B5D3B, 0xFFFFFFFF), 'emas': (0xFFF2B12B, 0xFF3B2A00), 'putih': (0xFFFFFFFF, 0xFF0B5D3B), 'gelap': (0x8C000000, 0xFFFFFFFF), 'logo': (0xFFFFFFFF, 0xFF0B5D3B), //
  'ungu': (0xFFFFFFFF, 0xFF8A3AB9), 'biru': (0xFFFFFFFF, 0xFF2563EB), 'merah': (0xFFE8453C, 0xFFFFFFFF), 'tosca': (0xFF0E9F9A, 0xFFFFFFFF),
};
const _putar = ['hijau', 'emas', 'putih', 'gelap', 'tosca', 'merah'];
const _emoji = ['🤲', '📖', '🕌', '🌙', '⭐', '✨', '❤️', '💚', '👍', '👏', '🙏', '😊', '🥰', '😂', '🎉', '🏆', '🥇', '💯', '🔥', '🌿', '🌸', '☀️', '🌧️', '📚', '✍️', '🎓', '⚽', '🍽️', '🧕', '🕋', '📿', '💪'];
const _ucapan = ['Barakallah', 'MasyaAllah', 'Alhamdulillah', 'Aamiin', 'Bismillah', 'Subhanallah', 'Allahu Akbar', 'Astaghfirullah', 'Insya Allah', 'Jazakallah khairan', 'Syukron', 'Ahlan wa sahlan', 'Barakallahu fiik', 'Semangat hafalan!', 'Selamat milad', 'Selamat & sukses', "Lulus tasmi'", 'Khatam!', "Jum'at Mubarak", 'Ramadhan Kareem', 'Eid Mubarak'];

class Lapis {
  Lapis.teks(this.isi) : stiker = false, gaya = '';
  Lapis.stiker(this.isi, this.gaya) : stiker = true, uk = gaya == 'emoji' ? .14 : .055, y = .5;
  final bool stiker;
  String isi, gaya;
  int warna = 0xFFFFFFFF, huruf = 0;
  bool latar = false;
  TextAlign rata = TextAlign.center;
  double uk = .075, x = .5, y = .4, putar = 0;
}

/// Coretan pena: jenis 0 pena, 1 stabilo, 2 neon; titik dalam pecahan ukuran foto.
class Coretan {
  Coretan(this.jenis, this.warna, this.tebal);
  final int jenis, warna;
  final double tebal;
  final titik = <Offset>[];
}

class LukisStory extends CustomPainter {
  LukisStory({required this.foto, required this.filter, required this.coret, required this.lapis, this.logo, required this.versi});
  final ui.Image foto;
  final Filter filter;
  final List<Coretan> coret;
  final List<Lapis> lapis;
  final ui.Image? logo;
  final int versi;

  @override
  bool shouldRepaint(LukisStory o) => o.versi != versi || o.foto != foto || o.filter != filter;

  static TextPainter _teks(Lapis o, double w, {Color? warna, List<Shadow>? bayang}) {
    final (_, keluarga, tebal) = o.stiker ? const ('', 'Inter', FontWeight.w800) : _huruf[o.huruf];
    return TextPainter(
      text: TextSpan(text: !o.stiker && o.huruf == 1 ? o.isi.toUpperCase() : o.isi, style: TextStyle(fontFamily: keluarga, fontWeight: tebal, fontSize: o.uk * w, height: 1.25, color: warna, shadows: bayang)),
      textAlign: o.stiker ? TextAlign.center : o.rata,
      textDirection: TextDirection.ltr,
    )..layout(maxWidth: w * 1.6);
  }

  /// Ukuran lapisan pada foto selebar [w], termasuk kotaknya.
  static Size ukuran(Lapis o, double w) {
    final t = _teks(o, w), f = o.uk * w, u = Size(t.width + f * 1.1 + (o.gaya == 'logo' ? f * 1.6 : 0), t.height + f * .64);
    t.dispose();
    return u;
  }

  void _lapis(Canvas c, Size s, Lapis o) {
    final f = o.uk * s.width, u = ukuran(o, s.width), kotak = Rect.fromCenter(center: Offset.zero, width: u.width, height: u.height), rr = RRect.fromRectAndRadius(kotak, Radius.circular(min(u.height / 2, f * .7)));
    c.save();
    c.translate(o.x * s.width, o.y * s.height);
    c.rotate(o.putar);
    var geser = 0.0;
    late final TextPainter t;
    if (o.stiker) {
      final g = _gaya[o.gaya];
      if (g != null) {
        c.drawRRect(rr.shift(Offset(0, f * .06)), Paint()
          ..color = const Color(0x40000000)
          ..maskFilter = MaskFilter.blur(BlurStyle.normal, f * .15));
        c.drawRRect(rr, Paint()..color = Color(g.$1));
      }
      if (o.gaya == 'logo' && logo != null) {
        final l = f * 1.3, k = min(l / logo!.width, l / logo!.height);
        c.drawImageRect(logo!, Rect.fromLTWH(0, 0, logo!.width.toDouble(), logo!.height.toDouble()), Rect.fromCenter(center: Offset(kotak.left + f * .55 + l / 2, 0), width: logo!.width * k, height: logo!.height * k), Paint()..filterQuality = FilterQuality.medium);
        geser = f * .8;
      }
      t = _teks(o, s.width, warna: Color(g?.$2 ?? 0xFF000000));
    } else {
      final putih = o.warna == 0xFFFFFFFF, neon = o.huruf == 4 && !o.latar;
      if (o.latar) c.drawRRect(rr, Paint()..color = Color(putih ? 0x8C000000 : 0xFFFFFFFF));
      t = _teks(o, s.width, warna: Color(neon ? 0xFFFFFFFF : o.warna), bayang: [
        if (neon) ...[Shadow(color: Color(o.warna), blurRadius: f * .55), Shadow(color: Color(o.warna), blurRadius: f * .2)] else if (!o.latar) Shadow(color: const Color(0x73000000), blurRadius: f * .18),
      ]);
    }
    t.paint(c, Offset(-t.width / 2 + geser, -t.height / 2));
    t.dispose();
    c.restore();
  }

  void _coret(Canvas c, Size s, Coretan k) {
    if (k.titik.isEmpty) return;
    final j = Path()..moveTo(k.titik.first.dx * s.width, k.titik.first.dy * s.height);
    for (final t in k.titik) {
      j.lineTo(t.dx * s.width + .1, t.dy * s.height);
    }
    final w = k.tebal * s.width;
    void garis(double lebar, Color warna, {double kabur = 0, StrokeCap ujung = StrokeCap.round}) => c.drawPath(
        j,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = lebar
          ..strokeCap = ujung
          ..strokeJoin = StrokeJoin.round
          ..color = warna
          ..maskFilter = kabur > 0 ? MaskFilter.blur(BlurStyle.normal, kabur) : null);
    switch (k.jenis) {
      case 1:
        garis(w * 2.4, Color(k.warna).withAlpha(115), ujung: StrokeCap.butt);
      case 2:
        garis(w * 1.6, Color(k.warna), kabur: w);
        garis(w * 1.1, Color(k.warna));
        garis(w * .45, Colors.white);
      default:
        garis(w, Color(k.warna));
    }
  }

  @override
  void paint(Canvas c, Size s) {
    c.drawImageRect(foto, Rect.fromLTWH(0, 0, foto.width.toDouble(), foto.height.toDouble()), Offset.zero & s, Paint()
      ..filterQuality = FilterQuality.medium
      ..colorFilter = filter.nama == 'Asli' ? null : _saring(filter));
    for (final k in coret) {
      _coret(c, s, k);
    }
    for (final o in lapis) {
      _lapis(c, s, o);
    }
  }
}

class LayarEditStory extends StatefulWidget {
  const LayarEditStory({super.key, required this.foto});
  final Uint8List foto;

  @override
  State<LayarEditStory> createState() => _LayarEditStoryState();
}

class _LayarEditStoryState extends State<LayarEditStory> {
  final lapis = <Lapis>[], coret = <Coretan>[], tandai = <String>[];
  final _kanvas = GlobalKey();
  ui.Image? foto, logo;
  int filter = 0, versi = 0, jenisPena = 0, warnaPena = 0xFFFFFFFF;
  double tebalPena = .012;
  bool menggambar = false, menyeret = false, diSampah = false;
  String sibuk = '';
  Lapis? pilih;
  ({double uk, double putar, double x, double y, Offset fokus})? _awal;

  @override
  void initState() {
    super.initState();
    Toko.i.siapkan(const ['santriEdit', 'halaqahEdit', 'asramaEdit', 'staffEdit']).catchError((Object e) => debugPrint('story: $e'));
    KabarData.muat().catchError((Object e) => debugPrint('story: $e'));
    _buka(widget.foto);
    rootBundle.load('assets/logo.png').then((b) async {
      final g = (await (await ui.instantiateImageCodec(b.buffer.asUint8List())).getNextFrame()).image;
      if (mounted) setState(() => logo = g);
    }).catchError((Object e) => debugPrint('logo: $e'));
  }

  Future<void> _buka(Uint8List b) async {
    try {
      final g = (await (await ui.instantiateImageCodec(b)).getNextFrame()).image;
      if (mounted) setState(() => foto = g);
    } catch (e) {
      debugPrint('story: $e');
      if (!mounted) return;
      pesan(context, 'Foto tidak bisa dibaca.');
      Navigator.pop(context);
    }
  }

  void _ubah(VoidCallback f) => setState(() {
        f();
        versi++;
      });

  Size get _ukuran => (_kanvas.currentContext!.findRenderObject()! as RenderBox).size;

  Lapis? _kena(Offset p) {
    final s = _ukuran;
    for (final o in lapis.reversed) {
      final d = p - Offset(o.x * s.width, o.y * s.height), k = Offset(d.dx * cos(-o.putar) - d.dy * sin(-o.putar), d.dx * sin(-o.putar) + d.dy * cos(-o.putar)), u = LukisStory.ukuran(o, s.width);
      if (k.dx.abs() <= max(24, u.width / 2) && k.dy.abs() <= max(24, u.height / 2)) return o;
    }
    return null;
  }

  void _mulai(ScaleStartDetails e) {
    if (menggambar) {
      final s = _ukuran;
      return _ubah(() => coret.add(Coretan(jenisPena, warnaPena, tebalPena)..titik.add(Offset(e.localFocalPoint.dx / s.width, e.localFocalPoint.dy / s.height))));
    }
    final o = _kena(e.localFocalPoint);
    if (o != null) _ubah(() => pilih = o);
    final p = pilih;
    _awal = p == null ? null : (uk: p.uk, putar: p.putar, x: p.x, y: p.y, fokus: e.localFocalPoint);
  }

  void _gerak(ScaleUpdateDetails e) {
    final s = _ukuran;
    if (menggambar) {
      if (coret.isNotEmpty) _ubah(() => coret.last.titik.add(Offset(e.localFocalPoint.dx / s.width, e.localFocalPoint.dy / s.height)));
      return;
    }
    final a = _awal, o = pilih;
    if (a == null || o == null) return;
    _ubah(() {
      o.x = (a.x + (e.localFocalPoint.dx - a.fokus.dx) / s.width).clamp(0, 1);
      o.y = (a.y + (e.localFocalPoint.dy - a.fokus.dy) / s.height).clamp(0, 1);
      if (e.pointerCount > 1) {
        o.uk = (a.uk * e.scale).clamp(.02, .45);
        o.putar = a.putar + e.rotation;
      }
      menyeret = true;
      diSampah = e.pointerCount == 1 && e.localFocalPoint.dy > s.height * .9 && (e.localFocalPoint.dx - s.width / 2).abs() < 70;
    });
  }

  void _selesai(ScaleEndDetails e) {
    if (menggambar) return;
    final buang = diSampah;
    _ubah(() {
      if (buang) {
        HapticFeedback.mediumImpact();
        lapis.remove(pilih);
        pilih = null;
      }
      menyeret = diSampah = false;
      _awal = null;
    });
  }

  void _ketuk(TapUpDetails e) {
    if (menggambar) return;
    final o = _kena(e.localPosition);
    if (o == null) return _ubah(() => pilih = null);
    if (pilih != o) return _ubah(() => pilih = o);
    if (!o.stiker) {
      _tulis(o);
    } else if (_putar.contains(o.gaya)) {
      _ubah(() => o.gaya = _putar[(_putar.indexOf(o.gaya) + 1) % _putar.length]);
    }
  }

  Future<void> _tulis([Lapis? lama]) async {
    final o = lama ?? Lapis.teks('');
    final c = TextEditingController(text: o.isi);
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      backgroundColor: const Color(0xFF17231C),
      builder: (context) => StatefulBuilder(
        builder: (context, set) => Padding(
          padding: EdgeInsets.fromLTRB(14, 14, 14, 14 + MediaQuery.viewInsetsOf(context).bottom),
          child: SingleChildScrollView(
            child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              Row(children: [
                IconButton(
                  tooltip: 'Rata teks',
                  onPressed: () => set(() => o.rata = switch (o.rata) { TextAlign.center => TextAlign.left, TextAlign.left => TextAlign.right, _ => TextAlign.center }),
                  icon: Icon(switch (o.rata) { TextAlign.left => Icons.format_align_left, TextAlign.right => Icons.format_align_right, _ => Icons.format_align_center }, color: Colors.white),
                ),
                IconButton(tooltip: 'Latar teks', onPressed: () => set(() => o.latar = !o.latar), icon: Icon(o.latar ? Icons.font_download : Icons.font_download_outlined, color: Colors.white)),
                const Spacer(),
                FilledButton(key: const Key('teks-selesai'), onPressed: () => Navigator.pop(context), child: const Text('Selesai')),
              ]),
              TextField(
                key: const Key('teks-story'),
                controller: c,
                autofocus: true,
                maxLength: 120,
                minLines: 2,
                maxLines: 4,
                textAlign: o.rata,
                cursorColor: Colors.white,
                style: TextStyle(fontFamily: _huruf[o.huruf].$2, fontWeight: _huruf[o.huruf].$3, fontSize: 24, color: Color(o.warna == 0xFF111111 ? 0xFFFFFFFF : o.warna)),
                decoration: const InputDecoration(hintText: 'Ketik di sini…', hintStyle: TextStyle(color: Color(0x99FFFFFF)), border: InputBorder.none, filled: false, counterStyle: TextStyle(color: Color(0x99FFFFFF))),
              ),
              SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: Row(children: [
                  for (final (i, h) in _huruf.indexed)
                    Padding(
                      padding: const EdgeInsets.only(right: 8),
                      child: ChoiceChip(label: Text(h.$1, style: TextStyle(fontFamily: h.$2)), selected: o.huruf == i, onSelected: (_) => set(() => o.huruf = i)),
                    ),
                ]),
              ),
              const SizedBox(height: 8),
              _warna(o.warna, (w) => set(() => o.warna = w)),
            ]),
          ),
        ),
      ),
    );
    final t = c.text.trim();
    if (!mounted) return;
    _ubah(() {
      o.isi = t;
      if (t.isEmpty) {
        lapis.remove(o);
        pilih = null;
      } else {
        if (lama == null) lapis.add(o);
        pilih = o;
      }
    });
  }

  Widget _warna(int nilai, void Function(int) pilih) => SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: Row(children: [
          for (final (i, w) in _palet.indexed)
            Semantics(
              button: true,
              selected: nilai == w,
              label: 'Warna ${i + 1}',
              child: InkWell(
                customBorder: const CircleBorder(),
                onTap: () => pilih(w),
                child: SizedBox(
                  width: 44,
                  height: 48,
                  child: Center(child: Container(width: nilai == w ? 34 : 28, height: nilai == w ? 34 : 28, decoration: BoxDecoration(color: Color(w), shape: BoxShape.circle, border: Border.all(color: Colors.white, width: nilai == w ? 3 : 1.5)))),
                ),
              ),
            ),
        ]),
      );

  Future<void> _stiker() async {
    var q = '';
    final hari = DateTime.parse('${L.today()}T00:00:00Z');
    final info = [('📍 Kampung Qur\'an Al Muawanah', 'ungu'), ("Kampung Qur'an Al Muawanah", 'logo'), ('#MuawanahQu', 'biru'), ('@muawanah.official', 'ungu'), (L.namaHari[L.hariDari(L.today())], 'gelap'), (fmtHijriah(hari), 'gelap'), (fmtMasehi(hari), 'gelap'), (L.fmtJam(L.kini()), 'gelap')];
    final s = await lembar<Lapis>(context, 'Stiker', (c, set) {
      final k = q.trim().toLowerCase();
      Widget kelompok(String judul, List<(String, String)> isi) {
        final l = [for (final x in isi) if (k.isEmpty || x.$1.toLowerCase().contains(k)) x];
        return l.isEmpty
            ? const SizedBox()
            : Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Padding(padding: const EdgeInsets.only(top: 12, bottom: 8), child: Text(judul, style: const TextStyle(fontWeight: FontWeight.w700))),
                Wrap(spacing: 8, runSpacing: 8, children: [
                  for (final (t, g) in l)
                    InkWell(
                      key: Key('stiker-$t'),
                      borderRadius: BorderRadius.circular(22),
                      onTap: () => Navigator.pop(c, Lapis.stiker(t, g)),
                      child: g == 'emoji'
                          ? SizedBox(width: 48, height: 48, child: Center(child: Text(t, textScaler: TextScaler.noScaling, style: const TextStyle(fontSize: 28))))
                          : Container(
                              constraints: const BoxConstraints(minHeight: 44),
                              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                              decoration: BoxDecoration(color: Color(_gaya[g]!.$1), borderRadius: BorderRadius.circular(22), border: Border.all(color: Warna.rel)),
                              child: Text(t, style: TextStyle(fontWeight: FontWeight.w700, color: Color(_gaya[g]!.$2))),
                            ),
                    ),
                ]),
              ]);
      }

      return [
        KotakCari(petunjuk: 'Cari stiker', ubah: (v) => set(() => q = v)),
        kelompok('Ucapan', [for (final (i, t) in _ucapan.indexed) (t, _putar[i % 4])]),
        kelompok('Info', info),
        kelompok('Emoji', [for (final e in _emoji) (e, 'emoji')]),
      ];
    });
    if (s != null && mounted) {
      _ubah(() {
        lapis.add(s);
        pilih = s;
      });
    }
  }

  Future<void> _kirim(String untuk) async {
    if (sibuk.isNotEmpty || foto == null) return;
    final tolak = KabarData.tolakKasar([for (final o in lapis) o.isi].join(' '));
    if (tolak != null) return pesan(context, tolak);
    setState(() => sibuk = untuk);
    var ok = false;
    try {
      final g = foto!, k = min(1.0, 1080 / max(g.width, g.height)), s = Size((g.width * k).roundToDouble(), (g.height * k).roundToDouble()), r = ui.PictureRecorder();
      LukisStory(foto: g, filter: daftarFilter[filter], coret: coret, lapis: lapis, logo: logo, versi: 0).paint(Canvas(r), s);
      final h = await r.endRecording().toImage(s.width.round(), s.height.round()), b = await jpegDari(h, mutu: 86);
      h.dispose();
      final teks = [for (final o in lapis) if (o.gaya != 'emoji') o.isi].join(' · ');
      await KabarData.bagikanStory('data:image/jpeg;base64,${base64Encode(b)}', teks, untuk, tandai);
      ok = true;
    } catch (e) {
      debugPrint('kirim story: $e');
    }
    if (!mounted) return;
    setState(() => sibuk = '');
    pesan(context, ok ? (untuk == 'staf' ? 'Story dibagikan untuk ustadz' : 'Story dibagikan') : 'Story belum terkirim. Periksa internet, lalu coba lagi.');
    if (ok) Navigator.pop(context);
  }

  Future<void> _batal() async {
    if ((lapis.isEmpty && coret.isEmpty) || await tanya(context, 'Buang story ini?', 'Teks, stiker, dan coretan yang sudah dibuat akan hilang.', 'Buang')) {
      if (mounted) Navigator.pop(context);
    }
  }

  Widget _alat(String t, IconData i, VoidCallback f, {bool aktif = false, String? kunci, int n = 0}) => Padding(
        padding: const EdgeInsets.only(bottom: 6),
        child: IconButton(
          key: kunci == null ? null : Key(kunci),
          tooltip: t,
          style: IconButton.styleFrom(backgroundColor: aktif ? WarnaDasar.hijau : const Color(0x73000000), fixedSize: const Size(48, 48)),
          onPressed: f,
          icon: Badge(isLabelVisible: n > 0, label: Text('$n'), child: Icon(i, color: Colors.white, size: 24)),
        ),
      );

  Widget _geser(double nilai, double dari, double ke, String label, void Function(double) f) => RotatedBox(
        quarterTurns: 3,
        child: SizedBox(width: 190, child: Slider(value: nilai.clamp(dari, ke), min: dari, max: ke, activeColor: Colors.white, inactiveColor: const Color(0x66FFFFFF), semanticFormatterCallback: (_) => label, onChanged: f)),
      );

  @override
  Widget build(BuildContext context) {
    final g = foto, privat = KabarData.privat(KabarData.saya), p = pilih;
    Widget kirim(String t, String untuk, IconData i) => Expanded(
          child: FilledButton.icon(
            key: Key('kirim-$untuk'),
            style: FilledButton.styleFrom(backgroundColor: untuk == 'semua' ? Colors.white : const Color(0xFF24382D), foregroundColor: untuk == 'semua' ? WarnaDasar.hijau : Colors.white, minimumSize: const Size.fromHeight(52), padding: const EdgeInsets.symmetric(horizontal: 8)),
            onPressed: sibuk.isEmpty && g != null ? () => _kirim(untuk) : null,
            icon: Icon(i, size: 19),
            label: Text(sibuk == untuk ? 'Mengirim…' : t, textAlign: TextAlign.center, maxLines: 2),
          ),
        );
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (jadi, _) => jadi ? null : _batal(),
      child: Scaffold(
        backgroundColor: const Color(0xFF0C130F),
        body: SafeArea(
          child: Column(children: [
            Expanded(
              child: Stack(fit: StackFit.expand, children: [
                if (g == null)
                  const Center(child: CircularProgressIndicator(color: Colors.white))
                else
                  Center(
                    child: AspectRatio(
                      aspectRatio: g.width / g.height,
                      child: GestureDetector(
                        key: const Key('kanvas-story'),
                        onScaleStart: _mulai,
                        onScaleUpdate: _gerak,
                        onScaleEnd: _selesai,
                        onTapUp: _ketuk,
                        child: ClipRRect(borderRadius: BorderRadius.circular(16), child: CustomPaint(key: _kanvas, painter: LukisStory(foto: g, filter: daftarFilter[filter], coret: coret, lapis: lapis, logo: logo, versi: versi))),
                      ),
                    ),
                  ),
                if (menggambar) ...[
                  Positioned(
                    left: 8,
                    right: 8,
                    top: 8,
                    child: Row(children: [
                      _alat('Urungkan', Icons.undo, () => coret.isEmpty ? null : _ubah(coret.removeLast)),
                      const SizedBox(width: 8),
                      Expanded(
                        child: SingleChildScrollView(
                          scrollDirection: Axis.horizontal,
                          child: Row(children: [
                            for (final (i, t) in const ['Pena', 'Stabilo', 'Neon'].indexed) Padding(padding: const EdgeInsets.only(right: 6), child: ChoiceChip(label: Text(t), selected: jenisPena == i, onSelected: (_) => setState(() => jenisPena = i))),
                          ]),
                        ),
                      ),
                      FilledButton(key: const Key('pena-selesai'), onPressed: () => setState(() => menggambar = false), child: const Text('Selesai')),
                    ]),
                  ),
                  Positioned(left: 0, top: 90, child: _geser(tebalPena, .004, .04, 'Tebal pena', (v) => setState(() => tebalPena = v))),
                  Positioned(left: 8, right: 8, bottom: 8, child: Center(child: _warna(warnaPena, (w) => setState(() => warnaPena = w)))),
                ] else if (!menyeret) ...[
                  Positioned(left: 8, top: 8, child: _alat('Tutup', Icons.close, _batal, kunci: 'tutup-edit')),
                  Positioned(
                    right: 8,
                    top: 8,
                    child: Column(children: [
                      _alat('Tambah teks', Icons.text_fields, _tulis, kunci: 'alat-teks'),
                      _alat('Stiker', Icons.emoji_emotions_outlined, _stiker, kunci: 'alat-stiker'),
                      _alat('Gambar', Icons.draw_outlined, () => _ubah(() {
                            pilih = null;
                            menggambar = true;
                          }), kunci: 'alat-pena'),
                      _alat('Filter: ${daftarFilter[filter].nama}', Icons.auto_awesome, () => setState(() => filter = (filter + 1) % daftarFilter.length), aktif: filter > 0, kunci: 'alat-filter'),
                      _alat('Tandai santri', Icons.person_add_alt, () async {
                        final l = await buka<List<String>>(context, LayarTandai(awal: [...tandai]));
                        if (l != null && mounted) {
                          setState(() => tandai
                            ..clear()
                            ..addAll(l));
                        }
                      }, aktif: tandai.isNotEmpty, n: tandai.length, kunci: 'alat-tandai'),
                      _alat('Ganti foto', Icons.photo_camera_outlined, () async {
                        final f = await ambilGambar(context, 'Foto untuk story');
                        if (f != null) await _buka(base64Decode(f.split('base64,').last));
                      }),
                    ]),
                  ),
                  if (p != null) Positioned(left: 0, top: 90, child: _geser(p.uk, .02, .45, 'Ukuran', (v) => _ubah(() => p.uk = v))),
                  if (filter > 0 || tandai.isNotEmpty)
                    Positioned(
                      left: 12,
                      right: 70,
                      bottom: 10,
                      child: Text([if (filter > 0) daftarFilter[filter].nama, if (tandai.isNotEmpty) ringkasTandai(tandai)].join(' · '), style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w600, shadows: [Shadow(blurRadius: 6)])),
                    ),
                ] else
                  Positioned(
                    left: 0,
                    right: 0,
                    bottom: 14,
                    child: IgnorePointer(child: Center(child: CircleAvatar(radius: diSampah ? 32 : 26, backgroundColor: diSampah ? WarnaDasar.merah : const Color(0x99000000), child: const Icon(Icons.delete_outline, color: Colors.white)))),
                  ),
              ]),
            ),
            if (!menggambar)
              Padding(
                padding: const EdgeInsets.fromLTRB(12, 10, 12, 10),
                child: Column(children: [
                  if (privat) const Padding(padding: EdgeInsets.only(bottom: 8), child: Text('Akun Anda disembunyikan dari wali, jadi story hanya untuk ustadz.', textAlign: TextAlign.center, style: TextStyle(color: Colors.white, fontSize: 13))),
                  Row(children: [
                    if (!privat) ...[kirim('Bagikan ke semua', 'semua', Icons.groups_outlined), const SizedBox(width: 10)],
                    kirim('Hanya ustadz', 'staf', Icons.lock_outline),
                  ]),
                ]),
              ),
          ]),
        ),
      ),
    );
  }
}

// ---------- tandai santri ----------
String ringkasTandai(List<String> ids) {
  final n = [for (final id in ids) if (L.santri(id) case final Dok s) ada(s['panggilan']) ? '${s['panggilan']}' : '${s['nama']}'.split(' ').first];
  return n.length > 2 ? '${n.take(2).join(', ')} +${n.length - 2}' : n.join(', ');
}

class LayarTandai extends StatefulWidget {
  const LayarTandai({super.key, required this.awal});
  final List<String> awal;

  @override
  State<LayarTandai> createState() => _LayarTandaiState();
}

class _LayarTandaiState extends State<LayarTandai> {
  late final pilih = widget.awal;
  String q = '';

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Tandai santri',
        kol: const ['santriEdit', 'halaqahEdit', 'asramaEdit', 'staffEdit'],
        sub: () => pilih.isEmpty ? 'Santri yang ada di foto, paling banyak $maksTandai' : '${pilih.length} santri ditandai, walinya mendapat kabar',
        aksi: () => TombolUtama(key: const Key('tandai-selesai'), teks: 'Selesai', ketuk: () async => Navigator.pop(context, pilih)),
        isi: (context) {
          final saya = Data.aktif!.id, as = L.asramaDari(saya)?['id'], hq = L.halaqahDari(saya)?['id'], k = q.trim().toLowerCase();
          bool asuh(Dok s) => (as != null && s['asrama'] == as) || (hq != null && s['halaqah'] == hq);
          int urut(Dok s) => pilih.contains(s['id']) ? 0 : asuh(s) ? 1 : 2;
          final l = [for (final (i, s) in L.daftarSantri.indexed) if (k.isEmpty || '${s['nama']} ${s['panggilan'] ?? ''} ${s['kelas']}'.toLowerCase().contains(k)) (i, s)]..sort((a, b) => urut(a.$2) != urut(b.$2) ? urut(a.$2) - urut(b.$2) : a.$1 - b.$1);
          return [
            KotakCari(petunjuk: 'Cari nama santri', ubah: (v) => setState(() => q = v)),
            Kartu(anak: [
              for (final (_, s) in l.take(80))
                BarisDaftar(
                  key: Key('tandai-${s['id']}'),
                  depan: FotoAkun(id: 's_${s['id']}', nama: '${s['nama']}', ukuran: 38),
                  judul: '${s['nama']}',
                  ket: 'Kelas ${s['kelas']}${asuh(s) ? ', asuhan Anda' : ''}',
                  kanan: Icon(pilih.contains(s['id']) ? Icons.check_circle : Icons.circle_outlined, color: pilih.contains(s['id']) ? Warna.selesai : Warna.rel),
                  ketuk: () => setState(() {
                    if (!pilih.remove('${s['id']}')) {
                      if (pilih.length < maksTandai) {
                        pilih.add('${s['id']}');
                      } else {
                        pesan(context, 'Paling banyak $maksTandai santri.');
                      }
                    }
                  }),
                ),
            ]),
            if (l.length > 80) const Catatan('Ketik nama untuk mencari santri lainnya.'),
          ];
        },
      );
}

// ---------- posting album (Admin) ----------
class LayarAlbumBaru extends StatefulWidget {
  const LayarAlbumBaru({super.key, this.awal = const []});
  final List<String> awal;

  @override
  State<LayarAlbumBaru> createState() => _LayarAlbumBaruState();
}

class _LayarAlbumBaruState extends State<LayarAlbumBaru> {
  late final foto = [...widget.awal];
  final tandai = <String>[];
  String teks = '';
  bool memuat = false;

  Future<void> _tambah() async {
    try {
      final l = await ImagePicker().pickMultiImage(maxWidth: 1080, maxHeight: 1350, imageQuality: 78);
      if (l.isEmpty || !mounted) return;
      setState(() => memuat = true);
      for (final f in l.take(maksFotoAlbum - foto.length)) {
        final h = await fotoUntukSimpan(await f.readAsBytes());
        if (!mounted) return;
        setState(() => foto.add(h));
      }
    } catch (e) {
      debugPrint('album: $e');
      if (mounted) pesan(context, 'Foto tidak bisa dibaca.');
    }
    if (mounted) setState(() => memuat = false);
  }

  Future<void> _kirim() async {
    if (foto.isEmpty) return pesan(context, 'Pilih fotonya dulu.');
    if (await simpan(context, () => KabarData.bagikanAlbum(foto, teks, tandai), 'Posting tampil di Kabar') && mounted) Navigator.pop(context);
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Posting foto',
        kol: const ['santriEdit', 'halaqahEdit', 'asramaEdit', 'staffEdit'],
        aksi: () => KabarData.admin ? TombolUtama(key: const Key('kirim-album'), teks: 'Bagikan ke Kabar', ikon: Icons.send_outlined, ketuk: _kirim) : null,
        isi: (context) => !KabarData.admin
            ? const [Keadaan('Posting kabar hanya bisa dibuat oleh Admin.', ikon: Icons.lock_outline)]
            : [
                Kartu(anak: [
                  if (foto.isNotEmpty)
                    SizedBox(
                      height: 210,
                      child: ListView.separated(
                        scrollDirection: Axis.horizontal,
                        itemCount: foto.length,
                        separatorBuilder: (_, __) => const SizedBox(width: 10),
                        itemBuilder: (context, i) => Stack(children: [
                          ClipRRect(borderRadius: BorderRadius.circular(14), child: SizedBox(width: 168, height: 210, child: gambarSimpan(foto[i], fit: BoxFit.cover, label: 'Foto ${i + 1}'))),
                          Positioned(right: 4, top: 4, child: IconButton(tooltip: 'Hapus foto ${i + 1}', style: IconButton.styleFrom(backgroundColor: const Color(0x99000000)), onPressed: () => setState(() => foto.removeAt(i)), icon: const Icon(Icons.close, color: Colors.white, size: 18))),
                        ]),
                      ),
                    ),
                  const SizedBox(height: 10),
                  if (foto.length < maksFotoAlbum) TombolIsian(teks: memuat ? 'Menyiapkan foto…' : foto.isEmpty ? 'Pilih foto (paling banyak $maksFotoAlbum)' : 'Tambah foto', ikon: Icons.add_photo_alternate_outlined, ketuk: () => memuat ? null : _tambah()),
                  const SizedBox(height: 12),
                  IsianTeks(label: 'Keterangan', nilai: teks, baris: 5, maks: 2200, petunjuk: 'Baris pertama menjadi judul posting.', ubah: (v) => teks = v),
                  TombolIsian(
                    teks: tandai.isEmpty ? 'Tandai santri di foto' : 'Ditandai: ${ringkasTandai(tandai)}',
                    ikon: Icons.person_add_alt,
                    ketuk: () async {
                      final l = await buka<List<String>>(context, LayarTandai(awal: [...tandai]));
                      if (l != null && mounted && !listEquals(l, tandai)) {
                        setState(() => tandai
                          ..clear()
                          ..addAll(l));
                      }
                    },
                  ),
                ]),
                const Catatan('Posting tampil untuk semua akun, termasuk wali. Wali santri yang ditandai melihatnya juga di Beranda.'),
              ],
      );
}
