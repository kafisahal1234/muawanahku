// Warna dan bagian tampilan yang dipakai bersama, ukurannya mengikuti gaya aplikasi web.
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

const hijau = Color(0xFF0B6B43);
const hijauTua = Color(0xFF08502F);
const emas = Color(0xFFE2B55A);
const latar = Color(0xFFF3F6F4);
const tinta = Color(0xFF0E1A13);
const redup = Color(0xFF3E4C44);
const garis = Color(0xFFD6E1DA);

/// Kepala layar dalam: tombol kembali bulat, judul, keterangan, dan (opsional) deret pilihan.
class Kepala extends StatelessWidget {
  const Kepala({super.key, required this.judul, this.sub, this.bawah});
  final String judul;
  final String? sub;
  final Widget? bawah;

  @override
  Widget build(BuildContext context) => AnnotatedRegion(
        value: SystemUiOverlayStyle.light.copyWith(statusBarColor: Colors.transparent),
        child: Container(
          width: double.infinity,
          padding: EdgeInsets.fromLTRB(4, MediaQuery.paddingOf(context).top + 4, 4, 6),
          decoration: const BoxDecoration(
            color: hijau,
            borderRadius: BorderRadius.vertical(bottom: Radius.circular(22)),
            boxShadow: [BoxShadow(color: Color(0x5907402A), blurRadius: 14, offset: Offset(0, 5))],
          ),
          child: Column(children: [
            SizedBox(
              height: 56,
              child: Row(children: [
                const SizedBox(width: 8),
                Material(
                  color: hijauTua,
                  shape: const CircleBorder(),
                  child: InkWell(
                    key: const Key('kembali'),
                    customBorder: const CircleBorder(),
                    onTap: () => Navigator.of(context).maybePop(),
                    child: const SizedBox(width: 42, height: 42, child: Icon(Icons.chevron_left, color: Colors.white, size: 28, semanticLabel: 'Kembali')),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(judul, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontSize: 19, fontWeight: FontWeight.w700, height: 1.2)),
                    if (sub != null)
                      Text(sub!, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Color(0xFFE3F2E9), fontSize: 12.5, fontWeight: FontWeight.w600)),
                  ]),
                ),
              ]),
            ),
            if (bawah != null) bawah!,
          ]),
        ),
      );
}

class Kartu extends StatelessWidget {
  const Kartu({super.key, required this.anak, this.judul, this.kanan});
  final List<Widget> anak;
  final String? judul;
  final Widget? kanan;

  @override
  Widget build(BuildContext context) => Container(
        width: double.infinity,
        margin: const EdgeInsets.only(bottom: 12),
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(color: garis),
          boxShadow: const [BoxShadow(color: Color(0x0F0E281A), blurRadius: 6, offset: Offset(0, 2))],
        ),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          if (judul != null)
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: Row(children: [
                Expanded(child: Text(judul!, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700))),
                if (kanan != null) kanan!,
              ]),
            ),
          ...anak,
        ]),
      );
}

const _nada = {
  'green': (Color(0xFFD9F0E3), Color(0xFF08532F), Color(0xFFBFE3CE)),
  'blue': (Color(0xFFE6EEFC), Color(0xFF17468F), Color(0xFFC9D9F6)),
  'gold': (Color(0xFFFBEFD5), Color(0xFF6E4700), Color(0xFFF0DCAC)),
  'red': (Color(0xFFFCE4E0), Color(0xFF8F2018), Color(0xFFF4C4BC)),
  'muted': (Color(0xFFE7ECE9), redup, Color(0xFFD3DCD7)),
};

class Pil extends StatelessWidget {
  const Pil(this.teks, {super.key, this.nada = 'green'});
  final String teks, nada;

  @override
  Widget build(BuildContext context) {
    final (bg, fg, g) = _nada[nada]!;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(8), border: Border.all(color: g)),
      child: Text(teks, style: TextStyle(color: fg, fontSize: 12, fontWeight: FontWeight.w700)),
    );
  }
}
