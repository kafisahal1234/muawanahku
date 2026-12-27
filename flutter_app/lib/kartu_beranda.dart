// Kartu Beranda di bawah "Tugas hari ini": Hari ini, Kuis, dan Kajian Islami.
import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:share_plus/share_plus.dart';
import 'package:url_launcher/url_launcher.dart';

import 'data.dart';
import 'data_web.dart';
import 'harian.dart';
import 'isi_beranda.dart';
import 'tema.dart';

const _hari = ['Senin', 'Selasa', 'Rabu', 'Kamis', "Jum'at", 'Sabtu', 'Ahad'];
const _bulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

BoxDecoration _kotak() => BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(18), border: Border.all(color: Warna.garisTipis));

/// "Hari ini": Ayat, Doa, dan Kalam sebagai kartu geser; tab dan geseran saling mengikuti.
class KartuHariIni extends StatefulWidget {
  const KartuHariIni({super.key, required this.buka});
  final void Function(String) buka;

  @override
  State<KartuHariIni> createState() => _KartuHariIniState();
}

class _KartuHariIniState extends State<KartuHariIni> {
  static const _tab = ['Ayat', 'Doa', 'Kalam'];
  Map<String, dynamic>? h;
  int tab = 0;
  final geser = ScrollController();
  bool menuju = false; // sedang digeser oleh ketukan tab

  @override
  void initState() {
    super.initState();
    rootBundle.loadString('assets/harian.json').then((s) {
      if (mounted) setState(() => h = jsonDecode(s) as Map<String, dynamic>);
    });
  }

  @override
  void dispose() {
    geser.dispose();
    super.dispose();
  }

  Future<void> _pilih(int i, double lebar) async {
    setState(() => tab = i);
    if (!geser.hasClients) return;
    final tujuan = (i * (lebar + 10)).clamp(0.0, geser.position.maxScrollExtent).toDouble();
    menuju = true;
    final d = gerak(context, 250);
    if (d == Duration.zero) {
      geser.jumpTo(tujuan);
    } else {
      await geser.animateTo(tujuan, duration: d, curve: Curves.easeOut);
    }
    menuju = false;
  }

  @override
  Widget build(BuildContext context) {
    final t = Data.sekarang();
    return LayoutBuilder(builder: (context, batas) {
      // kartu berikutnya terlihat sedikit
      final lebar = (batas.maxWidth - 56).clamp(240.0, 420.0).toDouble();
      return Padding(
        key: const Key('hari-ini'),
        padding: const EdgeInsets.fromLTRB(0, 16, 0, 16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Wrap(alignment: WrapAlignment.spaceBetween, crossAxisAlignment: WrapCrossAlignment.center, spacing: 10, children: [
              const Text('Hari ini', style: gayaJudulBagian),
              Text('${_hari[t.weekday - 1]}, ${t.day} ${_bulan[t.month - 1]}', style: const TextStyle(fontSize: 13, color: Warna.redup)),
            ]),
          ),
          const SizedBox(height: 6),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: Row(children: [
              for (var i = 0; i < 3; i++)
                Expanded(
                  child: Semantics(
                    selected: tab == i,
                    button: true,
                    child: InkWell(
                      onTap: () => _pilih(i, lebar),
                      child: Container(
                        constraints: const BoxConstraints(minHeight: 48),
                        alignment: Alignment.center,
                        decoration: BoxDecoration(border: Border(bottom: BorderSide(width: 3, color: tab == i ? Warna.hijau : Colors.transparent))),
                        child: Text(_tab[i], style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: tab == i ? Warna.hijau : Warna.redup)),
                      ),
                    ),
                  ),
                ),
            ]),
          ),
          const SizedBox(height: 12),
          if (h != null)
            NotificationListener<ScrollUpdateNotification>(
              onNotification: (n) {
                if (!menuju) {
                  final i = n.metrics.pixels >= n.metrics.maxScrollExtent - 4 ? 2 : (n.metrics.pixels / (lebar + 10)).round().clamp(0, 2);
                  if (i != tab) setState(() => tab = i);
                }
                return false;
              },
              child: SingleChildScrollView(
                key: const Key('hari-ini-geser'),
                controller: geser,
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 16),
                child: IntrinsicHeight(
                  child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                    for (var i = 0; i < 3; i++)
                      Container(
                        width: lebar,
                        margin: EdgeInsets.only(left: i == 0 ? 0 : 10),
                        padding: const EdgeInsets.fromLTRB(16, 14, 16, 12),
                        decoration: BoxDecoration(color: Warna.latar, borderRadius: BorderRadius.circular(20), border: Border.all(color: Warna.garisTipis)),
                        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: _isi(i, h!, t)),
                      ),
                  ]),
                ),
              ),
            ),
        ]),
      );
    });
  }

  List<Widget> _isi(int i, Map<String, dynamic> h, DateTime t) {
    List<dynamic> pilih(String k, int garam) {
      final l = h[k] as List;
      return l[pilihHarian(t, l.length, garam)] as List;
    }

    // Teks Arab diambil utuh dari data. Ayat memakai huruf LPMQ (Kemenag).
    Widget arab(String s, String huruf) => Padding(
          padding: const EdgeInsets.only(bottom: 10),
          child: Text(s, textDirection: TextDirection.rtl, textAlign: TextAlign.right, style: TextStyle(fontFamily: huruf, fontSize: 23, height: 2, color: Warna.tinta)),
        );
    Widget isi(String s) => Text(s, style: const TextStyle(fontSize: 14, height: 1.55, color: Warna.tinta));
    Widget sumber(String s) => Padding(padding: const EdgeInsets.only(top: 8), child: Text(s, style: const TextStyle(fontSize: 12.5, color: Warna.redup)));
    Widget tombol(String teks, String layar, String judulBagi, String teksBagi) => Padding(
          padding: const EdgeInsets.only(top: 12),
          child: Row(children: [
            Expanded(
              child: FilledButton.icon(
                onPressed: () => widget.buka(layar),
                style: FilledButton.styleFrom(backgroundColor: Warna.hijauMuda, foregroundColor: Warna.hijau, minimumSize: const Size.fromHeight(48)),
                icon: const Icon(Icons.menu_book_outlined, size: 18),
                label: Text(teks, textAlign: TextAlign.center, style: const TextStyle(fontWeight: FontWeight.w700)),
              ),
            ),
            const SizedBox(width: 8),
            Builder(
              builder: (tombolContext) => IconButton(
                tooltip: judulBagi,
                style: IconButton.styleFrom(backgroundColor: Warna.hijauMuda, fixedSize: const Size(48, 48)),
                onPressed: () {
                  final kotak = tombolContext.findRenderObject() as RenderBox?;
                  SharePlus.instance.share(ShareParams(text: teksBagi, sharePositionOrigin: kotak == null ? null : kotak.localToGlobal(Offset.zero) & kotak.size));
                },
                icon: const Icon(Icons.ios_share, size: 19, color: Warna.hijau),
              ),
            ),
          ]),
        );
    const dari = 'Dibagikan dari MuawanahQu';
    if (i == 0) {
      final x = pilih('ayat', 11);
      final (s, a, b) = ((x[0] as num).toInt(), (x[1] as num).toInt(), (x[2] as num).toInt());
      final label = 'QS. ${namaSurah[s - 1]}: $a${b > a ? '–$b' : ''}';
      return [
        arab('${x[3]}', 'LPMQ'),
        isi('${x[4]}'),
        sumber('$label · Terjemah Kemenag'),
        const Spacer(),
        tombol('Baca di Al-Qur\'an', 'Al-Qur\'an', 'Bagikan ayat', '${x[3]}\n\n"${x[4]}"\n($label)\n\n$dari'),
      ];
    }
    if (i == 1) {
      final x = pilih('bacaan', 29);
      return [
        Padding(padding: const EdgeInsets.only(bottom: 6), child: Text('${x[3]}', style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700))),
        arab('${x[4]}', 'Naskh'),
        isi('${x[6]}'),
        sumber('${x[7]}'),
        const Spacer(),
        tombol('Buka bacaannya', 'Dzikir & Doa', 'Bagikan doa', '${x[3]}\n\n${x[4]}\n\n${x[5]}\n\nArtinya: "${x[6]}"\n(${x[7]})\n\n$dari'),
      ];
    }
    final x = pilih('kalam', 47);
    return [
      arab('${x[3]}', 'Naskh'),
      isi('${x[4]}'),
      sumber('${x[5]} · ${x[6]}. Terjemah disusun dengan bantuan AI.'),
      const Spacer(),
      tombol('Baca di kitabnya', 'Fiqih & Kitab', 'Bagikan kalam', '${x[3]}\n\n"${x[4]}"\n(${x[5]}, ${x[6]})\n\n$dari'),
    ];
  }
}

class KartuKuis extends StatelessWidget {
  const KartuKuis({super.key, required this.skor, required this.buka});
  final int? skor; // sudah main putaran ini
  final VoidCallback buka;

  @override
  Widget build(BuildContext context) {
    final p = putaranKuis(Data.sekarang());
    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 12, 12, 10),
      child: InkWell(
      borderRadius: BorderRadius.circular(18),
      onTap: buka,
      child: Container(
        padding: const EdgeInsets.all(12),
        decoration: _kotak(),
        child: Row(children: [
          Container(width: 44, height: 44, decoration: BoxDecoration(color: const Color(0xFFFFF5DC), borderRadius: BorderRadius.circular(14)), child: const Icon(Icons.star, color: Color(0xFFE6A91F), size: 30)),
          const SizedBox(width: 12),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(skor != null ? 'Skor kuis Anda $skor dari 5' : 'Kuis Islami · soal baru', style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
              Text(skor != null ? 'Soal baru hari ${p.baru} · lihat papan juara' : '5 soal ringan · berlaku sampai ${p.sampai}', style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
            ]),
          ),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            decoration: BoxDecoration(color: skor != null ? const Color(0xFFE8F4ED) : const Color(0xFF0B5D3B), borderRadius: BorderRadius.circular(30)),
            child: Text(skor != null ? 'Lihat' : 'Main', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w800, color: skor != null ? const Color(0xFF0B5D3B) : Colors.white)),
          ),
        ]),
      ),
    ),
    );
  }
}

/// Video dan artikel terbaru (mk_video, mk_artikel). Diketuk: dibuka di sumbernya.
class KartuKajian extends StatelessWidget {
  const KartuKajian({super.key, required this.video, required this.artikel, required this.buka});
  final List<Map<String, dynamic>> video, artikel;
  final void Function(String) buka;

  void _luar(String u) {
    final uri = Uri.tryParse(u);
    if (uri != null && uri.scheme == 'https') launchUrl(uri, mode: LaunchMode.externalApplication);
  }

  Widget _judul(IconData ikon, String t, String layar) => InkWell(
        onTap: () => buka(layar),
        child: Container(
          constraints: const BoxConstraints(minHeight: 48),
          padding: const EdgeInsets.symmetric(horizontal: 16),
          child: Row(children: [
            Icon(ikon, size: 18, color: Warna.hijau),
            const SizedBox(width: 7),
            Expanded(child: Text(t, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700))),
            const Text('Lihat semua ›', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: Warna.hijau)),
          ]),
        ),
      );

  Widget _rak(List<Map<String, dynamic>> l, {required bool isVideo}) => SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 16),
        child: IntrinsicHeight(
          child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            for (final (i, x) in l.indexed)
              Padding(
                padding: EdgeInsets.only(left: i == 0 ? 0 : 10),
                child: InkWell(
                  borderRadius: BorderRadius.circular(14),
                  onTap: () => _luar(isVideo ? 'https://www.youtube.com/watch?v=${Uri.encodeQueryComponent('${x['i']}')}' : '${x['u']}'),
                  child: Container(
                    width: isVideo ? 176 : 210,
                    constraints: const BoxConstraints(minHeight: 48),
                    padding: isVideo ? EdgeInsets.zero : const EdgeInsets.all(12),
                    decoration: isVideo ? null : _kotak(),
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      if (isVideo) ...[
                        ClipRRect(
                          borderRadius: BorderRadius.circular(14),
                          child: Image.network('https://i.ytimg.com/vi/${Uri.encodeComponent('${x['i']}')}/mqdefault.jpg', width: 176, height: 99, fit: BoxFit.cover,
                              excludeFromSemantics: true,
                              errorBuilder: (_, __, ___) => Container(width: 176, height: 99, color: Warna.hijauMuda, child: const Icon(Icons.play_arrow_outlined, color: Warna.hijau, size: 30))),
                        ),
                        const SizedBox(height: 6),
                      ],
                      Text('${x['j'] ?? ''}', maxLines: isVideo ? 2 : 4, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 13.5, height: 1.35, fontWeight: FontWeight.w700)),
                    ]),
                  ),
                ),
              ),
          ]),
        ),
      );

  @override
  Widget build(BuildContext context) => Padding(
        key: const Key('kajian'),
        padding: const EdgeInsets.symmetric(vertical: 16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          const Padding(padding: EdgeInsets.symmetric(horizontal: 16), child: Text('Kajian Islami', style: gayaJudulBagian)),
          if (video.isNotEmpty) ...[_judul(Icons.play_arrow_outlined, 'Video', 'Video Islami'), _rak(video.take(12).toList(), isVideo: true)],
          if (artikel.isNotEmpty) ...[_judul(Icons.menu_book_outlined, 'Artikel', 'Artikel Islami'), _rak(artikel.take(10).toList(), isVideo: false)],
        ]),
      );
}
