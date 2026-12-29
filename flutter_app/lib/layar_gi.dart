// Satu mesin untuk semua permainan tiap mode (src/gi_main.js): pilihan level, soal, bintang, lalu level berikutnya.
// Keliru tidak menghentikan permainan. Permainannya ada di gi_pikir.dart, gi_gerak.dart, dan gi_seni.dart.
import 'dart:async';
import 'dart:math';

import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';

import 'alat_layar.dart';
import 'bagian_kuis.dart';
import 'gi.dart';
import 'gi_gerak.dart';
import 'gi_pikir.dart';
import 'gi_seni.dart';
import 'kebun.dart' show Kelopak;
import 'kuis.dart';
import 'layar_kuis.dart';
import 'suara_kuis.dart';
import 'tema.dart';

/// Yang diterima satu babak permainan dari mesinnya.
class BabakGi {
  const BabakGi({required this.k, required this.m, required this.ok, required this.salah, required this.benar, required this.coba, required this.maju});
  final int k; // tingkat 1 sampai 9
  final String m; // mode
  final bool ok;
  final Set<Object> salah;

  /// Babak selesai: kalimat yang dibacakan dan lamanya sebelum babak berikutnya (0 = menunggu [maju]).
  final void Function([List<String> kata, int lama]) benar;
  final void Function(Object id) coba;
  final VoidCallback maju;

  String nada(bool betul, Object id) => ok ? (betul ? 'benar' : 'redup') : salah.contains(id) ? 'salah' : '';
}

/// Satu jenis permainan: cara menyusun soal, tampilannya, dan kalimat yang dibacakan.
class JenisGi<Q extends Object> {
  const JenisGi(this.buat, this.isi, {this.tanya, this.ucap});
  final List<Q> Function(int k, Dadu d, String m, int l) buat;
  final Widget Function(BabakGi b, Q q) isi;
  final String Function(Q q)? tanya;
  final List<String> Function(Q q)? ucap;

  Widget tampil(BabakGi b, Object q) => isi(b, q as Q);
  String? soal(Object q) => tanya?.call(q as Q);
  List<String>? kata(Object q) => ucap?.call(q as Q);
}

final Map<String, JenisGi> jenisGi = {...pikirGi, ...gerakGi, ...seniGi};

/// Permainan yang sudah bisa dimainkan di HP pada satu mode.
List<MainGi> mainSiap(String m) => [for (final x in Gi.mode(m)) if (jenisGi.containsKey(x.id)) x];

void bukaGi(BuildContext context, String g, [String? m]) {
  SuaraKuis.bunyi('pilih');
  buka<void>(context, LayarGi(g: g, m: m ?? MainKuis.mode));
}

const _gambarKartu = {
  'langkah': 'kucing', 'komik': 'buku', 'cerita': 'bulan', 'warnai': 'pelangi', 'gambar': 'pensil', 'titik': 'bintang', 'balon': 'balon', 'makan': 'kelinci', 'labirin': 'lebah', 'tangkap': 'apel', 'puzzle': 'rumah', 'kembar': 'kupu', 'irama': 'telinga', 'pola': 'pelangi', 'lebah': 'lebah',
  'cermin': 'kupu', 'sudoku': 'semangka', 'siapa': 'gajah', 'gosok': 'ikan', 'bayang': 'kucing', 'beda': 'singa', 'cari': 'mata', 'tebakkata': 'buku', 'kata': 'bola', 'warung': 'roti', 'hati': 'matahari', 'apung': 'perahu', 'campurwarna': 'air',
};
const _hurufKartu = {'kaligrafi': 'ن', 'abc': 'Aa', 'tulis': 'ب', 'hitung': '3'};

class GambarGi extends StatelessWidget {
  const GambarGi(this.g, {super.key, this.s = 60});
  final String g;
  final double s;

  @override
  Widget build(BuildContext context) => _hurufKartu[g] == null
      ? Gb(_gambarKartu[g] ?? 'bintang', s: s)
      : SizedBox(width: s, height: s, child: FittedBox(child: Text(_hurufKartu[g]!, style: TextStyle(fontFamily: g == 'tulis' || g == 'kaligrafi' ? 'LPMQ' : null, fontFamilyFallback: const ['Naskh'], fontSize: 40, height: 1.4, fontWeight: g == 'tulis' || g == 'kaligrafi' ? FontWeight.w400 : FontWeight.w900, color: Warna.tinta))));
}

/// Kartu satu permainan di dalam ruang.
class UbinGi extends StatelessWidget {
  const UbinGi(this.x, {super.key, required this.m});
  final MainGi x;
  final String m;

  @override
  Widget build(BuildContext context) {
    final b = Gi.jumlah(x.id, m);
    return TekanKuis(
      key: Key('gi-${x.id}'),
      label: '${x.n}${b > 0 ? ', $b dari 15 bintang' : ''}',
      ketuk: () => bukaGi(context, x.id, m),
      child: Container(
        padding: const EdgeInsets.fromLTRB(10, 12, 10, 12),
        decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(24), boxShadow: const [BoxShadow(color: Wg(0xFFDCE6E0), offset: Offset(0, 4))]),
        child: Column(children: [
          Container(height: 92, width: double.infinity, alignment: Alignment.center, decoration: BoxDecoration(color: Color(x.w).withValues(alpha: .18), borderRadius: BorderRadius.circular(18)), child: GambarGi(x.id)),
          const SizedBox(height: 9),
          Text(x.n, textAlign: TextAlign.center, style: const TextStyle(fontSize: 16, height: 1.25, fontWeight: FontWeight.w800)),
          if (b > 0) Padding(padding: const EdgeInsets.only(top: 8), child: ClipRRect(borderRadius: BorderRadius.circular(7), child: LinearProgressIndicator(value: b / 15, minHeight: 7, color: kuningTua, backgroundColor: Warna.rel))),
        ]),
      ),
    );
  }
}

/// Dua ubin sebaris.
List<Widget> kisiGi(List<MainGi> l, String m) => [
      for (var i = 0; i < l.length; i += 2)
        Padding(
          padding: const EdgeInsets.only(bottom: 14),
          child: IntrinsicHeight(child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, spacing: 12, children: [for (var k = i; k < i + 2; k++) Expanded(child: k < l.length ? UbinGi(l[k], m: m) : const SizedBox.shrink())])),
        ),
    ];

class LayarGi extends StatelessWidget {
  const LayarGi({super.key, required this.g, required this.m, this.l, this.benih});
  final String g, m;
  final int? l, benih;

  @override
  Widget build(BuildContext context) => MuatKuis(
        judul: '',
        warna: const Color(0xFF0E6B5D),
        isi: (_) => _Mesin(key: ValueKey('$g$m'), x: Gi.cari(g), m: m, awal: l ?? Gi.level(g, m), benih: benih),
      );
}

class _Mesin extends StatefulWidget {
  const _Mesin({super.key, required this.x, required this.m, required this.awal, this.benih});
  final MainGi x;
  final String m;
  final int awal;
  final int? benih;

  @override
  State<_Mesin> createState() => _MesinState();
}

class _MesinState extends State<_Mesin> {
  late final JenisGi J = jenisGi[widget.x.id]!;
  late int l = widget.awal;
  late List<Object> q;
  int i = 0, kena = 0, putaran = 0;
  bool ok = false;
  final salah = <Object>{};
  ({int b, int poin, String naik})? tamat;
  Timer? _maju, _baca;
  VoidCallback? _henti;

  int get k => dasarGi[widget.m]! + l;
  bool get adik => widget.m == 'balita' || widget.m == 'anak';
  String get tanya => J.soal(q[i]) ?? widget.x.a;

  @override
  void initState() {
    super.initState();
    _susun();
  }

  @override
  void dispose() {
    _maju?.cancel();
    _baca?.cancel();
    _henti?.call();
    super.dispose();
  }

  void _susun() {
    q = J.buat(k, Dadu(widget.benih ?? DateTime.now().millisecondsSinceEpoch & 0x7fffffff), widget.m, l).cast<Object>();
    i = kena = 0;
    ok = false;
    salah.clear();
    tamat = null;
    putaran++;
    _bacakan(400);
  }

  List<String> get _kata => J.kata(q[i]) ?? [tanya];

  /// Ajakan dibacakan di awal; babak berikutnya hanya bila kalimatnya memang berbeda.
  void _bacakan(int tunda) {
    _baca?.cancel();
    final u = _kata, a = widget.x.a, l = i == 0 && (u.isEmpty || u.first != a) ? [a, ...u] : i > 0 && u.length == 1 && u.first == a ? const <String>[] : u;
    if (l.isNotEmpty) _baca = Timer(Duration(milliseconds: tunda), () => _henti = SuaraKuis.urut(l));
  }

  void _benar([List<String> kata = const [], int lama = 1700]) {
    if (ok || !mounted) return;
    _baca?.cancel();
    setState(() => ok = true);
    SuaraKuis.getar();
    SuaraKuis.bunyi('benar', min(5, i + 1));
    final l = [for (final x in kata) if (SuaraKuis.ada(x)) x];
    if (l.isNotEmpty) {
      _henti = SuaraKuis.urut(l);
    } else {
      SuaraKuis.sorak('benar', 150);
    }
    if (lama > 0) _maju = Timer(Duration(milliseconds: lama), _lanjut);
  }

  void _coba(Object id) {
    if (ok) return;
    setState(() {
      kena++;
      salah.add(id);
    });
    SuaraKuis.getar(true);
    SuaraKuis.bunyi('salah');
  }

  void _lanjut() {
    _maju?.cancel();
    if (!mounted) return;
    if (i < q.length - 1) {
      setState(() {
        i++;
        ok = false;
        salah.clear();
      });
      return _bacakan(200);
    }
    final h = Gi.selesai(widget.x.id, widget.m, l, kena);
    SuaraKuis.bunyi('lulus', h.b);
    SuaraKuis.sorak(h.naik.isEmpty ? 'menang' : 'naik', 800);
    setState(() => tamat = h);
  }

  void _mulai(int n) {
    _maju?.cancel();
    _henti?.call();
    setState(() {
      l = n;
      _susun();
    });
  }

  @override
  Widget build(BuildContext context) {
    final x = widget.x, w = Color(x.w), h = tamat, lagu = widget.m == 'balita' ? 'adik' : widget.m == 'anak' ? 'rumah' : 'main';
    if (h != null) {
      return Stack(children: [
        RangkaKuis(
          judul: x.n,
          warna: w,
          lagu: lagu,
          kunciIsi: const Key('gi-hasil'),
          atas: Column(children: [
            RayakanKuis(h.b, naik: h.naik.isNotEmpty),
            const SizedBox(height: 8),
            Text(adik ? 'MasyaAllah, hebat!' : 'Alhamdulillah, selesai', textAlign: TextAlign.center, style: const TextStyle(fontSize: 27, fontWeight: FontWeight.w800)),
            Text('${h.poin} poin untukmu', style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w600)),
          ]),
          isi: [
            if (h.naik.isNotEmpty) kabarNaik('Naik pangkat: ', h.naik),
            if (l < 5) ...[
              TombolKuis('Lanjut ke level ${l + 1}', key: const Key('gi-naik'), ikon: Icons.play_arrow_rounded, ketuk: () {
                SuaraKuis.bunyi('tingkat');
                _mulai(l + 1);
              }),
              TextButton.icon(key: const Key('gi-lagi'), onPressed: () => _mulai(l), icon: const Icon(Icons.replay), label: const Text('Main lagi'), style: TextButton.styleFrom(minimumSize: const Size.fromHeight(54))),
            ] else
              TombolKuis('Main lagi', key: const Key('gi-lagi'), ikon: Icons.replay, ketuk: () => _mulai(l)),
            TextButton(onPressed: () => Navigator.pop(context), style: TextButton.styleFrom(minimumSize: const Size.fromHeight(54)), child: const Text('Pilih permainan lain')),
          ],
        ),
        const Positioned.fill(child: Kelopak()),
      ]);
    }
    return RangkaKuis(
      judul: x.n,
      warna: w,
      lagu: lagu,
      kunciIsi: const Key('gi-main'),
      ruas: q.length > 1 ? [for (var y = 0; y < q.length; y++) y < i || (y == i && ok) ? 'ok' : y == i ? 'kini' : ''] : null,
      atas: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Row(mainAxisAlignment: MainAxisAlignment.center, spacing: 8, children: [for (var n = 1; n <= 5; n++) _level(n)]),
        const SizedBox(height: 14),
        Row(children: [
          Expanded(child: Text(tanya, key: const Key('gi-tanya'), textAlign: TextAlign.center, style: const TextStyle(fontSize: 22, height: 1.25, fontWeight: FontWeight.w800))),
          if (_kata.any(SuaraKuis.ada)) IconButton.filled(tooltip: 'Bacakan lagi', onPressed: () => _henti = SuaraKuis.urut(_kata), icon: const Icon(Icons.volume_up_rounded, size: 26), constraints: const BoxConstraints(minWidth: 52, minHeight: 52), style: IconButton.styleFrom(backgroundColor: const Color(0x33FFFFFF), foregroundColor: Colors.white)),
        ]),
      ]),
      isi: [
        KeyedSubtree(key: ValueKey('$putaran.$l.$i'), child: J.tampil(BabakGi(k: k, m: widget.m, ok: ok, salah: salah, benar: _benar, coba: _coba, maju: _lanjut), q[i])),
      ],
    );
  }

  Widget _level(int n) {
    final b = Gi.bintang(widget.x.id, widget.m, n), kini = n == l;
    return Semantics(
      button: true,
      selected: kini,
      label: 'Level $n, ${levelGi[n - 1]}${b > 0 ? ', $b bintang' : ''}',
      excludeSemantics: true,
      child: GestureDetector(
        key: Key('gi-level-$n'),
        onTap: () {
          if (kini) return;
          SuaraKuis.bunyi('ketuk');
          _mulai(n);
        },
        child: AnimatedContainer(
          duration: gerak(context, 160),
          width: 48,
          height: 48,
          alignment: Alignment.center,
          decoration: BoxDecoration(color: kini ? kuningKuis : const Color(0x33FFFFFF), borderRadius: BorderRadius.circular(16)),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            Text('$n', textScaler: TextScaler.noScaling, style: TextStyle(fontSize: 20, height: 1.1, fontWeight: FontWeight.w800, color: kini ? teksKuning : Colors.white)),
            if (b > 0) Row(mainAxisSize: MainAxisSize.min, spacing: 2, children: [for (var s = 1; s <= 3; s++) Container(width: 7, height: 7, decoration: BoxDecoration(shape: BoxShape.circle, color: s <= b ? (kini ? const Color(0xFFB4530E) : kuningKuis) : const Color(0x44000000)))]),
          ]),
        ),
      ),
    );
  }
}

/// Bidang yang disentuh jari tanpa ikut menggulir layar. [geser] menerima letak jari dalam bidang.
class BidangJari extends StatelessWidget {
  const BidangJari({super.key, required this.child, this.tekan, this.geser, this.lepas});
  final Widget child;
  final void Function(Offset)? tekan, geser;
  final VoidCallback? lepas;

  @override
  Widget build(BuildContext context) => RawGestureDetector(
        gestures: {EagerGestureRecognizer: GestureRecognizerFactoryWithHandlers<EagerGestureRecognizer>(EagerGestureRecognizer.new, (_) {})},
        child: Listener(
          behavior: HitTestBehavior.opaque,
          onPointerDown: (e) => (tekan ?? geser)?.call(e.localPosition),
          onPointerMove: (e) => geser?.call(e.localPosition),
          onPointerUp: (_) => lepas?.call(),
          onPointerCancel: (_) => lepas?.call(),
          child: child,
        ),
      );
}

/// Kotak pilihan bergambar atau berangka yang memberi tahu benar dan keliru.
class PilihGi extends StatelessWidget {
  const PilihGi({super.key, required this.child, required this.label, required this.ketuk, this.nada = '', this.tinggi = 112, this.warna});
  final Widget child;
  final String label, nada;
  final VoidCallback? ketuk;
  final double tinggi;
  final Color? warna;

  @override
  Widget build(BuildContext context) => AnimatedOpacity(
        duration: gerak(context, 200),
        opacity: nada == 'redup' ? .4 : 1,
        child: AnimatedScale(
          duration: gerak(context, 260),
          curve: Curves.easeOutBack,
          scale: nada == 'benar' ? 1.04 : 1,
          child: TekanKuis(
            label: label,
            ketuk: ketuk ?? () {},
            child: AnimatedContainer(
              duration: gerak(context, 200),
              constraints: BoxConstraints(minHeight: tinggi),
              padding: const EdgeInsets.all(10),
              alignment: Alignment.center,
              decoration: BoxDecoration(
                color: switch (nada) { 'benar' => const Wl(0xFFDDF5E6), 'salah' => const Wl(0xFFFDE6E1), _ => warna ?? Warna.kartu },
                borderRadius: BorderRadius.circular(24),
                border: Border.all(color: switch (nada) { 'benar' => benarKuis, 'salah' => salahKuis, _ => Warna.garisTipis }, width: nada == 'benar' || nada == 'salah' ? 3 : 1.5),
                boxShadow: const [BoxShadow(color: Wg(0xFFDCE6E0), offset: Offset(0, 4))],
              ),
              child: child,
            ),
          ),
        ),
      );
}

/// Pilihan berjajar [kolom] kotak sebaris.
Widget jajarGi(List<Widget> l, {int kolom = 2, double jarak = 12}) => Column(children: [
      for (var i = 0; i < l.length; i += kolom)
        Padding(
          padding: EdgeInsets.only(bottom: jarak),
          child: Row(spacing: jarak, children: [for (var k = i; k < i + kolom; k++) Expanded(child: k < l.length ? l[k] : const SizedBox.shrink())]),
        ),
    ]);

Widget ketGi(String t, {Key? key}) => Padding(padding: const EdgeInsets.symmetric(vertical: 10), child: Text(t, key: key, textAlign: TextAlign.center, style: const TextStyle(fontSize: 17, height: 1.45, fontWeight: FontWeight.w600)));

/// Gambar yang masih berupa bayangan hitam sampai jawabannya ditemukan.
class BayangGb extends StatelessWidget {
  const BayangGb(this.n, {super.key, required this.buka, this.s = 150});
  final String n;
  final bool buka;
  final double s;

  @override
  Widget build(BuildContext context) => AnimatedScale(
        duration: gerak(context, 420),
        curve: Curves.elasticOut,
        scale: buka ? 1.12 : 1,
        child: buka ? Gb(n, s: s) : ColorFiltered(colorFilter: ColorFilter.mode(Tema.gelap ? const Color(0xFF05100C) : const Color(0xFF24332E), BlendMode.srcIn), child: Gb(n, s: s)),
      );
}
