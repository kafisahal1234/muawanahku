// Menu Tahfidz dan Absen Halaqah.
import 'package:flutter/material.dart';

import 'absen.dart';
import 'data.dart';
import 'layar.dart';
import 'waktu.dart';

const _warnaStatus = {'H': Color(0xFF0E8F52), 'S': Color(0xFF2A6FDB), 'I': Color(0xFFB7790A), 'A': Color(0xFFD23B2B)};

class LayarTahfidz extends StatelessWidget {
  const LayarTahfidz({super.key, required this.idGuru});
  final String idGuru;

  @override
  Widget build(BuildContext context) {
    Widget baris(String nama, IconData ikon, Widget Function() tujuan) => Card(
          color: Colors.white,
          child: ListTile(
            leading: Icon(ikon, color: hijau),
            title: Text(nama),
            trailing: const Icon(Icons.chevron_right),
            onTap: () => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => tujuan())),
          ),
        );
    return Scaffold(
      appBar: AppBar(title: const Text('Tahfidz'), backgroundColor: hijau, foregroundColor: Colors.white),
      body: ListView(padding: const EdgeInsets.all(12), children: [
        baris('Absen Halaqah', Icons.checklist, () => LayarAbsen(idGuru: idGuru)),
        baris('Ziyadah, murojaah, tasmi\', dan lainnya', Icons.open_in_new, () => const LayarBelumDipindah(nama: 'Tahfidz')),
      ]),
    );
  }
}

class LayarAbsen extends StatefulWidget {
  const LayarAbsen({super.key, required this.idGuru});
  final String idGuru;

  @override
  State<LayarAbsen> createState() => _LayarAbsenState();
}

class _LayarAbsenState extends State<LayarAbsen> {
  Halaqah? h;
  String sesi = '', galat = '';
  bool memuat = true, menyimpan = false, sudahDiisi = false;
  final status = <String, String>{};

  @override
  void initState() {
    super.initState();
    _muat();
  }

  Future<void> _muat() async {
    setState(() {
      memuat = true;
      galat = '';
    });
    try {
      h = await Data.muatHalaqah(widget.idGuru);
      final x = h;
      if (x != null && x.sesi.isNotEmpty) await _muatSesi(sesiSekarang(x.sesi, Data.sekarang().hour));
    } catch (e) {
      debugPrint('$e');
      galat = 'Data belum bisa dimuat. Periksa internet lalu coba lagi.';
    }
    if (mounted) setState(() => memuat = false);
  }

  Future<void> _muatSesi(String s) async {
    final x = h!;
    final ada = await Data.absenTersimpan(x, s);
    sesi = s;
    sudahDiisi = ada != null;
    status
      ..clear()
      ..addEntries([for (final a in x.santri) MapEntry(a.id, ada != null ? (ada[a.id] ?? '-') : (x.izin.contains(a.id) ? 'I' : 'H'))]);
  }

  Future<void> _gantiSesi(String s) async {
    setState(() => memuat = true);
    try {
      await _muatSesi(s);
    } catch (e) {
      debugPrint('$e');
      galat = 'Data belum bisa dimuat. Periksa internet lalu coba lagi.';
    }
    if (mounted) setState(() => memuat = false);
  }

  Future<void> _simpan() async {
    setState(() => menyimpan = true);
    var pesan = 'Absen $sesi tersimpan';
    try {
      if (!await Data.simpanAbsen(h!, sesi, Map.of(status))) pesan = 'Absen $sesi sudah diisi lebih dulu. Isian Anda tidak disimpan.';
      await _muatSesi(sesi);
    } catch (e) {
      debugPrint('$e');
      pesan = 'Belum tersimpan. Periksa internet lalu coba lagi.';
    }
    if (!mounted) return;
    setState(() => menyimpan = false);
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(pesan)));
  }

  Widget _pesan(String teks, {bool ulang = false}) => Padding(
        padding: const EdgeInsets.all(20),
        child: Column(children: [
          Text(teks, textAlign: TextAlign.center),
          if (ulang) Padding(padding: const EdgeInsets.only(top: 12), child: FilledButton(onPressed: _muat, child: const Text('Coba lagi'))),
        ]),
      );

  @override
  Widget build(BuildContext context) {
    final x = h;
    final bisaIsi = !memuat && galat.isEmpty && x != null && x.sesi.isNotEmpty && x.santri.isNotEmpty && !sudahDiisi;
    final hadir = status.values.where((v) => v == 'H').length;
    final tidak = status.length - hadir;
    return Scaffold(
      appBar: AppBar(title: const Text('Absen Halaqah'), backgroundColor: hijau, foregroundColor: Colors.white),
      body: memuat
          ? const Center(child: CircularProgressIndicator())
          : galat.isNotEmpty
              ? _pesan(galat, ulang: true)
              : x == null
                  ? _pesan('Akun ini belum memegang halaqah. Kalau Anda menggantikan ustadz lain, isi lewat web.')
                  : x.sesi.isEmpty
                      ? _pesan(x.alasanLibur)
                      : ListView(padding: const EdgeInsets.all(12), children: [
                          Text('${x.nama} · ${fmtMasehi(x.tanggal)}', style: const TextStyle(fontWeight: FontWeight.w700)),
                          if (x.sesi.length > 1)
                            Padding(
                              padding: const EdgeInsets.only(top: 10),
                              child: SegmentedButton<String>(
                                segments: [for (final s in x.sesi) ButtonSegment(value: s, label: Text(s))],
                                selected: {sesi},
                                showSelectedIcon: false,
                                onSelectionChanged: (s) => _gantiSesi(s.first),
                              ),
                            ),
                          const SizedBox(height: 10),
                          if (sudahDiisi)
                            Text('Absen $sesi sudah diisi. Koreksi lewat web.', key: const Key('sudah'), style: const TextStyle(color: hijau, fontWeight: FontWeight.w700)),
                          Text([for (final k in statusAbsen) '${namaStatus[k]} ${status.values.where((v) => v == k).length}'].join(' · ')),
                          const SizedBox(height: 8),
                          for (final a in x.santri)
                            Card(
                              color: Colors.white,
                              child: Padding(
                                padding: const EdgeInsets.fromLTRB(12, 10, 8, 10),
                                child: Row(children: [
                                  Expanded(
                                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                                      Text(a.nama, style: const TextStyle(fontWeight: FontWeight.w600)),
                                      Text(x.izin.contains(a.id) && !sudahDiisi ? 'Sedang izin · otomatis' : 'Kelas ${a.kelas}', style: const TextStyle(fontSize: 12)),
                                    ]),
                                  ),
                                  for (final k in statusAbsen)
                                    Padding(
                                      padding: const EdgeInsets.only(left: 4),
                                      child: InkWell(
                                        key: Key('${a.id}-$k'),
                                        onTap: sudahDiisi ? null : () => setState(() => status[a.id] = k),
                                        borderRadius: BorderRadius.circular(12),
                                        child: Container(
                                          width: 40,
                                          height: 44,
                                          alignment: Alignment.center,
                                          decoration: BoxDecoration(
                                            color: status[a.id] == k ? _warnaStatus[k] : const Color(0xFFF0F4F2),
                                            borderRadius: BorderRadius.circular(12),
                                          ),
                                          child: Text(k, style: TextStyle(fontWeight: FontWeight.w800, color: status[a.id] == k ? Colors.white : const Color(0xFF34463C))),
                                        ),
                                      ),
                                    ),
                                ]),
                              ),
                            ),
                        ]),
      bottomNavigationBar: !bisaIsi
          ? null
          : SafeArea(
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: FilledButton(
                  key: const Key('simpan'),
                  onPressed: menyimpan ? null : _simpan,
                  style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(52)),
                  child: Text('Simpan absen $sesi · $hadir hadir${tidak > 0 ? ', $tidak tidak' : ''}'),
                ),
              ),
            ),
    );
  }
}
