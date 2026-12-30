// Rapor: daftar santri dan isi rapor tengah/akhir semester, tersusun otomatis dari nilai, absen, dan mutaba'ah
// (src/s_rapor.js, RaporList di src/s_santri.js). Lembar A4 (PDF/Word): layar_cetak.dart.

import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'data_web.dart';
import 'gaya.dart';
import 'layar_cetak.dart';
import 'layar_tahsin.dart' show JalurIqra;
import 'material.dart';
import 'mutabaah.dart' show butirRapor;
import 'rencana.dart' show fmtBaris;
import 'riwayat.dart' show kolInduk;
import 'tahfidz.dart' show posLabel;
import 'tema.dart';

const _kol = [...kolInduk, 'jadwal', 'setoran', 'dataAwal', 'tahsin', 'tahsinAwal', 'target', 'nilaiTahfidz', 'nilaiMapel', 'absenHalaqah', 'absenKelas', 'mutabaah', 'mutLibur', 'izin', 'izinGuru', 'raporCatatan', 'prestasi'];

class LayarRapor extends StatefulWidget {
  const LayarRapor({super.key});

  @override
  State<LayarRapor> createState() => _LayarRaporState();
}

class _LayarRaporState extends State<LayarRapor> {
  String? lingkup;
  String q = '';

  @override
  Widget build(BuildContext context) {
    final a = Data.aktif!, r = a.peran, semua = r.any(const ['mudir', 'wadir_tahfidz', 'wadir_kurikulum'].contains), mp = L.mudirPondok(r, a.mudirPondok);
    final pondok = mp?.length == 1 && !r.any(const ['wadir_tahfidz', 'wadir_kurikulum'].contains) ? mp!.first : null, kelas = {for (final (_, k) in a.ajar) k};
    List<(String, String)> opsi() {
      final as = L.asramaDari(a.id);
      return [if (as != null) ('asrama', 'Asrama saya'), if (kelas.isNotEmpty) ('kelas', 'Kelas ajar'), if (semua || (as == null && kelas.isEmpty)) ('all', 'Semua santri')];
    }

    return LayarData(
      judul: 'Rapor',
      bantuan: 'raporList',
      kol: _kol,
      sub: () => 'Semester ${L.labelSemester()} · tersusun otomatis',
      kunciIsi: const Key('rapor-isi'),
      bawah: () => opsi().length > 1 ? DeretPilih<String>(diKepala: true, isi: opsi(), nilai: lingkup ?? opsi().first.$1, pilih: (v) => setState(() => lingkup = v)) : null,
      isi: (context) {
        final l0 = lingkup ?? opsi().first.$1, asr = L.asramaDari(a.id)?['id'], k = q.trim().toLowerCase();
        final list = [
          for (final s in L.daftarSantri)
            if ((l0 == 'asrama' ? s['asrama'] == asr : l0 == 'kelas' ? kelas.contains(s['kelas']) : semua && (pondok == null || L.pondokSantriDok(s) == pondok)) && (k.isEmpty || '${s['nama']}'.toLowerCase().contains(k) || '${s['nis'] ?? ''}'.contains(k))) s
        ];
        return [
          Padding(padding: const EdgeInsets.only(bottom: 12), child: TextField(decoration: hiasIsian('Cari nama santri').copyWith(prefixIcon: const Icon(Icons.search)), onChanged: (v) => setState(() => q = v))),
          if (list.isEmpty) const Keadaan('Santri tidak ditemukan.'),
          for (final p in const ['29', '21'])
            if ([for (final s in list) if (L.pondokSantriDok(s) == p) s] case final g when g.isNotEmpty)
              Kartu(judul: 'Pondok $p · Kelas ${p == '29' ? '7, 8' : '9'} (${g.length})', anak: [
                for (final s in g)
                  BarisDaftar(
                    key: Key('rapor-${s['id']}'),
                    judul: '${s['nama']}',
                    ket: 'NIS ${ada(s['nis']) ? s['nis'] : '—'} · Kelas ${s['kelas']} · ${L.asrama(s['asrama'])?['nama'] ?? 'Belum ada asrama'}',
                    bawah: Builder(builder: (_) => L.ingat('kurangRapor|${s['id']}', () => L.kurangRapor(s['id']).isEmpty) ? const SizedBox.shrink() : const PilPeringatan('Nilai belum lengkap')), // dihitung saat terlihat
                    ketuk: () => buka<void>(context, LayarRaporSantri(sid: '${s['id']}')),
                  ),
              ]),
        ];
      },
    );
  }
}

class LayarRaporSantri extends StatefulWidget {
  const LayarRaporSantri({super.key, required this.sid});
  final String sid;

  @override
  State<LayarRaporSantri> createState() => _LayarRaporSantriState();
}

class _LayarRaporSantriState extends State<LayarRaporSantri> {
  String periode = 'smt';
  bool lalu = false;
  String? teks, kunciTeks;

  String? get _ref => lalu ? L.st('ganjilSelesai') : null;
  String get _id => L.denganSemester(_ref, () => '${widget.sid}_$periode${L.akhiranSemester()}');

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Rapor',
        bantuan: 'raporView',
        kol: _kol,
        sub: () => '${L.santri(widget.sid)?['nama'] ?? ''}',
        kunciIsi: const Key('rapor-santri'),
        bawah: () => Column(mainAxisSize: MainAxisSize.min, children: [
          DeretPilih<String>(diKepala: true, tetap: true, isi: const [('mid', 'Tengah semester'), ('smt', 'Akhir semester')], nilai: periode, pilih: (v) => setState(() => periode = v)),
          if (L.today().compareTo(L.st('genapMulai')) >= 0) DeretPilih<bool>(diKepala: true, isi: const [(false, 'Genap'), (true, 'Ganjil')], nilai: lalu, pilih: (v) => setState(() => lalu = v)),
        ]),
        isi: (context) {
          final s = L.santri(widget.sid);
          if (s == null) return const [Keadaan('Santri tidak ditemukan.')];
          return L.denganSemester(_ref, () => _isi(context, s));
        },
      );

  List<Widget> _isi(BuildContext context, Dok s) {
    final id = '${s['id']}', mid = periode == 'mid', rg = L.periodeRange(mid ? 'mid' : 'semester'), asr = L.asrama(s['asrama']), hq = L.halaqah(s['halaqah']);
    final h = L.hafal(s), nt = [for (final v in ((L.get('nilaiTahfidz', L.idUjian(id))?[periode] as Map?) ?? const {}).entries) if (angka(v.value) != null) ('${v.key}', angka(v.value)!)], ujian = rata([for (final x in nt) x.$2]);
    final kh = L.kehadiranHalaqah(id, rg), kurang = L.kurangRapor(id, periode), lk = L.lengkapAbsen(kh.tot, kh.sesi), saya = Data.aktif!.id, bolehCatat = asr?['musyrif'] == saya || hq?['guru'] == saya;
    final cat = L.get('raporCatatan', _id);
    if (kunciTeks != _id) {
      kunciTeks = _id;
      teks = '${cat?['teks'] ?? ''}';
    }
    final mp = L.mutPersen(s, rg), cp = L.capaianSemester(s), t = L.tahsinStatus(s), kunci = _id;
    final akhirPrestasi = rg.sampai == L.st('ganjilSelesai') ? L.addDays(L.st('genapMulai'), -1) : rg.sampai;
    final pres = mid ? const <Dok>[] : ([for (final r in L.all('prestasi')) if (r['santri'] == id && r['rapor'] == true && '${r['tanggal']}'.compareTo(rg.dari) >= 0 && '${r['tanggal']}'.compareTo(akhirPrestasi) <= 0) r]..sort((a, b) => '${b['tanggal']}'.compareTo('${a['tanggal']}'))).take(3).toList();
    String mut(int? v) => v == null ? '—' : '$v% · ${L.predikatMut(v).h} (${L.predikatMut(v).t})';
    String nil(num? v) => v == null ? '—' : '${fmtAngka(v)} · ${L.predikat(v).h}';
    return [
      if (kurang.isNotEmpty) Perhatian('Nilai belum lengkap (yang kosong dihitung 0).\n${kurang.map((x) => '${x.nama}: ${x.kurang.first == 'belum dinilai sama sekali' ? x.kurang.first : '${x.kurang.join(', ')} belum diisi'}').join('\n')}'),
      if (lk.kurang) Perhatian('Absen halaqah belum lengkap. Kehadiran dihitung dari ${kh.tot} dari ${kh.sesi} sesi yang sudah diabsen.'),
      Kartu(judul: mid ? 'Laporan tengah semester' : 'Laporan hasil belajar santri', anak: [
        BarisNilai('Nama santri', '${s['nama']}'),
        BarisNilai('NIS', ada(s['nis']) ? '${s['nis']}' : '—'),
        BarisNilai('Kelas', '${s['kelas']}'),
        BarisNilai('Halaqah', hq == null ? '—' : L.pendek(hq['guru'])),
        BarisNilai('Asrama', '${asr?['nama'] ?? '—'}'),
        BarisNilai('Wali asrama', asr == null ? '—' : L.pendek(asr['musyrif'])),
        BarisNilai('Semester', '${L.semesterKini().nama}${mid ? ' (tengah semester)' : ''} · ${L.tp}'),
      ]),
      Kartu(judul: "A. Perkembangan tahfidz Al-Qur'an", anak: [
        if (t != null && !t.quran) ...[Text("Masih belajar membaca · ${t.label}", style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600)), const SizedBox(height: 8), JalurIqra(t), const SizedBox(height: 10)],
        BarisNilai('Predikat ujian tahfidz', ujian == null ? '—' : '${L.predikat(ujian).h} (${L.predikat(ujian).t})'),
        BarisNilai('Kehadiran halaqah', mut(kh.pct)),
        BarisNilai('Total hafalan', h.jumlah),
        if (mid) ...[
          BarisNilai('Hafalan tengah semester', '${fmtBaris(cp.baris)} · ${cp.setor}× setor'),
          BarisNilai('Target semester', '${fmtAngka(L.targetSemester)} juz'),
          BarisNilai('Selesai semester ini', cp.juzBaru.isEmpty ? '—' : 'Juz ${cp.juzBaru.join(', ')}'),
          BarisNilai('Posisi sekarang', h.khatam ? 'Khatam' : posLabel(h.aktif, h.baris)),
        ] else ...[
          BarisNilai("Tasmi' yang telah lulus", [for (final j in urutanJuz) if (h.selesai.contains(j) && !h.belumTasmi.contains(j)) j].isEmpty ? '—' : 'Juz ${[for (final j in urutanJuz) if (h.selesai.contains(j) && !h.belumTasmi.contains(j)) j].join(', ')}'),
          if (h.belumTasmi.isNotEmpty) BarisNilai("Belum tasmi'", 'Juz ${h.belumTasmi.join(', ')}'),
        ],
        if (nt.isNotEmpty && !mid) ...[
          const SizedBox(height: 8),
          const Text('Nilai ujian per surah dan juz', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700)),
          const SizedBox(height: 8),
          KisiNilai([for (final (k, v) in nt) (kunci: k, nilai: v)]),
        ],
      ]),
      Kartu(judul: 'B. Mata pelajaran', anak: [
        for (final m in L.mapelKelas('${s['kelas']}'))
          () {
            final n = L.nilaiAkhir(id, m), asp = L.aspek(m);
            return Padding(
              padding: const EdgeInsets.only(bottom: 14),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Wrap(spacing: 8, runSpacing: 4, crossAxisAlignment: WrapCrossAlignment.center, children: [
                  Text(mapelBawaan[m] ?? m, style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700)),
                  Pil(mid ? 'UTS ${nil(n?.uts)}' : 'Nilai akhir ${nil(n?.akhir)}', nada: L.predikat(mid ? n?.uts : n?.akhir).nada),
                ]),
                if (mid)
                  BarisNilai('Kehadiran', n?.hadir == null ? '—' : '${n!.hadir}%')
                else ...[
                  for (final (i, a) in asp.indexed) BarisNilai(a, nil(n?.aspek[i])),
                  BarisNilai('PAS (projek, UTS, UAS)', nil(n?.pas)),
                ],
              ]),
            );
          }(),
        Text(mid ? 'Nilai Ujian Tengah Semester (UTS). Nilai akhir disampaikan pada rapor akhir semester. KKM ${L.kkmNilai}.' : 'PAS = 30% projek + 30% UTS + 40% UAS. Nilai akhir = 50% PAS + 35% rata-rata aspek + 15% kehadiran. KKM ${L.kkmNilai}.', style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
      ]),
      Kartu(judul: "C. Mutaba'ah ibadah dan adab", anak: [
        BarisNilai('Ibadah (${butirRapor(L.mutPerButir(s, rg).ibadah).length - (hitunganBaru(rg.sampai) ? ibadahDariHalaqah.length : 0)} butir)', mut(mp.ibadah)),
        BarisNilai('Adab (${butirAdab.length} butir)', mut(mp.adab)),
        if (!mid)
          () {
            final b = L.mutPerButir(s, rg);
            return Material(
              color: Colors.transparent,
              child: ExpansionTile(tilePadding: EdgeInsets.zero, shape: const Border(), title: const Text('Nilai tiap butir', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700)), children: [
                for (final (x, v) in butirRapor(b.ibadah)) BarisNilai(x, mut(v), nada: v == null ? null : L.predikatMut(v).nada),
                const Divider(),
                for (final (i, x) in butirAdab.indexed) BarisNilai(x, mut(b.adab[i]), nada: b.adab[i] == null ? null : L.predikatMut(b.adab[i]).nada),
              ]),
            );
          }(),
        Text("Dari ${mp.isi} hari mutaba'ah terisi. A 90–100% · B 75–89% · C 60–74% · D di bawah 60%.", style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
      ]),
      if (pres.isNotEmpty) Kartu(judul: 'Prestasi semester ini', anak: [for (final r in pres) BarisDaftar(judul: '${r['lomba']}', ket: '${r['capaian']} · ${r['tingkat']}')]),
      Kartu(judul: 'D. Catatan wali asrama', anak: [
        if (bolehCatat) ...[
          IsianTeks(key: Key('catatan-$kunci'), label: 'Catatan untuk rapor', nilai: teks!, baris: 4, maks: 400, contoh: 'Misal: Alhamdulillah hafalan lancar, perlu meningkatkan murojaah.', ubah: (v) => teks = v),
          TombolUtama(
            teks: 'Simpan catatan',
            ketuk: () async {
              final sem = L.denganSemester(_ref, L.kodeSemester);
              await simpan(context, () => Simpan.tulis('raporCatatan', kunci, {'santri': id, 'periode': periode, 'sem': sem, 'teks': teks!.trim(), 'oleh': saya, 'ts': DateTime.now().millisecondsSinceEpoch}, ket: 'Catatan rapor ${s['nama']}'), 'Catatan wali asrama tersimpan');
            },
          ),
        ] else
          Text(ada(cat?['teks']) ? '${cat!['teks']}' : 'Belum ada catatan.', style: const TextStyle(fontSize: 14.5, height: 1.5)),
      ]),
      TombolUtama(
        key: const Key('rapor-cetak'),
        teks: 'Lihat dan unduh rapor A4',
        ikon: Icons.description_outlined,
        ketuk: () async => bukaCetak(
          context,
          'Rapor ${mid ? 'tengah semester' : 'akhir semester'}',
          Cetakan.rapor(id, periode, _ref),
          sub: '${s['nama']}',
          word: true,
          periksa: kurang.isEmpty ? null : (c) => tanya(c, 'Nilai belum lengkap', '${kurang.map((x) => x.nama).join(', ')} masih ada yang kosong dan dihitung 0. Tetap unduh rapor?', 'Tetap unduh'),
        ),
      ),
      const Catatan('PDF untuk dicetak langsung. Word bisa diedit sebelum dicetak. Rapor tidak tampil di akun wali santri.'),
    ];
  }
}

/// Nilai ujian per juz dan surah dalam kolom yang lurus: nama di kiri, nilai di kanan. Juz berurutan dulu, lalu surah menurut mushaf.
/// Lebar semua kotak sama; kolomnya 3 di HP, 4 sampai 5 di tablet, dan 2 bila huruf HP diperbesar.
class KisiNilai extends StatelessWidget {
  const KisiNilai(this.isi, {super.key});
  final List<({String kunci, num nilai})> isi;

  static bool _juz(String k) => k.startsWith('j');
  static int _no(String k) => int.tryParse(_juz(k) ? k.substring(1) : k.split(':').last) ?? 0;
  static String nama(String k) => _juz(k) ? 'Juz ${_no(k)}' : namaSurah[(_no(k) - 1).clamp(0, 113)];

  @override
  Widget build(BuildContext context) {
    final urut = [...isi]..sort((a, b) => _no(a.kunci).compareTo(_no(b.kunci)));
    final bagian = [for (final j in const [true, false]) [for (final x in urut) if (_juz(x.kunci) == j) x]].where((l) => l.isNotEmpty).toList();
    const gaya = TextStyle(fontSize: 12.5, height: 1.3, letterSpacing: 0, fontWeight: FontWeight.w600);
    final skala = MediaQuery.textScalerOf(context);
    return LayoutBuilder(builder: (context, k) {
      final dasar = DefaultTextStyle.of(context).style.merge(gaya);
      double lebar(String t) => (TextPainter(text: TextSpan(text: t, style: dasar), textDirection: TextDirection.ltr, textScaler: skala)..layout()).width;
      const sela = 6.0, tepi = 9.0;
      final perlu = [for (final x in urut) lebar(nama(x.kunci))].fold(0.0, (a, b) => a > b ? a : b) + lebar('D') + 5 + tepi * 2 + 3;
      double kotak(int n) => (k.maxWidth - sela * (n - 1)) / n;
      // huruf seragam di semua kotak; paling kecil 86 persen, kurang dari itu kolomnya dikurangi
      var n = k.maxWidth >= 640 ? 5 : k.maxWidth >= 460 ? 4 : 3;
      while (n > 1 && kotak(n) < perlu * .86) {
        n--;
      }
      final kecil = (kotak(n) / perlu).clamp(.8, 1.0), g = gaya.copyWith(fontSize: 12.5 * kecil);
      Widget satu(({String kunci, num nilai}) x) {
        final p = L.predikat(x.nilai);
        final (alas, warna, garis) = warnaNada(p.nada);
        return Expanded(
          child: Container(
            constraints: const BoxConstraints(minHeight: 34),
            padding: EdgeInsets.symmetric(horizontal: tepi * kecil, vertical: 5),
            decoration: BoxDecoration(color: alas, borderRadius: BorderRadius.circular(10), border: Border.all(color: garis)),
            child: Row(children: [
              Expanded(child: Text(nama(x.kunci), maxLines: 1, softWrap: false, overflow: TextOverflow.visible, style: g.copyWith(color: warna))),
              const SizedBox(width: 4),
              Text(p.h, style: g.copyWith(color: warna, fontWeight: FontWeight.w800)),
            ]),
          ),
        );
      }

      return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        for (final (b, l) in bagian.indexed)
          for (var i = 0; i < l.length; i += n)
            Padding(
              padding: EdgeInsets.only(top: i == 0 && b > 0 ? 8 : 0, bottom: sela),
              child: Row(children: [
                for (var j = 0; j < n; j++) ...[if (j > 0) const SizedBox(width: sela), if (i + j < l.length) satu(l[i + j]) else const Expanded(child: SizedBox())],
              ]),
            ),
      ]);
    });
  }
}
