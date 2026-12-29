// Story Pondok: baris lingkaran di Kabar, penampil layar penuh, siapa yang melihat, dan Sorotan (src/kabar.js).
import 'dart:convert';

import 'package:flutter/services.dart';
import 'package:video_player/video_player.dart';

import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'kabar.dart';
import 'layar_bap.dart' show gambarSimpan;
import 'layar_buat_story.dart';
import 'layar_kabar.dart' show lembarLapor, unduhGambar;
import 'layar_profil.dart' show FotoAkun;
import 'layar_situs.dart' show waktuRelatif;
import 'material.dart';
import 'tahfidz.dart' show idBaru;
import 'tema.dart';

class BarisStory extends StatelessWidget {
  const BarisStory({super.key});

  @override
  Widget build(BuildContext context) {
    final g = KabarData.story, saya = KabarData.saya, punya = g.any((x) => x.oleh == saya);
    if (KabarData.wali && g.isEmpty) return const SizedBox();
    Widget satu(String nama, Widget isi, VoidCallback ketuk, {Key? kunci}) => InkWell(
          key: kunci,
          onTap: ketuk,
          borderRadius: BorderRadius.circular(16),
          child: SizedBox(
            width: 90,
            child: Column(children: [isi, const SizedBox(height: 5), Text(nama, maxLines: 1, overflow: TextOverflow.ellipsis, textAlign: TextAlign.center, style: const TextStyle(fontSize: 12, color: Warna.tinta))]),
          ),
        );
    Widget cincin(String o, bool baru) => Container(
          padding: const EdgeInsets.all(3),
          decoration: BoxDecoration(shape: BoxShape.circle, gradient: baru ? const LinearGradient(begin: Alignment.bottomLeft, end: Alignment.topRight, colors: [Color(0xFFFEDA75), Color(0xFFFA7E1E), Color(0xFFD62976), Color(0xFF962FBF)]) : null, color: baru ? null : Warna.rel),
          child: Container(padding: const EdgeInsets.all(3), decoration: const BoxDecoration(shape: BoxShape.circle, color: Warna.kartu), child: FotoAkun(id: KabarData.pelaku(o).idFoto, nama: KabarData.pelaku(o).nama, ukuran: 68)),
        );
    return Container(
      decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: Warna.garisTipis))),
      height: 98 + MediaQuery.textScalerOf(context).scale(12) * 1.8,
      child: ListView(scrollDirection: Axis.horizontal, padding: const EdgeInsets.fromLTRB(6, 10, 6, 0), children: [
        if (!KabarData.wali)
          satu(
            punya ? 'Tambah' : 'Story Anda',
            Stack(clipBehavior: Clip.none, children: [
              Container(padding: const EdgeInsets.all(2), decoration: const BoxDecoration(shape: BoxShape.circle, color: Warna.garisTipis), child: Container(padding: const EdgeInsets.all(2), decoration: const BoxDecoration(shape: BoxShape.circle, color: Warna.kartu), child: FotoAkun(id: saya, nama: Data.aktif!.nama, ukuran: 70))),
              const Positioned(right: -2, bottom: 0, child: CircleAvatar(radius: 12, backgroundColor: Warna.kartu, child: CircleAvatar(radius: 10, backgroundColor: Color(0xFF0095F6), child: Icon(Icons.add, size: 16, color: Colors.white)))),
            ]),
            () => buatStory(context),
            kunci: const Key('tambah-story'),
          ),
        for (final x in g) satu(x.oleh == saya ? 'Story Anda' : KabarData.pelaku(x.oleh).nama, cincin(x.oleh, x.baru), () => buka<void>(context, LayarStory(oleh: x.oleh)), kunci: Key('story-${x.oleh}')),
      ]),
    );
  }
}

const _detik = Duration(seconds: 5);

class LayarStory extends StatefulWidget {
  const LayarStory({super.key, required this.oleh});
  final String oleh;

  @override
  State<LayarStory> createState() => _LayarStoryState();
}

class _LayarStoryState extends State<LayarStory> with SingleTickerProviderStateMixin {
  // jalan terus walau animasi HP dimatikan, karena ini hitungan waktu dan bukan hiasan
  late final jalan = AnimationController(vsync: this, duration: _detik, animationBehavior: AnimationBehavior.preserve)..addStatusListener((s) => s == AnimationStatus.completed ? _maju() : null);
  List<String> urut = const [];
  late String oleh = widget.oleh;
  int i = 0;
  String? kini;
  bool siap = false, keluar = false, bisu = false;
  double turun = 0;
  VideoPlayerController? video;

  List<Dok> get _l => KabarData.story.where((g) => g.oleh == oleh).firstOrNull?.l ?? const [];

  @override
  void initState() {
    super.initState();
    () async {
      try {
        await Future.wait([Toko.i.siapkan(kolKabar), KabarData.muat()]);
      } catch (e) {
        debugPrint('story: $e');
      }
      if (!mounted) return;
      siap = true;
      urut = [for (final g in KabarData.story) g.oleh];
      final k = _l.indexWhere((x) => !KabarData.sudahLihat('${x['id']}'));
      i = k < 0 ? 0 : k;
      _mulai();
    }();
  }

  @override
  void dispose() {
    jalan.dispose();
    video?.dispose();
    super.dispose();
  }

  void _tutup() {
    if (keluar || !mounted) return;
    keluar = true;
    jalan.stop();
    Navigator.of(context).pop();
  }

  /// Menayangkan story ke-[i] milik [oleh], mencatat bahwa akun ini sudah melihatnya.
  Future<void> _mulai() async {
    final l = _l;
    if (l.isEmpty) return _tutup();
    i = i.clamp(0, l.length - 1);
    final x = l[i], id = '${x['id']}';
    kini = id;
    video?.dispose();
    video = null;
    jalan
      ..stop()
      ..value = 0
      ..duration = _detik;
    setState(() {});
    if (x['oleh'] != KabarData.saya) KabarData.lihatStory(id).catchError((Object e) => debugPrint('lihat story: $e'));
    if (x['tipe'] != 'video') {
      jalan.forward();
      return;
    }
    final v = video = VideoPlayerController.networkUrl(Uri.parse('${x['foto']}'));
    try {
      await v.initialize();
      if (!mounted || kini != id) return;
      final d = v.value.duration;
      jalan.duration = d > Duration.zero && d < const Duration(seconds: 31) ? d : _detik;
      await v.setVolume(bisu ? 0 : 1);
      await v.play();
      if (mounted && kini == id) {
        setState(() {});
        jalan.forward();
      }
    } catch (e) {
      debugPrint('video story: $e');
      if (mounted && kini == id) {
        pesan(context, 'Video belum bisa diputar.');
        jalan.forward();
      }
    }
  }

  void _pindah(int arah) {
    final k = urut.indexOf(oleh) + arah;
    if (k < 0) return _mulai().ignore();
    if (k >= urut.length || (arah > 0 && urut[k] == KabarData.saya)) return _tutup();
    oleh = urut[k];
    i = 0;
    _mulai();
  }

  void _maju() {
    if (i < _l.length - 1) {
      i++;
      _mulai();
    } else {
      _pindah(1);
    }
  }

  void _mundur() {
    if (i > 0) {
      i--;
      _mulai();
    } else {
      _pindah(-1);
    }
  }

  void _jeda() {
    jalan.stop();
    video?.pause();
  }

  void _lanjut() {
    if (keluar || !mounted) return;
    jalan.forward();
    video?.play();
  }

  /// Story berhenti selama sebuah lembar terbuka.
  Future<void> _selama(Future<Object?> Function() f) async {
    _jeda();
    final r = await f();
    if (r != true) _lanjut();
  }

  Future<bool> _hapus(Dok x) async {
    if (!await tanya(context, 'Hapus story ini?', 'Story akan hilang dari semua akun.', 'Hapus') || !mounted) return false;
    if (!await simpan(context, () => Simpan.buang('story', '${x['id']}'), 'Story dihapus') || !mounted) return false;
    i = (i - 1).clamp(0, 99);
    _mulai();
    return true;
  }

  Future<void> _penonton(Dok x) {
    final l = [for (final v in L.all('storyLihat')) if (v['story'] == x['id']) v]
      ..sort((a, b) => (a['suka'] == true) == (b['suka'] == true) ? ((b['ts'] ?? 0) as num).compareTo((a['ts'] ?? 0) as num) : a['suka'] == true ? -1 : 1);
    return lembar<void>(context, 'Aktivitas, dilihat ${l.length} orang', (c, _) => [
          Catatan(x['untuk'] == 'staf' ? 'Hanya bisa dilihat akun ustadz dan staf.' : 'Bisa dilihat semua akun: ustadz, staf, dan wali santri.'),
          if (l.isEmpty) const Text('Belum ada yang melihat.'),
          for (final v in l)
            if (KabarData.pelaku(v['oleh']) case final p)
              BarisDaftar(depan: FotoAkun(id: p.idFoto, nama: p.nama, ukuran: 40), judul: p.nama, ket: '${p.peran} · ${waktuRelatif(v['ts'])}', kanan: v['suka'] == true ? const Icon(Icons.favorite, size: 18, color: Color(0xFFE0245E)) : null),
        ]);
  }

  Widget _isi(BuildContext context, Dok x, int n) {
    final p = KabarData.pelaku(x['oleh']), milik = x['oleh'] == KabarData.saya, id = '${x['id']}', suka = L.get('storyLihat', '${id}__${KabarData.saya}')?['suka'] == true, v = video;
    final dilihat = [for (final d in L.all('storyLihat')) if (d['story'] == id) d];
    Widget b(String t, IconData k, VoidCallback f, [Key? kunci]) => IconButton(key: kunci, tooltip: t, onPressed: f, icon: Icon(k, color: Colors.white, size: 23));
    return Stack(fit: StackFit.expand, children: [
      if (x['tipe'] == 'video')
        v != null && v.value.isInitialized ? Center(child: AspectRatio(aspectRatio: v.value.aspectRatio, child: VideoPlayer(v))) : const Center(child: CircularProgressIndicator(color: Colors.white))
      else
        gambarSimpan(x['foto'], label: ada(x['teks']) ? '${x['teks']}' : 'Story ${p.nama}'),
      Positioned.fill(
        child: LayoutBuilder(
          builder: (context, k) => GestureDetector(
            key: const Key('area-story'),
            behavior: HitTestBehavior.opaque,
            onTapUp: (e) => e.localPosition.dx < k.maxWidth * .3 ? _mundur() : _maju(),
            onLongPressStart: (_) => _jeda(),
            onLongPressEnd: (_) => _lanjut(),
            onVerticalDragStart: (_) => _jeda(),
            onVerticalDragUpdate: (e) => setState(() => turun += e.delta.dy),
            onVerticalDragEnd: (e) {
              final d = turun, cepat = e.primaryVelocity ?? 0;
              setState(() => turun = 0);
              if (d > 110 || cepat > 900) return _tutup();
              if (milik && (d < -60 || cepat < -900)) {
                _selama(() => _penonton(x));
              } else {
                _lanjut();
              }
            },
            onHorizontalDragEnd: (e) {
              final c = e.primaryVelocity ?? 0;
              if (c.abs() > 250) _pindah(c < 0 ? 1 : -1);
            },
          ),
        ),
      ),
      const Positioned(left: 0, right: 0, top: 0, height: 130, child: IgnorePointer(child: DecoratedBox(decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0x99000000), Color(0x00000000)]))))),
      SafeArea(
        child: Column(children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(10, 8, 10, 6),
            child: Row(children: [
              for (var s = 0; s < n; s++)
                Expanded(
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 1.5),
                    child: AnimatedBuilder(
                      animation: jalan,
                      builder: (_, __) => LinearProgressIndicator(value: s < i ? 1 : s == i ? jalan.value : 0, minHeight: 2.5, borderRadius: BorderRadius.circular(2), color: Colors.white, backgroundColor: const Color(0x59FFFFFF)),
                    ),
                  ),
                ),
            ]),
          ),
          Padding(
            padding: const EdgeInsets.only(left: 12),
            child: Row(children: [
              FotoAkun(id: p.idFoto, nama: p.nama, ukuran: 38),
              const SizedBox(width: 10),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(p.nama, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontSize: 14.5, fontWeight: FontWeight.w700)),
                  Text('${waktuRelatif(x['ts'])}${x['untuk'] == 'staf' ? ' · hanya ustadz' : ''}', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Color(0xE6FFFFFF), fontSize: 12)),
                ]),
              ),
              if (x['tipe'] == 'video')
                b(bisu ? 'Nyalakan suara' : 'Matikan suara', bisu ? Icons.volume_off : Icons.volume_up, () {
                  setState(() => bisu = !bisu);
                  video?.setVolume(bisu ? 0 : 1);
                }),
              if (KabarData.admin && x['tipe'] != 'video') b('Jadikan sorotan', Icons.bookmark_add_outlined, () => _selama(() => _lembarSorotan(context, x)), const Key('jadi-sorotan')),
              if (milik || KabarData.pengurus)
                b('Hapus story', Icons.delete_outline, () => _selama(() => _hapus(x)), const Key('hapus-story'))
              else
                b('Laporkan story', Icons.flag_outlined, () => _selama(() async {
                      final jadi = await lembarLapor(context, jenis: 'story', target: id, isi: '${x['teks'] ?? ''}', dari: '${x['oleh']}');
                      if (jadi && mounted) _mulai();
                      return jadi;
                    }), const Key('lapor-story')),
              b('Tutup', Icons.close, _tutup, const Key('tutup-story')),
            ]),
          ),
          const Spacer(),
          if (ada(x['teks']))
            IgnorePointer(
              child: Container(
                margin: const EdgeInsets.fromLTRB(16, 0, 16, 10),
                padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
                decoration: BoxDecoration(color: const Color(0x80000000), borderRadius: BorderRadius.circular(12)),
                child: Text('${x['teks']}', textAlign: TextAlign.center, maxLines: 4, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontSize: 14.5, height: 1.4)),
              ),
            ),
          if (milik)
            TextButton.icon(
              key: const Key('penonton'),
              onPressed: () => _selama(() => _penonton(x)),
              icon: const Icon(Icons.keyboard_arrow_up, color: Colors.white),
              label: Text(dilihat.isEmpty ? 'Belum ada yang melihat' : 'Dilihat ${dilihat.length} orang${dilihat.any((d) => d['suka'] == true) ? ', ${dilihat.where((d) => d['suka'] == true).length} Barakallah' : ''}', style: const TextStyle(color: Colors.white)),
            )
          else
            IconButton(
              key: const Key('suka-story'),
              tooltip: 'Barakallah',
              isSelected: suka,
              onPressed: () {
                HapticFeedback.lightImpact();
                simpan(context, () => KabarData.lihatStory(id, suka: !suka));
              },
              icon: const Icon(Icons.favorite_border, color: Colors.white, size: 32),
              selectedIcon: const Icon(Icons.favorite, color: Color(0xFFFF4D74), size: 32),
            ),
          const SizedBox(height: 8),
        ]),
      ),
    ]);
  }

  @override
  Widget build(BuildContext context) => AnnotatedRegion(
        value: SystemUiOverlayStyle.light.copyWith(statusBarColor: Colors.transparent),
        child: Scaffold(
          backgroundColor: Colors.black,
          body: !siap
              ? const Center(child: CircularProgressIndicator(color: Colors.white))
              : ListenableBuilder(
                  listenable: Toko.i,
                  builder: (context, _) {
                    final l = _l, x = l.isEmpty ? null : l[i.clamp(0, l.length - 1)];
                    if (x == null) {
                      WidgetsBinding.instance.addPostFrameCallback((_) => _tutup());
                      return const SizedBox();
                    }
                    return Transform.translate(offset: Offset(0, turun > 0 ? turun : 0), child: _isi(context, x, l.length));
                  },
                ),
        ),
      );
}

// ---------- Sorotan ----------
Future<void> _lembarSorotan(BuildContext context, Dok x) {
  final lama = {for (final s in L.all('sorotan')) '${s['judul']}'}, pilihan = {...lama, 'Kegiatan', "Tasmi'", 'Khataman', 'Prestasi', 'Ramadhan'}.take(8).toList();
  var judul = lama.firstOrNull ?? 'Kegiatan', ke = 0;
  return lembar<void>(context, 'Simpan ke Sorotan', (c, set) => [
        const Catatan('Foto story ini tampil terus di profil pondok, dikelompokkan per judul.'),
        Wrap(spacing: 8, children: [
          for (final t in pilihan)
            ChoiceChip(label: Text(t), selected: t == judul, onSelected: (_) => set(() {
                  judul = t;
                  ke++;
                })),
        ]),
        const SizedBox(height: 10),
        IsianTeks(key: ValueKey('judul-sorotan-$ke'), label: 'Judul sorotan', nilai: judul, maks: 24, ubah: (v) => judul = v),
        TombolUtama(
          key: const Key('simpan-sorotan'),
          teks: 'Simpan ke Sorotan',
          ketuk: () async {
            final j = judul.trim();
            if (j.isEmpty) return;
            final ok = await simpan(c, () async {
              var foto = '${x['foto']}';
              // foto story yang tersimpan sebagai berkas dihapus server sesudah 2 hari, jadi sorotan memakai salinannya sendiri
              if (foto.startsWith('https://')) foto = 'data:image/jpeg;base64,${base64Encode(await unduhGambar(foto))}';
              final t = '${x['teks'] ?? ''}';
              await Simpan.tulis('sorotan', idBaru('so'), {'foto': foto, 'teks': t.length > 200 ? t.substring(0, 200) : t, 'judul': j, 'oleh': KabarData.saya, 'ts': DateTime.now().millisecondsSinceEpoch});
            });
            if (ok && c.mounted) Navigator.pop(c);
            if (ok && context.mounted) pesan(context, 'Disimpan ke Sorotan profil pondok');
          },
        ),
      ]);
}

Map<String, List<Dok>> get _sorotan {
  final g = <String, List<Dok>>{};
  for (final x in [...L.all('sorotan')]..sort((a, b) => ((b['ts'] ?? 0) as num).compareTo((a['ts'] ?? 0) as num))) {
    (g['${x['judul']}'] ??= []).add(x);
  }
  return g;
}

class BarisSorotan extends StatelessWidget {
  const BarisSorotan({super.key});

  @override
  Widget build(BuildContext context) {
    final g = _sorotan;
    if (g.isEmpty) {
      return KabarData.admin ? const Padding(padding: EdgeInsets.fromLTRB(14, 12, 14, 0), child: Text('Sorotan: buka story, lalu ketuk ikon simpan di atasnya agar fotonya tampil terus di sini.', style: TextStyle(fontSize: 13, color: Warna.redup))) : const SizedBox();
    }
    return SizedBox(
      height: 92 + MediaQuery.textScalerOf(context).scale(12) * 1.8,
      child: ListView(scrollDirection: Axis.horizontal, padding: const EdgeInsets.fromLTRB(8, 14, 8, 0), children: [
        for (final e in g.entries)
          InkWell(
            key: Key('sorotan-${e.key}'),
            borderRadius: BorderRadius.circular(16),
            onTap: () => buka<void>(context, LayarSorotan(judul: e.key)),
            child: SizedBox(
              width: 84,
              child: Column(children: [
                Container(
                  width: 68,
                  height: 68,
                  padding: const EdgeInsets.all(3),
                  decoration: BoxDecoration(shape: BoxShape.circle, border: Border.all(color: Warna.rel, width: 1.5)),
                  child: ClipOval(child: gambarSimpan(e.value.first['foto'], fit: BoxFit.cover, label: e.key)),
                ),
                const SizedBox(height: 5),
                Text(e.key, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12)),
              ]),
            ),
          ),
      ]),
    );
  }
}

class LayarSorotan extends StatefulWidget {
  const LayarSorotan({super.key, required this.judul});
  final String judul;

  @override
  State<LayarSorotan> createState() => _LayarSorotanState();
}

class _LayarSorotanState extends State<LayarSorotan> {
  int i = 0;

  @override
  Widget build(BuildContext context) => Scaffold(
        backgroundColor: Colors.black,
        body: ListenableBuilder(
          listenable: Toko.i,
          builder: (context, _) {
            final l = _sorotan[widget.judul] ?? const <Dok>[];
            if (l.isEmpty) return Center(child: TextButton(onPressed: () => Navigator.pop(context), child: const Text('Sorotan ini sudah kosong. Kembali', style: TextStyle(color: Colors.white))));
            final n = i.clamp(0, l.length - 1);
            return Stack(children: [
              PageView(onPageChanged: (v) => setState(() => i = v), children: [
                for (final x in l) Center(child: gambarSimpan(x['foto'], label: ada(x['teks']) ? '${x['teks']}' : widget.judul)),
              ]),
              SafeArea(
                child: Padding(
                  padding: const EdgeInsets.only(left: 16, top: 6),
                  child: Row(children: [
                    Expanded(
                      child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text(widget.judul, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.w700)),
                        Text('${n + 1} dari ${l.length} · ${L.fmtTgl(L.tglWib(l[n]['ts']), false)}', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Color(0xE6FFFFFF), fontSize: 12.5)),
                      ]),
                    ),
                    if (KabarData.admin)
                      IconButton(
                        tooltip: 'Hapus dari sorotan',
                        icon: const Icon(Icons.delete_outline, color: Colors.white),
                        onPressed: () async {
                          if (await tanya(context, 'Hapus dari sorotan?', 'Foto ini tidak lagi tampil di profil pondok.', 'Hapus') && context.mounted) await simpan(context, () => Simpan.buang('sorotan', '${l[n]['id']}'), 'Dihapus dari sorotan');
                        },
                      ),
                    IconButton(tooltip: 'Tutup', icon: const Icon(Icons.close, color: Colors.white, size: 27), onPressed: () => Navigator.pop(context)),
                  ]),
                ),
              ),
            ]);
          },
        ),
      );
}
