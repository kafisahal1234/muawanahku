// Warna dan bagian tampilan yang dipakai bersama, ukurannya mengikuti gaya aplikasi web.
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'data_web.dart';

const hijau = Color(0xFF0B6B43);
const hijauTua = Color(0xFF08502F);
const emas = Color(0xFFE2B55A);
const latar = Color(0xFFF3F6F4);
const tinta = Color(0xFF0E1A13);
const redup = Color(0xFF3E4C44);
const garis = Color(0xFFD6E1DA);

/// Kepala layar dalam: tombol kembali bulat, judul, keterangan, dan (opsional) deret pilihan.
/// Jarak isi kepala hijau dari tepi atas. Ruang jam & baterai dipakai sedikit bila cukup tinggi;
/// tanpa bilah status (mis. emulator layar penuh) memakai jarak [minimal] seperti di web.
double atasKepala(BuildContext context, double minimal) {
  final a = MediaQuery.paddingOf(context).top;
  final isi = a > 32 ? a - 8 : a;
  return isi > minimal ? isi : minimal;
}

class Kepala extends StatelessWidget {
  const Kepala({super.key, required this.judul, this.sub, this.bawah, this.bantuan, this.kanan});
  final Widget? kanan;
  final String? bantuan; // kunci bantuanLayar
  final String judul;
  final String? sub;
  final Widget? bawah;

  @override
  Widget build(BuildContext context) => AnnotatedRegion(
        value: SystemUiOverlayStyle.light.copyWith(statusBarColor: Colors.transparent),
        child: Container(
          width: double.infinity,
          padding: EdgeInsets.fromLTRB(4, atasKepala(context, 9), 4, MediaQuery.paddingOf(context).top > 0 ? 2 : 9),
          decoration: const BoxDecoration(
            color: hijau,
            borderRadius: BorderRadius.vertical(bottom: Radius.circular(22)),
            boxShadow: [BoxShadow(color: Color(0x5907402A), blurRadius: 14, offset: Offset(0, 5))],
          ),
          child: Column(children: [
            ConstrainedBox(
              constraints: BoxConstraints(minHeight: MediaQuery.paddingOf(context).top > 0 ? 46 : 50),
              child: Row(children: [
                const SizedBox(width: 8),
                Material(
                  color: hijauTua,
                  shape: const CircleBorder(),
                  child: InkWell(
                    key: const Key('kembali'),
                    customBorder: const CircleBorder(),
                    onTap: () => Navigator.of(context).maybePop(),
                    child: const SizedBox(width: 38, height: 38, child: Icon(Icons.chevron_left, color: Colors.white, size: 25, semanticLabel: 'Kembali')),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(judul, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontSize: 17, fontWeight: FontWeight.w700, height: 1.2)),
                    if (sub != null)
                      Text(sub!, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Color(0xFFE3F2E9), fontSize: 12, fontWeight: FontWeight.w600)),
                  ]),
                ),
                if (kanan != null) kanan!,
                if (bantuanLayar.containsKey(bantuan)) _tanya(context, bantuan!),
                const SizedBox(width: 8),
              ]),
            ),
            if (bawah != null) bawah!,
          ]),
        ),
      );
}

Widget _tanya(BuildContext context, String kunci) {
  final (judul, isi) = bantuanLayar[kunci]!;
  return InkWell(
    customBorder: const CircleBorder(),
    onTap: () => showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      builder: (_) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 20),
          child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(judul, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
            const SizedBox(height: 8),
            for (final t in isi) Padding(padding: const EdgeInsets.only(bottom: 6), child: Text('• $t')),
          ]),
        ),
      ),
    ),
    child: Container(
      width: 32,
      height: 32,
      alignment: Alignment.center,
      decoration: BoxDecoration(shape: BoxShape.circle, color: const Color(0x29FFFFFF), border: Border.all(color: const Color(0x55FFFFFF))),
      child: const Text('?', style: TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.w700), semanticsLabel: 'Bantuan'),
    ),
  );
}

/// "11 Jan" dan "Senin, 11 Jan 2027", sama dengan fmtShort / fmtTgl di web.
String tglPendek(DateTime t) => '${t.day} ${_bulan[t.month - 1]}';
String tglRingkas(DateTime t) => '${_hari[t.weekday - 1]}, ${tglPendek(t)} ${t.year}';
const _bulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const _hari = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Ahad'];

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
        child: Material(
          type: MaterialType.transparency,
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          if (judul != null)
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: Row(children: [
                Expanded(flex: 3, child: Text(judul!, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700))),
                if (kanan != null) Flexible(flex: 2, child: Align(alignment: Alignment.centerRight, heightFactor: 1, child: kanan)),
              ]),
            ),
          ...anak,
        ]),
        ),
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

/// (dasar, teks, garis) untuk nada green/blue/gold/red/muted.
(Color, Color, Color) warnaNada(String nada) => _nada[nada] ?? _nada['muted']!;
