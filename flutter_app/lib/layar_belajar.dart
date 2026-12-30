// Tab Belajar dan layar topiknya di Games Islami (src/arena_belajar.js): materi, video terkait, dan lembar kerja yang dikerjakan di HP.
import 'dart:math';

import 'package:flutter/services.dart';

import 'adegan.dart';
import 'alat_layar.dart' show DeretPilih, buka;
import 'bagian.dart' show pesan;
import 'bagian_kuis.dart';
import 'belajar_islami.dart';
import 'kebun.dart' show Kelopak;
import 'kuis.dart';
import 'layar_cetak.dart';
import 'layar_kuis.dart';
import 'layar_permainan.dart' show gayaAyatMain;
import 'layar_petualang.dart' show Pemandu, mainkanLangkah, pengingatSingkat;
import 'kembali.dart';
import 'material.dart';
import 'petualang.dart';
import 'suara_kuis.dart';
import 'tema.dart';
import 'terkait.dart';

Widget _judul(String t) => Padding(padding: const EdgeInsets.fromLTRB(2, 20, 2, 10), child: Text(t, style: const TextStyle(fontSize: 18.5, fontWeight: FontWeight.w800)));

/// Topik berkelompok. Nilai lembar kerja terbaik tampil di sampingnya.
class TabBelajar extends StatelessWidget {
  const TabBelajar({super.key});

  @override
  Widget build(BuildContext context) {
    final lk = (MainKuis.data['lk'] as Map?) ?? const {};
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      const SizedBox(height: 14),
      Text('Baca materinya, tonton videonya, lalu kerjakan lembar kerjanya. ${lk.isEmpty ? 'Setiap topik juga punya lembar kerja bergambar untuk dicetak.' : '${lk.length} lembar kerja sudah kamu kerjakan.'}', style: const TextStyle(fontSize: 15, height: 1.5, color: Warna.redup)),
      for (final (n, l) in Petualang.kelompok) ...[
        _judul(n),
        for (final id in l)
          if (Petualang.peta.where((x) => x.id == id).firstOrNull case final p?)
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: Material(
                color: Warna.kartu,
                borderRadius: BorderRadius.circular(20),
                child: InkWell(
                  key: Key('belajar-${p.id}'),
                  borderRadius: BorderRadius.circular(20),
                  onTap: () {
                    SuaraKuis.bunyi('pilih');
                    buka<void>(context, LayarMateri(id: p.id));
                  },
                  child: Padding(
                    padding: const EdgeInsets.all(12),
                    child: Row(children: [
                      Container(width: 54, height: 54, alignment: Alignment.center, decoration: BoxDecoration(color: Color(p.w).withValues(alpha: .16), borderRadius: BorderRadius.circular(16)), child: Gb(p.gb, s: 38)),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                          Text(p.n, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                          Text(p.tk.isEmpty ? 'Materi, lembar kerja' : 'Materi, video, lembar kerja', style: const TextStyle(fontSize: 13, color: Warna.redup)),
                        ]),
                      ),
                      if (lk[p.id] is num)
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 5),
                          decoration: BoxDecoration(color: (lk[p.id] as num) >= 80 ? benarKuis : kuningKuis, borderRadius: BorderRadius.circular(20)),
                          child: Text('${lk[p.id]}', semanticsLabel: 'Nilai ${lk[p.id]}', style: TextStyle(fontWeight: FontWeight.w800, color: (lk[p.id] as num) >= 80 ? Colors.white : teksKuning)),
                        )
                      else
                        const Icon(Icons.chevron_right, color: Warna.redup),
                    ]),
                  ),
                ),
              ),
            ),
      ],
      _judul('Lembar kerja untuk dicetak'),
      RakCetak(m: MainKuis.mode),
    ]);
  }
}

/// Rak sampul lembar kerja cetak: tema umum untuk balita dan anak, lalu semua topik (src/lk_unduh.js).
class RakCetak extends StatelessWidget {
  const RakCetak({super.key, required this.m});
  final String m;

  /// Tanpa adegan sendiri, sampulnya guru dan santri di masjid (adeganTopik di src/lk_cetak.js).
  static const _bawaan = {'l': 'masjid', 'i': [['o', 'guru', 120, {'pose': 'tunjuk'}], ['o', 'santri', 235, {'balik': 1, 'pose': 'doa'}]]};

  @override
  Widget build(BuildContext context) {
    final l = [
      if (m == 'balita' || m == 'anak') for (final x in Petualang.lembarUmum) (id: x.id, n: x.n, w: x.w, g: x.g, umum: true),
      for (final (_, t) in Petualang.kelompok)
        for (final id in t)
          if (Petualang.peta.where((x) => x.id == id).firstOrNull case final p?) (id: p.id, n: p.n, w: p.w, g: (p.l.where((x) => x['g'] != null).firstOrNull?['g'] ?? _bawaan) as Map, umum: false),
    ];
    return LayoutBuilder(builder: (context, k) {
      final kolom = k.maxWidth > 700 ? 3 : 2, lebar = (k.maxWidth - 12 * (kolom - 1)) / kolom;
      return Wrap(spacing: 12, runSpacing: 14, children: [
        for (final x in l)
          SizedBox(
            width: lebar,
            child: TekanKuis(
              key: Key('cetak-${x.id}'),
              label: 'Lembar kerja ${x.n}',
              ketuk: () {
                SuaraKuis.bunyi('pilih');
                bukaLembarCetak(context, x.id, x.n, m, umum: x.umum);
              },
              child: Container(
                clipBehavior: Clip.antiAlias,
                decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(20), border: Border.all(color: Color(x.w), width: 2.5)),
                child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                  ExcludeSemantics(child: Adegan(x.g, sudut: 0)),
                  Container(color: Color(x.w), padding: const EdgeInsets.fromLTRB(12, 10, 12, 12), child: Text(x.n, maxLines: 2, style: const TextStyle(fontSize: 15, height: 1.25, fontWeight: FontWeight.w800, color: Colors.white))),
                ]),
              ),
            ),
          ),
      ]);
    });
  }
}

/// Lembar kerja satu topik: pilih versinya dan boleh menyertakan kunci jawaban.
void bukaLembarCetak(BuildContext context, String topik, String nama, String mode, {bool umum = false}) {
  final pilihan = umum ? modeKuis.take(2).toList() : modeKuis, awal = pilihan.any((x) => x.id == mode) ? mode : 'anak';
  buka<void>(
    context,
    LayarCetak(
      judul: nama,
      sub: 'Lembar kerja',
      cetakan: Cetakan.lembar(topik, awal),
      atas: (c, ganti) {
        final kini = '${c.minta['mode']}', kunci = c.minta['kunci'] == true;
        return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          DeretPilih<String>(isi: [for (final x in pilihan) (x.id, x.n)], nilai: kini, pilih: (v) => v == kini ? null : ganti(Cetakan.lembar(topik, v, kunci: v != 'balita' && kunci))),
          if (kini != 'balita')
            SwitchListTile(
              key: const Key('lembar-kunci'),
              contentPadding: const EdgeInsets.symmetric(horizontal: 4),
              dense: true,
              title: const Text('Sertakan kunci jawaban', style: TextStyle(fontSize: 14.5)),
              value: kunci,
              onChanged: (v) => ganti(Cetakan.lembar(topik, kini, kunci: v)),
            ),
        ]);
      },
    ),
  );
}

class LayarMateri extends StatefulWidget {
  const LayarMateri({super.key, required this.id, this.bagian = 'materi'});
  final String id, bagian;

  @override
  State<LayarMateri> createState() => _LayarMateriState();
}

class _LayarMateriState extends State<LayarMateri> {
  late String b = widget.bagian;
  final gulir = ScrollController();
  bool rayakan = false;

  @override
  void dispose() {
    gulir.dispose();
    super.dispose();
  }

  void _ke(String x) {
    SuaraKuis.bunyi('ketuk');
    setState(() => b = x);
    if (gulir.hasClients) gulir.jumpTo(0);
  }

  @override
  Widget build(BuildContext context) => MuatKuis(
        judul: 'Belajar',
        warna: WarnaDasar.hijau,
        isi: (context) {
          final p = Petualang.cari('peta', widget.id), nilai = nilaiLk(p.id), adegan = p.l.where((x) => x['g'] != null).firstOrNull?['g'] as Map?, m = materiBelajar(p);
          return Stack(children: [
            RangkaKuis(
              judul: p.n,
              warna: Color(p.w),
              lagu: 'rumah',
              gulir: gulir,
              kunciIsi: const Key('materi'),
              atas: Pemandu(b == 'lk' ? 'Kerjakan sendiri dulu, baru periksa.' : b == 'video' ? 'Tonton penjelasannya dari para ustadz.' : 'Baca pelan-pelan, lalu coba mainkan.'),
              isi: [
                DeretPilih<String>(isi: [const ('materi', 'Materi'), if (p.tk.isNotEmpty) const ('video', 'Video'), ('lk', nilai == null ? 'Lembar Kerja' : 'Lembar Kerja $nilai')], nilai: b, pilih: _ke),
                const SizedBox(height: 14),
                if (b == 'video')
                  Terkait(id: p.tk, maks: 6, buka: 6)
                else if (b == 'lk')
                  _Lembar(
                    p: p,
                    selesai: (bagus) {
                      if (gulir.hasClients) gulir.jumpTo(0);
                      setState(() => rayakan = bagus);
                    },
                  )
                else ...[
                  if (adegan != null && !m.any((x) => x.g != null)) Padding(padding: const EdgeInsets.only(bottom: 14), child: Adegan(adegan)),
                  for (final x in m) _Materi(x, w: Color(p.w)),
                  const SizedBox(height: 6),
                  TombolKuis(p.bintang > 0 ? 'Mainkan lagi' : 'Sekarang mainkan', key: const Key('materi-main'), ikon: Icons.play_arrow_rounded, ketuk: () => mainkanLangkah(context, 'peta', p.id)),
                  TextButton(key: const Key('materi-lk'), style: TextButton.styleFrom(minimumSize: const Size.fromHeight(52)), onPressed: () => _ke('lk'), child: const Text('Kerjakan lembar kerja')),
                  TextButton.icon(key: const Key('materi-cetak'), style: TextButton.styleFrom(minimumSize: const Size.fromHeight(52)), onPressed: () => bukaLembarCetak(context, p.id, p.n, MainKuis.mode), icon: const Icon(Icons.print_outlined), label: const Text('Lembar kerja untuk dicetak')),
                  if (p.s.isNotEmpty) ...[
                    _judul('Pelajari dari sumbernya'),
                    for (final x in p.s)
                      Padding(
                        padding: const EdgeInsets.only(bottom: 8),
                        child: Material(
                          color: Warna.kartu,
                          borderRadius: BorderRadius.circular(18),
                          child: InkWell(
                            borderRadius: BorderRadius.circular(18),
                            onTap: () => bukaPelajaran(context, x.buka),
                            child: Padding(padding: const EdgeInsets.fromLTRB(16, 14, 10, 14), child: Row(children: [Expanded(child: Text(x.t, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600))), const Icon(Icons.chevron_right, color: Warna.redup)])),
                          ),
                        ),
                      ),
                    const Text(pengingatSingkat, style: TextStyle(fontSize: 13, height: 1.5, color: Warna.redup)),
                  ],
                ],
              ],
            ),
            if (rayakan && b == 'lk') const Positioned.fill(child: Kelopak()),
          ]);
        },
      );
}

class _Materi extends StatelessWidget {
  const _Materi(this.x, {required this.w});
  final KartuMateri x;
  final Color w;

  Widget _butir(String a, String b, {Widget? depan}) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 6),
        child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          if (depan != null) ...[depan, const SizedBox(width: 10)],
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(a, style: const TextStyle(fontSize: 16, height: 1.4, fontWeight: FontWeight.w700)),
              if (b.isNotEmpty) Text(b, style: const TextStyle(fontSize: 15, height: 1.5)),
            ]),
          ),
        ]),
      );

  Widget _angka(int n) => Container(width: 28, height: 28, alignment: Alignment.center, decoration: BoxDecoration(color: w, shape: BoxShape.circle), child: Text('$n', textScaler: TextScaler.noScaling, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w800, color: Colors.white)));

  @override
  Widget build(BuildContext context) {
    const judul = TextStyle(fontSize: 18, height: 1.35, fontWeight: FontWeight.w800);
    final isi = switch (x.k) {
      'ajar' => <Widget>[
          if (x.g != null) Padding(padding: const EdgeInsets.only(bottom: 12), child: Adegan(x.g!)) else if (x.gb.isNotEmpty) Padding(padding: const EdgeInsets.only(bottom: 8), child: Center(child: Gb(x.gb, s: 84))),
          Text(x.t, style: judul),
          const SizedBox(height: 6),
          Text(x.x, style: const TextStyle(fontSize: 16, height: 1.6)),
          Align(alignment: Alignment.centerLeft, child: TombolBacakan(x.x)),
        ],
      'poin' || 'daftar' => <Widget>[
          Text(x.t, style: judul),
          const SizedBox(height: 4),
          for (final (i, (a, b)) in x.i.indexed) _butir(a, b, depan: _angka(i + 1)),
        ],
      'urut' => <Widget>[
          Text(x.t, style: judul),
          const SizedBox(height: 4),
          for (final (i, (a, _)) in x.i.indexed) _butir(a, '', depan: _angka(i + 1)),
        ],
      'banding' => <Widget>[
          Text('${x.t} atau ${x.b}?', style: judul),
          const SizedBox(height: 10),
          Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            for (final (k, n) in [x.t, x.b].indexed) ...[
              if (k == 1) const SizedBox(width: 10),
              Expanded(
                child: Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(color: k == 0 ? const Wl(0xFFDDF5E6) : const Wl(0xFFFDF0DC), borderRadius: BorderRadius.circular(16)),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                    Text(n, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w800)),
                    const SizedBox(height: 6),
                    for (final (a, y) in x.i)
                      if ((y == '1' || y == 'true') == (k == 1))
                        Padding(padding: const EdgeInsets.only(bottom: 6), child: Text(a, textDirection: x.ar ? TextDirection.rtl : null, textAlign: x.ar ? TextAlign.center : null, style: x.ar ? gayaAyatMain.copyWith(fontSize: 22) : const TextStyle(fontSize: 14.5, height: 1.4))),
                  ]),
                ),
              ),
            ],
          ]),
        ],
      'tahu' => <Widget>[
          Text(x.t, style: judul),
          const SizedBox(height: 8),
          Row(crossAxisAlignment: CrossAxisAlignment.start, children: [const Icon(Icons.check_circle, size: 21, color: benarKuis), const SizedBox(width: 8), Expanded(child: Text(x.b, style: const TextStyle(fontSize: 16, height: 1.4, fontWeight: FontWeight.w700)))]),
          if (x.x.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 6), child: Text(x.x, style: const TextStyle(fontSize: 15, height: 1.55))),
        ],
      _ => <Widget>[
          Row(children: [Icon(Icons.volunteer_activism_outlined, color: w), const SizedBox(width: 8), const Expanded(child: Text('Praktikkan', style: judul))]),
          const SizedBox(height: 6),
          Text(x.t, style: const TextStyle(fontSize: 16, height: 1.55)),
        ],
    };
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(22), border: x.k == 'praktik' ? Border.all(color: w, width: 2) : null),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: isi),
    );
  }
}

// ---------- lembar kerja ----------
class _Lembar extends StatefulWidget {
  const _Lembar({required this.p, required this.selesai});
  final Lakon p;
  final ValueChanged<bool> selesai;

  @override
  State<_Lembar> createState() => _LembarState();
}

class _LembarState extends State<_Lembar> {
  late final lk = lembarKerja(widget.p);
  late final kata = Petualang.kataLk[widget.p.id]!.take(5).toList();
  late final cari = buatCari([for (final k in kata) k.$1], 9, widget.p.id.length * 131 + widget.p.id.codeUnitAt(0))!;
  final jw = <String, Object>{};
  var urut = <String>[];
  var dapat = <String>[];
  bool cek = false;

  int get n => lk.a.length + lk.b.length + (lk.c == null ? 0 : 1) + 1;
  int get terisi => jw.length + (lk.c != null && urut.length == lk.c!.i.length ? 1 : 0) + (dapat.length == kata.length ? 1 : 0);
  bool get urutBenar => lk.c != null && urut.length == lk.c!.i.length && [for (final (i, t) in lk.c!.i.indexed) urut[i] == t].every((x) => x);
  int get skor =>
      [for (final (i, q) in lk.a.indexed) if (jw['a$i'] == q.b) 1].length + [for (final (i, q) in lk.b.indexed) if (jw['b$i'] == q.b) 1].length + (urutBenar ? 1 : 0) + (dapat.length == kata.length ? 1 : 0);

  void _pilih(String k, Object v) {
    if (cek) return;
    SuaraKuis.bunyi('ketuk');
    setState(() => jw[k] = v);
  }

  void _susun(String t) {
    if (cek) return;
    SuaraKuis.bunyi(urut.contains(t) ? 'batal' : 'ketuk');
    setState(() => urut = urut.contains(t) ? urut.sublist(0, urut.indexOf(t)) : [...urut, t]);
  }

  void _periksa() {
    final nl = (skor / n * 100).round(), lama = nilaiLk(widget.p.id);
    SuaraKuis.bunyi(nl >= 80 ? 'lulus' : 'kurang');
    nl >= 80 ? SuaraKuis.sorakBenar(1) : SuaraKuis.semangat();
    if (lama == null) {
      final poin = 10 + (nl / 10).round();
      MainKuis.catatMain(poin);
      pesan(context, 'Lembar kerja dinilai $nl. +$poin poin');
    }
    MainKuis.data['lk'] = {...?(MainKuis.data['lk'] as Map?), widget.p.id: max(lama ?? 0, nl)};
    MainKuis.simpan();
    setState(() => cek = true);
    widget.selesai(nl >= 80);
  }

  void _lagi() {
    setState(() {
      jw.clear();
      urut = [];
      dapat = [];
      cek = false;
    });
    widget.selesai(false);
  }

  int _no = 0;
  Widget _bagian(String t, List<Widget> isi, {bool? ok}) {
    _no++;
    return Container(
      margin: const EdgeInsets.only(bottom: 14),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(22)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Row(children: [
          Container(width: 30, height: 30, alignment: Alignment.center, decoration: BoxDecoration(color: Color(widget.p.w), borderRadius: BorderRadius.circular(10)), child: Text('$_no', textScaler: TextScaler.noScaling, style: const TextStyle(fontWeight: FontWeight.w800, color: Colors.white))),
          const SizedBox(width: 10),
          Expanded(child: Text(t, style: const TextStyle(fontSize: 17.5, height: 1.3, fontWeight: FontWeight.w800))),
          if (ok != null) _tanda(ok),
        ]),
        const SizedBox(height: 10),
        ...isi,
      ]),
    );
  }

  Widget _tanda(bool ok) => cek ? Icon(ok ? Icons.check_circle : Icons.cancel, color: ok ? benarKuis : salahKuis, semanticLabel: ok ? 'Benar' : 'Belum tepat') : const SizedBox.shrink();

  Widget _opsi({required Key kunci, required bool pilih, required bool benar, required String depan, required String teks, required VoidCallback ketuk}) {
    final luput = cek && pilih && !benar;
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Semantics(
        button: true,
        selected: pilih,
        child: Material(
          color: cek && benar ? const Wl(0xFFDDF5E6) : luput ? const Wl(0xFFFDE6E1) : pilih ? const Wl(0xFFFFF0C4) : const Wl(0xFFF3F6F4),
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16), side: BorderSide(width: 2, color: cek && benar ? benarKuis : luput ? salahKuis : pilih ? kuningTua : Colors.transparent)),
          child: InkWell(
            key: kunci,
            borderRadius: BorderRadius.circular(16),
            onTap: cek ? null : ketuk,
            child: ConstrainedBox(
              constraints: const BoxConstraints(minHeight: 50),
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                child: Row(children: [if (depan.isNotEmpty) ...[SizedBox(width: 22, child: Text(depan, style: const TextStyle(fontWeight: FontWeight.w800, color: Warna.redup))), const SizedBox(width: 6)], Expanded(child: Text(teks, style: const TextStyle(fontSize: 15.5, height: 1.4)))]),
              ),
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    _no = 0;
    final p = widget.p, c = lk.c, lama = nilaiLk(p.id), adegan = p.l.where((x) => x['g'] != null).firstOrNull?['g'] as Map?, s = cek ? skor : 0, nl = (s / n * 100).round();
    return Column(key: const Key('lembar-kerja'), crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      if (cek)
        Container(
          margin: const EdgeInsets.only(bottom: 14),
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(22)),
          child: Column(children: [
            Text('$nl', key: const Key('lk-nilai'), style: const TextStyle(fontSize: 46, height: 1.1, fontWeight: FontWeight.w900, color: Warna.hijau)),
            BarisBintang(nl >= 90 ? 3 : nl >= 70 ? 2 : nl >= 40 ? 1 : 0, s: 26),
            const SizedBox(height: 6),
            Text('$s dari $n benar. ${nl >= 80 ? 'MasyaAllah, bagus sekali!' : 'Lihat tanda merah, lalu baca lagi materinya.'}', textAlign: TextAlign.center, style: const TextStyle(fontSize: 15, height: 1.45)),
            TextButton(key: const Key('lk-lagi'), onPressed: _lagi, child: const Text('Kerjakan lagi')),
          ]),
        )
      else ...[
        if (adegan != null) Padding(padding: const EdgeInsets.only(bottom: 12), child: Adegan(adegan)),
        Padding(
          padding: const EdgeInsets.only(bottom: 14),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            ClipRRect(borderRadius: BorderRadius.circular(9), child: LinearProgressIndicator(value: terisi / n, minHeight: 11, color: benarKuis, backgroundColor: Warna.rel)),
            const SizedBox(height: 6),
            Text(terisi == n ? 'Lengkap! Ayo periksa' : terisi > 0 ? '$terisi dari $n selesai' : lama != null ? 'Nilai terbaikmu $lama' : '$n tantangan menunggumu', textAlign: TextAlign.center, style: const TextStyle(fontWeight: FontWeight.w700)),
          ]),
        ),
      ],
      if (lk.a.isNotEmpty)
        _bagian('Pilih yang paling tepat', [
          for (final (i, q) in lk.a.indexed) ...[
            if (q.kt.isNotEmpty) Padding(padding: const EdgeInsets.only(bottom: 4), child: Text(q.kt, style: const TextStyle(fontSize: 14.5, height: 1.5, color: Warna.redup))),
            Padding(padding: const EdgeInsets.only(bottom: 8), child: Row(children: [Expanded(child: Text(q.t, style: const TextStyle(fontSize: 16, height: 1.4, fontWeight: FontWeight.w700))), _tanda(jw['a$i'] == q.b)])),
            for (final (k, o) in q.o.indexed) _opsi(kunci: Key('lk-a$i-$k'), pilih: jw['a$i'] == o, benar: o == q.b, depan: 'ABCD'[k], teks: o, ketuk: () => _pilih('a$i', o)),
            const SizedBox(height: 8),
          ],
        ]),
      _bagian(
        'Temukan kata tersembunyi',
        [
          const Text('Tarik jarimu dari huruf pertama sampai huruf terakhir.', style: TextStyle(fontSize: 14, color: Warna.redup)),
          const SizedBox(height: 10),
          _PetakKata(c: cari, w: Color(p.w), dapat: dapat, buka: cek, temu: (k) => setState(() => dapat = [...dapat, k])),
          const SizedBox(height: 10),
          for (final (k, t) in kata)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 4),
              child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Icon(dapat.contains(k) ? Icons.check_circle : Icons.circle_outlined, size: 19, color: dapat.contains(k) ? benarKuis : Warna.redup),
                const SizedBox(width: 8),
                Expanded(child: Text.rich(TextSpan(children: [TextSpan(text: '${dapat.contains(k) || cek ? k : '${k.length} huruf'}  ', style: const TextStyle(fontWeight: FontWeight.w800)), TextSpan(text: t)]), style: const TextStyle(fontSize: 14.5, height: 1.4))),
              ]),
            ),
        ],
        ok: dapat.length == kata.length,
      ),
      if (lk.b.isNotEmpty)
        _bagian('Benar atau salah?', [
          for (final (i, q) in lk.b.indexed)
            Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                Row(children: [
                  Expanded(
                    child: q.ar
                        ? Text.rich(TextSpan(children: [TextSpan(text: q.t, style: gayaAyatMain.copyWith(fontSize: 22)), TextSpan(text: ' termasuk ${q.kat.toLowerCase()}.')]), style: const TextStyle(fontSize: 15.5))
                        : Text(q.bk ? '${q.t}: ${q.kat}' : '${kalimatKat(q)}.', style: const TextStyle(fontSize: 15.5, height: 1.45)),
                  ),
                  const SizedBox(width: 8),
                  for (final (v, l, ik) in const [(true, 'Benar', Icons.check_rounded), (false, 'Salah', Icons.close_rounded)])
                    IconButton(
                      key: Key('lk-b$i-$v'),
                      tooltip: l,
                      isSelected: jw['b$i'] == v,
                      onPressed: cek ? null : () => _pilih('b$i', v),
                      style: IconButton.styleFrom(
                        minimumSize: const Size(48, 48),
                        backgroundColor: jw['b$i'] == v ? (cek ? (v == q.b ? benarKuis : salahKuis) : kuningKuis) : const Wl(0xFFF3F6F4),
                        disabledBackgroundColor: jw['b$i'] == v ? (v == q.b ? benarKuis : salahKuis) : v == q.b ? const Wl(0xFFDDF5E6) : const Wl(0xFFF3F6F4),
                      ),
                      icon: Icon(ik, color: jw['b$i'] == v ? (cek ? Colors.white : teksKuning) : v ? benarKuis : salahKuis),
                    ),
                ]),
                if (cek && jw['b$i'] != q.b && q.j.isNotEmpty) Text(q.j, style: const TextStyle(fontSize: 13.5, height: 1.45, color: Warna.redup)),
              ]),
            ),
        ]),
      if (c != null)
        _bagian(
          c.t.replaceFirst(RegExp('^Susun'), 'Urutkan'),
          [
            const Text('Ketuk dari yang pertama. Ketuk lagi untuk membatalkan.', style: TextStyle(fontSize: 14, color: Warna.redup)),
            const SizedBox(height: 10),
            for (final (i, t) in c.u.indexed)
              _opsi(
                kunci: Key('lk-c$i'),
                pilih: urut.contains(t),
                benar: cek && urut.indexOf(t) == c.i.indexOf(t),
                depan: cek ? '${c.i.indexOf(t) + 1}' : urut.contains(t) ? '${urut.indexOf(t) + 1}' : '',
                teks: t,
                ketuk: () => _susun(t),
              ),
          ],
          ok: urutBenar,
        ),
      if (lk.d.isNotEmpty)
        _bagian('Praktikkan, lalu ceritakan', [
          for (final (i, t) in lk.d.indexed) ...[
            Text(t, style: const TextStyle(fontSize: 15.5, height: 1.5)),
            const SizedBox(height: 8),
            TextFormField(
              initialValue: '${(MainKuis.data['lkt'] as Map?)?['${p.id}$i'] ?? ''}',
              maxLines: 3,
              maxLength: 400,
              decoration: const InputDecoration(hintText: 'Hari ini aku…', border: OutlineInputBorder()),
              onChanged: (v) {
                MainKuis.data['lkt'] = {...?(MainKuis.data['lkt'] as Map?), '${p.id}$i': v};
                MainKuis.simpan();
              },
            ),
          ],
        ]),
      if (!cek) TombolKuis(terisi < n ? 'Isi dulu semuanya ($terisi dari $n)' : 'Periksa jawabanku', key: const Key('lk-periksa'), ketuk: terisi < n ? null : _periksa),
    ]);
  }
}

/// Mencari kata dengan jari: tarik dari huruf pertama sampai huruf terakhir, boleh juga dari belakang.
class _PetakKata extends StatefulWidget {
  const _PetakKata({required this.c, required this.w, required this.dapat, required this.buka, required this.temu});
  final CariKata c;
  final Color w;
  final List<String> dapat;
  final bool buka;
  final ValueChanged<String> temu;

  @override
  State<_PetakKata> createState() => _PetakKataState();
}

class _PetakKataState extends State<_PetakKata> {
  (int, int)? dari, sampai;

  void _lepas() {
    final a = dari, b = sampai;
    setState(() => dari = sampai = null);
    if (a == null || b == null) return;
    for (final l in widget.c.letak) {
      final u = (l.x, l.y), v = (l.x + l.dx * (l.k.length - 1), l.y + l.dy * (l.k.length - 1));
      if (((a == u && b == v) || (a == v && b == u)) && !widget.dapat.contains(l.k)) {
        SuaraKuis.bunyi('benar');
        HapticFeedback.lightImpact();
        widget.temu(l.k);
        return;
      }
    }
  }

  @override
  Widget build(BuildContext context) => LayoutBuilder(builder: (context, b) {
        final n = widget.c.n, s = min(b.maxWidth, 420.0);
        (int, int) petak(Offset o) => ((o.dx / s * n).floor().clamp(0, n - 1), (o.dy / s * n).floor().clamp(0, n - 1));
        return Center(
          child: Semantics(
            label: 'Cari kata: ${[for (final l in widget.c.letak) l.k].join(', ')}',
            child: TanpaGeserKembali(child: Listener(
              key: const Key('petak-kata'),
              onPointerDown: widget.buka ? null : (e) => setState(() => dari = sampai = petak(e.localPosition)),
              onPointerMove: widget.buka
                  ? null
                  : (e) {
                      if (dari == null) return;
                      final u = luruskan(dari!, petak(e.localPosition), n);
                      if (u != null && u != sampai) setState(() => sampai = u);
                    },
              onPointerUp: (_) => _lepas(),
              onPointerCancel: (_) => setState(() => dari = sampai = null),
              // tarikan di petak tidak menggulir layar
              child: GestureDetector(
                onVerticalDragStart: widget.buka ? null : (_) {},
                onHorizontalDragStart: widget.buka ? null : (_) {},
                child: CustomPaint(size: Size.square(s), painter: _LukisPetak(widget.c, widget.w, widget.dapat, widget.buka, dari, sampai, Warna.tinta, const Wl(0xFFF3F6F4))),
              ),
            )),
          ),
        );
      });
}

class _LukisPetak extends CustomPainter {
  _LukisPetak(this.c, this.w, this.dapat, this.buka, this.dari, this.sampai, this.tinta, this.latar);
  final CariKata c;
  final Color w, tinta, latar;
  final List<String> dapat;
  final bool buka;
  final (int, int)? dari, sampai;

  @override
  void paint(Canvas k, Size s) {
    final u = s.width / c.n;
    k.drawRRect(RRect.fromRectAndRadius(Offset.zero & s, const Radius.circular(18)), Paint()..color = latar);
    Offset t((int, int) p) => Offset((p.$1 + .5) * u, (p.$2 + .5) * u);
    void pita((int, int) a, (int, int) b, Color warna) => k.drawLine(
        t(a),
        t(b) + const Offset(.01, 0),
        Paint()
          ..color = warna
          ..strokeWidth = u * .78
          ..strokeCap = StrokeCap.round);
    for (final l in c.letak) {
      final ada = dapat.contains(l.k);
      if (ada || buka) pita((l.x, l.y), (l.x + l.dx * (l.k.length - 1), l.y + l.dy * (l.k.length - 1)), (ada ? benarKuis : salahKuis).withValues(alpha: .35));
    }
    if (dari != null && sampai != null) pita(dari!, sampai!, kuningTua.withValues(alpha: .55));
    for (final (y, b) in c.petak.indexed) {
      for (final (x, h) in b.indexed) {
        final p = TextPainter(text: TextSpan(text: h, style: TextStyle(fontFamily: 'Inter', fontSize: u * .5, fontWeight: FontWeight.w700, color: tinta)), textDirection: TextDirection.ltr)..layout();
        p.paint(k, t((x, y)) - Offset(p.width / 2, p.height / 2));
        p.dispose();
      }
    }
  }

  @override
  bool shouldRepaint(_LukisPetak o) => o.dapat != dapat || o.buka != buka || o.dari != dari || o.sampai != sampai || o.tinta != tinta;
}
