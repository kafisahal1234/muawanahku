// Story berupa video: pratinjau, keterangan, lalu diunggah (StoryVideoBaru di src/kabar.js). Paling lama 30 detik dan 30 MB.
import 'dart:io';
import 'dart:typed_data';

import 'package:flutter/services.dart';
import 'package:image_picker/image_picker.dart';
import 'package:video_player/video_player.dart';

import 'bagian.dart';
import 'data.dart';
import 'hp.dart';
import 'kabar.dart';
import 'material.dart';
import 'tahfidz.dart' show idBaru;
import 'tema.dart';
import 'unggah.dart';

const maksVideoStory = 30 * 1024 * 1024, maksDetikStory = 30, jatahVideoStory = 2;

String get _kunciJatah => 'mq:video-story-jatah:${KabarData.saya}';
int sisaJatahVideo() {
  final o = Hp.peta(_kunciJatah);
  return o['t'] == L.today() ? (jatahVideoStory - ((o['n'] as num?)?.toInt() ?? 0)).clamp(0, jatahVideoStory) : jatahVideoStory;
}

/// Berkas video HP: MP4, atau MOV dari iPhone yang susunan isinya sama.
Future<bool> berkasVideo(File f) async {
  final b = BytesBuilder(copy: false);
  await for (final x in f.openRead(0, 12)) {
    b.add(x);
  }
  final k = b.takeBytes();
  return k.length >= 8 && String.fromCharCodes(k.sublist(4, 8)) == 'ftyp';
}

/// Mengambil video lalu membuka pratinjaunya.
Future<void> pilihVideoStory(BuildContext context, ImageSource asal) async {
  if (sisaJatahVideo() == 0) return pesan(context, 'Jatah $jatahVideoStory video story hari ini sudah habis. Besok bisa lagi, dan foto tetap bebas.');
  VideoPlayerController? v;
  try {
    final x = await ImagePicker().pickVideo(source: asal, maxDuration: const Duration(seconds: maksDetikStory));
    if (x == null || !context.mounted) return;
    final f = File(x.path), n = await f.length();
    if (!context.mounted) return;
    if (n > maksVideoStory) return pesan(context, 'Video ${(n / 1048576).round()} MB, paling besar 30 MB. Potong dulu di galeri HP.');
    if (!await berkasVideo(f)) throw const FormatException();
    v = VideoPlayerController.file(f);
    await v.initialize();
    if (!context.mounted) return;
    if (v.value.duration.inMilliseconds > maksDetikStory * 1000 + 500) return pesan(context, 'Video ${v.value.duration.inSeconds} detik, paling lama $maksDetikStory detik. Potong dulu di galeri HP.');
    final c = v;
    v = null; // sekarang milik layar pratinjau
    await Navigator.of(context).push(MaterialPageRoute<void>(builder: (_) => LayarVideoStory(berkas: f, video: c)));
  } catch (e) {
    debugPrint('video story: ${e.runtimeType}');
    if (context.mounted) pesan(context, 'Video ini tidak bisa dibuka. Pakai video MP4.');
  } finally {
    await v?.dispose();
  }
}

class LayarVideoStory extends StatefulWidget {
  const LayarVideoStory({super.key, required this.berkas, this.video});
  final File berkas;
  final VideoPlayerController? video;

  @override
  State<LayarVideoStory> createState() => _LayarVideoStoryState();
}

class _LayarVideoStoryState extends State<LayarVideoStory> {
  final teks = TextEditingController();
  late final _nomor = idBaru('st'); // tetap sama bila kiriman diulang
  final _alamat = <String, String>{}; // sudah terunggah untuk sasaran ini, jadi mengulang tidak mengirim videonya dua kali
  String sibuk = '';
  double maju = 0;

  @override
  void initState() {
    super.initState();
    widget.video
      ?..setLooping(true)
      ..play();
  }

  @override
  void dispose() {
    widget.video?.dispose();
    teks.dispose();
    super.dispose();
  }

  Future<void> _kirim(String untuk) async {
    if (sibuk.isNotEmpty) return;
    final tolak = KabarData.tolakKasar(teks.text);
    if (tolak != null) return pesan(context, tolak);
    setState(() {
      sibuk = untuk;
      maju = 0;
    });
    try {
      final id = '$_nomor${untuk == 'staf' ? 's' : ''}';
      final url = _alamat[untuk] ??= await Unggah.kirim('story/$id.mp4', widget.berkas, 'video/mp4', meta: {'oleh': KabarData.saya, 'untuk': untuk}, maju: (p) {
        if (mounted && ((p * 100).round() != (maju * 100).round())) setState(() => maju = p);
      });
      await KabarData.bagikanStory(url, teks.text.trim(), untuk, const [], id: id, video: true);
      final o = Hp.peta(_kunciJatah);
      await Hp.tulis(_kunciJatah, {'t': L.today(), 'n': o['t'] == L.today() ? ((o['n'] as num?)?.toInt() ?? 0) + 1 : 1});
      if (!mounted) return;
      pesan(context, untuk == 'staf' ? 'Story dibagikan untuk ustadz' : 'Story dibagikan');
      Navigator.pop(context);
    } catch (e) {
      debugPrint('kirim video story: ${e is GagalUnggah ? e : e.runtimeType}');
      if (!mounted) return;
      setState(() => sibuk = '');
      pesan(context, e is GagalUnggah ? e.pesan : 'Story belum terkirim. Periksa internet, lalu coba lagi.');
    }
  }

  @override
  Widget build(BuildContext context) {
    final v = widget.video, privat = KabarData.privat(KabarData.saya);
    Widget kirim(String t, String untuk, IconData i) => Expanded(
          child: FilledButton.icon(
            key: Key('kirim-$untuk'),
            style: FilledButton.styleFrom(backgroundColor: untuk == 'semua' ? Colors.white : const Color(0xFF24382D), foregroundColor: untuk == 'semua' ? WarnaDasar.hijau : Colors.white, minimumSize: const Size.fromHeight(52), padding: const EdgeInsets.symmetric(horizontal: 8)),
            onPressed: sibuk.isEmpty ? () => _kirim(untuk) : null,
            icon: Icon(i, size: 19),
            label: Text(sibuk == untuk ? 'Mengunggah ${(maju * 100).round()}%' : t, textAlign: TextAlign.center, maxLines: 2),
          ),
        );
    return PopScope(
      canPop: sibuk.isEmpty,
      child: AnnotatedRegion<SystemUiOverlayStyle>(
        value: SystemUiOverlayStyle.light,
        child: Scaffold(
          backgroundColor: const Color(0xFF0C130F),
          body: SafeArea(
            child: Column(children: [
              Expanded(
                child: Stack(fit: StackFit.expand, children: [
                  if (v != null)
                    GestureDetector(
                      onTap: () => v.value.isPlaying ? v.pause() : v.play(),
                      child: Center(child: AspectRatio(aspectRatio: v.value.aspectRatio, child: ClipRRect(borderRadius: BorderRadius.circular(16), child: VideoPlayer(v)))),
                    ),
                  Positioned(
                    left: 8,
                    top: 8,
                    child: IconButton(tooltip: 'Tutup', style: IconButton.styleFrom(backgroundColor: const Color(0x73000000), fixedSize: const Size(48, 48)), onPressed: sibuk.isEmpty ? () => Navigator.pop(context) : null, icon: const Icon(Icons.close, color: Colors.white)),
                  ),
                ]),
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(12, 10, 12, 12),
                child: Column(children: [
                  TextField(
                    key: const Key('teks-video'),
                    controller: teks,
                    maxLength: 200,
                    minLines: 1,
                    maxLines: 3,
                    enabled: sibuk.isEmpty,
                    style: const TextStyle(color: Colors.white),
                    decoration: InputDecoration(hintText: 'Tulis keterangan (boleh kosong)', hintStyle: const TextStyle(color: Color(0xB3FFFFFF)), counterText: '', filled: true, fillColor: const Color(0x1FFFFFFF), border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: BorderSide.none)),
                  ),
                  const SizedBox(height: 8),
                  Text(privat ? 'Akun Anda disembunyikan dari wali, jadi story ini hanya untuk ustadz.' : 'Sisa ${sisaJatahVideo()} dari $jatahVideoStory video hari ini', textAlign: TextAlign.center, style: const TextStyle(fontSize: 12.5, color: Color(0xCCFFFFFF))),
                  const SizedBox(height: 10),
                  Row(children: [if (!privat) ...[kirim('Bagikan', 'semua', Icons.send_rounded), const SizedBox(width: 10)], kirim('Hanya Ustadz', 'staf', Icons.star_rounded)]),
                ]),
              ),
            ]),
          ),
        ),
      ),
    );
  }
}
