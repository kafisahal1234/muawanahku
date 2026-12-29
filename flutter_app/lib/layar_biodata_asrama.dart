// Dua menu Asrama Saya: Biodata Santri (BiodataAsrama di src/s_profil.js) dan Kirim ringkasan ke wali (KirimRingkas di src/ringkas_bulan.js).
import 'dart:convert';

import 'package:flutter/material.dart';

import 'akun_wali.dart';
import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'gaya.dart';
import 'layar_cetak.dart';
import 'hp.dart';
import 'kesantrian.dart' show bukaWa, panggilan, salamWali, waNomor;
import 'layar_profil.dart' show FotoAkun, KotakCari;
import 'layar_wali.dart' show LayarBiodataAnanda, RingkasWali, bulanLalu, isiBiodata, jumlahBiodata, kolAnanda, ringkasWali;
import 'tema.dart';

const _tanpaAsrama = [Keadaan('Akun ini belum memegang asrama.')];

class LayarBiodataAsrama extends StatefulWidget {
  const LayarBiodataAsrama({super.key});
  @override
  State<LayarBiodataAsrama> createState() => _LayarBiodataAsramaState();
}

class _LayarBiodataAsramaState extends State<LayarBiodataAsrama> {
  String cari = '';
  int ke = 0;

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Biodata Santri',
        bantuan: 'biodataAsrama',
        kol: const ['santriEdit', 'asramaEdit', 'halaqahEdit'],
        kunciIsi: const Key('biodata-asrama'),
        sub: () {
          final a = L.asramaDari(Data.aktif!.id);
          return a == null ? '' : 'Asrama ${a['nama']}, ${L.santriAsrama(a['id']).length} santri';
        },
        isi: (context) {
          final a = L.asramaDari(Data.aktif!.id), q = cari.trim().toLowerCase();
          if (a == null) return _tanpaAsrama;
          final l = [for (final s in L.santriAsrama(a['id'])) if (q.isEmpty || '${s['nama']}'.toLowerCase().contains(q) || '${s['nis'] ?? ''}'.contains(q)) s];
          return [
            const Catatan('Lengkapi biodata dan foto santri asrama Anda. Data identitas tetap diubah Admin.'),
            KotakCari(petunjuk: 'Cari nama atau NIS', ubah: (v) => setState(() => cari = v)),
            const SizedBox(height: 10),
            Kartu(anak: [
              if (l.isEmpty) const Keadaan('Tidak ada santri yang cocok.'),
              for (final s in l)
                BarisDaftar(
                  key: Key('bio-${s['id']}'),
                  depan: FotoAkun(key: ValueKey('${s['id']}-$ke'), id: 's_${s['id']}', nama: '${s['nama']}'),
                  judul: '${s['nama']}',
                  ket: 'Kelas ${ada(s['kelas']) ? s['kelas'] : '-'}, biodata ${isiBiodata(s)}/$jumlahBiodata\nMasuk: NIS ${nisSantri(s).isEmpty ? '-' : nisSantri(s)}, sandi ${kodeHitung(s)}',
                  kanan: const Icon(Icons.chevron_right, color: Warna.redup),
                  ketuk: () async {
                    await buka<void>(context, LayarBiodataAnanda(santri: '${s['id']}'));
                    if (mounted) setState(() => ke++);
                  },
                ),
            ]),
          ];
        },
      );
}

String pesanRingkasBulan(Dok s, String bulan, RingkasWali r) =>
    "${salamWali(s)}\n\nBerikut ringkasan perkembangan ananda ${panggilan(s)} bulan *$bulan*:\n\n${[for (final (_, t, isi, __) in r.baris) '• $t: *$isi*'].join('\n')}\n\n${r.vonis}${r.catatan ? '\nAda hal yang ingin kami sampaikan langsung. Silakan hubungi kami bila Ayah/Bunda berkenan.' : ''}\n\nPerkembangan harian ananda bisa dilihat di aplikasi MuawanahQu (https://login.muawanahqu.com).\n\nJazakumullahu khairan.\nWassalamu'alaikum warahmatullahi wabarakatuh.";

class LayarKirimRingkas extends StatefulWidget {
  const LayarKirimRingkas({super.key});
  @override
  State<LayarKirimRingkas> createState() => _LayarKirimRingkasState();
}

class _LayarKirimRingkasState extends State<LayarKirimRingkas> {
  final ref = bulanLalu();
  late final _kunci = 'mq:ringkas-kirim:${Data.aktif!.id}:${ref.substring(0, 7)}';
  Set<String> terkirim = {};

  @override
  void initState() {
    super.initState();
    Hp.siap().then((_) {
      final t = Hp.teks(_kunci);
      if (mounted && t != null) setState(() => terkirim = {for (final x in jsonDecode(t) as List) '$x'});
    }).catchError((_) {});
  }

  Future<void> _kirim(Dok s, String bulan, RingkasWali r) async {
    await bukaWa(context, s['hpWali'], pesanRingkasBulan(s, bulan, r));
    if (!mounted) return;
    setState(() => terkirim.add('${s['id']}'));
    Hp.tulis(_kunci, jsonEncode([...terkirim]));
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Kirim ringkasan ke wali',
        bantuan: 'kirimRingkas',
        kol: kolAnanda,
        kunciIsi: const Key('kirim-ringkas'),
        sub: () {
          final a = L.asramaDari(Data.aktif!.id);
          return a == null ? '' : 'Asrama ${a['nama']}, ${L.periodeRange('bulanan', ref).label}';
        },
        isi: (context) {
          final a = L.asramaDari(Data.aktif!.id), rg = L.periodeRange('bulanan', ref);
          if (a == null) return _tanpaAsrama;
          final l = L.santriAsrama(a['id']), n = l.where((s) => terkirim.contains('${s['id']}')).length;
          return [
            Catatan('Ketuk Kirim untuk membuka WhatsApp wali dengan pesan ringkasan ${rg.label} yang sudah tersusun. Periksa dulu, lalu kirim dari WhatsApp. Ketuk nama santri untuk laporan PDF-nya.'),
            Kartu(anak: [
              Text('$n dari ${l.length} wali sudah dikirimi', style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
              const SizedBox(height: 6),
              Batang(l.isEmpty ? 0 : n / l.length * 100),
            ]),
            Kartu(anak: [
              if (l.isEmpty) const Keadaan('Belum ada santri di asrama ini.'),
              for (final s in l) _baris(s, rg.label, ringkasWali(s, rg)),
            ]),
            if ([for (final s in l) if (!ringkasWali(s, rg).kosong) '${s['id']}'] case final isi when isi.isNotEmpty)
              TombolUtama(
                key: const Key('ringkas-semua'),
                teks: 'Unduh laporan satu asrama (PDF)',
                ikon: Icons.download_rounded,
                garis: true,
                ketuk: () async => bukaCetak(context, 'Laporan ananda', Cetakan.ananda(isi, ref, nama: 'Laporan ${rg.label} Asrama ${a['nama']}'), sub: '${isi.length} santri, satu halaman tiap santri'),
              ),
            const Catatan('Tanda "Terkirim" hanya tersimpan di HP ini dan mulai dari nol tiap bulan.'),
          ];
        },
      );

  Widget _baris(Dok s, String bulan, RingkasWali r) {
    final sudah = terkirim.contains('${s['id']}'), wa = waNomor(s['hpWali']).isNotEmpty;
    return BarisDaftar(
      key: Key('ringkas-${s['id']}'),
      depan: Container(width: 10, height: 10, decoration: BoxDecoration(color: warnaNada(r.nada).$2, shape: BoxShape.circle)),
      judul: '${s['nama']}',
      ket: '${r.kosong ? 'Belum ada catatan bulan ini' : r.baris.first.$3}${wa ? '' : '\nNo. WA wali belum diisi'}',
      ketuk: r.kosong ? null : () => bukaCetak(context, 'Laporan ananda', Cetakan.ananda(['${s['id']}'], ref), sub: '${s['nama']}, $bulan'),
      kanan: OutlinedButton(
        onPressed: wa ? () => _kirim(s, bulan, r) : null,
        child: Text(sudah ? 'Terkirim' : 'Kirim', semanticsLabel: '${sudah ? 'Terkirim' : 'Kirim'} ${s['nama']}'),
      ),
    );
  }
}
