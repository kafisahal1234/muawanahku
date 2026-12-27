// Menu "Asrama Saya" dan "Izin & Catatan" (src/s_asrama.js).
import 'package:flutter/material.dart';

import 'bagian.dart';
import 'data.dart';
import 'gaya.dart';
import 'layar.dart';
import 'layar_ceklis.dart';
import 'layar_kesantrian.dart';
import 'layar_mutabaah.dart';
import 'layar_rekap.dart';
import 'layar_sehat.dart';
import 'riwayat.dart';
import 'mutabaah.dart';
import 'waktu.dart';
import 'tema.dart';

class LayarAsrama extends StatefulWidget {
  const LayarAsrama({super.key});

  @override
  State<LayarAsrama> createState() => _LayarAsramaState();
}

class _LayarAsramaState extends State<LayarAsrama> {
  Asrama? a;
  bool memuat = true;
  String galat = '';

  @override
  void initState() {
    super.initState();
    _muat();
  }

  Future<void> _muat() async {
    try {
      a = await DataAsrama.muat();
      galat = '';
    } catch (e) {
      debugPrint('asrama: $e');
      galat = 'Data belum bisa dimuat. Periksa internet lalu coba lagi.';
    }
    if (mounted) setState(() => memuat = false);
  }

  Future<void> _buka(Widget layar) async {
    await Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => layar));
    if (mounted) _muat();
  }

  void _belum(String n) => _buka(LayarBelumDipindah(nama: n));

  Widget _angka(String label, String nilai, Color warna) => Expanded(
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
          decoration: BoxDecoration(color: Warna.latar, borderRadius: BorderRadius.circular(14), border: Border.all(color: Warna.garisTipis)),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(label, style: const TextStyle(fontSize: 12, color: Warna.redup)),
            Text(nilai, style: TextStyle(fontSize: 21, fontWeight: FontWeight.w700, color: warna)),
          ]),
        ),
      );

  List<Widget> _isi(Asrama a) {
    final tgl = ymd(Data.sekarang());
    final ids = {for (final s in a.santri) s.id};
    final izin = a.izin.values.where((i) => i['status'] == 'aktif' && ids.contains(i['santri'])).length;
    final mut = a.santri.where((s) => a.mutabaah.containsKey('${s.id}_$tgl')).length;
    final k = hitungCeklis(a, tgl);
    final wadir = Data.aktif!.peran.contains('wadir_kesantrian');
    return [
      Kartu(anak: [
        Row(children: [
          _angka('Ceklis hari ini', k == null ? '—' : '${k.persen}%', Warna.hijau),
          const SizedBox(width: 8),
          _angka('Mutaba\'ah', '$mut/${a.santri.length}', mut < a.santri.length ? const Color(0xFF7E5200) : Warna.hijau),
          const SizedBox(width: 8),
          _angka('Sedang izin', '$izin', const Color(0xFF1F56B5)),
        ]),
      ]),
      Kartu(judul: 'Menu Asrama', anak: [
        DeretUbin(anak: [
          Ubin(label: 'Mutaba\'ah', ikon: 'checksq', warna: 'teal', ketuk: () => _buka(const LayarMutabaah())),
          Ubin(label: 'Ceklis Musyrif', ikon: 'clipboard', warna: 'emerald', angka: k == null ? 0 : k.total - k.selesai.length, ketuk: () => _buka(const LayarCeklis())),
          if (!wadir) Ubin(label: 'Izin & Catatan', ikon: 'door', warna: 'coral', angka: izin, ketuk: () => _buka(LayarIzinCatatan(asrama: a))),
          Ubin(label: 'Cek Kesehatan', ikon: 'sehat', warna: 'teal', ketuk: () => _buka(LayarCekSehat(asrama: a.id))),
          Ubin(label: 'Prestasi & Lomba', ikon: 'award', warna: 'gold', ketuk: () => _buka(LayarPrestasi(asrama: a.id))),
          Ubin(label: 'Biodata Santri', ikon: 'user', warna: 'blue', ketuk: () => _belum('Biodata Santri')),
          Ubin(label: 'Ringkasan ke Wali', ikon: 'grafik', warna: 'green', ketuk: () => _belum('Ringkasan ke Wali')),
          Ubin(label: 'Rekap Asrama', ikon: 'chart', warna: 'purple', ketuk: () => _buka(LayarRekapAsrama(asrama: a.id))),
          Ubin(label: 'Riwayat & Koreksi', ikon: 'edit', warna: 'slate', ketuk: () => _buka(const LayarRiwayatModul(modul: 'asrama'))),
        ]),
      ]),
    ];
  }

  @override
  Widget build(BuildContext context) {
    final x = a;
    return Scaffold(
      body: Column(children: [
        Kepala(judul: 'Asrama Saya', bantuan: 'asramaSaya', sub: x == null ? null : 'Asrama ${x.nama} · Pondok ${x.pondok ?? '-'} · ${x.santri.length} santri'),
        Expanded(
          child: memuat
              ? const Center(child: CircularProgressIndicator())
              : ListView(padding: const EdgeInsets.fromLTRB(12, 14, 12, 12), children: [
                  if (galat.isNotEmpty)
                    Keadaan(galat, ikon: Icons.wifi_off, aksi: 'Coba lagi', ketuk: _muat)
                  else if (x == null)
                    const Keadaan('Akun ini belum memegang asrama.')
                  else
                    ..._isi(x),
                ]),
        ),
      ]),
    );
  }
}

class LayarIzinCatatan extends StatefulWidget {
  const LayarIzinCatatan({super.key, required this.asrama});
  final Asrama asrama;

  @override
  State<LayarIzinCatatan> createState() => _LayarIzinCatatanState();
}

class _LayarIzinCatatanState extends State<LayarIzinCatatan> {
  Map<String, Map<String, dynamic>>? bap;

  @override
  void initState() {
    super.initState();
    DataAsrama.bap().then((b) {
      if (mounted) setState(() => bap = b);
    }).catchError((Object e) {
      debugPrint('bap: $e');
      if (mounted) setState(() => bap = {});
    });
  }

  Widget _baris(String nama, String ket, Widget? kanan) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 8),
        child: Row(children: [
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(nama, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
              Text(ket, style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
            ]),
          ),
          if (kanan != null) kanan,
        ]),
      );

  @override
  Widget build(BuildContext context) {
    final a = widget.asrama;
    final nama = {for (final s in a.santri) s.id: s.nama};
    int ts(Map<String, dynamic> x) => (x['ts'] as num?)?.toInt() ?? 0;
    String waktu(Object? x) => tanggalDari(x).isEmpty ? '-' : tglRingkas(DateTime.parse('${tanggalDari(x)}T00:00:00Z'));
    final izin = [for (final i in a.izin.values) if (nama.containsKey(i['santri'])) i]..sort((x, y) => ts(y) - ts(x));
    final catatan = [for (final i in (bap ?? {}).values) if (nama.containsKey(i['santri'])) i]..sort((x, y) => ts(y) - ts(x));
    return Scaffold(
      body: Column(children: [
        Kepala(judul: 'Izin & Catatan', bantuan: 'izinCatatan', sub: 'Asrama ${a.nama} · hanya melihat'),
        Expanded(
          child: ListView(padding: const EdgeInsets.fromLTRB(12, 14, 12, 12), children: [
            Kartu(judul: 'Perizinan', anak: [
              if (izin.isEmpty) const Text('Belum ada izin.', style: TextStyle(color: Warna.redup)),
              for (final i in izin.take(60))
                _baris(nama[i['santri']]!, '${i['jenis'] ?? 'Izin'} · ${waktu(i['keluar'])} → ${waktu(i['kembali'])}',
                    Pil(i['status'] == 'aktif' ? 'Sedang izin' : 'Kembali', nada: i['status'] == 'aktif' ? 'gold' : 'muted')),
            ]),
            Kartu(judul: 'Pelanggaran (BAP)', anak: [
              if (bap == null) const Center(child: CircularProgressIndicator()) else if (catatan.isEmpty) const Text('Belum ada BAP.', style: TextStyle(color: Warna.redup)),
              for (final b in catatan.take(60))
                _baris(nama[b['santri']]!, '${b['pelanggaranNama'] ?? b['pelanggaran'] ?? ''} · ${waktu(b['tanggal'])}', Pil('${b['poin'] ?? 0} poin', nada: 'red')),
            ]),
          ]),
        ),
      ]),
    );
  }
}
