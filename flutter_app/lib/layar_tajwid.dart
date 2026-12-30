// Tajwid & Iqra: jalur belajar 15 bab, pelajaran seperti buku, peta hukum, Iqra, dan latihan dengan ayat asli.
import 'dart:async';
import 'dart:math' as math;

import 'geser.dart';
import 'alat_layar.dart';
import 'bagian.dart';
import 'belajar_tajwid.dart';
import 'data.dart';
import 'fiqih.dart';
import 'gambar_tajwid.dart';
import 'kajian.dart';
import 'layar_baca_kitab.dart';
import 'layar_belajar_kitab.dart';
import 'layar_fiqih.dart';
import 'layar_kitab.dart';
import 'layar_pdf.dart' show RakBukuPdf;
import 'layar_tajwid_buku.dart';
import 'layar_tajwid_latih.dart';
import 'layar_tajwid_panduan.dart';
import 'layar_video.dart' show RakVideo;
import 'layar_quran.dart' show TabMengambang;
import 'maktabah.dart';
import 'material.dart';
import 'quran.dart';
import 'suara_kecil.dart';
import 'tanya.dart';
import 'tema.dart' show gerak;

class KerangkaTajwid extends StatelessWidget {
  const KerangkaTajwid({super.key, required this.judul, required this.isi, this.aksi = const [], this.bawah, this.pemuat, this.sudah, this.sub});
  final String judul;
  final String? sub;
  final List<Widget> aksi;
  final Widget Function(BuildContext, WarnaQuran) isi;
  final Widget? Function(BuildContext, WarnaQuran)? bawah;
  final Future<void> Function()? pemuat;
  final bool Function()? sudah;
  @override
  Widget build(BuildContext context) => KerangkaFiqih(sub: sub, judul: judul, pemuat: pemuat ?? Tajwid.muat, sudah: sudah ?? () => Tajwid.siap, aksi: aksi, isi: isi, bawah: bawah);
}

/// Membuka kitab nazham tepat di baitnya.
Future<void> bukaBait(BuildContext context, int bait, [String k = 'jazariyah']) async {
  try {
    final hal = await Maktabah.buka(k);
    if (!context.mounted) return;
    for (final h in hal) {
      final j = h.blok.indexWhere((b) => b.nomor == bait);
      if (j >= 0) return bukaKitab(context, k, n: h.n, blok: j, terbuka: [h.n]);
    }
    bukaKitab(context, k);
  } catch (e) {
    debugPrint('$e');
    if (context.mounted) pesan(context, 'Kitab belum bisa dibuka. Sambungkan internet lalu coba lagi.');
  }
}

/// Satu ayat dengan bagian hukumnya diberi latar kuning.
class AyatSorot extends StatelessWidget {
  const AyatSorot(this.c, {super.key, required this.w, this.besar = 25, this.dari = 0, this.sampai});
  final ContohAyat c;
  final WarnaQuran w;
  final double besar;
  final int dari;
  final int? sampai;

  static List<InlineSpan> kata(String t, Iterable<(int, int, int)> sorot, WarnaQuran w) {
    final l = <InlineSpan>[], urut = sorot.toList()..sort((a, b) => a.$2 - b.$2);
    var i = 0;
    for (final (_, a, b) in urut) {
      if (a > i) l.add(TextSpan(text: t.substring(i, a)));
      l.add(TextSpan(text: t.substring(math.max(i, a), math.min(b, t.length)), style: const TextStyle(backgroundColor: Color(0xFFFFE27A), color: Color(0xFF16181D))));
      i = b;
    }
    if (i < t.length) l.add(TextSpan(text: t.substring(i)));
    return l;
  }

  @override
  Widget build(BuildContext context) {
    final g = Quran.kelompok(c.s, c.a), z = math.min(sampai ?? g.length - 1, g.length - 1);
    return Text.rich(
      TextSpan(children: [for (var i = dari; i <= z; i++) ...[...kata(g[i], c.sorot.where((x) => x.$1 == i), w), if (i < z) const TextSpan(text: ' ')]]),
      textDirection: TextDirection.rtl,
      textAlign: TextAlign.center,
      textScaler: TextScaler.noScaling,
      style: gayaArab.copyWith(fontSize: besar * AturKitab.ukuran / 100, height: 2.05, color: w.tinta),
    );
  }
}

Widget kotakTajwid(WarnaQuran w, List<Widget> anak, {String judul = '', Color? warna, Color? nada}) => Padding(
      padding: const EdgeInsets.only(top: 12),
      child: Material(
        color: warna ?? w.isi,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16), side: warna == null ? BorderSide(color: w.garis) : BorderSide.none),
        clipBehavior: Clip.antiAlias,
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            if (judul.isNotEmpty) Padding(padding: const EdgeInsets.only(bottom: 6), child: Text(judul, style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700, color: nada ?? w.sorot))),
            ...anak,
          ]),
        ),
      ),
    );

Widget butirTajwid(String t, WarnaQuran w, {int no = 0}) => Padding(
      padding: const EdgeInsets.only(bottom: 6),
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        SizedBox(width: 24, child: no > 0 ? Text('$no.', style: TextStyle(fontSize: 15, height: 1.6, fontWeight: FontWeight.w700, color: w.sorot)) : Padding(padding: const EdgeInsets.only(top: 9, right: 12), child: Container(width: 6, height: 6, decoration: const BoxDecoration(color: WarnaQuran.emas, shape: BoxShape.circle)))),
        Expanded(child: Text(t, style: TextStyle(fontSize: 15, height: 1.6, color: w.tinta))),
      ]),
    );

void bukaBab(BuildContext context, String id, [int? materi]) => buka(context, LayarBabTajwid(id: id, materi: materi));
void bukaHukum(BuildContext context, String hukum) {
  if (Tajwid.materiDari(hukum) case (final b, final i)) bukaBab(context, b.id, i);
}

// ---------- utama ----------
class LayarTajwid extends StatefulWidget {
  const LayarTajwid({super.key, this.tab});
  final int? tab;
  @override
  State<LayarTajwid> createState() => _LayarTajwidState();
}

class _LayarTajwidState extends State<LayarTajwid> {
  static int _tab = 0;
  late int tab = widget.tab ?? (Data.aktif == null && _tab == 2 ? 0 : _tab); // Iqra hanya untuk akun pondok, sama dengan web
  String q = '', seg = 'bab', topik = '';
  Timer? _jeda;

  @override
  void initState() {
    super.initState();
    MajuTajwid.kabar.addListener(_kabar);
    Toko.i.siapkan(const ['video']).catchError((Object e) => debugPrint('video: $e'));
  }

  void _kabar() {
    if (mounted && MajuTajwid.kabar.value.isNotEmpty) {
      pesan(context, MajuTajwid.kabar.value);
      MajuTajwid.kabar.value = '';
    }
  }

  @override
  void dispose() {
    _jeda?.cancel();
    MajuTajwid.kabar.removeListener(_kabar);
    SuaraKecil.henti();
    super.dispose();
  }

  void _ke(int i) => setState(() => _tab = tab = i);

  @override
  Widget build(BuildContext context) => ListenableBuilder(
        listenable: Listenable.merge([MajuTajwid.berubah, Toko.i]),
        builder: (context, _) => KerangkaTajwid(
          judul: [Data.aktif == null ? 'Tajwid' : 'Tajwid & Iqra', 'Pelajaran', 'Buku Iqra', 'Latihan'][tab],
          sub: ['Mengikuti Muqaddimah Al-Jazariyah', if (Tajwid.siap) '${Tajwid.bab.length} bab, ${Tajwid.bab.fold(0, (a, b) => a + b.materi.length)} materi' else '', 'Materi tiap jilid dan cara mengajarnya', 'Dengan ayat asli, tanpa batas waktu'][tab],
          pemuat: () async {
            await Tajwid.muat();
            // tanya jawab tajwid memakai bank soal Fiqih; pelajarannya tetap bisa dibuka lebih dulu
            unawaited(Future.wait([Fiqih.muat(), Tanya.muat()]).then((_) => mounted ? setState(() {}) : null).catchError((Object e) => debugPrint('tanya: $e')));
          },
          isi: (context, w) {
            final urut = [0, 1, if (Data.aktif != null) 2, 3];
            return GeserTab(ke: urut.indexOf(tab), banyak: urut.length, pindah: (i) => _ke(urut[i]), child: switch (tab) { 1 => _pelajaran(w), 2 => _iqra(w), 3 => _latihan(w), _ => _beranda(w) });
          },
          bawah: (context, w) => TabMengambang(
            w: w,
            aktif: '$tab',
            utama: 'tanya',
            isi: [('0', 'home', 'Beranda'), ('1', 'bookopen', 'Pelajaran'), ('tanya', 'chat', 'Tanya'), if (Data.aktif != null) ('2', 'book', 'Iqra'), ('3', 'target', 'Latihan')],
            pilih: (k) => k == 'tanya' ? buka<void>(context, const LayarTanyaKitab()) : _ke(int.parse(k)),
          ),
        ),
      );

  // ---------- beranda ----------
  Widget _hero(WarnaQuran w) {
    final p = MajuTajwid.persen, l = MajuTajwid.berikut, total = Tajwid.bab.fold(0, (a, b) => a + b.materi.length);
    final judul = l == null ? 'Ulangi dari bab mana saja' : l.$2 < 0 ? 'Latihan bab ${l.$1.judul}' : l.$1.materi[l.$2].judul;
    Widget angka(String a, String b) => Expanded(
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 8),
            decoration: BoxDecoration(color: const Color(0x1FFFFFFF), borderRadius: BorderRadius.circular(12)),
            child: Column(children: [Text(b, textAlign: TextAlign.center, style: const TextStyle(fontSize: 11.5, height: 1.4, color: Colors.white)), Text(a, style: const TextStyle(fontSize: 15, height: 1.4, fontWeight: FontWeight.w800, color: Colors.white))]),
          ),
        );
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(gradient: const LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [Color(0xFF0E6B58), Color(0xFF13896F)]), borderRadius: BorderRadius.circular(20), boxShadow: const [BoxShadow(color: Color(0x2E0E6B58), blurRadius: 18, offset: Offset(0, 6))]),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Row(children: [
          SizedBox(
            width: 58,
            height: 58,
            child: Stack(fit: StackFit.expand, children: [
              TweenAnimationBuilder<double>(tween: Tween(begin: 0, end: p), duration: gerak(context, 700), curve: Curves.easeOutCubic, builder: (_, v, __) => CircularProgressIndicator(value: v, strokeWidth: 6, strokeCap: StrokeCap.round, backgroundColor: const Color(0x33FFFFFF), color: const Color(0xFFF7D78C))),
              Center(child: Text('${(p * 100).round()}%', textScaler: TextScaler.noScaling, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: Colors.white))),
            ]),
          ),
          const SizedBox(width: 16),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(p == 0 ? 'Mulai dari sini' : l == null ? 'Semua bab selesai' : 'Lanjutkan belajar', style: const TextStyle(fontSize: 13, color: Color(0xFFE3F2E9))),
              Text(judul, style: const TextStyle(fontSize: 18, height: 1.3, fontWeight: FontWeight.w700, color: Colors.white)),
              if (l != null) Text('Bab ${l.$1.no}, ${l.$1.judul}', style: const TextStyle(fontSize: 13.5, height: 1.4, color: Color(0xFFE3F2E9))),
            ]),
          ),
        ]),
        const SizedBox(height: 14),
        FilledButton(
          key: const Key('mulai-tajwid'),
          style: FilledButton.styleFrom(backgroundColor: Colors.white, foregroundColor: const Color(0xFF0B5C4B), minimumSize: const Size.fromHeight(46), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14))),
          onPressed: () => l == null ? _ke(1) : l.$2 < 0 ? buka(context, LayarUjiTajwid(bab: l.$1.id)) : bukaBab(context, l.$1.id, l.$2),
          child: Row(mainAxisSize: MainAxisSize.min, children: [Flexible(child: Text(p == 0 ? 'Mulai belajar' : 'Lanjutkan', style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w800))), const SizedBox(width: 6), const Icon(Icons.chevron_right, size: 18)]),
        ),
        const SizedBox(height: 12),
        Row(spacing: 8, children: [angka('${MajuTajwid.dibaca}/$total', 'Materi'), angka('${Tajwid.bab.where((b) => MajuTajwid.lulus(b.id)).length}/${Tajwid.bab.length}', 'Bab lulus'), angka('${MajuTajwid.poin.runtun} hari', 'Berturut-turut')]),
      ]),
    );
  }

  List<Widget> _hasil(WarnaQuran w) {
    final vs = Tajwid.kataCari(q), materi = Tajwid.cariMateri(q), penuh = [for (final x in materi) if (x.c == vs.length) x];
    final bank = !Fiqih.siap || !Tanya.siap ? const <SoalFiqih>[] : [for (final x in Tanya.cari(q, maks: 40, ketik: true)) if (Tanya.dekat(x)) if (Fiqih.cari(x.id) case final s? when s.bab == 'tajwid') s].take(5).toList();
    final peta = [for (final p in Tajwid.peta) if (Tajwid.cocok(vs, '${p.judul} ${p.tanya} ${p.kel.expand((k) => k.$2).map((x) => Tajwid.label[x] ?? x).join(' ')}')) p].take(3).toList();
    final tema = [for (final t in Tajwid.tema) if ((t.ar.isNotEmpty && t.ar.contains(q.trim())) || Tajwid.cocok(vs, '${t.judul} ${t.ket}')) t].take(5).toList();
    final video = [for (final v in VideoIslami.semua) if (v.kategori == 'tajwid' && Tajwid.cocok(vs, v.judul)) v].take(6).toList();
    final l = (penuh.isNotEmpty ? penuh : materi).take(6).toList();
    return [
      if (bank.isNotEmpty) ...[labelFiqih('Sudah ada jawabannya', w), wadahFiqih(w, [for (final s in bank) BarisSoal(s, w: w, cuplik: true)])],
      if (l.isNotEmpty) ...[labelFiqih('Pelajaran', w), wadahFiqih(w, [for (final x in l) _baris(w, x.b.materi[x.i].judul, 'Bab ${x.b.no}, ${x.b.judul}', x.b.materi[x.i].ar, () => bukaBab(context, x.b.id, x.i))])],
      if (peta.isNotEmpty) ...[labelFiqih('Peta hukum bergambar', w), wadahFiqih(w, [for (final p in peta) _baris(w, p.judul, '${p.kel.fold(0, (a, k) => a + k.$2.length)} hukum', p.awal.join(' '), () => buka(context, LayarPetaTajwid(id: p.id)))])],
      if (tema.isNotEmpty) ...[labelFiqih("Huruf, topik, dan jilid Iqro'", w), DaftarTema(tema, w: w)],
      if (video.isNotEmpty) ...[labelFiqih('Video terkait', w), RakVideo(video, tinta: w.tinta, redup: w.redup)],
      if (bank.isEmpty && l.isEmpty && peta.isEmpty && tema.isEmpty && video.isEmpty) Padding(padding: const EdgeInsets.symmetric(vertical: 20, horizontal: 4), child: Text('Tidak ada materi yang cocok dengan "${q.trim()}". Ketuk tombol kirim agar dicarikan jawabannya di semua kitab.', style: TextStyle(height: 1.5, color: w.redup))),
    ];
  }

  Widget _baris(WarnaQuran w, String a, String b, String ar, VoidCallback f, {Widget? kiri, Key? kunci}) => ListTile(
        key: kunci,
        leading: kiri,
        title: Text(a, style: TextStyle(fontSize: 15.5, height: 1.3, fontWeight: FontWeight.w700, color: w.tinta)),
        subtitle: b.isEmpty ? null : Text(b, style: TextStyle(fontSize: 13, height: 1.4, color: w.redup)),
        trailing: ar.isEmpty ? Icon(Icons.chevron_right, color: w.redup) : ConstrainedBox(constraints: const BoxConstraints(maxWidth: 142), child: Text(ar, maxLines: 1, overflow: TextOverflow.ellipsis, textDirection: TextDirection.rtl, textScaler: TextScaler.noScaling, style: TextStyle(fontFamily: 'Naskh', fontSize: 23, height: 1.5, color: w.arab))),
        onTap: f,
      );

  Widget _beranda(WarnaQuran w) {
    final cari = q.trim().length > 1, video = VideoIslami.tajwid(RegExp('.'), 8);
    final alat = <(IconData, String, String, VoidCallback, Color)>[
      (Icons.layers_outlined, 'Peta hukum', 'Bagan tiap hukum bacaan', () => buka(context, const LayarPetaTajwid()), const Color(0xFF0E7C66)),
      (Icons.track_changes, 'Latihan', 'Soal dengan ayat asli', () => _ke(3), const Color(0xFFC2553F)),
      (Icons.menu_book_outlined, 'Warna di mushaf', 'Arti tiap warna tajwid', () => buka(context, const LayarPanduanTajwid()), const Color(0xFF3E7CB1)),
      (Icons.auto_stories_outlined, 'Kitab tajwid', 'Tuhfatul Athfal & Al-Jazariyah', () => _keBagian(_kunciKitab), const Color(0xFF8A5A1E)),
      (Icons.play_circle_outline, 'Video guru', 'Praktik dari ustadz tajwid', () => _keBagian(_kunciVideo), const Color(0xFF8A5CC2)),
      (Icons.chat_bubble_outline, 'Tanya', 'Jawaban dari kitab', () => buka(context, const LayarTanyaKitab()), const Color(0xFF2F8F86)),
    ];
    return ListView(key: const PageStorageKey('tj-beranda'), controller: _gulir, padding: EdgeInsets.fromLTRB(12, 14, 12, _bawah), children: [
      if (!cari) ...[_hero(w), labelFiqih('Cari atau tanyakan', w)],
      KotakTanya(key: ValueKey(topik), w: w, contoh: 'Misalnya: kapan nun sukun dibaca dengung?', kirim: (t) => buka(context, LayarTanyaKitab(awal: t)), ketik: (v) {
        _jeda?.cancel();
        _jeda = Timer(const Duration(milliseconds: 180), () => mounted ? setState(() => q = v) : null);
      }),
      const SizedBox(height: 8),
      SizedBox(
        height: 48,
        child: ListView(scrollDirection: Axis.horizontal, clipBehavior: Clip.none, children: [
          for (final (t, k) in Tajwid.topik)
            Padding(padding: const EdgeInsets.only(right: 6), child: ChoiceChip(shape: const StadiumBorder(), showCheckmark: false, label: Text(t), selected: topik == k && q == k, onSelected: (on) => setState(() => q = topik = on ? k : ''))),
        ]),
      ),
      if (cari) ..._hasil(w) else ...[
        labelFiqih('Alat belajar', w),
        _alat(w, alat),
        labelFiqih('Jalur belajar', w, sub: '${Tajwid.bab.length} bab, urut Muqaddimah Al-Jazariyah'),
        for (final (ti, (j, ids)) in Tajwid.kelompokBab.indexed) ...[
          Padding(padding: const EdgeInsets.fromLTRB(4, 10, 4, 8), child: Text('Tahap ${ti + 1}: $j', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: w.redup))),
          Wrap(spacing: 10, runSpacing: 12, children: [for (final id in ids) _bulatBab(Tajwid.babDari(id)!, w)]),
        ],
        labelFiqih('Peta hukum: nun sukun & tanwin', w),
        BaganHukum(peta: Tajwid.peta.first, w: w, ringkas: true),
        TautanLanjut(w: w, ketuk: () => buka(context, const LayarPetaTajwid()), teks: 'Semua peta hukum (${Tajwid.peta.length})'),
        if (Fiqih.siap) ...[
          labelFiqih('Sudah ada jawabannya', w),
          wadahFiqih(w, [for (final s in Fiqih.harian(Data.sekarang(), tajwid: true)) BarisSoal(s, w: w)]),
          TautanLanjut(w: w, ketuk: () => buka(context, const LayarTopikFiqih(id: 'tajwid')), teks: 'Semua ${Fiqih.soalTopik('tajwid').length} pertanyaan tajwid'),
        ],
        labelFiqih('Tempat keluar huruf', w),
        PetaMakhraj(w: w, bukaHuruf: (id) => buka(context, LayarTemaTajwid(id: id))),
        if (video.isNotEmpty) ...[KeyedSubtree(key: _kunciVideo, child: labelFiqih('Video dari guru tajwid', w)), RakVideo(video, tinta: w.tinta, redup: w.redup)],
        KeyedSubtree(key: _kunciKitab, child: labelFiqih('Kitab dan buku bacaan', w)),
        for (final (k, t) in const [('tuhfah', '61 bait untuk pemula, dengan terjemah dan penjelasan'), ('jazariyah', '109 bait dengan terjemah dan penjelasan')])
          if (Maktabah.cari(k) case final m?) Padding(padding: const EdgeInsets.only(bottom: 8), child: wadahFiqih(w, [BarisKitab(m, w: w, sub: t)])),
        AjakBelajar(hanya: const ['jazariyah', 'tuhfah']),
        RakBacaan(menu: 'tajwid', w: w),
      ],
      Padding(padding: const EdgeInsets.fromLTRB(4, 18, 4, 0), child: Text('Pelafalan huruf tetap dipelajari langsung dari guru (talaqqi). Contoh bacaan memakai suara qari.', style: TextStyle(fontSize: 12.5, height: 1.5, color: w.redup))),
    ]);
  }

  final _kunciKitab = GlobalKey(), _kunciVideo = GlobalKey(), _gulir = ScrollController();
  double get _bawah => 24 + MediaQuery.paddingOf(context).bottom + (MediaQuery.paddingOf(context).bottom < 60 ? 74 : 0);

  /// Bagian yang jauh di bawah belum terbentuk, jadi digulir bertahap sampai ditemukan.
  Future<void> _keBagian(GlobalKey k) async {
    for (var i = 0; i < 40 && mounted && k.currentContext == null && _gulir.position.extentAfter > 0; i++) {
      _gulir.jumpTo((_gulir.offset + 700).clamp(0, _gulir.position.maxScrollExtent));
      await WidgetsBinding.instance.endOfFrame;
    }
    final c = k.currentContext;
    if (c != null && c.mounted) await Scrollable.ensureVisible(c, alignment: .06, duration: gerak(c, 250));
  }

  Widget _alat(WarnaQuran w, List<(IconData, String, String, VoidCallback, Color)> l) => LayoutBuilder(builder: (context, b) {
        final kolom = MediaQuery.textScalerOf(context).scale(14) > 18 ? 2 : 3;
        return Column(children: [
          for (var i = 0; i < l.length; i += kolom)
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: IntrinsicHeight(
                child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, spacing: 8, children: [
                  for (final (ik, a, t, f, warna) in l.skip(i).take(kolom))
                    Expanded(
                      child: Material(
                        color: w.isi,
                        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16), side: BorderSide(color: w.garis)),
                        clipBehavior: Clip.antiAlias,
                        child: InkWell(
                          onTap: f,
                          child: Padding(
                            padding: const EdgeInsets.fromLTRB(11, 13, 9, 13),
                            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                              Container(width: 38, height: 38, decoration: BoxDecoration(color: warna.withValues(alpha: w.gelap ? .3 : .14), borderRadius: BorderRadius.circular(12)), child: Icon(ik, size: 20, color: w.gelap ? Color.lerp(warna, Colors.white, .55) : warna)),
                              const SizedBox(height: 8),
                              Text(a, style: TextStyle(fontSize: 14, height: 1.25, fontWeight: FontWeight.w700, color: w.tinta)),
                              const SizedBox(height: 4),
                              Text(t, style: TextStyle(fontSize: 12, height: 1.3, color: w.redup)),
                            ]),
                          ),
                        ),
                      ),
                    ),
                ]),
              ),
            ),
        ]);
      });

  Widget _bulatBab(BabTajwid b, WarnaQuran w) {
    final s = MajuTajwid.status(b), kini = MajuTajwid.berikut?.$1.id == b.id, isi = s.selesai ? b.warna : b.warna.withValues(alpha: s.dibaca > 0 ? .28 : .12);
    return Semantics(
      button: true,
      label: 'Bab ${b.no}, ${b.judul}${s.selesai ? ', selesai' : ''}',
      child: ExcludeSemantics(
        child: InkWell(
          key: Key('bab-${b.id}'),
          borderRadius: BorderRadius.circular(16),
          onTap: () => bukaBab(context, b.id),
          child: SizedBox(
            width: 102,
            child: Column(children: [
              Container(
                width: 50,
                height: 50,
                alignment: Alignment.center,
                decoration: BoxDecoration(color: isi, shape: BoxShape.circle, border: Border.all(color: kini ? WarnaQuran.emas : b.warna.withValues(alpha: .5), width: kini ? 3 : 1)),
                child: s.selesai ? const Icon(Icons.check, color: Colors.white) : Text('${b.no}', textScaler: TextScaler.noScaling, style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700, color: w.tinta)),
              ),
              const SizedBox(height: 5),
              Text(b.judul, textAlign: TextAlign.center, maxLines: 3, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 12.5, height: 1.3, color: w.tinta)),
            ]),
          ),
        ),
      ),
    );
  }

  // ---------- pelajaran ----------
  Widget _pelajaran(WarnaQuran w) => Column(children: [
        const SizedBox(height: 14),
        SizedBox(
          height: 48,
          child: ListView(scrollDirection: Axis.horizontal, padding: const EdgeInsets.symmetric(horizontal: 12), children: [
            for (final (k, t) in const [('bab', 'Bab pelajaran'), ('huruf', 'Huruf'), ('makhraj', 'Makhraj'), ('hukum', 'Hukum'), ('dasar', 'Dasar'), ('buku', 'Buku')])
              Padding(padding: const EdgeInsets.only(right: 8), child: ChoiceChip(key: Key('seg-$k'), showCheckmark: false, label: Text(t), selected: seg == k, onSelected: (_) => setState(() => seg = k))),
          ]),
        ),
        Expanded(
          child: ListView(key: ValueKey('tj-$seg'), padding: EdgeInsets.fromLTRB(12, 0, 12, _bawah), children: [
            if (seg == 'bab') ...[
              for (final (j, ids) in Tajwid.kelompokBab) ...[
                labelFiqih(j, w),
                wadahFiqih(w, [
                  for (final b in ids.map((x) => Tajwid.babDari(x)!))
                    if (MajuTajwid.status(b) case final s) _baris(w, '${b.no}. ${b.judul}', s.selesai ? 'Selesai' : s.dibaca > 0 ? '${s.dibaca} dari ${s.n} materi dibaca' : '${s.n} materi', b.ar, () => bukaBab(context, b.id), kunci: Key('daftar-${b.id}')),
                ]),
              ],
            ] else if (seg == 'huruf') ...[
              _hitung(w, 'huruf', 'huruf'),
              Directionality(
                textDirection: TextDirection.rtl,
                child: GridView.extent(maxCrossAxisExtent: 82, mainAxisExtent: 60 + MediaQuery.textScalerOf(context).scale(22), shrinkWrap: true, physics: const NeverScrollableScrollPhysics(), mainAxisSpacing: 8, crossAxisSpacing: 8, children: [
                  for (final h in Tajwid.huruf)
                    Material(
                      color: Tajwid.warnaMakhraj[h.makhraj]!.withValues(alpha: .16),
                      borderRadius: BorderRadius.circular(14),
                      clipBehavior: Clip.antiAlias,
                      child: InkWell(
                        key: Key(h.id),
                        onTap: () => buka(context, LayarTemaTajwid(id: h.id)),
                        child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                          SizedBox(height: 44, child: Center(child: Text(h.ar, textScaler: TextScaler.noScaling, style: gayaArab.copyWith(fontSize: 26, height: 1.2, color: w.tinta)))),
                          Text(h.nama.split(' (').first, maxLines: 1, style: TextStyle(fontSize: 12.5, height: 1.2, color: MajuTajwid.temaDipelajari(h.id) ? w.sorot : w.redup)),
                        ]),
                      ),
                    ),
                ]),
              ),
              const SizedBox(height: 14),
              Wrap(spacing: 14, runSpacing: 8, children: [for (final e in Tajwid.makhraj.entries) Row(mainAxisSize: MainAxisSize.min, children: [Container(width: 11, height: 11, decoration: BoxDecoration(color: Tajwid.warnaMakhraj[e.key], shape: BoxShape.circle)), const SizedBox(width: 6), Flexible(child: Text(e.value.$1, style: TextStyle(fontSize: 13, color: w.tinta)))])]),
            ] else if (seg == 'buku') ...[
              RakBacaan(menu: 'tajwid', w: w),
              for (final k in const ['tuhfah', 'jazariyah']) if (Maktabah.cari(k) case final m?) Padding(padding: const EdgeInsets.only(top: 10), child: wadahFiqih(w, [BarisKitab(m, w: w)])),
              RakBukuPdf(menu: 'tajwid', w: w),
              Padding(padding: const EdgeInsets.fromLTRB(4, 16, 4, 0), child: Text('Bacaan disusun dengan bantuan AI dari buku yang dipakai pondok, tersimpan di HP dan bisa dibaca tanpa internet.', style: TextStyle(fontSize: 12.5, height: 1.5, color: w.redup))),
            ] else ...[
              _hitung(w, seg, seg == 'makhraj' ? 'makhraj' : 'topik'),
              DaftarTema([for (final t in Tajwid.tema) if (t.grup == seg) t], w: w),
            ],
          ]),
        ),
      ]);

  Widget _hitung(WarnaQuran w, String grup, String satuan) {
    final l = [for (final t in Tajwid.tema) if (t.grup == grup) t], n = l.where((t) => MajuTajwid.temaDipelajari(t.id)).length;
    return Padding(padding: const EdgeInsets.fromLTRB(4, 10, 4, 10), child: Text(n == 0 ? '${l.length} $satuan' : '$n dari ${l.length} $satuan sudah dipelajari', style: TextStyle(fontSize: 13.5, color: w.redup)));
  }

  // ---------- iqra ----------
  Widget _iqra(WarnaQuran w) {
    List<TemaTajwid> grup(String g) => [for (final t in Tajwid.tema) if (t.grup == g) t];
    return ListView(key: const PageStorageKey('tj-iqra'), padding: EdgeInsets.fromLTRB(12, 0, 12, _bawah), children: [
      if (MajuTajwid.terakhir('iqra') != null) Padding(padding: const EdgeInsets.only(top: 10), child: LanjutBacaan(menu: 'iqra', w: w)),
      labelFiqih('Materi tiap jilid', w),
      DaftarTema(grup('jilid'), w: w),
      labelFiqih('Cara mengajar', w),
      DaftarTema(grup('iqra'), w: w),
      labelFiqih('Buku panduan mengajar', w),
      RakBacaan(menu: 'iqra', w: w, lanjut: false),
      RakBukuPdf(menu: 'iqra', w: w),
      labelFiqih("Hukum tajwid yang dikenalkan di Iqro'", w),
      DaftarTema([for (final x in Tajwid.kaitIqra) Tajwid.temaDari(x)!], w: w),
      Padding(padding: const EdgeInsets.fromLTRB(4, 16, 4, 0), child: Text("Bacaan disusun dengan bantuan AI dari buku panduan yang dipakai pondok. Halaman latihan Iqro' tetap memakai buku cetaknya.", style: TextStyle(fontSize: 12.5, height: 1.5, color: w.redup))),
    ]);
  }

  // ---------- latihan ----------
  Widget _latihan(WarnaQuran w) {
    String nilai(String k) => switch (MajuTajwid.skor(k)) { final s? => '\nNilai terbaik ${s.best} dari ${s.n}', _ => '' };
    final p = MajuTajwid.poin, total = Tajwid.bab.fold(0, (a, b) => a + b.materi.length);
    return ListView(key: const PageStorageKey('tj-latih'), padding: EdgeInsets.fromLTRB(12, 0, 12, _bawah), children: [
      labelFiqih('Hukum bacaan di ayat', w, sub: 'Dengan ayat asli, tanpa batas waktu'),
      wadahFiqih(w, [
        for (final (k, a, b, ar) in const [('buru', 'Cari Hukum di Ayat', 'Ketuk kata di ayat yang dibaca dengan hukum tertentu.', 'أَيْنَ'), ('sortir', 'Kelompokkan Hukum', "Bedakan hukum yang mirip: nun, mim, alif lam, qalqalah, ra', dan mad.", 'حُكْم'), ('harakat', 'Berapa Harakat?', 'Tentukan panjang bacaan mad: 2, 4 sampai 5, atau 6.', 'مَدّ')])
          _baris(w, a, '$b${nilai(k)}', ar, () => buka(context, LayarMainTajwid(jenis: k)), kunci: Key('main-$k')),
        _baris(w, 'Kuis Hukum Bacaan', 'Hukum apa bagian ayat yang ditandai? Semua jenis hukum.${nilai('hukum')}', 'سُؤَال', () => buka(context, const LayarUjiTajwid()), kunci: const Key('main-hukum')),
      ]),
      labelFiqih('Mengenal huruf', w),
      wadahFiqih(w, [
        _baris(w, 'Tebak Makhraj', 'Dari mana huruf yang tampil keluar? Lima pilihan makhraj.${nilai('makhraj')}', 'مَخْرَج', () => buka(context, const LayarUjiTajwid(huruf: 'makhraj')), kunci: const Key('main-makhraj')),
        _baris(w, 'Kenali Huruf', 'Pilih nama huruf hijaiyah yang tampil. Cocok untuk jilid 1.${nilai('huruf')}', 'أ ب ت', () => buka(context, const LayarUjiTajwid(huruf: 'huruf')), kunci: const Key('main-huruf')),
      ]),
      labelFiqih('Kemajuan saya', w),
      kotakTajwid(w, [
        for (final (a, b) in [('Materi dibaca', '${MajuTajwid.dibaca} dari $total'), ('Latihan bab lulus', '${Tajwid.bab.where((b) => MajuTajwid.lulus(b.id)).length} dari ${Tajwid.bab.length}'), ('Belajar berturut-turut', '${p.runtun} hari'), ('Tingkat', '${p.tingkat}, ${p.poin} poin')])
          Padding(padding: const EdgeInsets.symmetric(vertical: 4), child: Row(children: [Expanded(child: Text(a, style: TextStyle(fontSize: 14.5, color: w.redup))), const SizedBox(width: 10), Flexible(child: Text(b, textAlign: TextAlign.end, style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700, color: w.tinta)))])),
        const SizedBox(height: 6),
        LinearProgressIndicator(value: p.sisa / MajuTajwid.poinTingkat, minHeight: 7, borderRadius: BorderRadius.circular(4), color: WarnaQuran.emas, backgroundColor: w.garis, semanticsLabel: '${MajuTajwid.poinTingkat - p.sisa} poin lagi ke tingkat berikutnya'),
      ]),
      kotakTajwid(w, judul: MajuTajwid.tercapai ? 'Target hari ini tercapai' : 'Target hari ini', [
        for (final (k, t, n) in MajuTajwid.target) _cek(w, t, '${math.min(n, MajuTajwid.hitung(k))} dari $n', MajuTajwid.hitung(k) >= n),
      ]),
      kotakTajwid(w, judul: 'Lencana', [for (final (a, b, ok) in MajuTajwid.lencana) _cek(w, a, b, ok, bawah: true)]),
      Padding(padding: const EdgeInsets.fromLTRB(4, 12, 4, 0), child: Text('Kemajuan tersimpan di HP ini saja.', style: TextStyle(fontSize: 12.5, color: w.redup))),
    ]);
  }

  Widget _cek(WarnaQuran w, String a, String b, bool ok, {bool bawah = false}) => Padding(
        padding: const EdgeInsets.symmetric(vertical: 6),
        child: Row(children: [
          Icon(ok ? Icons.check_circle : Icons.circle_outlined, size: 22, color: ok ? const Color(0xFF2E9B6E) : w.redup, semanticLabel: ok ? 'Sudah' : 'Belum'),
          const SizedBox(width: 12),
          Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(a, style: TextStyle(fontSize: 14.5, fontWeight: bawah ? FontWeight.w600 : FontWeight.w400, color: w.tinta)), if (bawah) Text(b, style: TextStyle(fontSize: 13, color: w.redup))])),
          if (!bawah) Text(b, style: TextStyle(fontSize: 13, color: w.redup)),
        ]),
      );
}

/// Daftar topik: judul, keterangan, dan nama Arab atau nomor jilid.
class DaftarTema extends StatelessWidget {
  const DaftarTema(this.l, {super.key, required this.w});
  final List<TemaTajwid> l;
  final WarnaQuran w;
  @override
  Widget build(BuildContext context) => wadahFiqih(w, [
        for (final t in l)
          ListTile(
            key: Key('tema-${t.id}'),
            title: Text(t.judul, style: TextStyle(fontSize: 15.5, fontWeight: FontWeight.w600, color: w.tinta)),
            subtitle: Text('${t.ket}${MajuTajwid.temaDipelajari(t.id) ? '\nSudah dipelajari' : ''}', style: TextStyle(fontSize: 13, height: 1.45, color: w.redup)),
            trailing: t.ar.isEmpty && t.grup != 'jilid' ? Icon(Icons.chevron_right, color: w.redup) : Text(t.ar.isNotEmpty ? t.ar : '١٢٣٤٥٦'[int.parse(t.id.substring(1)) - 1], textScaler: TextScaler.noScaling, style: TextStyle(fontFamily: 'Naskh', fontSize: 23, height: 1.4, color: w.sorot)),
            onTap: () => buka(context, LayarTemaTajwid(id: t.id)),
          ),
      ]);
}

// ---------- peta hukum ----------
class BaganHukum extends StatelessWidget {
  const BaganHukum({super.key, required this.peta, required this.w, this.ringkas = false});
  final PetaHukum peta;
  final WarnaQuran w;
  final bool ringkas;

  Widget _cabang(BuildContext context, String id) {
    final (b, i) = Tajwid.materiDari(id)!;
    final m = b.materi[i], k = Tajwid.warnaHukum[id] ?? '', c = k.isEmpty ? w.sorot : w.tajwid(k), ct = (Tajwid.contoh[m.contoh.isEmpty ? id : m.contoh] ?? const []).firstOrNull;
    return Padding(
      padding: const EdgeInsets.only(left: 16, top: 10),
      child: Material(
        color: w.isi,
        borderRadius: BorderRadius.circular(16),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          key: Key('hukum-$id'),
          onTap: () => bukaBab(context, b.id, i),
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              Row(children: [
                Container(width: 12, height: 12, decoration: BoxDecoration(color: c, shape: BoxShape.circle)),
                const SizedBox(width: 9),
                Expanded(child: Text(Tajwid.label[id] ?? m.judul, style: TextStyle(fontSize: 15.5, fontWeight: FontWeight.w700, color: w.tinta))),
                Icon(Icons.chevron_right, color: w.redup),
              ]),
              if (m.huruf.isNotEmpty)
                Padding(padding: const EdgeInsets.only(top: 6), child: Text(m.huruf.join('  '), textDirection: TextDirection.rtl, textScaler: TextScaler.noScaling, style: gayaArab.copyWith(fontSize: 21, height: 1.7, color: c)))
              else if (peta.sisa[id] case final s?)
                Padding(padding: const EdgeInsets.only(top: 6), child: Text(s, style: TextStyle(fontSize: 14, color: c))),
              const SizedBox(height: 4),
              Text(m.intiPendek, style: TextStyle(fontSize: 14, height: 1.5, color: w.tinta)),
              if (m.ketukan.isNotEmpty || k.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 5), child: Text([if (m.ketukan.isNotEmpty) '${m.ketukan.replaceAll('–', ' sampai ')} harakat', if (k.isNotEmpty) 'warna ${Tajwid.namaWarna[k]} di mushaf'].join(', '), style: TextStyle(fontSize: 13, color: w.redup))),
              if (!ringkas && ct != null) ...[
                const SizedBox(height: 6),
                AyatSorot(ct, w: w, besar: 23),
                Align(alignment: Alignment.centerLeft, child: TextButton.icon(onPressed: () => putarContohAyat(context, ct.s, ct.a), icon: const Icon(Icons.volume_up_outlined, size: 19), label: Text(qs(ct.s, ct.a)))),
              ],
            ]),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(color: WarnaQuran.hijau.withValues(alpha: .14), borderRadius: BorderRadius.circular(16)),
          child: Column(children: [
            Text(peta.awal.join('   '), textAlign: TextAlign.center, textDirection: TextDirection.rtl, textScaler: TextScaler.noScaling, style: gayaArab.copyWith(fontSize: 28, height: 1.7, color: w.tinta)),
            Text(peta.tanya, textAlign: TextAlign.center, style: TextStyle(fontSize: 14.5, height: 1.45, color: w.tinta)),
          ]),
        ),
        for (final (j, ids) in peta.kel) ...[
          if (j.isNotEmpty) Padding(padding: const EdgeInsets.fromLTRB(4, 14, 4, 0), child: Text(j, style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700, color: w.sorot))),
          DecoratedBox(
            decoration: BoxDecoration(border: Border(left: BorderSide(color: w.garis, width: 2))),
            child: Column(children: [for (final id in ids) if (Tajwid.materiDari(id) != null) _cabang(context, id)]),
          ),
        ],
      ]);
}

class LayarPetaTajwid extends StatefulWidget {
  const LayarPetaTajwid({super.key, this.id = 'nun'});
  final String id;
  @override
  State<LayarPetaTajwid> createState() => _LayarPetaTajwidState();
}

class _LayarPetaTajwidState extends State<LayarPetaTajwid> {
  late String id = widget.id;
  @override
  Widget build(BuildContext context) => KerangkaTajwid(
        judul: 'Peta Hukum Tajwid',
        isi: (context, w) {
          final p = Tajwid.petaDari(id) ?? Tajwid.peta.first, b = Tajwid.babDari(p.bab)!, video = VideoIslami.tajwid(p.video);
          return Column(children: [
            SizedBox(height: 50, child: ListView(scrollDirection: Axis.horizontal, padding: const EdgeInsets.symmetric(horizontal: 14), children: [for (final x in Tajwid.peta) Padding(padding: const EdgeInsets.only(right: 8), child: ChoiceChip(key: Key('peta-${x.id}'), showCheckmark: false, label: Text(x.judul), selected: x.id == p.id, onSelected: (_) => setState(() => id = x.id)))])),
            Expanded(
              child: ListView(key: ValueKey(p.id), padding: EdgeInsets.fromLTRB(14, 4, 14, 28 + MediaQuery.paddingOf(context).bottom), children: [
                Text(p.ar, textAlign: TextAlign.center, textDirection: TextDirection.rtl, textScaler: TextScaler.noScaling, style: gayaArab.copyWith(fontSize: 24, height: 1.8, color: w.sorot)),
                BaganHukum(peta: p, w: w),
                const SizedBox(height: 16),
                FilledButton(onPressed: () => bukaBab(context, b.id), child: Text('Pelajaran lengkap: Bab ${b.no}. ${b.judul}', textAlign: TextAlign.center)),
                if (video.isNotEmpty) ...[labelFiqih('Video terkait', w), RakVideo(video, tinta: w.tinta, redup: w.redup)],
                Padding(padding: const EdgeInsets.only(top: 14), child: Text('Warna mengikuti warna tajwid di mushaf aplikasi. Cara membaca tetap dipelajari langsung dari guru (talaqqi).', style: TextStyle(fontSize: 12.5, height: 1.5, color: w.redup))),
              ]),
            ),
          ]);
        },
      );
}

// ---------- satu bab ----------
class LayarBabTajwid extends StatefulWidget {
  const LayarBabTajwid({super.key, required this.id, this.materi});
  final String id;
  final int? materi;
  @override
  State<LayarBabTajwid> createState() => _LayarBabTajwidState();
}

class _LayarBabTajwidState extends State<LayarBabTajwid> {
  final gulir = ScrollController();
  final kunci = <GlobalKey>[];
  int kini = -1;
  Timer? _jeda;

  @override
  void initState() {
    super.initState();
    gulir.addListener(_cek);
  }

  @override
  void dispose() {
    _jeda?.cancel();
    gulir.dispose();
    SuaraKecil.henti();
    super.dispose();
  }

  double? _atas(int i) {
    final b = i < kunci.length ? kunci[i].currentContext?.findRenderObject() : null;
    return b is RenderBox && b.attached && b.hasSize ? b.localToGlobal(Offset.zero).dy : null;
  }

  /// Subbab yang sedang dibaca, dan tanda "sudah dipelajari" setelah akhirnya terlihat.
  void _cek() {
    final tinggi = MediaQuery.sizeOf(context).height, b = Tajwid.babDari(widget.id);
    if (b == null) return;
    var k = -1;
    for (var i = 0; i < b.materi.length; i++) {
      final a = _atas(i);
      if (a == null) continue;
      if (a < tinggi * .45) k = i;
      final z = kunci[i].currentContext!.size!.height + a;
      if (z < tinggi - 60 && !MajuTajwid.sudah(b, b.materi[i])) MajuTajwid.tandaiMateri(b, b.materi[i]);
    }
    if (k != kini) setState(() => kini = k);
  }

  void _ke(int i) {
    final c = i < kunci.length ? kunci[i].currentContext : null;
    if (c != null) Scrollable.ensureVisible(c, duration: gerak(context, 320), curve: Curves.easeOutCubic, alignment: .02);
  }

  Future<void> _muat() async {
    await Tajwid.muat();
    unawaited(Fiqih.muat().then((_) => mounted ? setState(() {}) : null).catchError((Object e) => debugPrint('$e')));
    if (widget.materi case final i?) WidgetsBinding.instance.addPostFrameCallback((_) => _jeda = Timer(const Duration(milliseconds: 40), () => mounted ? _ke(i) : null));
  }

  @override
  Widget build(BuildContext context) => KerangkaTajwid(
        judul: Tajwid.babDari(widget.id)?.judul ?? 'Pelajaran',
        pemuat: _muat,
        isi: (context, w) {
          final b = Tajwid.babDari(widget.id);
          if (b == null) return const Center(child: Keadaan('Bab tidak ditemukan.'));
          while (kunci.length < b.materi.length) {
            kunci.add(GlobalKey());
          }
          final p = Tajwid.peta.where((x) => x.bab == b.id).firstOrNull, r = MajuTajwid.nilaiBab(b.id), video = switch (Tajwid.videoBab[b.id]) { final re? => VideoIslami.tajwid(re), _ => const <Video>[] };
          final tanya = [for (final (id, x) in Tajwid.tanyaBab) if (x == b.id) if (Fiqih.cari(id) case final s?) s];
          Widget antar(int no, String t) => no < 1 || no > Tajwid.bab.length ? const SizedBox.shrink() : TextButton(onPressed: () => Navigator.of(context).pushReplacement(MaterialPageRoute<void>(builder: (_) => LayarBabTajwid(id: Tajwid.bab[no - 1].id))), child: Text('$t\n${Tajwid.bab[no - 1].judul}', textAlign: TextAlign.center));
          // satu bab dibangun utuh supaya bisa melompat ke subbab mana pun
          return SingleChildScrollView(
            controller: gulir,
            padding: EdgeInsets.fromLTRB(16, 4, 16, 28 + ruangBawah(context)),
            child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              Text(b.ar, textAlign: TextAlign.center, textDirection: TextDirection.rtl, textScaler: TextScaler.noScaling, style: gayaArab.copyWith(fontSize: 28, height: 1.9, color: w.sorot)),
              Text('Bab ${b.no}. ${b.ket}', textAlign: TextAlign.center, style: TextStyle(fontSize: 14.5, height: 1.5, color: w.redup)),
              if (b.diKitab)
                TextButton(
                  onPressed: () => bukaBait(context, b.materi.map((m) => m.noBait).nonNulls.firstOrNull ?? int.tryParse(RegExp(r'\d+').firstMatch(b.bait)?[0] ?? '') ?? 1),
                  child: Text('Dalilnya di Muqaddimah Al-Jazariyah, ${b.bait.replaceAll('–', ' sampai ')}', textAlign: TextAlign.center),
                ),
              if (Tajwid.tuhfah[b.id] case (_, final a, final z)) TextButton(onPressed: () => bukaBait(context, a, 'tuhfah'), child: Text('Untuk pemula: Tuhfatul Athfal, bait $a${z > a ? ' sampai $z' : ''}', textAlign: TextAlign.center)),
              kotakTajwid(w, judul: 'Isi bab', [
                for (final (i, m) in b.materi.indexed)
                  InkWell(
                    key: Key('isi-materi-$i'),
                    onTap: () => _ke(i),
                    child: Padding(padding: const EdgeInsets.symmetric(vertical: 9), child: Row(children: [SizedBox(width: 46, child: Text('${b.no}.${i + 1}', style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700, color: w.sorot))), Expanded(child: Text(m.judul, style: TextStyle(fontSize: 15, color: w.tinta))), if (MajuTajwid.sudah(b, m)) const Icon(Icons.check, size: 19, color: Color(0xFF2E9B6E), semanticLabel: 'Sudah dibaca')])),
                  ),
              ]),
              if (p != null) ...[labelFiqih('Gambaran bab ini', w), BaganHukum(peta: p, w: w, ringkas: true), TextButton(onPressed: () => buka(context, LayarPetaTajwid(id: p.id)), child: const Text('Buka peta dengan contoh ayat'))],
              for (final (i, m) in b.materi.indexed) SubbabTajwid(key: kunci[i], b: b, i: i, m: m, w: w),
              if (b.materi.length > 1) kotakTajwid(w, judul: 'Rangkuman Bab ${b.no}', [for (final m in b.materi) Padding(padding: const EdgeInsets.only(bottom: 9), child: Text.rich(TextSpan(children: [TextSpan(text: '${m.judul}. ', style: const TextStyle(fontWeight: FontWeight.w700)), TextSpan(text: m.intiPendek)]), style: TextStyle(fontSize: 14.5, height: 1.55, color: w.tinta)))]),
              if (video.isNotEmpty) ...[labelFiqih('Video praktik', w), RakVideo(video, tinta: w.tinta, redup: w.redup)],
              if (tanya.isNotEmpty) ...[labelFiqih('Tanya jawab bab ini', w), wadahFiqih(w, [for (final s in tanya) BarisSoal(s, w: w)])],
              const SizedBox(height: 18),
              FilledButton(key: const Key('latihan-bab'), style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(52)), onPressed: () => buka(context, LayarUjiTajwid(bab: b.id)), child: Text('Latihan Bab ${b.no}')),
              Padding(padding: const EdgeInsets.only(top: 6), child: Text(r == null ? 'Kerjakan soal-soal untuk menguji pemahaman bab ini.' : 'Nilai terbaik ${r.best} dari ${r.n}${MajuTajwid.lulus(b.id) ? ', lulus' : '. Lulus bila benar 70%'}', textAlign: TextAlign.center, style: TextStyle(fontSize: 13.5, color: w.redup))),
              const SizedBox(height: 14),
              Row(children: [Expanded(child: antar(b.no - 1, 'Sebelumnya')), Expanded(child: antar(b.no + 1, 'Berikutnya'))]),
            ]),
          );
        },
        bawah: (context, w) {
          final b = Tajwid.babDari(widget.id);
          if (b == null || b.materi.length < 2 || kini < 0) return null;
          return Material(
            color: w.kepala,
            child: SafeArea(
              top: false,
              child: Column(mainAxisSize: MainAxisSize.min, children: [
                LinearProgressIndicator(value: (kini + 1) / b.materi.length, minHeight: 3, color: b.warna, backgroundColor: w.garis),
                Row(children: [
                  IconButton(tooltip: 'Subbab sebelumnya', onPressed: kini == 0 ? null : () => _ke(kini - 1), icon: const Icon(Icons.chevron_left)),
                  Expanded(child: Column(children: [Text('${b.no}.${kini + 1} dari ${b.materi.length}', style: TextStyle(fontSize: 12.5, color: w.redup)), Text(b.materi[kini].judul, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w600, color: w.tinta))])),
                  IconButton(tooltip: 'Subbab berikutnya', onPressed: kini == b.materi.length - 1 ? null : () => _ke(kini + 1), icon: const Icon(Icons.chevron_right)),
                ]),
              ]),
            ),
          );
        },
      );
}

class SubbabTajwid extends StatefulWidget {
  const SubbabTajwid({super.key, required this.b, required this.i, required this.m, required this.w});
  final BabTajwid b;
  final int i;
  final MateriTajwid m;
  final WarnaQuran w;
  @override
  State<SubbabTajwid> createState() => _SubbabTajwidState();
}

class _SubbabTajwidState extends State<SubbabTajwid> {
  bool coba = false;
  int k = 0;
  String latih = '';

  @override
  Widget build(BuildContext context) {
    final b = widget.b, m = widget.m, w = widget.w, g = Tajwid.gambar['${b.id}/${m.id}'], contoh = Tajwid.contoh[m.contoh] ?? const <ContohAyat>[], bank = (Tajwid.soal[m.contoh] ?? const <ContohAyat>[]).take(6).toList();
    final tampil = contoh.isEmpty ? const <ContohAyat>[] : {for (var j = 0; j < 3; j++) contoh[(k * 3 + j) % contoh.length]}.toList();
    final video = switch (Tajwid.videoMateri[m.id]) { final re? => VideoIslami.tajwid(re, 4), _ => const <Video>[] };
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      const SizedBox(height: 26),
      Text('${b.no}.${widget.i + 1}  ${m.judul}', style: TextStyle(fontSize: 19, height: 1.3, fontWeight: FontWeight.w700, color: w.tinta)),
      if (m.ar.isNotEmpty) Text(m.ar, textDirection: TextDirection.rtl, textScaler: TextScaler.noScaling, style: gayaArab.copyWith(fontSize: 23, height: 1.9, color: w.sorot)),
      kotakTajwid(w, warna: WarnaQuran.hijau.withValues(alpha: .13), [
        if (m.bahasa.isNotEmpty) Padding(padding: const EdgeInsets.only(bottom: 8), child: Text.rich(TextSpan(children: [const TextSpan(text: 'Bahasa: ', style: TextStyle(fontWeight: FontWeight.w700)), TextSpan(text: m.bahasa)]), style: TextStyle(fontSize: 15.5, height: 1.65, color: w.tinta))),
        Text.rich(TextSpan(children: [if (m.bahasa.isNotEmpty) const TextSpan(text: 'Istilah: ', style: TextStyle(fontWeight: FontWeight.w700)), TextSpan(text: m.inti)]), style: TextStyle(fontSize: 15.5, height: 1.65, color: w.tinta)),
      ]),
      if (g != null) kotakTajwid(w, [PosisiMulut(titik: g.titik, bibir: g.bibir, cat: g.cat, w: w, judul: m.gerak == 'peta' ? 'Gambar letak makhraj' : 'Posisi mulut & lidah')]) else if (m.gerak == 'peta') kotakTajwid(w, [Center(child: SizedBox(width: 250, height: 270, child: PenampangKepala(aktif: m.makhraj, label: 'Letak makhraj'))), Text(kreditPenampang, style: TextStyle(fontSize: 11.5, color: w.redup))]),
      if (m.rumus.length == 3) kotakTajwid(w, [Wrap(alignment: WrapAlignment.center, crossAxisAlignment: WrapCrossAlignment.center, spacing: 12, runSpacing: 6, children: [_ar(m.rumus[0], w), Text('+', style: TextStyle(fontSize: 18, color: w.redup)), _ar(m.rumus[1], w), Text('dibaca', style: TextStyle(color: w.redup)), Text(m.rumus[2], style: gayaArab.copyWith(fontSize: 22, fontWeight: FontWeight.w700, color: w.sorot))])]),
      if (m.gerak == 'pantul') kotakTajwid(w, [_Pantul(w: w)]),
      if (m.gerak == 'dengung') kotakTajwid(w, [_Dengung(w: w)]),
      if (m.ketukan.isNotEmpty) kotakTajwid(w, [Ketukan(m.ketukan, w: w)]),
      if (m.huruf.isNotEmpty)
        kotakTajwid(w, judul: 'Hurufnya (${m.huruf.length})', [
          Directionality(
            textDirection: TextDirection.rtl,
            child: Wrap(spacing: 8, runSpacing: 8, children: [
              for (final h in m.huruf)
                if (Tajwid.hurufDari(h) case final x)
                  Material(
                    color: (Tajwid.warnaMakhraj[x?.makhraj] ?? w.redup).withValues(alpha: .18),
                    borderRadius: BorderRadius.circular(12),
                    child: InkWell(borderRadius: BorderRadius.circular(12), onTap: x == null ? null : () => buka(context, LayarTemaTajwid(id: x.id)), child: SizedBox(width: 46, height: 48, child: Center(child: Text(h, textScaler: TextScaler.noScaling, style: gayaArab.copyWith(fontSize: 23, height: 1.3, color: w.tinta))))),
                  ),
            ]),
          ),
        ]),
      if (m.poin.isNotEmpty) kotakTajwid(w, judul: 'Penjelasan', [for (final x in m.poin) butirTajwid(x, w)]),
      if (m.cara.isNotEmpty) kotakTajwid(w, judul: 'Cara membaca', [for (final (i, x) in m.cara.indexed) butirTajwid(x, w, no: i + 1)]),
      if (tampil.isNotEmpty)
        kotakTajwid(w, judul: "Contoh dalam Al-Qur'an", [
          for (final c in tampil) ContohAyatTajwid(c, w: w, latih: latih == '${c.s}:${c.a}', ganti: () => setState(() => latih = latih == '${c.s}:${c.a}' ? '' : '${c.s}:${c.a}')),
          if (contoh.length > 3) TextButton.icon(onPressed: () => setState(() => k++), icon: const Icon(Icons.refresh, size: 19), label: const Text('Contoh lain')),
        ]),
      if (m.awas.isNotEmpty) kotakTajwid(w, judul: 'Kesalahan yang sering terjadi', warna: const Color(0xFFD0563F).withValues(alpha: .1), nada: w.gelap ? const Color(0xFFF0A492) : const Color(0xFFB3402E), [for (final x in m.awas) butirTajwid(x, w)]),
      if (m.lihatMushaf) TextButton(onPressed: () => buka(context, const LayarPanduanTajwid()), child: const Text('Lihat tanda waqaf di mushaf')),
      const SizedBox(height: 8),
      Wrap(spacing: 8, children: [
        if (m.noBait case final n?) OutlinedButton(onPressed: () => bukaBait(context, n), child: Text('Dalil: ${m.bait.replaceAll('–', ' sampai ')}')),
        if (Tajwid.temaDari(m.tema) case final t?) OutlinedButton(onPressed: () => buka(context, LayarTemaTajwid(id: t.id)), child: const Text('Baca di buku')),
        if (bank.isNotEmpty) OutlinedButton(key: Key('coba-${m.id}'), onPressed: () => setState(() => coba = !coba), child: Text(coba ? 'Tutup latihan' : 'Latihan singkat')),
      ]),
      if (coba) LatihanSingkat(bank: bank, judul: m.judul, w: w),
      if (video.isNotEmpty) ...[labelFiqih('Belajar langsung dari guru tajwid', w), RakVideo(video, tinta: w.tinta, redup: w.redup)],
    ]);
  }

  Widget _ar(String t, WarnaQuran w) => Text(t, textDirection: TextDirection.rtl, textScaler: TextScaler.noScaling, style: gayaArab.copyWith(fontSize: 30, height: 1.6, color: w.tinta));
}

/// Titik-titik panjang bacaan yang menyala berurutan.
class Ketukan extends StatefulWidget {
  const Ketukan(this.n, {super.key, required this.w});
  final String n;
  final WarnaQuran w;
  @override
  State<Ketukan> createState() => _KetukanState();
}

class _KetukanState extends State<Ketukan> with SingleTickerProviderStateMixin {
  late final a = [for (final x in widget.n.split('–')) int.parse(x)];
  late final c = AnimationController(vsync: this, duration: Duration(milliseconds: 420 * (a.last + 2)));

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (gerak(context, 1) == Duration.zero) {
      c.value = 1;
    } else {
      c.repeat();
    }
  }

  @override
  void dispose() {
    c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Column(children: [
        AnimatedBuilder(
          animation: c,
          builder: (_, __) => Row(mainAxisAlignment: MainAxisAlignment.center, children: [
            for (var i = 0; i < a.last; i++)
              Container(width: 24, height: 24, margin: const EdgeInsets.symmetric(horizontal: 4), decoration: BoxDecoration(shape: BoxShape.circle, color: c.value * (a.last + 2) > i ? (i < a.first ? WarnaQuran.hijau : WarnaQuran.emas) : widget.w.garis)),
          ]),
        ),
        const SizedBox(height: 8),
        Text('Panjangnya ${widget.n.replaceAll('–', ' sampai ')} harakat', style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w600, color: widget.w.tinta)),
      ]);
}

class _Pantul extends StatefulWidget {
  const _Pantul({required this.w});
  final WarnaQuran w;
  @override
  State<_Pantul> createState() => _PantulState();
}

class _PantulState extends State<_Pantul> with SingleTickerProviderStateMixin {
  late final c = AnimationController(vsync: this, duration: const Duration(milliseconds: 1300));
  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (gerak(context, 1) != Duration.zero) c.repeat();
  }

  @override
  void dispose() {
    c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Column(children: [
        AnimatedBuilder(animation: c, builder: (_, x) => Transform.translate(offset: Offset(0, -16 * math.max(0, math.sin(c.value * math.pi * 2)) * (1 - c.value)), child: x), child: Text('قْ', textScaler: TextScaler.noScaling, style: gayaArab.copyWith(fontSize: 40, height: 1.6, color: widget.w.sorot))),
        Text('Suaranya memantul', style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w600, color: widget.w.tinta)),
      ]);
}

class _Dengung extends StatefulWidget {
  const _Dengung({required this.w});
  final WarnaQuran w;
  @override
  State<_Dengung> createState() => _DengungState();
}

class _DengungState extends State<_Dengung> with SingleTickerProviderStateMixin {
  late final c = AnimationController(vsync: this, duration: const Duration(milliseconds: 1400));
  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (gerak(context, 1) != Duration.zero) c.repeat();
  }

  @override
  void dispose() {
    c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Column(children: [
        SizedBox(height: 44, width: 220, child: CustomPaint(painter: _Ombak(c, const Color(0xFF8A5CC2)))),
        const SizedBox(height: 6),
        Text('Dengung dari hidung', style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w600, color: widget.w.tinta)),
      ]);
}

class _Ombak extends CustomPainter {
  _Ombak(this.a, this.warna) : super(repaint: a);
  final Animation<double> a;
  final Color warna;
  @override
  void paint(Canvas c, Size s) {
    final p = Path();
    for (var x = 0.0; x <= s.width; x += 3) {
      final y = s.height / 2 + math.sin((x / 50 - a.value) * math.pi * 2) * s.height * .34;
      x == 0 ? p.moveTo(x, y) : p.lineTo(x, y);
    }
    c.drawPath(
        p,
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 3.5
          ..strokeCap = StrokeCap.round
          ..color = warna);
  }

  @override
  bool shouldRepaint(_Ombak l) => l.warna != warna;
}

/// Satu contoh ayat: dengarkan qari, lalu praktik merekam suara sendiri.
class ContohAyatTajwid extends StatelessWidget {
  const ContohAyatTajwid(this.c, {super.key, required this.w, required this.latih, required this.ganti});
  final ContohAyat c;
  final WarnaQuran w;
  final bool latih;
  final VoidCallback ganti;
  @override
  Widget build(BuildContext context) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        AyatSorot(c, w: w),
        Wrap(alignment: WrapAlignment.center, crossAxisAlignment: WrapCrossAlignment.center, spacing: 4, children: [
          Text(qs(c.s, c.a), style: TextStyle(fontSize: 13, color: w.redup)),
          TextButton.icon(onPressed: () => putarContohAyat(context, c.s, c.a), icon: const Icon(Icons.volume_up_outlined, size: 19), label: const Text('Dengarkan')),
          TextButton.icon(onPressed: ganti, icon: const Icon(Icons.mic_none, size: 19), label: Text(latih ? 'Tutup' : 'Praktik')),
        ]),
        if (latih) LatihRekam(s: c.s, a: c.a, w: w),
        Divider(color: w.garis),
      ]);
}
