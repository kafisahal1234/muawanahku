// Tanda tangan pejabat dan wali asrama (src/s_ttd.js): ditulis di layar penuh atau difoto dari kertas, selalu tinta hitam.
import 'dart:async';
import 'dart:convert';
import 'dart:math';
import 'dart:ui' as ui;

import 'package:flutter/foundation.dart';
import 'package:image_picker/image_picker.dart';

import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'gaya.dart';
import 'layar_bap.dart' show gambarSimpan;
import 'kembali.dart';
import 'material.dart';
import 'tema.dart';
import 'ttd.dart';

const _pakai = {
  'musyrif': 'Rapor tengah dan akhir semester (Wali Asrama)',
  'mudir': 'Rapor dan surat pemberitahuan, SP, skorsing, pengembalian (Mengetahui/Memutuskan, Mudir)',
  'wadir_kesantrian': 'Surat izin keluar/pulang, BAP, surat pemberitahuan, SP, skorsing, pengembalian',
  'wadir_kurikulum': 'Rekap KBM, rekap kelas, dan rekap nilai (PDF)',
  'wadir_tahfidz': 'Rekap tahfidz dan perolehan hafalan (PDF)',
};
const _jabatan = [
  ('mudir', 'Mudir'), ('wadir_tahfidz', 'Wakil Mudir Bidang Tahfidz'), ('wadir_kurikulum', 'Wakil Mudir Bidang Kurikulum'), ('wadir_kesantrian', 'Wakil Mudir Bidang Kesantrian'), ('musyrif', 'Wali Asrama'), //
];
bool get punyaTtd => !Data.aktif!.wali && L.peranSaya.any(_pakai.containsKey);

typedef GambarTtd = ({String img, int w, int h});

Future<GambarTtd> _png(ui.Image g) async {
  final b = await g.toByteData(format: ui.ImageByteFormat.png);
  return (img: 'data:image/png;base64,${base64Encode(b!.buffer.asUint8List())}', w: g.width, h: g.height);
}

class LayarTtd extends StatefulWidget {
  const LayarTtd({super.key});

  @override
  State<LayarTtd> createState() => _LayarTtdState();
}

class _LayarTtdState extends State<LayarTtd> {
  Future<void> _simpan(GambarTtd? r, String cara) async {
    if (r == null || !mounted) return;
    final id = Data.aktif!.id, ada_ = L.get('ttd', id) != null;
    await simpan(context, () async {
      await Simpan.tulis('ttd', id, {'img': r.img, 'w': r.w, 'h': r.h, 'cara': cara, 'hitam': 1, 'ts': DateTime.now().millisecondsSinceEpoch});
      await Simpan.catat('ubah', 'ttd', id, 'Tanda tangan ${L.pendek(id)} ${ada_ ? 'diganti' : 'ditambahkan'}');
    }, 'Tanda tangan tersimpan. Otomatis dipakai di dokumen.');
  }

  Future<void> _foto(ImageSource asal) async {
    try {
      final f = await ImagePicker().pickImage(source: asal, maxWidth: 1400, maxHeight: 1400, imageQuality: 92);
      if (f == null || !mounted) return;
      final b = await f.readAsBytes();
      if (!mounted) return;
      final r = await buka<Object>(context, LayarFotoTtd(isi: b));
      if (r == 'ulang') return await _foto(ImageSource.camera);
      if (r is GambarTtd) await _simpan(r, 'foto');
    } catch (x) {
      debugPrint('foto ttd: $x');
      if (mounted) pesan(context, 'Foto tidak bisa dibuka. Coba foto lain.');
    }
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Tanda Tangan',
        bantuan: 'tandaTangan',
        sub: () => 'Dipakai otomatis di rapor dan surat',
        kol: const ['staffEdit', 'ttd'],
        isi: (context) {
          if (!punyaTtd) return const [Keadaan('Tanda tangan dipakai oleh Mudir, para Wadir, dan Wali Asrama.', ikon: Icons.draw_outlined)];
          final id = Data.aktif!.id, t = L.get('ttd', id), nama = '${L.staf(id)?['nama'] ?? Data.aktif!.nama}'.replaceFirst(RegExp(r'^Ust(dzh)?\.\s*'), '');
          return [
            Kartu(anak: [
              ConstrainedBox(
                constraints: BoxConstraints(minHeight: 150, maxHeight: t == null ? double.infinity : 150, minWidth: double.infinity),
                child: t == null
                    ? const Column(mainAxisSize: MainAxisSize.min, mainAxisAlignment: MainAxisAlignment.center, children: [
                        Icon(Icons.draw_outlined, size: 32, color: Warna.redup),
                        SizedBox(height: 8),
                        Text('Belum ada tanda tangan', style: TextStyle(fontSize: 15.5, fontWeight: FontWeight.w700)),
                        Text('Tulis langsung di layar atau foto dari kertas', textAlign: TextAlign.center, style: TextStyle(fontSize: 13, color: Warna.redup)),
                      ])
                    : Padding(padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 8), child: gambarSimpan(t['img'], label: 'Tanda tangan $nama')),
              ),
              const Divider(height: 18),
              Text('( $nama )', textAlign: TextAlign.center, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
              Text(_jabatan.where((j) => L.peranSaya.contains(j.$1)).firstOrNull?.$2 ?? '', textAlign: TextAlign.center, style: const TextStyle(fontSize: 13, color: Warna.redup)),
              if (t != null) Padding(padding: const EdgeInsets.only(top: 6), child: Text('${t['cara'] == 'foto' ? 'Dari foto kertas' : 'Ditulis di layar'} · diperbarui ${L.fmtTgl(L.tglWib(t['ts']))}', textAlign: TextAlign.center, style: const TextStyle(fontSize: 12.5, color: Warna.redup))),
            ]),
            TombolUtama(key: const Key('tulis-ttd'), teks: t == null ? 'Tulis di layar' : 'Tulis ulang di layar', ikon: Icons.draw_outlined, ketuk: () async => _simpan(await buka<GambarTtd>(context, const LayarPadTtd()), 'tulis')),
            const SizedBox(height: 10),
            TombolUtama(teks: 'Foto tanda tangan di kertas', ikon: Icons.photo_camera_outlined, garis: true, ketuk: () => _foto(ImageSource.camera)),
            const SizedBox(height: 10),
            TombolUtama(teks: 'Pilih foto dari galeri', ikon: Icons.photo_library_outlined, garis: true, ketuk: () => _foto(ImageSource.gallery)),
            if (t != null) ...[
              const SizedBox(height: 10),
              TombolUtama(
                key: const Key('hapus-ttd'),
                teks: 'Hapus tanda tangan',
                ikon: Icons.delete_outline,
                garis: true,
                merah: true,
                ketuk: () async {
                  if (!await tanya(context, 'Hapus tanda tangan?', 'Dokumen berikutnya akan tampil tanpa tanda tangan sampai Anda menambahkannya lagi.', 'Hapus') || !context.mounted) return;
                  await simpan(context, () async {
                    await Simpan.buang('ttd', id);
                    await Simpan.catat('hapus', 'ttd', id, 'Tanda tangan ${L.pendek(id)} dihapus');
                  }, 'Tanda tangan dihapus');
                },
              ),
            ],
            const SizedBox(height: 12),
            const Perhatian('Tips foto: tanda tangani kertas putih polos dengan pulpen, foto lurus dari atas di tempat terang tanpa bayangan. Latar kertas dihapus otomatis.'),
            const SizedBox(height: 12),
            Kartu(judul: 'Otomatis dipakai di', anak: [
              for (final e in _pakai.entries)
                if (L.peranSaya.contains(e.key)) Padding(padding: const EdgeInsets.only(top: 8), child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [const Icon(Icons.check_circle, size: 20, color: Warna.selesai), const SizedBox(width: 10), Expanded(child: Text(e.value, style: const TextStyle(fontSize: 14, height: 1.45)))])),
            ]),
            const Catatan('Cukup coretan tanda tangan saja, tanpa stempel. Stempel pondok dipasang otomatis pada rapor dan surat resmi.'),
            const Catatan('Tanda tangan hanya bisa diubah dari akun Anda sendiri. Setiap perubahan tercatat di Riwayat perubahan data.'),
          ];
        },
      );
}

// ---------- tulis di layar penuh ----------
typedef _Titik = ({double x, double y, double t, double w});

void _gores(Canvas c, List<_Titik> p) {
  final k = Paint()
    ..color = const Color(0xFF000000)
    ..strokeCap = StrokeCap.round
    ..strokeJoin = StrokeJoin.round
    ..style = PaintingStyle.stroke;
  if (p.length == 1) return c.drawCircle(Offset(p[0].x, p[0].y), p[0].w / 2, Paint()..color = const Color(0xFF000000));
  for (var i = 1; i < p.length; i++) {
    final a = p[i - 1], b = p[i], z = i > 1 ? p[i - 2] : a;
    c.drawPath(Path()..moveTo((z.x + a.x) / 2, (z.y + a.y) / 2)..quadraticBezierTo(a.x, a.y, (a.x + b.x) / 2, (a.y + b.y) / 2), k..strokeWidth = (a.w + b.w) / 2);
  }
  final z = p.last, y = p[p.length - 2];
  c.drawLine(Offset((y.x + z.x) / 2, (y.y + z.y) / 2), Offset(z.x, z.y), k..strokeWidth = z.w);
}

class _LukisTtd extends CustomPainter {
  _LukisTtd(this.gores, this.versi);
  final List<List<_Titik>> gores;
  final int versi;

  @override
  void paint(Canvas c, Size s) => gores.forEach((g) => _gores(c, g));
  @override
  bool shouldRepaint(_LukisTtd l) => l.versi != versi;
}

class LayarPadTtd extends StatefulWidget {
  const LayarPadTtd({super.key});

  @override
  State<LayarPadTtd> createState() => _LayarPadTtdState();
}

class _LayarPadTtdState extends State<LayarPadTtd> {
  final gores = <List<_Titik>>[];
  int versi = 0;
  int? jari;
  bool tegak = false, sibuk = false;
  Size area = Size.zero;

  double get _dasar => 3.3 * max(.8, min(1.8, area.shortestSide / 260));

  void _turun(PointerDownEvent e) {
    if (jari != null) return;
    jari = e.pointer;
    setState(() {
      gores.add([(x: e.localPosition.dx, y: e.localPosition.dy, t: e.timeStamp.inMicroseconds / 1000, w: _dasar)]);
      versi++;
    });
  }

  void _geser(PointerMoveEvent e) {
    if (e.pointer != jari) return;
    final s = gores.last, a = s.last, q = e.localPosition, d = (q - Offset(a.x, a.y)).distance, t = e.timeStamp.inMicroseconds / 1000;
    if (d < .8) return;
    final sasaran = _dasar * max(.55, min(1.35, 1.3 - d / max(1, t - a.t) * .32));
    setState(() {
      s.add((x: q.dx, y: q.dy, t: t, w: a.w * .65 + sasaran * .35));
      versi++;
    });
  }

  void _ubah(VoidCallback f) => setState(() {
        f();
        versi++;
      });

  Future<void> _simpan() async {
    final p = [for (final g in gores) ...g];
    if (p.isEmpty) return;
    setState(() => sibuk = true);
    final x0 = p.map((a) => a.x - a.w).reduce(min) - 10, y0 = p.map((a) => a.y - a.w).reduce(min) - 10, x1 = p.map((a) => a.x + a.w).reduce(max) + 10, y1 = p.map((a) => a.y + a.w).reduce(max) + 10;
    final k = min(3.0, 1200 / (x1 - x0)), r = ui.PictureRecorder(), c = Canvas(r)..scale(k)..translate(-x0, -y0);
    for (final g in gores) {
      _gores(c, g);
    }
    final g = await r.endRecording().toImage(max(1, ((x1 - x0) * k).round()), max(1, ((y1 - y0) * k).round())), hasil = await _png(g);
    if (mounted) Navigator.pop(context, hasil);
  }

  @override
  Widget build(BuildContext context) {
    final u = MediaQuery.sizeOf(context), berdiri = u.height > u.width, putar = berdiri && !tegak, kosong = gores.isEmpty;
    return Scaffold(
      backgroundColor: Warna.kartu,
      body: SafeArea(
        // HP berdiri: area tulis diputar mendatar supaya lebih lebar
        child: RotatedBox(
          quarterTurns: putar ? 1 : 0,
          child: Column(children: [
            Row(children: [
              TextButton(onPressed: () => Navigator.pop(context), child: const Text('Batal')),
              const Expanded(child: Text('Tulis tanda tangan', textAlign: TextAlign.center, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700))),
              Padding(padding: const EdgeInsets.only(right: 8), child: FilledButton(key: const Key('simpan-ttd'), onPressed: kosong || sibuk ? null : _simpan, child: Text(sibuk ? 'Menyimpan…' : 'Simpan'))),
            ]),
            Expanded(
              child: LayoutBuilder(builder: (context, b) {
                area = b.biggest;
                return TanpaGeserKembali(child: Listener(
                  key: const Key('area-ttd'),
                  behavior: HitTestBehavior.opaque,
                  onPointerDown: _turun,
                  onPointerMove: _geser,
                  onPointerUp: (e) => jari = e.pointer == jari ? null : jari,
                  onPointerCancel: (e) => jari = e.pointer == jari ? null : jari,
                  child: Stack(children: [
                    Positioned(left: 32, right: 32, bottom: b.maxHeight * .24, child: Container(height: 1.4, color: Warna.rel)),
                    if (kosong)
                      Center(child: Text('Tanda tangan di sini${putar ? '\nMiringkan HP ke samping agar lebih leluasa' : ''}', textAlign: TextAlign.center, style: const TextStyle(fontSize: 15, height: 1.6, color: Warna.redup))),
                    Positioned.fill(child: RepaintBoundary(child: CustomPaint(painter: _LukisTtd(gores, versi)))),
                  ]),
                ));
              }),
            ),
            Padding(
              padding: const EdgeInsets.all(8),
              child: Wrap(alignment: WrapAlignment.center, spacing: 8, children: [
                OutlinedButton.icon(onPressed: kosong ? null : () => _ubah(gores.removeLast), icon: const Icon(Icons.undo, size: 18), label: const Text('Urungkan')),
                OutlinedButton.icon(onPressed: kosong ? null : () => _ubah(gores.clear), icon: const Icon(Icons.delete_outline, size: 18), label: const Text('Ulangi')),
                if (berdiri) OutlinedButton(onPressed: () => _ubah(() {
                      tegak = !tegak;
                      gores.clear();
                    }), child: Text(tegak ? 'Mode mendatar' : 'Mode tegak')),
              ]),
            ),
          ]),
        ),
      ),
    );
  }
}

// ---------- foto dari kertas ----------
class LayarFotoTtd extends StatefulWidget {
  const LayarFotoTtd({super.key, required this.isi});
  final Uint8List isi;

  @override
  State<LayarFotoTtd> createState() => _LayarFotoTtdState();
}

class _LayarFotoTtdState extends State<LayarFotoTtd> {
  FotoSiap? pre;
  ui.Image? hasil;
  double peka = .8;
  bool hitung = true, sibuk = false;
  String galat = '';
  int ke = 0;
  Timer? tunda;

  @override
  void initState() {
    super.initState();
    _muat();
  }

  @override
  void dispose() {
    tunda?.cancel();
    hasil?.dispose();
    super.dispose();
  }

  Future<void> _muat() async {
    try {
      final g = (await (await ui.instantiateImageCodec(widget.isi)).getNextFrame()).image, b = await g.toByteData();
      pre = await compute(siapkanFoto, (b!.buffer.asUint8List(), g.width, g.height));
      g.dispose();
      await _hitung();
    } catch (x) {
      debugPrint('foto ttd: $x');
      if (mounted) setState(() => galat = 'Foto tidak bisa dibuka. Coba foto lain.');
    }
  }

  Future<void> _hitung() async {
    final n = ++ke, p = pre;
    if (p == null) return;
    final r = await compute(hasilFoto, (p, peka));
    ui.Image? g;
    if (r != null) {
      final c = Completer<ui.Image>();
      ui.decodeImageFromPixels(r.rgba, r.w, r.h, ui.PixelFormat.rgba8888, c.complete, targetWidth: r.w > 1000 ? 1000 : null);
      g = await c.future;
    }
    if (!mounted || n != ke) return g?.dispose();
    setState(() {
      hasil?.dispose();
      hasil = g;
      hitung = false;
    });
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Tanda tangan dari foto',
        kol: const [],
        aksi: () => TombolUtama(
          teks: 'Simpan',
          ketuk: hasil == null || sibuk
              ? null
              : () async {
                  final r = await _png(hasil!);
                  if (context.mounted) Navigator.pop<Object>(context, r);
                },
        ),
        isi: (context) => [
          Kartu(anak: [
            SizedBox(
              height: 220,
              width: double.infinity,
              child: galat.isNotEmpty
                  ? Center(child: Text(galat, textAlign: TextAlign.center))
                  : hitung
                      ? const Center(child: CircularProgressIndicator())
                      : hasil == null
                          ? const Center(child: Text('Tinta tidak terdeteksi.\nGeser kepekaan ke kanan, atau foto ulang lebih dekat dengan cahaya terang.', textAlign: TextAlign.center, style: TextStyle(fontSize: 14, height: 1.5, color: Warna.redup)))
                          : RawImage(image: hasil, fit: BoxFit.contain),
            ),
          ]),
          Kartu(judul: 'Kepekaan tinta', kanan: Pil(peka < .74 ? 'Hanya tinta pekat' : peka > .86 ? 'Ikut goresan tipis' : 'Seimbang'), anak: [
            TanpaGeserKembali(child: Slider(
              value: peka,
              min: .6,
              max: .95,
              divisions: 35,
              onChanged: pre == null
                  ? null
                  : (v) {
                      setState(() => peka = v);
                      tunda?.cancel();
                      tunda = Timer(const Duration(milliseconds: 120), _hitung);
                    },
            )),
          ]),
          TombolUtama(teks: 'Foto ulang', ikon: Icons.photo_camera_outlined, garis: true, ketuk: () async => Navigator.pop<Object>(context, 'ulang')),
        ],
      );
}
