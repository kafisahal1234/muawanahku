// Video dan artikel terkait di bawah jawaban, info kitab, dan topik Belajar (src/terkait.js). Tautannya dipilih per soal di web.
import 'package:flutter/material.dart';

import 'alat_layar.dart';
import 'berkas.dart';
import 'kajian.dart';
import 'layar_video.dart' show SampulVideo, bukaVideo;
import 'tema.dart';

const _situs = {"tafsiralquran.id": "Tafsir Al Quran", "bincangmuslimah.com": "Bincang Muslimah", "islampos.com": "Islampos", "islami.co": "Islami.co", "dalamislam.com": "DalamIslam", "ibtimes.id": "IBTimes", "muhammadiyah.or.id": "Muhammadiyah", "muijatim.or.id": "MUI Jawa Timur", "jaringansantri.com": "Jaringan Santri", "zakat.or.id": "Dompet Dhuafa", "dompetdhuafa.org": "Dompet Dhuafa", "sidogiri.net": "Pondok Sidogiri", "fatwatarjih.or.id": "Fatwa Tarjih Muhammadiyah", "nujateng.com": "NU Jawa Tengah", "dsnmui.or.id": "DSN-MUI", "halalmui.org": "LPPOM MUI", "suaramuhammadiyah.id": "Suara Muhammadiyah", "annur2.net": "Pondok An-Nur II", "nurulhayat.org": "Nurul Hayat", "mubadalah.id": "Mubadalah", "hidayatullah.or.id": "Hidayatullah"};
String _namaSitus(String u) {
  final h = (Uri.tryParse(u)?.host ?? '').replaceFirst(RegExp(r'^(www|web)\.'), ''), l = sumberTautan(u);
  return _situs[h] ?? (l.isEmpty ? h : namaSitus(l));
}

String lamaVideo(int detik) {
  final m = (detik / 60).round() < 1 ? 1 : (detik / 60).round();
  return m < 60 ? '$m menit' : '${m ~/ 60} jam${m % 60 > 0 ? ' ${m % 60} menit' : ''}';
}

/// [id]: id soal, `kitab:<k>`, atau topik Belajar. Tidak tampil bila tidak ada tautannya atau tidak ada internet.
class Terkait extends StatefulWidget {
  const Terkait({super.key, required this.id, this.kategori = 'fiqih', this.maks = 3, this.buka = 2, this.judul = true});
  final String id, kategori;
  final int maks, buka;
  final bool judul;

  static Map? _isi;
  static Future<void> muat() async => _isi ??= await Berkas.json<Map>('hp/terkait');

  static ({List<(Video, int)> v, List<(String, String)> a}) dari(String id, [String kategori = 'fiqih']) {
    final x = (_isi?['t'] as Map?)?[id] as List?, c = _isi?['c'] as List? ?? const [];
    if (x == null) return (v: const [], a: const []);
    return (
      v: [
        for (final y in (x[0] as List).cast<List>())
          if (!VideoIslami.disembunyikan('${y[0]}')) (Video({'i': y[0], 'j': y[1], 's': 'luar', 'sn': c[(y[2] as num).toInt()], 'k': kategori, 't': 0}), y.length > 3 ? ((y[3] as num?) ?? 0).toInt() : 0),
      ],
      a: [for (final y in (x[1] as List).cast<List>()) ('${y[0]}', '${y[1]}')],
    );
  }

  @override
  State<Terkait> createState() => _TerkaitState();
}

class _TerkaitState extends State<Terkait> {
  bool semua = false;

  @override
  void initState() {
    super.initState();
    if (Terkait._isi == null) Terkait.muat().then((_) => mounted ? setState(() {}) : null, onError: (Object e) => debugPrint('terkait: $e'));
  }

  @override
  Widget build(BuildContext context) {
    final p = Terkait.dari(widget.id, widget.kategori), v = p.v.take(widget.maks).toList(), a = p.a.take(widget.maks).toList();
    if (v.isEmpty && a.isEmpty) return const SizedBox.shrink();
    final nv = semua ? v.length : widget.buka, na = semua ? a.length : widget.buka, sisa = (v.length > nv ? v.length - nv : 0) + (a.length > na ? a.length - na : 0);
    return Material(
      key: const Key('terkait'),
      color: Colors.transparent,
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        if (widget.judul) Padding(padding: const EdgeInsets.only(top: 22, bottom: 8), child: Text(v.isNotEmpty && a.isNotEmpty ? 'Video dan artikel terkait' : v.isNotEmpty ? 'Video terkait' : 'Artikel terkait', style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700))),
        for (final (x, d) in v.take(nv))
          InkWell(
            key: Key('terkait-${x.i}'),
            borderRadius: BorderRadius.circular(14),
            onTap: () => bukaVideo(context, x, titip: [for (final y in v) y.$1]),
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 7),
              child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                SizedBox(width: 130, child: SampulVideo(x)),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(x.judul, style: const TextStyle(fontSize: 14.5, height: 1.35, fontWeight: FontWeight.w600)),
                    const SizedBox(height: 3),
                    Text([x.channel, if (d > 0) lamaVideo(d)].join(', '), style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
                  ]),
                ),
              ]),
            ),
          ),
        for (final (u, j) in a.take(na)) BarisDaftar(judul: j, ket: _namaSitus(u), ikon: Icons.article_outlined, kanan: const Icon(Icons.open_in_new, size: 17, color: Warna.redup), ketuk: () => bukaTautan(context, u)),
        if (sisa > 0) TextButton(key: const Key('terkait-lagi'), onPressed: () => setState(() => semua = true), child: Text('Tampilkan $sisa lagi')),
        const Padding(padding: EdgeInsets.only(top: 4, bottom: 8), child: Text('Dari luar aplikasi, pendapatnya bisa berbeda dengan kitab yang dirujuk.', style: TextStyle(fontSize: 12.5, height: 1.4, color: Warna.redup))),
      ]),
    );
  }
}
