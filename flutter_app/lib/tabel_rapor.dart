// Potongan rapor di layar HP yang mengikuti lembar aslinya (src/s_rapor.js): judul, bagian A sampai D, dan tabel bergaris. Widget biasa, tanpa WebView.
import 'material.dart';
import 'tema.dart';

abstract final class WarnaRapor {
  static Color get kepala => Tema.gelap ? const Color(0xFF2C475B) : const Color(0xFF3D5F78);
  static Color get judul => Tema.gelap ? const Color(0xFFA9CBE3) : const Color(0xFF3D5F78);
  static Color get bagian => Tema.gelap ? const Color(0xFF8FE0B4) : const Color(0xFF087A43);
  static Color get selang => Tema.gelap ? const Color(0x0DFFFFFF) : const Color(0xFFF4F7F9);
  static Color get jumlah => Tema.gelap ? const Color(0x1FFFFFFF) : const Color(0xFFE6ECF1);
  static Color get garis => Tema.gelap ? const Color(0x3DFFFFFF) : const Color(0xFFB9C4CC);
}

/// Kepala rapor: judul, nama pondok, dua garis, lalu identitas berurutan seperti di lembarnya.
class KepalaRapor extends StatelessWidget {
  const KepalaRapor(this.judul, this.identitas, {super.key});
  final String judul;
  final List<(String, String)> identitas;

  @override
  Widget build(BuildContext context) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Text(judul, textAlign: TextAlign.center, style: TextStyle(fontSize: 16.5, height: 1.3, fontWeight: FontWeight.w800, letterSpacing: .3, color: WarnaRapor.judul)),
        const SizedBox(height: 3),
        Text("Pondok Tahfidz Modern Kampung Qur'an Al Muawanah", textAlign: TextAlign.center, style: TextStyle(fontSize: 12, height: 1.35, fontWeight: FontWeight.w700, color: WarnaRapor.bagian)),
        const SizedBox(height: 9),
        Container(height: 2, color: WarnaRapor.judul),
        const SizedBox(height: 2),
        Container(height: 1, color: Warna.emas),
        const SizedBox(height: 10),
        for (final (k, v) in identitas)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 3),
            child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              SizedBox(width: MediaQuery.textScalerOf(context).scale(112), child: Text(k, style: const TextStyle(fontSize: 13.5, height: 1.4, color: Warna.redup))),
              Expanded(child: Text(v, style: const TextStyle(fontSize: 13.5, height: 1.4, fontWeight: FontWeight.w700))),
            ]),
          ),
      ]);
}

/// Judul bagian: "A. Perkembangan tahfidz Al-Qur'an" dengan garis emas di bawahnya.
class BagianRapor extends StatelessWidget {
  const BagianRapor(this.judul, {super.key});
  final String judul;

  @override
  Widget build(BuildContext context) => Container(
        width: double.infinity,
        margin: const EdgeInsets.only(bottom: 12),
        padding: const EdgeInsets.only(bottom: 5),
        decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: Warna.emas, width: 1.5))),
        child: Text(judul, style: TextStyle(fontSize: 14.5, height: 1.35, fontWeight: FontWeight.w800, color: WarnaRapor.bagian)),
      );
}

/// Tabel bergaris: kolom yang memuat tulisan panjang rata kiri, sisanya di tengah. [jumlah] = baris terakhir yang ditebalkan.
class TabelRapor extends StatelessWidget {
  const TabelRapor({super.key, this.kepala = const [], required this.baris, this.jumlah, required this.lebar, this.kiri = const {0}});
  final List<String> kepala;
  final List<List<String>> baris;
  final List<String>? jumlah;
  final List<double> lebar; // perbandingan lebar tiap kolom
  final Set<int> kiri;

  @override
  Widget build(BuildContext context) {
    Widget sel(String t, int i, {Color? warna, bool tebal = false}) => Padding(
          padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 7),
          child: Text(t, textAlign: kiri.contains(i) ? TextAlign.left : TextAlign.center, style: TextStyle(fontSize: 13, height: 1.3, color: warna, fontWeight: tebal ? FontWeight.w800 : FontWeight.w500)),
        );
    return ClipRRect(
      borderRadius: BorderRadius.circular(8),
      child: Table(
        border: TableBorder.all(color: WarnaRapor.garis, width: .8, borderRadius: BorderRadius.circular(8)),
        defaultVerticalAlignment: TableCellVerticalAlignment.middle,
        columnWidths: {for (final (i, l) in lebar.indexed) i: FlexColumnWidth(l)},
        children: [
          if (kepala.isNotEmpty) TableRow(decoration: BoxDecoration(color: WarnaRapor.kepala), children: [for (final (i, t) in kepala.indexed) sel(t, i, warna: Colors.white, tebal: true)]),
          for (final (n, b) in baris.indexed) TableRow(decoration: n.isOdd ? BoxDecoration(color: WarnaRapor.selang) : null, children: [for (final (i, t) in b.indexed) sel(t, i, tebal: !kiri.contains(i))]),
          if (jumlah != null) TableRow(decoration: BoxDecoration(color: WarnaRapor.jumlah), children: [for (final (i, t) in jumlah!.indexed) sel(t, i, tebal: true)]),
        ],
      ),
    );
  }
}
