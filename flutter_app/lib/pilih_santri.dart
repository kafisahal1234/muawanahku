// Pemilih santri dan pemilih tanggal + jam (WIB) yang dipakai banyak formulir.

import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'material.dart';
import 'tema.dart';

/// Lembar cari santri; hasil id santri.
Future<String?> pilihSantri(BuildContext context, List<Dok> list, {String judul = 'Pilih santri'}) {
  var q = '';
  final urut = [...list]..sort((a, b) => '${a['nama']}'.compareTo('${b['nama']}'));
  return lembar<String>(context, judul, (c, set) {
    final k = q.trim().toLowerCase(), l = [for (final s in urut) if (k.isEmpty || '${s['nama']} ${s['panggilan'] ?? ''} ${s['nis'] ?? ''} ${s['kelas']}'.toLowerCase().contains(k)) s];
    return [
      TextField(key: const Key('cari-santri'), autofocus: list.length > 12, decoration: hiasIsian('Cari nama, NIS, atau kelas').copyWith(prefixIcon: const Icon(Icons.search)), onChanged: (v) => set(() => q = v)),
      const SizedBox(height: 8),
      if (l.isEmpty) const Keadaan('Santri tidak ditemukan.'),
      for (final s in l.take(60)) BarisDaftar(key: Key('santri-${s['id']}'), judul: '${s['nama']}', ket: 'Kelas ${s['kelas']} · ${L.asrama(s['asrama'])?['nama'] ?? 'Belum ada asrama'}', ketuk: () => Navigator.pop(c, '${s['id']}')),
      if (l.length > 60) const Catatan('Ketik nama untuk mempersempit daftar.'),
    ];
  });
}

class IsianSantri extends StatelessWidget {
  const IsianSantri({super.key, required this.list, required this.nilai, required this.pilih, this.label = 'Santri', this.tetap = false});
  final List<Dok> list;
  final String nilai, label;
  final void Function(String) pilih;
  final bool tetap;

  @override
  Widget build(BuildContext context) {
    final s = nilai.isEmpty ? null : L.santri(nilai);
    return Padding(
      padding: const EdgeInsets.only(bottom: 14),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(label, style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700)),
        const SizedBox(height: 6),
        if (tetap)
          Text('${s?['nama'] ?? ''} · Kelas ${s?['kelas'] ?? ''}', style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600))
        else
          TombolIsian(key: const Key('pilih-santri'), teks: s == null ? 'Pilih santri' : '${s['nama']} · Kelas ${s['kelas']}', kosong: s == null, ketuk: () async {
            final id = await pilihSantri(context, list);
            if (id != null) pilih(id);
          }),
      ]),
    );
  }
}

/// Tanggal dan jam WIB; nilai "YYYY-MM-DDTHH:mm".
class IsianWaktu extends StatelessWidget {
  const IsianWaktu({super.key, required this.label, required this.nilai, required this.ubah, this.petunjuk});
  final String label, nilai;
  final String? petunjuk;
  final void Function(String) ubah;

  @override
  Widget build(BuildContext context) {
    final t = nilai.isEmpty ? L.today() : nilai.substring(0, 10), j = nilai.length < 16 ? '08:00' : nilai.substring(11, 16);
    Future<void> jam(String tgl) async {
      final x = await showTimePicker(context: context, initialTime: TimeOfDay(hour: int.parse(j.substring(0, 2)), minute: int.parse(j.substring(3))), helpText: label, builder: (c, w) => MediaQuery(data: MediaQuery.of(c).copyWith(alwaysUse24HourFormat: true), child: w!));
      if (x != null) ubah('${tgl}T${'${x.hour}'.padLeft(2, '0')}:${'${x.minute}'.padLeft(2, '0')}');
    }

    return Padding(
      padding: const EdgeInsets.only(bottom: 14),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(label, style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700)),
        const SizedBox(height: 6),
        Row(children: [
          Expanded(
            flex: 3,
            child: TombolIsian(teks: nilai.isEmpty ? 'Pilih tanggal' : L.fmtTgl(t), ikon: Icons.calendar_today_outlined, ketuk: () async {
              final d = await showDatePicker(context: context, initialDate: DateTime.parse(t), firstDate: DateTime(2026), lastDate: DateTime(2031, 12, 31), helpText: label);
              if (d == null || !context.mounted) return;
              final h = '${d.year}-${'${d.month}'.padLeft(2, '0')}-${'${d.day}'.padLeft(2, '0')}';
              nilai.isEmpty ? await jam(h) : ubah('${h}T$j'); // belum ada isinya: tanggal dan jam dipilih berurutan
            }),
          ),
          const SizedBox(width: 8),
          Expanded(
            flex: 2,
            child: TombolIsian(teks: nilai.isEmpty ? 'Jam' : j.replaceAll(':', '.'), ikon: Icons.schedule, ketuk: () => jam(t)),
          ),
        ]),
        if (petunjuk != null) Padding(padding: const EdgeInsets.only(top: 4), child: Text(petunjuk!, style: const TextStyle(fontSize: 12, color: Warna.redup))),
      ]),
    );
  }
}

/// Pilihan satu dari daftar panjang (select di web).
class IsianPilihan extends StatelessWidget {
  const IsianPilihan({super.key, required this.label, required this.nilai, required this.isi, required this.pilih, this.contoh = 'Pilih', this.petunjuk});
  final String label, contoh;
  final String nilai;
  final String? petunjuk;
  final List<(String, String, String)> isi; // nilai, teks, keterangan
  final void Function(String) pilih;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(bottom: 14),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(label, style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700)),
          const SizedBox(height: 6),
          TombolIsian(
            kosong: !isi.any((x) => x.$1 == nilai),
            teks: isi.where((x) => x.$1 == nilai).firstOrNull?.$2 ?? contoh,
            ketuk: () async {
              final v = await lembar<String>(context, label, (c, _) => [
                    for (final (k, t, d) in isi) BarisDaftar(key: Key('opsi-$k'), judul: t, ket: d, kanan: k == nilai ? const Icon(Icons.check, color: Warna.hijau) : null, ketuk: () => Navigator.pop(c, k)),
                  ]);
              if (v != null) pilih(v);
            },
          ),
          if (petunjuk != null) Padding(padding: const EdgeInsets.only(top: 4), child: Text(petunjuk!, style: const TextStyle(fontSize: 12, color: Warna.redup))),
        ]),
      );
}
