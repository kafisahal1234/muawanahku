// Rekap per modul: Tahfidz, Mapel, Asrama, dan Kesantrian (src/s_rekapmodul.js).

import 'asal_nilai.dart';
import 'absen.dart';
import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'data_web.dart';
import 'gaya.dart' show BarisMenu, GrupBaris;
import 'evaluasi.dart' hide namaHalaqah, namaAsrama;
import 'layar_laporan.dart' show EvaluasiRekap;
import 'material.dart';
import 'panel.dart';
import 'beranda.dart' show pondokSantri;
import 'rencana.dart' show fmtBaris;
import 'tema.dart';
import 'unduh.dart';
import 'unduh_ziyadah.dart';

const _induk = ['santriEdit', 'staffEdit', 'halaqahEdit', 'asramaEdit', 'kalender', 'jadwal'];

String _hal(num baris) {
  if (baris == 0) return '0 hal';
  final h = baris / 15;
  return h >= 20 ? '${fmtAngka(h / 20)} juz' : '${fmtAngka(h)} hal';
}

int _jml<T>(Iterable<T> xs, num Function(T) f) => xs.fold<num>(0, (n, x) => n + f(x)).toInt();

/// Halaqah, asrama, dan pasangan mapel yang boleh direkap akun ini (lingkup() di src/s_rekap.js).
({List<Dok> halaqah, List<Dok> asrama, List<(String, String)> mapel, List<String> pondok}) lingkupRekap() {
  final a = Data.aktif!, r = a.peran, mp = L.mudirPondok(r, a.mudirPondok);
  final hq = L.halaqahDari(a.id), asr = L.asramaDari(a.id);
  final p = {...?mp, if (r.contains('wadir_kesantrian') && a.pondok != null) a.pondok!};
  List<Dok> dulukan(Iterable<Dok> l, Dok? saya) => [if (saya != null) saya, for (final x in l) if (x['id'] != saya?['id']) x];
  final semuaPasang = {for (final j in L.jadwalSemua) ('${j['mapel']}', '${j['kelas']}')}.toList()..sort((x, y) => '${x.$1}${x.$2}'.compareTo('${y.$1}${y.$2}'));
  final ajar = r.contains('guru_mapel') ? a.ajar : const <(String, String)>[];
  return (
    halaqah: r.contains('wadir_tahfidz')
        ? dulukan(L.daftarHalaqah, hq)
        : mp != null
            ? dulukan(L.daftarHalaqah.where((h) => mp.contains(L.pondokHalaqahDok(h))), hq)
            : [if (r.contains('guru_tahfidz') && hq != null) hq],
    asrama: p.isNotEmpty ? dulukan(L.daftarAsrama.where((x) => p.contains(x['pondok'])), asr) : [if (r.contains('musyrif') && asr != null) asr],
    mapel: r.contains('wadir_kurikulum') || (mp != null && mp.length > 1)
        ? semuaPasang
        : mp != null
            ? {...semuaPasang.where((x) => mp.contains(pondokKelas(x.$2))), ...ajar}.toList()
            : ajar,
    pondok: [for (final x in const ['29', '21']) if (p.contains(x)) x],
  );
}

/// Kerangka layar rekap: pilihan periode di atas, lalu isi yang dihitung ulang saat periode atau data berubah.
class _Rekap extends StatefulWidget {
  const _Rekap({required this.judul, required this.sub, required this.bantuan, required this.kol, required this.fokus, required this.isi, this.evaluasi, required this.unduh, this.per});
  final Periode? per; // waktu yang sedang dipilih di Laporan
  final String Function() judul, sub;
  final String bantuan, fokus;
  final List<String> kol;
  final List<Widget> Function(Rentang) isi;
  final UnduhRekap? Function(Periode) unduh;
  final Ev Function(Rentang)? Function()? evaluasi; // null = belum ada yang bisa dievaluasi

  @override
  State<_Rekap> createState() => _RekapState();
}

class _RekapState extends State<_Rekap> {
  late final p = Periode(jenis: widget.per?.jenis, ref: widget.per?.ref, fokus: widget.fokus);
  bool rinci = false;

  @override
  void dispose() {
    p.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => ListenableBuilder(
        listenable: p,
        builder: (context, _) => LayarData(
          judul: widget.judul(),
          sub: widget.sub,
          bantuan: widget.bantuan,
          kol: [...widget.kol, 'tindakLanjut'],
          kunciIsi: const Key('rekap-isi'),
          isi: (_) {
            final ev = widget.evaluasi?.call();
            return [
              PilihPeriode(p: p, fokus: widget.fokus),
              if (ev != null) ...[
                EvaluasiRekap(kunci: '${widget.judul()}|${widget.sub()}', jenis: p.jenis, rg: p.rg, buat: ev),
                GrupBaris([
                  BarisMenu(
                    key: const Key('buka-rinci'), ikon: Icons.view_agenda_outlined, nada: 'teal', judul: rinci ? 'Tutup rincian' : 'Rincian per aspek', ket: 'Angka tiap santri, halaqah, atau kelas',
                    kanan: Icon(rinci ? Icons.expand_less : Icons.expand_more, size: 20, color: Warna.redup), ketuk: () => setState(() => rinci = !rinci),
                  ),
                ]),
              ],
              if (ev == null || rinci) ...widget.isi(p.rg),
              if (widget.unduh(p) case final u?) u,
            ];
          },
        ),
      );
}

// ================= TAHFIDZ =================
class LayarRekapTahfidz extends StatelessWidget {
  const LayarRekapTahfidz({super.key, this.halaqah, this.per});
  final Periode? per;
  final String? halaqah;

  List<Dok> get _hq => halaqah != null ? [if (L.halaqah(halaqah) != null) L.halaqah(halaqah)!] : lingkupRekap().halaqah;

  @override
  Widget build(BuildContext context) => _Rekap(
        per: per,
        judul: () => _hq.length == 1 ? 'Laporan ${_hq.first['nama']}' : 'Laporan Tahfidz',
        sub: () {
          final n = _jml(_hq, (h) => L.santriHalaqahId(h['id']).length);
          return _hq.length == 1 ? '${L.pendek(_hq.first['guru'])} · $n santri' : '${_hq.length} halaqah · $n santri';
        },
        bantuan: 'rekapTahfidz',
        fokus: 'halaqah',
        evaluasi: () => _hq.isEmpty ? null : (rg) => evTahfidz([for (final h in _hq) ...L.santriHalaqahId(h['id'])], rg, halaqah: [for (final h in _hq) h['id']]),
        kol: const [..._induk, 'absenHalaqah', 'setoran', 'tahsin', 'tahsinAwal', 'dataAwal', 'target'],
        isi: _isi,
        unduh: (p) => _hq.isEmpty
            ? null
            : UnduhRekap(
                judul: _hq.length == 1 ? 'Laporan ${_hq.first['nama']}' : 'Laporan Tahfidz',
                rg: p.rg,
                ttd: 'tahfidz',
                tabel: () => tabelTahfidz(_hq, p.rg),
                ekstra: [
                  (
                    judul: 'Laporan Ziyadah ${p.jenis == 'bulanan' ? 'Bulanan' : p.jenis == 'mid' ? 'Tengah Semester' : 'Semester'}',
                    ket: 'Per halaqah: juz, jumlah, dari dan sampai surah, keterangan${_hq.length > 1 ? ' · ${_hq.length} halaqah' : ''}',
                    ketuk: (c) => unduhLaporanZiyadah(c, _hq, p.rg, p.jenis),
                  )
                ],
              ),
      );

  List<Widget> _isi(Rentang rg) {
    final hqs = _hq;
    if (hqs.isEmpty) return const [Keadaan('Akun ini belum memegang halaqah.')];
    final satu = hqs.length == 1;
    List<({Dok s, bool iq})> anggota(Dok h) => [for (final s in L.santriHalaqahId(h['id'])) (s: s, iq: L.iqra(s))];
    final d = [for (final h in hqs) ...anggota(h)];
    final x = (Dok s) => L.tahfidzDalam(s['id'], rg); // ignore: prefer_function_declarations_over_variables
    int tg(Dok s) => L.targetBaris(rg, pondokSantri(s)).baris;
    final quran = [for (final o in d) if (!o.iq) o.s], iq = [for (final o in d) if (o.iq) o.s];
    final kin = [for (final h in hqs) L.kinerjaHalaqah(h['id'], rg)];
    final isiAll = _jml(kin, (k) => k.isi), sesiAll = _jml(kin, (k) => k.sesi), absenGuru = persen(isiAll, sesiAll);
    final kh = rata([for (final o in d) L.kehadiranHalaqah(o.s['id'], rg).pct]);
    final baris = _jml(d, (o) => x(o.s).zBaris), capai = quran.where((s) => x(s).zBaris >= tg(s)).length;
    final pq = {for (final s in quran) pondokSantri(s)}.toList();
    String tTeks(String p) {
      final t = L.targetBaris(rg, p);
      return 'target ${fmtAngka(t.hal)} halaman (${t.hari} hari aktif)';
    }

    final tgTeks = pq.length == 1 ? tTeks(pq.first) : pq.map((p) => 'Pondok $p ${tTeks(p)}').join(' · ');
    String subH(Dok h) => '${L.pendek(h['guru'])} · ${L.santriHalaqahId(h['id']).length} santri';
    String nadaT(int b, int t) => t == 0 ? (b > 0 ? 'green' : 'muted') : b >= t ? 'green' : b >= t / 2 ? 'gold' : b > 0 ? 'red' : 'muted';
    List<BarisPanel> per(BarisPanel Function(Dok) santri, List<Dok> daftar, BarisPanel Function(Dok, List<({Dok s, bool iq})>) hq) => satu ? [for (final s in daftar) santri(s)] : [for (final h in hqs) hq(h, anggota(h))];
    final semua = [for (final o in d) o.s], muro = _jml(d, (o) => x(o.s).muro), muroHal = _jml(d, (o) => x(o.s).muroHal), manzil = _jml(d, (o) => x(o.s).manzil);
    final tasmi = [for (final s in semua) if (x(s).tasmiLulus.isNotEmpty) s], perJuz = <int, int>{};
    for (final s in tasmi) {
      for (final j in x(s).tasmiLulus) {
        perJuz[j] = (perJuz[j] ?? 0) + 1;
      }
    }
    final juz = perJuz.keys.toList()..sort((a, b) => b - a);
    final uji = _jml(d, (o) => x(o.s).tasmiUji), nTasmi = _jml(tasmi, (s) => x(s).tasmiLulus.length);
    final cap = [for (final s in quran) L.capaianJuz(s)], avg = rata([for (final c in cap) c.pct]);
    final menunggu = iq.where((s) => L.tahsinStatus(s)?.siapUjian ?? false).length;
    return [
      PanelRekap(
        ikon: Icons.groups_outlined, judul: 'Kehadiran santri', persen: true, besar: kh == null ? null : '$kh%', nadaBesar: nadaPersen(kh), catatan: catatanHadir, asal: AsalNilai('halaqah', rg, list: [for (final o in d) o.s]),
        ket: absenGuru == null ? 'Absen guru belum ada' : L.lengkapAbsen(isiAll, sesiAll).teks,
        baris: per((s) {
          final k = L.kehadiranHalaqah(s['id'], rg);
          return bp(s['nama'], 'Kelas ${s['kelas']}${k.tot > 0 ? ' · ${k.teks('halaqah')}' : ''}${k.sesi > 0 ? ' · ${L.lengkapAbsen(k.tot, k.sesi).pendek}' : ''}', k.pct, teksPersen(k.pct), null, AsalNilai('halaqah', rg, sid: s['id']));
        }, semua, (h, a) {
          final v = rata([for (final o in a) L.kehadiranHalaqah(o.s['id'], rg).pct]), k = L.kinerjaHalaqah(h['id'], rg);
          return bp(h['nama'], '${subH(h)}${k.sesi > 0 ? ' · ${L.lengkapAbsen(k.isi, k.sesi).pendek}' : ''}', v, teksPersen(v), null, AsalNilai('halaqah', rg, list: [for (final o in a) o.s]));
        }),
      ),
      if (!satu)
        PanelRekap(ikon: Icons.fact_check_outlined, nada: 'blue', judul: 'Absen guru terisi', ket: 'Sesi halaqah yang sudah diabsen', persen: true, besar: absenGuru == null ? null : '$absenGuru%', nadaBesar: nadaPersen(absenGuru), baris: [
          for (final (i, h) in hqs.indexed) bp(h['nama'], L.pendek(h['guru']), kin[i].pct, teksPersen(kin[i].pct))
        ]),
      if (quran.isNotEmpty) ...[
        PanelRekap(
          ikon: Icons.menu_book_outlined, judul: 'Ziyadah (hafalan baru)', besar: _hal(baris),
          ket: '${tgTeks[0].toUpperCase()}${tgTeks.substring(1)} per santri · $capai dari ${quran.length} santri tercapai',
          baris: per((s) {
            final t = x(s);
            return bp(s['nama'], t.zBaris >= tg(s) ? 'Target tercapai' : t.zHari > 0 ? '${t.zHari} hari setor' : 'Belum ziyadah', t.zBaris, _hal(t.zBaris), nadaT(t.zBaris, tg(s)));
          }, quran, (h, a) {
            final q = [for (final o in a) if (!o.iq) o.s], b = _jml(a, (o) => x(o.s).zBaris);
            return bp(h['nama'], '${q.where((s) => x(s).zBaris >= tg(s)).length}/${q.length} santri capai target', b, _hal(b));
          }),
        ),
        PanelRekap(
          ikon: Icons.flag_outlined, nada: 'blue', judul: 'Capaian target semester', persen: true, besar: avg == null ? null : '$avg%', nadaBesar: nadaPersen(avg),
          ket: 'Target ${fmtAngka(L.targetSemester)} juz per santri · ${cap.where((c) => c.tercapai).length} dari ${cap.length} santri tercapai',
          baris: per((s) {
            final c = L.capaianJuz(s);
            return bp(s['nama'], '${fmtAngka(c.juz, 2)} dari ${fmtAngka(c.target)} juz · total ${L.hafal(s).jumlah}', c.pct, '${c.pct}%');
          }, quran, (h, a) {
            final v = rata([for (final o in a) if (!o.iq) L.capaianJuz(o.s).pct]);
            return bp(h['nama'], L.pendek(h['guru']), v, teksPersen(v));
          }),
        ),
        PanelRekap(
          ikon: Icons.repeat, nada: 'gold', judul: 'Murojaah', ket: '$muro kali setor', besar: '$muroHal hal',
          baris: per((s) => bp(s['nama'], 'Kelas ${s['kelas']}', x(s).muroHal, '${x(s).muroHal} hal'), quran, (h, a) {
            final v = _jml(a, (o) => x(o.s).muroHal);
            return bp(h['nama'], subH(h), v, '$v hal');
          }),
        ),
        if (manzil > 0)
          PanelRekap(
            ikon: Icons.layers_outlined, nada: 'blue', judul: 'Manzil', ket: 'Setoran pekanan', besar: '$manzil×',
            baris: per((s) => bp(s['nama'], x(s).manzil > 0 ? 'Nilai rata-rata ${x(s).manzilNilai ?? '—'}' : 'Belum setor manzil', x(s).manzil, '${x(s).manzil}×'), quran, (h, a) {
              final v = _jml(a, (o) => x(o.s).manzil);
              return bp(h['nama'], subH(h), v, '$v×');
            }),
          ),
      ],
      if (iq.isNotEmpty)
        PanelRekap(
          ikon: Icons.auto_stories_outlined, nada: 'blue', judul: "Tahsin (Iqro')", ket: "${iq.length} santri masih Iqro'${menunggu > 0 ? ' · $menunggu menunggu ujian' : ''}", besar: '${_jml(iq, (s) => x(s).tahsinHal)} hal',
          baris: [for (final s in iq) bp(s['nama'], L.tahsinStatus(s)?.label ?? 'Kelas ${s['kelas']}', x(s).tahsinHal, '${x(s).tahsinHal} hal')],
        ),
      PanelRekap(
        ikon: Icons.workspace_premium_outlined, nada: 'gold', judul: "Tasmi' lulus", besar: '$nTasmi juz', kosong: "Belum ada santri yang lulus tasmi' pada periode ini.",
        ket: juz.isNotEmpty ? juz.map((j) => 'Juz $j: ${perJuz[j]} santri').join(' · ') : uji > 0 ? '$uji kali ujian' : "Belum ada ujian tasmi'",
        baris: [for (final s in tasmi) bp(s['nama'], 'Juz ${x(s).tasmiLulus.join(', ')}', x(s).tasmiLulus.length, '${x(s).tasmiLulus.length} juz')],
      ),
      if (satu && quran.isNotEmpty) Catatan('Total hafalan baru periode ini: ${fmtBaris(baris)}.'),
    ];
  }
}

// ================= MAPEL =================
typedef _Santri = ({Dok s, Hadir kh, int? pj, Nilai na, bool lengkap});
typedef _Kelas = ({String mp, String k, String guru, ({int sesi, int absen, int jurnal, int? pct, int? pctJ}) kj, List<_Santri> d, int nProjek, int? kh, int naAda, int naBawah, int? naRata});

_Kelas _dataKelas(String mp, String k, Rentang rg) {
  final g = '${L.jadwalSemua.where((j) => j['mapel'] == mp && j['kelas'] == k).firstOrNull?['guru'] ?? L.pengampu(mp, k)?['id'] ?? ''}';
  final pj = L.projekDalam(mp, k, rg);
  final d = <_Santri>[
    for (final s in L.santriKelas(k))
      (s: s, kh: L.kehadiranKelas(s['id'], mp, rg), pj: rata([for (final p in pj) p.nilai[s['id']]]), na: L.nilaiAkhir(s['id'], mp)!, lengkap: L.nilaiAkhir(s['id'], mp)!.akhir != null && L.nilaiLengkap(s['id'], mp)),
  ];
  final a = [for (final o in d) if (o.lengkap) o.na.akhir!];
  return (mp: mp, k: k, guru: g, kj: L.kinerjaMapel(g.isEmpty ? null : g, rg, kelas: k), d: d, nProjek: pj.length, kh: rata([for (final o in d) o.kh.pct]), naAda: a.length, naBawah: a.where((v) => v < L.kkmNilai).length, naRata: rata(a));
}

String _nadaNilai(num? v) => v == null ? 'muted' : v < L.kkmNilai ? 'red' : v >= 90 ? 'green' : v >= 80 ? 'blue' : 'gold';

class LayarRekapMapel extends StatelessWidget {
  const LayarRekapMapel({super.key, this.mapel, this.kelas, this.milikSaya = false, this.kurikulum = false, this.per});
  final Periode? per;
  final String? mapel, kelas;
  final bool milikSaya, kurikulum;

  List<(String, String)> get _pasang => mapel != null && kelas != null
      ? [(mapel!, kelas!)]
      : milikSaya && Data.aktif!.ajar.isNotEmpty
          ? Data.aktif!.ajar
          : lingkupRekap().mapel;
  String _nm(String m) => mapelBawaan[m] ?? m;

  @override
  Widget build(BuildContext context) => _Rekap(
        per: per,
        judul: () => _pasang.length == 1 ? '${_nm(_pasang.first.$1)} · Kelas ${_pasang.first.$2}' : (kurikulum ? 'Laporan KBM' : 'Laporan Mapel'),
        sub: () => _pasang.length == 1 ? '${L.santriKelas(_pasang.first.$2).length} santri' : '${_pasang.length} kelas · ${{for (final x in _pasang) x.$1}.length} mapel',
        bantuan: 'rekapMapel',
        fokus: 'kbm',
        evaluasi: () => _pasang.isEmpty ? null : (rg) => evMapel(_pasang, rg, nilai: true),
        kol: const [..._induk, 'absenKelas', 'nilaiMapel'],
        isi: _isi,
        unduh: (p) => _pasang.isEmpty
            ? null
            : UnduhRekap(
                judul: _pasang.length == 1 ? 'Laporan ${_nm(_pasang.first.$1)} Kelas ${_pasang.first.$2}' : (kurikulum ? 'Laporan KBM' : 'Laporan Mapel'),
                rg: p.rg,
                ttd: 'mapel',
                tabel: () => tabelMapel(_pasang, p.rg),
              ),
      );

  List<Widget> _isi(Rentang rg) {
    final ps = _pasang;
    if (ps.isEmpty) return const [Keadaan('Akun ini belum mengajar mapel.')];
    if (ps.length == 1) return _satu(_dataKelas(ps.first.$1, ps.first.$2, rg), rg);
    final semua = [for (final (m, k) in ps) _dataKelas(m, k, rg)];
    String nm(_Kelas x) => '${_nm(x.mp)} · Kelas ${x.k}';
    String sub(_Kelas x) => '${x.guru.isEmpty ? '—' : L.pendek(x.guru)} · ${x.d.length} santri';
    final terl = _jml(semua, (x) => x.kj.absen), ses = _jml(semua, (x) => x.kj.sesi), jur = _jml(semua, (x) => x.kj.jurnal), kh = rata([for (final x in semua) x.kh]);
    final ada = _jml(semua, (x) => x.naAda), bawah = _jml(semua, (x) => x.naBawah), pj = [for (final x in semua) if (x.nProjek > 0) x];
    return [
      PanelRekap(
        ikon: Icons.workspace_premium_outlined, nada: bawah > 0 ? 'red' : 'gold', judul: 'Nilai Akhir per Mapel', persen: true,
        ket: ada > 0 ? '$bawah dari $ada santri di bawah KKM ${L.kkmNilai}' : 'Belum ada nilai akhir yang lengkap',
        besar: ada > 0 ? '${persen(ada - bawah, ada)}%' : null, nadaBesar: bawah > 0 ? 'red' : 'green',
        catatan: 'Persen = bagian santri yang nilai akhirnya sudah mencapai KKM, dari santri yang nilainya sudah lengkap (projek, UTS, UAS, aspek).',
        baris: [
          for (final m in {for (final x in ps) x.$1})
            () {
              final xs = [for (final x in semua) if (x.mp == m) x], a = _jml(xs, (x) => x.naAda), b = _jml(xs, (x) => x.naBawah), r = rata([for (final x in xs) x.naRata]);
              return bp(_nm(m), 'Kelas ${xs.map((x) => x.k).join(', ')}${a > 0 ? ' · rata-rata $r' : ''}', a > 0 ? persen(a - b, a) : null, a > 0 ? '$b dari $a di bawah KKM' : 'Belum lengkap', a > 0 ? (b > 0 ? 'red' : 'green') : 'muted');
            }()
        ],
      ),
      PanelRekap(ikon: Icons.groups_outlined, judul: 'Kehadiran santri', ket: 'Rata-rata per mapel dan kelas', persen: true, besar: kh == null ? null : '$kh%', nadaBesar: nadaPersen(kh), catatan: catatanHadir, baris: [
        for (final x in semua) bp(nm(x), '${sub(x)}${x.kj.sesi > 0 ? ' · ${L.lengkapAbsen(x.kj.absen, x.kj.sesi).pendek}' : ''}', x.kh, teksPersen(x.kh), null, AsalNilai('kelas', rg, list: [for (final o in x.d) o.s], mapel: x.mp))
      ]),
      PanelRekap(ikon: Icons.fact_check_outlined, nada: 'blue', judul: 'Pertemuan terlaksana', ket: '$terl dari $ses pertemuan sudah diabsen', persen: true, besar: persen(terl, ses) == null ? null : '${persen(terl, ses)}%', nadaBesar: nadaPersen(persen(terl, ses)), baris: [
        for (final x in semua) bp(nm(x), sub(x), x.kj.pct, teksPersen(x.kj.pct))
      ]),
      PanelRekap(ikon: Icons.edit_note, nada: 'blue', judul: 'Jurnal mengajar terisi', ket: '$jur dari $ses pertemuan ada materinya', persen: true, besar: persen(jur, ses) == null ? null : '${persen(jur, ses)}%', nadaBesar: nadaPersen(persen(jur, ses)), baris: [
        for (final x in semua) bp(nm(x), sub(x), x.kj.pctJ, teksPersen(x.kj.pctJ))
      ]),
      if (pj.isNotEmpty)
        PanelRekap(ikon: Icons.assignment_outlined, nada: 'blue', judul: 'Projek', ket: 'Jumlah projek dalam periode ini', besar: '${_jml(pj, (x) => x.nProjek)}', baris: [for (final x in pj) bp(nm(x), sub(x), x.nProjek, '${x.nProjek} projek')]),
    ];
  }

  List<Widget> _satu(_Kelas x, Rentang rg) {
    final belum = x.d.length - x.naAda, lk = L.lengkapAbsen(x.kj.absen, x.kj.sesi, 'pertemuan').teks, rp = rata([for (final o in x.d) o.pj]);
    return [
      PanelRekap(ikon: Icons.groups_outlined, judul: 'Kehadiran santri', ket: 'Rata-rata kelas${lk.isEmpty ? '' : ' · $lk'}', persen: true, besar: x.kh == null ? null : '${x.kh}%', nadaBesar: nadaPersen(x.kh), catatan: catatanHadir, batas: 40, asal: AsalNilai('kelas', rg, list: [for (final o in x.d) o.s], mapel: x.mp), baris: [
        for (final o in x.d) bp(o.s['nama'], o.kh.sesi > 0 ? '${L.lengkapAbsen(o.kh.tot, o.kh.sesi, 'pertemuan').teks}${o.kh.tot > o.kh.h ? ' · ${o.kh.teks('pertemuan')}' : ''}' : '', o.kh.pct, teksPersen(o.kh.pct), null, AsalNilai('kelas', rg, sid: o.s['id'], mapel: x.mp))
      ]),
      PanelRekap(ikon: Icons.fact_check_outlined, nada: 'blue', judul: 'Pertemuan terlaksana', ket: '${x.kj.absen} dari ${x.kj.sesi} pertemuan sudah diabsen', besar: x.kj.pct == null ? null : '${x.kj.pct}%', nadaBesar: nadaPersen(x.kj.pct)),
      PanelRekap(ikon: Icons.edit_note, nada: 'blue', judul: 'Jurnal mengajar terisi', ket: '${x.kj.jurnal} dari ${x.kj.sesi} pertemuan ada materinya', besar: x.kj.pctJ == null ? null : '${x.kj.pctJ}%', nadaBesar: nadaPersen(x.kj.pctJ)),
      PanelRekap(
        ikon: Icons.workspace_premium_outlined, nada: x.naBawah > 0 ? 'red' : 'gold', judul: 'Nilai Akhir Mapel', besar: x.naRata == null ? null : '${x.naRata}', nadaBesar: _nadaNilai(x.naRata), batas: 40,
        ket: x.naAda > 0 ? '${x.naBawah} dari ${x.naAda} santri di bawah KKM ${L.kkmNilai}${belum > 0 ? ' · $belum belum lengkap' : ''}' : 'Belum ada nilai akhir yang lengkap (projek, UTS, UAS, aspek)',
        catatan: 'Nilai akhir = 50% PAS (projek+UTS+UAS) + 35% rata-rata aspek + 15% kehadiran. Hanya nilai yang lengkap yang dihitung di bawah KKM.',
        baris: [for (final o in x.d) bp(o.s['nama'], o.lengkap ? 'Predikat ${L.predikat(o.na.akhir).h}' : 'Belum lengkap', o.lengkap ? o.na.akhir : null, o.lengkap ? '${o.na.akhir}' : 'Belum lengkap', _nadaNilai(o.lengkap ? o.na.akhir : null))],
      ),
      if (x.nProjek > 0)
        PanelRekap(ikon: Icons.assignment_outlined, nada: 'blue', judul: 'Nilai projek', ket: '${x.nProjek} projek dinilai pada periode ini', persen: true, besar: rp == null ? null : '$rp', nadaBesar: nadaPersen(rp), baris: [for (final o in x.d) bp(o.s['nama'], '', o.pj, '${o.pj ?? '—'}')]),
    ];
  }
}

// ================= ASRAMA =================
class LayarRekapAsrama extends StatelessWidget {
  const LayarRekapAsrama({super.key, this.asrama, this.per});
  final Periode? per;
  final String? asrama;
  List<Dok> get _asr => asrama != null ? [if (L.asrama(asrama) != null) L.asrama(asrama)!] : lingkupRekap().asrama;

  @override
  Widget build(BuildContext context) => _Rekap(
        per: per,
        judul: () => _asr.length == 1 ? 'Laporan Asrama ${_asr.first['nama']}' : 'Laporan Asrama',
        sub: () => '${_asr.length == 1 ? L.pendek(_asr.first['musyrif']) : '${_asr.length} asrama'} · ${_jml(_asr, (a) => L.santriAsrama(a['id']).length)} santri',
        bantuan: 'rekapAsrama',
        fokus: 'asrama',
        evaluasi: () => _asr.isEmpty ? null : (rg) => evAsrama([for (final a in _asr) ...L.santriAsrama(a['id'])], rg, asrama: _asr),
        kol: const [..._induk, 'mutabaah', 'mutLibur', 'izinGuru', 'izin'],
        unduh: (p) => _asr.isEmpty
            ? null
            : UnduhRekap(judul: _asr.length == 1 ? 'Laporan Asrama ${_asr.first['nama']}' : 'Laporan Asrama', rg: p.rg, ttd: 'asrama', tabel: () => tabelAsrama(_asr, p.rg)),
        isi: (rg) {
          final asr = _asr;
          if (asr.isEmpty) return const [Keadaan('Akun ini belum memegang asrama.')];
          final satu = asr.length == 1, semua = [for (final a in asr) ...L.santriAsrama(a['id'])], ku = [for (final a in asr) L.kinerjaMut(a['id'], rg)];
          final isi = _jml(ku, (k) => k.isi), tgt = _jml(ku, (k) => k.target), pc = persen(isi, tgt);
          final libur = _jml(asr, (a) => L.hariAktifDalam(rg, 'mutabaah', '${a['pondok']}').where((t) => L.asramaTidakDinilai(a, t)).length);
          String subA(Dok a) => '${L.pendek(a['musyrif'])} · Pondok ${a['pondok']} · ${L.santriAsrama(a['id']).length} santri';
          String kurang(Dok s) {
            final m = L.mutPersen(s, rg);
            return L.mutKurang((hari: m.hari, isi: m.isi));
          }

          String subS(Dok s) => 'Kelas ${s['kelas']}${L.izinAktif(s['id']).isNotEmpty ? ' · sedang izin' : ''}${kurang(s)}';
          PanelRekap satuPanel(IconData ik, String nada, String judul, String ket, int? Function(Dok) f) {
            final v = rata([for (final s in semua) f(s)]);
            return PanelRekap(ikon: ik, nada: nada, judul: judul, ket: ket, persen: true, besar: v == null ? null : '$v%', nadaBesar: nadaPersen(v), batas: 30, asal: AsalNilai('mut', rg, list: semua), baris: satu
                ? [for (final s in semua) bp(s['nama'], subS(s), f(s), teksPersen(f(s)), null, AsalNilai('mut', rg, sid: s['id']))]
                : [for (final a in asr) () { final r = rata([for (final s in L.santriAsrama(a['id'])) f(s)]); return bp('Asrama ${a['nama']}', subA(a), r, teksPersen(r), null, AsalNilai('mut', rg, list: L.santriAsrama(a['id']))); }()]);
          }

          return [
            satuPanel(Icons.mosque_outlined, 'green', 'Ibadah', "Rata-rata capaian mutaba'ah ibadah", (s) => L.mutPersen(s, rg).ibadah),
            satuPanel(Icons.favorite_border, 'blue', 'Adab', "Rata-rata capaian mutaba'ah adab", (s) => L.mutPersen(s, rg).adab),
            PanelRekap(
              ikon: Icons.fact_check_outlined, nada: 'blue', judul: "Mutaba'ah terisi", ket: 'Diisi menyusul ${_jml(ku, (k) => k.menyusul)}× · $libur hari tidak dinilai', persen: true, besar: pc == null ? null : '$pc%', nadaBesar: nadaPersen(pc),
              baris: satu ? null : [for (final (i, a) in asr.indexed) bp('Asrama ${a['nama']}', subA(a), ku[i].pct, teksPersen(ku[i].pct))],
              catatan: satu ? null : "Mutaba'ah dihitung Senin–Jumat. Hari terlewat bisa diisi menyusul paling lambat 7 hari; hari wali asrama berhalangan atau santri izin tidak mengurangi nilai.",
            ),
          ];
        },
      );
}

// ================= CEKLIS MUSYRIF =================
/// Rekap ceklis harian semua wali asrama, untuk Mudir (RekapKhidmah di src/s_khidmah.js).
class LayarRekapCeklis extends StatelessWidget {
  const LayarRekapCeklis({super.key, this.pondok, this.per});
  final Periode? per;
  final String? pondok;

  List<(Dok, Dok)> get _wali => [
        for (final a in L.daftarAsrama)
          if (ada(a['musyrif']) && (pondok == null || a['pondok'] == pondok))
            if (L.staf(a['musyrif']) case final g?) (a, g),
      ];

  @override
  Widget build(BuildContext context) => _Rekap(
        per: per,
        judul: () => 'Laporan Ceklis Musyrif',
        sub: () => 'Ceklis harian wali asrama${pondok == null ? '' : ' · Pondok $pondok'}',
        bantuan: 'rekapKhidmah',
        fokus: 'asrama',
        evaluasi: () => _wali.isEmpty ? null : (rg) => evKinerja([for (final (_, g) in _wali) g], rg),
        kol: const [..._induk, 'khidmah', 'setoran', 'absenHalaqah', 'absenKelas', 'mutabaah', 'mutLibur', 'izinGuru', 'izin', 'sakit'],
        unduh: (p) => _wali.isEmpty
            ? null
            : UnduhRekap(
                judul: 'Laporan Ceklis Musyrif',
                rg: p.rg,
                ttd: 'kesantrian',
                tabel: () {
                  final l = [for (final (a, g) in _wali) (a, g, rekapKhidmah(g['id'], p.rg))]..sort((x, y) => (y.$3.pct ?? -1).compareTo(x.$3.pct ?? -1));
                  return (
                    catatan: "Persentase = tugas terlaksana dibanding tugas yang berlaku pada hari itu. Sebagian tugas terisi otomatis dari absen halaqah, setoran, dan mutaba'ah. Hari wali asrama izin tidak dihitung bila kosong.",
                    bagian: [
                      BagianTabel('Per wali asrama', const ['No', 'Wali asrama', 'Asrama', 'Pondok', 'Terlaksana', 'Hari diisi'], [
                        for (final (i, (a, g, r)) in l.indexed) [i + 1, g['nama'], a['nama'], a['pondok'], teksPersen(r.pct), '${r.hariIsi} dari ${r.hari} hari'],
                      ]),
                    ],
                  );
                },
              ),
        isi: (rg) {
          final l = [for (final (a, g) in _wali) (a, g, rekapKhidmah(g['id'], rg))], v = rata([for (final x in l) x.$3.pct]);
          if (l.isEmpty) return const [Keadaan('Belum ada wali asrama.')];
          return [
            PanelRekap(
              ikon: Icons.checklist_rounded,
              nada: 'green',
              judul: 'Tugas harian terlaksana',
              ket: '${l.length} wali asrama${v == null ? '' : ' · ${l.where((x) => (x.$3.pct ?? 100) < 75).length} di bawah 75%'}',
              persen: true,
              besar: v == null ? null : '$v%',
              nadaBesar: nadaPersen(v),
              baris: [for (final (a, g, r) in l) bp(g['nama'], 'Asrama ${a['nama']} · Pondok ${a['pondok']} · diisi ${r.hariIsi} dari ${r.hari} hari', r.pct, teksPersen(r.pct))],
              catatan: "Sebagian tugas terisi otomatis dari data aplikasi (absen halaqah, setoran, mutaba'ah), jadi tidak bisa dicentang tanpa bukti.",
            ),
          ];
        },
      );
}

// ================= KESANTRIAN =================
class LayarRekapKesantrian extends StatelessWidget {
  const LayarRekapKesantrian({super.key, this.asrama, this.pondok, this.per});
  final Periode? per;
  final String? asrama, pondok;
  List<Dok> get _asr => asrama != null ? [if (L.asrama(asrama) != null) L.asrama(asrama)!] : [for (final a in lingkupRekap().asrama) if (pondok == null || a['pondok'] == pondok) a];

  @override
  Widget build(BuildContext context) => _Rekap(
        per: per,
        judul: () => _asr.length == 1 ? 'Kesantrian · Asrama ${_asr.first['nama']}' : pondok != null ? 'Laporan Kesantrian · Pondok $pondok' : 'Laporan Kesantrian',
        sub: () => 'Izin dan pelanggaran · ${_jml(_asr, (a) => L.santriAsrama(a['id']).length)} santri',
        bantuan: 'rekapKesantrian',
        fokus: 'asrama',
        evaluasi: () => _asr.isEmpty ? null : (rg) => evKesantrian([for (final a in _asr) ...L.santriAsrama(a['id'])], rg),
        kol: const [..._induk, 'izin', 'bap', 'rekapPimpinan'],
        unduh: (p) => _asr.isEmpty
            ? null
            : UnduhRekap(
                judul: _asr.length == 1 ? 'Kesantrian · Asrama ${_asr.first['nama']}' : pondok != null ? 'Laporan Kesantrian · Pondok $pondok' : 'Laporan Kesantrian',
                rg: p.rg,
                ttd: 'kesantrian',
                tabel: () => tabelKesantrian(_asr, p.rg),
              ),
        isi: (rg) {
          final asr = _asr;
          if (asr.isEmpty) return const [Keadaan('Tidak ada data kesantrian untuk akun ini.')];
          const alh = 'Alhamdulillah, tidak ada catatan pada periode ini.';
          final satu = asr.length == 1;
          List<Dok> ang(Dok a) => L.santriAsrama(a['id']);
          final d = [for (final a in asr) ...ang(a)];
          final iz = {for (final s in d) s['id']: L.izinDalam(s['id'], rg)}, pl = {for (final s in d) s['id']: L.pelanggaranDalam(s['id'], rg)};
          int nPl(Dok s) => pl[s['id']]!.ringan + pl[s['id']]!.sedang + pl[s['id']]!.berat;
          int poin(Dok s) => pl[s['id']]!.poinRingan + pl[s['id']]!.poinSB;
          final izin = _jml(d, (s) => iz[s['id']]!.n), telat = _jml(d, (s) => iz[s['id']]!.telat), ri = _jml(d, (s) => pl[s['id']]!.ringan), se = _jml(d, (s) => pl[s['id']]!.sedang), be = _jml(d, (s) => pl[s['id']]!.berat), tot = _jml(d, poin);
          String subS(Dok s) => 'Kelas ${s['kelas']} · ${L.asrama(s['asrama'])?['nama'] ?? 'Belum ada asrama'}';
          String subA(Dok a) => '${L.pendek(a['musyrif'])} · Pondok ${a['pondok']}';
          return [
            PanelRekap(ikon: Icons.door_front_door_outlined, nada: 'blue', judul: 'Izin keluar', ket: '${d.where((s) => iz[s['id']]!.n > 0).length} santri izin', besar: '$izin×', kosong: alh, baris: satu
                ? [for (final s in d) if (iz[s['id']]!.n > 0) bp(s['nama'], subS(s), iz[s['id']]!.n, '${iz[s['id']]!.n}×')]
                : [for (final a in asr) () { final n = _jml(ang(a), (s) => iz[s['id']]!.n); return bp('Asrama ${a['nama']}', subA(a), n, '$n×'); }()]),
            PanelRekap(ikon: Icons.schedule, nada: 'red', judul: 'Terlambat kembali', ket: izin > 0 ? '${persen(telat, izin)}% dari izin' : 'Dari izin keluar', besar: '$telat×', nadaBesar: telat > 0 ? 'red' : 'green', kosong: 'Tidak ada santri yang terlambat kembali.', baris: [
              for (final s in d) if (iz[s['id']]!.telat > 0) bp(s['nama'], subS(s), iz[s['id']]!.telat, '${iz[s['id']]!.telat}×', 'red')
            ]),
            PanelRekap(ikon: Icons.warning_amber_outlined, nada: 'gold', judul: 'Pelanggaran (BAP)', ket: 'Ringan $ri · Sedang $se · Berat $be', besar: '${ri + se + be}', nadaBesar: se + be > 0 ? 'red' : ri > 0 ? 'gold' : 'green', kosong: alh, baris: satu
                ? [for (final s in d) if (nPl(s) > 0) bp(s['nama'], pl[s['id']]!.bap.map((b) => b['pelanggaranNama'] ?? '').join(', '), nPl(s), '${nPl(s)}×', pl[s['id']]!.sedang + pl[s['id']]!.berat > 0 ? 'red' : 'gold')]
                : [
                    for (final a in asr)
                      () {
                        final r = _jml(ang(a), (s) => pl[s['id']]!.ringan), sd = _jml(ang(a), (s) => pl[s['id']]!.sedang), b = _jml(ang(a), (s) => pl[s['id']]!.berat);
                        return bp('Asrama ${a['nama']}', 'Ringan $r · Sedang $sd · Berat $b', r + sd + b, '${r + sd + b}×', sd + b > 0 ? 'red' : 'gold');
                      }()
                  ]),
            PanelRekap(
              ikon: Icons.star_border, nada: 'red', judul: 'Poin pelanggaran', ket: '${d.where((s) => poin(s) > 0).length} santri memiliki poin', besar: '$tot', nadaBesar: tot > 0 ? 'red' : 'green', kosong: alh,
              catatan: 'Semua pelanggaran (ringan, sedang, berat) berasal dari BAP Kesantrian. Izin dihitung dari tanggal keluar.',
              baris: [for (final s in d) if (poin(s) > 0) bp(s['nama'], subS(s), poin(s), '${poin(s)} poin', 'red')],
            ),
          ];
        },
      );
}

// ================= TABEL UNTUK DIUNDUH =================
String _belum(int isi, int sesi) => L.lengkapAbsen(isi, sesi).kurang ? ' (data belum lengkap)' : '';
String _halT(num baris) => baris == 0 ? '0' : _hal(baris);
String _strip(Object? v) => v == null || '$v'.isEmpty ? '—' : '$v';

typedef Tabel = ({String catatan, List<BagianTabel> bagian});

Tabel tabelTahfidz(List<Dok> hqs, Rentang rg) {
  List<Dok> ang(Dok h) => L.santriHalaqahId(h['id']);
  return (
    catatan: 'Ziyadah = hafalan baru yang lulus (15 baris = 1 halaman; Juz 30 = 23 halaman, juz lain 20 halaman). $catatanHadir',
    bagian: [
      BagianTabel('Per halaqah', const ['Halaqah', 'Guru', 'Santri', 'Absen guru terisi', 'Kehadiran', 'Ziyadah', 'Murojaah (hal)', 'Manzil', "Tasmi' lulus"], [
        for (final h in hqs)
          () {
            final a = ang(h), k = L.kinerjaHalaqah(h['id'], rg), x = [for (final s in a) L.tahfidzDalam(s['id'], rg)];
            return <Object?>[
              h['nama'], _strip(L.staf(h['guru'])?['nama']), a.length, '${teksPersen(k.pct)} (${k.isi}/${k.sesi} sesi)', '${teksPersen(rata([for (final o in x) o.kh.pct]))}${_belum(k.isi, k.sesi)}', //
              _halT(_jml(x, (o) => o.zBaris)), _jml(x, (o) => o.muroHal), _jml(x, (o) => o.manzil), _jml(x, (o) => o.tasmiLulus.length),
            ];
          }()
      ]),
      for (final h in hqs)
        BagianTabel('${h['nama']} · per santri', const ['Santri', 'Kelas', 'Kehadiran', 'Ziyadah', 'Hari setor', 'Murojaah (hal)', 'Manzil', "Tasmi' lulus", 'Tahsin'], [
          for (final s in ang(h))
            () {
              final x = L.tahfidzDalam(s['id'], rg);
              return <Object?>[
                s['nama'], s['kelas'], '${teksPersen(x.kh.pct)}${_belum(x.kh.tot, x.kh.sesi)}', _halT(x.zBaris), x.zHari, x.muroHal, x.manzil, //
                x.tasmiLulus.isEmpty ? '—' : 'Juz ${x.tasmiLulus.join(', ')}', L.iqra(s) ? '${x.tahsin}× (${x.tahsinHal} hal)' : '—',
              ];
            }()
        ]),
    ],
  );
}

Tabel tabelMapel(List<(String, String)> ps, Rentang rg) {
  String nm(String m) => mapelBawaan[m] ?? m;
  final semua = [for (final (m, k) in ps) _dataKelas(m, k, rg)];
  return (
    catatan: '$catatanHadir Nilai akhir = 50% PAS + 35% rata-rata aspek + 15% kehadiran; KKM ${L.kkmNilai}. Hanya nilai yang lengkap (projek, UTS, UAS, dan minimal satu aspek) yang dihitung di bawah KKM.',
    bagian: [
      BagianTabel('Per kelas', const ['Mapel', 'Kelas', 'Guru', 'Pertemuan terlaksana', 'Jurnal terisi', 'Kehadiran santri', 'Projek', 'Rata nilai akhir', 'Di bawah KKM'], [
        for (final x in semua)
          [
            nm(x.mp), x.k, _strip(L.staf(x.guru)?['nama']), '${teksPersen(x.kj.pct)} (${x.kj.absen}/${x.kj.sesi})', teksPersen(x.kj.pctJ), '${teksPersen(x.kh)}${_belum(x.kj.absen, x.kj.sesi)}', x.nProjek, _strip(x.naRata), //
            x.naAda == 0 ? '—' : '${x.naBawah}/${x.naAda}${x.d.length > x.naAda ? ' (${x.d.length - x.naAda} belum lengkap)' : ''}',
          ]
      ]),
      for (final x in semua)
        BagianTabel('${nm(x.mp)} Kelas ${x.k} · per santri', const ['Santri', 'Kehadiran', 'Rata projek', 'Nilai akhir', 'Predikat'], [
          for (final o in x.d)
            [
              o.s['nama'], '${teksPersen(o.kh.pct)}${_belum(o.kh.tot, o.kh.sesi)}', _strip(o.pj), //
              o.lengkap ? o.na.akhir : o.na.akhir != null ? '${o.na.akhir} (belum lengkap)' : '—', o.lengkap ? L.predikat(o.na.akhir).h : '—',
            ]
        ]),
    ],
  );
}

Tabel tabelAsrama(List<Dok> asr, Rentang rg) => (
      catatan: "Mutaba'ah dihitung Senin–Jumat. Hari kosong tanpa alasan dihitung 0; hari wali asrama berhalangan atau santri izin tidak dihitung.",
      bagian: [
        BagianTabel('Per asrama', const ['Asrama', 'Wali asrama', 'Santri', "Mutaba'ah terisi", 'Menyusul', 'Hari tidak dinilai', 'Ibadah', 'Adab'], [
          for (final a in asr)
            () {
              final l = L.santriAsrama(a['id']), ku = L.kinerjaMut(a['id'], rg);
              return <Object?>[
                a['nama'], _strip(L.staf(a['musyrif'])?['nama']), l.length, teksPersen(ku.pct), ku.menyusul, L.hariAktifDalam(rg, 'mutabaah', '${a['pondok']}').where((t) => L.asramaTidakDinilai(a, t)).length, //
                teksPersen(rata([for (final s in l) L.mutPersen(s, rg).ibadah])), teksPersen(rata([for (final s in l) L.mutPersen(s, rg).adab])),
              ];
            }()
        ]),
        for (final a in asr)
          BagianTabel('Asrama ${a['nama']} · per santri', const ['Santri', 'Kelas', 'Ibadah', 'Adab', 'Predikat'], [
            for (final s in L.santriAsrama(a['id']))
              () {
                final m = L.mutPersen(s, rg), v = m.ibadah == null ? null : ((m.ibadah! + (m.adab ?? 0)) / 2).round();
                return <Object?>[s['nama'], s['kelas'], teksPersen(m.ibadah), teksPersen(m.adab), v == null ? '—' : L.predikatMut(v).h];
              }()
          ]),
      ],
    );

Tabel tabelKesantrian(List<Dok> asr, Rentang rg) {
  final d = [for (final a in asr) for (final s in L.santriAsrama(a['id'])) (a: a, s: s, iz: L.izinDalam(s['id'], rg), pl: L.pelanggaranDalam(s['id'], rg))];
  final catat = [for (final o in d) if (o.pl.poinRingan + o.pl.poinSB > 0 || o.iz.n > 0) o]..sort((x, y) => (y.pl.poinRingan + y.pl.poinSB) - (x.pl.poinRingan + x.pl.poinSB));
  return (
    catatan: 'Semua pelanggaran berasal dari BAP Kesantrian.',
    bagian: [
      BagianTabel('Per asrama', const ['Asrama', 'Pondok', 'Santri', 'Izin', 'Terlambat', 'Ringan', 'Sedang', 'Berat', 'Total poin'], [
        for (final a in asr)
          () {
            final l = [for (final o in d) if (o.a['id'] == a['id']) o];
            return <Object?>[
              a['nama'], a['pondok'], l.length, _jml(l, (o) => o.iz.n), _jml(l, (o) => o.iz.telat), _jml(l, (o) => o.pl.ringan), _jml(l, (o) => o.pl.sedang), _jml(l, (o) => o.pl.berat), _jml(l, (o) => o.pl.poinRingan + o.pl.poinSB), //
            ];
          }()
      ]),
      BagianTabel('Santri yang tercatat', const ['Santri', 'Kelas', 'Asrama', 'Izin', 'Terlambat', 'Ringan', 'Sedang', 'Berat', 'Poin', 'Pelanggaran BAP'], [
        for (final o in catat)
          [o.s['nama'], o.s['kelas'], o.a['nama'], o.iz.n, o.iz.telat, o.pl.ringan, o.pl.sedang, o.pl.berat, o.pl.poinRingan + o.pl.poinSB, _strip([for (final b in o.pl.bap) '${b['pelanggaranNama'] ?? ''}'].join('; '))]
      ]),
    ],
  );
}
