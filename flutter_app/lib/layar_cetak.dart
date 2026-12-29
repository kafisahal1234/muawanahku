// Lembar cetak A4: surat Kesantrian, rapor, laporan ananda, piagam, lembar kerja Games Islami, dan jawaban Tanya Kitab. Lembarnya disusun oleh kode web yang sama
// (uji/cetak/) di dalam halaman tertutup di HP, jadi bentuk PDF dan Word-nya persis dengan web.
import 'dart:convert';
import 'dart:io';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:webview_flutter/webview_flutter.dart';

import 'alat_layar.dart';
import 'bagian.dart';
import 'berkas.dart';
import 'data.dart';
import 'karya.dart' show kirimBerkas;
import 'riwayat.dart' show kolInduk;

/// Yang diminta: jenis lembar, koleksi yang dibutuhkan, dan santri yang datanya ikut (yang lain tidak dikirim ke halaman).
class Cetakan {
  const Cetakan(this.minta, this.kol, this.santri, {this.halaman = 'index.html', this.paket = 'cetak'});

  Cetakan.surat(String surat, String id, String santri) : this({'jenis': 'surat', 'surat': surat, 'id': id}, const [...kolInduk, 'izin', 'bap', 'ttd'], {santri});
  Cetakan.rapor(String santri, String periode, String? ref) : this({'jenis': 'rapor', 'santri': santri, 'periode': periode, 'ref': ref}, const [...kolBelajar, 'nilaiTahfidz', 'nilaiMapel', 'raporCatatan', 'prestasi', 'ttd'], {santri});
  Cetakan.ananda(List<String> santri, String ref, {String? nama}) : this({'jenis': 'ananda', 'santri': santri, 'ref': ref, 'nama': nama}, const [...kolBelajar, 'bap'], {...santri});
  Cetakan.piagam(String santri, {int? juz}) : this({'jenis': 'piagam', 'santri': santri, 'juz': juz, 'khatam': juz == null}, const [...kolInduk, 'setoran', 'dataAwal', 'prestasi', 'ttd'], {santri});

  Cetakan.lembar(String topik, String mode, {bool kunci = false}) : this({'jenis': 'lembar', 'topik': topik, 'mode': mode, 'kunci': kunci}, const [], const {}, halaman: 'lembar.html', paket: 'cetak-lembar');
  Cetakan.jawab(Map<String, Object?> data) : this({'jenis': 'jawab', 'data': data}, const [], const {}, halaman: 'jawab.html', paket: 'cetak-jawab');

  static const kolBelajar = [...kolInduk, 'jadwal', 'setoran', 'dataAwal', 'tahsin', 'tahsinAwal', 'target', 'absenHalaqah', 'absenKelas', 'mutabaah', 'mutLibur', 'izin', 'izinGuru'];
  final Map<String, Object?> minta;
  final List<String> kol;
  final Set<String> santri;

  /// Halaman penyusunnya dan paket yang memuatnya; paket pembuat PDF dipakai bersama.
  final String halaman, paket;

  /// Data untuk halaman lembar: induk utuh tanpa foto, selebihnya hanya milik santri yang dicetak.
  Map<String, Object?> data() {
    final halaqah = {for (final s in santri) L.santri(s)?['halaqah']}, kelas = {for (final s in santri) L.santri(s)?['kelas']};
    bool ikut(String kol, String id, Dok d) => switch (kol) {
          'santriEdit' => santri.contains(id),
          'absenHalaqah' => halaqah.contains(d['halaqah']) || (d['status'] as Map? ?? const {}).keys.any(santri.contains),
          'absenKelas' => kelas.contains(d['kelas']) || (d['status'] as Map? ?? const {}).keys.any(santri.contains),
          'dataAwal' || 'tahsinAwal' => santri.contains(id),
          _ => d['santri'] is! String || santri.contains(d['santri']),
        };
    return {
      for (final k in {...kol})
        k: {
          for (final MapEntry(:key, :value) in Toko.i[k].entries)
            if (ikut(k, key, value)) key: k.endsWith('Edit') ? ({...value}..remove('foto')) : value,
        },
    };
  }
}

class LayarCetak extends StatefulWidget {
  const LayarCetak({super.key, required this.judul, required this.cetakan, this.sub = 'Kertas A4, siap dicetak', this.word = false, this.periksa, this.atas});
  final String judul, sub;
  final Cetakan cetakan;
  final bool word;

  /// Pertanyaan sebelum mengunduh, misalnya nilai rapor belum lengkap. Hasil false = batal.
  final Future<bool> Function(BuildContext)? periksa;

  /// Pilihan di atas lembar; mengganti cetakan menyusun ulang lembarnya.
  final Widget Function(Cetakan, ValueChanged<Cetakan>)? atas;

  @override
  State<LayarCetak> createState() => _LayarCetakState();
}

class _LayarCetakState extends State<LayarCetak> {
  WebViewController? _web;
  String? galat, nama, _sibuk;
  final _isi = StringBuffer();
  late var cetakan = widget.cetakan;
  int _ke = 0; // susunan yang sedang berlaku; jawaban susunan lama diabaikan
  int _hal = 0;

  @override
  void initState() {
    super.initState();
    _mulai();
  }

  Future<void> _mulai() async {
    setState(() => galat = nama = null);
    try {
      if (WebViewPlatform.instance == null) throw const GagalMuat('Lembar cetak tidak bisa ditampilkan di perangkat ini.');
      if (cetakan.kol.isNotEmpty) await Toko.i.siapkan(cetakan.kol.where((k) => k != 'ttd' || !Data.aktif!.wali));
      final hal = await _halaman(cetakan);
      final w = WebViewController();
      await w.setJavaScriptMode(JavaScriptMode.unrestricted);
      await w.setBackgroundColor(const Color(0xFFE9ECEF));
      await w.addJavaScriptChannel('Aplikasi', onMessageReceived: (m) => _terima(m.message));
      // hanya halaman lembar yang boleh terbuka di sini
      await w.setNavigationDelegate(NavigationDelegate(onNavigationRequest: (r) => r.isMainFrame && !r.url.startsWith('file:') ? NavigationDecision.prevent : NavigationDecision.navigate));
      if (!mounted) return;
      setState(() => _web = w);
      await w.loadFile(hal);
    } catch (e) {
      debugPrint('cetak: $e');
      if (mounted) setState(() => galat = e is GagalMuat ? e.pesan : 'Lembar belum bisa dibuka. Periksa internet lalu coba lagi.');
    }
  }

  /// Halaman penyusun lembar: diunduh sekali, lalu dipakai dari HP.
  static Future<String> _halaman(Cetakan c) async {
    final d = await Berkas.folder('cetak');
    for (final nama in ['cetak-pdf', c.paket]) {
      final x = await Berkas.json<Map<String, dynamic>>('hp/$nama'), tanda = File('${d.path}/$nama.versi');
      Berkas.lupakan('hp/$nama');
      if (tanda.existsSync() && tanda.readAsStringSync() == x['v']) continue;
      for (final MapEntry(:key, :value) in (x['berkas'] as Map).entries) {
        await File('${d.path}/$key').writeAsString('$value');
      }
      await tanda.writeAsString('${x['v']}');
    }
    return '${d.path}/${c.halaman}';
  }

  void _ganti(Cetakan c) {
    setState(() {
      cetakan = c;
      nama = galat = null;
    });
    _kirimData();
  }

  /// Gambar yang diminta halaman (tokoh dan latar lembar kerja), diunduh sekali lalu dibaca dari HP.
  Future<void> _gambar(String n) async {
    var alamat = '';
    try {
      alamat = 'data:image/webp;base64,${base64Encode(await (await Berkas.gambar('adegan/$n.webp')).readAsBytes())}';
    } catch (e) {
      debugPrint('cetak gambar $n: $e');
    }
    await _web!.runJavaScript('gambarSiap(${jsonEncode(n)}, "$alamat")');
  }

  Future<void> _kirimData() async {
    final a = Data.aktif, isi = base64Encode(utf8.encode(jsonEncode({'data': cetakan.data(), 'akun': a == null ? null : {'kind': a.wali ? 'wali' : 'staff', 'id': a.id}, 'minta': {...cetakan.minta, 'ke': ++_ke}}, toEncodable: (_) => null)));
    for (var i = 0; i < isi.length; i += 400000) {
      await _web!.runJavaScript('potong("${isi.substring(i, i + 400000 > isi.length ? isi.length : i + 400000)}")');
    }
    await _web!.runJavaScript('susun()');
  }

  Future<void> _terima(String pesan_) async {
    final x = jsonDecode(pesan_) as Map;
    if (!mounted) return;
    switch (x['s']) {
      case 'buka':
        try {
          await _kirimData();
        } catch (e) {
          debugPrint('cetak: $e');
          if (mounted) setState(() => galat = 'Lembar belum bisa disusun. Coba lagi.');
        }
      case 'gambar':
        await _gambar('${x['n']}');
      case 'siap':
        if (x['ke'] != _ke) return;
        setState(() {
          nama = '${x['judul']}';
          _hal = (x['n'] as num).toInt();
        });
      case 'galat':
        if (x['ke'] != _ke) return;
        setState(() => galat = '${x['t']}');
      case 'gagal':
        setState(() => _sibuk = null);
        pesan(context, '${x['t']}');
      case 'isi':
        if (x['i'] == 0) _isi.clear();
        _isi.write(x['b']);
        if (x['i'] == (x['n'] as num) - 1) await _simpan();
    }
  }

  Future<void> _simpan() async {
    final jenis = _sibuk ?? 'pdf', b = base64Decode(_isi.toString()), bersih = nama!.replaceAll(RegExp(r'[\\/:*?"<>|]'), ' ').replaceAll(RegExp(r'\s+'), ' ').trim();
    _isi.clear();
    setState(() => _sibuk = null);
    LayarCetakUji.terakhir = b;
    if (LayarCetakUji.tanpaBagikan) return;
    try {
      await kirimBerkas(context, b, '$bersih.$jenis', jenis == 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    } catch (e) {
      debugPrint('cetak: $e');
      if (mounted) pesan(context, 'Berkas belum bisa dibagikan. Coba lagi.');
    }
  }

  Future<void> _unduh(String jenis) async {
    if (_sibuk != null || nama == null) return;
    if (widget.periksa != null && !await widget.periksa!(context)) return;
    if (!mounted) return;
    setState(() => _sibuk = jenis);
    await _web!.runJavaScript("unduhan('$jenis')");
  }

  Widget _tombol(String jenis, String teks, IconData ikon, {bool garis = false}) {
    final isi = Row(mainAxisAlignment: MainAxisAlignment.center, children: [
      _sibuk == jenis ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2.4)) : Icon(ikon, size: 20),
      const SizedBox(width: 8),
      Flexible(child: Text(_sibuk == jenis ? 'Menyusun' : teks)),
    ]);
    final f = nama == null || _sibuk != null ? null : () => _unduh(jenis);
    return Expanded(child: garis ? OutlinedButton(key: Key('cetak-$jenis'), style: OutlinedButton.styleFrom(minimumSize: const Size.fromHeight(54)), onPressed: f, child: isi) : FilledButton(key: Key('cetak-$jenis'), style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(54)), onPressed: f, child: isi));
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        key: const Key('layar-cetak'),
        appBar: AppBar(
          title: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(widget.judul, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
            Text(nama == null || _hal < 2 ? widget.sub : '${widget.sub}, $_hal halaman', style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w400)),
          ]),
        ),
        body: SafeArea(
          top: false,
          child: Column(children: [
            if (widget.atas != null && _sibuk == null) Padding(padding: const EdgeInsets.fromLTRB(14, 10, 14, 6), child: widget.atas!(cetakan, _ganti)),
            Expanded(
              child: galat != null
                  ? Center(child: SingleChildScrollView(padding: const EdgeInsets.all(24), child: Column(children: [Keadaan(galat!, ikon: Icons.description_outlined), const SizedBox(height: 14), TombolUtama(teks: 'Coba lagi', garis: true, ketuk: _mulai)])))
                  : Stack(children: [
                      if (_web != null) Positioned.fill(child: WebViewWidget(controller: _web!)),
                      if (nama == null)
                        Positioned.fill(
                          child: ColoredBox(
                            color: Theme.of(context).scaffoldBackgroundColor,
                            child: const Center(child: Column(mainAxisSize: MainAxisSize.min, children: [CircularProgressIndicator(), SizedBox(height: 14), Text('Menyusun lembar', style: TextStyle(fontSize: 14.5))])),
                          ),
                        )
                      else
                        const Positioned(key: Key('cetak-siap'), width: 1, height: 1, left: 0, top: 0, child: SizedBox()),
                    ]),
            ),
            if (galat == null)
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 10, 16, 12),
                child: Row(children: [
                  _tombol('pdf', 'Unduh PDF', Icons.download_rounded),
                  if (widget.word) ...[const SizedBox(width: 10), _tombol('docx', 'Unduh Word', Icons.article_outlined, garis: true)],
                ]),
              ),
          ]),
        ),
      );
}

/// Dipakai uji di emulator: berkas terakhir diperiksa tanpa membuka lembar bagikan milik HP.
@visibleForTesting
abstract final class LayarCetakUji {
  static bool tanpaBagikan = false;
  static Uint8List? terakhir;
}

/// Baris menuju satu lembar cetak.
void bukaCetak(BuildContext context, String judul, Cetakan cetakan, {String? sub, bool word = false, Future<bool> Function(BuildContext)? periksa}) =>
    buka<void>(context, LayarCetak(judul: judul, cetakan: cetakan, sub: sub ?? 'Kertas A4, siap dicetak', word: word, periksa: periksa));
