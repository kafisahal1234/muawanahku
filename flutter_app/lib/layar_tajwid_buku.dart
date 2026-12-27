// Bacaan Tajwid & Iqra: halaman topik (huruf, makhraj, hukum, jilid), daftar isi buku, dan satu halaman bacaan.
// Isinya disusun dari sumber web; ayat selalu diambil dari mushaf, tidak diketik ulang.
import 'package:flutter/material.dart';

import 'alat_layar.dart';
import 'bagian.dart';
import 'belajar_tajwid.dart';
import 'gambar_tajwid.dart';
import 'layar_fiqih.dart' show labelFiqih, wadahFiqih;
import 'layar_tajwid.dart';
import 'maktabah.dart';
import 'quran.dart';
import 'suara_kecil.dart';
import 'tema.dart' show gerak;

void _ganti(BuildContext context, Widget l) => Navigator.of(context).pushReplacement(MaterialPageRoute<void>(builder: (_) => l));

// ---------- rak ----------
Widget _sampul(MetaEbook m) => Container(width: 42, height: 54, alignment: Alignment.center, decoration: BoxDecoration(color: m.warna, borderRadius: const BorderRadius.horizontal(left: Radius.circular(4), right: Radius.circular(9))), child: Icon(m.menu == 'iqra' ? Icons.format_list_bulleted : Icons.menu_book, size: 20, color: Colors.white));

class LanjutBacaan extends StatelessWidget {
  const LanjutBacaan({super.key, required this.menu, required this.w});
  final String menu;
  final WarnaQuran w;
  @override
  Widget build(BuildContext context) {
    final a = MajuTajwid.terakhir(menu), m = a == null ? null : Tajwid.ebookDari(a.k);
    if (a == null || m == null) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: wadahFiqih(w, [
        ListTile(leading: _sampul(m), title: Text(a.judul, style: TextStyle(fontSize: 15.5, fontWeight: FontWeight.w600, color: w.tinta)), subtitle: Text('Lanjutkan membaca, ${m.judul}', style: TextStyle(fontSize: 13, height: 1.4, color: w.redup)), trailing: Icon(Icons.chevron_right, color: w.redup), onTap: () => buka(context, LayarBacaHalaman(k: a.k, id: a.id))),
      ]),
    );
  }
}

class RakBacaan extends StatelessWidget {
  const RakBacaan({super.key, required this.menu, required this.w, this.lanjut = true});
  final String menu;
  final WarnaQuran w;
  final bool lanjut;
  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(top: 10),
        child: Column(children: [
          if (lanjut) LanjutBacaan(menu: menu, w: w),
          wadahFiqih(w, [
            for (final m in Tajwid.ebook)
              if (m.menu == menu)
                if (MajuTajwid.bacaan(m.id).length case final n)
                  ListTile(
                    key: Key('buku-${m.id}'),
                    contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
                    leading: _sampul(m),
                    title: Text(m.judul, style: TextStyle(fontSize: 15.5, height: 1.3, fontWeight: FontWeight.w600, color: w.tinta)),
                    subtitle: Text('${m.ket}\n${n > 0 ? '${n > m.n ? m.n : n} dari ${m.n} halaman dibaca' : '${m.n} halaman'}', style: TextStyle(fontSize: 13, height: 1.45, color: w.redup)),
                    trailing: Icon(Icons.chevron_right, color: w.redup),
                    onTap: () => buka(context, LayarBacaan(k: m.id)),
                  ),
          ]),
        ]),
      );
}

// ---------- satu topik ----------
class LayarTemaTajwid extends StatelessWidget {
  const LayarTemaTajwid({super.key, required this.id});
  final String id;
  @override
  Widget build(BuildContext context) => KerangkaTajwid(
        judul: Tajwid.temaDari(id)?.judul ?? 'Topik',
        isi: (context, w) {
          final t = Tajwid.temaDari(id);
          if (t == null) return const Center(child: Keadaan('Topik tidak ditemukan.'));
          final sdr = [for (final x in Tajwid.tema) if (x.grup == t.grup) x], i = sdr.indexOf(t), h = Tajwid.huruf.where((x) => x.id == t.id).firstOrNull, mk = h == null ? null : Tajwid.temaDari('m-${h.makhraj}');
          final ref = [for (final r in t.ref) if (r.bait > 0 || Tajwid.ebookDari(r.ebook) != null) r], ke = [for (final x in t.ke) if (Tajwid.temaDari(x) case final y?) y];
          void bukaRujuk(RujukTema r) {
            MajuTajwid.tandaiTema(t.id);
            r.bait > 0 ? bukaBait(context, r.bait) : buka(context, LayarBacaHalaman(k: r.ebook, id: r.hal));
          }

          Widget antar(int n, String l) => n < 0 || n >= sdr.length ? const SizedBox.shrink() : TextButton(onPressed: () => _ganti(context, LayarTemaTajwid(id: sdr[n].id)), child: Text('$l\n${sdr[n].judul.replaceFirst('Huruf ', '')}', textAlign: TextAlign.center));
          return ListView(padding: EdgeInsets.fromLTRB(16, 4, 16, 28 + MediaQuery.paddingOf(context).bottom), children: [
            if (t.ar.isNotEmpty) Text(t.ar, textAlign: TextAlign.center, textDirection: TextDirection.rtl, textScaler: TextScaler.noScaling, style: gayaArab.copyWith(fontSize: h == null ? 32 : 60, height: 1.8, color: w.sorot)),
            Text(t.ket, textAlign: TextAlign.center, style: TextStyle(fontSize: 15, height: 1.5, color: w.redup)),
            if (mk != null) TextButton(onPressed: () => buka(context, LayarTemaTajwid(id: mk.id)), child: Text('Makhraj ${mk.judul}')),
            if (h != null)
              if (Tajwid.hurufTitik[h.id] case final p?) kotakTajwid(w, [PosisiMulut(titik: [p], w: w)]),
            if (t.grup == 'makhraj' && t.ar.isNotEmpty) kotakTajwid(w, [Center(child: SizedBox(width: 250, height: 270, child: PenampangKepala(aktif: t.id.substring(2), label: 'Letak ${t.judul}'))), Text(kreditPenampang, style: TextStyle(fontSize: 11.5, color: w.redup))]),
            if (ref.isNotEmpty) ...[
              const SizedBox(height: 14),
              FilledButton(key: const Key('mulai-topik'), style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(50)), onPressed: () => bukaRujuk(ref.first), child: const Text('Mulai belajar')),
              labelFiqih(ref.length > 1 ? 'Urutan belajar' : 'Dibahas di', w),
              wadahFiqih(w, [
                for (final (n, r) in ref.indexed)
                  if (Tajwid.ebookDari(r.ebook) case final m)
                    ListTile(leading: CircleAvatar(radius: 16, backgroundColor: m?.warna ?? WarnaQuran.tombol, child: Text('${n + 1}', textScaler: TextScaler.noScaling, style: const TextStyle(fontSize: 14, color: Colors.white))), title: Text(r.label.isNotEmpty ? r.label : 'Bait ${r.bait}', style: TextStyle(fontSize: 15.5, fontWeight: FontWeight.w600, color: w.tinta)), subtitle: Text(m?.judul ?? 'Muqaddimah Al-Jazariyah', style: TextStyle(fontSize: 13, color: w.redup)), trailing: Icon(Icons.chevron_right, color: w.redup), onTap: () => bukaRujuk(r)),
              ]),
            ],
            if (ke.isNotEmpty) ...[
              labelFiqih('Topik terkait', w),
              Wrap(spacing: 8, runSpacing: 8, children: [for (final x in ke) ActionChip(label: Text('${x.ar.isEmpty ? '' : '${x.ar}  '}${x.judul.replaceFirst('Huruf ', '')}'), onPressed: () => buka(context, LayarTemaTajwid(id: x.id)))]),
            ],
            const SizedBox(height: 16),
            Row(children: [Expanded(child: antar(i - 1, 'Sebelumnya')), Expanded(child: antar(i + 1, 'Berikutnya'))]),
          ]);
        },
      );
}

// ---------- daftar isi ----------
class LayarBacaan extends StatelessWidget {
  const LayarBacaan({super.key, required this.k});
  final String k;
  @override
  Widget build(BuildContext context) => KerangkaTajwid(
        judul: Tajwid.ebookDari(k)?.judul ?? 'Bacaan',
        pemuat: Tajwid.muatEbook,
        sudah: () => Tajwid.siap && Tajwid.buku.isNotEmpty,
        isi: (context, w) => ListenableBuilder(
          listenable: MajuTajwid.berubah,
          builder: (context, _) {
            final m = Tajwid.ebookDari(k), d = Tajwid.buku[k];
            if (m == null || d == null) return const Center(child: Keadaan('Bacaan ini tidak ditemukan.'));
            final o = MajuTajwid.bacaan(k), s = d.hal.where((h) => o.contains(h.id)).length, ber = d.hal.firstWhere((h) => !o.contains(h.id), orElse: () => d.hal.first);
            var n = 0;
            return ListView(padding: EdgeInsets.fromLTRB(14, 6, 14, 28 + MediaQuery.paddingOf(context).bottom), children: [
              Container(
                padding: const EdgeInsets.all(18),
                decoration: BoxDecoration(color: m.warna, borderRadius: BorderRadius.circular(18)),
                child: Column(children: [
                  Text(d.ar, textAlign: TextAlign.center, textDirection: TextDirection.rtl, textScaler: TextScaler.noScaling, style: gayaArab.copyWith(fontSize: 25, height: 1.8, color: Colors.white)),
                  Text(m.ket, textAlign: TextAlign.center, style: const TextStyle(fontSize: 14.5, height: 1.5, color: Colors.white)),
                  const SizedBox(height: 12),
                  LinearProgressIndicator(value: s / d.hal.length, minHeight: 6, borderRadius: BorderRadius.circular(4), color: const Color(0xFFF7D78C), backgroundColor: const Color(0x40FFFFFF)),
                  const SizedBox(height: 6),
                  Text('$s dari ${d.hal.length} halaman sudah dibaca', style: const TextStyle(fontSize: 13, color: Colors.white)),
                ]),
              ),
              const SizedBox(height: 14),
              FilledButton(key: const Key('mulai-baca'), style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(50)), onPressed: () => buka(context, LayarBacaHalaman(k: k, id: ber.id)), child: Text(s == 0 ? 'Mulai membaca' : s < d.hal.length ? 'Lanjutkan' : 'Baca lagi')),
              for (final (j, x) in d.bagian) ...[
                labelFiqih(j, w, sub: '$x halaman'),
                wadahFiqih(w, [
                  for (final (i, h) in d.hal.sublist(n, n += x).indexed)
                    ListTile(dense: true, leading: SizedBox(width: 26, child: o.contains(h.id) ? const Icon(Icons.check, size: 20, color: Color(0xFF2E9B6E), semanticLabel: 'Sudah dibaca') : Text('${n - x + i + 1}', style: TextStyle(fontSize: 14, color: w.redup))), title: Text(h.judul, style: TextStyle(fontSize: 15, height: 1.35, color: w.tinta)), onTap: () => buka(context, LayarBacaHalaman(k: k, id: h.id))),
                ]),
              ],
              _sumber(d.sumber, w),
            ]);
          },
        ),
      );
}

Widget _sumber(String t, WarnaQuran w) => Padding(padding: const EdgeInsets.fromLTRB(4, 18, 4, 0), child: Text('$t Ditulis ulang dan disusun dengan bantuan AI. Pelafalan huruf tetap dipelajari langsung dari guru.', style: TextStyle(fontSize: 12.5, height: 1.5, color: w.redup)));

// ---------- satu halaman bacaan ----------
final _arab = RegExp('[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDCF\u200C\u200D\u25CC]+(?:[ \u00A0]+[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDCF\u200C\u200D\u25CC]+)*');
bool _hanyaArab(String t) => t.trim().isNotEmpty && _arab.hasMatch(t) && t.replaceAll(_arab, '').replaceAll(RegExp('[\\s،,.…—-]'), '').isEmpty;

/// Teks Indonesia dengan sisipan huruf Arab yang lebih besar.
TextSpan teksArab(String t, WarnaQuran w, double besar) {
  final l = <TextSpan>[];
  var i = 0;
  for (final m in _arab.allMatches(t)) {
    if (m.start > i) l.add(TextSpan(text: t.substring(i, m.start)));
    // tanda isolasi menjaga urutan kata di sekitarnya
    l.add(TextSpan(text: '\u2067${m[0]}\u2069', style: gayaArab.copyWith(fontSize: besar * .82, height: 1.6, color: w.sorot)));
    i = m.end;
  }
  if (i < t.length) l.add(TextSpan(text: t.substring(i)));
  return TextSpan(children: l);
}

class LayarBacaHalaman extends StatefulWidget {
  const LayarBacaHalaman({super.key, required this.k, required this.id});
  final String k, id;
  @override
  State<LayarBacaHalaman> createState() => _LayarBacaHalamanState();
}

class _LayarBacaHalamanState extends State<LayarBacaHalaman> {
  String latih = '';

  @override
  void dispose() {
    SuaraKecil.henti();
    super.dispose();
  }

  double get besar => 26.0 * AturKitab.ukuran / 100;

  Future<void> _muat() async {
    await Tajwid.muatEbook();
    final h = Tajwid.buku[widget.k]?.hal.where((h) => h.id == widget.id).firstOrNull, m = Tajwid.ebookDari(widget.k);
    if (h != null && m != null) WidgetsBinding.instance.addPostFrameCallback((_) => MajuTajwid.ingatTerakhir(m.menu, widget.k, h.id, h.judul));
  }

  List<Widget> _ayat(List<(int, int)> l, WarnaQuran w) => [
        for (final (s, a) in l) ContohAyatTajwid((s: s, a: a, sorot: const []), w: w, latih: latih == '$s:$a', ganti: () => setState(() => latih = latih == '$s:$a' ? '' : '$s:$a')),
      ];

  Widget _teks(String t, WarnaQuran w, {double u = 16, FontWeight? tebal}) => Text.rich(teksArab(t, w, besar), style: TextStyle(fontSize: u, height: 1.65, fontWeight: tebal, color: w.tinta));
  Widget _ar(String t, WarnaQuran w, {double? u}) => Text(t, textAlign: TextAlign.center, textDirection: TextDirection.rtl, textScaler: TextScaler.noScaling, style: gayaArab.copyWith(fontSize: u ?? besar * 1.15, height: 1.9, color: w.tinta));
  Widget _butir(String t, WarnaQuran w, [int no = 0]) => Padding(padding: const EdgeInsets.only(bottom: 7), child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [SizedBox(width: 26, child: Text(no > 0 ? '$no.' : '•', style: TextStyle(fontSize: 16, height: 1.65, fontWeight: FontWeight.w700, color: w.sorot))), Expanded(child: _teks(t, w))]));

  Widget _tabel(Map t, WarnaQuran w) {
    final kepala = [for (final x in t['k'] as List? ?? const []) '$x'], baris = [for (final r in t['r'] as List) [for (final x in r as List) '$x']], n = baris.map((r) => r.length).reduce((a, b) => a > b ? a : b);
    Widget sel(String x, bool j) => Padding(padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 9), child: _hanyaArab(x) ? _ar(x, w, u: besar) : Text.rich(teksArab(x, w, besar), style: TextStyle(fontSize: 14.5, height: 1.5, fontWeight: j ? FontWeight.w600 : FontWeight.w400, color: w.tinta)));
    final tabel = Table(
      border: TableBorder(horizontalInside: BorderSide(color: w.garis), top: BorderSide(color: w.garis), bottom: BorderSide(color: w.garis)),
      defaultVerticalAlignment: TableCellVerticalAlignment.middle,
      columnWidths: n > 3 ? {for (var i = 0; i < n; i++) i: const FixedColumnWidth(118)} : null,
      children: [
        if (kepala.any((x) => x.isNotEmpty)) TableRow(decoration: BoxDecoration(color: w.isi), children: [for (var i = 0; i < n; i++) sel(i < kepala.length ? kepala[i] : '', true)]),
        for (final r in baris) TableRow(children: [for (var i = 0; i < n; i++) sel(i < r.length ? r[i] : '', i == 0)]),
      ],
    );
    return n > 3 ? SingleChildScrollView(scrollDirection: Axis.horizontal, child: tabel) : tabel;
  }

  Widget _ke(WarnaQuran w, String a, String b, VoidCallback f) => wadahFiqih(w, [ListTile(leading: Icon(Icons.menu_book_outlined, color: w.sorot), title: Text(b, style: TextStyle(fontSize: 15.5, fontWeight: FontWeight.w600, color: w.tinta)), subtitle: Text(a, style: TextStyle(fontSize: 13, color: w.redup)), trailing: Icon(Icons.chevron_right, color: w.redup), onTap: f)]);

  Widget _blok(Object? b, WarnaQuran w) {
    if (b is! Map) return _teks('$b', w);
    List<String> l(String k) => [for (final x in b[k] as List) '$x'];
    if (b['h'] != null) return Padding(padding: const EdgeInsets.only(top: 8), child: _teks('${b['h']}', w, u: 18, tebal: FontWeight.w700));
    if (b['ul'] != null) return Column(children: [for (final x in l('ul')) _butir(x, w)]);
    if (b['ol'] != null) return Column(children: [for (final (i, x) in l('ol').indexed) _butir(x, w, i + 1)]);
    if (b['tb'] != null) return _tabel(b['tb'] as Map, w);
    if (b['ay'] case final List x) return kotakTajwid(w, _ayat([((x[0] as num).toInt(), (x[1] as num).toInt())], w));
    if (b['latih'] != null) return switch (Tajwid.latih['${b['latih']}']) { final x? => kotakTajwid(w, judul: 'Latihan dengan ayat', _ayat(x, w)), _ => const SizedBox.shrink() };
    if (b['ar'] != null) return kotakTajwid(w, [_ar('${b['ar']}', w), if (b['tr'] != null) Text.rich(teksArab('${b['tr']}', w, besar), textAlign: TextAlign.center, style: TextStyle(fontSize: 14.5, height: 1.5, color: w.redup))]);
    if (b['g'] case final g?) return kotakTajwid(w, [PosisiMulut(titik: g is List ? [for (final x in g) '$x'] : ['$g'], w: w, judul: 'Gambar tempat keluarnya')]);
    if (b['ph'] != null) return switch (Tajwid.hurufTitik['h-${b['ph']}']) { final t? => kotakTajwid(w, [PosisiMulut(titik: [t], w: w)]), _ => const SizedBox.shrink() };
    if (b['peta'] != null) return kotakTajwid(w, [const Center(child: SizedBox(width: 250, height: 270, child: PenampangKepala(label: 'Peta makhraj'))), Text(kreditPenampang, style: TextStyle(fontSize: 11.5, color: w.redup))]);
    if (b['ingat'] != null) return kotakTajwid(w, [_teks('${b['ingat']}', w)], warna: WarnaQuran.tombol.withValues(alpha: .13));
    if (b['awas'] != null) return kotakTajwid(w, judul: 'Kesalahan yang sering terjadi', warna: const Color(0xFFD0563F).withValues(alpha: .1), nada: w.gelap ? const Color(0xFFF0A492) : const Color(0xFFB3402E), [for (final x in l('awas')) _butir(x, w)]);
    if (b['sifat'] != null) return kotakTajwid(w, [for (final x in l('sifat')) if (Tajwid.sifat[x] case (final a, final t)) Padding(padding: const EdgeInsets.only(bottom: 8), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(a, style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: w.sorot)), _teks(t, w, u: 15)]))]);
    if (b['pola'] != null) {
      final h = '${b['pola']}';
      return kotakTajwid(w, [
        for (final (pd, pj, aw) in const [('\u064E', '\u064E\u0627', 'بَ'), ('\u0650', '\u0650\u064A', 'بِ'), ('\u064F', '\u064F\u0648', 'بُ')])
          Row(textDirection: TextDirection.rtl, children: [for (final x in [h + pd, h + pj, '${h == 'ب' ? aw.replaceFirst('ب', 'ا') : aw}$h\u0652']) Expanded(child: _ar(x, w))]),
      ]);
    }
    if (b['pasang'] != null) return kotakTajwid(w, [Wrap(textDirection: TextDirection.rtl, alignment: WrapAlignment.center, spacing: 22, runSpacing: 4, children: [for (final x in l('pasang')) _ar(x, w)])]);
    if (b['bait'] case final num n) return _ke(w, 'Dalil', 'Al-Jazariyah bait $n', () => bukaBait(context, n.toInt()));
    if (b['ke'] != null) return _ke(w, 'Baca juga', l('ke')[2], () => buka(context, LayarBacaHalaman(k: l('ke')[0], id: l('ke')[1])));
    if (b['hf'] != null) {
      return kotakTajwid(w, judul: 'Kartu hurufnya', [
        Wrap(textDirection: TextDirection.rtl, spacing: 8, runSpacing: 8, children: [
          for (final x in l('hf'))
            if (Tajwid.huruf.where((h) => h.id == 'h-$x').firstOrNull case final h?) Semantics(button: true, label: 'Kartu huruf ${h.nama}', child: Material(color: Tajwid.warnaMakhraj[h.makhraj]!.withValues(alpha: .18), borderRadius: BorderRadius.circular(12), child: InkWell(borderRadius: BorderRadius.circular(12), onTap: () => buka(context, LayarBacaHalaman(k: 'huruf', id: x)), child: SizedBox(width: 48, height: 50, child: Center(child: ExcludeSemantics(child: Text(h.ar, textScaler: TextScaler.noScaling, style: gayaArab.copyWith(fontSize: 24, height: 1.3, color: w.tinta)))))))),
        ]),
      ]);
    }
    debugPrint('blok bacaan belum dikenal: ${b.keys}');
    return const SizedBox.shrink();
  }

  /// Ditandai sudah dibaca saat akhir halaman terlihat.
  void _gulir(ScrollMetrics m) {
    if (m.axis == Axis.vertical && m.extentAfter < 120) MajuTajwid.tandaiBacaan(widget.k, widget.id);
  }

  @override
  Widget build(BuildContext context) => KerangkaTajwid(
        judul: Tajwid.ebookDari(widget.k)?.pendek ?? 'Bacaan',
        pemuat: _muat,
        sudah: () => Tajwid.siap && Tajwid.buku.isNotEmpty,
        aksi: [
          IconButton(tooltip: 'Huruf Arab lebih kecil', onPressed: () => setState(() => AturKitab.atur({'uk': (AturKitab.ukuran - 10).clamp(70, 220)})), icon: const Icon(Icons.text_decrease)),
          IconButton(tooltip: 'Huruf Arab lebih besar', onPressed: () => setState(() => AturKitab.atur({'uk': (AturKitab.ukuran + 10).clamp(70, 220)})), icon: const Icon(Icons.text_increase)),
        ],
        isi: (context, w) {
          final d = Tajwid.buku[widget.k], i = d?.hal.indexWhere((h) => h.id == widget.id) ?? -1;
          if (d == null || i < 0) return const Center(child: Keadaan('Bacaan ini tidak ditemukan.'));
          final h = d.hal[i];
          var n = 0, bagian = '';
          for (final (j, x) in d.bagian) {
            if (i >= n && i < n + x) bagian = j;
            n += x;
          }
          void ke(int x) {
            MajuTajwid.tandaiBacaan(widget.k, widget.id);
            _ganti(context, LayarBacaHalaman(k: widget.k, id: d.hal[x].id));
          }

          return NotificationListener<Notification>(
            onNotification: (x) {
              if (x is ScrollMetricsNotification) _gulir(x.metrics);
              if (x is ScrollUpdateNotification) _gulir(x.metrics);
              return false;
            },
            child: Column(children: [
              TweenAnimationBuilder<double>(tween: Tween(end: (i + 1) / d.hal.length), duration: gerak(context, 260), builder: (_, v, __) => LinearProgressIndicator(value: v, minHeight: 3, color: WarnaQuran.emas, backgroundColor: w.garis)),
              Expanded(
                child: ListView(padding: EdgeInsets.fromLTRB(16, 14, 16, 28 + MediaQuery.paddingOf(context).bottom), children: [
                  Text('$bagian, halaman ${i + 1} dari ${d.hal.length}', style: TextStyle(fontSize: 13, color: w.redup)),
                  const SizedBox(height: 4),
                  Text.rich(teksArab(h.judul, w, 30), key: const Key('judul-halaman'), style: TextStyle(fontSize: 22, height: 1.35, fontWeight: FontWeight.w700, color: w.tinta)),
                  if (h.ar.isNotEmpty) _ar(h.ar.replaceAll(' — ', '  '), w, u: besar * 1.5),
                  const SizedBox(height: 10),
                  for (final b in h.blok) Padding(padding: const EdgeInsets.only(bottom: 12), child: _blok(b, w)),
                  const SizedBox(height: 10),
                  Row(children: [
                    Expanded(child: i == 0 ? const SizedBox.shrink() : OutlinedButton(onPressed: () => ke(i - 1), child: const Text('Sebelumnya'))),
                    const SizedBox(width: 10),
                    Expanded(
                      child: i + 1 < d.hal.length
                          ? FilledButton(key: const Key('halaman-berikut'), onPressed: () => ke(i + 1), child: const Text('Berikutnya'))
                          : FilledButton(
                              onPressed: () {
                                MajuTajwid.tandaiBacaan(widget.k, widget.id);
                                _ganti(context, LayarBacaan(k: widget.k));
                              },
                              child: const Text('Ke daftar isi')),
                    ),
                  ]),
                  if (i + 1 < d.hal.length) Padding(padding: const EdgeInsets.only(top: 8), child: Text('Berikutnya: ${d.hal[i + 1].judul}', textAlign: TextAlign.end, style: TextStyle(fontSize: 13, color: w.redup))),
                  _sumber(d.sumber, w),
                ]),
              ),
            ]),
          );
        },
      );
}
