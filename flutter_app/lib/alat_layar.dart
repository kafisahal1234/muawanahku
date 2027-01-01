// Kerangka dan alat bersama untuk layar menu: memuat data hidup, pilihan, isian, angka, dan simpan.
import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';

import 'geser.dart';
import 'bagian.dart';
import 'layar_antrean.dart';
import 'sambungan.dart';
import 'data.dart';
import 'gaya.dart';
import 'kembali.dart';
import 'gerak_tampil.dart';
import 'material.dart';
import 'tema.dart';
import 'teks_utuh.dart';

/// Layar yang membaca koleksi [kol] lalu mengikuti perubahannya. [isi] dipanggil lagi setiap data berubah.
class LayarData extends StatefulWidget {
  const LayarData({super.key, required this.judul, required this.kol, this.isi = _kosong, this.penuh, this.sub, this.bantuan, this.bawah, this.aksi, this.kanan, this.kunciIsi, this.bolehTiada = const {}});
  final Set<String> bolehTiada; // koleksi yang tidak ada tanpa internet; layarnya tetap dibuka
  final String judul;
  final String Function()? sub;
  final String? bantuan;
  final List<String> kol;
  final List<Widget> Function(BuildContext) isi;
  final Widget? Function(BuildContext)? penuh; // pengganti [isi] yang menggulir sendiri, mis. bacaan panjang; null = pakai [isi]
  static List<Widget> _kosong(BuildContext _) => const [];
  final Widget? Function()? bawah; // di dalam kepala
  final Widget? Function()? aksi; // tombol tetap di bawah
  final Widget? kanan;
  final Key? kunciIsi;

  @override
  State<LayarData> createState() => _LayarDataState();
}

class _LayarDataState extends State<LayarData> {
  bool siap = false;
  String galat = '';

  Future<void> muat() async {
    if (galat.isNotEmpty) setState(() => galat = '');
    try {
      await Toko.i.siapkan(widget.kol, bolehTiada: widget.bolehTiada);
      siap = true;
    } catch (e) {
      debugPrint('${widget.judul}: $e');
      galat = 'Data belum bisa dimuat. Periksa internet lalu coba lagi.';
    }
    if (mounted) setState(() {});
  }

  @override
  void initState() {
    super.initState();
    siap = widget.kol.every(Toko.i.sudahSiap); // sudah pernah dibuka: langsung tampil, tanpa bayangan sekejap
    muat();
    Sambungan.pulih.addListener(_pulih);
  }

  @override
  void dispose() {
    Sambungan.pulih.removeListener(_pulih);
    super.dispose();
  }

  /// Tersambung lagi: yang tadi gagal atau tidak tersedia dimuat.
  void _pulih() {
    if (mounted && (galat.isNotEmpty || widget.bolehTiada.any(Toko.i.tiada))) muat();
  }

  Future<void> _tarik() async {
    if (galat.isNotEmpty) return muat();
    if (!await Toko.i.tarik(widget.kol) && mounted) pesan(context, 'Belum tersambung. Periksa internet lalu tarik lagi.');
  }

  /// Tanpa deret di kepala: isi sesudah deret bertanda [DeretPilih.geser] yang bisa digeser, deretnya sendiri diam.
  List<Widget> _isi(BuildContext context, bool diKepala) {
    final l = widget.isi(context);
    if (!diKepala) {
      for (final (i, w) in l.indexed) {
        if ((w is Padding ? w.child : w) case final DeretPilih<dynamic> d when d.geser) {
          return [...kartuTerpotong(l.sublist(0, i + 1)), d.isiGeser(Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: l.sublist(i + 1)))];
        }
      }
    }
    return kartuTerpotong(l);
  }

  Widget _gulir(BuildContext context, bool adaAksi, bool diKepala) => ListView(
        key: widget.kunciIsi,
        physics: const AlwaysScrollableScrollPhysics(),
        padding: EdgeInsets.fromLTRB(12, 14, 12, 16 + (adaAksi ? 0 : ruangBawah(context))),
        keyboardDismissBehavior: ScrollViewKeyboardDismissBehavior.onDrag,
        children: galat.isNotEmpty ? [Keadaan(galat, ikon: Icons.wifi_off, aksi: 'Coba lagi', ketuk: muat)] : _isi(context, diKepala),
      );

  @override
  Widget build(BuildContext context) => ListenableBuilder(
        listenable: Toko.i,
        builder: (context, _) {
          final aksi = siap ? widget.aksi?.call() : null, bawah = siap ? widget.bawah?.call() : null, deret = DeretPilih.di(bawah), bisa = deret != null && !deret.tetap;
          Widget geser(Widget w) => bisa ? deret.isiGeser(w) : w;
          return Scaffold(
            body: Column(children: [
              Kepala(judul: widget.judul, sub: siap ? widget.sub?.call() : null, bantuan: widget.bantuan, kanan: widget.kanan, bawah: bawah),
              if (siap) BarStatus(widget.kol),
              Expanded(
                child: GantiHalus(
                  siap: siap || galat.isNotEmpty,
                  isi: () => geser(RefreshIndicator(
                        color: Warna.hijau,
                        onRefresh: _tarik,
                        child: galat.isEmpty && widget.penuh != null ? widget.penuh!(context) ?? _gulir(context, aksi != null, deret != null) : _gulir(context, aksi != null, deret != null),
                      )),
                ),
              ),
            ]),
            // di tempat ini pesan "Tersimpan" muncul di atas tombolnya, tidak menutupinya; saat mengetik ikut naik di atas papan ketik
            bottomNavigationBar: aksi == null
                ? null
                : Padding(
                    padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(context).bottom),
                    child: DecoratedBox(
                      decoration: const BoxDecoration(color: Warna.kartu, border: Border(top: BorderSide(color: garis))),
                      child: SafeArea(top: false, child: Padding(padding: const EdgeInsets.fromLTRB(12, 10, 12, 10), child: aksi)),
                    ),
                  ),
          );
        },
      );
}

Future<T?> buka<T>(BuildContext context, Widget layar) => Navigator.of(context).push<T>(RuteLayar<T>(layar));

/// Membuka alamat web di browser HP.
Future<void> bukaTautan(BuildContext context, String alamat) async {
  final u = Uri.tryParse(alamat);
  final jadi = u != null && (u.scheme == 'https' || u.scheme == 'http') && await launchUrl(u, mode: LaunchMode.externalApplication).catchError((_) => false);
  if (!jadi && context.mounted) pesan(context, 'Tautan ini belum bisa dibuka.');
}

/// Tombol utama selebar layar; berputar selama menyimpan.
class TombolUtama extends StatefulWidget {
  const TombolUtama({super.key, required this.teks, required this.ketuk, this.ikon = Icons.check, this.garis = false, this.merah = false, this.emas = false});
  final bool emas;
  final String teks;
  final Future<void> Function()? ketuk;
  final IconData? ikon;
  final bool garis, merah;

  @override
  State<TombolUtama> createState() => _TombolUtamaState();
}

class _TombolUtamaState extends State<TombolUtama> {
  bool sibuk = false;

  Future<void> _jalan() async {
    HapticFeedback.lightImpact();
    setState(() => sibuk = true);
    try {
      await widget.ketuk!();
    } finally {
      if (mounted) setState(() => sibuk = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final f = sibuk || widget.ketuk == null ? null : _jalan;
    // selama layar atau lembar lain terbuka di atasnya, tombol ini tidak perlu berputar
    final ikon = sibuk && (ModalRoute.isCurrentOf(context) ?? true) ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2.4)) : (widget.ikon == null ? null : Icon(widget.ikon, size: 20));
    final teks = Text(widget.teks, textAlign: TextAlign.center, textWidthBasis: TextWidthBasis.longestLine, // ikon menempel pada tulisannya, juga bila dua baris
        style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w600));
    const ukuran = Size.fromHeight(52);
    final bentuk = RoundedRectangleBorder(borderRadius: BorderRadius.circular(16));
    return widget.garis
        ? OutlinedButton.icon(onPressed: f, icon: ikon, label: teks, style: OutlinedButton.styleFrom(minimumSize: ukuran, shape: bentuk, backgroundColor: widget.merah ? null : (Tema.gelap ? const Color(0xFF2E3F34) : const Color(0xFFDDEFE4)), foregroundColor: widget.merah ? Warna.merah : (Tema.gelap ? const Color(0xFFB9F3D7) : const Color(0xFF08532F)), side: BorderSide(color: widget.merah ? const Wg(0xFFF0C4BF) : (Tema.gelap ? const Color(0xFF485A4F) : const Color(0xFFBEDDCA)))))
        : FilledButton.icon(onPressed: f, icon: ikon, label: teks, style: FilledButton.styleFrom(minimumSize: ukuran, shape: bentuk, backgroundColor: widget.merah ? WarnaDasar.merah : widget.emas ? const Color(0xFFF2B12B) : null, foregroundColor: widget.emas ? const Color(0xFF3E2703) : null));
  }
}

/// Jalankan penyimpanan; gagal = pesan jelas dan layar tetap terbuka (isian tidak hilang).
Future<bool> simpan(BuildContext context, Future<void> Function() f, [String? berhasil]) async {
  final masuk = Antrean.masuk;
  try {
    await f();
    if (context.mounted && berhasil != null) {
      pesan(context, kabarSimpan(berhasil, masuk));
      if (Antrean.masuk == masuk) tandaBerhasil(context); // yang baru masuk antrean belum terkirim, jadi belum diberi centang
    }
    return true;
  } catch (e) {
    debugPrint('simpan: $e');
    if (context.mounted) pesan(context, kabarGagal(e));
    return false;
  }
}

/// Deret pilihan sama lebar (Seg di web). [diKepala] = di atas dasar hijau.
class DeretPilih<T> extends StatelessWidget {
  const DeretPilih({super.key, required this.isi, required this.nilai, required this.pilih, this.diKepala = false, this.lencana = const {}, this.geser = false, this.tetap = false});
  final bool tetap; // di kepala layar tetapi isinya formulir: tidak digeser, supaya isian tidak berpindah tanpa sengaja (sama dengan web)
  final bool geser; // di badan layar: pilihan ini mengganti isi di bawahnya, jadi isinya bisa digeser
  final List<(T, String)> isi;
  final Map<T, int> lencana; // angka merah, mis. yang belum diisi
  final T nilai;
  final void Function(T) pilih;
  final bool diKepala;

  /// Isi yang diatur deret ini, bisa digeser ke pilihan sebelah.
  Widget isiGeser(Widget child, {Key? key}) => GeserTab(key: key, ke: isi.indexWhere((x) => x.$1 == nilai), banyak: isi.length, pindah: (i) => pilih(isi[i].$1), child: child);

  /// Deret pilihan di kepala layar; bila ada beberapa, yang pertama.
  static DeretPilih<dynamic>? di(Widget? w) => switch (w) { final DeretPilih<dynamic> d => d, Column(:final children) => children.whereType<DeretPilih<dynamic>>().firstOrNull, _ => null };

  @override
  Widget build(BuildContext context) => Container(
        margin: diKepala ? const EdgeInsets.fromLTRB(8, 6, 8, 6) : EdgeInsets.zero,
        padding: const EdgeInsets.all(3),
        decoration: BoxDecoration(color: diKepala ? hijauTua : (Tema.gelap ? const Color(0xFF303632) : const Color(0xFFE6EEE9)), borderRadius: BorderRadius.circular(12)),
        child: Row(children: [
          for (final (v, t) in isi)
            Expanded(
              child: Semantics(
                button: true,
                selected: v == nilai,
                child: Material(
                  color: Colors.transparent,
                  child: InkWell(
                    key: Key('pilih-$v'),
                    borderRadius: BorderRadius.circular(9),
                    onTap: () {
                      if (v == nilai) return;
                      HapticFeedback.selectionClick();
                      pilih(v);
                    },
                    child: AnimatedContainer(
                      duration: gerak(context, 180),
                      constraints: const BoxConstraints(minHeight: 38),
                      alignment: Alignment.center,
                      padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 4),
                      decoration: BoxDecoration(color: v != nilai ? Colors.transparent : diKepala ? Warna.kartu : WarnaDasar.hijau, borderRadius: BorderRadius.circular(9)),
                      child: _denganLencana(lencana[v] ?? 0, TeksUtuh(t,
                          gaya: TextStyle(fontSize: 13.5, height: 1.15, fontWeight: FontWeight.w700, color: v == nilai ? (diKepala ? Warna.hijau : Colors.white) : (diKepala ? const Color(0xFFDCEFE4) : Tema.gelap ? const Color(0xFFD0D8D4) : const Color(0xFF253D30))))),
                    ),
                  ),
                ),
              ),
            ),
        ]),
      );
}

Widget _denganLencana(int n, Widget teks) => n == 0
    ? teks
    : Wrap(alignment: WrapAlignment.center, crossAxisAlignment: WrapCrossAlignment.center, spacing: 5, runSpacing: 2, children: [
        teks,
        Container(
          constraints: const BoxConstraints(minWidth: 20),
          padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 1),
          decoration: BoxDecoration(color: const Color(0xFFC62D1F), borderRadius: BorderRadius.circular(10)),
          child: Text('$n', textAlign: TextAlign.center, style: const TextStyle(fontSize: 11.5, height: 1.3, fontWeight: FontWeight.w700, color: Colors.white)),
        ),
      ]);

/// Pilihan berbentuk pil yang turun baris (kelas, juz, dan sejenisnya).
class PilihPil<T> extends StatelessWidget {
  const PilihPil({super.key, required this.isi, required this.nilai, required this.pilih});
  final List<(T, String)> isi;
  final T? nilai;
  final void Function(T) pilih;

  @override
  Widget build(BuildContext context) => Wrap(spacing: 8, runSpacing: 0, children: [
        for (final (v, t) in isi)
          ChoiceChip(
            key: Key('pil-$v'),
            label: Text(t),
            selected: v == nilai,
            showCheckmark: false,
            onSelected: (_) => pilih(v),
            labelStyle: TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: v == nilai ? Colors.white : Warna.tinta),
            selectedColor: WarnaDasar.hijau,
            backgroundColor: Warna.kartu,
            side: BorderSide(color: v == nilai ? Warna.hijau : Warna.rel),
            shape: const StadiumBorder(),
          ),
      ]);
}

/// Deret angka ringkas (Stat di web): (label, nilai, keterangan, nada). Tanpa nada, warnanya bergantian hijau, biru, emas, ungu.
class DeretAngka extends StatelessWidget {
  const DeretAngka(this.isi, {super.key});
  final List<(String, String, String?, String?)> isi;

  @override
  Widget build(BuildContext context) => LayoutBuilder(builder: (context, b) {
        final kolom = MediaQuery.textScalerOf(context).scale(12) > 17 ? 2 : switch (isi.length) { 1 => 1, 2 || 4 => 2, _ => 3 };
        const urut = [Warna.hijau, Wt(0xFF1F56B5), Wt(0xFF8A5A00), Wt(0xFF5B32C5)];
        Widget kotak(int i) {
          final (l, v, k, n) = isi[i];
          return Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
            decoration: BoxDecoration(color: Tema.gelap ? const Color(0xFF26302A) : const Color(0xFFF0F6F2), borderRadius: BorderRadius.circular(14), border: Border.all(color: Tema.gelap ? const Color(0xFF445049) : const Color(0xFFD3E3D9))),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              TeksUtuh(l, rata: TextAlign.start, baris: null, gaya: const TextStyle(fontSize: 12, height: 1.25, color: Warna.redup, fontWeight: FontWeight.w600)),
              TeksUtuh(v, rata: TextAlign.start, baris: null, gaya: TextStyle(fontSize: 21, height: 1.3, letterSpacing: -.2, fontWeight: FontWeight.w700, color: n == null || n.isEmpty ? urut[i % 4] : warnaNada(n).$2, fontFeatures: const [FontFeature.tabularFigures()])),
              if (k != null && k.isNotEmpty) Text(k, style: const TextStyle(fontSize: 12, height: 1.35, fontWeight: FontWeight.w600, color: Warna.redup)),
            ]),
          );
        }

        return Column(children: [
          for (var i = 0; i < isi.length; i += kolom)
            Padding(
              padding: EdgeInsets.only(top: i > 0 ? 8 : 0),
              child: IntrinsicHeight(
                child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                  for (var j = i; j < i + kolom; j++) ...[if (j > i) const SizedBox(width: 8), Expanded(child: j < isi.length ? kotak(j) : const SizedBox())],
                ]),
              ),
            ),
        ]);
      });
}

class Batang extends StatelessWidget {
  const Batang(this.persen, {super.key, this.nada = 'green', this.tanda});
  final num persen;
  final String nada;
  final num? tanda; // garis rencana (persen)

  @override
  Widget build(BuildContext context) {
    final warna = switch (nada) { 'red' => WarnaDasar.lewat, 'gold' => Warna.emas, 'blue' => const Color(0xFF2F6FD0), _ => WarnaDasar.selesai };
    return LayoutBuilder(
      builder: (context, b) => SizedBox(
        height: 12,
        child: Stack(alignment: Alignment.centerLeft, children: [
          Container(height: 7, decoration: BoxDecoration(color: Warna.garisTipis, borderRadius: BorderRadius.circular(4))),
          TweenAnimationBuilder<double>(
            tween: Tween(begin: 0, end: (persen / 100).clamp(0, 1).toDouble()),
            duration: gerak(context, 500),
            curve: Curves.easeOutCubic,
            builder: (c, v, a) => Container(height: 7, width: b.maxWidth * v, decoration: BoxDecoration(color: warna, borderRadius: BorderRadius.circular(4))),
          ),
          if (tanda != null) Positioned(left: (b.maxWidth - 2) * (tanda! / 100).clamp(0, 1), child: Container(width: 2, height: 12, color: WarnaDasar.tinta)),
        ]),
      ),
    );
  }
}

/// Baris daftar yang bisa diketuk (Row di web).
class BarisDaftar extends StatelessWidget implements BarisBergaris {
  const BarisDaftar({super.key, required this.judul, this.ket, this.kanan, this.ketuk, this.ikon, this.nadaKet, this.depan, this.polos = false, this.bawah, this.panah = true});
  final bool panah; // tanda bisa diketuk di kanan
  final bool polos; // tanpa bulatan inisial
  final Widget? bawah; // tanda di bawah keterangan
  final Widget? depan; // pengganti ikon, mis. foto
  final String judul;
  final String? ket;
  final Widget? kanan;
  final VoidCallback? ketuk;
  final IconData? ikon;
  final Color? nadaKet;

  @override
  double get masuk => polos && ikon == null && depan == null ? 0 : 52;

  @override
  Widget build(BuildContext context) => Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: ketuk,
          borderRadius: BorderRadius.circular(12),
          child: ConstrainedBox(
            constraints: const BoxConstraints(minHeight: 56),
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 2),
              child: Row(children: [
                if (depan != null) ...[depan!, const SizedBox(width: 12)] else if (ikon != null) ...[
                  Container(width: 40, height: 40, decoration: BoxDecoration(color: const Wl(0xFFEAF3EE), borderRadius: BorderRadius.circular(12)), child: Icon(ikon, size: 20, color: Warna.hijau)),
                  const SizedBox(width: 12),
                ] else if (!polos) ...[BulatInisial(judul), const SizedBox(width: 12)],
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(judul, style: const TextStyle(fontSize: 15, height: 1.3, fontWeight: FontWeight.w700)),
                    if (ket != null && ket!.isNotEmpty) Text(ket!, style: TextStyle(fontSize: 13, height: 1.35, fontWeight: FontWeight.w600, color: nadaKet ?? Warna.redup)),
                    if (bawah != null) Padding(padding: const EdgeInsets.only(top: 4), child: bawah),
                  ]),
                ),
                if (kanan != null) ...[const SizedBox(width: 8), ConstrainedBox(constraints: BoxConstraints(maxWidth: MediaQuery.sizeOf(context).width * .36), child: kanan)],
                if (ketuk != null && panah) const Icon(Icons.chevron_right, size: 18, color: Wt(0xFF9AB0A5)),
              ]),
            ),
          ),
        ),
      );
}

/// Menu yang jarang dipakai setiap hari: baris polos di bawah kotak menu utama (MenuBaris di src/common.js).
class MenuBaris extends StatelessWidget {
  const MenuBaris(this.isi, {super.key});
  final List<({String judul, String ket, int angka, VoidCallback ketuk})> isi;

  @override
  Widget build(BuildContext context) => Kartu(anak: [
        for (final x in isi) BarisDaftar(key: Key('menu-${x.judul}'), polos: true, judul: x.judul, ket: x.ket, kanan: x.angka > 0 ? Pil('${x.angka}', nada: 'red') : null, ketuk: x.ketuk),
      ]);
}

({String judul, String ket, int angka, VoidCallback ketuk}) barisMenu(String judul, VoidCallback ketuk, {String ket = '', int angka = 0}) => (judul: judul, ket: ket, angka: angka, ketuk: ketuk);

/// Nomor peringkat dalam bulatan; tiga teratas emas.
class NomorUrut extends StatelessWidget {
  const NomorUrut(this.no, {super.key});
  final int no;

  @override
  Widget build(BuildContext context) => Container(
        width: 40,
        height: 40,
        alignment: Alignment.center,
        decoration: BoxDecoration(shape: BoxShape.circle, color: no <= 3 ? const Wl(0xFFFBEFD5) : const Wl(0xFFEAF3EE)),
        child: Text('$no', textScaler: TextScaler.noScaling, style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: no <= 3 ? const Wt(0xFF8A5A00) : Warna.hijau)),
      );
}

/// Bulatan muda berisi inisial nama (Avatar di web).
class BulatInisial extends StatelessWidget {
  const BulatInisial(this.nama, {super.key, this.ukuran = 40});
  final String nama;
  final double ukuran;

  static String huruf(String n) {
    final k = n.replaceFirst(RegExp(r'^(Ust\.|Ustdzh\.|\d+\.)\s*'), '').replaceFirst(RegExp(r'^(M\.?|Muhammad|Muhamad)\s+', caseSensitive: false), '').split(RegExp(r'\s+')).where((w) => RegExp(r'^\p{L}', unicode: true).hasMatch(w)).take(2);
    return k.isEmpty ? '?' : k.map((w) => w[0]).join().toUpperCase();
  }

  @override
  Widget build(BuildContext context) => ExcludeSemantics(
        child: Container(
          width: ukuran,
          height: ukuran,
          alignment: Alignment.center,
          decoration: const BoxDecoration(color: Wl(0xFFEAF3EE), shape: BoxShape.circle),
          child: Text(huruf(nama), textScaler: TextScaler.noScaling, style: TextStyle(fontSize: ukuran * .35, fontWeight: FontWeight.w700, color: Warna.hijau)),
        ),
      );
}

/// Baris "label: nilai".
class BarisNilai extends StatelessWidget implements BarisBergaris {
  const BarisNilai(this.label, this.nilai, {super.key, this.nada, this.kunci = false, this.ketuk});
  final VoidCallback? ketuk; // melihat asal angkanya
  final String label, nilai;
  final String? nada;
  final bool kunci; // bertanda gembok: hanya diubah Admin

  @override
  double get masuk => 0;

  @override
  Widget build(BuildContext context) {
    final isi = Padding(
        padding: const EdgeInsets.symmetric(vertical: 10),
        child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Expanded(flex: 2, child: Text.rich(TextSpan(text: label, children: [if (kunci) const WidgetSpan(alignment: PlaceholderAlignment.middle, child: Padding(padding: EdgeInsets.only(left: 4), child: Icon(Icons.lock_outline, size: 13, color: Warna.redup)))]), style: const TextStyle(fontSize: 14, height: 1.4, fontWeight: FontWeight.w600, color: Warna.redup))),
          const SizedBox(width: 10),
          Expanded(flex: 3, child: Text(nilai, textAlign: TextAlign.right, style: nilai == 'Belum diisi' ? const TextStyle(fontSize: 14, height: 1.4, fontWeight: FontWeight.w500, fontStyle: FontStyle.italic, color: Warna.redup) : TextStyle(fontSize: 14, height: 1.4, fontWeight: FontWeight.w600, color: nada == null ? Warna.tinta : warnaNada(nada!).$2))),
          if (ketuk != null) const Padding(padding: EdgeInsets.only(left: 6, top: 3), child: Icon(Icons.info_outline, size: 15, color: Warna.redup, semanticLabel: 'lihat asal angkanya')),
        ]),
      );
    return ketuk == null ? isi : InkWell(onTap: ketuk, borderRadius: BorderRadius.circular(10), child: isi);
  }
}

/// Isian teks berlabel.
class IsianTeks extends StatefulWidget {
  const IsianTeks({super.key, required this.label, required this.nilai, required this.ubah, this.petunjuk, this.contoh, this.baris = 1, this.angka = false, this.maks});
  final String label, nilai;
  final void Function(String) ubah;
  final String? petunjuk, contoh;
  final int baris;
  final bool angka;
  final int? maks;

  @override
  State<IsianTeks> createState() => _IsianTeksState();
}

class _IsianTeksState extends State<IsianTeks> {
  late final c = TextEditingController(text: widget.nilai);

  @override
  void didUpdateWidget(IsianTeks lama) {
    super.didUpdateWidget(lama);
    if (widget.nilai != lama.nilai && widget.nilai != c.text) c.text = widget.nilai;
  }

  @override
  void dispose() {
    c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(bottom: 12),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(widget.label, style: gayaLabelIsian),
          const SizedBox(height: 6),
          TextField(
            controller: c,
            style: const TextStyle(fontSize: 16, height: 1.4, fontWeight: FontWeight.w600, color: Warna.tinta),
            onChanged: widget.ubah,
            minLines: widget.baris,
            maxLines: widget.baris == 1 ? 1 : widget.baris + 4,
            maxLength: widget.maks,
            keyboardType: widget.angka ? TextInputType.number : (widget.baris > 1 ? TextInputType.multiline : TextInputType.text),
            inputFormatters: widget.angka ? [FilteringTextInputFormatter.digitsOnly] : null,
            textCapitalization: TextCapitalization.sentences,
            decoration: hiasIsian(widget.contoh).copyWith(counterText: ''),
          ),
          if (widget.petunjuk != null) Padding(padding: const EdgeInsets.only(top: 4), child: Text(widget.petunjuk!, style: const TextStyle(fontSize: 12, height: 1.4, fontWeight: FontWeight.w600, color: Warna.redup))),
        ]),
      );
}

/// Label di atas kotak isian (.field>span di web).
const gayaLabelIsian = TextStyle(fontSize: 13, height: 1.4, letterSpacing: -.09, fontWeight: FontWeight.w700, color: Warna.tinta);

InputDecoration hiasIsian([String? contoh]) => InputDecoration(
      hintText: contoh,
      hintStyle: const TextStyle(color: Wt(0xFF6A7A71), fontSize: 16, height: 1.4, fontWeight: FontWeight.w500),
      isDense: true,
      filled: true,
      fillColor: Warna.isian,
      contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
      enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: BorderSide(color: Warna.tepiIsian, width: 1.5)),
      focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: Warna.hijau, width: 1.8)),
      border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
    );

/// Kotak angka 0–100. Kotak kosong diberi warna supaya mudah terlihat.
class KotakAngka extends StatefulWidget {
  const KotakAngka({super.key, required this.nilai, required this.ubah, required this.label, this.maks = 100, this.lebar = 66});
  final num? nilai;
  final void Function(int?) ubah;
  final String label;
  final int maks;
  final double lebar;

  @override
  State<KotakAngka> createState() => _KotakAngkaState();
}

class _KotakAngkaState extends State<KotakAngka> {
  static String _t(num? v) => v == null ? '' : (v == v.toInt() ? '${v.toInt()}' : '$v');
  late final c = TextEditingController(text: _t(widget.nilai));

  @override
  void didUpdateWidget(KotakAngka lama) {
    super.didUpdateWidget(lama);
    if (widget.nilai != lama.nilai && num.tryParse(c.text) != widget.nilai) c.text = _t(widget.nilai);
  }

  @override
  void dispose() {
    c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => SizedBox(
        width: widget.lebar,
        child: TextField(
          controller: c,
          textAlign: TextAlign.center,
          keyboardType: TextInputType.number,
          textInputAction: TextInputAction.next,
          inputFormatters: [FilteringTextInputFormatter.digitsOnly, LengthLimitingTextInputFormatter(3)],
          style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w700),
          onChanged: (s) {
            var v = int.tryParse(s);
            if (v != null && v > widget.maks) {
              v = widget.maks;
              c.value = TextEditingValue(text: '$v', selection: TextSelection.collapsed(offset: '$v'.length));
            }
            widget.ubah(v);
          },
          decoration: hiasIsian('–').copyWith(
            semanticCounterText: widget.label,
            contentPadding: const EdgeInsets.symmetric(horizontal: 4, vertical: 11),
            fillColor: widget.nilai == null ? const Wl(0xFFFFF6E3) : Warna.kartu,
            enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: BorderSide(color: widget.nilai == null ? const Wg(0xFFEBCF93) : Warna.rel)),
          ),
        ),
      );
}

/// Pilih tanggal; hasil "YYYY-MM-DD".
class IsianTanggal extends StatelessWidget {
  const IsianTanggal({super.key, required this.label, required this.nilai, required this.ubah, this.dari = '2025-01-01', this.sampai = '2030-12-31', this.petunjuk});
  final String label, nilai, dari, sampai;
  final String? petunjuk;
  final void Function(String) ubah;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(bottom: 12),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(label, style: gayaLabelIsian),
          const SizedBox(height: 6),
          TombolIsian(
            kosong: nilai.isEmpty,
            teks: nilai.isEmpty ? 'Pilih tanggal' : L.fmtTgl(nilai),
            ikon: Icons.calendar_today_outlined,
            ketuk: () async {
              final d0 = DateTime.parse(dari), d1 = DateTime.parse(sampai);
              var k = DateTime.tryParse(nilai) ?? DateTime.parse(L.today());
              if (k.isBefore(d0)) k = d0;
              if (k.isAfter(d1)) k = d1;
              final d = await showDatePicker(context: context, initialDate: k, firstDate: d0, lastDate: d1, helpText: label);
              if (d != null) ubah('${d.year}-${'${d.month}'.padLeft(2, '0')}-${'${d.day}'.padLeft(2, '0')}');
            },
          ),
          if (petunjuk != null) Padding(padding: const EdgeInsets.only(top: 4), child: Text(petunjuk!, style: const TextStyle(fontSize: 12, height: 1.4, fontWeight: FontWeight.w600, color: Warna.redup))),
        ]),
      );
}

/// Dua isian berdampingan; bersusun bila layar sempit atau hurufnya besar.
class DuaKolom extends StatelessWidget {
  const DuaKolom(this.a, this.b, {super.key, this.kiri = 1, this.kanan = 1});
  final Widget a, b;
  final int kiri, kanan;

  @override
  Widget build(BuildContext context) => MediaQuery.sizeOf(context).width < 350 || MediaQuery.textScalerOf(context).scale(10) > 11.5
      ? Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [a, b])
      : Row(crossAxisAlignment: CrossAxisAlignment.start, children: [Expanded(flex: kiri, child: a), const SizedBox(width: 10), Expanded(flex: kanan, child: b)]);
}

const tanpaWa = 'Nomor WA Bunda/Wali belum diisi, jadi kabarnya belum bisa dikirim lewat WhatsApp.';

/// Kotak isian yang membuka pemilih (tanggal, jam, santri).
class TombolIsian extends StatelessWidget {
  const TombolIsian({super.key, required this.teks, required this.ketuk, this.ikon = Icons.expand_more, this.kosong = false});
  final bool kosong; // belum dipilih: tulisannya redup
  final String teks;
  final VoidCallback ketuk;
  final IconData ikon;

  @override
  Widget build(BuildContext context) => Material(
        color: Warna.isian,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14), side: BorderSide(color: Warna.tepiIsian, width: 1.5)),
        child: InkWell(
          borderRadius: BorderRadius.circular(14),
          onTap: ketuk,
          child: ConstrainedBox(
            constraints: const BoxConstraints(minHeight: 50),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
              child: Row(children: [Expanded(child: Text(teks, style: TextStyle(fontSize: 16, height: 1.3, fontWeight: kosong ? FontWeight.w500 : FontWeight.w600, color: kosong ? Warna.redup : null))), Icon(ikon, size: 20, color: Warna.redup)]),
            ),
          ),
        ),
      );
}

/// Judul lembar bawah dengan tombol tutup (.sheet-h di web).
class KepalaLembar extends StatelessWidget {
  const KepalaLembar(this.judul, {super.key});
  final String judul;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(bottom: 4),
        child: Row(children: [
          Expanded(child: Text(judul, style: const TextStyle(fontSize: 17, height: 1.4, letterSpacing: -.2, fontWeight: FontWeight.w700))),
          Transform.translate(offset: const Offset(12, 0), child: IconButton(tooltip: 'Tutup', onPressed: () => Navigator.of(context).maybePop(), icon: const Icon(Icons.close, size: 22, color: Warna.redup))),
        ]),
      );
}

/// Lembar bawah berjudul; isinya bisa digulir dan naik bersama papan ketik.
Future<T?> lembar<T>(BuildContext context, String judul, List<Widget> Function(BuildContext, StateSetter) isi) => showModalBottomSheet<T>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (context) => StatefulBuilder(
        builder: (context, set) => Padding(
          padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(context).bottom),
          child: SingleChildScrollView(
            padding: const EdgeInsets.fromLTRB(20, 0, 20, 20),
            child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              KepalaLembar(judul),
              ...isi(context, set),
            ]),
          ),
        ),
      ),
    );

/// Baris yang bisa digeser ke kiri untuk dihapus dari daftar di HP ini.
class GeserBuang extends StatelessWidget {
  const GeserBuang({required Key super.key, required this.buang, required this.child});
  final VoidCallback buang;
  final Widget child;

  @override
  Widget build(BuildContext context) => Dismissible(
        key: key!,
        direction: DismissDirection.endToStart,
        onDismissed: (_) => buang(),
        background: Container(
          color: WarnaDasar.merah,
          alignment: Alignment.centerRight,
          padding: const EdgeInsets.symmetric(horizontal: 20),
          child: const Row(mainAxisSize: MainAxisSize.min, children: [Icon(Icons.delete_outline, color: Colors.white), SizedBox(width: 6), Text('Hapus', style: TextStyle(color: Colors.white, fontWeight: FontWeight.w700))]),
        ),
        child: child,
      );
}

/// Pesan singkat dengan tombol Urungkan.
void pesanUrung(BuildContext context, String teks, VoidCallback urung) => ScaffoldMessenger.of(context)
  ..hideCurrentSnackBar()
  ..showSnackBar(SnackBar(content: Text(teks), action: SnackBarAction(label: 'Urungkan', onPressed: urung)));

/// Petunjuk berbingkai hijau muda di atas isi (.hint di web).
class Petunjuk extends StatelessWidget {
  const Petunjuk(this.teks, {super.key});
  final String teks;

  @override
  Widget build(BuildContext context) => Container(
        margin: const EdgeInsets.only(bottom: 12),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
        decoration: BoxDecoration(color: Tema.gelap ? const Color(0xFF28352D) : const Color(0xFFEAF4EE), borderRadius: BorderRadius.circular(14), border: Border.all(color: Tema.gelap ? const Color(0xFF445249) : const Color(0xFFCFE3D6))),
        child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          const Padding(padding: EdgeInsets.only(top: 1), child: Icon(Icons.info_outline, size: 17, color: Warna.hijau)),
          const SizedBox(width: 9),
          Expanded(child: Text(teks, style: TextStyle(fontSize: 13, height: 1.5, fontWeight: FontWeight.w600, color: Tema.gelap ? const Color(0xFFCFE2D7) : const Color(0xFF1E3528)))),
        ]),
      );
}

/// Kotak peringatan bergaris tepi kiri: emas = terkunci, biru = keterangan (.lockbox di web).
class KotakKunci extends StatelessWidget {
  const KotakKunci(this.teks, {super.key, this.info = false, this.ikon});
  final String teks;
  final bool info;
  final IconData? ikon;

  @override
  Widget build(BuildContext context) {
    final g = Tema.gelap;
    final (dasar, warna, tepi) = info ? (g ? const Color(0xFF1B2A3F) : const Color(0xFFE8F1FD), g ? const Color(0xFFBFD6F6) : const Color(0xFF1F4E8C), const Color(0xFF4B8DF0)) : (g ? const Color(0xFF3E341F) : const Color(0xFFFCF0D4), g ? const Color(0xFFF3DBAB) : const Color(0xFF6E4700), Warna.emas);
    return Container(
      width: double.infinity,
      margin: const EdgeInsets.only(bottom: 12),
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(color: dasar, borderRadius: BorderRadius.circular(12)),
      child: Container(
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(border: Border(left: BorderSide(color: tepi, width: 4))),
        child: Row(children: [
          Icon(ikon ?? (info ? Icons.info_outline : Icons.lock_outline), size: 20, color: warna),
          const SizedBox(width: 10),
          Expanded(child: Text(teks, style: TextStyle(fontSize: 14, height: 1.4, fontWeight: FontWeight.w600, color: warna))),
        ]),
      ),
    );
  }
}

class Catatan extends StatelessWidget {
  const Catatan(this.teks, {super.key});
  final String teks;

  @override
  Widget build(BuildContext context) => Padding(padding: const EdgeInsets.fromLTRB(4, 0, 4, 12), child: Text(teks, style: const TextStyle(fontSize: 12.4, height: 1.4, fontWeight: FontWeight.w600, color: Warna.redup)));
}

/// Perhatian berwarna emas di atas isi.
class Perhatian extends StatelessWidget {
  const Perhatian(this.teks, {super.key, this.aksi, this.ketuk});
  final String teks;
  final String? aksi;
  final VoidCallback? ketuk;

  @override
  Widget build(BuildContext context) => Container(
        margin: const EdgeInsets.only(bottom: 12),
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(color: const Wl(0xFFFFF6E3), borderRadius: BorderRadius.circular(16), border: Border.all(color: const Wg(0xFFF0DCAC))),
        child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          const Icon(Icons.info_outline, size: 20, color: Wt(0xFF8F5F00)),
          const SizedBox(width: 10),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(teks, style: const TextStyle(fontSize: 13.5, height: 1.4)),
              if (aksi != null) TextButton(onPressed: ketuk, style: TextButton.styleFrom(padding: EdgeInsets.zero, minimumSize: const Size(48, 40)), child: Text(aksi!)),
            ]),
          ),
        ]),
      );
}

/// Bagian kecil di dalam layar lain yang membutuhkan data hidup; kosong selama data belum siap.
class DenganToko extends StatefulWidget {
  const DenganToko({super.key, required this.kol, required this.isi});
  final List<String> kol;
  final Widget Function(BuildContext) isi;

  @override
  State<DenganToko> createState() => _DenganTokoState();
}

class _DenganTokoState extends State<DenganToko> {
  bool siap = false;

  @override
  void initState() {
    super.initState();
    Toko.i.siapkan(widget.kol).then((_) {
      if (mounted) setState(() => siap = true);
    }, onError: (Object e) => debugPrint('$e'));
  }

  @override
  Widget build(BuildContext context) => !siap ? const SizedBox.shrink() : ListenableBuilder(listenable: Toko.i, builder: (c, _) => widget.isi(c));
}

/// Tanya sebelum menyimpan atau menghapus; true = lanjut.
Future<bool> tanya(BuildContext context, String judul, String isi, String ya) async =>
    await showDialog<bool>(
      context: context,
      builder: (c) => AlertDialog(
        title: Text(judul),
        content: Text(isi),
        actions: [
          TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('Batal')),
          FilledButton(key: const Key('ya'), onPressed: () => Navigator.pop(c, true), child: Text(ya)),
        ],
      ),
    ) ??
    false;
