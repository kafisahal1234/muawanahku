// Absen cepat dari Beranda: semua Hadir (yang izin terisi Izin), ketuk yang tidak hadir, lalu Simpan.
// Aturan simpannya sama dengan LayarAbsen: tidak pernah menimpa isian yang sudah ada.
import 'package:flutter/material.dart';

import 'absen.dart';
import 'data.dart';
import 'tema.dart';

const warnaAbsen = {'H': Color(0xFF0B7A48), 'S': Color(0xFF2A6FDB), 'I': Color(0xFF9A6204), 'A': Color(0xFFC62F22)};

class LembarAbsen extends StatefulWidget {
  const LembarAbsen({super.key, required this.h, required this.sesi});
  final Halaqah h;
  final String sesi;

  @override
  State<LembarAbsen> createState() => _LembarAbsenState();
}

class _LembarAbsenState extends State<LembarAbsen> {
  late final status = <String, String>{for (final a in widget.h.santri) a.id: widget.h.izin.contains(a.id) ? 'I' : 'H'};
  bool menyimpan = false;
  String galat = '';

  Future<void> _simpan() async {
    setState(() {
      menyimpan = true;
      galat = '';
    });
    try {
      final baru = await Data.simpanAbsen(widget.h, widget.sesi, Map.of(status));
      if (mounted) Navigator.of(context).pop(baru);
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
    return [for (final k in statusAbsen) if (n(k) > 0) '${n(k)} ${namaStatus[k]!.toLowerCase()}'].join(', ');
  }

  Widget _baris(Santri a) {
    final s = status[a.id]!;
    final izin = widget.h.izin.contains(a.id);
    final nama = Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
      Text(a.nama, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600, height: 1.25, color: Warna.tinta)),
      Text('${namaStatus[s]}${izin ? ' · sedang izin' : ''}', style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: warnaAbsen[s])),
    ]);
    final tombol = Row(mainAxisSize: MainAxisSize.min, children: [
      for (final k in statusAbsen)
        Semantics(
          button: true,
          selected: s == k,
          label: '${namaStatus[k]} untuk ${a.nama}',
          excludeSemantics: true,
          onTap: () => setState(() => status[a.id] = k),
          child: Padding(
            padding: const EdgeInsets.only(left: 2),
            child: InkWell(
              key: Key('lembar-${a.id}-$k'),
              borderRadius: BorderRadius.circular(12),
              onTap: () => setState(() => status[a.id] = k),
              child: AnimatedContainer(
                duration: gerak(context, 120),
                width: 46,
                height: 48,
                alignment: Alignment.center,
                decoration: BoxDecoration(
                  color: s == k ? warnaAbsen[k] : Colors.white,
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(color: s == k ? warnaAbsen[k]! : Warna.rel),
                ),
                child: Text(k, textScaler: TextScaler.noScaling, style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: s == k ? Colors.white : Warna.tinta)),
              ),
            ),
          ),
        ),
    ]);
    return Container(
      constraints: const BoxConstraints(minHeight: 56),
      padding: const EdgeInsets.symmetric(vertical: 6),
      decoration: const BoxDecoration(border: Border(top: BorderSide(color: Warna.garisTipis))),
      child: LayoutBuilder(builder: (context, batas) {
        // HP sempit atau huruf besar: tombol turun ke bawah nama
        final susunTegak = batas.maxWidth - 194 < MediaQuery.textScalerOf(context).scale(120);
        return susunTegak
            ? Column(crossAxisAlignment: CrossAxisAlignment.start, children: [nama, const SizedBox(height: 4), tombol])
            : Row(children: [Expanded(child: nama), tombol]);
      }),
    );
  }

  @override
  Widget build(BuildContext context) => ConstrainedBox(
        constraints: BoxConstraints(maxHeight: MediaQuery.sizeOf(context).height * 0.9),
        child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 0, 8, 8),
            child: Row(children: [
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text('Absen halaqah ${widget.sesi}', style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w700, color: Warna.tinta)),
                  const Text('Ketuk hanya santri yang tidak hadir', style: TextStyle(fontSize: 13, color: Warna.redup)),
                ]),
              ),
              IconButton(tooltip: 'Tutup', onPressed: () => Navigator.of(context).pop(), icon: const Icon(Icons.close)),
            ]),
          ),
          Flexible(
            child: ListView.builder(
              shrinkWrap: true,
              padding: const EdgeInsets.symmetric(horizontal: 16),
              itemCount: widget.h.santri.length,
              itemBuilder: (context, i) => _baris(widget.h.santri[i]),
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
