// Tab Belajar dan layar topiknya di Games Islami (src/arena_belajar.js): materi, video terkait, dan lembar kerja yang dikerjakan di HP.

import 'package:flutter/services.dart';

import 'adegan.dart';
import 'alat_layar.dart' show DeretPilih, buka;
import 'bagian_kuis.dart';
import 'belajar_islami.dart';
import 'layar_kuis.dart';
import 'layar_permainan.dart' show gayaAyatMain;
import 'layar_petualang.dart' show Pemandu, mainkanLangkah, pengingatSingkat;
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
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      const SizedBox(height: 14),
      Text('Baca materinya, tonton videonya, lalu mainkan.', style: const TextStyle(fontSize: 15, height: 1.5, color: Warna.redup)),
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
                          Text(p.tk.isEmpty ? 'Materi' : 'Materi dan video', style: const TextStyle(fontSize: 13, color: Warna.redup)),
                        ]),
                      ),
                      const Icon(Icons.chevron_right, color: Warna.redup),
                    ]),
                  ),
                ),
              ),
            ),
      ],
    ]);
  }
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
          final p = Petualang.cari('peta', widget.id), adegan = p.l.where((x) => x['g'] != null).firstOrNull?['g'] as Map?, m = materiBelajar(p);
          return Stack(children: [
            RangkaKuis(
              judul: p.n,
              warna: Color(p.w),
              lagu: 'rumah',
              gulir: gulir,
              kunciIsi: const Key('materi'),
              atas: Pemandu(b == 'video' ? 'Tonton penjelasannya dari para ustadz.' : 'Baca pelan-pelan, lalu coba mainkan.'),
              isi: [
                if (p.tk.isNotEmpty) ...[DeretPilih<String>(isi: const [('materi', 'Materi'), ('video', 'Video')], nilai: b, pilih: _ke), const SizedBox(height: 14)],
                if (b == 'video')
                  Terkait(id: p.tk, maks: 6, buka: 6)
                else ...[
                  if (adegan != null && !m.any((x) => x.g != null)) Padding(padding: const EdgeInsets.only(bottom: 14), child: Adegan(adegan)),
                  for (final x in m) _Materi(x, w: Color(p.w)),
                  const SizedBox(height: 6),
                  TombolKuis(p.bintang > 0 ? 'Mainkan lagi' : 'Sekarang mainkan', key: const Key('materi-main'), ikon: Icons.play_arrow_rounded, ketuk: () => mainkanLangkah(context, 'peta', p.id)),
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

