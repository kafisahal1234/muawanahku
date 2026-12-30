// "Lainnya" di Beranda: menu yang tidak muat di dua baris dibuka melayang seperti folder. Beranda di belakangnya tetap dua baris.
import 'dart:ui' as ui;

import 'package:flutter/rendering.dart';

import 'isi_beranda.dart';
import 'material.dart';
import 'menu.dart';
import 'tema.dart';

/// Gambar kecil layar sekarang yang sudah dikaburkan. Dibuat sekali, jadi tidak ada efek kabur yang berjalan terus (berat di HP RAM kecil).
ui.Image? _latarKabur(BuildContext context) {
  // batas gambar yang terluar selebar layar, supaya kepala dan tab bawah ikut
  RenderRepaintBoundary? b;
  final layar = MediaQuery.sizeOf(context);
  context.visitAncestorElements((e) {
    final r = e is RenderObjectElement ? e.renderObject : null;
    if (r is RenderRepaintBoundary && r.hasSize && (r.size.height - layar.height).abs() < 1) b = r;
    return e.widget is! Navigator;
  });
  if (b == null) return null;
  try {
    final kecil = b!.toImageSync(pixelRatio: .16), p = ui.PictureRecorder();
    Canvas(p).drawImage(kecil, Offset.zero, Paint()..imageFilter = ui.ImageFilter.blur(sigmaX: 3, sigmaY: 3, tileMode: TileMode.clamp));
    final g = p.endRecording(), hasil = g.toImageSync(kecil.width, kecil.height);
    g.dispose();
    kecil.dispose();
    return hasil;
  } catch (e) {
    debugPrint('latar menu: $e');
    return null;
  }
}

/// [ketuk] membuka satu menu. Layar menunya tampil di atas folder, jadi kembali dari sana satu langkah ke folder ini.
Future<void> bukaLainnya(BuildContext context, {required List<Menu> menu, required int Function(Menu) angka, required void Function(Menu) ketuk}) async {
  final tamu = Nuansa.tamu(context), latar = _latarKabur(context);
  await showGeneralDialog<void>(
    context: context,
    barrierColor: Colors.transparent,
    barrierDismissible: true,
    barrierLabel: 'Tutup menu lainnya',
    transitionDuration: gerak(context, 220),
    transitionBuilder: (_, a, __, anak) => FadeTransition(opacity: CurvedAnimation(parent: a, curve: Curves.easeOut), child: anak),
    pageBuilder: (c, a, __) => _Folder(menu: menu, angka: angka, ketuk: ketuk, latar: latar, tamu: tamu, masuk: a),
  );
  latar?.dispose();
}

class _Folder extends StatelessWidget {
  const _Folder({required this.menu, required this.angka, required this.ketuk, required this.latar, required this.tamu, required this.masuk});
  final List<Menu> menu;
  final int Function(Menu) angka;
  final void Function(Menu) ketuk;
  final ui.Image? latar;
  final bool tamu;
  final Animation<double> masuk;

  @override
  Widget build(BuildContext context) {
    void tutup() => Navigator.of(context).maybePop();
    final lebar = MediaQuery.sizeOf(context).width, kolom = lebar >= 600 ? 5 : MediaQuery.textScalerOf(context).scale(13) > 18 ? 3 : 4;
    return Material(
      type: MaterialType.transparency,
      child: GestureDetector(
        key: const Key('lainnya'),
        behavior: HitTestBehavior.opaque,
        onTap: tutup,
        onVerticalDragEnd: (d) {
          if ((d.primaryVelocity ?? 0) > 250) tutup();
        },
        child: Stack(fit: StackFit.expand, children: [
          if (latar != null) Transform.scale(scale: 1.06, child: RawImage(image: latar, fit: BoxFit.fill, filterQuality: FilterQuality.medium)),
          ColoredBox(color: latar == null ? const Color(0xF20A2A1D) : const Color(0xA6082418)),
          SafeArea(
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 620),
                child: NotificationListener<OverscrollNotification>(
                  onNotification: (n) {
                    // sudah di paling atas lalu ditarik turun: tutup
                    if (n.overscroll < -6 && n.dragDetails != null) tutup();
                    return false;
                  },
                  child: SingleChildScrollView(
                    physics: const ClampingScrollPhysics(),
                    padding: const EdgeInsets.fromLTRB(20, 24, 20, 24),
                    child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                      Row(children: [
                        const Expanded(child: Padding(padding: EdgeInsets.only(left: 8), child: Text('Lainnya', style: TextStyle(fontSize: 32, height: 1.2, letterSpacing: -.6, fontWeight: FontWeight.w700, color: Colors.white)))),
                        IconButton(key: const Key('tutup-lainnya'), tooltip: 'Tutup', onPressed: tutup, style: IconButton.styleFrom(backgroundColor: const Color(0x2EFFFFFF), foregroundColor: Colors.white), icon: const Icon(Icons.close, size: 22)),
                      ]),
                      const SizedBox(height: 22),
                      LayoutBuilder(
                        builder: (_, b) => Wrap(runSpacing: 22, children: [
                          for (final m in menu)
                            SizedBox(
                              width: b.maxWidth / kolom,
                              child: UbinMenu(m, n: angka(m), tamu: tamu, melayang: true, ketuk: () {
                                ketuk(m);
                                // menu yang hanya berpindah tab tidak membuka layar baru: foldernya ditutup
                                if (ModalRoute.of(context)?.isCurrent ?? false) Navigator.of(context).pop();
                              }),
                            ),
                        ]),
                      ),
                    ]),
                  ),
                ),
              ),
            ),
          ),
        ]),
      ),
    );
  }
}
