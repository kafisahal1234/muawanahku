// Halaman pembuka Infaq, Kabar Terbaru (laporan per bulan dan pemakaian dana), dan catatan pemakaian oleh Admin
// (src/infaq.js dan src/infaq_kabar.js). mk_infaqPakai/<id> {judul, ket, tgl, butir [{n, jml}], ts}.
import 'package:flutter/material.dart';

import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'gaya.dart';
import 'hp.dart';
import 'infaq.dart';
import 'layar_profil.dart' show inisial;
import 'tahfidz.dart' show idBaru;
import 'tema.dart';

const _sinyal = 'Belum bisa dimuat. Periksa sinyal, lalu buka lagi halaman ini.';
num jumlahButir(Object? l) => [for (final x in (l as List?) ?? const []) angka((x as Map)['jml']) ?? 0].fold(0, (a, b) => a + b);
String _bulan(String b) => '${L.namaBulan[int.parse(b.substring(5)) - 1]} ${b.substring(0, 4)}';

/// Awal bulan 11 bulan lalu (WIB): dari situ sampai sekarang = 12 bulan.
int mulaiLaporan(String hariIni) {
  final [y, m] = [for (final x in hariIni.split('-').take(2)) int.parse(x)];
  return DateTime.utc(y, m - 11).millisecondsSinceEpoch - 7 * 3600000;
}

/// Jumlah per bulan, terbaru dulu: (bulan "YYYY-MM", rupiah, banyak transaksi).
List<(String, num, int)> infaqPerBulan(Iterable<Dok> l) {
  final o = <String, (num, int)>{};
  for (final x in l) {
    final b = L.tglWib(x['ts']).substring(0, 7);
    final (j, n) = o[b] ?? (0, 0);
    o[b] = (j + (angka(x['jml']) ?? 0), n + 1);
  }
  return [for (final b in o.keys.toList()..sort((a, b) => b.compareTo(a))) (b, o[b]!.$1, o[b]!.$2)];
}

/// Tujuan infaq, dua tombol, dan riwayat. Yang pembayarannya belum selesai langsung ke langkah bayar.
class LayarInfaq extends StatefulWidget {
  const LayarInfaq({super.key, required this.wali});
  final bool wali;

  @override
  State<LayarInfaq> createState() => _LayarInfaqState();
}

class _LayarInfaqState extends State<LayarInfaq> {
  late Future<List<Dok>?> riwayat = Data.infaqTerbaru();
  int n = 20;

  Future<void> _isi() async {
    await buka<void>(context, LayarInfaqIsi(wali: widget.wali));
    if (mounted) setState(() => riwayat = Data.infaqTerbaru());
  }

  @override
  void initState() {
    super.initState();
    if (DrafInfaq.baca() != null) WidgetsBinding.instance.addPostFrameCallback((_) => mounted ? _isi() : null);
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        body: Column(children: [
          const Kepala(judul: 'Infaq', bantuan: 'infaq'),
          Expanded(
            child: ListView(key: const Key('infaq-pembuka'), padding: EdgeInsets.fromLTRB(12, 14, 12, 16 + MediaQuery.paddingOf(context).bottom), children: [
              Kartu(anak: [
                Row(children: [
                  Image.asset('assets/logo.png', width: 56, height: 56, semanticLabel: 'Logo MuawanahQu'),
                  const SizedBox(width: 14),
                  const Expanded(child: Text('Infaq Pengembangan MuawanahQu', style: TextStyle(fontSize: 19, height: 1.3, fontWeight: FontWeight.w700))),
                ]),
                const SizedBox(height: 12),
                const Text('Khusus untuk merawat dan mengembangkan aplikasi MuawanahQu: biaya server, perbaikan, dan fitur baru.', style: TextStyle(height: 1.55)),
                const SizedBox(height: 8),
                const Text.rich(TextSpan(children: [TextSpan(text: 'Insyaallah jadi amal jariyah: ', style: TextStyle(fontWeight: FontWeight.w700)), TextSpan(text: 'setiap hafalan yang dicatat dan ibadah yang terbantu, semoga pahalanya mengalir untuk Anda.')]), style: TextStyle(height: 1.55)),
                const SizedBox(height: 14),
                TombolUtama(key: const Key('infaq-sekarang'), teks: 'Infaq sekarang', ikon: Icons.favorite_border, ketuk: _isi),
                const SizedBox(height: 8),
                TombolUtama(key: const Key('infaq-kabar'), teks: 'Lihat kabar terbaru', ikon: Icons.newspaper_outlined, garis: true, ketuk: () => buka<void>(context, const LayarInfaqKabar())),
              ]),
              Kartu(judul: 'Riwayat Infaq', kanan: const Text('Terbaru', style: TextStyle(fontSize: 13, color: Warna.redup)), anak: [
                FutureBuilder(
                  future: riwayat,
                  builder: (context, s) {
                    if (s.connectionState != ConnectionState.done) return const Padding(padding: EdgeInsets.all(20), child: Center(child: CircularProgressIndicator()));
                    final l = s.data;
                    if (l == null) return const Keadaan('Riwayat belum bisa dimuat. Periksa sinyal, lalu coba lagi.', ikon: Icons.wifi_off);
                    if (l.isEmpty) return const Keadaan('Belum ada infaq yang tercatat. Infaq Anda bisa menjadi yang pertama.', ikon: Icons.favorite_border);
                    return Column(children: [
                      for (final x in l.take(n))
                        ListTile(
                          contentPadding: EdgeInsets.zero,
                          leading: CircleAvatar(radius: 23, backgroundColor: const Wl(0xFFE3F3EA), child: Text(inisial('${x['nama']}'), style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: Warna.hijau))),
                          title: Text('${x['nama']}', style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w700, color: Warna.hijau)),
                          subtitle: Text('Berinfaq sebesar ${rupiah(angka(x['jml']) ?? 0)}\n${L.fmtTgl(L.tglWib(x['ts']), false)}', style: const TextStyle(fontSize: 14, height: 1.45)),
                        ),
                      if (l.length > n) TextButton(onPressed: () => setState(() => n += 30), child: const Text('Tampilkan lagi')),
                    ]);
                  },
                ),
              ]),
            ]),
          ),
        ]),
      );
}

// ---------- Kabar Terbaru ----------
class LayarInfaqKabar extends StatefulWidget {
  const LayarInfaqKabar({super.key});
  @override
  State<LayarInfaqKabar> createState() => _LayarInfaqKabarState();
}

class _LayarInfaqKabarState extends State<LayarInfaqKabar> {
  String tab = 'laporan';
  late final laporan = Data.infaqTerbaru(sejak: mulaiLaporan(L.today()));

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Kabar Terbaru',
        bantuan: 'infaqKabar',
        sub: () => 'Infaq Pengembangan MuawanahQu',
        kol: const ['infaqPakai'],
        bawah: () => DeretPilih<String>(diKepala: true, isi: const [('laporan', 'Laporan'), ('pakai', 'Pemakaian Dana')], nilai: tab, pilih: (v) => setState(() => tab = v)),
        isi: (context) => tab == 'pakai' ? _pakai() : [
              FutureBuilder(
                future: laporan,
                builder: (context, s) {
                  if (s.connectionState != ConnectionState.done) return const Padding(padding: EdgeInsets.all(30), child: Center(child: CircularProgressIndicator()));
                  if (s.data == null) return const Keadaan(_sinyal, ikon: Icons.wifi_off);
                  final l = infaqPerBulan(s.data!), kini = L.today();
                  if (l.isEmpty) return const Keadaan('Belum ada infaq yang tercatat. Laporan tiap bulan muncul di sini.', ikon: Icons.newspaper_outlined);
                  return Column(children: [
                    for (final (i, (b, jml, kali)) in l.indexed)
                      _Garis(akhir: i == l.length - 1, judul: 'Laporan Infaq ${_bulan(b)}', ket: b == kini.substring(0, 7) ? 'Sampai ${L.fmtTgl(kini, false)}' : '1 sampai ${DateTime.utc(int.parse(b.substring(0, 4)), int.parse(b.substring(5)) + 1, 0).day} ${_bulan(b)}', baris: [
                        ('Total infaq', rupiah(jml)),
                        ('Total transaksi', titik(kali)),
                      ]),
                  ]);
                },
              ),
            ],
      );

  List<Widget> _pakai() {
    final l = catatanPakai();
    if (l.isEmpty) return const [Keadaan('Rincian pemakaian belum ada. Admin akan menuliskannya di sini.', ikon: Icons.newspaper_outlined)];
    return [
      for (final (i, x) in l.indexed)
        _Garis(akhir: i == l.length - 1, judul: '${x['judul']}', ket: L.fmtTgl('${x['tgl']}', false), isi: '${x['ket'] ?? ''}', baris: [
          for (final y in (x['butir'] as List?) ?? const []) ('${(y as Map)['n']}', rupiah(angka(y['jml']) ?? 0)),
        ], total: rupiah(jumlahButir(x['butir']))),
    ];
  }
}

List<Dok> catatanPakai() => [...L.all('infaqPakai')]..sort((a, b) => a['tgl'] == b['tgl'] ? (angka(b['ts']) ?? 0).compareTo(angka(a['ts']) ?? 0) : '${b['tgl']}'.compareTo('${a['tgl']}'));

class _Garis extends StatelessWidget {
  const _Garis({required this.judul, required this.ket, required this.baris, this.isi = '', this.total, this.akhir = false});
  final String judul, ket, isi;
  final String? total;
  final List<(String, String)> baris;
  final bool akhir;

  Widget _satu(String a, String b, {bool tebal = false}) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 7),
        child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Expanded(child: Text(a, style: TextStyle(fontSize: 15, height: 1.4, fontWeight: tebal ? FontWeight.w700 : FontWeight.w400))),
          const SizedBox(width: 12),
          Text(b, style: TextStyle(fontSize: 15, height: 1.4, fontWeight: tebal ? FontWeight.w700 : FontWeight.w600)),
        ]),
      );

  @override
  Widget build(BuildContext context) => Stack(children: [
        if (!akhir) const Positioned(left: 6, top: 30, bottom: 0, child: SizedBox(width: 2, child: ColoredBox(color: Warna.rel))),
        const Positioned(left: 1, top: 22, child: CircleAvatar(radius: 6, backgroundColor: Warna.hijau)),
        Padding(
          padding: const EdgeInsets.only(left: 24),
          child: Kartu(anak: [
            Text(judul, style: const TextStyle(fontSize: 16, height: 1.35, fontWeight: FontWeight.w700)),
            Text(ket, style: const TextStyle(fontSize: 13, color: Warna.redup)),
            if (isi.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 10), child: Text(isi, style: const TextStyle(fontSize: 14.5, height: 1.55))),
            const Divider(height: 20, color: Warna.garisTipis),
            for (final (a, b) in baris) _satu(a, b),
            if (total != null) ...[const Divider(height: 12, color: Warna.garisTipis), _satu('Total', total!, tebal: true)],
          ]),
        ),
      ]);
}

// ---------- isian Admin ----------
class LayarInfaqPakai extends StatelessWidget {
  const LayarInfaqPakai({super.key});

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Pemakaian Dana',
        bantuan: 'infaqPakai',
        sub: () => 'Tampil di Infaq, Kabar Terbaru',
        kol: const ['staffEdit', 'infaqPakai'],
        aksi: () => !L.peranSaya.contains('admin') ? null : TombolUtama(key: const Key('pakai-tambah'), teks: 'Catat pemakaian', ikon: Icons.add, ketuk: () => _ubah(context)),
        isi: (context) {
          if (!L.peranSaya.contains('admin')) return const [Keadaan('Halaman ini hanya untuk Admin.', ikon: Icons.lock_outline)];
          final l = catatanPakai();
          return [
            if (l.isEmpty) const Keadaan('Belum ada catatan. Tulis untuk apa saja dana infaq dipakai.', ikon: Icons.newspaper_outlined)
            else Kartu(anak: [for (final x in l) BarisDaftar(judul: '${x['judul']}', ket: L.fmtTgl('${x['tgl']}', false), kanan: Text(rupiah(jumlahButir(x['butir'])), style: const TextStyle(fontWeight: FontWeight.w700)), ketuk: () => _ubah(context, x))]),
          ];
        },
      );

  static Future<void> _ubah(BuildContext context, [Dok? x]) {
    final f = {'judul': '${x?['judul'] ?? ''}', 'ket': '${x?['ket'] ?? ''}', 'tgl': '${x?['tgl'] ?? L.today()}'};
    final b = [for (final y in (x?['butir'] as List?) ?? const []) (id: idBaru('b'), isi: <String, String>{'n': '${(y as Map)['n']}', 'jml': '${angka(y['jml']) ?? ''}'})];
    if (b.isEmpty) b.add((id: idBaru('b'), isi: {'n': '', 'jml': ''}));
    num nilai(String? t) => num.tryParse((t ?? '').replaceAll(RegExp(r'\D'), '')) ?? 0;
    return lembar<void>(context, x == null ? 'Catat pemakaian dana' : 'Ubah pemakaian dana', (c, set) => [
          IsianTeks(key: const Key('pakai-judul'), label: 'Judul', maks: 100, contoh: 'Contoh: Pemakaian dana Januari 2027', nilai: f['judul']!, ubah: (v) => f['judul'] = v),
          IsianTanggal(label: 'Tanggal', nilai: f['tgl']!, sampai: L.today(), ubah: (v) => set(() => f['tgl'] = v)),
          IsianTeks(label: 'Penjelasan', petunjuk: 'Boleh kosong', baris: 2, maks: 300, nilai: f['ket']!, ubah: (v) => f['ket'] = v),
          for (final (i, y) in b.indexed)
            Row(key: ValueKey(y.id), crossAxisAlignment: CrossAxisAlignment.start, children: [
              Expanded(flex: 5, child: IsianTeks(key: Key('pakai-n-$i'), label: 'Untuk apa', maks: 80, nilai: y.isi['n']!, ubah: (v) => y.isi['n'] = v)),
              const SizedBox(width: 8),
              Expanded(flex: 4, child: IsianTeks(key: Key('pakai-jml-$i'), label: 'Jumlah (Rp)', angka: true, maks: 9, nilai: y.isi['jml']!, ubah: (v) => set(() => y.isi['jml'] = v))),
              if (b.length > 1) Padding(padding: const EdgeInsets.only(top: 24), child: IconButton(tooltip: 'Hapus rincian ${i + 1}', icon: const Icon(Icons.close, size: 20), onPressed: () => set(() => b.removeAt(i)))),
            ]),
          if (b.length < 20) TextButton.icon(key: const Key('pakai-baris'), onPressed: () => set(() => b.add((id: idBaru('b'), isi: {'n': '', 'jml': ''}))), icon: const Icon(Icons.add, size: 19), label: const Text('Tambah rincian')),
          BarisNilai('Total', rupiah(b.fold<num>(0, (a, y) => a + nilai(y.isi['jml'])))),
          const SizedBox(height: 6),
          TombolUtama(
            key: const Key('pakai-simpan'),
            teks: 'Simpan',
            ketuk: () async {
              final butir = [for (final y in b) if (y.isi['n']!.trim().isNotEmpty || nilai(y.isi['jml']) > 0) {'n': y.isi['n']!.trim(), 'jml': nilai(y.isi['jml'])}];
              final salah = f['judul']!.trim().length < 3 ? 'Tulis judulnya dulu.' : butir.isEmpty ? 'Isi minimal satu rincian.' : butir.any((y) => y['n'] == '' || y['jml'] == 0) ? 'Tiap rincian perlu keterangan dan jumlahnya.' : '';
              if (salah.isNotEmpty) return pesan(context, salah);
              final ok = await simpan(context, () => Simpan.tulis('infaqPakai', '${x?['id'] ?? idBaru('pk')}', {'judul': f['judul']!.trim(), 'ket': f['ket']!.trim(), 'tgl': f['tgl'], 'butir': butir, 'ts': x?['ts'] ?? DateTime.now().millisecondsSinceEpoch}), 'Tersimpan');
              if (ok && c.mounted) Navigator.pop(c);
            },
          ),
          if (x != null) ...[
            const SizedBox(height: 8),
            TombolUtama(
              teks: 'Hapus',
              ikon: Icons.delete_outline,
              garis: true,
              merah: true,
              ketuk: () async {
                if (!await tanya(c, 'Hapus catatan ini?', 'Catatan pemakaian hilang dari Kabar Terbaru dan tidak bisa dikembalikan.', 'Hapus') || !context.mounted) return;
                if (await simpan(context, () => Simpan.buang('infaqPakai', '${x['id']}'), 'Dihapus') && c.mounted) Navigator.pop(c);
              },
            ),
          ],
        ]);
  }
}

// ---------- ajakan saat membuka Games, Kitab, dan Tajwid: paling banyak 3 kali sehari ----------
class DenganAjakan extends StatefulWidget {
  const DenganAjakan({super.key, required this.wali, required this.child});
  final bool wali;
  final Widget child;

  static const _kunci = 'mq:infaq-kali', maks = 3;
  static int kali() {
    final x = (Hp.teks(_kunci) ?? '').split(':');
    return x.length == 2 && x[0] == L.today() ? int.tryParse(x[1]) ?? 0 : 0;
  }

  static Future<void> catat() => Hp.tulis(_kunci, '${L.today()}:${kali() + 1}');

  @override
  State<DenganAjakan> createState() => _DenganAjakanState();
}

class _DenganAjakanState extends State<DenganAjakan> {
  @override
  void initState() {
    super.initState();
    if (infaqDiAplikasi && !Data.contoh) WidgetsBinding.instance.addPostFrameCallback((_) => _ajak());
  }

  Future<void> _ajak() async {
    await Hp.siap();
    if (DenganAjakan.kali() >= DenganAjakan.maks) return;
    await Future<void>.delayed(const Duration(milliseconds: 700));
    if (!mounted || !(ModalRoute.of(context)?.isCurrent ?? false)) return; // sudah pindah atau ada lembar lain
    await DenganAjakan.catat();
    if (mounted) await ajakInfaq(context, wali: widget.wali);
  }

  @override
  Widget build(BuildContext context) => widget.child;
}

Future<void> ajakInfaq(BuildContext context, {required bool wali}) => lembar<void>(context, 'MuawanahQu milik kita bersama', (c, _) => [
      const Icon(Icons.favorite, size: 40, color: Wt(0xFFD42E22)),
      const SizedBox(height: 10),
      const Text('Kita pakai bersama, mari kita jaga bersama. Sedikit dari Anda, insyaallah jadi amal jariyah.', textAlign: TextAlign.center, style: TextStyle(fontSize: 15, height: 1.55)),
      const SizedBox(height: 16),
      TombolUtama(
        key: const Key('ajak-infaq'),
        teks: 'Infaq sekarang',
        ikon: null,
        ketuk: () async {
          Navigator.pop(c);
          await buka<void>(context, LayarInfaq(wali: wali));
        },
      ),
      TextButton(key: const Key('ajak-nanti'), onPressed: () => Navigator.pop(c), child: const Text('Nanti saja')),
    ]);
