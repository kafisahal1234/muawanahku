// Layar Al-Qur'an: daftar surah, juz, riwayat, ayat tersimpan, pencarian, dan pengaturan (isi sama dengan src/quran.js).
import 'package:flutter/services.dart';
import 'package:flutter_svg/flutter_svg.dart';

import 'geser.dart';
import 'alat_layar.dart';
import 'bagian.dart';
import 'berkas.dart';
import 'layar_baca_quran.dart';
import 'layar_suara.dart';
import 'layar_tafsir.dart';
import 'layar_tajwid_panduan.dart';
import 'kembali.dart';
import 'gerak_tampil.dart';
import 'material.dart';
import 'nav_kecil.dart';
import 'gaya.dart' show atasKepala;
import 'ikon.dart' show LukisGaris;
import 'teks_utuh.dart';
import 'tema.dart' show GayaRuang, WarnaTamu, Wg, gerak, temaPil;
import 'murottal.dart';
import 'quran.dart';
import 'quran_meta.dart';

/// Kepala hijau toska Fiqih, Kitab, dan Tajwid (.tja-top di web).
class KepalaBelajar extends StatelessWidget {
  const KepalaBelajar({super.key, required this.judul, required this.gelap, this.sub, this.aksi = const [], this.gantiTema});
  final String judul;
  final String? sub;
  final List<Widget> aksi;
  final bool gelap;
  final void Function(String)? gantiTema;

  @override
  Widget build(BuildContext context) => Container(
        padding: EdgeInsets.fromLTRB(4, atasKepala(context, 9), 12, 6),
        decoration: const BoxDecoration(
          gradient: LinearGradient(begin: Alignment(-1, -1), end: Alignment(1, 1), colors: [Color(0xFF0C5A40), Color(0xFF0E6E55), Color(0xFF127A62)], stops: [0, .6, 1]),
          borderRadius: BorderRadius.vertical(bottom: Radius.circular(22)),
          boxShadow: [BoxShadow(color: Color(0x380B5E44), blurRadius: 18, offset: Offset(0, 6))],
        ),
        child: IconTheme.merge(
          data: const IconThemeData(color: Colors.white, size: 22),
          child: Row(children: [
            const TombolKembali(),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
                LayoutBuilder(builder: (context, b) {
                  // judul panjang: huruf sedikit lebih kecil dan boleh dua baris, supaya namanya terbaca utuh
                  const gaya = TextStyle(fontSize: 18, height: 1.25, fontWeight: FontWeight.w700, color: Colors.white);
                  final muat = skalaUtuh(context, [judul], gaya, b.maxWidth, maks: 1.3, sebaris: true), satu = muat.scale(18) >= 16;
                  return Text(judul, maxLines: satu ? 1 : 2, overflow: TextOverflow.ellipsis, textScaler: satu ? muat : skalaUtuh(context, [judul], gaya.copyWith(fontSize: 15.5), b.maxWidth, maks: 1.2), style: satu ? gaya : gaya.copyWith(fontSize: 15.5, height: 1.2));
                }),
                if (sub != null && sub!.isNotEmpty) Text(sub!, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12.5, height: 1.35, color: Color(0xFFEAF6F2))),
              ]),
            ),
            if (gantiTema != null)
              Semantics(
                button: true,
                child: Tooltip(
                  message: gelap ? 'Layar terang' : 'Layar gelap',
                  child: Material(
                    color: const Color(0x29FFFFFF),
                    shape: const StadiumBorder(side: BorderSide(color: Color(0x57FFFFFF))),
                    clipBehavior: Clip.antiAlias,
                    child: InkWell(
                      onTap: () => gantiTema!(gelap ? 'terang' : 'gelap'),
                      child: Container(
                        constraints: const BoxConstraints(minHeight: 36),
                        padding: const EdgeInsets.symmetric(horizontal: 12),
                        child: Row(mainAxisSize: MainAxisSize.min, children: [
                          Icon(gelap ? Icons.light_mode_outlined : Icons.dark_mode_outlined, size: 16),
                          const SizedBox(width: 5),
                          Text(gelap ? 'Terang' : 'Gelap', style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: Colors.white)),
                        ]),
                      ),
                    ),
                  ),
                ),
              ),
            ...aksi,
          ]),
        ),
      );
}

/// Tab bawah mengambang di Fiqih, Kitab, dan Tajwid (.tja-tab di web): [utama] = tombol hijau penuh.
class TabMengambang extends StatelessWidget {
  const TabMengambang({super.key, required this.isi, required this.aktif, required this.pilih, required this.w, this.utama});
  final List<(String, String, String)> isi; // kunci, ikon garis, nama
  final String aktif;
  final String? utama;
  final ValueChanged<String> pilih;
  final WarnaQuran w;

  @override
  Widget build(BuildContext context) => NavKecil(child: SafeArea(
        top: false,
        minimum: const EdgeInsets.only(bottom: 10),
        child: Container(
          margin: const EdgeInsets.symmetric(horizontal: 12),
          padding: const EdgeInsets.all(6),
          decoration: BoxDecoration(
            color: w.gelap ? const Color(0xF518201D) : const Color(0xF7FFFFFF),
            borderRadius: BorderRadius.circular(32),
            border: Border.all(color: w.garis),
            boxShadow: const [BoxShadow(color: Color(0x33102A1C), blurRadius: 22, offset: Offset(0, 8))],
          ),
          child: Material(
            type: MaterialType.transparency,
            child: Row(children: [
              for (final (k, ik, n) in isi)
                Expanded(
                  child: Semantics(
                    button: true,
                    selected: k == aktif,
                    child: InkWell(
                      key: Key('tab-$k'),
                      borderRadius: BorderRadius.circular(27),
                      onTap: () {
                        HapticFeedback.selectionClick();
                        pilih(k);
                      },
                      child: Builder(builder: (context) {
                        final hijau = k == utama, warna = hijau ? Colors.white : k == aktif ? w.tautan : (w.gelap ? const Color(0xFFB9C7BF) : const Color(0xFF46594F));
                        return Container(
                          height: 52,
                          decoration: BoxDecoration(color: hijau ? (w.gelap ? const Color(0xFF1A7A55) : WarnaQuran.hijau) : k == aktif ? (w.gelap ? const Color(0xFF24352D) : const Color(0xFFDFF2E8)) : null, borderRadius: BorderRadius.circular(27)),
                          child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                            SizedBox.square(dimension: 21, child: CustomPaint(painter: LukisGaris(ik, warna))),
                            const SizedBox(height: 3),
                            Text(n, maxLines: 1, overflow: TextOverflow.fade, softWrap: false, textScaler: MediaQuery.textScalerOf(context).clamp(maxScaleFactor: 1.15), style: TextStyle(fontSize: 11, height: 1.2, fontWeight: FontWeight.w700, color: warna)),
                          ]),
                        );
                      }),
                    ),
                  ),
                ),
            ]),
          ),
        ),
      ));
}

/// Kerangka semua layar Al-Qur'an: memuat data yang dibutuhkan, tema terang/gelap sendiri, dan menghitung layar terbuka.
class KerangkaQuran extends StatefulWidget {
  const KerangkaQuran({super.key, required this.isi, this.judul, this.kepala, this.aksi = const [], this.bawah, this.terjemah = false, this.perluData = true, this.pemuat, this.sudah, this.tema, this.dengar, this.diTab = false, this.gaya = '', this.sub, this.aksiTema});
  final bool diTab;
  final String gaya; // '' = Al-Qur'an, 'belajar' = Fiqih, Kitab, Tajwid; 'dzikir'
  final String? sub; // keterangan di bawah judul (gaya belajar)
  final void Function(String)? aksiTema; // tombol Gelap/Terang di kepala
  final String? judul;
  final Widget Function(BuildContext, WarnaQuran)? kepala;
  final List<Widget> aksi;
  final Widget Function(BuildContext, WarnaQuran) isi;
  final Widget? Function(BuildContext, WarnaQuran)? bawah;
  final bool terjemah, perluData;

  /// Untuk layar baca selain Al-Qur'an (dzikir, kitab): pemuat isinya, tanda sudah siap, dan pilihan terang/gelapnya.
  final Future<void> Function()? pemuat;
  final bool Function()? sudah;
  final String? Function()? tema;
  final Listenable? dengar;

  @override
  State<KerangkaQuran> createState() => _KerangkaQuranState();
}

class _KerangkaQuranState extends State<KerangkaQuran> {
  late bool siap = widget.pemuat != null ? widget.sudah?.call() ?? false : !widget.perluData || (Quran.siap && (!widget.terjemah || Quran.siapTerjemah));
  String galat = '';

  @override
  void initState() {
    super.initState();
    if (widget.pemuat == null) WidgetsBinding.instance.addPostFrameCallback((_) => Murottal.layar.value++);
    muat();
  }

  @override
  void dispose() {
    if (widget.pemuat == null) WidgetsBinding.instance.addPostFrameCallback((_) => Murottal.layar.value--);
    super.dispose();
  }

  Future<void> muat() async {
    if (galat.isNotEmpty) setState(() => galat = '');
    try {
      await (widget.pemuat?.call() ?? Quran.muat(terjemah: widget.terjemah));
      siap = true;
    } catch (e) {
      galat = e is GagalMuat ? e.pesan : Berkas.pesanGagal;
      debugPrint('quran: $e');
    }
    if (mounted) setState(() {});
  }

  @override
  Widget build(BuildContext context) => ListenableBuilder(
        listenable: widget.dengar ?? AturQuran.berubah,
        builder: (context, _) {
          final w0 = WarnaQuran.dari(context, (widget.tema ?? () => AturQuran.tema)()), gelap = w0.gelap, belajar = widget.gaya == 'belajar';
          final w = switch (widget.gaya) { 'belajar' => gelap ? WarnaQuran.belajarMalam : WarnaQuran.belajar, 'dzikir' => gelap ? WarnaQuran.dzikirMalam : WarnaQuran.dzikir, _ => w0 };
          final tema = Theme.of(context);
          // daftar dan pengaturan Al-Qur'an berlatar putih; halaman baca memakai warna `kertas` (putih saat terang, permintaan pemilik 2 Jan 2027)
          final polos = widget.kepala == null && widget.pemuat == null;
          return Theme(
            data: tema.copyWith(
              brightness: gelap ? Brightness.dark : Brightness.light,
              colorScheme: ColorScheme.fromSeed(seedColor: WarnaQuran.tombol, brightness: gelap ? Brightness.dark : Brightness.light, primary: gelap ? const Color(0xFF5CC79F) : (widget.gaya.isEmpty ? WarnaQuran.tombol : WarnaQuran.hijau), surface: gelap ? const Color(0xFF1E1E1E) : Colors.white),
              scaffoldBackgroundColor: polos ? (gelap ? const Color(0xFF1E1E1E) : Colors.white) : w.kertas,
              extensions: [GayaRuang(pilihanHijau: belajar)],
              chipTheme: widget.gaya.isEmpty ? null : temaPil(gelap: gelap, dasar: w.isi, garis: w.garis, tinta: w.tinta, sudut: 11),
              filledButtonTheme: widget.gaya.isEmpty ? null : FilledButtonThemeData(style: FilledButton.styleFrom(backgroundColor: gelap ? const Color(0xFF1A7A55) : WarnaQuran.hijau, foregroundColor: Colors.white, shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)))),
              // lembar pengaturan mengikuti warna layar bacanya, bukan warna aplikasi
              textTheme: tema.textTheme.apply(bodyColor: w.tinta, displayColor: w.tinta),
              dividerColor: w.garis,
              dividerTheme: DividerThemeData(color: w.garis, space: 1, thickness: 1),
              iconTheme: IconThemeData(color: w.tinta),
              bottomSheetTheme: tema.bottomSheetTheme.copyWith(backgroundColor: gelap ? const Color(0xFF1E1E1E) : Colors.white),
              dialogTheme: DialogThemeData(backgroundColor: gelap ? const Color(0xFF1E1E1E) : Colors.white),
            ),
            child: DefaultTextStyle.merge(
              style: TextStyle(color: w.tinta),
              child: AnnotatedRegion(
                value: (gelap || belajar ? SystemUiOverlayStyle.light : SystemUiOverlayStyle.dark).copyWith(statusBarColor: Colors.transparent),
                child: Builder(
                  builder: (context) => Scaffold(
                    // di sini supaya pesan singkat muncul di atas alat, tidak menutupinya
                    extendBody: belajar,
                    bottomNavigationBar: switch (siap && galat.isEmpty ? widget.bawah?.call(context, w) : null) {
                      final b? => Padding(padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(context).bottom), child: b),
                      _ => null,
                    },
                    body: SafeArea(
                      top: !belajar,
                      bottom: false,
                      child: Column(children: [
                        if (belajar && widget.kepala == null) KepalaBelajar(judul: widget.judul ?? '', sub: widget.sub, aksi: widget.aksi, gelap: gelap, gantiTema: widget.aksiTema) else ColoredBox(
                          color: polos && !gelap ? Colors.white : w.kepala,
                          child: widget.kepala?.call(context, w) ??
                              SizedBox(
                                height: 60,
                                child: Row(children: [
                                  if (widget.diTab) const SizedBox(width: 20) else const TombolKembali(),
                                  Expanded(child: FittedBox(fit: BoxFit.scaleDown, alignment: AlignmentDirectional.centerStart, child: Text(widget.judul ?? '', maxLines: 1, style: TextStyle(fontSize: 22, letterSpacing: 0, fontWeight: FontWeight.w800, color: w.tinta)))),
                                  ...widget.aksi,
                                  const SizedBox(width: 10),
                                ]),
                              ),
                        ),
                        Expanded(
                          child: galat.isNotEmpty
                              ? Center(child: Keadaan(galat, ikon: Icons.wifi_off, aksi: 'Coba lagi', ketuk: muat))
                              : !siap
                                  ? KerangkaMuat(gelap: gelap)
                                  // konteks di dalam badan layar: jarak bawahnya sudah termasuk alat atau tab yang mengambang
                                  : Builder(builder: (c) => widget.isi(c, w)),
                        ),
                      ]),
                    ),
                  ),
                ),
              ),
            ),
          );
        },
      );
}

class TombolKembali extends StatelessWidget {
  const TombolKembali({super.key});
  @override
  Widget build(BuildContext context) => KembaliDekat(child: IconButton(key: const Key('kembali'), tooltip: 'Kembali', onPressed: () => Navigator.of(context).maybePop(), icon: const Icon(Icons.chevron_left, size: 28)));
}

/// Tanda sedang mengambil isi dari internet (hanya pertama kali).
class MemuatIsi extends StatelessWidget {
  const MemuatIsi({super.key});
  @override
  Widget build(BuildContext context) => const Center(
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          CircularProgressIndicator(),
          SizedBox(height: 14),
          Text('Menyiapkan isi…', style: TextStyle(fontSize: 13.5)),
        ]),
      );
}

/// Membuka bacaan sesuai pilihan tampilan, atau bertanya dulu.
Future<void> bukaBacaan(BuildContext context, int s, [int a = 1]) async {
  var m = AturQuran.mode;
  if (m == null) {
    var pilih = 'halaman', ingat = false;
    m = await showDialog<String>(
      context: context,
      builder: (context) => StatefulBuilder(
        builder: (context, set) => AlertDialog(
          title: const Text('Pilih tampilan membaca', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700)),
          contentPadding: const EdgeInsets.fromLTRB(16, 10, 16, 0),
          content: SingleChildScrollView(
            child: Column(mainAxisSize: MainAxisSize.min, children: [
              const Text('Tampilannya tetap bisa diubah saat sedang membaca.', style: TextStyle(fontSize: 13.5)),
              const SizedBox(height: 10),
              for (final (k, l, i) in const [('halaman', 'Per halaman', Icons.menu_book_outlined), ('ayat', 'Baris per ayat', Icons.format_list_bulleted)])
                ListTile(
                  key: Key('tampil-$k'),
                  leading: Icon(i),
                  title: Text(l, style: const TextStyle(fontWeight: FontWeight.w600)),
                  trailing: Icon(pilih == k ? Icons.radio_button_checked : Icons.radio_button_off, color: pilih == k ? WarnaQuran.tombol : null),
                  onTap: () => set(() => pilih = k),
                ),
              CheckboxListTile(contentPadding: const EdgeInsets.symmetric(horizontal: 8), controlAffinity: ListTileControlAffinity.leading, title: const Text('Jangan tanya lagi', style: TextStyle(fontSize: 14.5)), value: ingat, onChanged: (v) => set(() => ingat = v ?? false)),
            ]),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(context), child: const Text('Batal')),
            FilledButton(key: const Key('buka-bacaan'), onPressed: () => Navigator.pop(context, pilih), child: const Text('Buka')),
          ],
        ),
      ),
    );
    if (m == null) return;
    if (ingat) AturQuran.tulis({'mode': m});
  }
  if (context.mounted) await buka(context, m == 'ayat' ? LayarQuranAyat(s: s, a: a) : LayarQuranHalaman(s: s, a: a));
}

/// Beberapa kata awal juz, tanpa tanda awal hizb (sama dengan AwalAyat di src/quran.js).
String awalAyat(int s, int a) {
  final k = Quran.teks(s, a).replaceAll('\u06de', '').trim().split(RegExp(r'\s+'));
  final huruf = k.take(3).join(' ').replaceAll(RegExp('[\u064b-\u065f\u0670\u06d6-\u06ed]'), '').length;
  return k.take(huruf > 15 ? 2 : 3).join(' ');
}

class NomorBintang extends StatelessWidget {
  const NomorBintang(this.n, {super.key, this.besar = 42, required this.w});
  final int n;
  final double besar;
  final WarnaQuran w;

  @override
  Widget build(BuildContext context) => SizedBox(
        width: besar,
        height: besar,
        child: Stack(alignment: Alignment.center, children: [
          SvgPicture.string(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" fill="none" stroke="#000" stroke-width="1.4"><path d="M20 2l4.6 4.4 6.3-.6.9 6.3 5.2 3.7-2.8 5.7 2.8 5.7-5.2 3.7-.9 6.3-6.3-.6L20 38l-4.6-4.4-6.3.6-.9-6.3L3 24.2l2.8-5.7L3 12.8l5.2-3.7.9-6.3 6.3.6z"/><circle cx="20" cy="20" r="11.5"/></svg>',
            colorFilter: ColorFilter.mode(w.gelap ? const Color(0xFF9A9A9A) : const Color(0xFF6B7A72), BlendMode.srcIn),
          ),
          Text('$n', textScaler: TextScaler.noScaling, style: TextStyle(fontSize: besar * .32, letterSpacing: 0, fontWeight: FontWeight.w700, color: w.tinta)),
        ]),
      );
}

class _Kosong extends StatelessWidget {
  const _Kosong(this.t, this.w);
  final String t;
  final WarnaQuran w;
  @override
  Widget build(BuildContext context) => Padding(padding: const EdgeInsets.symmetric(vertical: 22, horizontal: 12), child: Text(t, textAlign: TextAlign.center, style: TextStyle(fontSize: 14.5, color: w.redup)));
}

class LayarQuran extends StatefulWidget {
  const LayarQuran({super.key, this.diTab = false});
  final bool diTab; // tab tamu: tanpa tombol kembali, tab bawah tetap terlihat
  @override
  State<LayarQuran> createState() => _LayarQuranState();
}

class _LayarQuranState extends State<LayarQuran> {
  static String _tabAkhir = 'surah';
  static const _urutTab = ['surah', 'juz', 'riwayat'];
  String tab = _tabAkhir, q = '';

  void _pilihTab(String k) => setState(() {
        tab = _tabAkhir = k;
        q = '';
        _cari.clear();
      });
  final _cari = TextEditingController();

  @override
  void initState() {
    super.initState();
    Quran.muat().then((_) {
      if (mounted) setState(() {});
    }, onError: (Object _) {});
  }

  @override
  void dispose() {
    _cari.dispose();
    super.dispose();
  }

  static String _rapat(String t) => t.toLowerCase().replaceAll(RegExp('[^a-z0-9]'), '');

  Widget _baris(WarnaQuran w, {required int n, required String judul, required String sub, required String arab, required VoidCallback ketuk, double ukuran = 23, Key? kunci}) => InkWell(
        key: kunci,
        onTap: ketuk,
        child: Container(
          constraints: const BoxConstraints(minHeight: 75),
          margin: const EdgeInsets.symmetric(horizontal: 14),
          padding: const EdgeInsets.symmetric(vertical: 10),
          decoration: BoxDecoration(border: Border(bottom: BorderSide(color: w.gelap ? const Color(0xFF333333) : const Color(0xFFEDF0EE)))),
          child: Row(children: [
            NomorBintang(n, w: w),
            const SizedBox(width: 14),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(judul, style: TextStyle(fontSize: 17, height: 1.4, letterSpacing: 0, fontWeight: FontWeight.w700, color: w.tinta)),
                const SizedBox(height: 3),
                Text(sub, style: TextStyle(fontSize: 14, height: 1.4, letterSpacing: 0, fontWeight: FontWeight.w600, color: w.gelap ? WarnaQuran.emas : const Color(0xFF8A5E22))),
              ]),
            ),
            const SizedBox(width: 8),
            Text(arab, textDirection: TextDirection.rtl, textScaler: TextScaler.noScaling, style: TextStyle(fontFamily: 'LPMQ', fontFamilyFallback: const ['Naskh'], fontSize: ukuran, height: 1.5, color: w.gelap ? const Color(0xFFBDBDBD) : const Color(0xFF2F4A3E))),
          ]),
        ),
      );

  void _bukaCari() => lembar<void>(context, "Cari di Al-Qur'an", (c, _) => [
        for (final (l, i, layar) in [
          ('Cari ayat (teks Arab)', Icons.search, const LayarCariQuran(arab: true)),
          ('Cari terjemah', Icons.translate, const LayarCariQuran(arab: false)),
          ('Terjemah & tafsir', Icons.auto_stories_outlined, const LayarCariTafsir()),
        ])
          ListTile(
            contentPadding: EdgeInsets.zero,
            leading: Icon(i, color: WarnaQuran.tombol),
            title: Text(l, style: const TextStyle(fontWeight: FontWeight.w600)),
            trailing: const Icon(Icons.chevron_right),
            onTap: () {
              Navigator.pop(c);
              buka(context, layar);
            },
          ),
      ]);

  @override
  Widget build(BuildContext context) => KerangkaQuran(
        perluData: false,
        diTab: widget.diTab,
        judul: "Al-Qur'an",
        aksi: [
          IconButton(key: const Key('ayat-tersimpan'), tooltip: 'Ayat tersimpan', onPressed: () => buka(context, const LayarAyatTersimpan()), icon: const Icon(Icons.bookmark_outline)),
          IconButton(key: const Key('atur-quran'), tooltip: "Pengaturan Al-Qur'an", onPressed: () => buka(context, const LayarAturQuran()), icon: const Icon(Icons.settings_outlined)),
          const SizedBox(width: 4),
          Builder(
            builder: (context) => OutlinedButton.icon(
              key: const Key('cari-quran'),
              onPressed: _bukaCari,
              style: OutlinedButton.styleFrom(foregroundColor: DefaultTextStyle.of(context).style.color, minimumSize: const Size(48, 42), tapTargetSize: MaterialTapTargetSize.shrinkWrap, padding: const EdgeInsets.symmetric(horizontal: 11), side: const BorderSide(color: Wg(0xFFCDD6D1), width: 1.5), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12))),
              icon: const Icon(Icons.search, size: 19),
              label: const Text('Cari', semanticsLabel: 'Cari ayat, terjemah, dan tafsir', style: TextStyle(fontSize: 15, letterSpacing: 0, fontWeight: FontWeight.w700)),
            ),
          ),
        ],
        bawah: (context, w) {
          if (widget.diTab) return null; // di tab tamu tampil mengambang di atas tab bawah
          return _lanjut(context, w);
        },
        isi: (context, w) {
          if (!widget.diTab) return _daftar(context, w);
          final x = _lanjut(context, w);
          return Stack(children: [
            _daftar(context, w),
            if (x != null)
              Positioned(
                left: 12,
                right: 12,
                bottom: MediaQuery.paddingOf(context).bottom + 2,
                child: Center(
                  child: Container(
                    constraints: const BoxConstraints(maxWidth: 456),
                    clipBehavior: Clip.antiAlias,
                    decoration: BoxDecoration(borderRadius: BorderRadius.circular(18), border: Border.all(color: WarnaTamu.garis), boxShadow: const [BoxShadow(color: Color(0x66062E28), blurRadius: 22, offset: Offset(0, 8), spreadRadius: -12)]),
                    child: MediaQuery.removePadding(context: context, removeBottom: true, child: x),
                  ),
                ),
              ),
          ]);
        },
      );

  Widget? _lanjut(BuildContext context, WarnaQuran w) {
          final x = AturQuran.akhir;
          return x == null
              ? null
              : Material(
                  color: w.isi,
                  child: InkWell(
                    key: const Key('lanjut-baca'),
                    onTap: () => bukaBacaan(context, x.$1, x.$2),
                    child: SafeArea(
                      top: false,
                      child: Padding(
                        padding: const EdgeInsets.fromLTRB(18, 12, 14, 12),
                        child: Row(children: [
                          const Icon(Icons.bookmark, color: WarnaQuran.tombol),
                          const SizedBox(width: 14),
                          Expanded(
                            child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
                              Text('Lanjutkan Membaca', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: w.tinta)),
                              Text(labelAyat(x), style: TextStyle(fontSize: 13.5, color: w.redup)),
                            ]),
                          ),
                          Icon(Icons.chevron_right, color: w.redup),
                        ]),
                      ),
                    ),
                  ),
                );
  }

  Widget _daftar(BuildContext context, WarnaQuran w) {
          final kata = _rapat(q), bawah = widget.diTab ? MediaQuery.paddingOf(context).bottom + (AturQuran.akhir == null ? 8 : 76) : 0.0;
          final surah = [for (var s = 1; s <= 114; s++) if (q.isEmpty || '$s' == q.trim() || (kata.isNotEmpty && _rapat(daftarSurah[s - 1].nama + daftarSurah[s - 1].arti).contains(kata))) s];
          final juz = [for (var j = 1; j <= 30; j++) if (q.isEmpty || '$j' == q.trim() || (kata.isNotEmpty && 'juz$j'.contains(kata))) j];
          return Column(children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(14, 4, 14, 10),
              child: Container(
                padding: const EdgeInsets.all(4),
                decoration: BoxDecoration(color: w.gelap ? const Color(0xFF2A2A2A) : const Color(0xFFEEF2F0), borderRadius: BorderRadius.circular(14)),
                child: Row(children: [
                  for (final (i, (k, t)) in const [('surah', 'Surah'), ('juz', 'Juz'), ('riwayat', 'Riwayat')].indexed) ...[
                    if (i > 0) const SizedBox(width: 4),
                    Expanded(
                      child: Semantics(
                        button: true,
                        selected: tab == k,
                        child: GestureDetector(
                          behavior: HitTestBehavior.opaque,
                          onTap: () => _pilihTab(k),
                          child: AnimatedContainer(
                            duration: gerak(context, 160),
                            constraints: const BoxConstraints(minHeight: 42),
                            alignment: Alignment.center,
                            decoration: BoxDecoration(
                              color: tab != k ? Colors.transparent : w.gelap ? const Color(0xFF5F5F5F) : Colors.white,
                              borderRadius: BorderRadius.circular(11),
                              boxShadow: [if (tab == k) const BoxShadow(color: Color(0x1F000000), blurRadius: 4, offset: Offset(0, 1))],
                            ),
                            child: Text(t, style: TextStyle(fontSize: 15.5, letterSpacing: 0, fontWeight: FontWeight.w700, color: w.gelap ? (tab == k ? Colors.white : const Color(0xFFEDEDED)) : (tab == k ? const Color(0xFF0B5D3B) : const Color(0xFF3B4A42)))),
                          ),
                        ),
                      ),
                    ),
                  ],
                ]),
              ),
            ),
            if (tab != 'riwayat')
              Padding(
                padding: const EdgeInsets.fromLTRB(14, 0, 14, 6),
                child: TextField(
                  key: const Key('cari-surah'),
                  controller: _cari,
                  onChanged: (v) => setState(() => q = v),
                  style: TextStyle(color: w.tinta),
                  decoration: InputDecoration(
                    hintText: tab == 'surah' ? 'Cari Nama Surah' : 'Cari Juz',
                    prefixIcon: const Icon(Icons.search, size: 20),
                    filled: true,
                    fillColor: w.isi,
                    isDense: true,
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: BorderSide.none),
                  ),
                ),
              ),
            Expanded(
              child: GeserTab(ke: _urutTab.indexOf(tab), banyak: 3, pindah: (i) => _pilihTab(_urutTab[i]), child: switch (tab) {
                'surah' => surah.isEmpty
                    ? _Kosong('Tidak ditemukan.', w)
                    : ListView.builder(
                        key: const PageStorageKey('daftar-surah'),
                        padding: EdgeInsets.only(bottom: bawah),
                        itemCount: surah.length,
                        itemBuilder: (context, i) {
                          final s = surah[i], x = daftarSurah[s - 1];
                          return _baris(w, kunci: Key('surah-$s'), n: s, judul: x.nama, sub: '${x.arti} (${x.ayat} Ayat)', arab: x.harakat, ketuk: () => bukaBacaan(context, s));
                        },
                      ),
                'juz' => juz.isEmpty
                    ? _Kosong('Tidak ditemukan.', w)
                    : ListView.builder(
                        key: const PageStorageKey('daftar-juz'),
                        padding: EdgeInsets.only(bottom: bawah),
                        itemCount: juz.length,
                        itemBuilder: (context, i) {
                          final j = juz[i];
                          final (s, a) = awalJuz[j - 1];
                          final (s2, a2) = akhirJuz(j);
                          return _baris(w, n: j, judul: 'Juz $j', sub: '${namaSurah(s)} $a - ${namaSurah(s2)} $a2', ukuran: 19, arab: Quran.siap ? awalAyat(s, a) : '', ketuk: () => bukaBacaan(context, s, a));
                        },
                      ),
                _ => ListView(padding: EdgeInsets.only(bottom: bawah), children: [
                    _judul('Penanda terakhir dibaca', w),
                    if (AturQuran.akhir case final x?) _riwayat(const Icon(Icons.bookmark, color: WarnaQuran.emas), x, w) else _Kosong('Belum ada bacaan.', w),
                    _judul('Riwayat membaca', w),
                    if (AturQuran.riwayat.isEmpty) _Kosong('Riwayat bacaan akan tampil di sini.', w),
                    for (final (i, x) in AturQuran.riwayat.indexed) _riwayat(Text('${i + 1}', style: const TextStyle(fontWeight: FontWeight.w800, color: WarnaQuran.tombol, fontSize: 15)), x, w),
                    _judul('Populer', w),
                    for (final (i, s) in const [56, 36, 67, 18, 55].indexed) _baris(w, n: i + 1, judul: namaSurah(s), sub: '${daftarSurah[s - 1].jenis} - ${jumlahAyat(s)} ayat', arab: daftarSurah[s - 1].harakat, ketuk: () => bukaBacaan(context, s)),
                  ]),
              }),
            ),
          ]);
  }

  Widget _judul(String t, WarnaQuran w) => Container(margin: const EdgeInsets.fromLTRB(14, 14, 14, 4), padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9), decoration: BoxDecoration(color: w.isi, borderRadius: BorderRadius.circular(10)), child: Text(t, style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700, color: w.tinta)));
  Widget _riwayat(Widget depan, Ayat x, WarnaQuran w) => ListTile(leading: SizedBox(width: 28, child: Center(child: depan)), title: Text(labelAyat(x), style: TextStyle(fontSize: 15, fontWeight: FontWeight.w600, color: w.tinta)), trailing: Icon(Icons.chevron_right, color: w.redup), onTap: () => bukaBacaan(context, x.$1, x.$2));
}

// ---------- ayat tersimpan ----------
class LayarAyatTersimpan extends StatelessWidget {
  const LayarAyatTersimpan({super.key});

  @override
  Widget build(BuildContext context) => KerangkaQuran(
        judul: 'Ayat Tersimpan',
        terjemah: true,
        isi: (context, w) {
          final l = AturQuran.tersimpan;
          if (l.isEmpty) {
            return const Center(child: Keadaan('Belum ada ayat yang disimpan.\nSaat membaca Al-Qur\'an, simpan ayat agar mudah ditemukan kembali.', ikon: Icons.bookmark_outline));
          }
          return ListView.builder(
            padding: EdgeInsets.only(bottom: 24 + ruangBawah(context)),
            itemCount: l.length,
            itemBuilder: (context, i) => HasilAyat(
              l[i],
              w: w,
              judul: labelAyat(l[i]),
              kanan: IconButton(tooltip: 'Hapus dari tersimpan', icon: Icon(Icons.delete_outline, color: w.redup), onPressed: () => pesan(context, AturQuran.gantiSimpan(l[i].$1, l[i].$2))),
            ),
          );
        },
      );
}

class HasilAyat extends StatelessWidget {
  const HasilAyat(this.x, {super.key, required this.w, required this.judul, this.kanan});
  final Ayat x;
  final WarnaQuran w;
  final String judul;
  final Widget? kanan;

  @override
  Widget build(BuildContext context) => InkWell(
        onTap: () => buka(context, LayarQuranAyat(s: x.$1, a: x.$2)),
        child: Container(
          padding: const EdgeInsets.fromLTRB(16, 12, 8, 14),
          decoration: BoxDecoration(border: Border(bottom: BorderSide(color: w.garis))),
          child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(judul, style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700, color: w.tinta)),
                Text(Quran.teks(x.$1, x.$2), textDirection: TextDirection.rtl, textAlign: TextAlign.right, textScaler: TextScaler.noScaling, style: TextStyle(fontFamily: 'LPMQ', fontFamilyFallback: const ['Naskh'], fontSize: AturQuran.ukuran * .85, height: 1.95, color: w.tinta)),
                Text(Quran.terjemah(x.$1, x.$2), style: TextStyle(fontSize: 13.5, height: 1.5, color: w.redup)),
              ]),
            ),
            kanan ?? const SizedBox(width: 8),
          ]),
        ),
      );
}

// ---------- cari ----------
class LayarCariQuran extends StatefulWidget {
  const LayarCariQuran({super.key, required this.arab});
  final bool arab;
  @override
  State<LayarCariQuran> createState() => _LayarCariQuranState();
}

class _LayarCariQuranState extends State<LayarCariQuran> {
  String q = '';
  List<Ayat> hasil = const [];

  @override
  Widget build(BuildContext context) => KerangkaQuran(
        judul: widget.arab ? 'Cari Ayat' : 'Cari Terjemah',
        terjemah: true,
        isi: (context, w) => Column(children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(14, 4, 14, 8),
            child: TextField(
              key: const Key('kata-quran'),
              autofocus: true,
              textDirection: widget.arab ? TextDirection.rtl : TextDirection.ltr,
              style: TextStyle(color: w.tinta, fontFamily: widget.arab ? 'Naskh' : null, fontSize: widget.arab ? 20 : 16),
              onChanged: (v) => setState(() {
                q = v.trim();
                hasil = q.length < 2 ? const [] : Quran.cari(q, arab: widget.arab);
              }),
              decoration: InputDecoration(hintText: widget.arab ? 'ketik teks Arab…' : 'misalnya sabar, sholat, orang tua', prefixIcon: const Icon(Icons.search, size: 20), filled: true, fillColor: w.isi, border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: BorderSide.none)),
            ),
          ),
          Expanded(
            child: q.length < 2
                ? _Kosong('Tulis paling sedikit 2 huruf.', w)
                : hasil.isEmpty
                    ? _Kosong('Tidak ditemukan.', w)
                    : ListView.builder(
                        keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
                        itemCount: hasil.length + (hasil.length >= 60 ? 1 : 0),
                        itemBuilder: (context, i) => i == hasil.length ? _Kosong('Menampilkan 60 hasil pertama. Perjelas kata kunci.', w) : HasilAyat(hasil[i], w: w, judul: 'QS. ${namaSurah(hasil[i].$1)}: ${hasil[i].$2}'),
                      ),
          ),
        ]),
      );
}

// ---------- ukuran huruf dan tampilan halaman ----------
class PilihUkuran extends StatelessWidget {
  const PilihUkuran({super.key, required this.halaman});
  final bool halaman;

  @override
  Widget build(BuildContext context) => ListenableBuilder(
        listenable: AturQuran.berubah,
        builder: (context, _) {
          final khusus = AturQuran.khusus;
          return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            if (halaman)
              for (final (k, j, t) in const [
                (false, '15 baris per halaman', 'Ukuran huruf menyesuaikan tiap halaman agar tetap 15 baris, seperti mushaf cetak.'),
                (true, 'Ukuran khusus', 'Satu ukuran untuk semua halaman. Halaman dapat digulir jika teks melebihi layar.'),
              ])
                ListTile(
                  contentPadding: EdgeInsets.zero,
                  title: Text(j, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600)),
                  subtitle: Text(t, style: const TextStyle(fontSize: 13)),
                  trailing: Icon(khusus == k ? Icons.radio_button_checked : Icons.radio_button_off, color: khusus == k ? WarnaQuran.tombol : null),
                  onTap: () => AturQuran.tulis({'tampilHal': k ? 'khusus' : null}),
                ),
            if (!halaman || khusus) GeserUkuran(judul: 'Ukuran teks Arab', nilai: AturQuran.ukuran, dari: 18, sampai: 44, langkah: 2, ubah: (v) => AturQuran.tulis({'ukuran': v.round()}), contoh: basmalah, arab: true),
          ]);
        },
      );
}

class GeserUkuran extends StatelessWidget {
  const GeserUkuran({super.key, required this.judul, required this.nilai, required this.dari, required this.sampai, required this.langkah, required this.ubah, required this.contoh, this.arab = false, this.gaya = const TextStyle(fontFamily: 'LPMQ')});
  final TextStyle gaya; // huruf contoh Arab
  final String judul, contoh;
  final double nilai, dari, sampai, langkah;
  final ValueChanged<double> ubah;
  final bool arab;

  @override
  Widget build(BuildContext context) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Text(judul, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600)),
        Row(children: [
          IconButton(tooltip: 'Perkecil', onPressed: nilai <= dari ? null : () => ubah((nilai - langkah).clamp(dari, sampai)), icon: const Icon(Icons.remove)),
          Expanded(child: TanpaGeserKembali(child: Slider(value: nilai.clamp(dari, sampai), min: dari, max: sampai, divisions: ((sampai - dari) / langkah).round(), onChanged: ubah))),
          IconButton(tooltip: 'Perbesar', onPressed: nilai >= sampai ? null : () => ubah((nilai + langkah).clamp(dari, sampai)), icon: const Icon(Icons.add)),
        ]),
        Text(contoh, textAlign: TextAlign.center, textDirection: arab ? TextDirection.rtl : TextDirection.ltr, textScaler: TextScaler.noScaling, style: (arab ? gaya : const TextStyle()).copyWith(fontSize: nilai, height: arab ? 1.8 : 1.5)),
        const SizedBox(height: 8),
      ]);
}

// ---------- pengaturan ----------
class LayarAturQuran extends StatelessWidget {
  const LayarAturQuran({super.key});

  @override
  Widget build(BuildContext context) => KerangkaQuran(
        judul: "Pengaturan Al-Qur'an",
        perluData: false,
        isi: (context, w) {
          final redup = TextStyle(fontSize: 13, height: 1.4, color: w.redup);
          const tebal = TextStyle(fontSize: 15, fontWeight: FontWeight.w600);
          Widget judul(String t) => Padding(padding: const EdgeInsets.fromLTRB(16, 20, 16, 4), child: Text(t, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w800, color: WarnaQuran.emas)));
          Widget saklar(String t, String? ket, bool nilai, void Function(bool) ubah, [Key? k]) => SwitchListTile(key: k, title: Text(t, style: tebal), subtitle: ket == null ? null : Text(ket, style: redup), value: nilai, onChanged: ubah);
          Widget nilai(String t, String v, VoidCallback ke) => ListTile(
                title: Text(t, style: tebal),
                trailing: ConstrainedBox(constraints: const BoxConstraints(maxWidth: 190), child: Row(mainAxisSize: MainAxisSize.min, children: [Flexible(child: Text(v, maxLines: 1, overflow: TextOverflow.ellipsis, style: redup)), const Icon(Icons.chevron_right)])),
                onTap: ke,
              );
          Widget tuju(String t, String ket, Widget layar) => ListTile(title: Text(t, style: tebal), subtitle: Text(ket, style: redup), trailing: const Icon(Icons.chevron_right), onTap: () => buka(context, layar));
          Widget pilih(String t, String? ket, String? nilai, List<(String?, String)> isi, void Function(String?) ubah) => ListTile(
                title: Text(t, style: tebal),
                subtitle: ket == null ? null : Text(ket, style: redup),
                trailing: ConstrainedBox(constraints: const BoxConstraints(maxWidth: 140), child: Row(mainAxisSize: MainAxisSize.min, children: [Flexible(child: Text(isi.firstWhere((x) => x.$1 == nilai, orElse: () => isi.first).$2, textAlign: TextAlign.right, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: WarnaQuran.tombol))), const Icon(Icons.expand_more, size: 20)])),
                onTap: () => lembar<void>(context, t, (c, _) => [
                      for (final (v, l) in isi)
                        ListTile(
                          contentPadding: EdgeInsets.zero,
                          title: Text(l),
                          trailing: v == nilai ? const Icon(Icons.check, color: WarnaQuran.tombol) : null,
                          onTap: () {
                            ubah(v);
                            Navigator.pop(c);
                          },
                        ),
                    ]),
              );
          return ListView(padding: EdgeInsets.only(bottom: 40 + ruangBawah(context)), children: [
            judul('Tajwid'),
            saklar('Tampilkan warna tajwid', 'Huruf berhukum tajwid diberi warna di mushaf', AturQuran.tajwid, (v) => AturQuran.tulis({'tajwid': v}), const Key('warna-tajwid')),
            tuju('Panduan tajwid', 'Arti tiap warna, contoh ayat, dan tanda waqaf', const LayarPanduanTajwid()),
            judul('Tampilan'),
            pilih("Warna layar Al-Qur'an", "Tidak mengubah tema aplikasi di luar Al-Qur'an", AturQuran.tema, const [(null, 'Ikuti aplikasi'), ('terang', 'Terang'), ('gelap', 'Gelap')], (v) => AturQuran.tulis({'tema': v})),
            pilih('Saat membuka surah', null, AturQuran.mode, const [(null, 'Selalu tanya'), ('halaman', 'Per halaman'), ('ayat', 'Baris per ayat')], (v) => AturQuran.tulis({'mode': v})),
            saklar('Terjemah Kemenag', 'Di tampilan per ayat', AturQuran.terjemah, (v) => AturQuran.tulis({'terjemah': v})),
            judul('Murottal (suara qori)'),
            nilai('Pilih Qori', qoriKini.nama, () => pilihQori(context)),
            ListenableBuilder(
              listenable: SuaraHp.berubah,
              builder: (context, _) {
                final b = daftarQori.fold(0, (n, q) => n + SuaraHp.hitung(q.id).byte);
                return nilai('Kelola Audio', b > 0 ? mb(b) : 'Belum ada', () => buka(context, const LayarSuaraHp()));
              },
            ),
            saklar('Pemutar di bawah layar baca', 'Tombol putar surah saat membaca', AturQuran.pemutar, (v) => AturQuran.tulis({'pemutar': v})),
            judul('Tampilan per halaman'),
            const Padding(padding: EdgeInsets.symmetric(horizontal: 16), child: PilihUkuran(halaman: true)),
            judul('Tampilan per ayat'),
            const Padding(padding: EdgeInsets.symmetric(horizontal: 16), child: PilihUkuran(halaman: false)),
            judul('Ayat terakhir dibaca'),
            saklar('Penanda otomatis', 'Simpan posisi terakhir setiap kali membaca', AturQuran.otomatis, (v) => AturQuran.tulis({'otomatis': v})),
            ListTile(
              title: const Text('Riwayat membaca', style: tebal),
              subtitle: Text('${AturQuran.riwayat.length} catatan tersimpan di HP ini', style: redup),
              trailing: TextButton(
                onPressed: AturQuran.riwayat.isEmpty && AturQuran.akhir == null
                    ? null
                    : () async {
                        if (!await tanya(context, 'Hapus riwayat membaca?', 'Penanda terakhir dibaca juga ikut dihapus dari HP ini.', 'Hapus')) return;
                        await AturQuran.tulis({'riwayat': null, 'akhir': null});
                        if (context.mounted) pesan(context, 'Riwayat membaca dihapus');
                      },
                child: const Text('Hapus'),
              ),
            ),
            judul('Tentang mushaf'),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: Text(
                "Murottal (Mishary Rasyid Alafasy, Sa'ad Al-Ghamidi, Mahmoud Khalil Al-Husary): everyayah.com, islamic.network, dan Quran.com. Suara yang disimpan hanya ada di HP ini.\n\n"
                "Teks: Mushaf Al-Qur'an Standar Indonesia (Kemenag RI, 604 halaman). Susunan 15 baris per halaman mengikuti mushaf pojok 604 halaman (data letak baris: quran-madina-html, lisensi Waqf GPL). Huruf: LPMQ Isep Misbah (Lajnah Pentashihan Mushaf Al-Qur'an). Terjemah: Kementerian Agama RI.",
                style: redup,
              ),
            ),
          ]);
        },
      );
}
