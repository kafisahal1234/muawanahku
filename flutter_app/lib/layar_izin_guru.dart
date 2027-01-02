// Izin Guru: langsung tercatat tanpa persetujuan, dengan pengganti (boleh kosong) dan riwayat sendiri.
import 'package:flutter/services.dart';

import 'absen.dart';
import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'gaya.dart';
import 'material.dart';
import 'pilih_santri.dart';
import 'tahfidz.dart' show idBaru;
import 'waktu.dart';
import 'layar_antrean.dart';

String _tglTeks(Object? t) {
  final d = DateTime.tryParse('${t}T00:00:00Z');
  return d == null ? '-' : tglRingkas(d);
}

const _jenis = {'Sakit': 'Sakit', 'Izin': 'Izin', 'Dinas': 'Dinas luar'};

class LayarIzinGuru extends StatefulWidget {
  const LayarIzinGuru({super.key, this.ubah});
  final Dok? ubah; // dibuka dari Riwayat & Koreksi

  @override
  State<LayarIzinGuru> createState() => _LayarIzinGuruState();
}

class _LayarIzinGuruState extends State<LayarIzinGuru> {
  final alasan = TextEditingController();
  late String tanggal = ymd(Data.sekarang());
  String jenis = 'Sakit', ganti = '', galat = '';
  Dok? ubah;
  List<Dok>? riwayat;
  Map<String, String> calon = {}, nama = {};
  bool menyimpan = false;

  @override
  void initState() {
    super.initState();
    final u = widget.ubah;
    if (u != null) {
      ubah = u;
      tanggal = '${u['tanggal']}';
      jenis = '${u['jenis']}';
      ganti = '${u['pengganti'] ?? ''}';
      alasan.text = '${u['alasan'] ?? ''}';
    }
    _muat();
  }

  @override
  void dispose() {
    alasan.dispose();
    super.dispose();
  }

  Future<void> _muat() async {
    try {
      final r = await DataIzin.punyaSaya();
      final c = await DataIzin.pengganti(tanggal, ganti);
      if (!mounted) return;
      setState(() {
        riwayat = r;
        calon = c;
        nama = {...nama, ...c};
        galat = '';
      });
    } catch (e) {
      debugPrint('izin guru: $e');
      if (mounted) setState(() => galat = 'Data belum bisa dimuat. Periksa internet lalu coba lagi.');
    }
  }

  Future<void> _pilihTanggal() async {
    final awal = DateTime.parse(tanggal);
    final t = await showDatePicker(context: context, initialDate: awal, firstDate: DateTime(awal.year - 1), lastDate: DateTime(awal.year + 1, 12, 31));
    if (t == null || !mounted) return;
    setState(() => tanggal = ymd(t));
    await _muat();
  }

  String nomor = idBaru('g'); // tetap sama bila Simpan diulang

  void _kosongkan() {
    nomor = idBaru('g');
    ubah = null;
    tanggal = ymd(Data.sekarang());
    jenis = 'Sakit';
    ganti = '';
    alasan.clear();
  }

  Future<void> _simpan() async {
    FocusManager.instance.primaryFocus?.unfocus();
    setState(() => menyimpan = true);
    try {
      final baru = ubah == null, masuk = Antrean.masuk;
      await DataIzin.simpan(ubah, idBaruIzin: nomor, tanggal: tanggal, jenis: jenis, alasan: alasan.text.trim(), pengganti: ganti, ket: 'Izin guru $jenis ${_tglTeks(tanggal)}');
      HapticFeedback.mediumImpact();
      if (!mounted) return;
      pesan(context, kabarSimpan(!baru ? 'Izin guru diperbarui' : ganti.isEmpty ? 'Izin tercatat, tanpa perlu persetujuan' : 'Izin tercatat, pengganti mendapat tugasnya', masuk));
      setState(_kosongkan);
      await _muat();
    } catch (e) {
      debugPrint('izin guru simpan: $e');
      if (mounted) pesan(context, kabarGagal(e));
    }
    if (mounted) setState(() => menyimpan = false);
  }

  Future<void> _pilihButir(Dok i) async {
    final aksi = await showModalBottomSheet<String>(
      context: context,
      builder: (context) => SafeArea(
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          ListTile(key: const Key('izin-ubah'), leading: const Icon(Icons.edit_outlined), title: const Text('Ubah'), onTap: () => Navigator.pop(context, 'ubah')),
          ListTile(key: const Key('izin-hapus'), leading: const Icon(Icons.delete_outline), title: const Text('Hapus'), onTap: () => Navigator.pop(context, 'hapus')),
        ]),
      ),
    );
    if (!mounted || aksi == null) return;
    if (aksi == 'ubah') {
      setState(() {
        ubah = i;
        tanggal = '${i['tanggal']}';
        jenis = _jenis.containsKey(i['jenis']) ? '${i['jenis']}' : 'Izin';
        ganti = '${i['pengganti'] ?? ''}';
        alasan.text = '${i['alasan'] ?? ''}';
      });
      await _muat();
      return;
    }
    final ket = 'Izin guru ${i['jenis']} ${_tglTeks(i['tanggal'])}';
    if (!await yakin(context, 'Hapus data ini?', '$ket akan dihapus. Tercatat di riwayat perubahan.', 'Hapus')) return;
    try {
      await DataIzin.hapus(i, ket);
      if (!mounted) return;
      pesan(context, 'Data dihapus. Tercatat di riwayat perubahan.');
      if (ubah?['id'] == i['id']) setState(_kosongkan);
      await _muat();
    } catch (e) {
      debugPrint('izin guru hapus: $e');
      if (mounted) pesan(context, 'Belum terhapus. Periksa internet lalu coba lagi.');
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        body: Column(children: [
          Kepala(judul: ubah == null ? 'Izin Guru' : 'Ubah Izin Guru', bantuan: 'izinGuru', sub: 'Langsung tercatat, tanpa persetujuan'),
          const BarStatus(['izinGuru', 'staffEdit']),
          Expanded(
            child: ListView(key: const Key('izin-daftar'), padding: EdgeInsets.fromLTRB(12, 14, 12, 16 + ruangBawah(context)), children: [
              if (galat.isNotEmpty) Keadaan(galat, ikon: Icons.wifi_off, aksi: 'Coba lagi', ketuk: _muat),
              Kartu(judul: ubah == null ? 'Ajukan izin' : 'Ubah izin', anak: [
                const Text('Tanggal', style: gayaLabelIsian),
                const SizedBox(height: 6),
                TombolIsian(teks: _tglTeks(tanggal), ikon: Icons.calendar_today_outlined, ketuk: _pilihTanggal),
                const SizedBox(height: 14),
                const Text('Jenis', style: gayaLabelIsian),
                const SizedBox(height: 6),
                DeretPilih<String>(isi: [for (final e in _jenis.entries) (e.key, e.value)], nilai: jenis, pilih: (v) => setState(() => jenis = v)),
                const SizedBox(height: 14),
                const Text('Keterangan', style: gayaLabelIsian),
                const SizedBox(height: 6),
                TextField(key: const Key('izin-alasan'), controller: alasan, minLines: 2, maxLines: 4, decoration: hiasIsian('Misal: demam, ada acara keluarga')),
                const SizedBox(height: 14),
                IsianPilihan(
                  key: const Key('izin-pengganti'),
                  label: 'Digantikan oleh',
                  nilai: calon.containsKey(ganti) ? ganti : '',
                  petunjuk: 'Boleh dikosongkan. Tugas halaqah dan kelas hari itu muncul di Beranda penggantinya.',
                  isi: [('', 'Belum ada pengganti', ''), for (final e in calon.entries) (e.key, e.value, '')],
                  pilih: (v) => setState(() => ganti = v),
                ),
                TombolUtama(key: const Key('izin-simpan'), teks: ubah == null ? 'Simpan izin' : 'Simpan perubahan', ketuk: menyimpan || riwayat == null ? null : _simpan),
                if (ubah != null) TextButton(onPressed: () => setState(_kosongkan), child: const Text('Batal mengubah')),
              ]),
              const LabelBagian('Riwayat izin saya'),
              Kartu(anak: [
                if (riwayat == null && galat.isEmpty) const Center(child: CircularProgressIndicator()),
                if (riwayat != null && riwayat!.isEmpty) const Keadaan('Belum ada izin.', ikon: Icons.assignment_outlined),
                for (final i in riwayat ?? const <Dok>[])
                  BarisDaftar(
                    key: Key('izin-${i['id']}'),
                    ikon: Icons.event_busy_outlined,
                    judul: '${i['jenis']} · ${_tglTeks(i['tanggal'])}',
                    ket: '${'${i['alasan'] ?? ''}'.isEmpty ? '-' : i['alasan']}${nama[i['pengganti']] != null ? ' · digantikan ${nama[i['pengganti']]}' : ''} · ketuk untuk ubah/hapus',
                    ketuk: () => _pilihButir(i),
                  ),
              ]),
            ]),
          ),
        ]),
      );
}
