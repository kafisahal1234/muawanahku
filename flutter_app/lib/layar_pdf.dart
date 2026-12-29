// Membaca PDF di dalam aplikasi: dokumen Info Pondok (HalamanPdf di src/dokumen.js) dan kitab berupa foto (RakPdf di src/buku_pdf.js).
// Halamannya digambar kode PDF yang sama dengan web (uji/cetak/baca.js) di halaman tertutup, digulir ke bawah dan bisa dicubit.
import 'dart:convert';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:webview_flutter/webview_flutter.dart';

import 'alat_layar.dart';
import 'bagian.dart';
import 'berkas.dart';
import 'data.dart';
import 'hp.dart';
import 'karya.dart' show kirimBerkas;
import 'layar_fiqih.dart' show labelFiqih;
import 'material.dart';
import 'memori.dart';
import 'quran.dart' show WarnaQuran;

class LayarPdf extends StatefulWidget {
  const LayarPdf({super.key, required this.judul, required this.isi, this.ingat, this.namaBerkas});
  final String judul;
  final Future<Uint8List> Function() isi;

  /// Kunci untuk mengingat halaman terakhir; null = selalu dari awal.
  final String? ingat;

  /// Bila diisi, berkasnya bisa disimpan atau dibagikan dengan nama ini.
  final String? namaBerkas;

  @override
  State<LayarPdf> createState() => _LayarPdfState();
}

class _LayarPdfState extends State<LayarPdf> {
  WebViewController? _web;
  Uint8List? _bita;
  String? galat;
  int n = 0, hal = 1;
  bool _tergambar = false;

  @override
  void initState() {
    super.initState();
    _mulai();
  }

  Future<void> _mulai() async {
    setState(() {
      galat = null;
      n = 0;
    });
    try {
      if (WebViewPlatform.instance == null) throw const GagalMuat('PDF tidak bisa ditampilkan di perangkat ini.');
      _bita = await widget.isi();
      final d = await Berkas.pasang(const ['baca-pdf']);
      final w = WebViewController();
      await w.setJavaScriptMode(JavaScriptMode.unrestricted);
      await w.setBackgroundColor(const Color(0xFFE9ECEF));
      await w.addJavaScriptChannel('Aplikasi', onMessageReceived: (m) => _terima(m.message));
      await w.setNavigationDelegate(NavigationDelegate(onNavigationRequest: (r) => r.url.startsWith('file:') ? NavigationDecision.navigate : NavigationDecision.prevent));
      if (!mounted) return;
      setState(() => _web = w);
      await w.loadFile('$d/baca.html');
    } catch (e) {
      debugPrint('pdf: $e');
      if (mounted) setState(() => galat = e is GagalMuat ? e.pesan : 'PDF belum bisa dibuka. Periksa internet lalu coba lagi.');
    }
  }

  Future<void> _terima(String m) async {
    final x = jsonDecode(m) as Map;
    if (!mounted) return;
    switch (x['s']) {
      case 'buka':
        const u = 300000; // kelipatan 3: tiap potong diurai sendiri
        final b = _bita!;
        for (var i = 0; i < b.length; i += u) {
          await _web!.runJavaScript('potong("${base64Encode(Uint8List.sublistView(b, i, i + u > b.length ? b.length : i + u))}")');
        }
        final k = widget.ingat;
        await _web!.runJavaScript('bacaPdf(${k == null ? 1 : int.tryParse(Hp.teks(k) ?? '') ?? 1})');
      case 'siap':
        setState(() => n = (x['n'] as num).toInt());
      case 'gambar':
        setState(() => _tergambar = true);
      case 'galat':
        setState(() => galat = '${x['t']}');
      case 'hal':
        setState(() => hal = (x['i'] as num).toInt());
        if (widget.ingat != null) await Hp.tulis(widget.ingat!, '$hal');
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        key: const Key('layar-pdf'),
        appBar: AppBar(
          title: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(widget.judul, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
            if (n > 0) Text('Halaman $hal dari $n', key: Key(_tergambar ? 'pdf-siap' : 'pdf-muat'), style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w400)),
          ]),
          actions: [
            if (widget.namaBerkas != null && _bita != null)
              IconButton(
                tooltip: 'Simpan atau bagikan PDF',
                icon: const Icon(Icons.download_rounded),
                onPressed: () async {
                  try {
                    await kirimBerkas(context, _bita!, widget.namaBerkas!.replaceAll(RegExp(r'[\\/:*?"<>|]'), ' '), 'application/pdf');
                  } catch (e) {
                    debugPrint('pdf: $e');
                    if (context.mounted) pesan(context, 'Berkas belum bisa dibagikan. Coba lagi.');
                  }
                },
              ),
          ],
        ),
        body: SafeArea(
          top: false,
          child: galat != null
              ? Center(child: SingleChildScrollView(padding: const EdgeInsets.all(24), child: Column(children: [Keadaan(galat!, ikon: Icons.picture_as_pdf_outlined), const SizedBox(height: 14), TombolUtama(teks: 'Coba lagi', ketuk: _mulai)])))
              : Stack(children: [
                  if (_web != null) Positioned.fill(child: WebViewWidget(controller: _web!)),
                  if (n == 0) const Positioned.fill(child: Center(child: CircularProgressIndicator())),
                ]),
        ),
      );
}

/// Satu kitab berupa foto yang diunggah pengelola (kalender/setelan.bukuPdf).
typedef BukuPdf = ({String id, String judul, String url, String sampul, int hal, int besar});

const _sudahBacaan = ['Pengantar Ilmu Tajwid & Makharijul Huruf', 'Dasar-Dasar Tilawah Shahihah', 'Karakteristik Huruf Hijaiyah', 'Muqaddimah Al-Jazariyah', "Tahapan Pembelajaran Metode Iqro'", "Penanaman Konsep Metode Iqro'"];
const _kunciBacaan = ['tajwid-dasar', 'tilawah', 'karakteristik', 'jazariyah', 'iqro-tahapan', 'iqro-konsep'];

bool _alamatAman(Object? x) {
  final u = Uri.tryParse('${x ?? ''}');
  return u != null && u.scheme == 'https' && (u.host == 'firebasestorage.googleapis.com' || u.host.endsWith('.firebasestorage.app'));
}

/// Kitab di satu menu (fiqih, tajwid, iqra); yang isinya sudah menjadi bacaan tidak ditampilkan lagi (SUDAH_EBOOK di web).
List<BukuPdf> daftarBukuPdf(String menu) => [
      for (final b in ((L.get('kalender', 'setelan')?['bukuPdf'] as List?) ?? const []).whereType<Map>())
        if (b['menu'] == menu && _alamatAman(b['url']) && !_kunciBacaan.contains(b['kunci']) && !_sudahBacaan.contains(b['judul']))
          (id: '${b['id']}', judul: '${b['judul']}', url: '${b['url']}', sampul: _alamatAman(b['sampul']) ? '${b['sampul']}' : '', hal: (angka(b['hal']) ?? 0).toInt(), besar: (angka(b['b']) ?? 0).toInt()),
    ];

/// Berkas kitab: diunduh saat pertama dibuka, lalu dibaca dari HP.
Future<Uint8List> _isiBuku(BukuPdf b) async {
  final f = File('${(await Berkas.folder('buku')).path}/${b.id.replaceAll(RegExp(r'\W'), '_')}.pdf');
  if (!f.existsSync()) await Berkas.unduh(Uri.parse(b.url), f);
  return f.readAsBytes();
}

/// Rak kitab berupa foto; kosong bila belum ada yang diunggah.
class RakBukuPdf extends StatefulWidget {
  const RakBukuPdf({super.key, required this.menu, required this.w, this.judul = 'Buku berupa foto'});
  final String menu, judul;
  final WarnaQuran w;

  @override
  State<RakBukuPdf> createState() => _RakBukuPdfState();
}

class _RakBukuPdfState extends State<RakBukuPdf> {
  @override
  void initState() {
    super.initState();
    if (Data.aktif != null) Toko.i.siapkan(const ['kalender']).catchError((Object e) => debugPrint('buku pdf: $e'));
  }

  @override
  Widget build(BuildContext context) => ListenableBuilder(
        listenable: Toko.i,
        builder: (context, _) {
          final l = Data.aktif == null ? const <BukuPdf>[] : daftarBukuPdf(widget.menu), w = widget.w;
          if (l.isEmpty) return const SizedBox();
          return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            labelFiqih(widget.judul, w),
            for (final b in l)
              BarisDaftar(
                key: Key('buku-${b.id}'),
                judul: b.judul,
                ket: [if (b.hal > 0) '${b.hal} halaman', if (b.besar > 0) '${(b.besar / 1048576).toStringAsFixed(1).replaceAll('.', ',')} MB'].join(', '),
                ikon: Icons.picture_as_pdf_outlined,
                depan: b.sampul.isEmpty ? null : ClipRRect(borderRadius: BorderRadius.circular(8), child: Image(image: gambarPas(context, NetworkImage(b.sampul), 60), width: 44, height: 60, fit: BoxFit.cover, errorBuilder: (_, __, ___) => const Icon(Icons.menu_book_outlined))),
                ketuk: () => buka<void>(context, LayarPdf(judul: b.judul, isi: () => _isiBuku(b), ingat: 'mq:pdf:${b.id}')),
              ),
          ]);
        },
      );
}
