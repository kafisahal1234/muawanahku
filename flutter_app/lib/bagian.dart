// Bagian kecil yang dipakai layar-layar menu: ubin, keadaan memuat/gagal/kosong, baris centang, tanda berhasil.
import 'package:flutter/services.dart';
import 'package:flutter_svg/flutter_svg.dart';

import 'data_web.dart';
import 'gaya.dart';
import 'material.dart';
import 'tema.dart';
import 'ikon.dart';

/// Ubin menu (ikon berwarna + label), dipakai di menu dalam.
/// Kotak ikon diredupkan pada mode gelap, sama dengan web: brightness(.84) saturate(.92).
class _Redam extends StatelessWidget {
  const _Redam(this.anak);
  final Widget anak;
  static final _saring = ColorFilter.matrix([
    for (var b = 0; b < 3; b++) ...[for (var k = 0; k < 3; k++) .84 * (const [.0170, .0572, .0058][k] + (b == k ? .92 : 0)), 0, 0],
    0, 0, 0, 1, 0,
  ]);
  @override
  Widget build(BuildContext context) => Tema.gelap ? ColorFiltered(colorFilter: _saring, child: anak) : anak;
}

class Ubin extends StatelessWidget {
  const Ubin({super.key, required this.label, required this.ikon, required this.warna, required this.ketuk, this.angka = 0});
  final String label, ikon, warna;
  final VoidCallback ketuk;
  final int angka;

  @override
  Widget build(BuildContext context) => Semantics(
        button: true,
        label: angka > 0 ? '$label, $angka perlu dikerjakan' : label,
        excludeSemantics: true,
        onTap: ketuk,
        child: InkWell(
          key: Key('menu-$label'),
          borderRadius: BorderRadius.circular(18),
          onTap: ketuk,
          child: Column(children: [
            Badge(
              isLabelVisible: angka > 0,
              label: Text('$angka'),
              backgroundColor: WarnaDasar.merah,
              child: _Redam(Container(
                width: 60,
                height: 60,
                alignment: Alignment.center,
                decoration: BoxDecoration(color: Color(warnaMuda[warna]!), borderRadius: BorderRadius.circular(18)),
                child: switch (ikonSvg['$ikon:$warna']) { final s? => SvgPicture.string(s, width: 35, height: 35), _ => CustomPaint(size: const Size.square(28), painter: LukisGaris(ikon, const Wt(0xFF0B7A6B))) },
              )),
            ),
            const SizedBox(height: 8),
            Text(label, textAlign: TextAlign.center, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 13, height: 1.22, fontWeight: FontWeight.w700)),
          ]),
        ),
      );
}

class DeretUbin extends StatelessWidget {
  const DeretUbin({super.key, required this.anak});
  final List<Widget> anak;

  @override
  Widget build(BuildContext context) => LayoutBuilder(builder: (context, b) {
        final kolom = MediaQuery.textScalerOf(context).scale(13) > 18 ? 3 : 4;
        return Wrap(runSpacing: 20, children: [for (final u in anak) SizedBox(width: b.maxWidth / kolom, child: u)]);
      });
}

/// Pesan keadaan (kosong, gagal) dengan langkah perbaikannya.
class Keadaan extends StatelessWidget {
  const Keadaan(this.teks, {super.key, this.ikon = Icons.info_outline, this.aksi, this.ketuk});
  final String teks;
  final IconData ikon;
  final String? aksi;
  final VoidCallback? ketuk;

  @override
  Widget build(BuildContext context) {
    final dalam = DalamKartu.ya(context);
    return Container(
      width: double.infinity,
      margin: EdgeInsets.only(bottom: dalam ? 0 : 12),
      padding: dalam ? const EdgeInsets.symmetric(horizontal: 6, vertical: 14) : const EdgeInsets.symmetric(horizontal: 14, vertical: 22),
      decoration: dalam ? null : BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(20), border: Border.all(color: Tema.gelap ? const Color(0xFF26352C) : garis)),
      child: Column(children: [
        Container(
          width: 54,
          height: 54,
          margin: const EdgeInsets.only(bottom: 8),
          decoration: BoxDecoration(color: Tema.gelap ? const Color(0xFF1F2E26) : Colors.white, shape: BoxShape.circle, boxShadow: const [BoxShadow(color: Color(0x1F10281C), blurRadius: 12, offset: Offset(0, 4))]),
          child: Icon(ikon, size: 28, color: const Wt(0xFF9AB0A5)),
        ),
        Text(teks, textAlign: TextAlign.center, style: const TextStyle(fontSize: 13.5, height: 1.4, fontWeight: FontWeight.w500, color: Warna.redup)),
        if (aksi != null) ...[const SizedBox(height: 14), FilledButton(onPressed: ketuk, child: Text(aksi!))],
      ]),
    );
  }
}

/// Deret pilihan yang bisa digeser di kepala hijau (.sh .seg di web).
class DeretKepala<T> extends StatelessWidget {
  const DeretKepala({super.key, required this.isi, required this.nilai, required this.pilih, this.awalan = 'pilih'});
  final List<(T, String, bool)> isi; // nilai, teks, sudah (bercentang)
  final T nilai;
  final ValueChanged<T> pilih;
  final String awalan;

  @override
  Widget build(BuildContext context) => Container(
        height: 38 * MediaQuery.textScalerOf(context).clamp(maxScaleFactor: 1.4).scale(1) + 6,
        margin: const EdgeInsets.fromLTRB(8, 6, 8, 6),
        decoration: BoxDecoration(color: hijauTua, borderRadius: BorderRadius.circular(12)),
        clipBehavior: Clip.antiAlias,
        child: ListView(scrollDirection: Axis.horizontal, padding: const EdgeInsets.all(3), children: [
          for (final (v, t, sudah) in isi)
            Material(
              color: v == nilai ? Warna.kartu : Colors.transparent,
              borderRadius: BorderRadius.circular(9),
              child: InkWell(
                key: Key('$awalan-$v'),
                borderRadius: BorderRadius.circular(9),
                onTap: () {
                  HapticFeedback.selectionClick();
                  pilih(v);
                },
                child: Container(
                  alignment: Alignment.center,
                  padding: const EdgeInsets.symmetric(horizontal: 12),
                  child: Row(mainAxisSize: MainAxisSize.min, children: [
                    if (sudah) Padding(padding: const EdgeInsets.only(right: 4), child: Icon(Icons.check, size: 14, color: v == nilai ? Warna.hijau : const Color(0xFFDCEFE4))),
                    Text(t, style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: v == nilai ? Warna.hijau : const Color(0xFFDCEFE4))),
                  ]),
                ),
              ),
            ),
        ]),
      );
}

/// Satu butir yang bisa dicentang. [terkunci] = terisi otomatis dari data.
class BarisCentang extends StatelessWidget implements BarisBergaris {
  @override
  double get masuk => 0;

  const BarisCentang({super.key, required this.teks, required this.on, required this.ketuk, this.ket, this.tanda, this.terkunci = false});
  final String teks;
  final String? ket, tanda;
  final bool on, terkunci;
  final VoidCallback? ketuk;

  @override
  Widget build(BuildContext context) {
    final tekan = terkunci || ketuk == null
        ? null
        : () {
            HapticFeedback.selectionClick();
            ketuk!();
          };
    return Semantics(
      checked: on,
      enabled: tekan != null,
      child: InkWell(
        onTap: tekan,
        borderRadius: BorderRadius.circular(12),
        child: ConstrainedBox(
          constraints: const BoxConstraints(minHeight: 52),
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 8),
            child: Row(children: [
              AnimatedContainer(
                duration: gerak(context, 160),
                width: 26,
                height: 26,
                decoration: BoxDecoration(
                  color: on ? (terkunci ? const Color(0xFF6FAE8F) : WarnaDasar.selesai) : (terkunci ? const Wl(0xFFF1F4F2) : Warna.kartu),
                  borderRadius: BorderRadius.circular(6),
                  border: Border.all(color: on ? Colors.transparent : const Wg(0xFFA9BDB1), width: 2),
                ),
                child: on ? const Icon(Icons.check, size: 18, color: Colors.white) : null,
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(teks, style: const TextStyle(fontSize: 14.5, height: 1.4)),
                  if (ket != null && ket!.isNotEmpty) Text(ket!, style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
                ]),
              ),
              if (tanda != null) Padding(padding: const EdgeInsets.only(left: 8), child: ConstrainedBox(constraints: BoxConstraints(maxWidth: MediaQuery.sizeOf(context).width * .3), child: Text(tanda!, textAlign: TextAlign.right, style: const TextStyle(fontSize: 11.5, height: 1.4, color: Wt(0xFF0B7F86), fontWeight: FontWeight.w700)))),
            ]),
          ),
        ),
      ),
    );
  }
}

/// Konfirmasi sebelum menghapus.
Future<bool> yakin(BuildContext context, String judul, String isi, String ya) async =>
    await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: Text(judul),
        content: Text(isi),
        actions: [
          TextButton(onPressed: () => Navigator.of(context).pop(false), child: const Text('Batal')),
          FilledButton(key: const Key('ya'), onPressed: () => Navigator.of(context).pop(true), child: Text(ya)),
        ],
      ),
    ) ??
    false;

void pesan(BuildContext context, String teks) => ScaffoldMessenger.of(context)
  ..clearSnackBars()
  ..showSnackBar(SnackBar(content: Text(teks)));

/// Kartu hijau "sudah diisi" dengan tanda centang yang muncul halus.
class KartuSelesai extends StatelessWidget {
  const KartuSelesai({super.key, required this.judul, required this.ket});
  final String judul, ket;

  @override
  Widget build(BuildContext context) => Container(
        margin: const EdgeInsets.only(bottom: 12),
        padding: const EdgeInsets.all(18),
        decoration: BoxDecoration(gradient: const LinearGradient(colors: [hijau, Color(0xFF0E8A57)]), borderRadius: BorderRadius.circular(20)),
        child: Row(children: [
          TweenAnimationBuilder<double>(
            tween: Tween(begin: 0.4, end: 1),
            duration: gerak(context, 350),
            curve: Curves.easeOutBack,
            builder: (_, v, anak) => Transform.scale(scale: v, child: anak),
            child: const CircleAvatar(radius: 23, backgroundColor: Color(0x33FFFFFF), child: Icon(Icons.check, color: Colors.white, size: 28)),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(judul, style: const TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.w700)),
              Text(ket, style: const TextStyle(color: Color(0xFFD7F0E3), fontSize: 13.5)),
            ]),
          ),
        ]),
      );
}
