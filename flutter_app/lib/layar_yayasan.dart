// Menu akun Yayasan (src/s_yayasan.js): garis besar Pondok 29 dan 21, tanpa nama santri atau ustadz.
import 'lembar_rincian.dart';
import 'asal_nilai.dart';
import 'dart:math';

import 'alat_layar.dart';
import 'data.dart';
import 'data_web.dart';
import 'evaluasi.dart';
import 'gaya.dart';
import 'laporan.dart';
import 'layar_laporan.dart';
import 'material.dart';
import 'sehat.dart' show bapRentang;
import 'tema.dart';

const _judul = ['Tahfidz', 'Kurikulum', 'Kesantrian', 'Ustadz & Guru'];
const _w29 = Warna.hijau, _w21 = Color(0xFFC98A12);

typedef BarisBanding = ({String t, String ket, List<num?> v, String Function(num?) f, num? maks, String? asal});
typedef KelompokBanding = ({String t, IconData ikon, List<BarisBanding> isi});

/// Angka satu menu Yayasan untuk kedua pondok, dengan mesin evaluasi yang sama seperti Mudir dan Wadir.
List<KelompokBanding> bandingYayasan(int menu, Rentang rg) => L.ingat('yyb|$menu|${rg.dari}|${rg.sampai}', () {
      const pq = ['29', '21'];
      String persen(num? v) => v == null ? '—' : '$v%';
      String Function(num?) sat(String s, [int d = 0]) => (v) => v == null ? '—' : '${fmtAngka(v, d)} $s';
      BarisBanding b(String t, List<num?> v, [String Function(num?)? f, String ket = '', num? maks, String? asal]) => (t: t, ket: ket, v: v, f: f ?? persen, maks: f == null ? 100 : maks, asal: asal);
      num? rerata(Iterable<num?> l) {
        final x = l.whereType<num>().toList();
        return x.isEmpty ? null : x.reduce((a, b) => a + b) / x.length;
      }

      final ss = [for (final p in pq) [for (final s in L.daftarSantri) if (L.pondokSantriDok(s) == p) s]], rh = L.rentangHitung(rg);
      final staf = [for (final p in pq) [for (final x in L.daftarStaf) if (x['id'] != 'admin' && pondokStaf(x).contains(p)) x]];
      num izinGuru(int i) => L.all('izinGuru').where((x) => staf[i].any((g) => g['id'] == x['guru']) && L.dalam(x['tanggal'], rh)).length;
      Ev tahfidz(int i) => evTahfidz(ss[i], rg, halaqah: [for (final h in L.daftarHalaqah) if (L.pondokHalaqahDok(h) == pq[i]) h['id']]);
      switch (menu) {
        case 0:
          final ev = [tahfidz(0), tahfidz(1)], h = [for (final l in ss) [for (final s in l) L.hafal(s)]], baru = [for (final l in ss) [for (final s in l) L.hafalanDalam(s['id'], rg)]], c = [for (final l in ss) [for (final s in l) L.capaianJuz(s)]];
          double juz(({List<int> selesai, int baris, int total, bool khatam}) x) => x.selesai.length + (x.khatam ? 0 : x.baris / x.total);
          final jz = [for (final l in h) [for (final x in l) juz((selesai: x.selesai, baris: x.baris, total: x.total, khatam: x.khatam))]], maks = max(1, max(ss[0].length, ss[1].length));
          return [
            (t: 'Kehadiran & hafalan', ikon: Icons.groups_outlined, isi: [
              b('Kehadiran halaqah', [for (final e in ev) e.angkaDari('kh')], null, 'persen hadir', null, 'halaqah'),
              b('Rata-rata total hafalan', [for (final l in jz) rerata(l)], sat('juz', 1), 'juz per santri'),
              b('Hafalan baru periode ini', [for (final l in baru) rerata([for (final x in l) x.baris / 15])], sat('hal.', 1), 'rata-rata halaman per santri'),
            ]),
            (t: 'Target semester', ikon: Icons.track_changes, isi: [
              b('Capaian target hafalan', [for (final l in c) rerata([for (final x in l) x.pct])?.round()], null, 'target semester ini'),
              b('Santri yang sudah mencapai target', [for (final l in c) l.where((x) => x.tercapai).length], sat('santri')),
              b("Lulus tasmi' periode ini", [for (final l in baru) l.fold<int>(0, (n, x) => n + x.tasmi.length)], sat('juz')),
            ]),
            (t: 'Sebaran total hafalan santri', ikon: Icons.layers_outlined, isi: [
              for (final (t, a, z) in const [('< 1 juz', 0, 1), ('1–2 juz', 1, 3), ('3–5 juz', 3, 6), ('6–10 juz', 6, 11), ('> 10 juz', 11, 99)]) b(t, [for (final l in jz) l.where((x) => x >= a && x < z).length], sat('santri'), '', maks),
              b("Masih belajar Iqro' (tahsin)", [for (final l in ss) l.where(L.iqra).length], sat('santri'), '', maks),
            ]),
          ];
        case 1:
          final ev = [for (final p in pq) evMapel(pasanganMapel(p), rg)];
          return [
            (t: 'Kegiatan belajar mengajar', ikon: Icons.calendar_month_outlined, isi: [
              b('KBM terlaksana', [for (final e in ev) e.angkaDari('tl')], null, 'dari jadwal pada hari KBM'),
              b('Jurnal mengajar terisi', [for (final e in ev) e.angkaDari('ju')], null, 'dari jadwal pada hari KBM'),
              b('Kehadiran santri di kelas', [for (final e in ev) e.angkaDari('kh')], null, '', null, 'kelas'),
              b('Izin guru tidak mengajar', [izinGuru(0), izinGuru(1)], sat('kali')),
            ]),
            (t: 'Rata-rata nilai mapel', ikon: Icons.workspace_premium_outlined, isi: [
              for (final m in mapelBawaan.entries) b(m.value, [for (final l in ss) rerata([for (final s in l) L.nilaiAkhir(s['id'], m.key)?.akhir])?.round()], (v) => v == null ? '—' : '$v', '', 100),
            ]),
          ];
        case 2:
          final ev = [for (final l in ss) evKesantrian(l, rg, rinciBap: false)], m = [for (final l in ss) [for (final s in l) L.mutPersen(s, rg)]], r = [for (final p in pq) bapRentang([p], rh.dari, rh.sampai)];
          final pel = [for (final x in r) x.ringan + x.sedang + x.berat], mp = max(1, max(pel[0], pel[1]));
          return [
            (t: 'Izin & perpulangan', ikon: Icons.door_front_door_outlined, isi: [
              b('Sedang di luar pondok', [for (final l in ss) L.izinAktif().where((i) => l.any((s) => s['id'] == i['santri'])).length], sat('santri'), 'saat ini'),
              b('Izin keluar & pulang', [for (final e in ev) e.angkaDari('iz')], sat('kali'), 'periode ini'),
              b('Terlambat kembali', [for (final e in ev) e.angkaDari('tl')], sat('kali')),
            ]),
            (t: 'Pelanggaran', ikon: Icons.report_gmailerrorred_outlined, isi: [
              b('Jumlah pelanggaran', pel, sat('kasus')),
              b('Tingkat ringan', [for (final x in r) x.ringan], sat('kasus'), '', mp),
              b('Tingkat sedang', [for (final x in r) x.sedang], sat('kasus'), '', mp),
              b('Tingkat berat', [for (final x in r) x.berat], sat('kasus'), '', mp),
            ]),
            (t: 'Ibadah & adab di asrama', ikon: Icons.nightlight_outlined, isi: [
              b("Mutaba'ah ibadah", [for (final l in m) rerata([for (final x in l) x.ibadah])?.round()], null, '', null, 'mut'),
              b("Mutaba'ah adab", [for (final l in m) rerata([for (final x in l) x.adab])?.round()], null, '', null, 'mut'),
            ]),
          ];
        default:
          num hit(int i, String r) => staf[i].where((x) => ((x['roles'] as List?) ?? const []).contains(r)).length;
          final ev = [tahfidz(0), tahfidz(1)];
          return [
            (t: 'Jumlah ustadz', ikon: Icons.groups_outlined, isi: [
              b('Ustadz & pengurus', [staf[0].length, staf[1].length], sat('orang')),
              b('Wali asrama', [hit(0, 'musyrif'), hit(1, 'musyrif')], sat('orang')),
              b('Guru halaqah', [hit(0, 'guru_tahfidz'), hit(1, 'guru_tahfidz')], sat('orang')),
              b('Guru mapel', [for (final l in staf) l.where((x) => L.ajar(x).isNotEmpty).length], sat('orang')),
            ]),
            (t: 'Kedisiplinan', ikon: Icons.check_circle_outline, isi: [
              b('Absen halaqah tercatat', [for (final e in ev) e.angkaDari('ag')], null, 'sesi yang diabsen guru dari seluruh sesi'),
              b('Izin guru', [izinGuru(0), izinGuru(1)], sat('kali')),
            ]),
          ];
      }
    });

class _Banding extends StatelessWidget {
  const _Banding(this.b, this.rg);
  final Rentang rg;
  final BarisBanding b;

  @override
  Widget build(BuildContext context) {
    final m = b.maks ?? max<num>(1, b.v.whereType<num>().fold<num>(0, max));
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text.rich(TextSpan(text: b.t, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600), children: [if (b.ket.isNotEmpty) TextSpan(text: '  ${b.ket}', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w400, color: Warna.redup))])),
        const SizedBox(height: 6),
        for (final (i, p, w) in const [(0, '29', _w29), (1, '21', _w21)])
          Padding(
            padding: const EdgeInsets.only(bottom: 5),
            child: InkWell(
              onTap: b.asal == null || b.v[i] == null ? null : () => bukaRincian(context, AsalNilai(b.asal!, rg, list: [for (final s in L.daftarSantri) if (L.pondokSantriDok(s) == p) s])),
              child: Semantics(
              button: b.asal != null,
              label: 'Pondok $p ${b.f(b.v[i])}',
              excludeSemantics: true,
              child: Row(children: [
                SizedBox(width: 30, child: Text(p, style: const TextStyle(fontSize: 12.5, color: Warna.redup))),
                Expanded(
                  child: ClipRRect(
                    borderRadius: BorderRadius.circular(6),
                    child: TweenAnimationBuilder<double>(
                      tween: Tween(begin: 0, end: ((b.v[i] ?? 0) / m).clamp(0, 1).toDouble()),
                      duration: MediaQuery.disableAnimationsOf(context) ? Duration.zero : const Duration(milliseconds: 600),
                      curve: Curves.easeOutCubic,
                      builder: (_, v, __) => LinearProgressIndicator(value: v, minHeight: 10, color: w, backgroundColor: const Wl(0xFFEDF2EF)),
                    ),
                  ),
                ),
                const SizedBox(width: 10),
                ConstrainedBox(constraints: const BoxConstraints(minWidth: 62, maxWidth: 110), child: Text(b.f(b.v[i]), textAlign: TextAlign.right, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700))),
                if (b.asal != null) const Icon(Icons.chevron_right, size: 16, color: Warna.redup),
              ]),
            )),
          ),
      ]),
    );
  }
}

class LayarYayasan extends StatefulWidget {
  const LayarYayasan({super.key, required this.menu});
  final int menu; // 0 Tahfidz, 1 Kurikulum, 2 Kesantrian, 3 Ustadz & Guru

  @override
  State<LayarYayasan> createState() => _LayarYayasanState();
}

class _LayarYayasanState extends State<LayarYayasan> {
  String jenis = 'bulanan';

  @override
  Widget build(BuildContext context) => LayarData(
        judul: _judul[widget.menu],
        bantuan: 'yayasan',
        sub: () => 'Garis besar per pondok',
        kol: kolEvaluasi(),
        bawah: () => DeretPilih<String>(diKepala: true, isi: const [('bulanan', 'Bulan ini'), ('semester', 'Semester ini')], nilai: jenis, pilih: (v) => setState(() => jenis = v)),
        kunciIsi: const Key('yayasan-isi'),
        isi: (context) {
          final rg = L.periodeRange(jenis);
          return [
            Wrap(spacing: 14, runSpacing: 4, children: [
              for (final (t, w) in const [('Pondok 29 · Kelas 7 & 8', _w29), ('Pondok 21 · Kelas 9A & 9B', _w21)])
                Row(mainAxisSize: MainAxisSize.min, children: [Container(width: 11, height: 11, decoration: BoxDecoration(color: w, borderRadius: BorderRadius.circular(3))), const SizedBox(width: 6), Flexible(child: Text(t, style: const TextStyle(fontSize: 12.5)))]),
            ]),
            const SizedBox(height: 12),
            HitungBertahap<Object>(
              key: ValueKey('yy|${widget.menu}|$jenis'),
              tugas: [() => evYayasan(widget.menu, jenis, rg), () => bandingYayasan(widget.menu, rg)],
              isi: (_, l) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                if (l[0] case final Ev e) KartuEvaluasi(e, judul: 'Evaluasi') else const LinearProgressIndicator(minHeight: 3),
                if (l[1] case final List<KelompokBanding> k)
                  for (final x in k) Kartu(judul: x.t, kanan: Icon(x.ikon, color: Warna.hijau), anak: [for (final b in x.isi) _Banding(b, rg)]),
              ]),
            ),
            if (widget.menu == 3) const Catatan('Satu ustadz bisa memegang beberapa tugas, jadi jumlah per tugas tidak harus sama dengan total. Daftar nama ada di menu Tim.'),
            Catatan('Periode ${rg.label}. Hanya garis besar per pondok. Rincian per santri, halaqah, dan guru ada pada Mudir dan para Wadir.'),
          ];
        },
      );
}
