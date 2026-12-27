// Pantauan Santri untuk Mudir (src/s_pantauan.js): siapa yang di luar pondok, riwayat izin, dan pelanggaran.
// Mudir hanya menerima rekapan pelanggaran, jadi rincian BAP tampil hanya bagi akun yang berhak membacanya.
import 'package:flutter/material.dart';

import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'gaya.dart';
import 'kesantrian.dart';
import 'layar_kesantrian.dart' show LayarIzinSantri;
import 'panel.dart';
import 'sehat.dart' show bapRentang;
import 'tema.dart';

class LayarPantauan extends StatefulWidget {
  const LayarPantauan({super.key});

  @override
  State<LayarPantauan> createState() => _LayarPantauanState();
}

class _LayarPantauanState extends State<LayarPantauan> {
  final p = Periode();
  late final lingkup = L.mudirPondok(L.peranSaya, Data.aktif!.mudirPondok) ?? const ['29', '21'];
  late String pil = lingkup.length > 1 ? 'all' : lingkup.first;
  bool semuaBap = false;

  @override
  void initState() {
    super.initState();
    p.addListener(_segar);
  }

  void _segar() => setState(() {});

  @override
  void dispose() {
    p.dispose();
    super.dispose();
  }

  String _id(Dok s) => 'Kelas ${s['kelas']} · ${L.asrama(s['asrama'])?['nama'] ?? 'tanpa asrama'}';

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Pantauan Santri',
        bantuan: 'pantauanSantri',
        sub: () => '${pil == 'all' ? 'Semua pondok' : 'Pondok $pil'} · ${lingkup.length == 1 ? 'Mudir Pondok ${lingkup.first}' : 'Mudir'}',
        kol: ['santriEdit', 'staffEdit', 'halaqahEdit', 'asramaEdit', 'kalender', 'izin', 'rekapPimpinan', if (aksesBap) 'bap'],
        bawah: lingkup.length < 2 ? null : () => DeretPilih<String>(diKepala: true, isi: const [('all', 'Semua'), ('29', 'Pondok 29'), ('21', 'Pondok 21')], nilai: pil, pilih: (v) => setState(() => pil = v)),
        kunciIsi: const Key('pantauan-isi'),
        isi: _isi,
      );

  List<Widget> _isi(BuildContext context) {
    final pondok = pil == 'all' ? lingkup : [pil], rg = p.rg, rh = L.rentangHitung(p.rg);
    Dok? s(Dok x) => switch (L.santri(x['santri'])) { final Dok a when pondok.contains(L.pondokSantriDok(a)) => a, _ => null };
    final luar = [for (final i in L.izinAktif()) if (s(i) != null) i]..sort((a, b) => L.terlambat(a) != L.terlambat(b) ? (L.terlambat(a) ? -1 : 1) : '${a['kembali']}'.compareTo('${b['kembali']}'));
    final telat = luar.where(L.terlambat).length;
    final riwayat = [for (final i in L.all('izin')) if (i['status'] != 'aktif' && s(i) != null && L.dalam(L.tglWib(i['keluar']), rh)) i]..sort((a, b) => '${b['keluar']}'.compareTo('${a['keluar']}'));
    final bap = [if (aksesBap) for (final b in L.all('bap')) if (s(b) != null && L.dalam(b['tanggal'], rh)) b]..sort((a, b) => '${b['tanggal']}'.compareTo('${a['tanggal']}'));
    final r = bapRentang(pondok, rh.dari, rh.sampai), nBap = aksesBap ? bap.length : r.ringan + r.sedang + r.berat;
    final poin = aksesBap ? ([for (final x in L.daftarSantri) if (pondok.contains(L.pondokSantriDok(x)) && poinSantri(x['id']) > 0) (s: x, n: poinSantri(x['id']))]..sort((a, b) => b.n - a.n)) : const <({Dok s, int n})>[];
    return [
      DeretAngka([('Di luar pondok', '${luar.length}', null, luar.isEmpty ? 'green' : 'gold'), ('Belum kembali', '$telat', null, telat > 0 ? 'red' : 'green'), ('Pelanggaran', '$nBap', null, nBap > 0 ? 'red' : 'green')]),
      const SizedBox(height: 12),
      Kartu(judul: 'Sedang di luar pondok', kanan: Pil('${luar.length}', nada: luar.isEmpty ? 'green' : 'gold'), anak: [
        if (luar.isEmpty) const Text('Semua santri sedang di pondok.', style: TextStyle(color: Warna.redup)),
        for (final i in luar)
          () {
            final x = s(i)!, t = L.terlambat(i), hari = t ? ((L.kini() - (L.waktu(i['kembali']) ?? L.kini())) / 864e5).round() : 0;
            return BarisDaftar(
              judul: '${x['nama']}',
              ket: '${_id(x)}\nKeluar ${L.fmtDT(i['keluar'])}\nBatas kembali ${L.fmtDT(i['kembali'])}${ada(i['alasan']) ? '\n${t ? '${i['jenis']} · ' : ''}${i['alasan']}' : ''}',
              kanan: Pil(t ? 'Terlambat ${hari < 1 ? 1 : hari} hari' : '${i['jenis']}', nada: t || i['jenis'] == 'Skorsing' ? 'red' : 'gold'),
              ketuk: () => buka<void>(context, LayarIzinSantri(id: '${i['id']}')),
            );
          }(),
      ]),
      PilihPeriode(p: p),
      Kartu(judul: 'Pelanggaran', kanan: Pil('$nBap', nada: nBap > 0 ? 'red' : 'green'), anak: [
        if (nBap == 0) const Text('Tidak ada pelanggaran pada periode ini.', style: TextStyle(color: Warna.redup)),
        if (nBap > 0 && !aksesBap) ...[
          BarisNilai('Ringan', '${r.ringan}'),
          BarisNilai('Sedang', '${r.sedang}'),
          BarisNilai('Berat', '${r.berat}'),
          BarisNilai('Jumlah poin', '${r.poin}'),
        ],
        if (!aksesBap) const Catatan('Pimpinan menerima rekapnya. Nama dan rincian ada pada para Wadir.'),
        for (final b in semuaBap ? bap : bap.take(8))
          BarisDaftar(
            judul: '${s(b)!['nama']}',
            ket: '${_id(s(b)!)} · ${L.fmtTgl('${b['tanggal']}')}\n${b['pelanggaranNama'] ?? 'Pelanggaran'}${ada(b['tingkat']) ? ' (${b['tingkat']})' : ''}\nTindakan: ${namaTindakan(b['tindakan'] as Map?)}',
            kanan: Pil('${b['poin'] ?? 0} poin', nada: 'red'),
          ),
        if (bap.length > 8) TextButton(onPressed: () => setState(() => semuaBap = !semuaBap), child: Text(semuaBap ? 'Ringkas' : 'Lihat semua (${bap.length})')),
      ]),
      Kartu(judul: 'Sudah pulang & kembali', kanan: Pil('${riwayat.length}', nada: 'blue'), anak: [
        if (riwayat.isEmpty) const Text('Belum ada izin yang selesai pada periode ini.', style: TextStyle(color: Warna.redup)),
        for (final i in riwayat)
          BarisDaftar(
            judul: '${s(i)!['nama']}',
            ket: '${_id(s(i)!)} · ${i['jenis']}\n${L.fmtDT(i['keluar'])} – ${L.fmtDT(i['kembaliAktual'] ?? i['kembali'])}',
            kanan: Pil(i['telat'] == true ? 'Kembali telat' : 'Tepat waktu', nada: i['telat'] == true ? 'red' : 'green'),
          ),
      ]),
      if (aksesBap)
        Kartu(judul: 'Poin pelanggaran tertinggi', kanan: Pil('${poin.length}', nada: 'muted'), anak: [
          if (poin.isEmpty) const Keadaan('Belum ada santri dengan poin pelanggaran.', ikon: Icons.shield_outlined),
          for (final (i, x) in poin.take(10).indexed) BarisDaftar(judul: '${i + 1}. ${x.s['nama']}', ket: _id(x.s), kanan: Pil('${x.n} poin', nada: x.n >= 50 ? 'red' : 'gold')),
        ]),
    ];
  }
}
