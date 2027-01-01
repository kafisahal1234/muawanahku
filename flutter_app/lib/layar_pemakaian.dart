// Pantauan untuk Admin: siapa yang memakai aplikasi, kesalahan aplikasi di HP pengguna, biaya, dan HP yang masuk ke tiap akun
// (src/pantauan_aplikasi.js, galat.js, perangkat.js, harga.js). Datanya dikirim web dan aplikasi HP (lib/catat.dart).
import 'package:flutter/services.dart';

import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'data_web.dart' show bantuanLayar;
import 'gaya.dart';
import 'infaq.dart' show rupiah;
import 'layar_master.dart' show sandiReset;
import 'layar_profil.dart' show KotakCari, jabatanStaf;
import 'layar_situs.dart' show DaftarSekali, waktuRelatif;
import 'logika.dart' show sidik;
import 'material.dart';
import 'tema.dart';

const _induk = ['santriEdit', 'staffEdit', 'halaqahEdit', 'asramaEdit', 'kalender'];
const _mulaiCatat = '2026-12-23'; // hari pertama pemakaian dicatat
const _jenis = {'staff': 'Ustadz', 'wali': 'Wali santri', 'tamu': 'Tamu', 'masuk': 'Layar masuk'};
const _bulan = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
String _namaBln(String b) => '${_bulan[int.parse(b.substring(5)) - 1]} ${b.substring(0, 4)}';
String _besar(num n) => n >= 1e6 ? '${fmtAngka((n / 1e5).round() / 10)} juta' : n >= 1e4 ? '${ribuan(n / 1e3)} ribu' : ribuan(n);
String ribuan(num n) => rupiah(n.round()).replaceFirst(RegExp(r'^Rp\s*'), '');

String lamaPakai(num d) => d < 60 ? 'kurang dari 1 menit' : d < 3600 ? '${(d / 60).round()} menit' : '${d ~/ 3600} jam${(d % 3600 / 60).round() > 0 ? ' ${(d % 3600 / 60).round()} menit' : ''}';

(String, String) _orang(String pelaku, Object? jenis) {
  if (jenis == 'wali') {
    final s = L.santri(pelaku.length > 2 ? pelaku.substring(2) : '');
    return (s == null ? 'Wali santri' : 'Wali ${s['nama']}', s == null ? 'Akun sudah tidak ada' : 'Kelas ${s['kelas']}');
  }
  if (jenis == 'tamu') return ('Tamu', 'Tanpa akun');
  final s = L.staf(pelaku);
  return (s == null ? 'Akun dihapus' : '${s['nama']}', s == null ? '' : jabatanStaf(s).join(', '));
}

const _redup = TextStyle(fontSize: 13, height: 1.45, color: Warna.redup), _tebal = TextStyle(fontSize: 16, height: 1.35, fontWeight: FontWeight.w700);

// ================= PEMAKAIAN: hitungan (diuji di test/pantauan_test.dart) =================
typedef Pemakai = ({Object? jenis, num detik, int buka, int hari, String akhir});
typedef Pemakaian = ({Map<String, Pemakai> per, Map<String, Set<String>> hari, List<(String, int)> menu});

/// Isi mk_pakai pada [mulai] sampai [ini]: per pelaku, per hari, dan menu yang paling banyak dibuka (menurut banyaknya orang).
Pemakaian hitungPemakaian(List<Dok> l, String mulai, String ini) {
  final per = <String, Pemakai>{}, hari = <String, Set<String>>{}, menu = <String, (int, Set<String>)>{};
  for (var t = mulai; t.compareTo(ini) <= 0; t = L.addDays(t, 1)) {
    if (t.compareTo(_mulaiCatat) >= 0) hari[t] = {};
  }
  for (final x in l) {
    final p = '${x['pelaku']}';
    var kena = false;
    for (final e in ((x['h'] as Map?) ?? const {}).entries) {
      final t = '${x['bln']}-${e.key}', v = e.value as Map, o = per[p];
      if (!hari.containsKey(t)) continue;
      kena = true;
      hari[t]!.add(p);
      per[p] = (jenis: x['jenis'], detik: (o?.detik ?? 0) + (angka(v['d']) ?? 0), buka: (o?.buka ?? 0) + (angka(v['b']) ?? 0).toInt(), hari: (o?.hari ?? 0) + 1, akhir: o != null && o.akhir.compareTo(t) > 0 ? o.akhir : t);
    }
    if (!kena) continue;
    for (final e in ((x['mn'] as Map?) ?? const {}).entries) {
      final nama = bantuanLayar['${e.key}']?.$1;
      if (nama == null) continue;
      final o = menu[nama] ?? (0, <String>{});
      menu[nama] = (o.$1 + (angka(e.value) ?? 0).toInt(), o.$2..add(p));
    }
  }
  final m = menu.entries.toList()..sort((a, b) => b.value.$2.length != a.value.$2.length ? b.value.$2.length - a.value.$2.length : b.value.$1 - a.value.$1);
  return (per: per, hari: hari, menu: [for (final e in m.take(15)) (e.key, e.value.$2.length)]);
}

typedef GrupGalat = ({String sig, String pesan, String lokasi, String stack, int n, Set<String> hp, Set<String> akun, Set<String> jenis, Set<String> layar, Set<String> versi, num ts, List<String> dok});

/// Kesalahan yang sama dari banyak HP menjadi satu, yang terbaru di atas.
List<GrupGalat> kelompokGalat(List<Dok> l) {
  final g = <String, GrupGalat>{};
  for (final d in l) {
    final sig = '${d['id']}'.split('_').first, o = g[sig];
    Set<String> isi(Set<String>? a, Object? b) => {...?a, if (ada(b)) '$b'};
    g[sig] = (
      sig: sig, pesan: o?.pesan ?? '${d['pesan'] ?? ''}', lokasi: o?.lokasi ?? '${d['lokasi'] ?? ''}', stack: o?.stack ?? '${d['stack'] ?? ''}', //
      n: (o?.n ?? 0) + (angka(d['n']) ?? 1).toInt(), hp: isi(o?.hp, d['hp']), akun: isi(o?.akun, d['akun']), jenis: isi(o?.jenis, d['jenis']), layar: isi(o?.layar, d['layar']), versi: isi(o?.versi, d['versi']),
      ts: [(o?.ts ?? 0), (angka(d['ts']) ?? 0)].reduce((a, b) => a > b ? a : b), dok: [...?o?.dok, '${d['id']}'],
    );
  }
  return g.values.toList()..sort((a, b) => b.ts.compareTo(a.ts));
}

// harga acuan untuk perkiraan (src/harga.js): dolar per 1 juta token [masuk, keluar], naik mulai Januari 2027
const _hargaAi = {'gemini-3.6-flash': [.75, 3.75, 1.5, 7.5], 'gemini-3.8-flash': [.75, 3.75, 1.5, 7.5], 'gemini-3.5-flash-lite': [.3, 2.5], 'gemini-2.5-flash': [.3, 2.5]};
const _kurs = 18400, _jatahDb = {'r': 50000, 'w': 20000, 'd': 20000}, _hargaDb = {'r': .03, 'w': .09, 'd': .01};
double rupiahAi(String model, num i, num o, String bln) {
  final h = _hargaAi[model] ?? _hargaAi['gemini-3.6-flash']!, b = bln.compareTo('2027-01') >= 0 && h.length > 2 ? 2 : 0;
  return (i * h[b] + o * h[b + 1]) / 1e6 * _kurs;
}

double rupiahDb(Map hari) => [for (final k in _jatahDb.keys) (((angka(hari[k]) ?? 0) - _jatahDb[k]!).clamp(0, double.infinity)) / 1e5 * _hargaDb[k]!].fold(0.0, (a, b) => a + b) * _kurs;

// ================= PANTAUAN APLIKASI =================
// Pengguna, Galat, dan Biaya halaman sendiri, dibuka dari Pantauan & Riwayat (permintaan pemilik 1 Jan 2027, sama dengan web).

/// Tautan notifikasi lama menyebut tabnya.
Widget layarPantau([Object? tab]) => switch (tab) { 'galat' => const LayarPantauGalat(), 'biaya' => const LayarPantauBiaya(), _ => const LayarPantauPengguna() };

class LayarPantauGalat extends StatelessWidget {
  const LayarPantauGalat({super.key});

  @override
  Widget build(BuildContext context) => LayarData(judul: 'Galat', bantuan: 'laporanGalat', sub: () => 'Kesalahan aplikasi di HP pengguna', kol: _induk, isi: (_) => const [_TabGalat()]);
}

class LayarPantauBiaya extends StatelessWidget {
  const LayarPantauBiaya({super.key});

  @override
  Widget build(BuildContext context) => LayarData(judul: 'Biaya', bantuan: 'pantauBiaya', sub: () => 'Tagihan Google, database, dan AI', kol: _induk, isi: (_) => const [_TabBiaya()]);
}

/// Batang per hari; ketuk satu batang untuk melihat angkanya.
class _Grafik extends StatefulWidget {
  const _Grafik(this.data, this.satuan, {super.key, this.batas});
  final List<({num n, String ket, String pendek})> data;
  final String satuan;
  final num? batas;

  @override
  State<_Grafik> createState() => _GrafikState();
}

class _GrafikState extends State<_Grafik> {
  late int p = widget.data.length - 1;

  @override
  Widget build(BuildContext context) {
    final d = widget.data, i = p.clamp(0, d.length - 1), puncak = d.fold<num>(1, (a, x) => x.n > a ? x.n : a), b = widget.batas, garis = b != null && puncak > b * .5, maks = garis && b > puncak ? b : puncak, tiap = (d.length / 6).ceil();
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      const SizedBox(height: 10),
      Text('${ribuan(d[i].n)} ${widget.satuan}, ${d[i].ket}', style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600)),
      const SizedBox(height: 8),
      SizedBox(
        height: 110,
        child: Stack(children: [
          Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            for (final (j, x) in d.indexed)
              Expanded(
                child: Semantics(
                  button: true,
                  label: '${x.ket}: ${ribuan(x.n)} ${widget.satuan}',
                  child: GestureDetector(
                    behavior: HitTestBehavior.opaque,
                    onTap: () => setState(() => p = j),
                    child: Align(
                      alignment: Alignment.bottomCenter,
                      child: FractionallySizedBox(
                        widthFactor: .7,
                        heightFactor: x.n == 0 ? 0 : (x.n / maks).clamp(.02, 1).toDouble(),
                        child: DecoratedBox(decoration: BoxDecoration(color: j == i ? Warna.hijau : Warna.hijau.withValues(alpha: .35), borderRadius: const BorderRadius.vertical(top: Radius.circular(4)))),
                      ),
                    ),
                  ),
                ),
              ),
          ]),
          if (garis) Positioned(left: 0, right: 0, bottom: 110 * (b / maks).clamp(0, 1).toDouble(), child: Container(height: 1.5, color: Warna.emas)),
        ]),
      ),
      const SizedBox(height: 4),
      Row(children: [for (final (j, x) in d.indexed) if ((d.length - 1 - j) % tiap == 0) Expanded(child: Text(x.pendek, maxLines: 1, textAlign: TextAlign.right, style: const TextStyle(fontSize: 11.5, color: Warna.redup)))]),
      if (garis) Text('Garis emas: jatah gratis ${ribuan(b)} per hari.', style: _redup),
    ]);
  }
}

const _rentang = [(1, 'Hari ini'), (7, '7 hari'), (30, '30 hari'), (90, '3 bulan')], _kelompok = ['staff', 'wali', 'tamu'];
int _hariPilih = 7; // jangka waktu terakhir, dipakai juga oleh halaman rincian
String _kapan(int n) => n == 1 ? 'hari ini' : n == 90 ? '3 bulan terakhir' : '$n hari terakhir';

/// Catatan pemakaian per bulan, diingat 5 menit supaya pindah halaman tidak membaca ulang database.
final _ingat = <String, (int, List<Dok>)>{};
Future<List<Dok>> _bacaPakai(int n) async {
  final ini = L.today(), bln = {for (var t = L.addDays(ini, 1 - n); t.compareTo(ini) <= 0; t = L.addDays(t, 1)) t.substring(0, 7)};
  final kunci = '${Data.uid}', kini = DateTime.now().millisecondsSinceEpoch, perlu = [for (final b in bln) if (_ingat['$kunci$b'] case final x? when kini - x.$1 < 300000) null else b].nonNulls.toList();
  if (perlu.isNotEmpty) {
    final l = await Data.cari('pakai', 'bln', perlu);
    for (final b in perlu) {
      _ingat['$kunci$b'] = (kini, [for (final x in l) if (x['bln'] == b) x]);
    }
  }
  return [for (final b in bln) ...?_ingat['$kunci$b']?.$2];
}

typedef IsiKelompok = ({List<MapEntry<String, Pemakai>> sudah, List<String> belum});

/// Yang sudah dan yang belum membuka aplikasi dalam satu kelompok; jumlahnya selalu sama dengan daftar namanya.
IsiKelompok isiKelompok(Pemakaian h, String jenis) => (
      sudah: [for (final e in h.per.entries) if (e.value.jenis == jenis) e]..sort((a, b) => b.value.detik.compareTo(a.value.detik)),
      belum: [for (final id in jenis == 'staff' ? L.daftarStaf.map((s) => '${s['id']}') : jenis == 'wali' ? L.daftarSantri.map((s) => 'w_${s['id']}') : const <String>[]) if (!h.per.containsKey(id)) id],
    );

Widget _orangBesar(int n, String ket) => Text.rich(TextSpan(children: [TextSpan(text: ribuan(n), style: TextStyle(fontSize: 32, height: 1.2, fontWeight: FontWeight.w800, color: Warna.hijau)), TextSpan(text: '  $ket', style: const TextStyle(fontSize: 15))]));

class LayarPantauPengguna extends StatefulWidget {
  const LayarPantauPengguna({super.key});

  @override
  State<LayarPantauPengguna> createState() => _LayarPantauPenggunaState();
}

class _LayarPantauPenggunaState extends State<LayarPantauPengguna> {
  int hari = _hariPilih;
  bool semua = false;

  Widget _sekarang() => DaftarSekali(
        muat: () => Data.terbaru('hadir', 'ts', 300, sejak: L.kini() - 7 * 60000),
        isi: (context, l, segar) {
          final per = <String, Dok>{};
          for (final x in l) {
            if (x['on'] != true || L.kini() - (angka(x['ts']) ?? 0) >= 7 * 60000) continue;
            final k = ada(x['pelaku']) ? '${x['pelaku']}' : 't_${x['id']}', o = per[k];
            if (o == null || (angka(x['sejak']) ?? 0) < (angka(o['sejak']) ?? 0)) per[k] = x;
          }
          final nama = [for (final e in per.entries) if (e.value['jenis'] != 'tamu') e], tamu = per.length - nama.length;
          return [
            Kartu(judul: 'Sedang membuka aplikasi', kanan: IconButton(tooltip: 'Muat ulang', onPressed: segar, icon: const Icon(Icons.refresh)), anak: [
              if (per.isEmpty) const Text('Tidak ada yang sedang membuka aplikasi.', style: _redup) else _orangBesar(per.length, 'orang'),
              for (final e in nama.take(semua ? 200 : 5)) _barisDua(_orang(e.key, e.value['jenis']).$1, 'sejak ${L.fmtJam(e.value['sejak'])}'),
              if (tamu > 0) _barisDua('$tamu tamu', 'tanpa akun'),
              if (nama.length > 5 && !semua) TextButton(onPressed: () => setState(() => semua = true), child: Text('Lihat semua (${nama.length})')),
            ]),
          ];
        },
      );

  Widget _barisDua(String a, String b) => Padding(padding: const EdgeInsets.symmetric(vertical: 6), child: Row(children: [Expanded(child: Text(a, style: const TextStyle(fontSize: 14.5))), const SizedBox(width: 10), Text(b, style: _redup)]));

  Widget _barisKelompok(BuildContext context, Pemakaian h, String j) {
    final g = isiKelompok(h, j), n = g.sudah.length, total = n + g.belum.length;
    return InkWell(
      key: Key('kelompok-$j'),
      onTap: () => buka<void>(context, LayarPantauKelompok(jenis: j)),
      child: Padding(
        padding: const EdgeInsets.symmetric(vertical: 11),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Row(children: [
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(_jenis[j]!, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600)),
                Text(j == 'tamu' ? '${ribuan(n)} orang, tanpa akun' : '${ribuan(n)} dari ${ribuan(total)} akun', style: _redup),
              ]),
            ),
            const Icon(Icons.chevron_right, color: Warna.redup),
          ]),
          if (j != 'tamu') ...[const SizedBox(height: 6), Batang(total == 0 ? 0 : n / total * 100)],
        ]),
      ),
    );
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Pengguna',
        bantuan: 'pantauPengguna',
        sub: () => 'Siapa saja yang membuka aplikasi',
        kol: _induk,
        isi: (context) {
          final ini = L.today(), mulai = L.addDays(ini, 1 - hari);
          return [
            _sekarang(),
            DaftarSekali(
              key: ValueKey('pakai$hari'),
              muat: () => _bacaPakai(hari),
              isi: (context, l, _) {
                final h = hitungPemakaian(l, mulai, ini), detik = h.per.values.fold<num>(0, (a, x) => a + x.detik), nHari = h.per.values.fold<int>(0, (a, x) => a + x.hari);
                final batang = <({num n, String ket, String pendek})>[];
                if (hari == 90) {
                  final pekan = <String, Set<String>>{};
                  for (final e in h.hari.entries) {
                    (pekan[L.weekStart(e.key)] ??= {}).addAll(e.value);
                  }
                  batang.addAll([for (final e in pekan.entries) (n: e.value.length, ket: 'pekan ${L.fmtShort(e.key)}', pendek: L.fmtShort(e.key))]);
                } else {
                  batang.addAll([for (final e in h.hari.entries) (n: e.value.length, ket: L.fmtTgl(e.key), pendek: L.fmtShort(e.key))]);
                }
                return [
                  Kartu(judul: 'Yang membuka aplikasi', anak: [
                    DeretPilih<int>(isi: _rentang, nilai: hari, pilih: (v) => setState(() => hari = _hariPilih = v)),
                    const SizedBox(height: 10),
                    _orangBesar(h.per.length, hari == 1 ? 'orang hari ini' : 'orang dalam ${_kapan(hari)}'),
                    const SizedBox(height: 4),
                    for (final j in _kelompok) ...[Divider(height: 1, color: Warna.garisTipis), _barisKelompok(context, h, j)],
                    if (nHari > 0) Text('Rata-rata dipakai ${lamaPakai(detik / nHari)} per orang dalam sehari.', style: _redup),
                  ]),
                  if (hari > 1 && batang.length > 1)
                    Kartu(judul: hari == 90 ? 'Jumlah orang tiap pekan' : 'Jumlah orang tiap hari', anak: [
                      _Grafik(batang, 'orang', key: ValueKey(hari)),
                      if (mulai.compareTo(_mulaiCatat) < 0) Padding(padding: const EdgeInsets.only(top: 6), child: Text('Pemakaian mulai dicatat ${L.fmtTgl(_mulaiCatat, false)}.', style: _redup)),
                    ]),
                ];
              },
            ),
            GrupBaris([
              BarisMenu(judul: 'Menu yang paling banyak dibuka', ket: 'Urut dari yang paling ramai', ikon: Icons.bar_chart, nada: 'teal', ketuk: () => buka<void>(context, const LayarPantauMenu())),
              BarisMenu(judul: 'HP yang masuk ke tiap akun', ket: 'Lihat jenis HP dan keluarkan HP yang hilang', ikon: Icons.smartphone, nada: 'slate', ketuk: () => buka<void>(context, const LayarPemakaianAkun())),
            ]),
          ];
        },
      );
}

/// Siapa yang sudah dan belum membuka aplikasi dalam satu kelompok.
class LayarPantauKelompok extends StatefulWidget {
  const LayarPantauKelompok({super.key, required this.jenis});
  final String jenis;

  @override
  State<LayarPantauKelompok> createState() => _LayarPantauKelompokState();
}

class _LayarPantauKelompokState extends State<LayarPantauKelompok> {
  final int hari = _hariPilih;
  String tab = 'ya', q = '';
  int n = 30;
  IsiKelompok? g;
  Map<String, String> tamu = const {};
  late final String ini = L.today();

  Future<List<Dok>> _muat() async {
    final l = await _bacaPakai(hari);
    if (widget.jenis == 'tamu') tamu = {for (final x in await Data.terbaru('tamu', 'terakhir', 500)) if (ada(x['nama'])) 't_${x['id']}': '${x['nama']}'};
    final isi = isiKelompok(hitungPemakaian(l, L.addDays(ini, 1 - hari), ini), widget.jenis);
    if (mounted) setState(() => g = isi); // jumlahnya tampil di kepala
    return l;
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: _jenis[widget.jenis]!,
        bantuan: 'pantauKelompok',
        sub: () => 'Yang membuka aplikasi ${_kapan(hari)}',
        kol: _induk,
        bawah: () => widget.jenis == 'tamu' ? null : DeretPilih<String>(diKepala: true, isi: [('ya', g == null ? 'Sudah' : 'Sudah (${g!.sudah.length})'), ('belum', g == null ? 'Belum' : 'Belum (${g!.belum.length})')], nilai: tab, pilih: (v) => setState(() { tab = v; n = 30; })),
        isi: (_) => [
          if ((tab == 'ya' ? g?.sudah.length ?? 0 : g?.belum.length ?? 0) > 8) KotakCari(petunjuk: 'Cari nama', ubah: (v) => setState(() { q = v; n = 30; })),
          DaftarSekali(
            muat: _muat,
            isi: (context, _, __) {
              final isi = g;
              if (isi == null) return const [];
              final cocok = q.trim().toLowerCase(), j = widget.jenis;
              bool lolos(String nama) => cocok.isEmpty || nama.toLowerCase().contains(cocok);
              String nama(String id) => j == 'tamu' ? tamu[id] ?? '' : _orang(id, j).$1;
              final a = [for (final e in isi.sudah) if ((j != 'tamu' || tamu.containsKey(e.key)) && lolos(nama(e.key))) e], b = [for (final x in isi.belum) if (lolos(nama(x))) x], banyak = tab == 'ya' ? a.length : b.length;
              final tanpaNama = j == 'tamu' ? isi.sudah.where((e) => !tamu.containsKey(e.key)).length : 0;
              return [
                if (tanpaNama > 0) Padding(padding: const EdgeInsets.only(bottom: 12), child: Text('$tanpaNama ${a.isEmpty ? 'tamu' : 'tamu lain'} tidak menulis nama.', style: _redup)),
                if (banyak > 0 || tanpaNama == 0)
                  Kartu(anak: [
                    if (banyak == 0) Keadaan(cocok.isNotEmpty ? 'Nama tidak ditemukan.' : tab == 'ya' ? 'Belum ada yang membuka aplikasi ${_kapan(hari)}.' : 'Semua akun sudah membuka aplikasi ${_kapan(hari)}.', ikon: Icons.group_outlined),
                    if (tab == 'ya')
                      for (final e in a.take(n))
                        BarisDaftar(judul: nama(e.key), ket: [if (j != 'tamu' && _orang(e.key, j).$2.isNotEmpty) _orang(e.key, j).$2, '${lamaPakai(e.value.detik)} · ${hari == 1 ? 'dibuka ${e.value.buka} kali' : '${e.value.hari} hari, terakhir ${e.value.akhir == ini ? 'hari ini' : L.fmtShort(e.value.akhir)}'}'].join('\n'))
                    else
                      for (final x in b.take(n)) BarisDaftar(judul: nama(x), ket: _orang(x, j).$2),
                    if (banyak > n) TextButton(onPressed: () => setState(() => n += 60), child: const Text('Tampilkan lagi')),
                  ]),
              ];
            },
          ),
        ],
      );
}

class LayarPantauMenu extends StatelessWidget {
  const LayarPantauMenu({super.key});

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Menu Terbanyak Dibuka',
        bantuan: 'pantauMenu',
        sub: () => 'Semua pengguna, ${_kapan(_hariPilih)}',
        kol: _induk,
        isi: (_) => [
          DaftarSekali(
            muat: () => _bacaPakai(_hariPilih),
            isi: (context, l, _) {
              final ini = L.today(), menu = hitungPemakaian(l, L.addDays(ini, 1 - _hariPilih), ini).menu;
              return [
                Kartu(anak: [
                  if (menu.isEmpty) const Keadaan('Belum ada menu yang tercatat.', ikon: Icons.bar_chart),
                  for (final (m, p) in menu)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 10),
                      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                        Row(children: [Expanded(child: Text(m, style: const TextStyle(fontSize: 14.5))), Text('$p orang', style: _redup)]),
                        const SizedBox(height: 4),
                        Batang(p / menu.first.$2 * 100),
                      ]),
                    ),
                  if (menu.isNotEmpty) const Text('Jumlah orang dihitung per bulan, bukan per hari.', style: _redup),
                ]),
              ];
            },
          ),
        ],
      );
}

// ================= GALAT =================
class _TabGalat extends StatefulWidget {
  const _TabGalat();

  @override
  State<_TabGalat> createState() => _TabGalatState();
}

class _TabGalatState extends State<_TabGalat> {
  String terbuka = '';

  Widget _baris(String nama, String isi) => Padding(
        padding: const EdgeInsets.only(top: 6),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(nama, style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: Warna.redup)), Text(isi, style: const TextStyle(fontSize: 13.5, height: 1.4))]),
      );

  @override
  Widget build(BuildContext context) => DaftarSekali(
        muat: () => Data.terbaru('galat', 'ts', 400),
        isi: (context, l, segar) {
          final g = kelompokGalat(l), baru = g.where((x) => L.kini() - x.ts < 86400000).length;
          return [
            Row(children: [Expanded(child: Text('${g.length} jenis galat, $baru dalam 24 jam terakhir', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600))), IconButton(tooltip: 'Muat ulang', onPressed: segar, icon: const Icon(Icons.refresh))]),
            const Catatan('Kesalahan aplikasi di HP pengguna tercatat otomatis, tanpa data santri. Yang sudah diperbaiki: ketuk lalu Tandai selesai. Catatan lebih dari 30 hari dihapus sendiri.'),
            if (g.isEmpty) const Kartu(anak: [Keadaan('Tidak ada galat. Aplikasi berjalan normal di semua HP.', ikon: Icons.check_circle_outline)]),
            for (final x in g)
              Kartu(key: ValueKey(x.sig), anak: [
                InkWell(
                  onTap: () => setState(() => terbuka = terbuka == x.sig ? '' : x.sig),
                  child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Expanded(
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text(x.pesan, maxLines: terbuka == x.sig ? null : 3, overflow: terbuka == x.sig ? null : TextOverflow.ellipsis, style: const TextStyle(fontSize: 14.5, height: 1.35, fontWeight: FontWeight.w600)),
                        const SizedBox(height: 4),
                        Text('${x.dok.length} HP · ${[for (final j in x.jenis) _jenis[j] ?? j].join(', ')} · ${waktuRelatif(x.ts)}', style: _redup),
                      ]),
                    ),
                    const SizedBox(width: 10),
                    Pil('${x.n > 999 ? '999+' : x.n} kali', nada: L.kini() - x.ts < 86400000 ? 'red' : 'muted'),
                  ]),
                ),
                if (terbuka == x.sig) ...[
                  _baris('Layar', x.layar.isEmpty ? '-' : x.layar.take(6).map((k) => bantuanLayar[k]?.$1 ?? k).join(', ')),
                  _baris('Versi', x.versi.join(', ')),
                  _baris('HP', x.hp.take(4).join('\n')),
                  if (x.akun.isNotEmpty) _baris('Akun', x.akun.take(8).join(', ') + (x.akun.length > 8 ? ' +${x.akun.length - 8}' : '')),
                  if (x.lokasi.isNotEmpty) _baris('Letak', x.lokasi),
                  if (x.stack.isNotEmpty) ExpansionTile(tilePadding: EdgeInsets.zero, title: const Text('Rincian teknis (untuk Tim IT)', style: TextStyle(fontSize: 13.5)), children: [Text(x.stack, style: const TextStyle(fontSize: 11.5, height: 1.4))]),
                  const SizedBox(height: 10),
                  TombolUtama(
                    teks: 'Salin untuk Tim IT',
                    ikon: Icons.copy_outlined,
                    garis: true,
                    ketuk: () async {
                      await Clipboard.setData(ClipboardData(text: '${x.pesan}\n${x.lokasi}\nVersi ${x.versi.join(', ')} · ${x.n} kali · ${x.dok.length} HP\n${x.stack}'));
                      if (context.mounted) pesan(context, 'Disalin, kirim ke Tim IT');
                    },
                  ),
                  const SizedBox(height: 8),
                  TombolUtama(
                    teks: 'Tandai selesai',
                    ikon: Icons.check,
                    ketuk: () async {
                      if (!await tanya(context, 'Tandai galat ini selesai?', 'Catatannya dihapus. Bila galat muncul lagi, akan tercatat ulang.', 'Tandai selesai') || !context.mounted) return;
                      if (await simpan(context, () async {
                        for (final id in x.dok) {
                          await Simpan.buang('galat', id);
                        }
                      }, 'Ditandai selesai')) await segar();
                    },
                  ),
                ],
              ]),
          ];
        },
      );
}

// ================= BIAYA =================
class _TabBiaya extends StatefulWidget {
  const _TabBiaya();

  @override
  State<_TabBiaya> createState() => _TabBiayaState();
}

class _TabBiayaState extends State<_TabBiaya> {
  String bln = L.today().substring(0, 7);

  Widget _nilai(String nama, String isi) => Padding(padding: const EdgeInsets.symmetric(vertical: 5), child: Row(children: [Expanded(child: Text(nama, style: const TextStyle(fontSize: 14))), Text(isi, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600))]));

  @override
  Widget build(BuildContext context) => DaftarSekali(
        muat: () => Data.terbaru('biaya', 'ts', 13),
        isi: (context, l, _) {
          final ini = L.today().substring(0, 7), daftar = {ini, for (final x in l) '${x['id']}'}.toList()..sort((a, b) => b.compareTo(a));
          final x = l.where((d) => d['id'] == bln).firstOrNull ?? const <String, dynamic>{}, tg = (x['tagihan'] as Map?)?.cast<String, dynamic>();
          final hari = ((x['hari'] as Map?) ?? const {}).entries.map((e) => ('${e.key}', e.value as Map)).toList()..sort((a, b) => a.$1.compareTo(b.$1));
          num jumlah(String k) => hari.fold<num>(0, (a, e) => a + (angka(e.$2[k]) ?? 0));
          final simpanan = (x['simpan'] as Map?) ?? const {}, lewat = hari.where((e) => _jatahDb.keys.any((k) => (angka(e.$2[k]) ?? 0) > _jatahDb[k]!)).length, rpDb = hari.fold<double>(0, (a, e) => a + rupiahDb(e.$2));
          final uang = tg?['uang'] ?? 'IDR';
          String rp(num v) => uang == 'IDR' ? rupiah(v.round()) : '$uang ${v.toStringAsFixed(2)}';
          final biaya = angka(tg?['biaya']) ?? 0, batas = angka(tg?['batas']) ?? 0, tgl = int.parse(L.today().substring(8)), nHari = DateTime.utc(int.parse(bln.substring(0, 4)), int.parse(bln.substring(5)) + 1, 0).day;
          return [
            if (daftar.length > 1) ...[DeretPilih<String>(isi: [for (final b in daftar) (b, _namaBln(b))], nilai: bln, pilih: (v) => setState(() => bln = v)), const SizedBox(height: 12)],
            DaftarSekali(
              key: ValueKey('ai$bln'),
              muat: () => Data.cari('pakai', 'bln', [bln]),
              isi: (context, pk, _) {
                final ai = <String, (num, num)>{};
                num tanya = 0;
                for (final d in pk) {
                  tanya += angka(d['tanya']) ?? 0;
                  for (final e in ((d['ai'] as Map?) ?? const {}).entries) {
                    final o = ai['${e.key}'] ?? (0, 0), v = e.value as Map;
                    ai['${e.key}'] = (o.$1 + (angka(v['i']) ?? 0), o.$2 + (angka(v['o']) ?? 0));
                  }
                }
                final model = [for (final e in ai.entries) (e.key, e.value.$1 + e.value.$2, rupiahAi(e.key, e.value.$1, e.value.$2, bln))]..sort((a, b) => b.$3.compareTo(a.$3)), rpAi = model.fold<double>(0, (a, m) => a + m.$3);
                return [
                  Kartu(judul: '${tg != null ? 'Tagihan Google' : 'Perkiraan biaya'} ${_namaBln(bln)}', anak: [
                    Text(tg != null ? rp(biaya) : rupiah((rpDb + rpAi).round()), style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w700, color: Warna.hijau)),
                    if (batas > 0) ...[Text('dari anggaran ${rp(batas)}', style: _redup), const SizedBox(height: 8), Batang(biaya / batas * 100, nada: biaya >= batas ? 'red' : biaya >= batas * .8 ? 'gold' : 'green')],
                    if (tg != null && bln == ini && tgl >= 5) Text('Bila pemakaiannya tetap seperti ini, akhir bulan sekitar ${rp(biaya / tgl * nHari)}.', style: _redup),
                    Text(tg != null ? 'Diperbarui Google ${L.fmtDT(tg['ts'])}.' : 'Dihitung aplikasi dari pemakaian database dan AI di bawah ini, bukan tagihan resmi.', style: _redup),
                  ]),
                  if (hari.isEmpty)
                    const Catatan('Pemakaian database bulan ini belum terbaca dari Google. Cara menyambungkannya ada di web: Pantauan & Riwayat, Biaya.')
                  else
                    Kartu(judul: 'Database', anak: [
                      Text(lewat > 0 ? '$lewat hari melewati jatah gratis' : 'Semua hari masih di dalam jatah gratis', style: _tebal),
                      _Grafik([for (final (d, v) in hari) (n: angka(v['r']) ?? 0, ket: L.fmtShort('$bln-$d'), pendek: '${int.parse(d)}')], 'data dibaca', key: ValueKey('db$bln'), batas: _jatahDb['r']),
                      const SizedBox(height: 8),
                      _nilai('Dibaca', _besar(jumlah('r'))),
                      _nilai('Disimpan', _besar(jumlah('w'))),
                      _nilai('Dihapus', _besar(jumlah('d'))),
                      if (angka(simpanan['db']) case final n? when n > 0) _nilai('Ukuran database', '${ribuan(n / 1048576)} MB'),
                      if (angka(simpanan['berkas']) case final n? when n > 0) _nilai('Foto, video, dan PDF', '${ribuan(n / 1048576)} MB'),
                      _nilai('Perkiraan biaya', rupiah(rpDb.round())),
                    ]),
                  Kartu(judul: 'AI (Asisten AI dan Tanya Kitab)', anak: [
                    if (tanya == 0 && model.isEmpty)
                      const Text('Belum ada pertanyaan yang tercatat bulan ini.', style: _redup)
                    else ...[
                      Text('${ribuan(tanya)} pertanyaan', style: _tebal),
                      for (final (m, t, r) in model) _nilai('${m.replaceFirst('gemini-', 'Gemini ')} (${_besar(t)} token)', rupiah(r.round())),
                      _nilai('Perkiraan biaya', rupiah(rpAi.round())),
                      Text('Bila masih di dalam jatah gratis Gemini, tagihannya Rp0. Kurs hitungan ${rupiah(_kurs)} per dolar.', style: _redup),
                    ],
                  ]),
                ];
              },
            ),
          ];
        },
      );
}

// ================= PEMAKAIAN AKUN =================
const _sumber = ['setoran', 'absenHalaqah', 'absenKelas', 'motd', 'mutabaah', 'khidmah', 'izin', 'tahsin', 'nilaiMapel', 'nilaiTahfidz', 'raporCatatan', 'izinGuru'];

/// Kapan tiap ustadz terakhir mengisi sesuatu.
Map<String, num> isianTerakhir() {
  final o = <String, num>{};
  void catat(Object? a, num t) => ada(a) && t > (o['$a'] ?? 0) ? o['$a'] = t : null;
  for (final c in _sumber) {
    for (final x in L.all(c)) {
      final u = x['diubah'];
      catat(ada(x['guru']) ? x['guru'] : ada(x['oleh']) ? x['oleh'] : x['staff'], angka(x['ts']) ?? 0);
      if (u is Map) catat(u['oleh'], angka(u['ts']) ?? 0);
    }
  }
  return o;
}

String _lalu(num ts) {
  final n = DateTime.parse('${L.today()}T00:00:00Z').difference(DateTime.parse('${L.tglWib(ts)}T00:00:00Z')).inDays;
  return n <= 0 ? 'hari ini' : n == 1 ? 'kemarin' : n < 30 ? '$n hari lalu' : L.fmtShort(L.tglWib(ts));
}

class LayarPemakaianAkun extends StatefulWidget {
  const LayarPemakaianAkun({super.key});

  @override
  State<LayarPemakaianAkun> createState() => _LayarPemakaianAkunState();
}

class _LayarPemakaianAkunState extends State<LayarPemakaianAkun> {
  String tab = 'staf', q = '';
  int batas = 40;
  Map<String, num>? isi;
  Map<String, String> google = const {};

  Future<List<Dok>> _muat() async {
    final r = await Future.wait([Data.terbaru('perangkat', 'ts', 1500), Data.terbaru('google', 'ts', 2000).catchError((Object _) => <Dok>[])]);
    google = {for (final x in r[1]) '${x['id']}': '${x['email'] ?? ''}'};
    return r[0];
  }

  bool _sandiAwal(Dok s) {
    final u = '${s['username'] ?? ''}', h = L.get('akun', u)?['hash'] ?? s['sandiHash'];
    return u.isNotEmpty && ada(h) && h == sidik('$u:${sandiReset(s)}');
  }

  Future<bool> _keluarkan(BuildContext c, String id, String nama, List<Dok> hp) async {
    final banyak = hp.length > 1;
    if (!await tanya(c, banyak ? 'Keluarkan semua HP?' : 'Keluarkan HP ini?', 'Akun $nama akan diminta masuk lagi di ${banyak ? 'semua HP itu' : 'HP itu'}. Data tidak ada yang hilang.', 'Keluarkan') || !c.mounted) return false;
    return simpan(c, () async {
      for (final d in hp) {
        await Data.tulisLangsung('sesi', '${d['id']}', null);
        await Data.tulisLangsung('perangkat', '${d['id']}', null);
      }
      // kunci sidik jari atau wajah HP itu ikut dicabut
      final kunci = await Data.terbaru('sidik/$id/kunci', 'ts', 50).catchError((Object _) => <Dok>[]);
      for (final k in kunci) {
        if (hp.any((d) => d['id'] == k['uid'])) await Data.tulisLangsung('sidik/$id/kunci', '${k['id']}', null);
      }
      await Simpan.catat('ubah', 'akun', id, '${hp.length} HP dikeluarkan dari akun $nama');
    }, banyak ? 'Semua HP dikeluarkan' : 'HP dikeluarkan');
  }

  Future<void> _rinci(String id, String nama, List<Dok> hp, Future<void> Function() segar) => lembar<void>(context, nama, (c, set) => [
        if (hp.isEmpty)
          const Text('Belum ada HP yang tercatat masuk ke akun ini sejak 22 Desember 2026.', style: _redup)
        else ...[
          const Text('HP yang sedang masuk ke akun ini. HP yang dikeluarkan harus memasukkan kata sandi lagi. Bila sandinya diketahui orang lain, ganti juga sandinya.', style: _redup),
          for (final d in hp)
            Padding(
              padding: const EdgeInsets.only(top: 12),
              child: Row(children: [
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text('${d['hp']}'.split(' · ').take(2).join(', '), style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w600)),
                    Text('Terakhir dibuka ${_lalu(angka(d['ts']) ?? 0)}, aplikasi ${d['versi']}${d['id'] == Data.uid ? ', HP ini' : ''}', style: _redup),
                  ]),
                ),
                const SizedBox(width: 8),
                OutlinedButton(
                  onPressed: () async {
                    if (!await _keluarkan(c, id, nama, [d])) return;
                    if (c.mounted) Navigator.pop(c);
                    await segar();
                  },
                  child: const Text('Keluarkan'),
                ),
              ]),
            ),
          if (hp.length > 1) ...[
            const SizedBox(height: 14),
            TombolUtama(
              teks: 'Keluarkan semua HP',
              garis: true,
              merah: true,
              ketuk: () async {
                if (!await _keluarkan(c, id, nama, hp)) return;
                if (c.mounted) Navigator.pop(c);
                await segar();
              },
            ),
          ],
        ],
        if (ada(google[id])) ...[
          const SizedBox(height: 14),
          Text('Akun Google: ${google[id]}', style: const TextStyle(fontSize: 14)),
          const SizedBox(height: 8),
          TombolUtama(
            teks: 'Lepas akun Google',
            garis: true,
            ketuk: () async {
              if (!await tanya(c, 'Lepas akun Google?', '${google[id]} tidak lagi tercatat untuk akun $nama. Kata sandinya tetap berlaku.', 'Lepas') || !c.mounted) return;
              final ok = await simpan(c, () async {
                await Data.tulisLangsung('google', id, null);
                await Simpan.catat('ubah', 'akun', id, 'Akun Google dilepas dari akun $nama');
              }, 'Akun Google dilepas');
              if (ok && c.mounted) Navigator.pop(c);
              if (ok) await segar();
            },
          ),
        ],
      ]);

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Pemakaian Akun',
        bantuan: 'pemakaianAkun',
        sub: () => 'Kapan akun terakhir dibuka',
        kol: const [..._induk, 'akun', ..._sumber],
        bawah: () => DeretPilih<String>(diKepala: true, isi: const [('staf', 'Ustadz'), ('wali', 'Wali santri')], nilai: tab, pilih: (v) => setState(() { tab = v; batas = 40; })),
        isi: (_) => [
          KotakCari(petunjuk: 'Cari nama atau email', ubah: (v) => setState(() { q = v; batas = 40; })),
          DaftarSekali(
            muat: _muat,
            isi: (context, l, segar) {
              final terakhir = isi ??= isianTerakhir(), per = <String, List<Dok>>{}, staf = tab == 'staf';
              for (final d in l) {
                (per['${d['pelaku']}'] ??= []).add(d);
              }
              final baris = [
                for (final s in staf ? L.daftarStaf : L.daftarSantri)
                  () {
                    final id = staf ? '${s['id']}' : 'w_${s['id']}', hp = per[id] ?? const <Dok>[], b = hp.fold<num>(0, (a, x) => (angka(x['ts']) ?? 0) > a ? angka(x['ts'])! : a), t = staf ? terakhir[id] ?? 0 : 0;
                    return (id: id, nama: staf ? '${s['nama']}' : 'Wali ${s['nama']}', ket: staf ? jabatanStaf(s).join(', ') : 'Kelas ${s['kelas']}', hp: hp, buka: b, isi: t, akhir: b > t ? b : t, awal: staf && _sandiAwal(s));
                  }(),
              ]..sort((a, b) => a.akhir != b.akhir ? a.akhir.compareTo(b.akhir) : a.nama.compareTo(b.nama));
              final lama = baris.where((a) => L.kini() - a.akhir > 7 * 86400000).length, awal = baris.where((a) => a.awal).length, tertaut = baris.where((a) => ada(google[a.id])).length, c = q.trim().toLowerCase();
              final cari = c.isEmpty ? baris : [for (final a in baris) if ('${a.nama} ${google[a.id] ?? ''}'.toLowerCase().contains(c)) a];
              return [
                Kartu(anak: [
                  Text('$lama dari ${baris.length} akun tidak dipakai lebih dari 7 hari.', style: _tebal),
                  Text('$tertaut akun sudah menautkan akun Google. Pembukaan aplikasi dicatat sejak 22 Desember 2026.', style: _redup),
                  if (awal > 0) Text('$awal akun masih memakai sandi awal yang mudah ditebak. Minta pemiliknya mengganti di menu Akun.', style: const TextStyle(fontSize: 13, height: 1.45, color: Warna.lewat)),
                ]),
                Kartu(anak: [
                  if (cari.isEmpty) const Keadaan('Nama tidak ditemukan.', ikon: Icons.search_off),
                  for (final a in cari.take(batas))
                    BarisDaftar(
                      judul: a.nama,
                      ket: [
                        if (a.ket.isNotEmpty) a.ket,
                        '${a.buka > 0 ? 'Dibuka ${_lalu(a.buka)}' : 'Belum tercatat membuka'}${!staf ? '' : a.isi > 0 ? ', mengisi ${_lalu(a.isi)}' : ', belum pernah mengisi'}',
                        if (ada(google[a.id])) google[a.id]!,
                        if (a.awal) 'Sandi masih awal',
                      ].join('\n'),
                      ketuk: () => _rinci(a.id, a.nama, a.hp, segar),
                    ),
                  if (cari.length > batas) TextButton(onPressed: () => setState(() => batas += 60), child: const Text('Tampilkan lagi')),
                ]),
              ];
            },
          ),
        ],
      );
}
