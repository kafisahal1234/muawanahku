// Admin memilih suara adzan untuk semua akun dan tamu (AturAdzan di src/adzan.js). Berkasnya diganti di penyimpanan pondok, lalu tiap HP mengunduhnya sendiri.
import 'dart:io';

import 'adzan.dart';
import 'alat_layar.dart';
import 'logika.dart' show L;
import 'bagian.dart';
import 'data.dart';
import 'gaya.dart';
import 'material.dart';
import 'pilih_berkas.dart';
import 'suara_kecil.dart';
import 'tema.dart';
import 'unggah.dart';

const maksAdzan = 6 * 1024 * 1024;

class LayarAturAdzan extends StatefulWidget {
  const LayarAturAdzan({super.key});
  @override
  State<LayarAturAdzan> createState() => _LayarAturAdzanState();
}

class _LayarAturAdzanState extends State<LayarAturAdzan> {
  void _segar() {
    if (mounted) setState(() {});
  }

  @override
  void initState() {
    super.initState();
    Adzan.berubah.addListener(_segar);
    Adzan.segarkan();
  }

  @override
  void dispose() {
    Adzan.berubah.removeListener(_segar);
    SuaraKecil.henti();
    super.dispose();
  }

  Future<void> _pilih(String jenis, String judul) async {
    final f = await PilihBerkas.ambil('suara');
    if (f == null || !mounted) return;
    final akhir = f.nama.toLowerCase().split('.').last;
    if (akhir != 'mp3' && akhir != 'm4a') return pesan(context, 'Pilih rekaman berformat MP3 atau M4A.');
    if (f.isi.length > maksAdzan) return pesan(context, 'Rekamannya terlalu besar. Paling besar 6 MB.');
    var nama = '';
    await lembar<void>(context, judul, (c, set) => [
          Text('${f.nama} · ${ukuranTeks(f.isi.length)}', style: const TextStyle(color: Warna.redup)),
          const SizedBox(height: 10),
          TombolUtama(teks: 'Dengarkan dulu', ikon: Icons.play_arrow, garis: true, ketuk: () async {
            if (!await SuaraKecil.putarBerkas(f.jalur) && c.mounted) pesan(context, 'Rekaman ini tidak bisa diputar. Pilih berkas lain.');
          }),
          const SizedBox(height: 12),
          IsianTeks(key: const Key('adzan-nama'), label: 'Nama muadzin', maks: 60, contoh: 'Misalnya Ustadz pondok', nilai: '', ubah: (v) => nama = v),
          TombolUtama(
            key: const Key('adzan-simpan'),
            teks: 'Pakai untuk semua akun',
            ketuk: () async {
              if (nama.trim().isEmpty) return pesan(context, 'Tulis nama muadzinnya dulu.');
              final ok = await simpan(context, () => Unggah.kirim('adzan/$jenis', File(f.jalur), akhir == 'mp3' ? 'audio/mpeg' : 'audio/mp4', meta: {'nama': Uri.encodeComponent(nama.trim()), 'oleh': '${Data.aktif?.id}'}), 'Suara adzan dipasang untuk semua akun');
              if (!ok) return;
              SuaraKecil.henti();
              await Adzan.segarkan();
              if (c.mounted) Navigator.pop(c);
            },
          ),
        ]);
    SuaraKecil.henti();
  }

  Future<void> _kosongkan(String jenis) async {
    if (!await tanya(context, 'Kosongkan suara adzan ini?', 'Semua akun kembali memakai pengingat biasa.', 'Kosongkan') || !mounted) return;
    if (await simpan(context, () => Unggah.hapusJalur('adzan/$jenis'), 'Suara adzan dikosongkan')) await Adzan.segarkan();
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Suara adzan',
        sub: () => 'Berlaku untuk semua akun dan tamu',
        kol: const [],
        isi: (context) => [
          if (!L.peranSaya.contains('admin'))
            const Keadaan('Hanya untuk Admin.', ikon: Icons.lock_outline)
          else ...[
            for (final (jenis, judul, ket) in jenisAdzan)
              Kartu(judul: judul, anak: [
                Text(ket, style: const TextStyle(fontSize: 13.5, color: Warna.redup)),
                const SizedBox(height: 8),
                if (Adzan.rekaman[jenis] case final Map r) ...[
                  BarisNilai('Muadzin', '${r['nama'] ?? ''}'),
                  BarisNilai('Ukuran', ukuranTeks((r['ukuran'] as num?)?.toInt() ?? 0)),
                  const SizedBox(height: 8),
                  TombolUtama(key: Key('ganti-$jenis'), teks: 'Ganti rekaman', ikon: Icons.upload_file_outlined, garis: true, ketuk: () => _pilih(jenis, judul)),
                  const SizedBox(height: 8),
                  TombolUtama(key: Key('kosong-$jenis'), teks: 'Kosongkan', ikon: Icons.delete_outline, garis: true, merah: true, ketuk: () => _kosongkan(jenis)),
                ] else ...[
                  const Text('Belum ada rekaman. Saat masuk waktu hanya ada pengingat biasa.'),
                  const SizedBox(height: 10),
                  TombolUtama(key: Key('pilih-$jenis'), teks: 'Pilih rekaman', ikon: Icons.upload_file_outlined, ketuk: () => _pilih(jenis, judul)),
                ],
              ]),
            const Catatan('Rekaman ini tersebar ke semua orang yang memakai aplikasi, jadi pilih yang memang boleh disebarkan. Paling aman rekaman ustadz pondok sendiri.'),
            const Catatan('MP3 atau M4A, paling besar 6 MB. HP lain mengambilnya sendiri saat aplikasinya dibuka.'),
          ],
        ],
      );
}
