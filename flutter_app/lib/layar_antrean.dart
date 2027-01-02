// Status sambungan di bawah kepala layar, dan daftar isian yang belum terkirim.
import 'dart:async';

import 'alat_layar.dart';
import 'antrean.dart';
import 'bagian.dart';
import 'data.dart';
import 'gaya.dart';
import 'material.dart';
import 'riwayat.dart';
import 'sambungan.dart';
import 'simpanan.dart';
import 'unggah.dart' show GagalUnggah;
import 'waktu.dart' show ymd;

export 'antrean.dart';

const teksAntre = 'Tersimpan di HP ini dan terkirim sendiri saat ada sinyal.';

/// Kalimat sesudah menyimpan. [masuk] = [Antrean.masuk] sebelum menyimpan; bertambah = isiannya menunggu sinyal.
String kabarSimpan(String berhasil, int masuk) => Antrean.masuk > masuk ? '${berhasil.replaceFirst(RegExp(r'\.$'), '')}. $teksAntre' : berhasil;

/// Kalimat untuk isian yang gagal disimpan.
String kabarGagal(Object e) => switch (e) {
      IsianBentrok() => e.pesan,
      GagalUnggah() => e.pesan,
      BelumTersambung() => 'Data di layar ini belum yang terbaru, jadi belum bisa disimpan. Tunggu tersambung ke internet, lalu coba lagi.',
      _ => '$e'.contains('permission-denied') ? 'Akun ini tidak berhak menyimpan data tersebut.' : 'Belum tersimpan. Periksa internet lalu coba lagi.',
    };

/// Alasan server belum menerima isian bernomor [id].
String alasanIsian(String id) => Antrean.isi.where((x) => x.id == id).firstOrNull?.pesan ?? '';

/// Kalimat sesudah menyimpan absen. Yang ditolak dikeluarkan dari antrean karena orangnya langsung diberi tahu.
String pesanAbsen(Halaqah h, String sesi, HasilKirim r) {
  final id = '${h.id}_${ymd(h.tanggal)}_$sesi', alasan = alasanIsian(id);
  if (r == HasilKirim.bentrok || r == HasilKirim.ditolak) Antrean.buangNomor(id);
  return switch (r) {
    HasilKirim.terkirim => 'Absen $sesi tersimpan',
    HasilKirim.antre => 'Absen $sesi: $teksAntre',
    HasilKirim.bentrok => 'Absen $sesi sudah diisi lebih dulu. Isian Anda tidak disimpan.',
    HasilKirim.ditolak => alasan,
  };
}

/// "hari ini pukul 07.10", "kemarin pukul 20.05", "28/12 pukul 06.00" (WIB).
String umurData(DateTime t, DateTime kini) {
  DateTime wib(DateTime x) => x.toUtc().add(const Duration(hours: 7));
  final a = wib(t), b = wib(kini);
  String dua(int n) => '$n'.padLeft(2, '0');
  final beda = DateTime.utc(b.year, b.month, b.day).difference(DateTime.utc(a.year, a.month, a.day)).inDays;
  return '${beda == 0 ? 'hari ini' : beda == 1 ? 'kemarin' : '${dua(a.day)}/${dua(a.month)}'} pukul ${dua(a.hour)}.${dua(a.minute)}';
}

/// Satu baris di bawah kepala layar: isian yang belum terkirim dan umur data [kol]. Tidak tampil bila semuanya beres.
class BarStatus extends StatelessWidget {
  const BarStatus(this.kol, {super.key, this.tepi = EdgeInsets.zero});
  final List<String> kol;
  final EdgeInsets tepi;

  static final _pantau = Listenable.merge([Antrean.berubah, Simpanan.berubah, Sambungan.putus]);

  @override
  Widget build(BuildContext context) => ListenableBuilder(
        listenable: _pantau,
        builder: (context, _) {
          final cek = Antrean.perluDicek, tunggu = Antrean.menunggu, umur = Simpanan.umur(kol), putus = Sambungan.putus.value;
          if (cek == 0 && tunggu == 0 && umur == null) return const SizedBox.shrink();
          final (latar, warna, _) = warnaNada(cek > 0 ? 'red' : 'gold');
          final teks = [
            if (cek > 0) '$cek isian perlu dicek',
            if (tunggu > 0) '$tunggu isian menunggu dikirim',
            if (umur != null) '${putus ? 'Tanpa internet. ' : ''}Data terakhir ${umurData(umur, DateTime.now())}',
          ].join(' · ');
          final adaIsian = cek + tunggu > 0;
          return Padding(
            padding: tepi,
            child: Material(
              color: latar,
              borderRadius: tepi == EdgeInsets.zero ? null : BorderRadius.circular(14),
              child: InkWell(
                key: const Key('bar-status'),
                borderRadius: BorderRadius.circular(14),
                onTap: () async {
                  if (adaIsian) return LayarAntrean.buka(context);
                  final ok = await Sambungan.coba();
                  if (context.mounted) pesan(context, ok ? 'Sudah tersambung' : 'Belum ada internet. Data terakhir di HP tetap bisa dilihat.');
                },
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                  child: Row(children: [
                    Icon(cek > 0 ? Icons.error_outline : adaIsian ? Icons.schedule : Icons.wifi_off, size: 18, color: warna),
                    const SizedBox(width: 10),
                    Expanded(child: Text(teks, style: TextStyle(fontSize: 13, height: 1.35, fontWeight: FontWeight.w700, color: warna))),
                    Icon(adaIsian ? Icons.chevron_right : Icons.refresh, size: 18, color: warna),
                  ]),
                ),
              ),
            ),
          );
        },
      );
}

class LayarAntrean extends StatefulWidget {
  const LayarAntrean({super.key});

  static Future<void> buka(BuildContext context) => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => const LayarAntrean()));

  @override
  State<LayarAntrean> createState() => _LayarAntreanState();
}

class _LayarAntreanState extends State<LayarAntrean> {
  bool sibuk = false;

  @override
  void initState() {
    super.initState();
    unawaited(_otomatis());
  }

  /// Membuka daftar ini langsung mencoba mengirim; tidak perlu tombol.
  Future<void> _otomatis() async {
    if (Antrean.menunggu > 0 && await Sambungan.coba()) await Antrean.kirimSemua();
  }

  Future<void> _kirim(Isian x) async {
    setState(() => sibuk = true);
    await Antrean.cobaLagi(x);
    if (!mounted) return;
    setState(() => sibuk = false);
    if (Sambungan.putus.value) pesan(context, 'Belum ada internet. Isian tetap aman di HP ini.');
  }

  Future<void> _buang(Isian x) async {
    if (!await tanya(context, 'Buang isian ini?', '${x.judul}. Isian ini belum ada di server, jadi akan hilang.', 'Buang')) return;
    Antrean.buang(x);
  }

  Future<void> _paksa(Isian x) async {
    setState(() => sibuk = true);
    await Antrean.pakaiIsianSaya(x);
    if (mounted) setState(() => sibuk = false);
  }

  Widget _kartu(Isian x) {
    final masalah = x.status != StatusIsian.menunggu;
    return Kartu(anak: [
      Row(children: [
        Expanded(child: Text(x.judul, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700, height: 1.3))),
        const SizedBox(width: 8),
        Pil(masalah ? 'Perlu dicek' : 'Menunggu', nada: masalah ? 'red' : 'gold'),
      ]),
      const SizedBox(height: 4),
      Text('Diisi ${umurData(DateTime.fromMillisecondsSinceEpoch(x.ts), DateTime.now())}', style: const TextStyle(fontSize: 13, color: redup)),
      if (x.pesan.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 8), child: Text(x.pesan, style: const TextStyle(fontSize: 13.5, height: 1.4))),
      const SizedBox(height: 6),
      Wrap(spacing: 4, children: [
        if (x.status == StatusIsian.ditolak) TextButton(onPressed: sibuk ? null : () => _kirim(x), child: const Text('Coba kirim lagi')),
        if (x.jenis == 'ubah' && x.awal != null && x.status == StatusIsian.bentrok) TextButton(onPressed: sibuk ? null : () => _paksa(x), child: const Text('Pakai isian saya')),
        if (x.jenis == 'absen' && x.status == StatusIsian.bentrok)
          TextButton(onPressed: () => Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => LayarUbahAbsen(col: x.col, id: x.id))), child: const Text('Lihat yang tersimpan')),
        TextButton(key: Key('buang-${x.id}'), onPressed: sibuk ? null : () => _buang(x), child: const Text('Buang')),
      ]),
    ]);
  }

  @override
  Widget build(BuildContext context) => ValueListenableBuilder(
        valueListenable: Antrean.berubah,
        builder: (context, _, __) {
          final l = Antrean.isi;
          return Scaffold(
            body: Column(children: [
              Kepala(judul: 'Isian belum terkirim', sub: l.isEmpty ? null : '${l.length} isian di HP ini'),
              Expanded(
                child: ListView(padding: EdgeInsets.fromLTRB(12, 14, 12, 16 + ruangBawah(context)), children: [
                  if (l.isEmpty)
                    const Keadaan('Semua isian sudah terkirim.', ikon: Icons.check_circle_outline)
                  else ...[
                    const Catatan('Isian ini aman di HP dan terkirim sendiri saat ada sinyal.'),
                    for (final x in l) _kartu(x),
                  ],
                ]),
              ),
            ]),
          );
        },
      );
}
