// Kepala Beranda: hijau pendek dengan motif emas, logo, salam, lonceng; dan bilah ringkas saat digulir.
import 'dart:async';

import 'data.dart';
import 'isi_beranda.dart' show ikonGarisSvg;
import 'kartu_sholat.dart';
import 'layar_notif.dart' show LencanaKotak;
import 'material.dart';
import 'tema.dart';
import 'waktu.dart';

Widget logoAplikasi(double s) => Container(
      width: s,
      height: s,
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(s * 0.31)),
      padding: EdgeInsets.all(s * 0.05),
      child: Image.asset('assets/logo.png', semanticLabel: 'Logo MuawanahQu'),
    );

/// Latar hijau dengan motif bintang garis emas, sudut bawah bulat.
class LatarKepala extends StatelessWidget {
  const LatarKepala({super.key, required this.tinggi});
  final double tinggi;

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
        child: Container(
          height: tinggi,
          clipBehavior: Clip.antiAlias,
          decoration: BoxDecoration(color: Tema.gelap ? const Color(0xFF0A3F29) : WarnaDasar.kepala, borderRadius: const BorderRadius.vertical(bottom: Radius.circular(26))),
          child: CustomPaint(painter: _Motif(MediaQuery.paddingOf(context).top), size: Size.infinite),
        ),
      );
}

class _Motif extends CustomPainter {
  const _Motif(this.atas);
  final double atas; // ruang jam dan baterai: motif tidak digambar di sana
  @override
  void paint(Canvas c, Size s) {
    final p = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.2
      ..color = const Color(0x59E2A93B);
    // di antara nama dan lonceng, supaya tidak menabrak keduanya
    c
      ..clipRect(Rect.fromLTRB(0, atas, s.width, s.height))
      ..translate(s.width - 214, s.height - 130);
    c.drawRect(const Rect.fromLTWH(32.8, 32.8, 64.4, 64.4), p);
    c.drawRect(const Rect.fromLTWH(21.6, 21.6, 86.8, 86.8), p);
    for (final j in const [45.5, 61.4]) {
      c.drawPath(Path()..addPolygon([Offset(65, 65 - j), Offset(65 + j, 65), Offset(65, 65 + j), Offset(65 - j, 65)], true), p);
    }
  }

  @override
  bool shouldRepaint(_Motif lama) => lama.atas != atas;
}

/// Bidang hijau di belakang jam dan baterai, supaya isi yang digulir tidak lewat di belakang tulisannya.
class LatarJam extends StatelessWidget {
  const LatarJam({super.key, this.tampil = true});
  final bool tampil;

  static Color warna(BuildContext context) => Nuansa.tamu(context) ? Color(Tema.gelap ? 0xFF0A4B42 : 0xFF0B6A5D) : (Tema.gelap ? const Color(0xFF0A3F29) : WarnaDasar.kepala);

  @override
  Widget build(BuildContext context) => IgnorePointer(
        child: AnimatedOpacity(
          opacity: tampil ? 1 : 0,
          duration: gerak(context, 160),
          child: ColoredBox(color: warna(context), child: SizedBox(height: MediaQuery.paddingOf(context).top, width: double.infinity)),
        ),
      );
}

class BarisKepala extends StatelessWidget {
  const BarisKepala({super.key, required this.p, required this.buka});
  final Pengguna p;
  final void Function(String) buka;

  // lingkaran 44, area sentuh tetap 48
  Widget _bulat(String ikon, String nama) => IconButton(
        tooltip: nama,
        onPressed: () => buka(nama),
        style: IconButton.styleFrom(backgroundColor: Tema.gelap ? const Color(0xFF072C1D) : WarnaDasar.bulatKepala, fixedSize: const Size(44, 44), minimumSize: const Size(44, 44), tapTargetSize: MaterialTapTargetSize.padded),
        icon: ikonGarisSvg(ikon, 23, Colors.white),
      );

  @override
  Widget build(BuildContext context) => Padding(
        // seluruh baris berada di bawah jam, sinyal, dan baterai (juga pada HP berkamera tengah)
        padding: EdgeInsets.fromLTRB(16, MediaQuery.paddingOf(context).top + 6, 14, 6),
        child: Row(children: [
          logoAplikasi(38),
          const SizedBox(width: 10),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              const Text('Assalamu\'alaikum', style: TextStyle(color: Color(0xFFEAF6EF), fontSize: 12.5, height: 1.2, letterSpacing: .2, fontWeight: FontWeight.w500)),
              const SizedBox(height: 1),
              Text(p.nama, key: const Key('nama'), maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontSize: 16, height: 1.2, letterSpacing: 0, fontWeight: FontWeight.w700)),
            ]),
          ),
          if (p.wali) ...[_bulat('search', 'Cari'), const SizedBox(width: 8)],
          LencanaKotak(child: _bulat('bell', 'Notifikasi')),
        ]),
      );
}

/// Kotak sholat ringkas yang turun dari atas sesudah Beranda digulir, ukurannya sama dengan web (.tmb).
class BilahRingkas extends StatefulWidget {
  const BilahRingkas({super.key, required this.tampil, required this.buka});
  final bool tampil;
  final VoidCallback buka; // ketuk: kembali ke atas

  @override
  State<BilahRingkas> createState() => _BilahRingkasState();
}

class _BilahRingkasState extends State<BilahRingkas> {
  Timer? jam;

  @override
  void initState() {
    super.initState();
    jam = Timer.periodic(const Duration(seconds: 1), (_) {
      if (widget.tampil) setState(() {});
    });
  }

  @override
  void dispose() {
    jam?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final s = statusSholat(Data.sekarangJalan());
    final atas = MediaQuery.paddingOf(context).top;
    const angka = [FontFeature.tabularFigures()];
    return IgnorePointer(
      ignoring: !widget.tampil,
      child: ExcludeSemantics(
        excluding: !widget.tampil,
        child: AnimatedSlide(
          offset: widget.tampil ? Offset.zero : const Offset(0, -1.1),
          duration: gerak(context, 220),
          curve: Curves.ease,
          child: Semantics(
            button: true,
            label: 'Sholat berikutnya ${s.nama} pukul ${s.jam}. Kembali ke atas',
            excludeSemantics: true,
            onTap: widget.buka,
            child: GestureDetector(
              key: const Key('bilah-ringkas'),
              behavior: HitTestBehavior.opaque,
              onTap: widget.buka,
              child: ColoredBox(
                color: LatarJam.warna(context),
                child: Padding(
                  padding: EdgeInsets.fromLTRB(16, atas + 6, 16, 6),
                  child: Container(
                    constraints: const BoxConstraints(minHeight: 40),
                    padding: const EdgeInsets.fromLTRB(9, 3, 11, 3),
                    decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(11), border: Border.all(color: const Color(0xFFF2B636))),
                    child: MediaQuery.withClampedTextScaling(
                      maxScaleFactor: 1.3,
                      child: Row(children: [
                        Image.asset('assets/lambang.webp', height: 23),
                        const SizedBox(width: 8),
                        // "Al" selalu bersama "Muawanah" (permintaan Kafi 30 Des 2026); di layar sempit mengecil, bukan terpotong
                        const Expanded(child: FittedBox(fit: BoxFit.scaleDown, alignment: Alignment.centerLeft, child: Text('Kampung Qur\'an\nAl Muawanah', style: TextStyle(fontSize: 13.5, height: 1.12, fontWeight: FontWeight.w700, letterSpacing: -0.27, color: Wt(0xFF0A5148))))),
                        const SizedBox(width: 8),
                        Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.end, children: [
                          Text('${s.nama} ${s.jam} ${namaZona(lokasiSholat.zona)}', style: const TextStyle(fontSize: 12.5, height: 1.2, fontWeight: FontWeight.w700, color: Wt(0xFF17222D), fontFeatures: angka)),
                          Text(sisaTeks(s.sisa), style: const TextStyle(fontSize: 11.5, height: 1.2, fontWeight: FontWeight.w500, color: Wt(0xFF51606E), fontFeatures: angka)),
                        ]),
                      ]),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
