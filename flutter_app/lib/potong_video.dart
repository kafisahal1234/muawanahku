// Pemotong video story: pilih bagian paling lama 30 detik, lalu dipotong dan dikecilkan di HP (uji/video/PotongVideo.kt; padanan src/potong_video.js).
import 'dart:async';
import 'dart:io';
import 'dart:math';

import 'package:flutter/services.dart';
import 'package:video_player/video_player.dart';

import 'bagian.dart';
import 'kembali.dart';
import 'layar_story_video.dart';
import 'material.dart';
import 'tema.dart';

class GagalPotong implements Exception {
  const GagalPotong(this.pesan);
  final String pesan;
}

abstract final class PotongVideo {
  static const _pintu = MethodChannel('muawanahqu/video');

  /// Gambar kecil video pada detik tertentu, atau null bila tidak terbaca.
  static Future<Uint8List?> bingkai(File f, double detik) async {
    try {
      return await _pintu.invokeMethod<Uint8List>('bingkai', {'berkas': f.path, 'ms': (detik * 1000).round()});
    } on Exception {
      return null;
    }
  }

  /// Video baru berisi bagian [mulai] sampai [akhir] (detik), sisi pendek paling besar 720. Null bila dibatalkan.
  static Future<File?> potong(File f, double mulai, double akhir, {void Function(double)? maju}) async {
    _pintu.setMethodCallHandler((p) async {
      if (p.method == 'maju') maju?.call((p.arguments as num) / 100);
    });
    try {
      final h = await _pintu.invokeMethod<String>('potong', {'berkas': f.path, 'mulai': (mulai * 1000).round(), 'akhir': (akhir * 1000).round()});
      return File(h!);
    } on PlatformException catch (e) {
      if (e.code == 'batal') return null;
      debugPrint('potong video: ${e.code} ${e.message}');
      throw const GagalPotong('Video gagal dipotong. Coba lagi, atau pilih video lain.');
    } on MissingPluginException {
      throw GagalPotong('HP ini belum bisa memotong video. Pilih video paling lama $maksDetikStory detik dan 30 MB.');
    } finally {
      _pintu.setMethodCallHandler(null);
    }
  }

  static Future<void> batal() async {
    try {
      await _pintu.invokeMethod<void>('batal');
    } on Exception {
      // tidak ada yang sedang dikerjakan
    }
  }
}

/// Bagian video yang dipilih, dalam detik. [awal] = ujung kiri film yang sedang terlihat.
class PilihanPotong {
  PilihanPotong(this.durasi, {this.maks = 30}) : akhir = min(durasi, maks);
  final double durasi, maks;
  double mulai = 0, akhir, awal = 0;

  /// Video panjang tidak dijejalkan ke satu layar: yang terlihat 40 detik dan filmnya digeser.
  double get tampak => min(durasi, maks * 4 / 3);
  double get lama => akhir - mulai;
  double get _paling => min(1, durasi);

  void kiri(double t) {
    mulai = t.clamp(awal, max(awal, awal + tampak - _paling)).toDouble();
    akhir = akhir.clamp(mulai + _paling, mulai + maks).toDouble(); // yang terlalu panjang atau pendek ikut terdorong
  }

  void kanan(double t) {
    akhir = t.clamp(awal + _paling, awal + tampak).toDouble();
    mulai = mulai.clamp(max(0, akhir - maks), akhir - _paling).toDouble();
  }

  /// Digeser dari tengah sejauh [d] detik ke arah jari: video pendek pilihannya yang pindah, video panjang filmnya.
  void geser(double d) {
    if (durasi <= tampak) {
      final x = d.clamp(-mulai, durasi - akhir);
      mulai += x;
      akhir += x;
    } else {
      final x = (-d).clamp(-awal, durasi - tampak - awal);
      awal += x;
      mulai += x;
      akhir += x;
    }
  }
}

String _jam(double d) => '${d ~/ 60}:${(d.floor() % 60).toString().padLeft(2, '0')}';

class LayarPotongVideo extends StatefulWidget {
  const LayarPotongVideo({super.key, required this.berkas, required this.besar, required this.durasi, this.video});
  final File berkas;
  final int besar;
  final double durasi;
  final VideoPlayerController? video;

  @override
  State<LayarPotongVideo> createState() => _LayarPotongVideoState();
}

class _LayarPotongVideoState extends State<LayarPotongVideo> {
  late final p = PilihanPotong(widget.durasi, maks: maksDetikStory.toDouble());
  final _gambar = <int, Uint8List?>{};
  var _perlu = <int>[];
  bool _memuat = false, sibuk = false, _seret = false, _mencari = false;
  double maju = 0;
  double? _tuju;

  late VideoPlayerController? v = widget.video;
  late final double _bentuk = v?.value.aspectRatio ?? 1;
  bool get _besar => widget.besar > maksVideoStory;
  bool get _dipotong => p.mulai > .1 || p.akhir < widget.durasi - .1;
  bool get _perluPotong => _dipotong && !(widget.durasi <= maksDetikStory + .5 && p.mulai == 0 && p.akhir >= maksDetikStory);

  @override
  void initState() {
    super.initState();
    _bentuk; // dibaca selagi videonya terbuka
    v?.addListener(_ulang);
    v?.play();
  }

  @override
  void dispose() {
    if (sibuk) PotongVideo.batal();
    v?.removeListener(_ulang);
    v?.dispose();
    super.dispose();
  }

  /// Pemutar dilepas selama memotong: HP sederhana tidak sanggup membuka video yang sama dua kali.
  Future<void> _tutupVideo() async {
    final c = v;
    if (c == null) return;
    _tuju = null;
    c.removeListener(_ulang);
    setState(() => v = null);
    await WidgetsBinding.instance.endOfFrame;
    await c.dispose();
  }

  Future<void> _bukaVideo() async {
    if (widget.video == null || v != null) return;
    final c = VideoPlayerController.file(widget.berkas);
    try {
      await c.initialize();
      if (!mounted || v != null) return await c.dispose();
      c.addListener(_ulang);
      setState(() => v = c);
      await _cari(p.mulai, putar: true);
    } catch (e) {
      debugPrint('buka lagi video: ${e.runtimeType}');
      await c.dispose();
    }
  }

  double get _posisi => (v?.value.position.inMilliseconds ?? 0) / 1000;

  /// Yang diputar hanya bagian yang dipilih, berulang.
  void _ulang() {
    if (_seret || sibuk || _mencari || v == null) return;
    if (_posisi >= p.akhir - .05 || _posisi < p.mulai - .7 || v!.value.isCompleted) _cari(p.mulai, putar: v!.value.isPlaying || v!.value.isCompleted);
  }

  /// Satu pencarian pada satu waktu; yang terbaru menyusul, supaya video mengikuti jari tanpa menumpuk.
  Future<void> _cari(double t, {bool putar = false}) async {
    _tuju = t;
    if (_mencari || v == null) return;
    _mencari = true;
    try {
      while (_tuju != null && mounted) {
        final x = _tuju!;
        _tuju = null;
        await v?.seekTo(Duration(milliseconds: (x * 1000).round()));
      }
      if (putar && mounted && !_seret && !sibuk) await v?.play();
    } finally {
      _mencari = false;
    }
  }

  void _pegang() {
    if (sibuk) return;
    _seret = true;
    v?.pause();
  }

  void _lepas() {
    if (!_seret) return;
    setState(() => _seret = false);
    _tuju = null;
    _cari(p.mulai, putar: true).then((_) {
      if (mounted && !_seret && !sibuk) v?.play();
    });
  }

  Future<void> _muatGambar(List<int> nomor, double jarak) async {
    _perlu = nomor;
    if (_memuat) return;
    _memuat = true;
    while (mounted) {
      final i = _perlu.where((x) => !_gambar.containsKey(x)).firstOrNull;
      if (i == null) break;
      final b = await PotongVideo.bingkai(widget.berkas, min(widget.durasi - .1, (i + .5) * jarak));
      if (mounted) setState(() => _gambar[i] = b);
    }
    _memuat = false;
  }

  Future<void> _lanjut() async {
    if (sibuk) return;
    var f = widget.berkas;
    VideoPlayerController? baru;
    setState(() {
      sibuk = true;
      maju = 0;
    });
    try {
      await _tutupVideo();
      if (!mounted) return;
      if (_perluPotong || _besar) {
        final h = await PotongVideo.potong(f, p.mulai, p.akhir, maju: (x) {
          if (mounted) setState(() => maju = x);
        });
        if (h == null || !mounted) return;
        f = h;
        if (await f.length() > maksVideoStory) throw const GagalPotong('Video masih di atas 30 MB. Pilih bagian yang lebih pendek.');
      }
      baru = VideoPlayerController.file(f);
      await baru.initialize();
      if (!mounted) return;
      final c = baru;
      baru = null; // sekarang milik layar keterangan
      final jadi = await Navigator.of(context).push<bool>(MaterialPageRoute(builder: (_) => LayarVideoStory(berkas: f, video: c)));
      if (jadi == true && mounted) Navigator.pop(context);
    } catch (e) {
      debugPrint('lanjut video: ${e.runtimeType}');
      if (mounted) pesan(context, e is GagalPotong ? e.pesan : 'Video ini tidak bisa dibuka. Pakai video MP4.');
    } finally {
      await baru?.dispose();
      if (mounted) {
        setState(() => sibuk = false);
        unawaited(_bukaVideo());
      }
    }
  }

  /// Selama pemutarnya ditutup: gambar kecil dari bagian yang dipilih.
  Widget _contoh() {
    final i = (p.mulai / (p.tampak / 8)).floor(), b = _gambar[i] ?? _gambar.values.nonNulls.firstOrNull;
    return b == null ? const SizedBox() : Image.memory(b, fit: BoxFit.cover, gaplessPlayback: true, excludeFromSemantics: true);
  }

  Widget _film(BuildContext context) => LayoutBuilder(builder: (context, k) {
        const tinggi = 58.0, pegang = 44.0;
        const tepi = pegang / 2; // garis di ujung film tetap utuh daerah sentuhnya
        final lebar = k.maxWidth - pegang, px = lebar / p.tampak;
        final ubin = lebar / 8, jarak = ubin / px; // satu gambar tiap 1/8 lebar layar
        final dari = (p.awal / jarak).floor(), sampai = min(((p.awal + p.tampak) / jarak).ceil(), (widget.durasi / jarak).ceil());
        final nomor = [for (var i = dari; i < sampai; i++) i];
        if (nomor.any((i) => !_gambar.containsKey(i))) WidgetsBinding.instance.addPostFrameCallback((_) => _muatGambar(nomor, jarak));
        final x1 = (p.mulai - p.awal) * px, x2 = (p.akhir - p.awal) * px;
        Widget gagang(String kunci, String label, double x, void Function(double) ubah, double Function() nilai) => Positioned(
              left: x, // tengahnya di tepi + x
              top: 0,
              width: pegang,
              height: tinggi,
              child: Semantics(
                label: label,
                value: _jam(nilai()),
                increasedValue: _jam(nilai() + 1),
                decreasedValue: _jam(max(0, nilai() - 1)),
                onIncrease: () => setState(() => ubah(nilai() + 1)),
                onDecrease: () => setState(() => ubah(nilai() - 1)),
                child: GestureDetector(
                  key: Key(kunci),
                  behavior: HitTestBehavior.opaque,
                  onHorizontalDragStart: (_) => _pegang(),
                  onHorizontalDragUpdate: (d) {
                    if (!_seret) return;
                    setState(() => ubah(nilai() + d.delta.dx / px));
                    _cari(nilai());
                  },
                  onHorizontalDragEnd: (_) => _lepas(),
                  onHorizontalDragCancel: _lepas,
                  child: Center(
                    child: Container(
                      width: 16,
                      height: tinggi,
                      decoration: BoxDecoration(color: const Color(0xFFF2B12B), borderRadius: BorderRadius.circular(6)),
                      child: Center(child: Container(width: 3, height: 20, decoration: BoxDecoration(color: const Color(0xFF3B2A00), borderRadius: BorderRadius.circular(2)))),
                    ),
                  ),
                ),
              ),
            );
        return SizedBox(
          height: tinggi,
          child: Stack(clipBehavior: Clip.none, children: [
            Positioned.fill(
              left: tepi,
              right: tepi,
              child: GestureDetector(
                key: const Key('film'),
                behavior: HitTestBehavior.opaque,
                onHorizontalDragStart: (_) => _pegang(),
                onHorizontalDragUpdate: (d) {
                  if (!_seret) return;
                  setState(() => p.geser(d.delta.dx / px));
                  _cari(p.mulai);
                },
                onHorizontalDragEnd: (_) => _lepas(),
                onHorizontalDragCancel: _lepas,
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(8),
                  child: Stack(children: [
                    const Positioned.fill(child: ColoredBox(color: Color(0xFF24382D))),
                    for (final i in nomor)
                      if (_gambar[i] case final Uint8List b) Positioned(left: i * ubin - p.awal * px, top: 0, width: ubin + .5, height: tinggi, child: Image.memory(b, fit: BoxFit.cover, gaplessPlayback: true, excludeFromSemantics: true)),
                    Positioned(left: 0, top: 0, bottom: 0, width: max(0, x1), child: const ColoredBox(color: Color(0xA6000000))),
                    Positioned(left: x2, top: 0, bottom: 0, right: 0, child: const ColoredBox(color: Color(0xA6000000))),
                  ]),
                ),
              ),
            ),
            Positioned(
              left: tepi + x1,
              top: 0,
              width: max(0, x2 - x1),
              height: tinggi,
              child: const IgnorePointer(child: DecoratedBox(decoration: BoxDecoration(border: Border.symmetric(horizontal: BorderSide(color: Color(0xFFF2B12B), width: 3))))),
            ),
            if (v != null && !_seret)
              ValueListenableBuilder(
                valueListenable: v!,
                builder: (_, n, __) => Positioned(
                  left: tepi + ((n.position.inMilliseconds / 1000).clamp(p.mulai, p.akhir) - p.awal) * px - 1.5,
                  top: -3,
                  width: 3,
                  height: tinggi + 6,
                  child: const IgnorePointer(child: DecoratedBox(decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.all(Radius.circular(2))))),
                ),
              ),
            gagang('potong-kiri', 'Awal potongan', x1, p.kiri, () => p.mulai),
            gagang('potong-kanan', 'Akhir potongan', x2, p.kanan, () => p.akhir),
          ]),
        );
      });

  @override
  Widget build(BuildContext context) {
    const kecil = TextStyle(fontSize: 12.5, color: Color(0xCCFFFFFF), fontFeatures: [FontFeature.tabularFigures()]);
    final panjang = widget.durasi > p.tampak;
    return TanpaGeserKembali(
      child: PopScope(
        canPop: !sibuk,
        onPopInvokedWithResult: (sudah, _) {
          if (!sudah) PotongVideo.batal();
        },
        child: AnnotatedRegion<SystemUiOverlayStyle>(
          value: SystemUiOverlayStyle.light,
          child: Scaffold(
            backgroundColor: const Color(0xFF0C130F),
            body: SafeArea(
              child: Column(children: [
                Padding(
                  padding: const EdgeInsets.fromLTRB(8, 8, 16, 8),
                  child: Row(children: [
                    IconButton(tooltip: 'Tutup', constraints: const BoxConstraints(minWidth: 48, minHeight: 48), onPressed: sibuk ? null : () => Navigator.pop(context), icon: const Icon(Icons.close, color: Colors.white)),
                    const SizedBox(width: 4),
                    const Expanded(child: Text('Potong video', style: TextStyle(color: Colors.white, fontSize: 17, fontWeight: FontWeight.w700))),
                  ]),
                ),
                Expanded(
                  child: v == null
                      ? Center(child: AspectRatio(aspectRatio: _bentuk, child: ClipRRect(borderRadius: BorderRadius.circular(16), child: Opacity(opacity: .5, child: _contoh()))))
                      : GestureDetector(
                          behavior: HitTestBehavior.opaque,
                          onTap: sibuk ? null : () => v!.value.isPlaying ? v!.pause() : v!.play(),
                          child: Center(
                            child: AspectRatio(
                              aspectRatio: v!.value.aspectRatio,
                              child: ClipRRect(
                                borderRadius: BorderRadius.circular(16),
                                child: Stack(fit: StackFit.expand, children: [
                                  VideoPlayer(v!),
                                  ValueListenableBuilder(
                                    valueListenable: v!,
                                    builder: (_, n, __) => n.isPlaying || _seret || sibuk ? const SizedBox() : const Center(child: CircleAvatar(radius: 30, backgroundColor: Color(0x8C000000), child: Icon(Icons.play_arrow_rounded, size: 40, color: Colors.white))),
                                  ),
                                ]),
                              ),
                            ),
                          ),
                        ),
                ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 14, 16, 14),
                  child: Column(children: [
                    Padding(padding: const EdgeInsets.symmetric(horizontal: 22), child: Row(children: [
                      Text(_jam(p.mulai), style: kecil),
                      Expanded(child: Text('${p.lama.toStringAsFixed(1).replaceAll('.', ',')} detik dipilih', key: const Key('lama-potong'), textAlign: TextAlign.center, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: Colors.white))),
                      Text(_jam(p.akhir), style: kecil),
                    ])),
                    const SizedBox(height: 10),
                    IgnorePointer(ignoring: sibuk, child: _film(context)),
                    const SizedBox(height: 10),
                    Text(panjang ? 'Geser gambar untuk mencari bagiannya, tarik garis kuning untuk memotong. Paling lama $maksDetikStory detik.' : 'Tarik garis kuning untuk memotong. Paling lama $maksDetikStory detik.', textAlign: TextAlign.center, style: kecil),
                    const SizedBox(height: 12),
                    if (sibuk && (_perluPotong || _besar))
                      Row(children: [
                        Expanded(
                          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                            Text('Menyiapkan video ${(maju * 100).round()}%', style: const TextStyle(color: Colors.white, fontSize: 14)),
                            const SizedBox(height: 8),
                            ClipRRect(borderRadius: BorderRadius.circular(4), child: LinearProgressIndicator(value: maju, minHeight: 6, color: const Color(0xFFF2B12B), backgroundColor: const Color(0x33FFFFFF))),
                          ]),
                        ),
                        const SizedBox(width: 12),
                        TextButton(key: const Key('batal-potong'), style: TextButton.styleFrom(foregroundColor: Colors.white, minimumSize: const Size(64, 52)), onPressed: PotongVideo.batal, child: const Text('Batal')),
                      ])
                    else
                      FilledButton(
                        key: const Key('lanjut-potong'),
                        style: FilledButton.styleFrom(backgroundColor: Colors.white, foregroundColor: WarnaDasar.hijau, minimumSize: const Size.fromHeight(52)),
                        onPressed: sibuk ? null : _lanjut,
                        child: Text(_perluPotong ? 'Potong dan lanjut' : 'Lanjut'),
                      ),
                  ]),
                ),
              ]),
            ),
          ),
        ),
      ),
    );
  }
}
