// Izin Guru: langsung tercatat tanpa persetujuan, dengan pengganti (boleh kosong) dan riwayat sendiri.
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'absen.dart';
import 'bagian.dart';
import 'data.dart';
import 'gaya.dart';
import 'tema.dart';
import 'waktu.dart';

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

  void _kosongkan() {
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
      final baru = ubah == null;
      await DataIzin.simpan(ubah, tanggal: tanggal, jenis: jenis, alasan: alasan.text.trim(), pengganti: ganti, ket: 'Izin guru $jenis ${_tglTeks(tanggal)}');
      HapticFeedback.mediumImpact();
      if (!mounted) return;
      pesan(context, !baru ? 'Izin guru diperbarui' : (ganti.isEmpty ? 'Izin tercatat, tanpa perlu persetujuan' : 'Izin tercatat. Pengganti mendapat tugasnya.'));
      setState(_kosongkan);
      await _muat();
    } catch (e) {
      debugPrint('izin guru simpan: $e');
      if (mounted) pesan(context, 'Belum tersimpan. Periksa internet lalu coba lagi.');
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
          Expanded(
            child: ListView(key: const Key('izin-daftar'), padding: const EdgeInsets.fromLTRB(12, 14, 12, 16), children: [
              if (galat.isNotEmpty) Keadaan(galat, ikon: Icons.wifi_off, aksi: 'Coba lagi', ketuk: _muat),
              Kartu(judul: ubah == null ? 'Ajukan izin' : 'Ubah izin', anak: [
                OutlinedButton.icon(
                  onPressed: _pilihTanggal,
                  style: OutlinedButton.styleFrom(minimumSize: const Size.fromHeight(48), foregroundColor: Warna.tinta),
                  icon: const Icon(Icons.event, size: 18),
                  label: Text('Tanggal: ${_tglTeks(tanggal)}'),
                ),
                const SizedBox(height: 10),
                Wrap(spacing: 8, children: [
                  for (final e in _jenis.entries) ChoiceChip(key: Key('izin-jenis-${e.key}'), label: Text(e.value), selected: jenis == e.key, onSelected: (_) => setState(() => jenis = e.key)),
                ]),
                const SizedBox(height: 10),
                TextField(key: const Key('izin-alasan'), controller: alasan, minLines: 2, maxLines: 4, decoration: const InputDecoration(labelText: 'Keterangan', hintText: 'Misal: demam, ada acara keluarga', border: OutlineInputBorder())),
                const SizedBox(height: 12),
                DropdownButtonFormField<String>(
                  key: ValueKey('ganti-$ganti-${calon.length}'),
                  initialValue: calon.containsKey(ganti) ? ganti : '',
                  isExpanded: true,
                  decoration: const InputDecoration(labelText: 'Digantikan oleh', helperText: 'Boleh dikosongkan. Tugas hari itu muncul di Beranda penggantinya.', helperMaxLines: 3, border: OutlineInputBorder()),
                  items: [
                    const DropdownMenuItem(value: '', child: Text('Belum ada pengganti')),
                    for (final e in calon.entries) DropdownMenuItem(value: e.key, child: Text(e.value, overflow: TextOverflow.ellipsis)),
                  ],
                  onChanged: (v) => setState(() => ganti = v ?? ''),
                ),
                const SizedBox(height: 12),
                FilledButton.icon(
                  key: const Key('izin-simpan'),
                  onPressed: menyimpan || riwayat == null ? null : _simpan,
                  style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(48)),
                  icon: const Icon(Icons.check),
                  label: Text(menyimpan ? 'Menyimpan…' : (ubah == null ? 'Simpan izin' : 'Simpan perubahan')),
                ),
                if (ubah != null) TextButton(onPressed: () => setState(_kosongkan), child: const Text('Batal mengubah')),
              ]),
              Kartu(judul: 'Riwayat izin saya', anak: [
                if (riwayat == null && galat.isEmpty) const Center(child: CircularProgressIndicator()),
                if (riwayat != null && riwayat!.isEmpty) const Text('Belum ada izin.', style: TextStyle(color: Warna.redup)),
                for (final i in riwayat ?? const <Dok>[])
                  Material(
                    type: MaterialType.transparency,
                    child: ListTile(
                    key: Key('izin-${i['id']}'),
                    contentPadding: EdgeInsets.zero,
                    title: Text('${i['jenis']} · ${_tglTeks(i['tanggal'])}', style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
                    subtitle: Text('${'${i['alasan'] ?? ''}'.isEmpty ? '-' : i['alasan']}${nama[i['pengganti']] != null ? ' · digantikan ${nama[i['pengganti']]}' : ''} · ketuk untuk ubah/hapus', style: const TextStyle(fontSize: 12.5)),
                    trailing: const Icon(Icons.chevron_right),
                    onTap: () => _pilihButir(i),
                  )),
              ]),
            ]),
          ),
        ]),
      );
}
