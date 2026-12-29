// Kotak sholat Beranda. Ukuran dan warnanya disalin dari gaya web (.ks.ks3) — jangan diubah tanpa permintaan Kafi.
import 'dart:async';

import 'data.dart';
import 'material.dart';
import 'waktu.dart';
import 'tema.dart';

const _abu = Wt(0xFF566B60);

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
    // Tamu: kartu hijau tua berhuruf terang seperti web, hanya dibaca. Akun pondok: putih bergaris emas, tidak berubah.
    final tamu = Nuansa.tamu(context);
    final abu = tamu ? const Color(0xFFCDE6DF) : _abu, angka = tamu ? const Color(0xFFFFD580) : const Wt(0xFF0A4F33);
    final kecil = TextStyle(fontSize: 12.5, height: 1.4, letterSpacing: 0, color: abu, fontWeight: FontWeight.w700);
    return Semantics(
      button: !tamu,
      label: 'Sholat berikutnya ${s.nama} pukul ${s.jam}.${tamu ? '' : ' Buka jadwal sholat'}',
      child: Container(
        decoration: const BoxDecoration(
          borderRadius: BorderRadius.all(Radius.circular(24)),
          boxShadow: [BoxShadow(color: Color(0x40084A2A), blurRadius: 24, offset: Offset(0, 12), spreadRadius: -12)],
        ),
        child: Material(
          color: Colors.transparent,
          child: Ink(
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(24),
              border: Border.all(color: tamu ? const Color(0xFFE3B355) : const Color(0xBFE2A93B), width: 3),
              color: tamu ? null : Warna.kartu,
              gradient: tamu
                  ? const LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [Color(0xFF0F6054), Color(0xFF0A473F)])
                  : const LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Warna.kartu, Wl(0xFFF4FAF6)]),
            ),
            child: InkWell(
              borderRadius: BorderRadius.circular(24),
              onTap: tamu ? null : widget.buka,
              child: Padding(
                padding: tamu ? const EdgeInsets.fromLTRB(14, 9, 14, 8) : const EdgeInsets.fromLTRB(15, 11, 15, 10),
                child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                  Wrap(alignment: WrapAlignment.spaceBetween, crossAxisAlignment: WrapCrossAlignment.center, spacing: 10, children: [
                    Text(fmtMasehi(n), style: TextStyle(fontSize: 13.5, height: 1.4, letterSpacing: 0, fontWeight: FontWeight.w800, color: tamu ? Colors.white : const Wt(0xFF14261C))),
                    Text(fmtHijriah(n), style: kecil),
                  ]),
                  const SizedBox(height: 6),
                  _Garis(tamu),
                  const SizedBox(height: 6),
                  Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
                    Expanded(
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text('Menuju ${s.nama}${s.besok ? ' · besok' : ''} · ${lokasiSholat.pendek.split(',').first}', maxLines: 1, overflow: TextOverflow.ellipsis, style: kecil),
                        Text.rich(TextSpan(children: [
                          TextSpan(text: s.jam, style: TextStyle(fontSize: tamu ? 28 : 32, height: 1.1, fontWeight: FontWeight.w800, letterSpacing: tamu ? -.56 : -.64, color: angka, fontFeatures: const [FontFeature.tabularFigures()])),
                          TextSpan(text: '  ${namaZona(lokasiSholat.zona)}', style: kecil),
                        ])),
                      ]),
                    ),
                    Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
                      Text('lagi', style: TextStyle(fontSize: 11.5, height: 1.4, fontWeight: FontWeight.w700, color: abu)),
                      Text(sisaTeks(s.sisa), style: TextStyle(fontSize: tamu ? 16 : 18, height: 1.4, letterSpacing: .17, fontWeight: FontWeight.w800, color: tamu ? angka : const Wt(0xFFB7791F), fontFeatures: const [FontFeature.tabularFigures()])),
                    ]),
                  ]),
                  const SizedBox(height: 7),
                  _Jejak(s.jalan, tamu),
                  const SizedBox(height: 7),
                  Wrap(alignment: WrapAlignment.spaceBetween, spacing: 10, children: [
                    Text('${s.sebelum} ${s.jamSebelum}', style: kecil.copyWith(fontWeight: FontWeight.w600)),
                    if (tamu) Text('${s.nama} ${s.jam}', style: kecil.copyWith(color: angka)) else const Text('Jadwal lengkap ›', style: TextStyle(fontSize: 12.5, height: 1.4, letterSpacing: 0, color: Wt(0xFF0B6B43), fontWeight: FontWeight.w700)),
                  ]),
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
  const _Garis(this.tamu);
  final bool tamu;
  @override
  Widget build(BuildContext context) => SizedBox(
        height: 1,
        child: DecoratedBox(
          decoration: BoxDecoration(gradient: LinearGradient(colors: tamu ? const [Color(0x00FFFFFF), Color(0x33FFFFFF), Color(0x33FFFFFF), Color(0x00FFFFFF)] : const [Color(0x00DCE8E1), Wl(0xFFDCE8E1), Wl(0xFFDCE8E1), Color(0x00DCE8E1)], stops: const [0, .15, .85, 1])),
        ),
      );
}

class _Jejak extends StatelessWidget {
  const _Jejak(this.nilai, this.tamu);
  final double nilai;
  final bool tamu;
  @override
  Widget build(BuildContext context) => ExcludeSemantics(
        child: Container(
          height: 6,
          decoration: BoxDecoration(color: tamu ? const Color(0x33FFFFFF) : const Wl(0xFFE3EEE7), borderRadius: BorderRadius.circular(6)),
          alignment: Alignment.centerLeft,
          child: FractionallySizedBox(
            widthFactor: nilai,
            heightFactor: 1,
            child: DecoratedBox(
              decoration: BoxDecoration(borderRadius: const BorderRadius.all(Radius.circular(6)), gradient: LinearGradient(colors: tamu ? const [Color(0xFFF3BE52), Color(0xFFF3BE52)] : const [Color(0xFF0E8A55), Color(0xFFF2C14E)])),
            ),
          ),
        ),
      );
}
