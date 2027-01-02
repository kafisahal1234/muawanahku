// Pilihan periode dan kartu rekap per aspek (usePeriode di src/s_rekap.js, Panel di src/s_rekapmodul.js).

import 'aturan_nilai.dart';
import 'lembar_rincian.dart';
import 'asal_nilai.dart';
import 'alat_layar.dart';
import 'data.dart';
import 'gaya.dart';
import 'ikon.dart' show LukisGaris;
import 'material.dart';
import 'tema.dart';

/// Periode rekap: hanya Bulanan, Tengah semester, dan Semester.
class Periode extends ChangeNotifier {
  Periode({String? jenis, String? ref, this.fokus})
      : jenis = jenis ?? 'bulanan',
        _ref = ref;
  final String? fokus; // jenis isian yang menentukan bulan pembuka
  String jenis;
  String? _ref; // null = belum dipilih: bulan terakhir yang ada isiannya
  String get ref => _ref ?? L.bulanTerisi(fokus);
  String? get terpilih => _ref; // null = belum dipilih, jadi layar lain memakai pembukanya sendiri
  Rentang get rg => L.periodeRange(jenis, ref);
  void pilih(String j, String r) {
    jenis = j;
    _ref = r;
    notifyListeners();
  }
}

class PilihPeriode extends StatelessWidget {
  const PilihPeriode({super.key, required this.p, this.fokus, this.pekan = false});
  final bool pekan; // ada pilihan Pekan ini
  final Periode p;
  final String? fokus; // jenis hari yang dihitung: halaqah, kbm, asrama

  @override
  Widget build(BuildContext context) {
    final rg = p.rg, rh = L.rentangHitung(rg), sm = L.semesterKini();
    final hari = fokus == null ? 0 : L.hariAktifDalam(rg, fokus!).length;
    final namaHari = const {'halaqah': 'hari halaqah', 'kbm': 'hari KBM', 'asrama': 'hari aktif'}[fokus] ?? 'hari';
    void buka() {
      lembar<void>(context, 'Pilih waktu', (c, _) {
        Widget opsi(String j, String r, String t, String k) => BarisDaftar(
              key: Key('periode-$j-${r.substring(0, 7)}'),
              judul: t,
              ket: k,
              kanan: p.jenis == j && (j != 'bulanan' || p.ref.substring(0, 7) == r.substring(0, 7)) ? const Icon(Icons.check, color: Warna.hijau) : null,
              ketuk: () {
                Navigator.pop(c);
                p.pilih(j, r);
              },
            );
        Widget grup(String t) => Padding(padding: const EdgeInsets.only(top: 6, bottom: 2), child: Text(t, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: Warna.redup)));
        return [
          grup('Bulanan'),
          for (final (i, b) in L.bulanPilihan().indexed) opsi('bulanan', b, L.periodeRange('bulanan', b).label, i == 0 ? 'Bulan ini' : ''),
          if (pekan) opsi('pekanan', L.today(), 'Pekan ini', ''),
          grup('Semester ${sm.nama.toLowerCase()} ${L.tp}'),
          opsi('mid', L.today(), 'Tengah semester', '${L.fmtShort(sm.mulai)} – ${L.fmtShort(sm.mid)}'),
          opsi('semester', L.today(), 'Satu semester', '${L.fmtShort(sm.mulai)} – ${L.fmtShort(sm.selesai)}'),
        ];
      });
    }

    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Material(
        color: Warna.kartu,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18), side: const BorderSide(color: garis)),
        child: InkWell(
          key: const Key('periode'),
          borderRadius: BorderRadius.circular(18),
          onTap: buka,
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Row(children: [
              Container(width: 42, height: 42, alignment: Alignment.center, decoration: BoxDecoration(gradient: const LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [Color(0xFF1BB06B), Color(0xFF0B6B43)]), borderRadius: BorderRadius.circular(13)), child: const CustomPaint(size: Size.square(20), painter: LukisGaris('calendar', Colors.white))),
              const SizedBox(width: 12),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(const {'pekanan': 'Laporan pekanan', 'bulanan': 'Laporan bulanan', 'mid': 'Laporan tengah semester', 'semester': 'Laporan semester', 'tahunan': 'Laporan tahunan'}[p.jenis]!.toUpperCase(), style: const TextStyle(fontSize: 11.5, height: 1.4, letterSpacing: .46, fontWeight: FontWeight.w700, color: Wt(0xFF2F6B4D))),
                  Text(rg.label, style: const TextStyle(fontSize: 17, height: 1.4, letterSpacing: -.17, fontWeight: FontWeight.w800)),
                  Text(rh.kosong ? 'Belum ada hari yang dihitung' : '${L.fmtShort(rh.dari)} – ${L.fmtShort(rh.sampai)}${fokus == null ? '' : ' · $hari $namaHari'}', style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
                ]),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 7),
                decoration: BoxDecoration(color: const Wl(0xFFE8F4ED), borderRadius: BorderRadius.circular(99)),
                child: const Row(mainAxisSize: MainAxisSize.min, children: [
                  Text('Ganti', style: TextStyle(fontSize: 13, height: 1.4, fontWeight: FontWeight.w700, color: Wt(0xFF0B6B43))),
                  SizedBox(width: 2),
                  CustomPaint(size: Size.square(16), painter: LukisGaris('down', Wt(0xFF0B6B43))),
                ]),
              ),
            ]),
          ),
        ),
      ),
    );
  }
}

/// Nada persen: hijau ≥90, biru ≥75, emas ≥60, merah di bawahnya.
String nadaPersen(num? v) => v == null ? 'muted' : v >= 90 ? 'green' : v >= 75 ? 'blue' : v >= 60 ? 'gold' : 'red';
String teksPersen(num? v) => v == null ? '—' : '$v%';

typedef BarisPanel = ({String nama, String sub, num? nilai, String v, String? nada, AsalNilai? asal});
BarisPanel bp(Object? nama, String sub, num? nilai, String v, [String? nada, AsalNilai? asal]) => (nama: '$nama', sub: sub, nilai: nilai, v: v, nada: nada, asal: asal);

final catatanHadir = '$ketHadir "Data belum lengkap" = kurang dari 80% sesi/pertemuan sudah diabsen.';

/// Satu aspek rekap: angka besar dan daftar berbatang, terbesar dulu.
class PanelRekap extends StatefulWidget {
  const PanelRekap({super.key, required this.ikon, required this.judul, this.ket, this.besar, this.nadaBesar, this.baris, this.persen = false, this.catatan, this.kosong, this.batas = 10, this.nada = 'green', this.asal});
  final AsalNilai? asal; // angka besarnya bisa diketuk untuk melihat isinya
  final IconData ikon;
  final String judul;
  final String? ket, besar, nadaBesar, catatan, kosong;
  final List<BarisPanel>? baris; // null = tanpa daftar
  final bool persen;
  final int batas;
  final String nada;

  @override
  State<PanelRekap> createState() => _PanelRekapState();
}

class _PanelRekapState extends State<PanelRekap> {
  bool semua = false;

  @override
  Widget build(BuildContext context) {
    final w = widget, rows = w.baris ?? const <BarisPanel>[];
    final ada = [for (final r in rows) if (r.nilai != null) r]..sort((a, b) => a.nilai != b.nilai ? b.nilai!.compareTo(a.nilai!) : a.nama.compareTo(b.nama));
    final urut = [...ada, for (final r in rows) if (r.nilai == null) r];
    final maks = w.persen ? 100 : ada.fold<num>(1, (a, r) => r.nilai! > a ? r.nilai! : a);
    final berisi = w.persen ? ada.isNotEmpty : ada.any((r) => r.nilai! > 0);
    final tampil = semua || urut.length <= w.batas ? urut : urut.take(w.batas).toList();
    final (dasar, teks, _) = warnaNada(w.nada);
    return Kartu(anak: [
      InkWell(
        onTap: w.asal == null || w.besar == null ? null : () => bukaRincian(context, w.asal!),
        borderRadius: BorderRadius.circular(12),
        child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Container(width: 38, height: 38, decoration: BoxDecoration(color: dasar, borderRadius: BorderRadius.circular(12)), child: Icon(w.ikon, size: 20, color: teks)),
        const SizedBox(width: 12),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(w.judul, style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w700)),
            if (w.ket != null && w.ket!.isNotEmpty) Text(w.ket!, style: const TextStyle(fontSize: 12.5, color: Warna.redup, height: 1.35)),
          ]),
        ),
        const SizedBox(width: 10),
        ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 110),
          child: Text(w.besar ?? 'Belum ada data', textAlign: TextAlign.right, style: TextStyle(fontSize: w.besar == null ? 12.5 : 20, fontWeight: FontWeight.w700, color: w.besar == null ? Warna.redup : warnaNada(w.nadaBesar ?? 'green').$2)),
        ),
        if (w.asal != null && w.besar != null) const TandaAsal(),
      ])),
      if (w.baris != null)
        if (rows.isEmpty || !berisi)
          Padding(padding: const EdgeInsets.only(top: 10), child: Text(w.kosong ?? 'Belum ada data pada periode ini.', style: const TextStyle(fontSize: 13, color: Warna.redup)))
        else ...[
          const SizedBox(height: 8),
          for (final (i, r) in tampil.indexed)
            InkWell(
              onTap: r.asal == null || r.nilai == null ? null : () => bukaRincian(context, r.asal!),
              borderRadius: BorderRadius.circular(10),
              child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 7),
              child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                SizedBox(width: 24, child: Text(r.nilai == null ? '–' : '${i + 1}', style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: Warna.redup))),
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Expanded(child: Text(r.nama, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600))),
                      const SizedBox(width: 8),
                      Flexible(child: Text(r.nilai == null ? (r.v == '—' || r.v == '–' ? 'Belum ada data' : r.v) : r.v, textAlign: TextAlign.right, style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: warnaNada(r.nilai == null ? 'muted' : r.nada ?? (w.persen ? nadaPersen(r.nilai) : w.nada)).$2))),
                    ]),
                    if (r.sub.isNotEmpty) Text(r.sub, style: const TextStyle(fontSize: 12, color: Warna.redup)),
                    if (r.nilai != null) Batang(r.nilai! / maks * 100, nada: r.nada ?? (w.persen ? nadaPersen(r.nilai) : w.nada)),
                  ]),
                ),
                if (r.asal != null && r.nilai != null) const Icon(Icons.chevron_right, size: 18, color: Warna.redup),
              ]),
            )),
          if (urut.length > w.batas) Center(child: TextButton(onPressed: () => setState(() => semua = !semua), child: Text(semua ? 'Ringkas' : 'Lihat semua (${urut.length})'))),
        ],
      if (w.catatan != null) Padding(padding: const EdgeInsets.only(top: 8), child: Text(w.catatan!, style: const TextStyle(fontSize: 12, height: 1.4, color: Warna.redup))),
    ]);
  }
}
