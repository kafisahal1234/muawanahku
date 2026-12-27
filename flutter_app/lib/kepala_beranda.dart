// Kepala Beranda: hijau pendek dengan motif emas, logo, salam, lonceng; dan bilah ringkas saat digulir.
import 'dart:async';

import 'package:flutter/material.dart';

import 'data.dart';
import 'kartu_sholat.dart';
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
          decoration: const BoxDecoration(color: Warna.kepala, borderRadius: BorderRadius.vertical(bottom: Radius.circular(26))),
          child: CustomPaint(painter: _Motif(), size: Size.infinite),
        ),
      );
}

class _Motif extends CustomPainter {
  @override
  void paint(Canvas c, Size s) {
    final p = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.2
      ..color = const Color(0x80E2A93B);
    final pusat = Offset(s.width - 104, s.height - 82);
    for (final r in const [46.0, 62.0]) {
      for (final putar in const [0.0, 0.7853981634]) {
        c.save();
        c.translate(pusat.dx, pusat.dy);
        c.rotate(putar);
        c.drawRect(Rect.fromCenter(center: Offset.zero, width: r * 1.4, height: r * 1.4), p);
        c.restore();
      }
    }
  }

  @override
  bool shouldRepaint(_Motif lama) => false;
}

class BarisKepala extends StatelessWidget {
  const BarisKepala({super.key, required this.p, required this.buka});
  final Pengguna p;
  final void Function(String) buka;

  // lingkaran 40, area sentuh tetap 48
  Widget _bulat(IconData ikon, String nama) => IconButton(
        tooltip: nama,
        onPressed: () => buka(nama),
        style: IconButton.styleFrom(backgroundColor: Warna.bulatKepala, fixedSize: const Size(40, 40), minimumSize: const Size(40, 40), tapTargetSize: MaterialTapTargetSize.padded),
        icon: Icon(ikon, color: Colors.white, size: 22),
      );

  @override
  Widget build(BuildContext context) => Padding(
        // seluruh baris berada di bawah jam, sinyal, dan baterai (juga pada HP berkamera tengah)
        padding: EdgeInsets.fromLTRB(16, MediaQuery.paddingOf(context).top + 10, 12, 10),
        child: Row(children: [
          logoAplikasi(36),
          const SizedBox(width: 10),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              const Text('Assalamu\'alaikum', style: TextStyle(color: Color(0xFFEAF6EF), fontSize: 12.5, fontWeight: FontWeight.w500)),
              Text(p.nama, key: const Key('nama'), maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.w700)),
            ]),
          ),
          if (p.wali) ...[_bulat(Icons.search, 'Cari'), const SizedBox(width: 8)],
          _bulat(Icons.notifications_none, 'Notifikasi'),
        ]),
      );
}

/// Bilah "Menuju …" yang turun dari atas sesudah Beranda digulir.
class BilahRingkas extends StatefulWidget {
  const BilahRingkas({super.key, required this.tampil, required this.buka});
  final bool tampil;
  final VoidCallback buka;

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
    return IgnorePointer(
      ignoring: !widget.tampil,
      child: ExcludeSemantics(
        excluding: !widget.tampil,
        child: AnimatedSlide(
          offset: widget.tampil ? Offset.zero : const Offset(0, -1.1),
          duration: gerak(context),
          child: Material(
            color: Warna.kepala,
            child: InkWell(
              onTap: widget.buka,
              child: Container(
                constraints: BoxConstraints(minHeight: 50 + atas),
                padding: EdgeInsets.fromLTRB(16, atas, 16, 0),
                child: Row(children: [
                  const Icon(Icons.brightness_7, size: 16, color: Warna.emas),
                  const SizedBox(width: 8),
                  Expanded(child: Text('Menuju ${s.nama} ${s.jam}', style: const TextStyle(color: Colors.white, fontSize: 15, fontWeight: FontWeight.w700))),
                  Text(sisaTeks(s.sisa), style: const TextStyle(color: Warna.teksEmas, fontSize: 15, fontWeight: FontWeight.w700, fontFeatures: [FontFeature.tabularFigures()])),
                ]),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
