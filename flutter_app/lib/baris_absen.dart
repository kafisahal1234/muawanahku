// Satu baris absen untuk semua layar: absen halaqah, lembar cepat di Beranda, absen kelas, dan koreksi (AbsenItem di web).
import 'dart:math';

import 'package:flutter/services.dart' show HapticFeedback;

import 'gaya.dart';
import 'kehadiran.dart';
import 'material.dart';
import 'tema.dart';

const warnaAbsen = {'H': Color(0xFF0B7A48), 'T': Color(0xFF6B46C1), 'S': Color(0xFF2A6FDB), 'I': Color(0xFF9A6204), 'A': Color(0xFFC62F22)};
const nadaAbsen = {'H': 'green', 'T': 'purple', 'S': 'blue', 'I': 'gold', 'A': 'red'};

class BarisAbsen extends StatelessWidget {
  const BarisAbsen({super.key, required this.id, required this.nama, required this.nilai, required this.opsi, required this.ubah, this.ket, this.kunci = '', this.awalan = ''});
  final String id, nama;
  final String? nilai, ket;
  final List<String> opsi;

  /// Keterangan surat izin; terisi = santri ini terkunci dan tidak perlu diisi ustadz.
  final String kunci;
  final String awalan; // awalan nama tombol untuk uji
  final ValueChanged<String> ubah;

  void _pilih(String v) {
    if (v == nilai) return;
    HapticFeedback.selectionClick();
    ubah(v);
  }

  @override
  Widget build(BuildContext context) {
    final s = nilai, tertutup = kunci.isNotEmpty;
    final teks = Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
      Text(nama, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600, height: 1.25, color: Warna.tinta)),
      Text.rich(TextSpan(children: [
        TextSpan(text: tertutup ? kunci : namaStatus[s] ?? 'Belum diabsen', style: TextStyle(fontWeight: FontWeight.w700, color: warnaNada(nadaAbsen[s] ?? 'muted').$2)),
        if (!tertutup && ket != null) TextSpan(text: ' · $ket'),
      ]), style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
    ]);
    if (tertutup) {
      return _bingkai(Row(children: [
        Expanded(child: teks),
        const SizedBox(width: 8),
        const Icon(Icons.lock_outline, size: 15, color: Warna.redup),
        const SizedBox(width: 4),
        const Text('Terisi sendiri', style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600, color: Warna.redup)),
      ]));
    }
    Widget tombol(double lebar) => Row(mainAxisSize: MainAxisSize.min, children: [
          for (final k in opsi)
            Semantics(
              button: true,
              selected: s == k,
              label: '${namaStatus[k]} untuk $nama',
              excludeSemantics: true,
              onTap: () => _pilih(k),
              child: Padding(
                padding: const EdgeInsets.only(left: 3),
                child: InkWell(
                  key: Key('$awalan$id-$k'),
                  borderRadius: BorderRadius.circular(12),
                  onTap: () => _pilih(k),
                  child: AnimatedContainer(
                    duration: gerak(context, 120),
                    width: lebar,
                    height: 46,
                    alignment: Alignment.center,
                    decoration: BoxDecoration(
                      color: s == k ? warnaAbsen[k] : Warna.kartu,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: s == k ? warnaAbsen[k]! : Warna.rel),
                    ),
                    child: Text(k, textScaler: TextScaler.noScaling, style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: s == k ? Colors.white : Warna.tinta)),
                  ),
                ),
              ),
            ),
        ]);
    return _bingkai(LayoutBuilder(builder: (context, batas) {
      // HP sempit atau huruf besar: tombol turun ke bawah nama, supaya nama tidak terpotong dan tombolnya tetap mudah ditekan
      const lebar = 42.0;
      final samping = (lebar + 3) * opsi.length;
      final isi = InkWell(onTap: () => _pilih(s == 'H' ? 'A' : 'H'), child: teks);
      return batas.maxWidth - samping < MediaQuery.textScalerOf(context).scale(112)
          ? Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              SizedBox(width: double.infinity, child: isi),
              const SizedBox(height: 6),
              Transform.translate(offset: const Offset(-3, 0), child: tombol(min((batas.maxWidth - 3 * opsi.length) / opsi.length, 56))),
            ])
          : Row(children: [Expanded(child: isi), tombol(lebar)]);
    }));
  }

  Widget _bingkai(Widget x) => Container(
        constraints: const BoxConstraints(minHeight: 58),
        alignment: Alignment.centerLeft,
        padding: const EdgeInsets.symmetric(vertical: 7),
        decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: Warna.garisTipis))),
        child: x,
      );
}

/// "Hadir 8 · Terlambat 0 · …"
class HitungAbsen extends StatelessWidget {
  const HitungAbsen(this.status, this.opsi, {super.key});
  final Iterable<String?> status;
  final List<String> opsi;
  @override
  Widget build(BuildContext context) => Wrap(spacing: 6, runSpacing: 6, children: [for (final k in opsi) Pil('${namaStatus[k]} ${status.where((v) => v == k).length}', nada: nadaAbsen[k]!)]);
}

class PetunjukAbsen extends StatelessWidget {
  const PetunjukAbsen({super.key, required this.telat});
  final bool telat;
  @override
  Widget build(BuildContext context) => Container(
        margin: const EdgeInsets.only(bottom: 10),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
        decoration: BoxDecoration(color: const Wl(0xFFE8F5EE), borderRadius: BorderRadius.circular(12)),
        child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          const Icon(Icons.check, size: 16, color: Wt(0xFF0B5D3B)),
          const SizedBox(width: 10),
          Expanded(
            child: Text.rich(TextSpan(children: [
              const TextSpan(text: 'Semua sudah '),
              const TextSpan(text: 'Hadir', style: TextStyle(fontWeight: FontWeight.w700)),
              TextSpan(text: telat ? '. Ketuk nama santri yang tidak hadir. Pilih T bila terlambat, S sakit, atau I izin; izin cukup lisan.' : '. Ketuk nama santri yang tidak hadir, pilih S / I bila sakit atau izin.'),
            ]), style: const TextStyle(fontSize: 13.5, color: Wt(0xFF0B5D3B), height: 1.4)),
          ),
        ]),
      );
}

/// "Simpan absen Shubuh · 7 hadir, 1 terlambat, 2 tidak"
String labelSimpanAbsen(String judul, Iterable<String> st) {
  final h = st.where((v) => v == 'H' || v == 'T').length, t = st.where((v) => v == 'T').length, x = st.length - h;
  return '$judul · ${h - t} hadir${t > 0 ? ', $t terlambat' : ''}${x > 0 ? ', $x tidak' : ''}';
}
