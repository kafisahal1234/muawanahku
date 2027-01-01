// Kotak sholat Beranda. Ukuran dan warnanya disalin dari gaya web (.ks.ks3), jangan diubah tanpa permintaan Kafi.
import 'dart:async';

import 'data.dart';
import 'material.dart';
import 'waktu.dart';
import 'tema.dart';

class KartuSholat extends StatefulWidget {
  const KartuSholat({super.key, required this.buka});
  final VoidCallback buka;

  @override
  State<KartuSholat> createState() => _KartuSholatState();
}

class _KartuSholatState extends State<KartuSholat> {
  Timer? jam;

  @override
  void initState() {
    super.initState();
    jam = Timer.periodic(const Duration(seconds: 1), (_) => setState(() {}));
  }

  @override
  void dispose() {
    jam?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final n = Data.sekarangJalan();
    final s = statusSholat(n);
    // Warna sama untuk semua akun; di Beranda tamu hanya dibaca dan ukurannya sedikit lebih kecil.
    final tamu = Nuansa.tamu(context);
    const kecil = TextStyle(fontSize: 12.5, height: 1.4, letterSpacing: 0, color: WarnaSholat.redup, fontWeight: FontWeight.w700);
    return Semantics(
      button: !tamu,
      label: 'Sholat berikutnya ${s.nama} pukul ${s.jam}.${tamu ? '' : ' Buka jadwal sholat'}',
      child: Container(
        decoration: const BoxDecoration(
          borderRadius: BorderRadius.all(Radius.circular(24)),
          boxShadow: [BoxShadow(color: Color(0x40084A2A), blurRadius: 20, offset: Offset(0, 8), spreadRadius: -12)],
        ),
        child: Material(
          color: Colors.transparent,
          child: Ink(
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(24),
              gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: WarnaSholat.latar),
            ),
            child: InkWell(
              borderRadius: BorderRadius.circular(24),
              onTap: tamu ? null : widget.buka,
              child: Padding(
                padding: tamu ? const EdgeInsets.fromLTRB(14, 10, 14, 15) : const EdgeInsets.fromLTRB(15, 12, 15, 15),
                child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                  Wrap(alignment: WrapAlignment.spaceBetween, crossAxisAlignment: WrapCrossAlignment.center, spacing: 10, children: [
                    Text(fmtMasehi(n), style: const TextStyle(fontSize: 13.5, height: 1.4, letterSpacing: 0, fontWeight: FontWeight.w800, color: Colors.white)),
                    Text(fmtHijriah(n), style: kecil),
                  ]),
                  const SizedBox(height: 6),
                  const _Garis(),
                  const SizedBox(height: 6),
                  Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
                    Expanded(
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text('Menuju ${s.nama}${s.besok ? ' · besok' : ''} · ${lokasiSholat.pendek.split(',').first}', maxLines: 1, overflow: TextOverflow.ellipsis, style: kecil),
                        Text.rich(TextSpan(children: [
                          TextSpan(text: s.jam, style: TextStyle(fontSize: tamu ? 28 : 32, height: 1.1, fontWeight: FontWeight.w800, letterSpacing: tamu ? -.56 : -.64, color: WarnaSholat.utama, fontFeatures: const [FontFeature.tabularFigures()])),
                          TextSpan(text: '  ${namaZona(lokasiSholat.zona)}', style: kecil),
                        ])),
                      ]),
                    ),
                    Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
                      const Text('lagi', style: TextStyle(fontSize: 11.5, height: 1.4, fontWeight: FontWeight.w700, color: WarnaSholat.redup)),
                      Text(sisaTeks(s.sisa), style: TextStyle(fontSize: tamu ? 16 : 18, height: 1.4, letterSpacing: .17, fontWeight: FontWeight.w800, color: WarnaSholat.utama, fontFeatures: const [FontFeature.tabularFigures()])),
                    ]),
                  ]),
                  const SizedBox(height: 7),
                  _Jejak(s.jalan),
                ]),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

String sisaTeks(Duration d) {
  String d2(int x) => x.toString().padLeft(2, '0');
  return '−${d2(d.inHours)}:${d2(d.inMinutes % 60)}:${d2(d.inSeconds % 60)}';
}

class _Garis extends StatelessWidget {
  const _Garis();
  @override
  Widget build(BuildContext context) => const SizedBox(
        height: 1,
        child: DecoratedBox(
          decoration: BoxDecoration(gradient: LinearGradient(colors: [Color(0x00FFFFFF), WarnaSholat.alur, WarnaSholat.alur, Color(0x00FFFFFF)], stops: [0, .15, .85, 1])),
        ),
      );
}

class _Jejak extends StatelessWidget {
  const _Jejak(this.nilai);
  final double nilai;
  @override
  Widget build(BuildContext context) => ExcludeSemantics(
        child: Container(
          height: 6,
          decoration: BoxDecoration(color: WarnaSholat.alur, borderRadius: BorderRadius.circular(6)),
          alignment: Alignment.centerLeft,
          child: FractionallySizedBox(
            widthFactor: nilai,
            heightFactor: 1,
            child: const DecoratedBox(decoration: BoxDecoration(color: WarnaSholat.jejak, borderRadius: BorderRadius.all(Radius.circular(6)))),
          ),
        ),
      );
}
