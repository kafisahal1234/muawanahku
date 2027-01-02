// Membaca Al-Qur'an per halaman (mushaf, geser) atau baris per ayat dengan terjemah dan catatan kaki Kemenag.
import 'package:flutter/services.dart';

import 'alat_layar.dart';
import 'bagian.dart';
import 'layar_quran.dart';
import 'layar_suara.dart';
import 'layar_tafsir.dart';
import 'layar_tajwid_panduan.dart';
import 'kembali.dart';
import 'material.dart';
import 'mushaf.dart';
import 'murottal.dart';
import 'quran.dart';
import 'quran_meta.dart';
import 'tema.dart';

/// Kepala layar baca: posisi (ketuk untuk pergi ke surah, juz, atau halaman lain), ukuran huruf, ganti tampilan, lainnya.
class KepalaBaca extends StatelessWidget {
  const KepalaBaca({super.key, required this.w, required this.kecil, required this.besar, required this.pergi, required this.ukuran, required this.ikonLain, required this.labelLain, required this.lain});
  final WarnaQuran w;
  final String kecil, besar, labelLain;
  final VoidCallback pergi, ukuran, lain;
  final IconData ikonLain;

  @override
  Widget build(BuildContext context) => Container(
        constraints: const BoxConstraints(minHeight: 58),
        decoration: BoxDecoration(border: Border(bottom: BorderSide(color: w.garis))),
        child: Row(children: [
          const TombolKembali(),
          Expanded(
            child: Material(
              color: Colors.transparent,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12), side: BorderSide(color: w.garis, width: 1.4)),
              clipBehavior: Clip.antiAlias,
              child: InkWell(
                key: const Key('pergi-ke'),
                onTap: pergi,
                child: Padding(
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 5),
                  child: Row(children: [
                    Expanded(
                      child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text(kecil, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: w.redup)),
                        Text(besar, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 15.5, fontWeight: FontWeight.w700, color: w.tinta)),
                      ]),
                    ),
                    Icon(Icons.expand_more, size: 20, color: w.redup),
                  ]),
                ),
              ),
            ),
          ),
          IconButton(tooltip: 'Ukuran huruf', onPressed: ukuran, icon: const Icon(Icons.format_size)),
          IconButton(key: const Key('ganti-tampilan'), tooltip: labelLain, onPressed: lain, icon: Icon(ikonLain)),
          PopupMenuButton<int>(
            tooltip: 'Lainnya',
            onSelected: (v) => switch (v) {
              0 => AturQuran.tulis({'tema': w.gelap ? 'terang' : 'gelap'}),
              1 => AturQuran.tulis({'tajwid': !AturQuran.tajwid}),
              2 => buka(context, const LayarPanduanTajwid()),
              _ => buka(context, const LayarAturQuran()),
            },
            itemBuilder: (_) => [
              PopupMenuItem(value: 0, child: Text(w.gelap ? 'Layar terang' : 'Layar gelap')),
              CheckedPopupMenuItem(value: 1, checked: AturQuran.tajwid, child: const Text('Warna tajwid')),
              const PopupMenuItem(value: 2, child: Text('Panduan tajwid')),
              const PopupMenuItem(value: 3, child: Text("Pengaturan Al-Qur'an")),
            ],
          ),
        ]),
      );
}

/// Memilih surah dan ayat, juz, atau halaman. Hasilnya ayat tujuan dan halamannya.
Future<(Ayat, int)?> pergiKe(BuildContext context, {int surah = 1}) {
  var t = 'surah', s = surah, n = '', galat = '';
  return lembar<(Ayat, int)>(context, 'Pergi ke', (c, set) {
    final maks = t == 'surah' ? jumlahAyat(s) : t == 'juz' ? 30 : 604;
    void oke() {
      final v = int.tryParse(n.trim());
      if (n.trim().isNotEmpty && (v == null || v < 1 || v > maks)) {
        set(() => galat = 'Masukkan angka 1 - $maks');
        return;
      }
      final x = v ?? 1;
      final ayat = t == 'surah' ? (s, x) : t == 'juz' ? awalJuz[x - 1] : Quran.isiHalaman(x).first;
      Navigator.pop(c, (ayat, t == 'hal' ? x : Quran.halaman(ayat.$1, ayat.$2)));
    }

    return [
      SegmentedButton<String>(
        showSelectedIcon: false,
        segments: const [ButtonSegment(value: 'surah', label: Text('Surah')), ButtonSegment(value: 'juz', label: Text('Juz')), ButtonSegment(value: 'hal', label: Text('Halaman'))],
        selected: {t},
        onSelectionChanged: (v) => set(() {
          t = v.first;
          galat = '';
        }),
      ),
      const SizedBox(height: 14),
      if (t == 'surah')
        DropdownButtonFormField<int>(
          key: const Key('pilih-surah'),
          initialValue: s,
          isExpanded: true,
          menuMaxHeight: 420,
          decoration: const InputDecoration(labelText: 'Surah', border: OutlineInputBorder()),
          items: [for (var x = 1; x <= 114; x++) DropdownMenuItem(value: x, child: Text('$x. ${namaSurah(x)}'))],
          onChanged: (v) => set(() => s = v ?? 1),
        ),
      if (t == 'surah') const SizedBox(height: 12),
      TextField(
        key: const Key('nomor-tujuan'),
        keyboardType: TextInputType.number,
        inputFormatters: [FilteringTextInputFormatter.digitsOnly],
        onChanged: (v) => n = v,
        onSubmitted: (_) => oke(),
        decoration: InputDecoration(labelText: t == 'surah' ? 'Ayat (1 - $maks)' : t == 'juz' ? 'Juz (1 - 30)' : 'Halaman (1 - 604)', errorText: galat.isEmpty ? null : galat, border: const OutlineInputBorder()),
      ),
      const SizedBox(height: 14),
      FilledButton(key: const Key('pergi'), onPressed: oke, style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(50)), child: const Text('Pergi')),
    ];
  });
}

/// Pilihan untuk satu ayat: putar, simpan, tandai, salin, tafsir.
Future<void> aksiAyat(BuildContext context, Ayat x, {VoidCallback? lihatTerjemah}) async {
  await Quran.muat(terjemah: true).catchError((Object _) {});
  if (!context.mounted) return;
  final (s, a) = x;
  final ada = AturQuran.disimpan(s, a);
  await lembar<void>(context, 'QS. ${namaSurah(s)}: $a', (c, _) {
    Widget b(IconData i, String t, VoidCallback f, [Key? k]) => ListTile(
          key: k,
          contentPadding: EdgeInsets.zero,
          leading: Icon(i, color: WarnaQuran.tombol),
          title: Text(t, style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w600)),
          onTap: () {
            Navigator.pop(c);
            f();
          },
        );
    return [
      b(Icons.play_circle_outline, 'Putar murottal dari ayat ini', () => Murottal.putar(s, a)),
      b(ada ? Icons.bookmark_remove_outlined : Icons.bookmark_add_outlined, ada ? 'Hapus dari tersimpan' : 'Simpan ayat', () => pesan(context, AturQuran.gantiSimpan(s, a)), const Key('simpan-ayat')),
      b(Icons.check, 'Tandai terakhir dibaca', () {
        AturQuran.catat(s, a, paksa: true);
        pesan(context, 'Ditandai sebagai terakhir dibaca');
      }),
      b(Icons.copy_outlined, 'Salin ayat', () async {
        await Clipboard.setData(ClipboardData(text: '${Quran.teks(s, a)}\n\n${Quran.siapTerjemah ? '${Quran.terjemah(s, a)}\n' : ''}(QS. ${namaSurah(s)}: $a)'));
        if (context.mounted) pesan(context, 'Ayat disalin');
      }),
      b(Icons.auto_stories_outlined, 'Terjemah & tafsir ayat ini', () => buka(context, LayarTafsirAyat(s: s, a: a))),
      if (lihatTerjemah != null) b(Icons.format_list_bulleted, 'Lihat per ayat dengan terjemah', lihatTerjemah),
    ];
  });
}

// ---------- per halaman ----------
class LayarQuranHalaman extends StatefulWidget implements GeserSendiri {
  const LayarQuranHalaman({super.key, this.s = 1, this.a = 1});
  final int s, a;
  @override
  State<LayarQuranHalaman> createState() => _LayarQuranHalamanState();
}

class _LayarQuranHalamanState extends State<LayarQuranHalaman> {
  PageController? _geser;
  int hal = 0;
  bool penuh = false; // layar penuh: kepala layar dan pemutar disembunyikan

  @override
  void initState() {
    super.initState();
    Murottal.kini.addListener(_ikuti);
  }

  @override
  void dispose() {
    Murottal.kini.removeListener(_ikuti);
    _geser?.dispose();
    super.dispose();
  }

  // saat murottal berjalan, halaman ikut berpindah ke ayat yang dibaca
  void _ikuti() {
    final m = Murottal.kini.value;
    if (!mounted || !Quran.siap || _geser == null || m.s == 0 || !m.main) return;
    final h = Quran.halaman(m.s, m.a);
    if (h != hal && (ModalRoute.of(context)?.isCurrent ?? false)) _ke(h);
  }

  void _ke(int h) {
    if (_geser!.hasClients) _geser!.jumpToPage(h - 1);
    _catat(h);
  }

  void _catat(int h) {
    if (h == hal) return;
    setState(() => hal = h);
    final (s, a) = Quran.isiHalaman(h).first;
    AturQuran.catat(s, a);
  }

  void _mulai() {
    if (_geser != null) return;
    hal = Quran.halaman(widget.s, widget.a);
    _geser = PageController(initialPage: hal - 1);
    WidgetsBinding.instance.addPostFrameCallback((_) => AturQuran.catat(widget.s, widget.a));
  }

  Ayat get _awal => !Quran.siap || hal == 0 || hal == Quran.halaman(widget.s, widget.a) ? (widget.s, widget.a) : Quran.isiHalaman(hal).first;

  void _perAyat([Ayat? x]) {
    final (s, a) = x ?? _awal;
    Navigator.of(context).pushReplacement(MaterialPageRoute<void>(builder: (_) => LayarQuranAyat(s: s, a: a)));
  }

  @override
  Widget build(BuildContext context) => PopScope(
        // tombol kembali menutup layar penuh dulu
        canPop: !penuh,
        onPopInvokedWithResult: (sudah, _) {
          if (!sudah && penuh) setState(() => penuh = false);
        },
        child: KerangkaQuran(
        kepala: (context, w) => penuh ? const SizedBox(width: double.infinity) : KepalaBaca(
          w: w,
          kecil: hal == 0 ? 'Juz ${juzDari(widget.s, widget.a)}' : 'Halaman $hal, Juz ${juzDari(_awal.$1, _awal.$2)}',
          besar: namaSurah(_awal.$1),
          pergi: () async {
            if (!Quran.siap) return;
            final x = await pergiKe(context, surah: _awal.$1);
            if (x != null && mounted) _ke(x.$2);
          },
          ukuran: () => lembar<void>(context, 'Tampilan per halaman', (_, __) => const [PilihUkuran(halaman: true)]),
          ikonLain: Icons.format_list_bulleted,
          labelLain: 'Tampilan per ayat',
          lain: _perAyat,
        ),
        bawah: (context, w) => penuh ? SizedBox(height: MediaQuery.paddingOf(context).bottom) : BarMurottal(mulai: _awal, w: w),
        isi: (context, w) {
          _mulai();
          // dari kanan ke kiri seperti mushaf: halaman berikutnya ada di sebelah kiri
          return PageView.builder(
            key: const Key('halaman-mushaf'),
            controller: _geser,
            reverse: true,
            itemCount: 604,
            onPageChanged: (i) => _catat(i + 1),
            itemBuilder: (context, i) {
              void ketuk(Ayat x) => aksiAyat(context, x, lihatTerjemah: () => _perAyat(x));
              return Semantics(
                label: 'Halaman ${i + 1}',
                child: AturQuran.khusus ? HalamanKhusus(i + 1, w: w, ketuk: ketuk) : HalamanMushaf(i + 1, w: w, ketuk: ketuk, penuh: penuh, gantiPenuh: () => setState(() => penuh = !penuh)),
              );
            },
          );
        },
      ));
}

// ---------- per ayat ----------
class LayarQuranAyat extends StatefulWidget {
  const LayarQuranAyat({super.key, this.s = 1, this.a = 1});
  final int s, a;
  @override
  State<LayarQuranAyat> createState() => _LayarQuranAyatState();
}

class _LayarQuranAyatState extends State<LayarQuranAyat> {
  late int s = widget.s, jangkar = widget.a, kini = widget.a;
  var _gulir = ScrollController();
  var _tengah = GlobalKey();
  final _kunci = <int, GlobalKey>{};
  final _kotak = GlobalKey();

  @override
  void initState() {
    super.initState();
    Murottal.kini.addListener(_ikuti);
    WidgetsBinding.instance.addPostFrameCallback((_) => AturQuran.catat(s, kini));
  }

  @override
  void dispose() {
    Murottal.kini.removeListener(_ikuti);
    _gulir.dispose();
    super.dispose();
  }

  void _pergi(int s2, int a2) {
    final lama = _gulir;
    setState(() {
      s = s2;
      jangkar = kini = a2;
      _kunci.clear();
      _tengah = GlobalKey();
      _gulir = ScrollController();
    });
    WidgetsBinding.instance.addPostFrameCallback((_) => lama.dispose());
    AturQuran.catat(s2, a2);
  }

  void _ikuti() {
    final m = Murottal.kini.value;
    if (!mounted || m.s == 0 || !m.main || !(ModalRoute.of(context)?.isCurrent ?? false)) return;
    if (m.s != s) {
      _pergi(m.s, m.a);
      return;
    }
    if (m.a == kini) return;
    final k = _kunci[m.a]?.currentContext;
    if (k != null) {
      Scrollable.ensureVisible(k, alignment: .2, duration: gerak(context, 350), curve: Curves.easeOut);
      kini = m.a;
    } else {
      _pergi(m.s, m.a);
    }
  }

  /// Ayat paling atas yang terlihat dicatat sebagai posisi baca.
  bool _tandai(ScrollEndNotification _) {
    final kotak = _kotak.currentContext?.findRenderObject() as RenderBox?;
    if (kotak == null) return false;
    final atas = kotak.localToGlobal(Offset.zero).dy + kotak.size.height * .3;
    var terpilih = kini, jarak = double.infinity;
    _kunci.forEach((a, k) {
      final r = k.currentContext?.findRenderObject();
      if (r is! RenderBox || !r.attached) return;
      final y = r.localToGlobal(Offset.zero).dy;
      final d = y <= atas && y + r.size.height >= atas ? 0.0 : (y - atas).abs();
      if (d < jarak) {
        jarak = d;
        terpilih = a;
      }
    });
    if (terpilih != kini) {
      setState(() => kini = terpilih);
      AturQuran.catat(s, kini);
    }
    return false;
  }

  Widget _satu(BuildContext context, WarnaQuran w, int a) {
    final (tr, kaki) = Quran.terjemahLengkap(s, a);
    final gaya = TextStyle(fontSize: 15, height: 1.6, color: w.tinta);
    final potong = tr.split(RegExp(r'\[\[|\]\]'));
    return KeyedSubtree(
      key: _kunci[a] ??= GlobalKey(),
      child: ValueListenableBuilder(
        valueListenable: Murottal.kini,
        builder: (context, m, _) {
          final sorot = (m.main || m.muat) && !m.basmalah && m.s == s && m.a == a;
          return Container(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
            decoration: BoxDecoration(color: sorot ? w.sorotDasar : null, border: Border(bottom: BorderSide(color: w.garis), left: BorderSide(color: sorot ? w.sorot : Colors.transparent, width: 3))),
            child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              Container(
                padding: const EdgeInsets.only(left: 6),
                decoration: BoxDecoration(color: w.isi, borderRadius: BorderRadius.circular(12)),
                child: Row(children: [
                  NomorBintang(a, besar: 36, w: w),
                  const Spacer(),
                  IconButton(tooltip: 'Putar ayat $a', onPressed: () => Murottal.putar(s, a), icon: const Icon(Icons.play_arrow_rounded)),
                  IconButton(tooltip: 'Simpan ayat $a', onPressed: () => pesan(context, AturQuran.gantiSimpan(s, a)), icon: Icon(AturQuran.disimpan(s, a) ? Icons.bookmark : Icons.bookmark_outline, color: AturQuran.disimpan(s, a) ? WarnaQuran.tombol : null)),
                  IconButton(key: Key('lain-$a'), tooltip: 'Lainnya', onPressed: () => aksiAyat(context, (s, a)), icon: const Icon(Icons.more_horiz)),
                ]),
              ),
              const SizedBox(height: 10),
              TeksAyat(s, a, ukuran: AturQuran.ukuran, w: w),
              if (AturQuran.terjemah) ...[
                const SizedBox(height: 8),
                Text.rich(TextSpan(style: gaya, children: [
                  TextSpan(text: '$a. ', style: const TextStyle(fontWeight: FontWeight.w700)),
                  for (final (i, x) in potong.indexed) TextSpan(text: i.isOdd ? '$x)' : x, style: i.isOdd ? const TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: WarnaQuran.emas) : null),
                ])),
                for (final (n, t) in kaki)
                  Padding(padding: const EdgeInsets.only(top: 6), child: Text.rich(TextSpan(style: TextStyle(fontSize: 13, height: 1.5, color: w.redup), children: [TextSpan(text: '$n) ', style: const TextStyle(fontWeight: FontWeight.w700)), TextSpan(text: t)]))),
              ],
            ]),
          );
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) => KerangkaQuran(
        terjemah: true,
        kepala: (context, w) => KepalaBaca(
          w: w,
          kecil: '${Quran.siap ? 'Halaman ${Quran.halaman(s, kini)}, ' : ''}Juz ${juzDari(s, kini)}',
          besar: namaSurah(s),
          pergi: () async {
            if (!Quran.siap) return;
            final x = await pergiKe(context, surah: s);
            if (x != null && mounted) _pergi(x.$1.$1, x.$1.$2);
          },
          ukuran: () => lembar<void>(context, 'Ukuran huruf', (_, __) => const [PilihUkuran(halaman: false)]),
          ikonLain: Icons.menu_book_outlined,
          labelLain: 'Tampilan per halaman',
          lain: () => Navigator.of(context).pushReplacement(RuteLayar<void>(LayarQuranHalaman(s: s, a: kini))),
        ),
        bawah: (context, w) => BarMurottal(mulai: (s, kini), w: w),
        isi: (context, w) {
          final x = daftarSurah[s - 1];
          final atas = Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
            child: Column(children: [
              KepalaSurah(s, gelap: w.gelap),
              const SizedBox(height: 8),
              Text('${x.nama} · ${x.arti}', style: TextStyle(fontWeight: FontWeight.w600, color: w.redup)),
              if (adaBasmalah(s)) Padding(padding: const EdgeInsets.symmetric(vertical: 8), child: Text(basmalah, textDirection: TextDirection.rtl, textScaler: TextScaler.noScaling, style: TextStyle(fontFamily: 'LPMQ', fontFamilyFallback: const ['Naskh'], fontSize: AturQuran.ukuran, height: 1.8, color: w.tinta))),
            ]),
          );
          return NotificationListener<ScrollEndNotification>(
            key: _kotak,
            onNotification: _tandai,
            child: CustomScrollView(
              key: ValueKey(_tengah),
              controller: _gulir,
              center: jangkar > 1 ? _tengah : null,
              slivers: [
                if (jangkar > 1)
                  SliverList.builder(itemCount: jangkar, itemBuilder: (context, i) => i == jangkar - 1 ? atas : _satu(context, w, jangkar - 1 - i))
                else
                  SliverToBoxAdapter(child: atas),
                SliverList.builder(key: _tengah, itemCount: x.ayat - jangkar + 1, itemBuilder: (context, i) => _satu(context, w, jangkar + i)),
                SliverToBoxAdapter(
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(16, 20, 16, 32),
                    child: Row(children: [
                      if (s > 1) Expanded(child: OutlinedButton(onPressed: () => _pergi(s - 1, 1), style: OutlinedButton.styleFrom(minimumSize: const Size(0, 50)), child: Text('‹ ${namaSurah(s - 1)}', overflow: TextOverflow.ellipsis))),
                      if (s > 1 && s < 114) const SizedBox(width: 10),
                      if (s < 114) Expanded(child: FilledButton(key: const Key('surah-berikut'), onPressed: () => _pergi(s + 1, 1), style: FilledButton.styleFrom(minimumSize: const Size(0, 50)), child: Text('${namaSurah(s + 1)} ›', overflow: TextOverflow.ellipsis))),
                    ]),
                  ),
                ),
              ],
            ),
          );
        },
      );
}
