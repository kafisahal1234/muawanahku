// Memutar film pendek Games Islami: adegan dibacakan berurutan, lalu soal tentang ceritanya (src/gi_film.js), dan video pilihan untuk tiap mode (src/gi_ruang.js).
import 'dart:async';
import 'dart:math';

import 'alat_layar.dart';
import 'bagian.dart';
import 'bagian_kuis.dart';
import 'berkas.dart';
import 'data.dart';
import 'film.dart';
import 'kajian.dart';
import 'layar_baca_kitab.dart';
import 'layar_baca_quran.dart';
import 'layar_gi.dart' show ketGi, PilihGi, jajarGi;
import 'layar_kuis.dart';
import 'layar_petualang.dart' show mainkanLangkah, pengingatSingkat;
import 'layar_video.dart';
import 'material.dart';
import 'suara_kuis.dart';
import 'tema.dart';
import 'rujukan.dart';


/// Rak film di ruang Film dan cerita. Naskah dan lukisannya diunduh saat rak ini pertama dibuka.
class RakFilm extends StatefulWidget {
  const RakFilm({super.key, required this.m, required this.sirah});
  final String m;
  final bool sirah;

  @override
  State<RakFilm> createState() => _RakFilmState();
}

class _RakFilmState extends State<RakFilm> {
  String galat = '';

  @override
  void initState() {
    super.initState();
    _muat();
  }

  Future<void> _muat() async {
    if (galat.isNotEmpty) setState(() => galat = '');
    try {
      await Film.muat();
    } catch (e) {
      debugPrint('film: $e');
      galat = e is GagalMuat ? e.pesan : 'Film belum bisa dimuat. Periksa internet lalu coba lagi.';
    }
    if (mounted) setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    if (galat.isNotEmpty) return Keadaan(galat, ikon: Icons.wifi_off, aksi: 'Coba lagi', ketuk: _muat);
    if (Film.semua.isEmpty) return const Padding(padding: EdgeInsets.all(40), child: Center(child: CircularProgressIndicator()));
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      for (final f in Film.untuk(widget.m, sirah: widget.sirah)) KartuFilm(f),
      if (widget.sirah && widget.m != 'balita')
        TombolKuis('Susun garis waktu sirah', key: const Key('film-garis'), ikon: Icons.timeline_rounded, ketuk: () => mainkanLangkah(context, 'cerita', 'garis')),
    ]);
  }
}

class KartuFilm extends StatelessWidget {
  const KartuFilm(this.f, {super.key});
  final Film f;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(bottom: 18),
        child: TekanKuis(
          key: Key('film-${f.id}'),
          label: '${f.n}${f.sudah ? ', sudah ditonton' : ''}',
          ketuk: () {
            SuaraKuis.bunyi('pilih');
            buka<void>(context, LayarFilm(f));
          },
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Stack(children: [
              LukisanFilm(f.ad[min(2, f.ad.length - 1)].g, diam: true, sudut: 24),
              const Positioned(left: 12, bottom: 12, child: CircleAvatar(radius: 25, backgroundColor: kuningKuis, child: Icon(Icons.play_arrow_rounded, size: 32, color: teksKuning))),
              if (f.sudah) const Positioned(right: 12, top: 12, child: CircleAvatar(radius: 15, backgroundColor: benarKuis, child: Icon(Icons.check, size: 19, color: Colors.white))),
            ]),
            Padding(padding: const EdgeInsets.fromLTRB(6, 10, 6, 0), child: Text(f.n, style: const TextStyle(fontSize: 19, height: 1.25, fontWeight: FontWeight.w800))),
          ]),
        ),
      );
}

class LayarFilm extends StatelessWidget {
  const LayarFilm(this.f, {super.key});
  final Film f;

  @override
  Widget build(BuildContext context) => MuatKuis(judul: f.n, warna: Color(f.w), isi: (_) => _Putar(f));
}

class _Putar extends StatefulWidget {
  const _Putar(this.f);
  final Film f;

  @override
  State<_Putar> createState() => _PutarState();
}

class _PutarState extends State<_Putar> {
  int i = -1, soal = -1, _no = 0;
  bool jeda = false;
  Timer? _t;
  final _d = Random();
  late final List<SoalFilm> tn = [for (final q in widget.f.soal) (t: q.t, jns: q.jns, l: q.jns == 'bs' ? q.l : ([...q.l]..shuffle(_d)), betul: q.betul)];

  Film get f => widget.f;
  int get n => f.ad.length;
  bool get selesai => soal >= tn.length;

  @override
  void initState() {
    super.initState();
    _putar();
  }

  @override
  void dispose() {
    _no++;
    _t?.cancel();
    SuaraKuis.hentiBicara();
    super.dispose();
  }

  /// Membacakan adegan yang sedang tampil, lalu pindah sendiri. Tanpa rekaman, waktunya cukup untuk membaca.
  void _putar() {
    final no = ++_no;
    _t?.cancel();
    if (jeda || soal >= 0) return SuaraKuis.hentiBicara();
    final t = i < 0 ? f.n : f.ad[i].t, baca = i < 0 ? 2400 : 1500 + t.length * 62;
    void maju() {
      if (no != _no || !mounted) return;
      i < n - 1 ? _ke(i + 1) : _bukaSoal(0);
    }

    _t = Timer(Duration(milliseconds: i < 0 ? 300 : 450), () async {
      final mulai = DateTime.now(), ada = await SuaraKuis.bicara(t);
      if (no != _no || !mounted) return;
      final sisa = baca - DateTime.now().difference(mulai).inMilliseconds;
      _t = Timer(Duration(milliseconds: max(ada ? 1000 : 0, sisa)), maju);
    });
  }

  void _ke(int x) {
    setState(() {
      i = x.clamp(0, n - 1);
      soal = -1;
      jeda = false;
    });
    _putar();
  }

  void _bukaSoal(int x) {
    _no++;
    _t?.cancel();
    SuaraKuis.hentiBicara();
    setState(() => soal = x);
    if (selesai) return;
    final q = tn[x];
    _t = Timer(const Duration(milliseconds: 500), () => SuaraKuis.urut([q.t, if (q.jns == 'bs') 'Benar atau salah?' else if (f.mode.contains('anak') && q.jns != 'gambar') ...q.l]));
  }

  void _lulus() {
    if (soal == tn.length - 1) {
      f.catat();
      SuaraKuis.bunyi('lulus', 3);
    }
    _bukaSoal(soal + 1);
  }

  void _baca() {
    final b = f.bk!, p = b[2] as Map;
    if (b[1] == 'quranAyat') {
      buka<void>(context, LayarQuranAyat(s: (p['s'] as num).toInt(), a: (p['a'] as num).toInt()));
    } else {
      bukaKitab(context, '${p['k']}', n: (p['n'] as num).toInt(), terbuka: [(p['n'] as num).toInt()], kutip: Kutipan(no: ((p['pas'] as Map?)?['no'] as num?)?.toInt()));
    }
  }

  @override
  Widget build(BuildContext context) => RangkaKuis(
        judul: f.n,
        warna: Color(f.w),
        lagu: 'adik',
        kunciIsi: Key(soal < 0 ? 'film-putar' : selesai ? 'film-selesai' : 'film-soal'),
        isi: soal >= 0 ? _soal() : _film(),
      );

  List<Widget> _film() {
    final a = f.ad[max(0, i)], siapa = i < 0 ? '' : (a.siapa.isEmpty ? f.s : a.siapa), sama = f.ad.take(max(0, i)).where((x) => x.g == a.g || (x.g is Map && a.g is Map && '${x.g}' == '${a.g}')).length;
    void aturJeda() {
      SuaraKuis.bunyi('ketuk');
      setState(() => jeda = !jeda);
      _putar();
    }

    return [
      Semantics(
        button: true,
        label: jeda ? 'Lanjutkan film' : 'Jeda film',
        child: GestureDetector(
          onTap: aturJeda,
          child: Stack(alignment: Alignment.center, children: [
            AnimatedSwitcher(duration: gerak(context, 450), child: LukisanFilm(key: ValueKey(a.g is String ? a.g : '${a.g}'), a.g, siapa: siapa, ke: sama, kamera: true, jeda: jeda, sudut: 26)),
            if (i < 0) Positioned.fill(child: DecoratedBox(decoration: BoxDecoration(color: const Color(0x8C0C1824), borderRadius: BorderRadius.circular(26)), child: Center(child: Padding(padding: const EdgeInsets.all(18), child: Text(f.n, textAlign: TextAlign.center, style: const TextStyle(fontSize: 29, height: 1.2, fontWeight: FontWeight.w800, color: Colors.white)))))),
            if (jeda) const CircleAvatar(radius: 36, backgroundColor: Color(0x99000000), child: Icon(Icons.play_arrow_rounded, size: 50, color: Colors.white)),
          ]),
        ),
      ),
      const SizedBox(height: 14),
      ConstrainedBox(
        constraints: const BoxConstraints(minHeight: 120),
        child: Center(child: Semantics(liveRegion: true, child: Text(i < 0 ? 'Filmnya mulai, ya!' : a.t, key: const Key('film-teks'), textAlign: TextAlign.center, style: const TextStyle(fontSize: 20.5, height: 1.42, fontWeight: FontWeight.w700)))),
      ),
      const SizedBox(height: 12),
      Row(spacing: 5, children: [for (var j = 0; j < n; j++) Expanded(child: AnimatedContainer(duration: gerak(context, 250), height: 7, decoration: BoxDecoration(borderRadius: BorderRadius.circular(7), color: j == i ? Color(f.w) : j < i ? Color(f.w).withValues(alpha: .5) : Warna.rel)))]),
      const SizedBox(height: 18),
      Row(mainAxisAlignment: MainAxisAlignment.center, spacing: 20, children: [
        _tombol('film-mundur', 'Adegan sebelumnya', Icons.chevron_left_rounded, i < 1
            ? null
            : () {
                SuaraKuis.bunyi('geser');
                _ke(i - 1);
              }),
        _tombol('film-jeda', jeda ? 'Lanjutkan' : 'Jeda', jeda ? Icons.play_arrow_rounded : Icons.pause_rounded, aturJeda, besar: true),
        _tombol('film-maju', 'Adegan berikutnya', Icons.chevron_right_rounded, () {
          SuaraKuis.bunyi('geser');
          i < n - 1 ? _ke(i + 1) : _bukaSoal(0);
        }),
      ]),
    ];
  }

  Widget _tombol(String k, String label, IconData ikon, VoidCallback? ketuk, {bool besar = false}) => IconButton(
        key: Key(k),
        tooltip: label,
        onPressed: ketuk,
        icon: Icon(ikon, size: besar ? 42 : 34),
        style: IconButton.styleFrom(fixedSize: Size.square(besar ? 78 : 58), backgroundColor: besar ? kuningKuis : Warna.kartu, foregroundColor: besar ? teksKuning : Warna.tinta, disabledBackgroundColor: Warna.kartu),
      );

  List<Widget> _soal() => [
        Center(child: ConstrainedBox(constraints: const BoxConstraints(maxWidth: 300), child: LukisanFilm(f.ad[selesai ? n - 1 : soal * n ~/ tn.length].g, diam: true, sudut: 22))),
        const SizedBox(height: 14),
        if (selesai) ...[
          const Text('Filmnya selesai', textAlign: TextAlign.center, style: TextStyle(fontSize: 26, fontWeight: FontWeight.w800)),
          if (f.sb.isNotEmpty) ketGi('Sumber: ${f.sb}', key: const Key('film-sumber')),
          const SizedBox(height: 8),
          TombolKuis('Pilih film atau permainan lain', key: const Key('film-tutup'), ketuk: () => Navigator.pop(context)),
          if (f.bk != null) TextButton.icon(key: const Key('film-baca'), onPressed: _baca, icon: const Icon(Icons.menu_book_rounded), label: Text('${f.bk![0]}'), style: TextButton.styleFrom(minimumSize: const Size.fromHeight(52))),
          TextButton.icon(key: const Key('film-lagi'), onPressed: () => _ke(0), icon: const Icon(Icons.replay_rounded), label: const Text('Tonton lagi'), style: TextButton.styleFrom(minimumSize: const Size.fromHeight(52))),
          if (f.bk != null) const Text(pengingatSingkat, textAlign: TextAlign.center, style: TextStyle(fontSize: 13, height: 1.5, color: Warna.redup)),
        ] else ...[
          Row(mainAxisAlignment: MainAxisAlignment.center, spacing: 6, children: [for (var j = 0; j < tn.length; j++) Container(width: 24, height: 7, decoration: BoxDecoration(borderRadius: BorderRadius.circular(9), color: j < soal ? benarKuis : j == soal ? kuningTua : Warna.rel))]),
          const SizedBox(height: 14),
          _SoalFilm(tn[soal], f.soal[soal].l, key: ValueKey(soal), lulus: _lulus),
          TextButton(onPressed: () => _ke(0), child: const Text('Lihat ceritanya lagi')),
        ],
      ];
}

class _SoalFilm extends StatefulWidget {
  const _SoalFilm(this.q, this.urut, {super.key, required this.lulus});
  final SoalFilm q;
  final List<String> urut; // susunan yang benar, untuk soal mengurutkan
  final VoidCallback lulus;

  @override
  State<_SoalFilm> createState() => _SoalFilmState();
}

class _SoalFilmState extends State<_SoalFilm> {
  final salah = <String>{}, susun = <String>[];
  bool ok = false;
  Timer? _t, _hapus;

  @override
  void dispose() {
    _t?.cancel();
    _hapus?.cancel();
    super.dispose();
  }

  void _benar() {
    setState(() => ok = true);
    SuaraKuis.getar();
    SuaraKuis.bunyi('benar', 2);
    SuaraKuis.sorak('benar', 150);
    _t = Timer(const Duration(milliseconds: 1600), widget.lulus);
  }

  void _jawab(String a) {
    if (ok || susun.contains(a)) return;
    final urut = widget.q.jns == 'urut';
    if (a == (urut ? widget.urut[susun.length] : widget.q.betul)) {
      if (!urut) return _benar();
      setState(() => susun.add(a));
      if (susun.length == widget.urut.length) return _benar();
      SuaraKuis.bunyi('pilih');
      return SuaraKuis.getar();
    }
    SuaraKuis.bunyi('salah');
    SuaraKuis.getar(true);
    if (salah.isEmpty) SuaraKuis.bicara('Coba lihat lagi ceritanya, ya.');
    setState(() => salah.add(a));
    if (urut) _hapus = Timer(const Duration(milliseconds: 700), () => mounted ? setState(salah.clear) : null);
  }

  @override
  Widget build(BuildContext context) {
    final q = widget.q, urut = q.jns == 'urut';
    String nada(String a) => urut ? (susun.contains(a) ? 'benar' : salah.contains(a) ? 'salah' : '') : ok ? (a == q.betul ? 'benar' : 'redup') : salah.contains(a) ? 'salah' : '';
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      Text(q.t, key: const Key('film-tanya'), textAlign: TextAlign.center, style: const TextStyle(fontSize: 23, height: 1.28, fontWeight: FontWeight.w800)),
      if (q.jns == 'bs') ketGi('Benar atau salah?') else if (urut) ketGi('Ketuk dari yang paling awal.') else const SizedBox(height: 14),
      if (q.jns == 'gambar')
        jajarGi([for (final a in q.l) PilihGi(key: Key('film-jawab-$a'), label: a.substring(1), nada: nada(a), ketuk: () => _jawab(a), child: Gb(a.substring(1), s: 84))])
      else if (q.jns == 'bs')
        jajarGi([
          for (final a in q.l)
            PilihGi(
              key: Key('film-jawab-$a'),
              label: a,
              nada: nada(a),
              tinggi: 104,
              ketuk: () => _jawab(a),
              child: Column(mainAxisSize: MainAxisSize.min, children: [Icon(a == 'Benar' ? Icons.check_rounded : Icons.close_rounded, size: 42, color: a == 'Benar' ? benarKuis : salahKuis), Text(a, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800))]),
            ),
        ])
      else
        for (final a in q.l)
          Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: PilihGi(
              key: Key('film-jawab-$a'),
              label: a,
              nada: nada(a),
              tinggi: 62,
              ketuk: () => _jawab(a),
              child: Row(children: [
                if (urut) Padding(padding: const EdgeInsets.only(right: 12), child: CircleAvatar(radius: 17, backgroundColor: susun.contains(a) ? benarKuis : Warna.rel, child: Text(susun.contains(a) ? '${susun.indexOf(a) + 1}' : '', style: const TextStyle(fontWeight: FontWeight.w800, color: Colors.white)))),
                Expanded(child: Text(a, style: const TextStyle(fontSize: 17.5, height: 1.3, fontWeight: FontWeight.w700))),
              ]),
            ),
          ),
    ]);
  }
}

// ---------- video orang sungguhan ----------
// hanya dari channel yang sudah disetujui di Video Islami, disaring menurut judul; Balita tidak diberi video
final _judulVideo = {
  'anak': RegExp(r'\banak|adab|akhlak|kisah|wudhu|wudu|sholat|shalat|santri|orang ?tua|\bibu\b', caseSensitive: false),
  'remaja': RegExp(r'remaja|pemuda|anak muda|kisah|sirah|\bnabi\b|sahabat|santri|ilmu|belajar|teman|hijrah|adab|akhlak', caseSensitive: false),
  'dewasa': RegExp(r'kisah|sirah|\bnabi\b|sahabat|keluarga|suami|istri|rumah tangga|\banak|rezeki|rizki|adab|akhlak|sabar|syukur', caseSensitive: false),
};
final _tahanVideo = RegExp(r'zina|cerai|talak|nifas|haid|junub|onani|syahwat|jima|poligami|bunuh|politik|pilpres|perang', caseSensitive: false);

List<Video> videoMode(String m) {
  final r = _judulVideo[m], h = <String, int>{};
  if (r == null) return const [];
  return [
    for (final v in VideoIslami.semua)
      if (r.hasMatch(v.judul) && !(m != 'dewasa' && _tahanVideo.hasMatch(v.judul)) && (h[v.sumber] = (h[v.sumber] ?? 0) + 1) <= 4) v,
  ].take(16).toList();
}

class RakVideoKuis extends StatefulWidget {
  const RakVideoKuis({super.key, required this.m});
  final String m;

  @override
  State<RakVideoKuis> createState() => _RakVideoKuisState();
}

class _RakVideoKuisState extends State<RakVideoKuis> {
  late final _siap = Toko.i.siapkan(const ['video']);

  @override
  Widget build(BuildContext context) => FutureBuilder(
        future: _siap,
        builder: (context, s) {
          if (s.connectionState != ConnectionState.done) return const Padding(padding: EdgeInsets.all(40), child: Center(child: CircularProgressIndicator()));
          final l = videoMode(widget.m);
          if (l.isEmpty) return ketGi('Videonya belum tersedia. Coba lagi saat HP terhubung ke internet.');
          return Column(children: [for (final v in l) BarisVideo(v, ketuk: () => bukaVideo(context, v))]);
        },
      );
}
