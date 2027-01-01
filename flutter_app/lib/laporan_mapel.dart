// Yang perlu dilengkapi sendiri, dan laporan Guru Mapel (src/laporan_mapel.js, src/laporan_staf.js).
// Tidak ada rumus baru: angka dari evMapel dan L.kinerjaMapel, sama dengan laporan Wadir.
import 'ai.dart';
import 'alat_layar.dart';
import 'asal_nilai.dart';
import 'aturan_nilai.dart';
import 'bagian.dart';
import 'data.dart';
import 'data_web.dart';
import 'evaluasi.dart';
import 'gaya.dart';
import 'layar_absen.dart';
import 'layar_asisten.dart';
import 'layar_kinerja.dart';
import 'layar_laporan.dart' show HitungBertahap, DaftarButir, kolEvaluasi;
import 'layar_mapel.dart';
import 'layar_mutabaah.dart';
import 'layar_nilai.dart';
import 'layar_rekap.dart' show tabelMapel;
import 'lembar_rincian.dart';
import 'material.dart';
import 'mutabaah.dart' show tanggalRapel;
import 'panel.dart';
import 'silabus.dart';
import 'tema.dart';
import 'unduh.dart';

/// Akun yang tugasnya hanya mengajar mapel: menu Laporan langsung membuka laporan kelasnya.
bool get guruMapelSaja => (Data.aktif?.ajar.isNotEmpty ?? false) && Data.aktif!.peran.isNotEmpty && Data.aktif!.peran.every((r) => r == 'guru_mapel');

// ---------------- yang perlu dilengkapi ----------------
/// [layar] null = sudah tidak bisa diisi dari sini (semester lalu).
typedef IsianKurang = ({String kunci, String judul, String ket, String tgl, Widget Function()? layar});

int _menit(String j) {
  final m = RegExp(r'(\d{1,2})[.:](\d{2})').firstMatch(j);
  return m == null ? 9999 : int.parse(m[1]!) * 60 + int.parse(m[2]!);
}

String _batas(Rentang rg) => rg.sampai.compareTo(L.today()) < 0 ? rg.sampai : L.today();
List<IsianKurang> _terbaru(List<IsianKurang> l) => urutStabil(l, (a, b) => b.tgl.compareTo(a.tgl));

/// Absen dan jurnal kelas milik [guru] yang jamnya sudah lewat; hari gurunya izin tidak ditagih absen.
List<IsianKurang> kurangPertemuan(String guru, Rentang rg, {String? mapel, bool banyak = false}) {
  final izin = {for (final i in L.all('izinGuru')) if (i['guru'] == guru) i['tanggal']}, kini = L.today(), jam = _menit(L.jamKini), out = <IsianKurang>[];
  for (final t in L.hariAktifDalam(rg, 'kbm')) {
    for (final j in L.jadwalPada(t)) {
      if (j['guru'] != guru || (mapel != null && j['mapel'] != mapel)) continue;
      final d = L.get('absenKelas', '${j['id']}_$t'), absen = d == null;
      if (absen ? izin.contains(t) || (t == kini && _menit(jamBawaan[j['jam']]?.$2 ?? '') > jam) : ada(d['materi'])) continue;
      final mp = '${j['mapel']}', jid = '${j['id']}', k = '${j['kelas']}';
      out.add((
        kunci: '${absen ? 'absen' : 'jurnal'}-${jid}_$t',
        judul: '${absen ? 'Absen' : 'Jurnal'} kelas $k',
        ket: '${banyak ? '${mapelNama(mp)}, ' : ''}${L.fmtTgl(t, false)}',
        tgl: t,
        layar: () => absen ? LayarAbsenKelas(mapel: mp, jid: jid, kelas: k, tanggal: t) : LayarJurnal(mapel: mp, jid: jid, kelas: k, tanggal: t),
      ));
    }
  }
  return _terbaru(out);
}

/// Nilai baru ditagih saat waktunya: UTS sesudah tengah semester, semua nilai mulai dua pekan sebelum akhir semester.
({int n, List<String> apa}) kurangNilaiKelas(String mapel, String kelas, String ref) {
  final sm = L.semesterKini(ref), tahap = ref.compareTo(L.addDays(sm.selesai, -14)) >= 0 ? 'smt' : ref.compareTo(sm.mid) >= 0 ? 'mid' : null;
  if (tahap == null) return (n: 0, apa: const []);
  return L.denganSemester(ref, () {
    final l = [for (final s in L.santriKelas(kelas)) L.kurangNilai(s['id'], mapel, tahap)].where((x) => x.isNotEmpty).toList();
    return (n: l.length, apa: {for (final x in l) ...x}.toList());
  });
}

List<IsianKurang> kurangNilaiSaya(List<(String, String)> ajar, Rentang rg, {bool banyak = false}) {
  const nol = 'belum dinilai sama sekali';
  final ref = _batas(rg), bisa = L.kodeSemester(ref) == L.kodeSemester(L.today());
  return [
    for (final (m, k) in ajar)
      if (kurangNilaiKelas(m, k, ref) case final x when x.n > 0)
        (
          kunci: 'nilai-$m-$k',
          judul: 'Nilai kelas $k',
          ket: '${banyak ? '${mapelNama(m)}, ' : ''}${x.apa.length == 1 && x.apa.first == nol ? '${x.n} santri belum dinilai' : '${x.n} santri belum lengkap${x.apa.length <= 3 ? ': ${x.apa.where((a) => a != nol).join(', ')}' : ''}'}',
          tgl: ref,
          layar: bisa ? () => LayarNilaiMapel(mapel: m, kelas: k) : null,
        ),
  ];
}

/// Semua isian milik akun ini yang belum ada pada waktu itu dan masih bisa diisi.
List<IsianKurang> belumDiisi(Rentang rg) {
  final a = Data.aktif!;
  return L.ingat('blm|${a.id}|${rg.dari}|${rg.sampai}|${L.jamKini}', () {
    final kini = L.today(), jam = _menit(L.jamKini), izin = {for (final i in L.all('izinGuru')) if (i['guru'] == a.id) i['tanggal']}, out = <IsianKurang>[];
    for (final h in L.daftarHalaqah.where((h) => h['guru'] == a.id)) {
      final p = L.pondokHalaqahDok(h);
      for (final t in L.hariAktifDalam(rg, 'halaqah', p)) {
        if (izin.contains(t)) continue;
        for (final se in L.sesiHari(t, p)) {
          if (L.get('absenHalaqah', '${h['id']}_${t}_$se') != null || (t == kini && _menit(L.jamSesi(se)) > jam)) continue;
          out.add((kunci: 'halaqah-${h['id']}-$t-$se', judul: 'Absen halaqah $se', ket: L.fmtTgl(t, false), tgl: t, layar: () => LayarAbsen(idGuru: a.id, namaGuru: a.nama, halaqah: '${h['id']}', sesiAwal: se, tanggal: t == kini ? null : t)));
        }
      }
    }
    for (final b in L.daftarAsrama.where((b) => b['musyrif'] == a.id)) {
      final p = '${b['pondok']}', l = L.santriAsrama(b['id']), rapel = tanggalRapel(kini, p, L.kalender).toSet();
      for (final t in L.hariAktifDalam(rg, 'mutabaah', p)) {
        if (!(t == kini ? _menit(L.st('jamMutabaah')) <= jam : rapel.contains(t)) || L.asramaTidakDinilai(b, t)) continue;
        final n = l.where((s) => L.get('mutabaah', '${s['id']}_$t') == null && L.alasanTidakDinilai(s, t) == null).length;
        if (n > 0) out.add((kunci: 'mut-${b['id']}-$t', judul: "Mutaba'ah", ket: '${L.fmtTgl(t, false)}, $n santri', tgl: t, layar: () => LayarMutabaah(tanggal: t)));
      }
    }
    if (a.ajar.isEmpty) return _terbaru(out);
    final banyak = {for (final x in a.ajar) x.$1}.length > 1;
    return [..._terbaru([...out, ...kurangPertemuan(a.id, rg, banyak: banyak)]), ...kurangNilaiSaya(a.ajar, rg, banyak: banyak)];
  });
}

/// Daftar isian yang kosong dengan tombol Isi.
class KartuIsian extends StatefulWidget {
  const KartuIsian({super.key, required this.isi, this.judul = 'Perlu dilengkapi', this.kosong, this.buka});
  final List<IsianKurang> isi;
  final String judul;
  final String? kosong; // kalimat bila semuanya sudah terisi; null = kartunya tidak tampil
  final void Function(Widget)? buka;

  @override
  State<KartuIsian> createState() => _KartuIsianState();
}

class _KartuIsianState extends State<KartuIsian> {
  bool semua = false;

  @override
  Widget build(BuildContext context) {
    final l = widget.isi;
    if (l.isEmpty) return widget.kosong == null ? const SizedBox() : KartuAman(widget.kosong!);
    return Kartu(judul: '${widget.judul} (${l.length})', anak: [
      for (final x in semua ? l : l.take(5))
        () {
          final f = x.layar;
          void ke() => widget.buka != null ? widget.buka!(f!()) : buka<void>(context, f!());
          return BarisDaftar(key: Key('kurang-${x.kunci}'), polos: true, panah: false, judul: x.judul, ket: x.ket, ketuk: f == null ? null : ke, kanan: f == null ? null : const _Isi());
        }(),
      if (l.length > 5) TombolSemua(semua: semua, n: l.length, ketuk: () => setState(() => semua = !semua)),
    ]);
  }
}

class _Isi extends StatelessWidget {
  const _Isi();

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 9),
        decoration: BoxDecoration(color: WarnaDasar.dok, borderRadius: BorderRadius.circular(99)),
        child: const Text('Isi', style: TextStyle(fontSize: 14, height: 1.3, fontWeight: FontWeight.w700, color: Colors.white)),
      );
}

class KartuAman extends StatelessWidget {
  const KartuAman(this.teks, {super.key});
  final String teks;

  @override
  Widget build(BuildContext context) => Kartu(anak: [
        Row(children: [
          const Icon(Icons.check_circle_outline, size: 22, color: Warna.hijau),
          const SizedBox(width: 10),
          Expanded(child: Text(teks, style: const TextStyle(fontSize: 14.5, height: 1.4, fontWeight: FontWeight.w700, color: Warna.hijau))),
        ]),
      ]);
}

class TombolSemua extends StatelessWidget {
  const TombolSemua({super.key, required this.semua, required this.n, required this.ketuk});
  final bool semua;
  final int n;
  final VoidCallback ketuk;

  @override
  Widget build(BuildContext context) => Center(child: TextButton(onPressed: ketuk, child: Text(semua ? 'Ringkas' : 'Lihat semua $n', style: const TextStyle(fontWeight: FontWeight.w700))));
}

// ---------------- laporan Guru Mapel ----------------
num? _hadir(Ev ev) => ev.angkaDari('kh');

/// Tiga angka sebaris; yang punya asal bisa diketuk.
class _Angka3 extends StatelessWidget {
  const _Angka3(this.l);
  final List<(String, String, VoidCallback?)> l;

  @override
  Widget build(BuildContext context) => Kartu(anak: [
        Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          for (final (i, (v, t, f)) in l.indexed) ...[
            if (i > 0) const SizedBox(width: 10),
            Expanded(
              child: InkWell(
                borderRadius: BorderRadius.circular(12),
                onTap: f,
                child: Column(children: [
                  Text(v, textAlign: TextAlign.center, style: const TextStyle(fontSize: 17, height: 1.35, fontWeight: FontWeight.w800, color: Warna.tinta)),
                  Text(t, textAlign: TextAlign.center, style: const TextStyle(fontSize: 12.5, height: 1.3, color: Warna.redup)),
                ]),
              ),
            ),
          ],
        ]),
      ]);
}

/// Semua kelas yang diajar akun ini.
class LayarLaporanMapel extends StatefulWidget {
  const LayarLaporanMapel({super.key, this.per});
  final Periode? per;

  @override
  State<LayarLaporanMapel> createState() => _LayarLaporanMapelState();
}

class _LayarLaporanMapelState extends State<LayarLaporanMapel> {
  late final p = Periode(jenis: widget.per?.jenis, ref: widget.per?.terpilih, fokus: 'kbm');

  @override
  void dispose() {
    p.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => ListenableBuilder(
        listenable: p,
        builder: (context, _) => LayarData(
          judul: guruMapelSaja ? 'Laporan' : 'Laporan mengajar',
          bantuan: 'laporan',
          sub: () => '${{for (final x in Data.aktif!.ajar) mapelNama(x.$1)}.join(', ')}, ${Data.aktif!.ajar.length} kelas',
          kol: kolEvaluasi(),
          kunciIsi: const Key('laporan-isi'),
          isi: (context) {
            final a = Data.aktif!, ajar = a.ajar, rg = p.rg, ref = _batas(rg), banyak = {for (final x in ajar) x.$1}.length > 1, k = L.kinerjaMapel(a.id, rg);
            if (ajar.isEmpty) return const [Keadaan('Akun ini belum mengajar mapel.', ikon: Icons.bar_chart)];
            String sub(String m, String kl) {
              final h = _hadir(evMapel([(m, kl)], rg)), n = kurangNilaiKelas(m, kl, ref).n, s = progresSilabus(m, kl, smt: smtKode(ref), tgl: ref);
              return [h == null ? 'Belum ada absen' : 'Hadir $h%', if (n > 0) 'nilai kurang $n santri', if (s.status == 'disetujui' && s.tertinggal > 0) s.nada.$1.toLowerCase()].join(', ');
            }

            return [
              PilihPeriode(p: p, pekan: true),
              if (k.sesi == 0) const Kartu(anak: [Keadaan('Tidak ada jadwal mengajar pada waktu ini.', ikon: Icons.event_available_outlined)]),
              KartuIsian(
                key: ValueKey('isi-${rg.dari}-${rg.sampai}'),
                isi: [...kurangPertemuan(a.id, rg, banyak: banyak), ...kurangNilaiSaya(ajar, rg, banyak: banyak)],
                kosong: k.sesi > 0 ? 'Alhamdulillah, semuanya sudah terisi.' : null,
              ),
              HitungBertahap<Ev>(
                key: ValueKey('${p.jenis}-${rg.dari}'),
                tugas: [() => L.ingat('lmp|${a.id}|${rg.dari}|${rg.sampai}', () => evMapel(ajar, rg))],
                isi: (context, l) => l.first == null
                    ? const SizedBox()
                    : Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                        if (k.sesi > 0) _Angka3([('${k.absen} dari ${k.sesi}', 'pertemuan diabsen', null), ('${k.jurnal} dari ${k.sesi}', 'jurnal terisi', null), (teksPersen(_hadir(l.first!)), 'santri hadir', null)]),
                        Kartu(judul: 'Per kelas', anak: [
                          for (final (m, kl) in ajar)
                            BarisDaftar(key: Key('laporan-$m-$kl'), polos: true, judul: '${banyak ? '${mapelNama(m)} ' : 'Kelas '}$kl', ket: sub(m, kl), ketuk: () => buka<void>(context, LayarLaporanKelas(mapel: m, kelas: kl, per: p))),
                        ]),
                      ]),
              ),
              if (guruMapelSaja || Ai.ada)
                Kartu(anak: [
                  if (guruMapelSaja) BarisDaftar(key: const Key('kinerja-saya'), polos: true, judul: 'Kinerja saya', ket: 'Nilai tiap bulan dan asalnya', ketuk: () => buka<void>(context, const LayarKinerja(tab: 'saya'))),
                  if (Ai.ada) BarisDaftar(polos: true, judul: 'Bahas dengan Asisten AI', ketuk: () => buka<void>(context, LayarAsisten(soal: 'Bahas laporan mengajar ${rg.label} ini: apa yang paling penting diperbaiki?'))),
                ]),
              UnduhRekap(judul: 'Laporan Mapel', rg: rg, ttd: 'mapel', tabel: () => L.denganSemester(ref, () => tabelMapel(ajar, rg))),
            ];
          },
        ),
      );
}

/// Satu kelas: tiga angka, santri yang perlu diperhatikan, lalu semua santri.
class LayarLaporanKelas extends StatefulWidget {
  const LayarLaporanKelas({super.key, required this.mapel, required this.kelas, this.per});
  final String mapel, kelas;
  final Periode? per;

  @override
  State<LayarLaporanKelas> createState() => _LayarLaporanKelasState();
}

class _LayarLaporanKelasState extends State<LayarLaporanKelas> {
  late final p = Periode(jenis: widget.per?.jenis, ref: widget.per?.terpilih, fokus: 'kbm');

  @override
  void dispose() {
    p.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final m = widget.mapel, kl = widget.kelas;
    return ListenableBuilder(
      listenable: p,
      builder: (context, _) => LayarData(
        judul: 'Kelas $kl',
        bantuan: 'rekapKelas',
        sub: () => '${mapelNama(m)}, ${L.santriKelas(kl).length} santri',
        kol: kolEvaluasi(),
        kunciIsi: const Key('laporan-kelas'),
        isi: (context) {
          final rg = p.rg, ref = _batas(rg), l = L.santriKelas(kl);
          final ev = L.ingat('lmk|$m|$kl|${p.jenis}|${rg.dari}', () => denganLalu((x) => evMapel([(m, kl)], x, nilai: true), p.jenis, rg));
          final k = L.kinerjaMapel(L.pengampu(m, kl)?['id'] ?? Data.aktif!.id, rg, kelas: kl, mapel: m);
          final isi = L.denganSemester(ref, () => [for (final s in l) (s: s, h: L.kehadiranKelas(s['id'], m, rg), n: L.nilaiLengkap(s['id'], m) ? L.nilaiAkhir(s['id'], m)?.akhir : null)]);
          final nilai = [for (final x in isi) if (x.n != null) x.n!], adaNilai = nilai.isNotEmpty;
          const kecil = TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: Warna.redup);
          Widget kolom(String t, TextStyle g) => SizedBox(width: MediaQuery.textScalerOf(context).scale(50), child: Text(t, textAlign: TextAlign.right, style: g));
          return [
            PilihPeriode(p: p, pekan: true),
            _Angka3([
              (k.sesi > 0 ? '${k.absen} dari ${k.sesi}' : '–', 'pertemuan diabsen', null),
              (teksPersen(_hadir(ev)), 'santri hadir', k.absen == 0 ? null : () => bukaRincian(context, AsalNilai('kelas', rg, list: l, mapel: m))),
              (adaNilai ? '${(nilai.fold<num>(0, (a, b) => a + b) / nilai.length).round()}' : '–', adaNilai ? 'rata-rata nilai' : 'nilai belum lengkap', null),
            ]),
            if (ev.perhatian.isNotEmpty) Kartu(anak: [DaftarButir(ev: ev, perlu: true, awal: 5)]),
            Kartu(judul: 'Semua santri (${l.length})', anak: [
              Row(children: [const Expanded(child: Text('Nama', style: kecil)), kolom('Hadir', kecil), if (adaNilai) kolom('Nilai', kecil)]),
              for (final x in isi)
                InkWell(
                  key: Key('santri-${x.s['id']}'),
                  onTap: () => bukaRincian(context, AsalNilai('kelas', rg, sid: x.s['id'], mapel: m)),
                  child: ConstrainedBox(
                    constraints: const BoxConstraints(minHeight: 48),
                    child: Row(children: [
                      Expanded(
                        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                          Text('${x.s['nama']}', style: const TextStyle(fontSize: 14.5, height: 1.35, fontWeight: FontWeight.w600)),
                          if (x.h.tot > x.h.h) Text(x.h.teks('pertemuan'), style: const TextStyle(fontSize: 12.5, height: 1.3, color: Warna.redup)),
                        ]),
                      ),
                      kolom(x.h.pct == null ? '–' : '${x.h.pct}%', const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700)),
                      if (adaNilai) kolom('${x.n ?? '–'}', TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700, color: x.n != null && x.n! < L.kkmNilai ? WarnaDasar.merah : Warna.tinta)),
                    ]),
                  ),
                ),
              Catatan(ketHadir),
            ]),
            UnduhRekap(judul: 'Laporan ${mapelNama(m)} Kelas $kl', rg: rg, ttd: 'mapel', tabel: () => L.denganSemester(ref, () => tabelMapel([(m, kl)], rg))),
          ];
        },
      ),
    );
  }
}
