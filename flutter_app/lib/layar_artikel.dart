// Artikel Islami: gaya majalah (sorotan, untuk Anda, rak per kategori), simpanan, dan bagikan sebagai gambar. Isi artikel dibaca di situs lembaganya.
import 'dart:async';
import 'dart:io';
import 'dart:math' as math;
import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:flutter/services.dart' show rootBundle;
import 'package:path_provider/path_provider.dart';
import 'package:share_plus/share_plus.dart';
import 'package:url_launcher/url_launcher.dart';

import 'alat_layar.dart';
import 'bagian.dart';
import 'kajian.dart';
import 'layar_video.dart' show DeretKategori, FiqihDariJudul, KerangkaKajian, KotakCari;
import 'material.dart';
import 'memori.dart';
import 'tema.dart';

void bukaArtikel(BuildContext context, Artikel a) => buka(context, LayarArtikelIsi(a: a));

/// Foto dari situsnya, foto bawaan berlisensi bebas, atau warna kategorinya.
class SampulArtikel extends StatelessWidget {
  const SampulArtikel(this.a, {super.key, this.rasio = 16 / 9, this.sudut = 14, this.sumber = false, this.sisi});
  final Artikel a;
  final double? sisi; // lebar tampilnya bila kecil
  final double rasio, sudut;
  final bool sumber;

  @override
  Widget build(BuildContext context) {
    final f = ArtikelIslami.fotoDari(a);
    Widget gambar(String u, Widget lain) => Image(image: gambarPas(context, u.startsWith('https://') ? NetworkImage(u) : FotoSitus(u), sisi ?? math.min(MediaQuery.sizeOf(context).width, 640) / 1.8), fit: BoxFit.cover, excludeFromSemantics: true, errorBuilder: (_, __, ___) => lain);
    final warna = DecoratedBox(
      decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [warnaKajian(a.kategori), warnaKajianTua(a.kategori)])),
      child: const Center(child: Icon(Icons.auto_stories_outlined, color: Color(0xCCF6E3A8), size: 34)),
    );
    final bawaan = f == null ? warna : gambar(ArtikelIslami.alamatFoto(f), warna);
    return AspectRatio(
      aspectRatio: rasio,
      child: ClipRRect(
        borderRadius: BorderRadius.circular(sudut),
        child: Stack(fit: StackFit.expand, children: [
          ColoredBox(color: warnaKajianTua(a.kategori)),
          a.gambar.startsWith('https://') ? gambar(a.gambar, bawaan) : bawaan,
          if (sumber) Positioned(left: 8, bottom: 8, child: Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3), decoration: BoxDecoration(color: Colors.black54, borderRadius: BorderRadius.circular(8)), child: Text(namaSitus(a.sumber), textScaler: TextScaler.noScaling, style: const TextStyle(fontSize: 12, color: Colors.white, fontWeight: FontWeight.w600)))),
        ]),
      ),
    );
  }
}

class _Tanda extends StatelessWidget {
  const _Tanda(this.a);
  final Artikel a;
  @override
  Widget build(BuildContext context) => Text.rich(
        TextSpan(children: [
          WidgetSpan(alignment: PlaceholderAlignment.middle, child: Container(width: 8, height: 8, margin: const EdgeInsets.only(right: 6), decoration: BoxDecoration(color: warnaKajian(a.kategori), shape: BoxShape.circle))),
          TextSpan(text: a.namaKategori),
          if (ArtikelIslami.dibaca(a.i)) const TextSpan(text: '  Sudah dibaca', style: TextStyle(fontWeight: FontWeight.w400)) else if (a.baru) const TextSpan(text: '  Baru', style: TextStyle(fontWeight: FontWeight.w700, color: Warna.hijau)),
        ]),
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600, color: Warna.redup),
      );
}

class BarisArtikel extends StatelessWidget {
  const BarisArtikel(this.a, {super.key});
  final Artikel a;
  @override
  Widget build(BuildContext context) => InkWell(
        key: Key('artikel-${a.i}'),
        onTap: () => bukaArtikel(context, a),
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 10),
          child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            SizedBox(width: 88, child: SampulArtikel(a, rasio: 1, sisi: 88)),
            const SizedBox(width: 13),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                _Tanda(a),
                const SizedBox(height: 2),
                Text(a.judul, maxLines: 3, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 15, height: 1.35, fontWeight: FontWeight.w600, color: ArtikelIslami.dibaca(a.i) ? Warna.redup : Warna.tinta)),
                const SizedBox(height: 2),
                Text(a.asal, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
              ]),
            ),
          ]),
        ),
      );
}

class _Sorot extends StatelessWidget {
  const _Sorot(this.a);
  final Artikel a;
  @override
  Widget build(BuildContext context) => InkWell(
        borderRadius: BorderRadius.circular(18),
        onTap: () => bukaArtikel(context, a),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          SampulArtikel(a, sudut: 18),
          const SizedBox(height: 10),
          _Tanda(a),
          const SizedBox(height: 3),
          Text(a.judul, maxLines: 3, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 18, height: 1.3, fontWeight: FontWeight.w700)),
          const SizedBox(height: 3),
          Text(a.asal, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
        ]),
      );
}

/// Lima artikel terbaru, digeser satu layar penuh.
class _SorotanArtikel extends StatefulWidget {
  const _SorotanArtikel(this.l);
  final List<Artikel> l;
  @override
  State<_SorotanArtikel> createState() => _SorotanArtikelState();
}

class _SorotanArtikelState extends State<_SorotanArtikel> {
  int i = 0;
  @override
  Widget build(BuildContext context) => LayoutBuilder(
        builder: (context, b) => Column(children: [
          SizedBox(
            height: b.maxWidth * 9 / 16 + 18 + MediaQuery.textScalerOf(context).scale(112),
            child: PageView(onPageChanged: (x) => setState(() => i = x), children: [for (final a in widget.l) _Sorot(a)]),
          ),
          Row(mainAxisAlignment: MainAxisAlignment.center, children: [
            for (var j = 0; j < widget.l.length; j++) AnimatedContainer(duration: gerak(context, 200), width: j == i ? 18 : 7, height: 7, margin: const EdgeInsets.symmetric(horizontal: 3), decoration: BoxDecoration(color: j == i ? WarnaDasar.hijau : Warna.rel, borderRadius: BorderRadius.circular(4))),
          ]),
        ]),
      );
}

class LayarArtikel extends StatefulWidget {
  const LayarArtikel({super.key, this.kategori = ''});
  final String kategori;
  @override
  State<LayarArtikel> createState() => _LayarArtikelState();
}

class _LayarArtikelState extends State<LayarArtikel> {
  late String k = widget.kategori;
  String q = '';

  Widget _judul(String t, {String ket = '', VoidCallback? semua}) => Padding(
        padding: const EdgeInsets.only(top: 20, bottom: 6),
        child: Row(children: [
          Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(t, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700)), if (ket.isNotEmpty) Text(ket, style: const TextStyle(fontSize: 13, color: Warna.redup))])),
          if (semua != null) TextButton(onPressed: semua, child: const Text('Lihat semua')),
        ]),
      );

  void _tambah() {
    var u = '', j = '', kat = 'hikmah';
    lembar<void>(context, 'Tambah artikel', (x, set) {
      final s = sumberTautan(u);
      return [
        const Text('Tempel tautan artikel dari situs lembaga resmi, misalnya NU Online (nu.or.id) atau MUI (mui.or.id).', style: TextStyle(color: Warna.redup, height: 1.5)),
        const SizedBox(height: 12),
        IsianTeks(label: 'Tautan artikel', nilai: u, contoh: 'https://www.nu.or.id/…', ubah: (v) => set(() => u = v), petunjuk: u.trim().isEmpty ? null : s.isEmpty ? 'Situs ini belum ada di daftar lembaga resmi.' : 'Sumber: ${namaSitus(s)}'),
        IsianTeks(label: 'Judul artikel', nilai: j, contoh: 'Salin judul dari halaman artikel', maks: 200, ubah: (v) => j = v),
        PilihPil<String>(isi: [for (final e in kategoriKajian.entries) (e.key, e.value)], nilai: kat, pilih: (v) => set(() => kat = v)),
        const SizedBox(height: 14),
        TombolUtama(
          teks: 'Tambahkan',
          ketuk: () async {
            String p;
            try {
              p = await ArtikelIslami.tambah(u, j, kat);
            } catch (e) {
              debugPrint('$e');
              p = 'Gagal menyimpan. Periksa sinyal lalu coba lagi.';
            }
            if (!x.mounted) return;
            if (p.isEmpty) Navigator.pop(x);
            pesan(context, p.isEmpty ? 'Artikel ditambahkan' : p);
          },
        ),
      ];
    });
  }

  void _kredit() => lembar<void>(context, 'Kredit foto sampul', (c, _) => [
        const Text('Foto ilustrasi sampul dari Wikimedia Commons dengan lisensi bebas. Ketuk untuk melihat sumbernya.', style: TextStyle(color: Warna.redup, height: 1.5)),
        const SizedBox(height: 8),
        for (final f in ArtikelIslami.foto.values.expand((x) => x)) BarisDaftar(judul: f.oleh, ket: f.lisensi, ikon: Icons.photo_outlined, ketuk: () => bukaTautan(c, f.sumber)),
      ]);

  @override
  Widget build(BuildContext context) => KerangkaKajian(
        judul: 'Artikel Islami',
        kol: 'artikel',
        kunci: k,
        kanan: kelolaKajian ? IconButton(tooltip: 'Tambah artikel', onPressed: _tambah, icon: const Icon(Icons.add, color: Colors.white)) : null,
        atas: (context) {
          final jml = ArtikelIslami.hitung(ArtikelIslami.semua);
          return Column(children: [
            Padding(padding: const EdgeInsets.fromLTRB(14, 12, 14, 6), child: KotakCari(contoh: 'Cari artikel', ubah: (v) => setState(() => q = v))),
            DeretKategori(nilai: k, pilih: (v) => setState(() => k = v), isi: [('', 'Terkini'), for (final e in kategoriKajian.entries) if ((jml[e.key] ?? 0) > 0) (e.key, e.value), ('simpan', 'Tersimpan')]),
          ]);
        },
        butir: (context) {
          final n = q.trim().toLowerCase(), semua = ArtikelIslami.semua, l = [
            for (final a in k == 'simpan' ? ArtikelIslami.tersimpan : semua)
              if ((k.isEmpty || k == 'simpan' || a.kategori == k) && (n.isEmpty || '${a.judul} ${namaSitus(a.sumber)} ${a.namaKategori}'.toLowerCase().contains(n))) a,
          ];
          final kaki = [
            (BuildContext _) => Padding(
                  padding: const EdgeInsets.only(top: 18),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    const Text('Artikel ditulis dan dimiliki lembaga sumbernya. MuawanahQu hanya menampilkan judul dan tautannya.', style: TextStyle(fontSize: 12.5, height: 1.5, color: Warna.redup)),
                    TextButton(style: TextButton.styleFrom(padding: EdgeInsets.zero), onPressed: _kredit, child: const Text('Kredit foto sampul')),
                  ]),
                ),
          ];
          if (l.isEmpty) {
            return [
              (_) => Keadaan(k == 'simpan' ? 'Belum ada artikel tersimpan. Ketuk Simpan di halaman artikel.' : n.isNotEmpty ? 'Tidak ada artikel yang cocok.' : 'Belum ada artikel di kategori ini. Artikel baru diambil otomatis tiap 3 jam.', ikon: k == 'simpan' ? Icons.bookmark_outline : Icons.search),
              ...kaki,
            ];
          }
          if (k.isEmpty && n.isEmpty) {
            final jml = ArtikelIslami.hitung(semua), ua = ArtikelIslami.untukAnda(kecuali: {for (final a in l.take(11)) a.i});
            return [
              (_) => Padding(padding: const EdgeInsets.only(top: 6), child: _SorotanArtikel(l.take(5).toList())),
              if (ua.length > 1) ...[(_) => _judul('Untuk Anda', ket: 'Dari tema yang sering Anda baca: ${ArtikelIslami.minat.map((x) => kategoriKajian[x]).join(' dan ')}'), for (final a in ua) (_) => BarisArtikel(a)],
              if (l.length > 5) (_) => _judul('Terbaru'),
              for (final a in l.skip(5).take(6)) (_) => BarisArtikel(a),
              for (final e in kategoriKajian.entries)
                if ((jml[e.key] ?? 0) > 1) ...[
                  (_) => _judul(e.value, semua: () => setState(() => k = e.key)),
                  (c) => SizedBox(
                        height: 128 + MediaQuery.textScalerOf(c).scale(62),
                        child: ListView(scrollDirection: Axis.horizontal, children: [
                          for (final a in semua.where((x) => x.kategori == e.key).take(8))
                            Padding(
                              padding: const EdgeInsets.only(right: 12),
                              child: SizedBox(
                                width: 210,
                                child: InkWell(
                                  onTap: () => bukaArtikel(c, a),
                                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                                    SampulArtikel(a),
                                    const SizedBox(height: 7),
                                    Text(a.judul, maxLines: 2, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 14, height: 1.3, fontWeight: FontWeight.w600, color: ArtikelIslami.dibaca(a.i) ? Warna.redup : Warna.tinta)),
                                    Text(a.asal, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12.5, height: 1.4, color: Warna.redup)),
                                  ]),
                                ),
                              ),
                            ),
                        ]),
                      ),
                ],
              if (l.length > 11) (_) => _judul('Semua artikel'),
              for (final a in l.skip(11)) (_) => BarisArtikel(a),
              ...kaki,
            ];
          }
          final lembaga = {for (final a in l) a.sumber}.length;
          return [
            if (kategoriKajian.containsKey(k) && n.isEmpty)
              (_) => Container(
                    margin: const EdgeInsets.only(top: 8, bottom: 6),
                    padding: const EdgeInsets.all(16),
                    decoration: BoxDecoration(borderRadius: BorderRadius.circular(18), gradient: LinearGradient(colors: [warnaKajianTua(k), warnaKajian(k)])),
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text(kategoriKajian[k]!, style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w700, color: Colors.white)),
                      Text(ketKategori[k] ?? '', style: const TextStyle(fontSize: 14, height: 1.45, color: Colors.white)),
                      const SizedBox(height: 6),
                      Text('${l.length} artikel dari $lembaga lembaga', style: const TextStyle(fontSize: 13, color: Color(0xFFF6E3A8))),
                    ]),
                  ),
            for (final a in l) (_) => BarisArtikel(a),
            ...kaki,
          ];
        },
      );
}

class LayarArtikelIsi extends StatefulWidget {
  const LayarArtikelIsi({super.key, required this.a});
  final Artikel a;
  @override
  State<LayarArtikelIsi> createState() => _LayarArtikelIsiState();
}

class _LayarArtikelIsiState extends State<LayarArtikelIsi> {
  Artikel get a => widget.a;
  bool sibuk = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => ArtikelIslami.tandaiDibaca(a));
  }

  Future<void> _baca() async {
    final u = Uri.tryParse(a.alamat);
    final jadi = u != null && u.scheme == 'https' && await launchUrl(u, mode: LaunchMode.inAppBrowserView).catchError((_) => false);
    if (!jadi && mounted) await bukaTautan(context, a.alamat);
  }

  Future<void> _kirimGambar() async {
    setState(() => sibuk = true);
    try {
      final f = File('${(await getTemporaryDirectory()).path}/Artikel.png');
      await f.writeAsBytes(await gambarArtikel(a), flush: true);
      await SharePlus.instance.share(ShareParams(files: [XFile(f.path, mimeType: 'image/png')], text: '${a.judul}\n(${namaSitus(a.sumber)})\n${a.alamat}'));
    } catch (e) {
      debugPrint('$e');
      if (mounted) pesan(context, 'Gambar belum bisa dibuat. Coba lagi.');
    }
    if (mounted) setState(() => sibuk = false);
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: a.namaKategori,
        sub: () => namaSitus(a.sumber),
        kol: const ['artikel'],
        kanan: IconButton(tooltip: 'Bagikan', onPressed: () => SharePlus.instance.share(ShareParams(text: '${a.judul} (${namaSitus(a.sumber)})\n${a.alamat}')), icon: const Icon(Icons.share_outlined, color: Colors.white)),
        isi: (context) {
          final f = a.gambar.isEmpty ? ArtikelIslami.fotoDari(a) : null, terkait = ArtikelIslami.terkait(a);
          return [
            ListenableBuilder(
              listenable: kajianBerubah,
              builder: (context, _) {
                final simpan = ArtikelIslami.disimpan(a.i);
                return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                  SampulArtikel(a, sudut: 20),
                  Padding(
                    padding: const EdgeInsets.only(top: 5),
                    child: InkWell(onTap: f == null ? null : () => bukaTautan(context, f.sumber), child: Text(f == null ? 'Foto: ${namaSitus(a.sumber)}' : 'Foto: ${f.oleh}, ${f.lisensi}, Wikimedia Commons', style: const TextStyle(fontSize: 12, color: Warna.redup))),
                  ),
                  const SizedBox(height: 12),
                  _Tanda(a),
                  const SizedBox(height: 4),
                  Text(a.judul, key: const Key('judul-artikel'), style: const TextStyle(fontSize: 22, height: 1.3, fontWeight: FontWeight.w700)),
                  const SizedBox(height: 6),
                  Text([namaSitus(a.sumber), a.host, tglKajian(a.waktu)].where((x) => x.isNotEmpty).join(', '), style: const TextStyle(fontSize: 13, color: Warna.redup)),
                  const SizedBox(height: 14),
                  TombolUtama(teks: 'Baca artikel', ikon: Icons.menu_book_outlined, ketuk: _baca),
                  Padding(padding: const EdgeInsets.only(top: 8), child: Text('Dibuka dari situs resmi ${namaSitus(a.sumber)}. Tutup halamannya untuk kembali ke aplikasi.', style: const TextStyle(fontSize: 13, height: 1.45, color: Warna.redup))),
                  const SizedBox(height: 8),
                  Wrap(spacing: 8, runSpacing: 4, children: [
                    OutlinedButton.icon(key: const Key('simpan-artikel'), onPressed: () => pesan(context, ArtikelIslami.gantiSimpan(a) ? 'Artikel disimpan' : 'Dihapus dari Tersimpan'), icon: Icon(simpan ? Icons.bookmark : Icons.bookmark_outline, size: 19), label: Text(simpan ? 'Tersimpan' : 'Simpan')),
                    OutlinedButton.icon(onPressed: sibuk ? null : _kirimGambar, icon: const Icon(Icons.image_outlined, size: 19), label: Text(sibuk ? 'Menyiapkan…' : 'Kirim gambar')),
                  ]),
                ]);
              },
            ),
            FiqihDariJudul(a.judul),
            if (a.manual && kelolaKajian)
              TextButton.icon(
                onPressed: () async {
                  if (!await tanya(context, 'Hapus artikel ini dari daftar?', 'Hanya tautannya yang dihapus dari aplikasi.', 'Hapus')) return;
                  try {
                    await ArtikelIslami.hapus(a.i);
                    if (context.mounted) {
                      pesan(context, 'Artikel dihapus');
                      Navigator.pop(context);
                    }
                  } catch (e) {
                    debugPrint('$e');
                    if (context.mounted) pesan(context, 'Gagal menghapus.');
                  }
                },
                icon: const Icon(Icons.delete_outline, color: Warna.lewat),
                label: const Text('Hapus dari daftar artikel', style: TextStyle(color: Warna.lewat)),
              ),
            if (terkait.isNotEmpty) ...[
              const Padding(padding: EdgeInsets.only(top: 20, bottom: 4), child: Text('Artikel terkait', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700))),
              for (final x in terkait) BarisArtikel(x),
            ],
          ];
        },
      );
}

Future<ui.Image?> _muatGambar(ImageProvider p) {
  final c = Completer<ui.Image?>(), s = p.resolve(ImageConfiguration.empty);
  late final ImageStreamListener l;
  void selesai(ui.Image? g) {
    if (!c.isCompleted) c.complete(g);
    s.removeListener(l);
  }

  l = ImageStreamListener((i, _) => selesai(i.image), onError: (_, __) => selesai(null));
  s.addListener(l);
  return c.future.timeout(const Duration(seconds: 8), onTimeout: () => null);
}

/// Gambar 1080×1350 untuk grup WhatsApp: sampul, judul, sumber, dan nama aplikasi.
Future<Uint8List> gambarArtikel(Artikel a) async {
  const w = 1080.0, h = 1350.0;
  final foto = ArtikelIslami.fotoDari(a), sampul = foto == null ? null : await _muatGambar(FotoSitus(ArtikelIslami.alamatFoto(foto))), logo = await _muatGambar(MemoryImage((await rootBundle.load('assets/logo.png')).buffer.asUint8List()));
  final rekam = ui.PictureRecorder(), c = Canvas(rekam), tua = warnaKajianTua(a.kategori);
  TextPainter teks(String t, double besar, FontWeight tebal, Color warna, {int baris = 1, double lebar = w - 144}) =>
      TextPainter(text: TextSpan(text: t, style: TextStyle(fontFamily: 'Inter', fontSize: besar, height: 1.22, fontWeight: tebal, color: warna)), textDirection: TextDirection.ltr, maxLines: baris, ellipsis: '…')..layout(maxWidth: lebar);
  Paint turun(double y1, double y2, List<Color> l, [List<double>? di]) => Paint()..shader = ui.Gradient.linear(Offset(0, y1), Offset(0, y2), l, di);
  c.drawRect(const Rect.fromLTWH(0, 0, w, h), turun(0, h, [warnaKajian(a.kategori), tua, const Color(0xFF0B1F18)], const [0, .55, 1]));
  final judul = teks(a.judul, 58, FontWeight.w700, Colors.white, baris: 6), fh = (h - 120 - 200 - judul.height).clamp(560.0, 880.0);
  if (sampul != null) {
    final r = math.max(w / sampul.width, fh / sampul.height), sw = w / r, sh = fh / r;
    c.drawImageRect(sampul, Rect.fromLTWH((sampul.width - sw) / 2, (sampul.height - sh) / 2, sw, sh), Rect.fromLTWH(0, 0, w, fh), Paint()..filterQuality = FilterQuality.high);
  }
  c.drawRect(Rect.fromLTWH(0, 0, w, fh + 2), turun(fh * .35, fh + 2, [tua.withValues(alpha: 0), tua]));
  c.drawRect(const Rect.fromLTWH(0, 0, w, 180), turun(0, 180, const [Color(0x73000000), Color(0x00000000)]));
  if (logo != null) c.drawImageRect(logo, Rect.fromLTWH(0, 0, logo.width.toDouble(), logo.height.toDouble()), const Rect.fromLTWH(64, 52, 76, 76), Paint()..filterQuality = FilterQuality.high);
  teks('MuawanahQu', 34, FontWeight.w700, Colors.white).paint(c, const Offset(156, 54));
  teks('Artikel Islami pilihan', 24, FontWeight.w400, const Color(0xE6FFFFFF)).paint(c, const Offset(156, 96));
  if (foto != null && sampul != null) {
    final k = teks('Foto: ${foto.oleh}, ${foto.lisensi}, Wikimedia Commons', 19, FontWeight.w400, const Color(0xB3FFFFFF));
    k.paint(c, Offset(w - 40 - k.width, 184));
  }
  final kat = teks(a.namaKategori, 28, FontWeight.w700, Colors.white), pil = RRect.fromRectAndRadius(Rect.fromLTWH(72, fh - 66, kat.width + 44, 52), const Radius.circular(26));
  c.drawRRect(pil, Paint()..color = warnaKajian(a.kategori));
  kat.paint(c, Offset(94, fh - 66 + (52 - kat.height) / 2));
  judul.paint(c, Offset(72, fh + 14));
  teks(namaSitus(a.sumber), 30, FontWeight.w600, const Color(0xFFF3D58A)).paint(c, Offset(72, fh + 34 + judul.height));
  teks([a.host, tglKajian(a.waktu)].join(', '), 26, FontWeight.w400, const Color(0xB8FFFFFF)).paint(c, Offset(72, fh + 78 + judul.height));
  c.drawRect(const Rect.fromLTWH(0, h - 120, w, 120), Paint()..color = const Color(0x47000000));
  teks('Baca selengkapnya di tautan pesan ini', 28, FontWeight.w600, Colors.white).paint(c, const Offset(72, h - 98));
  teks("Kampung Qur'an Al Muawanah, www.muawanahqu.com", 22, FontWeight.w400, const Color(0xA6FFFFFF)).paint(c, const Offset(72, h - 54));
  final g = await rekam.endRecording().toImage(w.toInt(), h.toInt()), b = await g.toByteData(format: ui.ImageByteFormat.png);
  return b!.buffer.asUint8List();
}
