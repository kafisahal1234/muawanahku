// Kartu Beranda di bawah "Tugas hari ini": Hari ini, Kuis, dan Kajian Islami.
import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';

import 'data.dart';
import 'data_web.dart';
import 'gaya.dart';
import 'harian.dart';

const _hari = ['Senin', 'Selasa', 'Rabu', 'Kamis', "Jum'at", 'Sabtu', 'Ahad'];
const _bulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

BoxDecoration _kotak() => BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(18), border: Border.all(color: const Color(0xFFE1EAE4)),
    boxShadow: const [BoxShadow(color: Color(0x1A083C23), blurRadius: 14, offset: Offset(0, 4))]);

class KartuHariIni extends StatefulWidget {
  const KartuHariIni({super.key, required this.buka});
  final void Function(String) buka;

  @override
  State<KartuHariIni> createState() => _KartuHariIniState();
}

class _KartuHariIniState extends State<KartuHariIni> {
  Map<String, dynamic>? h;
  String tab = 'Ayat';

  @override
  void initState() {
    super.initState();
    rootBundle.loadString('assets/harian.json').then((s) {
      if (mounted) setState(() => h = jsonDecode(s) as Map<String, dynamic>);
    });
  }

  @override
  Widget build(BuildContext context) {
    final t = Data.sekarang();
    return Container(
      key: const Key('hari-ini'),
      margin: const EdgeInsets.fromLTRB(12, 13, 12, 0),
      padding: const EdgeInsets.fromLTRB(16, 14, 16, 14),
      decoration: _kotak(),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Row(children: [
          const Expanded(child: Text('Hari ini', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: tinta))),
          Text('${_hari[t.weekday - 1]}, ${t.day} ${_bulan[t.month - 1]}', style: const TextStyle(fontSize: 12.5, color: redup)),
        ]),
        const SizedBox(height: 8),
        Row(children: [
          for (final x in const ['Ayat', 'Doa', 'Kalam'])
            Expanded(
              child: InkWell(
                onTap: () => setState(() => tab = x),
                child: Container(
                  padding: const EdgeInsets.symmetric(vertical: 8),
                  alignment: Alignment.center,
                  decoration: BoxDecoration(border: Border(bottom: BorderSide(width: 2.5, color: tab == x ? const Color(0xFF0B5D3B) : const Color(0xFFE1EAE4)))),
                  child: Text(x, style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: tab == x ? const Color(0xFF0B5D3B) : redup)),
                ),
              ),
            ),
        ]),
        const SizedBox(height: 12),
        if (h != null) ..._isi(h!, t),
      ]),
    );
  }

  List<Widget> _isi(Map<String, dynamic> h, DateTime t) {
    List<dynamic> pilih(String k, int garam) {
      final l = h[k] as List;
      return l[pilihHarian(t, l.length, garam)] as List;
    }

    Widget arab(String s) => Padding(
          padding: const EdgeInsets.only(bottom: 10),
          // tanda ruku' (U+08D6) tidak ada di huruf bawaan HP dan tampil sebagai kotak
          child: Text(s.replaceAll('\u08D6', '').trim(), textDirection: TextDirection.rtl, style: const TextStyle(fontSize: 23, height: 2, color: tinta)),
        );
    Widget isi(String s) => Text(s, style: const TextStyle(fontSize: 14.5, height: 1.6, color: tinta));
    Widget sumber(String s) => Padding(padding: const EdgeInsets.only(top: 8), child: Text(s, style: const TextStyle(fontSize: 12.5, color: redup)));
    Widget tombol(String teks, String layar) => Padding(
          padding: const EdgeInsets.only(top: 12),
          child: FilledButton.tonalIcon(
            onPressed: () => widget.buka(layar),
            style: FilledButton.styleFrom(backgroundColor: const Color(0xFFE8F4ED), foregroundColor: const Color(0xFF0B5D3B), minimumSize: const Size.fromHeight(42)),
            icon: const Icon(Icons.menu_book_outlined, size: 17),
            label: Text(teks, style: const TextStyle(fontWeight: FontWeight.w700)),
          ),
        );
    if (tab == 'Ayat') {
      final x = pilih('ayat', 11);
      final (s, a, b) = ((x[0] as num).toInt(), (x[1] as num).toInt(), (x[2] as num).toInt());
      return [arab('${x[3]}'), isi('${x[4]}'), sumber('QS. ${namaSurah[s - 1]}: $a${b > a ? '–$b' : ''} · Terjemah Kemenag'), tombol('Baca di Al-Qur\'an', 'Al-Qur\'an')];
    }
    if (tab == 'Doa') {
      final x = pilih('bacaan', 29);
      return [
        Padding(padding: const EdgeInsets.only(bottom: 6), child: Text('${x[3]}', style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w800))),
        arab('${x[4]}'),
        isi('${x[6]}'),
        sumber('${x[7]}'),
        tombol('Buka bacaannya', 'Dzikir & Doa'),
      ];
    }
    final x = pilih('kalam', 47);
    return [arab('${x[3]}'), isi('${x[4]}'), sumber('${x[5]} · ${x[6]}. Terjemah disusun dengan bantuan AI.'), tombol('Baca di kitabnya', 'Fiqih & Kitab')];
  }
}

class KartuKuis extends StatelessWidget {
  const KartuKuis({super.key, required this.skor, required this.buka});
  final int? skor; // sudah main putaran ini
  final VoidCallback buka;

  @override
  Widget build(BuildContext context) {
    final p = putaranKuis(Data.sekarang());
    return InkWell(
      onTap: buka,
      child: Container(
        margin: const EdgeInsets.fromLTRB(12, 13, 12, 0),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        decoration: _kotak(),
        child: Row(children: [
          Container(width: 48, height: 48, decoration: BoxDecoration(color: const Color(0xFFFFF5DC), borderRadius: BorderRadius.circular(14)), child: const Icon(Icons.star, color: Color(0xFFE6A91F), size: 30)),
          const SizedBox(width: 12),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(skor != null ? 'Skor kuis Anda $skor dari 5' : 'Kuis Islami · soal baru', style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
              Text(skor != null ? 'Soal baru hari ${p.baru} · lihat papan juara' : '5 soal ringan · berlaku sampai ${p.sampai}', style: const TextStyle(fontSize: 12.5, color: redup)),
            ]),
          ),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
            decoration: BoxDecoration(color: skor != null ? const Color(0xFFE8F4ED) : const Color(0xFF0B5D3B), borderRadius: BorderRadius.circular(30)),
            child: Text(skor != null ? 'Lihat' : 'Main', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w800, color: skor != null ? const Color(0xFF0B5D3B) : Colors.white)),
          ),
        ]),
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

  Widget _judul(IconData ikon, String t, int n, String layar) => InkWell(
        onTap: () => buka(layar),
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 9),
          child: Row(children: [
            Icon(ikon, size: 17, color: const Color(0xFF0E6E55)),
            const SizedBox(width: 7),
            Text(t, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
            const SizedBox(width: 7),
            Text('$n', style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: redup)),
            const Spacer(),
            const Text('Lihat semua ›', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: Color(0xFF0E6E55))),
          ]),
        ),
      );

  Widget _rak(List<Map<String, dynamic>> l, {required bool isVideo}) => SizedBox(
        height: isVideo ? 178 : 96,
        child: ListView.separated(
          scrollDirection: Axis.horizontal,
          itemCount: l.length,
          separatorBuilder: (_, __) => const SizedBox(width: 10),
          itemBuilder: (context, i) {
            final x = l[i];
            return InkWell(
              onTap: () => _luar(isVideo ? 'https://www.youtube.com/watch?v=${Uri.encodeQueryComponent('${x['i']}')}' : '${x['u']}'),
              child: SizedBox(
                width: 220,
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  if (isVideo)
                    ClipRRect(
                      borderRadius: BorderRadius.circular(12),
                      child: Image.network('https://i.ytimg.com/vi/${Uri.encodeComponent('${x['i']}')}/mqdefault.jpg', width: 220, height: 124, fit: BoxFit.cover,
                          errorBuilder: (_, __, ___) => Container(width: 220, height: 124, color: const Color(0xFF1A221E))),
                    ),
                  const SizedBox(height: 6),
                  Text('${x['j'] ?? ''}', maxLines: isVideo ? 2 : 4, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 13.5, height: 1.35, fontWeight: FontWeight.w700)),
                ]),
              ),
            );
          },
        ),
      );

  @override
  Widget build(BuildContext context) => Container(
        key: const Key('kajian'),
        margin: const EdgeInsets.fromLTRB(12, 13, 12, 0),
        padding: const EdgeInsets.fromLTRB(14, 14, 14, 12),
        decoration: _kotak(),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          const Text('Kajian Islami', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
          if (video.isNotEmpty) ...[_judul(Icons.play_arrow_outlined, 'Video', video.length, 'Video Islami'), _rak(video.take(12).toList(), isVideo: true)],
          if (artikel.isNotEmpty) ...[_judul(Icons.menu_book_outlined, 'Artikel', artikel.length, 'Artikel Islami'), _rak(artikel.take(10).toList(), isVideo: false)],
        ]),
      );
}
