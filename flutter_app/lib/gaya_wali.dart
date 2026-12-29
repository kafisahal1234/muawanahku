// Bentuk khusus halaman wali: kartu berlabel kecil, baris berikon bulat, kartu status, dan cincin hafalan (`.wl-*`, `.aht-*`, `.wr-*`, `.khw-*` di web).
import 'dart:math';

import 'gaya.dart' show DalamKartu;
import 'ikon.dart' show LukisGaris;
import 'material.dart';
import 'tema.dart';

const _nada = {
  'green': (Wl(0xFFE3F4EA), Wt(0xFF0B7A47)),
  'blue': (Wl(0xFFE4EEFB), Wt(0xFF1F5FB0)),
  'gold': (Wl(0xFFFFF2D8), Wt(0xFF8A5800)),
  'red': (Wl(0xFFFDE8E5), Wt(0xFFB3261E)),
  'muted': (Wl(0xFFEEF2EF), Wt(0xFF56685E)),
};
(Color, Color) nadaWali(String n) => _nada[n] ?? _nada['muted']!;

/// Ikon garis web di atas alas berwarna; [bulat] = lingkaran.
class AlasIkon extends StatelessWidget {
  const AlasIkon(this.ikon, {super.key, this.nada = 'green', this.ukuran = 36, this.sudut = 12, this.bulat = false, this.gambar = 18});
  final String ikon, nada;
  final double ukuran, sudut, gambar;
  final bool bulat;
  @override
  Widget build(BuildContext context) {
    final (l, t) = nadaWali(nada);
    return Container(
      width: ukuran,
      height: ukuran,
      alignment: Alignment.center,
      decoration: BoxDecoration(color: l, borderRadius: BorderRadius.circular(bulat ? ukuran : sudut)),
      child: CustomPaint(size: Size.square(gambar), painter: LukisGaris(ikon, t)),
    );
  }
}

/// Kartu wali: tulisan kecil hijau, judul, ikon di kanan, lalu isinya.
class KartuWali extends StatelessWidget {
  const KartuWali({super.key, this.label, this.judul, this.ikon, this.nada = 'green', required this.anak, this.sudut = 22});
  final String? label, judul, ikon;
  final String nada;
  final double sudut;
  final List<Widget> anak;
  @override
  Widget build(BuildContext context) => Container(
        width: double.infinity,
        margin: const EdgeInsets.only(bottom: 12),
        padding: EdgeInsets.fromLTRB(16, 14, 16, sudut > 20 ? 12 : 14),
        decoration: BoxDecoration(
          color: Warna.kartu,
          borderRadius: BorderRadius.circular(sudut),
          border: Border.all(color: Tema.gelap ? const Color(0xFF26352C) : const Color(0xFFE3ECE6)),
          boxShadow: const [BoxShadow(color: Color(0x0F0E281A), blurRadius: 6, offset: Offset(0, 2))],
        ),
        child: Material(
          type: MaterialType.transparency,
          child: DalamKartu(
            child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              if (judul != null)
                Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: Row(children: [
                    Expanded(
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        if (label != null) Text(label!.toUpperCase(), style: const TextStyle(fontSize: 11.5, height: 1.4, letterSpacing: .575, fontWeight: FontWeight.w700, color: Wt(0xFF2F6B4D))),
                        Text(judul!, style: const TextStyle(fontSize: 17, height: 1.4, letterSpacing: -.17, fontWeight: FontWeight.w800)),
                      ]),
                    ),
                    if (ikon != null) AlasIkon(ikon!, nada: nada),
                  ]),
                ),
              ...anak,
            ]),
          ),
        ),
      );
}

const catatanWali = TextStyle(fontSize: 12.5, height: 1.45, color: Wt(0xFF3E4C44));

/// Baris di dalam kartu wali: ikon bulat, judul, keterangan, dan pil di kanan.
class BarisWali extends StatelessWidget {
  const BarisWali({super.key, required this.ikon, this.nada = 'green', this.judul = '', this.ket = '', this.pil, this.nadaPil = 'green', this.ketuk, this.garis = false});
  final String ikon, nada, judul, ket, nadaPil;
  final String? pil;
  final VoidCallback? ketuk;
  final bool garis;
  @override
  Widget build(BuildContext context) {
    final (l, t) = nadaWali(nadaPil);
    return InkWell(
      onTap: ketuk,
      borderRadius: BorderRadius.circular(12),
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 10),
        decoration: garis ? const BoxDecoration(border: Border(top: BorderSide(color: Wg(0xFFF0F4F1)))) : null,
        child: Row(children: [
          AlasIkon(ikon, nada: nada, bulat: true),
          const SizedBox(width: 12),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              if (judul.isNotEmpty) Text(judul, style: const TextStyle(fontSize: 14.5, height: 1.3, fontWeight: FontWeight.w700)),
              if (ket.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 2), child: Text(ket, style: const TextStyle(fontSize: 12.5, height: 1.4, color: Wt(0xFF3E4C44)))),
            ]),
          ),
          if (pil != null) ...[
            const SizedBox(width: 10),
            Flexible(flex: 0, child: ConstrainedBox(constraints: const BoxConstraints(maxWidth: 130), child: Container(padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4), decoration: BoxDecoration(color: l, borderRadius: BorderRadius.circular(99)), child: Text(pil!, textAlign: TextAlign.center, style: TextStyle(fontSize: 12, height: 1.4, fontWeight: FontWeight.w700, color: t))))),
          ],
        ]),
      ),
    );
  }
}

/// Kartu status ananda berwarna penuh.
class StatusWali extends StatelessWidget {
  const StatusWali({super.key, required this.ikon, required this.nada, required this.label, required this.judul, required this.ket, this.kunci});
  final String ikon, nada, label, judul, ket;
  final Key? kunci;
  @override
  Widget build(BuildContext context) => Container(
        margin: const EdgeInsets.only(bottom: 12),
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(22),
          gradient: LinearGradient(begin: const Alignment(-.8, -1), end: const Alignment(.8, 1), colors: switch (nada) { 'gold' => const [Color(0xFFA8690C), Color(0xFF855006)], 'red' => const [Color(0xFFE0584A), Color(0xFFA8261C)], _ => const [Color(0xFF1BA46A), Color(0xFF0B6B43)] }),
        ),
        child: Row(children: [
          Container(width: 48, height: 48, alignment: Alignment.center, decoration: BoxDecoration(color: const Color(0x2EFFFFFF), borderRadius: BorderRadius.circular(16)), child: CustomPaint(size: const Size.square(24), painter: LukisGaris(ikon, Colors.white))),
          const SizedBox(width: 14),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(label.toUpperCase(), style: const TextStyle(fontSize: 12, height: 1.4, letterSpacing: .6, fontWeight: FontWeight.w700, color: Colors.white)),
              Text(judul, key: kunci, style: const TextStyle(fontSize: 19, height: 1.4, fontWeight: FontWeight.w800, color: Colors.white)),
              Text(ket, style: const TextStyle(fontSize: 13, height: 1.4, color: Colors.white)),
            ]),
          ),
        ]),
      );
}

/// Cincin hafalan: [isi] dari 30 juz.
class CincinJuz extends StatelessWidget {
  const CincinJuz(this.isi, this.teks, {super.key});
  final double isi;
  final String teks;
  @override
  Widget build(BuildContext context) => SizedBox.square(
        dimension: 86,
        child: CustomPaint(
          painter: _Cincin(isi, Tema.gelap ? const Color(0xFF31443A) : const Color(0xFFE3EBE6)),
          child: Center(
            child: FittedBox(
              fit: BoxFit.scaleDown,
              child: Column(mainAxisSize: MainAxisSize.min, children: [
                Text(teks, style: const TextStyle(fontSize: 22, height: 1, fontWeight: FontWeight.w800, color: Wt(0xFF0A4F33))),
                const Text('/30 juz', style: TextStyle(fontSize: 10.5, height: 1.4, fontWeight: FontWeight.w700, color: Wt(0xFF5E7A6B))),
              ]),
            ),
          ),
        ),
      );
}

class _Cincin extends CustomPainter {
  const _Cincin(this.isi, this.dasar);
  final double isi;
  final Color dasar;
  @override
  void paint(Canvas c, Size s) {
    final k = Paint()
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round
      ..strokeWidth = 8, r = Rect.fromCircle(center: s.center(Offset.zero), radius: s.width / 2 - 5);
    c.drawArc(r, 0, 2 * pi, false, k..color = dasar);
    if (isi > 0) c.drawArc(r, -pi / 2, 2 * pi * isi.clamp(0, 1), false, k..color = const Color(0xFFDFA32F));
  }

  @override
  bool shouldRepaint(_Cincin o) => o.isi != isi || o.dasar != dasar;
}

/// Judul kecil, angka di kanan, lalu batang tipis.
class BatangWali extends StatelessWidget {
  const BatangWali(this.label, this.nilai, this.isi, {super.key, this.emas = false});
  final String label, nilai;
  final double isi;
  final bool emas;
  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(top: 11),
        child: Column(children: [
          Row(children: [Expanded(child: Text(label, style: const TextStyle(fontSize: 12, height: 1.4, fontWeight: FontWeight.w700, color: Wt(0xFF5E7A6B)))), Text(nilai, style: const TextStyle(fontSize: 12.5, height: 1.4, fontWeight: FontWeight.w800))]),
          const SizedBox(height: 5),
          Container(
            height: 8,
            decoration: BoxDecoration(color: const Wl(0xFFE3EEE7), borderRadius: BorderRadius.circular(8)),
            alignment: Alignment.centerLeft,
            child: FractionallySizedBox(widthFactor: isi.clamp(0, 1).toDouble(), child: Container(decoration: BoxDecoration(borderRadius: BorderRadius.circular(8), gradient: LinearGradient(colors: emas ? const [Color(0xFFE2A93B), Color(0xFFF2C14E)] : const [Color(0xFF0B6B43), Color(0xFF23A46B)])))),
          ),
        ]),
      );
}
