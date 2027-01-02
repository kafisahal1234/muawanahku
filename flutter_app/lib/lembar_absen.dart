// Absen cepat dari Beranda: semua Hadir (yang izin terisi Izin), ketuk yang tidak hadir, lalu Simpan.
// Aturan simpannya sama dengan LayarAbsen: tidak pernah menimpa isian yang sudah ada.

import 'baris_absen.dart';
import 'data.dart';
import 'material.dart';
import 'tema.dart';
import 'waktu.dart';

class LembarAbsen extends StatefulWidget {
  const LembarAbsen({super.key, required this.h, required this.sesi});
  final Halaqah h;
  final String sesi;

  @override
  State<LembarAbsen> createState() => _LembarAbsenState();
}

class _LembarAbsenState extends State<LembarAbsen> {
  late final status = <String, String>{for (final a in widget.h.santri) a.id: widget.h.awal(a.id, widget.sesi)};
  late final opsi = opsiAbsen(ymd(widget.h.tanggal));
  bool menyimpan = false;
  String galat = '';

  Future<void> _simpan() async {
    setState(() {
      menyimpan = true;
      galat = '';
    });
    try {
      final hasil = await Data.simpanAbsen(widget.h, widget.sesi, Map.of(status));
      if (mounted) Navigator.of(context).pop(hasil);
    } catch (e) {
      debugPrint('$e');
      if (mounted) {
        setState(() {
          menyimpan = false;
          galat = 'Belum tersimpan. Periksa internet lalu coba lagi.';
        });
      }
    }
  }

  String get _ringkasan {
    int n(String k) => status.values.where((v) => v == k).length;
    return [for (final k in opsi) if (n(k) > 0) '${n(k)} ${namaStatus[k]!.toLowerCase()}'].join(', ');
  }

  // ikut digulir, supaya daftarnya tetap terlihat di HP kecil dengan huruf besar
  Widget _kepala(BuildContext context) => Padding(
      padding: const EdgeInsets.fromLTRB(16, 0, 8, 8),
      child: Row(children: [
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('Absen halaqah ${widget.sesi}', style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w700, color: Warna.tinta)),
            Text(opsi.contains('T') ? 'Ketuk hanya santri yang terlambat (T) atau tidak hadir' : 'Ketuk hanya santri yang tidak hadir', style: const TextStyle(fontSize: 13, color: Warna.redup)),
          ]),
        ),
        IconButton(tooltip: 'Tutup', onPressed: () => Navigator.of(context).pop(), icon: const Icon(Icons.close)),
      ]),
    );

  @override
  Widget build(BuildContext context) => ConstrainedBox(
        constraints: BoxConstraints(maxHeight: MediaQuery.sizeOf(context).height * 0.9),
        child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Flexible(
            child: ListView.builder(
              shrinkWrap: true,
              itemCount: widget.h.santri.length + 1,
              itemBuilder: (context, i) {
                if (i == 0) return _kepala(context);
                final a = widget.h.santri[i - 1];
                return Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  child: BarisAbsen(awalan: 'lembar-', id: a.id, nama: a.nama, nilai: status[a.id], opsi: opsi, kunci: ketSurat(widget.h.kunci(a.id, widget.sesi)), ubah: (v) => setState(() => status[a.id] = v)),
                );
              },
            ),
          ),
          if (galat.isNotEmpty)
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
              child: Semantics(liveRegion: true, child: Text(galat, style: const TextStyle(color: Warna.lewat, fontWeight: FontWeight.w600))),
            ),
          SafeArea(
            top: false,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(12, 10, 12, 10),
              child: FilledButton(
                key: const Key('lembar-simpan'),
                onPressed: menyimpan || widget.h.santri.isEmpty ? null : _simpan,
                style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(54), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16))),
                child: Text(menyimpan ? 'Menyimpan…' : 'Simpan · $_ringkasan', textAlign: TextAlign.center, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
              ),
            ),
          ),
        ]),
      );
}
