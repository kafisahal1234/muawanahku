// Santri datang kembali atau waktunya ditambah (hitungan-kehadiran.md bagian "Kelonggaran mencatat kembali"; permintaan pemilik 31 Des 2026 07.51 dan 07.54).
// Terlambat dihitung dari jam tiba, bukan dari jam menekan. Menambah waktu mengubah batas di surat yang sama, jadi absen tetap terisi dari suratnya.
import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'gaya.dart';
import 'kesantrian.dart';
import 'material.dart';
import 'pilih_santri.dart';
import 'tema.dart';

String _geser(String wib, Duration d) => DateTime.parse('${wib}Z').add(d).toIso8601String().substring(0, 16);

/// Pilihan cepat menambah waktu, dihitung dari batas lama.
List<(String, String)> pilihanTambah(Dok i) {
  final b = dariIso(i['kembali']);
  const j = Duration(hours: 1), h = Duration(days: 1);
  return [for (final (t, d) in i['jenis'] == 'Keluar' ? [('+1 jam', j), ('+3 jam', j * 3), ('+1 hari', h)] : [('+1 hari', h), ('+2 hari', h * 2), ('+3 hari', h * 3)]) (t, _geser(b, d))];
}

/// Isi surat sesudah waktunya ditambah.
Dok isiTambah(Dok i, String batas, String alasan) => {
      'kembali': keIso(batas),
      'perpanjang': [...?(i['perpanjang'] as List?), {'dari': i['kembali'], 'ke': keIso(batas), 'alasan': alasan.trim(), 'oleh': Data.aktif!.id, 'ts': DateTime.now().millisecondsSinceEpoch}],
    };

bool bolehCatatKembali(Dok i) => i['status'] == 'aktif' && !Data.aktif!.wali && Data.aktif!.peran.contains('wadir_kesantrian') && dalamPondok(Data.aktif!.pondok, i['santri']);

Future<void> lembarKembali(BuildContext context, Dok i) {
  final sakit = i['sebab'] == 'sakit'; // sakitnya apa tidak ditanyakan di HP
  final lewat = L.lewatBatas(i), telat = L.terlambat(i), batas = dariIso(i['kembali']), kini = wibKini(), nama = L.namaSantri(i['santri']);
  final cepat = [for (final x in pilihanTambah(i)) if (x.$2.compareTo(kini) > 0) x];
  var pilih = telat ? 'telat' : 'tepat', ubahJam = false, baru = '', alasan = '';
  var tepat = lewat ? batas : kini, tiba = L.kini() - (L.waktu(i['kembali']) ?? 0) < 3 * 3600000 ? kini : '';

  Future<void> tulis(BuildContext c, Dok Function(Dok x) isi, String ket, String kabar, {bool urung = false}) async {
    final x = L.get('izin', '${i['id']}'); // bisa jadi sudah dicatat orang lain
    if (x == null || x['status'] != 'aktif' || x['kembali'] != i['kembali']) {
      Navigator.pop(c);
      return pesan(context, x?['status'] == 'aktif' ? 'Batas kembalinya baru saja diubah. Buka lagi.' : 'Izin ini sudah dicatat kembali.');
    }
    final lama = {'kembali': x['kembali'], 'perpanjang': x['perpanjang'] ?? const []};
    if (!await simpan(context, () => Simpan.tulis('izin', '${i['id']}', isi(x), gabung: true, ket: '$ket $nama'), kabar)) return;
    if (c.mounted) Navigator.pop(c);
    if (urung && context.mounted) pesanUrung(context, kabar, () => simpan(context, () => Simpan.tulis('izin', '${i['id']}', lama, gabung: true, ket: 'Batal tambah waktu $nama'), 'Batas kembali seperti semula'));
  }

  Future<void> catat(BuildContext c, String jam) => tulis(c, (x) {
        final iso = keIso(jam);
        return {'status': 'kembali', 'kembaliAktual': iso, 'telat': telatTiba(x, iso), 'kembaliOleh': Data.aktif!.id, 'kembaliTs': DateTime.now().millisecondsSinceEpoch};
      }, 'Catat kembali', telatTiba(i, keIso(jam)) ? 'Tercatat kembali, terlambat' : 'Tercatat kembali tepat waktu');

  return lembar<void>(context, nama, (c, set) {
    Widget pil(String k, IconData ikon, String judul, String ket) {
      final on = pilih == k;
      return Padding(
        padding: const EdgeInsets.only(bottom: 8),
        child: Semantics(
          selected: on,
          button: true,
          child: Material(
            color: on ? warnaNada('green').$1 : Warna.kartu,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14), side: BorderSide(color: on ? WarnaDasar.selesai : Warna.rel, width: on ? 1.5 : 1)),
            child: InkWell(
              key: Key('ck-$k'),
              borderRadius: BorderRadius.circular(14),
              onTap: () => set(() => pilih = k),
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Row(children: [
                  Container(width: 36, height: 36, decoration: BoxDecoration(color: on ? WarnaDasar.selesai : warnaNada('green').$1, borderRadius: BorderRadius.circular(10)), child: Icon(ikon, size: 20, color: on ? Colors.white : Warna.redup)),
                  const SizedBox(width: 12),
                  Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(judul, style: const TextStyle(fontSize: 15.5, height: 1.35, fontWeight: FontWeight.w700)), Text(ket, style: const TextStyle(fontSize: 13, height: 1.4, color: Warna.redup))])),
                ]),
              ),
            ),
          ),
        ),
      );
    }

    Widget salah(String t) => Padding(padding: const EdgeInsets.only(bottom: 10), child: Text(t, style: const TextStyle(fontSize: 13, height: 1.4, fontWeight: FontWeight.w600, color: Warna.merah)));
    final keluar = dariIso(i['keluar']), akhir = wibKini(const Duration(minutes: 10));
    final galat = switch (pilih) {
      'tepat' => tepat.compareTo(keluar) < 0 || tepat.compareTo(akhir) > 0
          ? 'Jam tiba tidak boleh sebelum jam keluar (${L.fmtDT(i['keluar'])}) atau setelah saat ini.'
          : tepat.compareTo(batas) > 0 ? 'Jam ini lewat dari batas kembali. Pilih Terlambat.' : null,
      'telat' => tiba.isEmpty
          ? null
          : tiba.compareTo(akhir) > 0 ? 'Jam tiba tidak boleh sesudah saat ini.' : tiba.compareTo(batas) <= 0 ? 'Jam ini belum lewat dari batas kembali. Pilih Tepat waktu.' : null,
      _ => baru.isEmpty ? null : baru.compareTo(batas) <= 0 || baru.compareTo(kini) <= 0 ? 'Waktu baru harus sesudah ${baru.compareTo(batas) <= 0 ? 'batas yang lama' : 'saat ini'}.' : null,
    };
    return [
      Text.rich(TextSpan(text: 'Batas kembali ', children: [TextSpan(text: L.fmtDT(i['kembali']), style: const TextStyle(fontWeight: FontWeight.w700))]), style: const TextStyle(fontSize: 14, height: 1.4)),
      const SizedBox(height: 10),
      if (lewat) ...[pil('tepat', Icons.check, 'Tepat waktu', 'Datang sebelum batas kembali'), pil('telat', Icons.schedule, 'Terlambat', 'Datang sesudah batas kembali')] else pil('tepat', Icons.check, 'Sudah kembali', 'Santri sudah tiba di pondok'),
      if (i['jenis'] != 'Skorsing') pil('tambah', Icons.event_outlined, 'Tambah waktu', 'Belum datang, ada keperluan mendesak'),
      const SizedBox(height: 8),
      if (pilih == 'tepat')
        ubahJam
            ? IsianWaktu(key: const Key('ck-jam'), label: 'Jam tiba di pondok', nilai: tepat, ubah: (v) => set(() => tepat = v))
            : Row(children: [
                Flexible(child: Text.rich(TextSpan(text: 'Jam tiba tercatat ', children: [TextSpan(text: L.fmtDT(keIso(tepat)), style: const TextStyle(fontWeight: FontWeight.w700))]), style: const TextStyle(fontSize: 14))),
                TextButton(key: const Key('ck-ubah'), onPressed: () => set(() => ubahJam = true), child: const Text('Ubah')),
              ])
      else if (pilih == 'telat')
        IsianWaktu(key: const Key('ck-tiba'), label: 'Jam tiba di pondok', nilai: tiba, ubah: (v) => set(() => tiba = v), petunjuk: 'Isi jam santri benar-benar tiba, bukan jam Anda mencatat.')
      else ...[
        const Text('Tambah berapa lama', style: gayaLabelIsian),
        const SizedBox(height: 6),
        if (cepat.isNotEmpty) DeretPilih<String>(isi: [for (final (t, v) in cepat) (v, t)], nilai: baru, pilih: (v) => set(() => baru = v)),
        const SizedBox(height: 12),
        IsianWaktu(key: const Key('ck-batas'), label: 'Batas kembali yang baru', nilai: baru, ubah: (v) => set(() => baru = v)),
        if (!sakit) IsianTeks(key: const Key('ck-alasan'), label: 'Alasan', nilai: alasan, maks: 200, contoh: 'Misal: kakek ananda wafat', ubah: (v) => set(() => alasan = v)),
      ],
      if (galat != null) salah(galat),
      const SizedBox(height: 4),
      TombolUtama(
        key: const Key('ck-simpan'),
        ikon: Icons.check,
        teks: switch (pilih) { 'tepat' => 'Simpan', 'telat' => 'Simpan, terlambat', _ => 'Tambah waktu' },
        ketuk: galat != null || (pilih == 'telat' && tiba.isEmpty) || (pilih == 'tambah' && (baru.isEmpty || !sakit && alasan.trim().isEmpty))
            ? null
            : () => pilih == 'tambah'
                ? tulis(c, (x) => isiTambah(x, baru, sakit ? 'Sakit' : alasan), 'Tambah waktu izin', 'Waktu ditambah sampai ${L.fmtDT(keIso(baru))}. Suratnya ikut berubah.', urung: true)
                : catat(c, pilih == 'telat' ? tiba : tepat),
      ),
    ];
  });
}
