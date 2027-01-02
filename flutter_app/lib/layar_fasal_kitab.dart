// "Penjelasan lengkap" satu fasal (src/kitab_baca.js): Safinatun Najah, Al-Jazariyah, dan Tuhfatul Athfal. Teks kitab, terjemah,
// pengantar, rincian satu per satu, yang perlu diingat, lalu masalah, video, dan artikel terkait.

import 'alat_layar.dart';
import 'berkas.dart';
import 'data.dart' show Toko;
import 'fiqih.dart';
import 'hp.dart';
import 'kajian.dart';
import 'layar_artikel.dart' show BarisArtikel;
import 'layar_fiqih.dart' show BarisSoal, labelFiqih, wadahFiqih;
import 'layar_kitab.dart';
import 'layar_tajwid.dart' show LayarBabTajwid;
import 'layar_baca_kitab.dart' show aturBaca, bukaKitab;
import 'layar_video.dart' show RakVideo;
import 'maktabah.dart';
import 'material.dart';
import 'quran.dart' show WarnaQuran;

class LayarFasalKitab extends StatefulWidget {
  const LayarFasalKitab({super.key, required this.k, required this.n, this.bait = 0, this.sampai = 0});
  final String k;
  final int n;

  /// Bait yang dituju: langsung digulir ke sana dan ditandai.
  final int bait, sampai;
  @override
  State<LayarFasalKitab> createState() => _LayarFasalKitabState();
}

class _LayarFasalKitabState extends State<LayarFasalKitab> {
  Map? d;
  late int n = widget.n;
  final gulir = ScrollController();
  final _kunciBait = GlobalKey();
  bool _sudahKeBait = false;

  bool _dituju(Map x) => n == widget.n && widget.bait > 0 && (x['no'] as num) >= widget.bait && (x['no'] as num) <= (widget.sampai > 0 ? widget.sampai : widget.bait);

  void _keBait() {
    if (_sudahKeBait || widget.bait <= 0) return;
    _sudahKeBait = true;
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_kunciBait.currentContext case final c?) Scrollable.ensureVisible(c, alignment: .15);
    });
  }

  @override
  void dispose() {
    gulir.dispose();
    super.dispose();
  }

  List<Map> get fasal => [for (final x in d?['fasal'] as List? ?? const []) x as Map];

  Future<void> _muat() async {
    await Maktabah.muat();
    d = await Berkas.json<Map>('hp/fasal-${widget.k}');
    // rujukan tambahan: kalau belum bisa dimuat, penjelasannya tetap terbaca
    for (final f in [Fiqih.muat, () => Toko.i.siapkan(const ['video', 'artikel'])]) {
      try {
        await f();
      } catch (e) {
        debugPrint('rujukan fasal: $e');
      }
    }
  }

  String _label(Map f) => '${f['lbl']}'.isNotEmpty ? '${f['lbl']}' : f['n'] == 0 ? 'Pembukaan' : '${d!['satuan']} ${f['n']}';

  void _pindah(int ke) {
    _tandai();
    setState(() => n = ke);
    if (gulir.hasClients) gulir.jumpTo(0);
  }

  void _tandai() {
    final ku = 'mq:kb-baca:${widget.k}';
    Hp.tulis(ku, {...Hp.peta(ku), '$n': DateTime.now().millisecondsSinceEpoch});
    if (AturKitab.targetBelajar(widget.k) > 0) AturKitab.tandaiDibaca(widget.k, n, true);
  }

  @override
  Widget build(BuildContext context) => KerangkaKitab(
        judul: 'Penjelasan lengkap',
        pemuat: _muat,
        sudah: () => d != null,
        aksi: [IconButton(tooltip: 'Pengaturan baca', onPressed: () => aturBaca(context), icon: const Icon(Icons.text_fields))],
        isi: (context, w) {
          final l = fasal, i = l.indexWhere((x) => x['n'] == n);
          if (i < 0) return Padding(padding: const EdgeInsets.all(20), child: Text('Fasal ini sedang disusun.', style: TextStyle(color: w.redup)));
          _keBait();
          // semua bait digambar sekaligus supaya bait yang dituju bisa langsung digulir; satu fasal paling banyak belasan kotak
          return SingleChildScrollView(
            key: ValueKey('fasal-$n'),
            controller: gulir,
            padding: EdgeInsets.fromLTRB(14, 8, 14, 24 + MediaQuery.paddingOf(context).bottom),
            child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: _isi(context, w, l, i)),
          );
        },
      );

  List<Widget> _isi(BuildContext context, WarnaQuran w, List<Map> l, int i) {
    final f = l[i], uk = AturKitab.ukuran / 100, m = Maktabah.cari(widget.k);
    List<List> daftar(String k) => [for (final x in f[k] as List) x as List];
    Widget ar(Object? t, {double besar = 24, TextAlign rata = TextAlign.start, Color? warna}) =>
        Text('$t', textDirection: TextDirection.rtl, textAlign: rata, textScaler: TextScaler.noScaling, style: TextStyle(fontFamily: AturKitab.fontArab, fontSize: besar * uk, height: 1.9, color: warna ?? w.tinta));
    Widget teks(Object? t) => Text('$t', style: TextStyle(fontSize: 15, height: 1.6, color: w.tinta));
    Widget kotak(String judul, List<Widget> anak, {IconData? ikon, Color? alas, Key? kunci, bool dituju = false}) => Container(
          key: kunci,
          margin: const EdgeInsets.only(bottom: 12),
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(color: alas ?? w.isi, borderRadius: BorderRadius.circular(16), border: dituju ? Border.all(color: const Color(0xFFF2C14E), width: 2.5) : Border.all(color: w.garis)),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            Row(children: [
              if (ikon != null) ...[Icon(ikon, size: 18, color: w.sorot), const SizedBox(width: 8)],
              Expanded(child: Text(judul, style: TextStyle(fontSize: 14.5, height: 1.35, fontWeight: FontWeight.w700, color: w.sorot))),
            ]),
            const SizedBox(height: 8),
            ...anak,
          ]),
        );
    Widget tujuan(String t, String sub, VoidCallback f) => wadahFiqih(w, [ListTile(title: Text(t, style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: w.tinta)), subtitle: Text(sub, style: TextStyle(fontSize: 13, color: w.redup)), trailing: Icon(Icons.chevron_right, color: w.redup), onTap: f)]);
    final pola = '${f['v']}'.isEmpty ? null : RegExp('${f['v']}', caseSensitive: false);
    final video = pola == null ? const <Video>[] : VideoIslami.semua.where((v) => pola.hasMatch(v.judul)).take(6).toList(), artikel = pola == null ? const <Artikel>[] : ArtikelIslami.semua.where((a) => pola.hasMatch(a.judul)).take(3).toList();
    final masalah = [for (final x in f['m'] as List) if (Fiqih.cari('$x') case final s?) s], syarah = Maktabah.isi(widget.k)?.where((h) => h.n == n).firstOrNull?.kait;
    return [
      Text([_label(f), if ('${f['bag']}' != _label(f)) f['bag']].join(' · '), style: TextStyle(fontSize: 13.5, color: w.redup)),
      const SizedBox(height: 4),
      Text('${f['j']}', style: TextStyle(fontSize: 21, height: 1.3, fontWeight: FontWeight.w700, color: w.tinta)),
      if ('${f['bab']}'.isNotEmpty) ar(f['bab'], besar: 22, warna: w.sorot),
      const SizedBox(height: 12),
      if ((f['p'] as List).isNotEmpty)
        kotak('Teks kitab dan terjemahan', ikon: Icons.menu_book_outlined, [
          for (final x in daftar('p')) ...[ar(x[0]), if ('${x[1]}'.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 4, bottom: 12), child: teks(x[1]))],
        ]),
      for (final x in daftar('jelas')) kotak('${x[0]}', [teks(x[1])]),
      for (final x in f['bait'] as List)
        kotak('Bait ${(x as Map)['no']}', kunci: _dituju(x) && x['no'] == widget.bait ? _kunciBait : null, dituju: _dituju(x), [
          ar((x['a'] as List)[0], rata: TextAlign.center),
          ar((x['a'] as List)[1], rata: TextAlign.center),
          const SizedBox(height: 6),
          Text.rich(TextSpan(children: [const TextSpan(text: 'Artinya: ', style: TextStyle(fontWeight: FontWeight.w700)), TextSpan(text: '${x['t']}')]), style: TextStyle(fontSize: 15, height: 1.6, color: w.tinta)),
          if ('${x['j']}'.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 8), child: teks(x['j'])),
        ]),
      if ('${f['tj']}'.isNotEmpty) tujuan('Pelajari lebih lengkap di Pelajaran Tajwid', 'Penjelasan bergambar, contoh ayat, dan latihan', () => buka<void>(context, LayarBabTajwid(id: '${f['tj']}'))),
      if ((f['poin'] as List).isNotEmpty)
        kotak('Penjelasan satu per satu', ikon: Icons.format_list_numbered, [
          for (final (x, p) in daftar('poin').indexed)
            Padding(
              padding: const EdgeInsets.only(bottom: 14),
              child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                CircleAvatar(radius: 14, backgroundColor: WarnaQuran.hijau, child: Text('${x + 1}', textScaler: TextScaler.noScaling, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: Colors.white))),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                    Text('${p[1]}', style: TextStyle(fontSize: 15.5, height: 1.4, fontWeight: FontWeight.w700, color: w.tinta)),
                    if ('${p[0]}'.isNotEmpty) ar(p[0], besar: 21, warna: w.sorot),
                    if (p.length > 2 && '${p[2]}'.isNotEmpty) teks(p[2]),
                  ]),
                ),
              ]),
            ),
        ]),
      if ((f['ingat'] as List).isNotEmpty)
        kotak('Perlu diingat', ikon: Icons.lightbulb_outline, alas: WarnaQuran.emas.withValues(alpha: .13), [
          for (final t in f['ingat'] as List) Padding(padding: const EdgeInsets.only(bottom: 8), child: teks('•  $t')),
        ]),
      if (syarah != null) tujuan('Baca syarahnya: Kasyifatus Saja', 'Teks Arab berharakat dan terjemah per paragraf', () => bukaKitab(context, syarah.k, n: syarah.n, terbuka: [syarah.n])),
      if (masalah.isNotEmpty) ...[labelFiqih('Masalah terkait', w), wadahFiqih(w, [for (final s in masalah) BarisSoal(s, w: w)])],
      if (video.isNotEmpty) ...[labelFiqih('Video kajian terkait', w), RakVideo(video, tinta: w.tinta, redup: w.redup)],
      if (artikel.isNotEmpty) ...[labelFiqih('Artikel terkait', w), for (final a in artikel) BarisArtikel(a)],
      const SizedBox(height: 16),
      Row(children: [
        if (i > 0) Expanded(child: OutlinedButton(key: const Key('fasal-lalu'), onPressed: () => _pindah((l[i - 1]['n'] as num).toInt()), child: Text('Sebelumnya\n${l[i - 1]['j']}', textAlign: TextAlign.center, maxLines: 3, overflow: TextOverflow.ellipsis))),
        if (i > 0) const SizedBox(width: 10),
        Expanded(
          child: i + 1 < l.length
              ? FilledButton.tonal(key: const Key('fasal-lanjut'), onPressed: () => _pindah((l[i + 1]['n'] as num).toInt()), child: Text('Berikutnya\n${l[i + 1]['j']}', textAlign: TextAlign.center, maxLines: 3, overflow: TextOverflow.ellipsis))
              : FilledButton.tonal(
                  onPressed: () {
                    _tandai();
                    Navigator.pop(context);
                  },
                  child: const Text('Selesai, kembali ke kitab')),
        ),
      ]),
      const SizedBox(height: 14),
      Text('${d!['catatan']}'.isNotEmpty ? '${d!['catatan']}' : 'Terjemah dan penjelasan disusun dengan bantuan AI dari kitab ${m?.judul ?? ''} dan syarahnya, bukan fatwa. Bila ragu dalam amalan, tanyakan ustadz.', style: TextStyle(fontSize: 12.5, height: 1.5, color: w.redup)),
    ];
  }
}
