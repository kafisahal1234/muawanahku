// Membaca PDF di dalam aplikasi: dokumen Info Pondok (HalamanPdf di src/dokumen.js) dan kitab berupa foto (RakPdf di src/buku_pdf.js).
// Halamannya digambar kode PDF yang sama dengan web (uji/cetak/baca.js) di halaman tertutup, digulir ke bawah dan bisa dicubit.
import 'dart:async';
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
import 'pilih_berkas.dart';
import 'quran.dart' show WarnaQuran;
import 'tahfidz.dart' show idBaru;
import 'tema.dart';
import 'unggah.dart';

const _potong = 300000; // kelipatan 3: tiap potong diurai sendiri

/// Mengirim berkas ke halaman pembaca sepotong demi sepotong, tanpa memuat semuanya ke memori aplikasi.
Future<void> kirimPotong(WebViewController w, File f) async {
  final r = await f.open();
  try {
    for (var b = await r.read(_potong); b.isNotEmpty; b = await r.read(_potong)) {
      await w.runJavaScript('potong("${base64Encode(b)}")');
    }
  } finally {
    await r.close();
  }
}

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
        final b = _bita!;
        for (var i = 0; i < b.length; i += _potong) {
          await _web!.runJavaScript('potong("${base64Encode(Uint8List.sublistView(b, i, i + _potong > b.length ? b.length : i + _potong))}")');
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

const maksBuku = 40 * 1024 * 1024;
bool get bolehKelolaBuku => Data.aktif != null && !Data.aktif!.wali && L.peranSaya.any(const ['admin', 'mudir', 'wadir_tahfidz', 'wadir_kurikulum'].contains);
List<Dok> _bukuMentah() => [for (final b in ((L.get('kalender', 'setelan')?['bukuPdf'] as List?) ?? const []).whereType<Map>()) b.cast<String, dynamic>()];
Future<void> _simpanBuku(List<Dok> l) => Simpan.tulis('kalender', 'setelan', {'bukuPdf': l}, gabung: true);

typedef SampulPdf = ({int hal, Uint8List gambar});

/// Tes: pengganti pembaca sampul, yang memerlukan WebView HP.
@visibleForTesting
Future<SampulPdf> Function(String jalur)? sampulUji;

/// Tambah buku: begitu berkasnya dipilih, sampul dibaca, diunggah, dan langsung masuk ke daftar. Judulnya dari nama berkas.
class LayarTambahBuku extends StatefulWidget {
  const LayarTambahBuku({super.key, required this.menu, required this.berkas});
  final String menu;
  final ({String nama, String jalur, int besar}) berkas;

  @override
  State<LayarTambahBuku> createState() => _LayarTambahBukuState();
}

class _LayarTambahBukuState extends State<LayarTambahBuku> {
  late final _nomor = idBaru('bk'); // tetap sama bila unggahan diulang
  late final judul = widget.berkas.nama.replaceFirst(RegExp(r'\.pdf$', caseSensitive: false), '').replaceAll('_', ' ').replaceAll(RegExp(r'\s+'), ' ').trim();
  WebViewController? _web;
  SampulPdf? sampul;
  String? galat, _url, _urlSampul;
  double maju = 0;

  @override
  void initState() {
    super.initState();
    _jalan();
  }

  Future<SampulPdf> _baca() async {
    if (sampulUji != null) return sampulUji!(widget.berkas.jalur);
    if (WebViewPlatform.instance == null) throw const GagalMuat('PDF tidak bisa dibaca di perangkat ini.');
    final hasil = Completer<SampulPdf>(), d = await Berkas.pasang(const ['baca-pdf']), w = WebViewController();
    await w.setJavaScriptMode(JavaScriptMode.unrestricted);
    await w.setNavigationDelegate(NavigationDelegate(onNavigationRequest: (r) => r.url.startsWith('file:') ? NavigationDecision.navigate : NavigationDecision.prevent));
    await w.addJavaScriptChannel('Aplikasi', onMessageReceived: (m) async {
      final x = jsonDecode(m.message) as Map;
      if (hasil.isCompleted) return;
      switch (x['s']) {
        case 'buka':
          try {
            await kirimPotong(w, File(widget.berkas.jalur));
            await w.runJavaScript('sampulPdf()');
          } catch (e) {
            if (!hasil.isCompleted) hasil.completeError(e);
          }
        case 'sampul':
          hasil.complete((hal: (x['n'] as num).toInt(), gambar: base64Decode('${x['d']}'.split('base64,').last)));
        case 'galat':
          hasil.completeError(GagalMuat('${x['t']}'));
      }
    });
    if (mounted) setState(() => _web = w);
    await w.loadFile('$d/baca.html');
    return hasil.future.timeout(const Duration(minutes: 2), onTimeout: () => throw const GagalMuat('PDF terlalu lama dibaca. Coba berkas yang lebih kecil.'));
  }

  Future<void> _jalan() async {
    setState(() => galat = null);
    File? gambar;
    try {
      final s = sampul ??= await _baca();
      if (mounted) setState(() => _web = null); // pembaca sampul dilepas dari memori
      _url ??= await Unggah.kirim('buku/$_nomor.pdf', File(widget.berkas.jalur), 'application/pdf', maju: (p) {
        if (mounted && (p * 100).round() != (maju * 100).round()) setState(() => maju = p);
      });
      gambar = File('${(await Directory.systemTemp.createTemp('mq')).path}/sampul.jpg');
      await gambar.writeAsBytes(s.gambar);
      _urlSampul ??= await Unggah.kirim('buku/$_nomor.jpg', gambar, 'image/jpeg');
      final t = judul.isEmpty ? 'Buku' : judul;
      await _simpanBuku([..._bukuMentah(), {'id': _nomor, 'menu': widget.menu, 'judul': t.length > 80 ? t.substring(0, 80) : t, 'url': _url, 'sampul': _urlSampul, 'b': widget.berkas.besar, 'hal': s.hal, 'oleh': Data.aktif!.id, 'ts': DateTime.now().millisecondsSinceEpoch}]);
      if (!mounted) return;
      pesan(context, 'Buku ditambahkan untuk semua akun pondok');
      Navigator.pop(context);
    } catch (e) {
      debugPrint('tambah buku: ${e.runtimeType}');
      if (mounted) setState(() => galat = e is GagalMuat ? e.pesan : e is GagalUnggah ? e.pesan : 'Buku belum tersimpan. Periksa internet lalu coba lagi.');
    } finally {
      gambar?.parent.delete(recursive: true).ignore();
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: const Text('Tambah buku', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700))),
        body: Stack(children: [
          if (_web != null) Positioned(left: 0, top: 0, width: 2, height: 2, child: IgnorePointer(child: WebViewWidget(controller: _web!))),
          Positioned.fill(
            child: ColoredBox(
              color: Theme.of(context).scaffoldBackgroundColor,
              child: ListView(padding: const EdgeInsets.all(24), children: [
                if (sampul != null) Center(child: ClipRRect(borderRadius: BorderRadius.circular(12), child: Image.memory(sampul!.gambar, height: 220, errorBuilder: (_, __, ___) => const Icon(Icons.menu_book_outlined, size: 64)))),
                const SizedBox(height: 16),
                Text(judul, textAlign: TextAlign.center, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
                const SizedBox(height: 6),
                Text([ukuranTeks(widget.berkas.besar), if (sampul != null) '${sampul!.hal} halaman'].join(' · '), textAlign: TextAlign.center, style: const TextStyle(fontSize: 13, color: Warna.redup)),
                const SizedBox(height: 20),
                if (galat != null) ...[Perhatian(galat!), const SizedBox(height: 10), TombolUtama(teks: 'Coba lagi', ikon: Icons.refresh, ketuk: _jalan)] else ...[
                  ClipRRect(borderRadius: BorderRadius.circular(6), child: LinearProgressIndicator(value: maju > 0 ? maju : null, minHeight: 8)),
                  const SizedBox(height: 8),
                  Text(sampul == null ? 'Membaca PDF…' : 'Mengunggah ${(maju * 100).round()}%. Biarkan layar ini terbuka.', textAlign: TextAlign.center, style: const TextStyle(fontSize: 13, color: Warna.redup)),
                ],
              ]),
            ),
          ),
        ]),
      );
}

Future<void> _tambahBuku(BuildContext context, String menu) async {
  try {
    final b = await PilihBerkas.pdf();
    if (b == null || !context.mounted) return;
    if (b.besar > maksBuku) return pesan(context, 'Berkas ${ukuranTeks(b.besar)}, paling besar 40 MB.');
    final awal = await File(b.jalur).openRead(0, 4).fold(<int>[], (a, x) => a..addAll(x));
    if (!context.mounted) return;
    if (String.fromCharCodes(awal) != '%PDF') return pesan(context, 'Pilih berkas PDF.');
    await buka<void>(context, LayarTambahBuku(menu: menu, berkas: b));
  } catch (e) {
    debugPrint('pilih buku: ${e.runtimeType}');
    if (context.mounted) pesan(context, 'Berkas tidak bisa dibaca.');
  }
}

Future<void> _aturBuku(BuildContext layar, BukuPdf b) {
  var judul = b.judul;
  return lembar<void>(layar, 'Atur buku', (c, set) => [
        IsianTeks(key: const Key('judul-buku'), label: 'Judul buku', nilai: judul, maks: 120, ubah: (v) => set(() => judul = v)),
        TombolUtama(teks: 'Simpan judul', ketuk: judul.trim().isEmpty || judul.trim() == b.judul ? null : () async {
          if (await simpan(layar, () => _simpanBuku([for (final x in _bukuMentah()) x['id'] == b.id ? {...x, 'judul': judul.trim()} : x]), 'Judul diganti') && c.mounted) Navigator.pop(c);
        }),
        const SizedBox(height: 8),
        TombolUtama(teks: 'Hapus buku', garis: true, merah: true, ikon: Icons.delete_outline, ketuk: () async {
          if (!await tanya(c, 'Hapus buku ini?', '"${b.judul}" hilang dari semua akun.', 'Hapus') || !layar.mounted) return;
          if (!await simpan(layar, () => _simpanBuku([for (final x in _bukuMentah()) if (x['id'] != b.id) x]), 'Buku dihapus')) return;
          unawaited(Unggah.hapus(b.url));
          unawaited(Unggah.hapus(b.sampul));
          if (c.mounted) Navigator.pop(c);
        }),
      ]);
}

/// Rak kitab berupa foto; kosong bila belum ada yang diunggah (pengelola tetap melihat tombol tambahnya).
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
          final kelola = bolehKelolaBuku;
          if (l.isEmpty && !kelola) return const SizedBox();
          return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            labelFiqih(widget.judul, w),
            for (final b in l)
              BarisDaftar(
                key: Key('buku-${b.id}'),
                judul: b.judul,
                ket: [if (b.hal > 0) '${b.hal} halaman', if (b.besar > 0) '${(b.besar / 1048576).toStringAsFixed(1).replaceAll('.', ',')} MB'].join(', '),
                ikon: Icons.picture_as_pdf_outlined,
                depan: b.sampul.isEmpty ? null : ClipRRect(borderRadius: BorderRadius.circular(8), child: Image(image: gambarPas(context, NetworkImage(b.sampul), 60), width: 44, height: 60, fit: BoxFit.cover, errorBuilder: (_, __, ___) => const Icon(Icons.menu_book_outlined))),
                kanan: kelola ? IconButton(key: Key('atur-buku-${b.id}'), tooltip: 'Atur buku', icon: const Icon(Icons.more_vert), onPressed: () => _aturBuku(context, b)) : null,
                ketuk: () => buka<void>(context, LayarPdf(judul: b.judul, isi: () => _isiBuku(b), ingat: 'mq:pdf:${b.id}')),
              ),
            if (kelola) Padding(padding: const EdgeInsets.only(top: 10), child: TombolUtama(key: Key('tambah-buku-${widget.menu}'), teks: 'Tambah PDF', ikon: Icons.add, garis: true, ketuk: () => _tambahBuku(context, widget.menu))),
          ]);
        },
      );
}
