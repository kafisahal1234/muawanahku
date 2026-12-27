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

/// "Hari ini": Ayat, Doa, dan Kalam masing-masing selebar penuh; bisa digeser atau diketuk tabnya.
/// Tingginya mengikuti isi yang sedang tampil, jadi tidak ada ruang kosong di bawah (web 20.10).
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
  final _geser = PageController();
  final _kunci = [GlobalKey(), GlobalKey(), GlobalKey()];
  final _tinggi = <double?>[null, null, null];

  @override
  void dispose() {
    _geser.dispose();
    super.dispose();
  }

  void _ukur(Duration _) {
    if (!mounted) return;
    var beda = false;
    for (var i = 0; i < 3; i++) {
      final t = _kunci[i].currentContext?.size?.height;
      if (t != null && t != _tinggi[i]) {
        _tinggi[i] = t;
        beda = true;
      }
    }
    if (beda) setState(() {});
  }

  void _pilih(int i) {
    if (MediaQuery.disableAnimationsOf(context)) {
      _geser.jumpToPage(i);
    } else {
      _geser.animateToPage(i, duration: const Duration(milliseconds: 260), curve: Curves.easeOutCubic);
    }
  }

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
    return Padding(
      key: const Key('hari-ini'),
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 16),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Wrap(alignment: WrapAlignment.spaceBetween, crossAxisAlignment: WrapCrossAlignment.center, spacing: 10, children: [
          const Text('Hari ini', style: gayaJudulBagian),
          Text('${_hari[t.weekday - 1]}, ${t.day} ${_bulan[t.month - 1]}', style: const TextStyle(fontSize: 13, color: Warna.redup)),
        ]),
        const SizedBox(height: 6),
        _DeretTab(tab: _tab, aktif: tab, pilih: _pilih),
        const SizedBox(height: 12),
        if (h != null)
          NotificationListener<SizeChangedLayoutNotification>(
            onNotification: (_) {
              WidgetsBinding.instance.addPostFrameCallback(_ukur);
              return true;
            },
            child: AnimatedContainer(
              duration: _tinggi[tab] == null ? Duration.zero : gerak(context, 220),
              curve: Curves.easeOutCubic,
              height: _tinggi[tab] ?? 260,
              child: PageView.builder(
                key: const Key('hari-ini-geser'),
                controller: _geser,
                allowImplicitScrolling: true,
                onPageChanged: (i) => setState(() => tab = i),
                itemCount: 3,
                itemBuilder: (_, i) {
                  WidgetsBinding.instance.addPostFrameCallback(_ukur);
                  // isi diukur setinggi aslinya; kotaknya yang mengikuti
                  return ClipRect(
                    child: OverflowBox(
                      alignment: Alignment.topCenter,
                      minHeight: 0,
                      maxHeight: double.infinity,
                      child: SizeChangedLayoutNotifier(
                        child: Container(
                          key: _kunci[i],
                          width: double.infinity,
                          padding: const EdgeInsets.fromLTRB(16, 14, 16, 12),
                          decoration: BoxDecoration(color: Warna.latar, borderRadius: BorderRadius.circular(20), border: Border.all(color: Warna.garisTipis)),
                          child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: _isi(i, h!, t)),
                        ),
                      ),
                    ),
                  );
                },
              ),
            ),
          ),
      ]),
    );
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
        tombol('Buka bacaannya', 'Dzikir & Doa', 'Bagikan doa', '${x[3]}\n\n${x[4]}\n\n${x[5]}\n\nArtinya: "${x[6]}"\n(${x[7]})\n\n$dari'),
      ];
    }
    final x = pilih('kalam', 47);
    return [
      arab('${x[3]}', 'Naskh'),
      isi('${x[4]}'),
      sumber('${x[5]} · ${x[6]}. Terjemah disusun dengan bantuan AI.'),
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

class _DeretTab extends StatelessWidget {
  const _DeretTab({required this.tab, required this.aktif, required this.pilih});
  final List<String> tab;
  final int aktif;
  final void Function(int) pilih;

  @override
  Widget build(BuildContext context) => Row(children: [
        for (var i = 0; i < tab.length; i++)
          Expanded(
            child: Semantics(
              selected: aktif == i,
              button: true,
              child: InkWell(
                onTap: () => pilih(i),
                child: Container(
                  constraints: const BoxConstraints(minHeight: 48),
                  alignment: Alignment.center,
                  decoration: BoxDecoration(border: Border(bottom: BorderSide(width: 3, color: aktif == i ? Warna.hijau : Warna.garisTipis))),
                  child: Text(tab[i], style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700, color: aktif == i ? Warna.tinta : Warna.redup)),
                ),
              ),
            ),
          ),
      ]);
}

const _namaKategori = {'ibadah': 'Ibadah', 'fiqih': 'Fiqih', 'doa': 'Doa & Dzikir', 'quran': "Al-Qur'an & Hadits", 'tajwid': 'Tajwid & Tahsin', 'muamalah': 'Muamalah', 'pesantren': 'Pesantren & Pendidikan', 'keluarga': 'Keluarga & Anak', 'hikmah': 'Hikmah', 'sirah': 'Sirah & Sejarah', 'khutbah': 'Khutbah'};
const _warnaKategori = {'ibadah': Color(0xFF1B7A70), 'doa': Color(0xFF1D7449), 'quran': Color(0xFF8A6430), 'hikmah': Color(0xFF3B5395), 'khutbah': Color(0xFF8C3849), 'keluarga': Color(0xFF87487A), 'tajwid': Color(0xFF2F7A8C), 'muamalah': Color(0xFF8E6C1E), 'fiqih': Color(0xFF2E7390), 'sirah': Color(0xFF7A4E32)};
const _namaSitus = {'kmg': 'Kemenag', 'md': 'Muhammadiyah', 'sm': 'Suara Muhammadiyah', 'tarjih': 'Majelis Tarjih Muhammadiyah', 'pwmu': 'PWMU Muhammadiyah Jatim', 'nu': 'NU Online', 'tbi': 'Tebuireng Online', 'lirboyo': 'Pondok Lirboyo', 'mui': 'MUI', 'dmi': 'Dewan Masjid Indonesia', 'nujateng': 'NU Jawa Tengah', 'sidogiri': 'Pondok Sidogiri', 'muijatim': 'MUI Jawa Timur', 'halalmui': 'LPPOM MUI'};

/// Video dan artikel terbaru (mk_video, mk_artikel), tersusun ke bawah dengan dua tab seperti web.
/// Diketuk: dibuka di sumbernya.
class KartuKajian extends StatefulWidget {
  const KartuKajian({super.key, required this.video, required this.artikel, required this.buka});
  final List<Map<String, dynamic>> video, artikel;
  final void Function(String) buka;

  @override
  State<KartuKajian> createState() => _KartuKajianState();
}

class _KartuKajianState extends State<KartuKajian> {
  int tab = 0, banyak = 6;

  void _luar(String u) {
    final uri = Uri.tryParse(u);
    if (uri != null && uri.scheme == 'https') launchUrl(uri, mode: LaunchMode.externalApplication);
  }

  Widget _gambar(String? url, double lebar, double tinggi, IconData ikon) {
    Widget kosong() => Container(width: lebar, height: tinggi, color: Warna.hijauMuda, child: Icon(ikon, color: Warna.hijau, size: 28));
    if (url == null || !url.startsWith('https://')) return kosong();
    return Image.network(url, width: lebar, height: tinggi, fit: BoxFit.cover, excludeFromSemantics: true, errorBuilder: (_, __, ___) => kosong());
  }

  Widget _baris({required Widget gambar, required String? kategori, required String judul, required String asal, required String url}) => InkWell(
        onTap: () => _luar(url),
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 12),
          decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: Warna.garisTipis))),
          child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            ClipRRect(borderRadius: BorderRadius.circular(12), child: gambar),
            const SizedBox(width: 12),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Row(children: [
                  Container(width: 7, height: 7, decoration: BoxDecoration(shape: BoxShape.circle, color: _warnaKategori[kategori] ?? _warnaKategori['hikmah'])),
                  const SizedBox(width: 6),
                  Expanded(child: Text(_namaKategori[kategori] ?? 'Kajian', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600, color: Warna.redup))),
                ]),
                const SizedBox(height: 2),
                Text(judul, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 15, height: 1.35, fontWeight: FontWeight.w600)),
                const SizedBox(height: 2),
                Text(asal, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
              ]),
            ),
          ]),
        ),
      );

  Widget _video(Map<String, dynamic> x) => _baris(
        gambar: _gambar('https://i.ytimg.com/vi/${Uri.encodeComponent('${x['i']}')}/mqdefault.jpg', 128, 72, Icons.play_arrow_outlined),
        kategori: x['k'] as String?,
        judul: '${x['j'] ?? ''}',
        asal: '${x['sn'] ?? 'YouTube'}',
        url: 'https://www.youtube.com/watch?v=${Uri.encodeQueryComponent('${x['i']}')}',
      );

  Widget _artikel(Map<String, dynamic> x) => _baris(
        gambar: _gambar(x['g'] as String?, 84, 84, Icons.menu_book_outlined),
        kategori: x['k'] as String?,
        judul: '${x['j'] ?? ''}',
        asal: _namaSitus[x['s']] ?? '${x['s'] ?? 'Sumber'}',
        url: '${x['u']}',
      );

  @override
  Widget build(BuildContext context) {
    final vid = tab == 0;
    final l = vid ? widget.video : widget.artikel;
    final semua = vid ? 'Semua video' : 'Semua artikel';
    final gaya = OutlinedButton.styleFrom(minimumSize: const Size.fromHeight(48), foregroundColor: Warna.tinta, backgroundColor: Colors.white, side: const BorderSide(color: Warna.garisTipis), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)));
    return Padding(
      key: const Key('kajian'),
      padding: const EdgeInsets.all(16),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        const Text('Kajian Islami', style: gayaJudulBagian),
        const SizedBox(height: 6),
        _DeretTab(tab: const ['Video', 'Artikel'], aktif: tab, pilih: (i) => setState(() {
          tab = i;
          banyak = 6;
        })),
        const SizedBox(height: 4),
        if (l.isEmpty)
          Padding(padding: const EdgeInsets.symmetric(vertical: 16), child: Text(vid ? 'Belum ada video.' : 'Belum ada artikel.', style: const TextStyle(color: Warna.redup)))
        else
          for (final x in l.take(banyak)) vid ? _video(x) : _artikel(x),
        if (l.length > 1) ...[
          const SizedBox(height: 16),
          Row(children: [
            if (l.length > banyak) ...[
              Expanded(child: OutlinedButton(style: gaya, onPressed: () => setState(() => banyak += 6), child: const Text('Tampilkan lagi', textAlign: TextAlign.center))),
              const SizedBox(width: 10),
            ],
            Expanded(child: OutlinedButton(style: gaya, onPressed: () => widget.buka(vid ? 'Video Islami' : 'Artikel Islami'), child: Text(semua, textAlign: TextAlign.center))),
          ]),
        ],
      ]),
    );
  }
}
