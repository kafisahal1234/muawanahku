// Menu "Asrama Saya" dan "Izin & Catatan" (src/s_asrama.js).

import 'bagian.dart';
import 'data.dart';
import 'gaya.dart';
import 'layar_biodata_asrama.dart';
import 'layar_ceklis.dart';
import 'layar_mutabaah.dart';
import 'layar_rekap.dart';
import 'layar_sehat.dart';
import 'gerak_tampil.dart';
import 'material.dart';
import 'mutabaah.dart';
import 'waktu.dart';
import 'tema.dart';
import 'alat_layar.dart';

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

  List<Widget> _isi(Asrama a) {
    final tgl = ymd(Data.sekarang());
    final ids = {for (final s in a.santri) s.id};
    final izin = a.izin.values.where((i) => i['status'] == 'aktif' && ids.contains(i['santri'])).length;
    final luar = [for (final i in a.izin.values) if (i['status'] == 'aktif' && ids.contains(i['santri']) && (L.waktu(i['keluar']) ?? 0) <= L.kini()) i];
    final mut = a.santri.where((s) => a.mutabaah.containsKey('${s.id}_$tgl')).length;
    final k = hitungCeklis(a, tgl);
    final wadir = Data.aktif!.peran.contains('wadir_kesantrian');
    return [
      Kartu(anak: [
        DeretAngka([
          ('Ceklis hari ini', k == null ? '—' : '${k.persen}%', null, null),
          ('Mutaba\'ah', '$mut/${a.santri.length}', null, mut < a.santri.length ? 'gold' : null),
          ('Sedang izin', '$izin', null, izin > 0 ? 'blue' : null),
        ]),
      ]),
      Kartu(judul: 'Menu Asrama', anak: [
        DeretUbin(anak: [
          Ubin(label: 'Mutaba\'ah', ikon: 'checksq', warna: 'teal', ketuk: () => _buka(const LayarMutabaah())),
          Ubin(label: 'Ceklis Musyrif', ikon: 'clipboard', warna: 'emerald', angka: k == null ? 0 : k.total - k.selesai.length, ketuk: () => _buka(const LayarCeklis())),
          if (!wadir) Ubin(label: 'Izin & Catatan', ikon: 'door', warna: 'coral', angka: izin, ketuk: () => _buka(LayarIzinCatatan(asrama: a))),
          Ubin(label: 'Cek Kesehatan', ikon: 'sehat', warna: 'teal', ketuk: () => _buka(LayarCekSehat(asrama: a.id))),
          Ubin(label: 'Biodata Santri', ikon: 'user', warna: 'blue', ketuk: () => _buka(const LayarBiodataAsrama())),
          Ubin(label: 'Ringkasan ke Wali', ikon: 'grafik', warna: 'green', ketuk: () => _buka(const LayarKirimRingkas())),
          Ubin(label: 'Rekap Asrama', ikon: 'chart', warna: 'purple', ketuk: () => _buka(LayarRekapAsrama(asrama: a.id))),
        ]),
      ]),
      if (luar.isNotEmpty)
        Kartu(judul: 'Sedang di luar pondok (${luar.length})', anak: [
          for (final i in luar)
            BarisDaftar(
              judul: a.santri.firstWhere((s) => s.id == i['santri']).nama,
              ket: 'Kembali ${L.fmtDT(i['kembali'])}',
              kanan: Pil(ketSurat(i), nada: i['sebab'] == 'sakit' ? 'blue' : 'gold'),
              ketuk: () => _buka(LayarIzinCatatan(asrama: a)),
            ),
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
              ? const KerangkaMuat()
              : ListView(padding: EdgeInsets.fromLTRB(12, 14, 12, 12 + ruangBawah(context)), children: [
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

  /// Kapan pulang, rencana kembali, karena apa, dan statusnya.
  Widget _izin(String nama, Map<String, dynamic> i) {
    final aktif = i['status'] == 'aktif', keluar = i['jenis'] == 'Keluar', telat = aktif && L.terlambat(i);
    final (t, n) = !aktif ? ('Sudah kembali', 'green') : (L.waktu(i['keluar']) ?? 0) > L.kini() ? ('Belum berangkat', 'gold') : telat ? ('Lewat batas kembali', 'red') : L.lewatBatas(i) ? ('Belum dicatat kembali', 'gold') : (keluar ? 'Masih keluar' : 'Masih pulang', 'gold');
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 10),
      decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: Warna.garisTipis))),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [Expanded(child: Text(nama, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700))), const SizedBox(width: 8), Pil(t, nada: n)]),
        BarisNilai(keluar ? 'Keluar' : 'Pulang', L.fmtDT(i['keluar'])),
        BarisNilai(aktif ? 'Rencana kembali' : 'Kembali', L.fmtDT(aktif || !ada(i['kembaliAktual']) ? i['kembali'] : i['kembaliAktual'])),
        BarisNilai('Karena', L.karenaSurat(i)),
      ]),
    );
  }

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
        Kepala(judul: 'Izin & Catatan', bantuan: 'izinCatatan', sub: 'Asrama ${a.nama} · dari Kesantrian, hanya melihat'),
        Expanded(
          child: ListView(padding: EdgeInsets.fromLTRB(12, 14, 12, 12 + ruangBawah(context)), children: [
            Kartu(judul: 'Perizinan', anak: [
              if (izin.isEmpty) const Text('Belum ada izin.', style: TextStyle(color: Warna.redup)),
              for (final i in izin.take(60))
                _izin(nama[i['santri']]!, i),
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
