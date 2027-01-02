// Panduan Tajwid di menu Al-Qur'an: hukumnya dari Tuhfatul Athfal dan Al-Jazariyah, baitnya terbuka saat diketuk,
// contohnya dari teks mushaf dengan suara qori.
import 'geser.dart';
import 'alat_layar.dart' show buka;
import 'bagian.dart';
import 'belajar_tajwid.dart';
import 'berkas.dart';
import 'layar_fasal_kitab.dart';
import 'layar_quran.dart';
import 'layar_tajwid.dart' show LayarBabTajwid;
import 'maktabah.dart' show AturKitab;
import 'material.dart';
import 'murottal.dart';
import 'panduan_tajwid.dart';
import 'quran.dart';
import 'suara_kecil.dart';

Color warnaHukum(String k) => switch (k) {
      'gn' => const Color(0xFFC736B8),
      'ik' || 'mj' || 'wl' => const Color(0xFF3C8E1C),
      'iq' => const Color(0xFF5A68E0),
      'ib' => const Color(0xFF70777E),
      'ql' || 'wb' => const Color(0xFF2F6BE6),
      'mw' => const Color(0xFF07849A),
      'ml' || 'wm' => const Color(0xFFD33A2C),
      _ => const Color(0xFF1E4A3C),
    };

/// Memutar contoh satu ayat dengan suara qori pilihan.
Future<void> putarContohAyat(BuildContext context, int s, int a) async {
  final f = SuaraHp.berkas(qoriKini.id, nomorAyat(s, a));
  final jadi = f != null ? await SuaraKecil.putarBerkas(f) : await SuaraKecil.putar(alamatSuara(qoriKini, s, a));
  if (!jadi && context.mounted) pesan(context, 'Suara contoh butuh internet.');
}

class LayarPanduanTajwid extends StatefulWidget {
  const LayarPanduanTajwid({super.key});
  @override
  State<LayarPanduanTajwid> createState() => _LayarPanduanTajwidState();
}

class _LayarPanduanTajwidState extends State<LayarPanduanTajwid> {
  static const _urut = ['dasar', 'mad', 'waqaf'];
  String tab = 'dasar';

  /// Bab kitab yang sudah siap dibaca: "tuhfah/1" ke isinya. Belum ada = baris dalilnya membuka kitabnya langsung.
  final _bab = <String, Map>{};
  final _terbuka = <DalilTajwid>{};

  @override
  void initState() {
    super.initState();
    _muatKitab();
  }

  Future<void> _muatKitab() async {
    for (final k in kitabTajwid.keys) {
      try {
        final d = await Berkas.json<Map>('hp/fasal-$k');
        for (final f in d['fasal'] as List) {
          if (f is Map) _bab['$k/${f['n']}'] = f;
        }
      } catch (e) {
        debugPrint('bait panduan: $e');
      }
    }
    if (mounted) setState(() {});
  }

  @override
  void dispose() {
    SuaraKecil.henti();
    super.dispose();
  }

  static final _hurufArab = RegExp('[\u0620-\u064a\u0671-\u06d3]');

  /// Hanya bagian yang sedang dibahas yang disorot.
  List<InlineSpan> _teks(ContohPanduan c, Color warna) {
    final g = Quran.kelompok(c.s, c.a), sorot = TextStyle(color: warna), l = <InlineSpan>[];
    for (var i = c.dari; i < (c.sampai == 0 ? g.length : c.sampai); i++) {
      final t = g[i];
      if (i > c.dari) l.add(const TextSpan(text: ' '));
      if (c.tanda.isNotEmpty) {
        // tanda menempel pada huruf sebelumnya, jadi hurufnya ikut diwarnai
        final p = t.indexOf(c.tanda);
        if (p < 0) {
          l.add(TextSpan(text: t));
          continue;
        }
        var d = p;
        while (d > 0 && !_hurufArab.hasMatch(t[d - 1])) {
          d--;
        }
        d = d > 0 ? d - 1 : 0;
        l.addAll([TextSpan(text: t.substring(0, d)), TextSpan(text: t.substring(d, p + 1), style: sorot), TextSpan(text: t.substring(p + 1))]);
      } else if (c.huruf.isNotEmpty) {
        var p = 0;
        for (final (_, d, e) in c.huruf.where((z) => z.$1 == i)) {
          l.addAll([TextSpan(text: t.substring(p, d)), TextSpan(text: t.substring(d, e), style: sorot)]);
          p = e;
        }
        l.add(TextSpan(text: t.substring(p)));
      } else {
        l.addAll([for (final x in Quran.tajwid(c.s, c.a)[i]) TextSpan(text: x.t, style: x.k == c.warna ? sorot : null)]);
      }
    }
    return l;
  }

  Widget _dalil(DalilTajwid d, WarnaQuran w) {
    final f = _bab['${d.kitab}/${d.bab}'], buka_ = f != null && _terbuka.contains(d);
    void keKitab() => buka<void>(context, LayarFasalKitab(k: d.kitab, n: d.bab, bait: d.awal, sampai: d.akhir));
    Widget baris(String t, String sub, IconData ikon, VoidCallback f, {Key? kunci, IconData? awal}) => InkWell(
          key: kunci,
          onTap: f,
          child: Padding(
            padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 12),
            child: Row(children: [
              if (awal != null) ...[Icon(awal, size: 18, color: w.sorot), const SizedBox(width: 10)],
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(t, style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: w.tinta)),
                  if (sub.isNotEmpty) Text(sub, style: TextStyle(fontSize: 12.5, height: 1.4, color: w.redup)),
                ]),
              ),
              Icon(ikon, size: 20, color: w.redup),
            ]),
          ),
        );
    return Padding(
      padding: const EdgeInsets.only(top: 8),
      child: Material(
        color: w.gelap ? const Color(0xFF1E1E1E) : Colors.white,
        borderRadius: BorderRadius.circular(14),
        clipBehavior: Clip.antiAlias,
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          baris('${kitabTajwid[d.kitab]}, bait ${d.awal}${d.akhir > d.awal ? '–${d.akhir}' : ''}', f == null ? '' : 'Bab ${f['j']}', f == null ? Icons.chevron_right : buka_ ? Icons.expand_less : Icons.expand_more,
              f == null ? keKitab : () => setState(() => buka_ ? _terbuka.remove(d) : _terbuka.add(d)),
              kunci: Key('dalil-${d.kitab}-${d.bab}-${d.awal}'), awal: Icons.menu_book_outlined),
          if (buka_) ...[
            for (final b in (f['bait'] as List).cast<Map>())
              if ((b['no'] as num) >= d.awal && (b['no'] as num) <= d.akhir)
                Padding(
                  padding: const EdgeInsets.fromLTRB(14, 4, 14, 10),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                    for (final (i, x) in (b['a'] as List).indexed) Text('$x', textDirection: TextDirection.rtl, textAlign: i == 0 ? TextAlign.start : TextAlign.end, textScaler: TextScaler.noScaling, style: TextStyle(fontFamily: AturKitab.fontArab, fontSize: 20, height: 1.8, color: w.tinta)),
                    const SizedBox(height: 4),
                    Text('${b['no']}. ${b['t']}', style: TextStyle(fontSize: 13.5, height: 1.5, color: w.redup)),
                  ]),
                ),
            baris('Buka di kitabnya', '', Icons.chevron_right, keKitab),
          ],
        ]),
      ),
    );
  }

  Future<void> _pelajaran(String id) async {
    try {
      await Tajwid.muat();
    } catch (e) {
      if (mounted) pesan(context, e is GagalMuat ? e.pesan : Berkas.pesanGagal);
      return;
    }
    if (!mounted) return;
    if (Tajwid.materiDari(id) case (final b, final i)) await buka<void>(context, LayarBabTajwid(id: b.id, materi: i));
  }

  Widget _hukum(HukumTajwid h, WarnaQuran w) {
    if (h.isi.isEmpty) {
      return Padding(
        padding: const EdgeInsets.fromLTRB(2, 10, 2, 10),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(h.judul, style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700, color: w.tinta)),
          if (h.ket.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 4), child: Text(h.ket, style: TextStyle(fontSize: 13.5, height: 1.5, color: w.redup))),
        ]),
      );
    }
    // tanpa warna di mushaf: contohnya disorot jingga supaya terlihat bagian yang dibahas
    final sorot = h.warna.isEmpty ? (w.gelap ? const Color(0xFFFFB25E) : const Color(0xFFB4530A)) : h.warna.startsWith('w') ? const Color(0xFFD33A2C) : w.tajwid(h.warna);
    return Container(
      margin: const EdgeInsets.only(bottom: 14),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(color: w.isi, borderRadius: BorderRadius.circular(18)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        h.warna.isEmpty
            ? Text(h.judul, style: TextStyle(color: w.tinta, fontSize: 16, fontWeight: FontWeight.w700))
            : Container(
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 5),
                decoration: BoxDecoration(color: warnaHukum(h.warna), borderRadius: BorderRadius.circular(20)),
                child: Text(h.judul, style: const TextStyle(color: Colors.white, fontSize: 14.5, fontWeight: FontWeight.w700)),
              ),
        const SizedBox(height: 8),
        for (final p in h.isi) Padding(padding: const EdgeInsets.only(bottom: 6), child: Text(p, style: const TextStyle(fontSize: 14.5, height: 1.5))),
        for (final c in h.contoh)
          Row(children: [
            IconButton(tooltip: 'Dengarkan ${namaSurah(c.s)} ayat ${c.a}', onPressed: () => putarContohAyat(context, c.s, c.a), icon: const Icon(Icons.volume_up_outlined, color: WarnaQuran.tombol)),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
                Text.rich(TextSpan(children: _teks(c, sorot)), textDirection: TextDirection.rtl, textAlign: TextAlign.right, textScaler: TextScaler.noScaling, style: TextStyle(fontFamily: 'LPMQ', fontFamilyFallback: const ['Naskh'], fontSize: 24, height: 2.05, color: w.tinta)),
                Text('${namaSurah(c.s)} : ${c.a}', style: TextStyle(fontSize: 12.5, color: w.redup)),
              ]),
            ),
          ]),
        for (final d in h.dalil) _dalil(d, w),
        if (h.pelajaran.isNotEmpty) TextButton.icon(onPressed: () => _pelajaran(h.pelajaran), iconAlignment: IconAlignment.end, icon: const Icon(Icons.chevron_right, size: 18), label: const Text('Pelajari di menu Tajwid')),
      ]),
    );
  }

  @override
  Widget build(BuildContext context) => KerangkaQuran(
        judul: 'Panduan Tajwid',
        isi: (context, w) {
          final l = panduanTajwid[tab]!;
          return Column(children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(14, 4, 14, 8),
              child: SegmentedButton<String>(
                showSelectedIcon: false,
                expandedInsets: EdgeInsets.zero,
                segments: const [ButtonSegment(value: 'dasar', label: Text('Dasar')), ButtonSegment(value: 'mad', label: Text('Mad')), ButtonSegment(value: 'waqaf', label: Text('Waqaf'))],
                selected: {tab},
                onSelectionChanged: (v) => setState(() => tab = v.first),
              ),
            ),
            Expanded(
              child: GeserTab(ke: _urut.indexOf(tab), banyak: 3, pindah: (i) => setState(() => tab = _urut[i]), child: ListView.builder(
                key: ValueKey(tab),
                padding: EdgeInsets.fromLTRB(16, 4, 16, 32 + MediaQuery.paddingOf(context).bottom),
                itemCount: l.length + 2,
                itemBuilder: (context, i) => i == 0
                    ? (tab == 'waqaf' ? const SizedBox.shrink() : Text('Nyalakan warna tajwid di Pengaturan Al-Qur\'an agar warna ini tampil di mushaf.', style: TextStyle(fontSize: 13.5, height: 1.45, color: w.redup)))
                    : i <= l.length
                        ? _hukum(l[i - 1], w)
                        : Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                            if (tab == 'mad') ...[
                              Text('Tidak dibahas kedua kitab', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700, color: w.tinta)),
                              const SizedBox(height: 8),
                              for (final t in luarKitab) Padding(padding: const EdgeInsets.only(bottom: 8), child: Text(t, style: const TextStyle(fontSize: 14.5, height: 1.5))),
                            ],
                            Text(catatanPanduan, style: TextStyle(fontSize: 13, height: 1.5, color: w.redup)),
                          ]),
              )),
            ),
          ]);
        },
      );
}
