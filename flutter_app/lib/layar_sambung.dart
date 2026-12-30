// Sambung Ayat (src/kuis_sambung.js): permainan hafalan per juz dan surah dalam tiga level.
// Level 1 dengan bayangan ayat, level 2 dari hafalan, level 3 melengkapi potongan yang hilang. Teksnya mushaf Kemenag yang tersimpan di HP.
import 'dart:async';
import 'dart:math';

import 'alat_layar.dart';
import 'bagian.dart';
import 'bagian_kuis.dart';
import 'berkas.dart' show GagalMuat;
import 'data.dart';
import 'gaya.dart' show atasKepala;
import 'kebun.dart' show JamLangit, ayun;
import 'kuis.dart';
import 'layar_baca_quran.dart';
import 'layar_kuis.dart' show MuatKuis;
import 'layar_permainan.dart';
import 'layar_tafsir.dart';
import 'material.dart';
import 'permainan.dart';
import 'quran.dart' hide namaSurah;
import 'quran_meta.dart';
import 'suara_kuis.dart';
import 'tema.dart';

const _ungu = Color(0xFF7A3B8F);
const _cara = [('Ada bayangan', 'Ayatnya terlihat samar'), ('Dari hafalan', 'Tanpa bayangan, poin 2 kali'), ('Isi yang hilang', 'Lengkapi potongan ayat yang disembunyikan')];
List<String> teksSurah(int s) => [for (var a = 1; a <= daftarSurah[s - 1].ayat; a++) Quran.teks(s, a)];
List<(int, int)> _bagian(int s) => bagianSurah(teksSurah, s);

/// Memuat teks mushaf dulu (tersimpan di HP sesudah pertama kali).
class _MuatAyat extends StatefulWidget {
  const _MuatAyat({required this.isi});
  final WidgetBuilder isi;

  @override
  State<_MuatAyat> createState() => _MuatAyatState();
}

class _MuatAyatState extends State<_MuatAyat> {
  String galat = '';

  @override
  void initState() {
    super.initState();
    if (!Quran.siap) _muat();
  }

  Future<void> _muat() async {
    if (galat.isNotEmpty) setState(() => galat = '');
    try {
      await Quran.muat();
    } catch (e) {
      debugPrint('sambung: $e');
      galat = e is GagalMuat ? e.pesan : 'Teks ayat belum bisa dimuat. Periksa internet lalu coba lagi.';
    }
    if (mounted) setState(() {});
  }

  @override
  Widget build(BuildContext context) => MuatKuis(
        judul: 'Sambung Ayat',
        warna: _ungu,
        isi: (context) => Quran.siap
            ? widget.isi(context)
            : Scaffold(
                body: Column(children: [
                  const ColoredBox(color: _ungu, child: KepalaKuis(judul: 'Sambung Ayat')),
                  Expanded(child: Center(child: galat.isEmpty ? const CircularProgressIndicator() : Padding(padding: const EdgeInsets.all(16), child: Keadaan(galat, ikon: Icons.wifi_off, aksi: 'Coba lagi', ketuk: _muat)))),
                ]),
              ),
      );
}

// ================= PILIH =================
class LayarPilihSambung extends StatelessWidget {
  const LayarPilihSambung({super.key});

  @override
  Widget build(BuildContext context) => _MuatAyat(isi: (_) => const _Pilih());
}

typedef _IsiSurah = ({int s, List<({int i, int a, int z})> b});

class _Pilih extends StatefulWidget {
  const _Pilih();

  @override
  State<_Pilih> createState() => _PilihState();
}

class _PilihState extends State<_Pilih> {
  int terbuka = 0;
  final _rel = ScrollController();

  static const _urutan = [30, 29];
  int get juz => ((MainKuis.data['smj'] as num?) ?? 30).toInt();
  int get cara => ((MainKuis.data['smm'] as num?) ?? 0).toInt().clamp(0, 2);
  static int _posisi(int j) => j == 30 ? 0 : j == 29 ? 1 : j + 1;

  List<_IsiSurah> _isiJuz(int j) {
    final a = awalJuz[j - 1].$1, z = j < 30 ? awalJuz[j].$1 : 114, out = <_IsiSurah>[];
    for (var s = a; s <= z; s++) {
      final b = [for (final (i, x) in _bagian(s).indexed) if (juzDari(s, x.$1) == j) (i: i, a: x.$1, z: x.$2)];
      if (b.isNotEmpty) out.add((s: s, b: b));
    }
    return j == 30 ? out.reversed.toList() : out;
  }

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _geserRel(false));
  }

  @override
  void dispose() {
    _rel.dispose();
    super.dispose();
  }

  void _geserRel([bool halus = true]) {
    if (!_rel.hasClients) return;
    final ke = (_posisi(juz) * 64.0 - 130).clamp(0.0, _rel.position.maxScrollExtent);
    halus ? _rel.animateTo(ke, duration: const Duration(milliseconds: 260), curve: Curves.easeOut) : _rel.jumpTo(ke);
  }

  void _juz(int j) {
    SuaraKuis.bunyi('ketuk');
    terbuka = 0;
    MainKuis.data['smj'] = j;
    MainKuis.simpan();
    _geserRel();
  }

  void _mulai(String k, int m) {
    MainKuis.data['sbk'] = {'k': k, 'm': m};
    MainKuis.simpan();
    SuaraKuis.bunyi('pilih');
    buka<void>(context, LayarSambung(k: k, m: m));
  }

  Future<void> _ulang(int s) async {
    if (!await tanya(context, 'Ulang surah ini?', 'Bintang ${namaSurah(s)} dihapus. Poin tetap ada.', 'Ulang')) return;
    MainKuis.data['sm'] = {...((MainKuis.data['sm'] as Map?) ?? const {})}..removeWhere((k, _) => '$k'.startsWith('$s.'));
    MainKuis.simpan();
  }

  @override
  Widget build(BuildContext context) => ValueListenableBuilder(
        valueListenable: MainKuis.berubah,
        builder: (context, _, __) {
          final j = juz, m = cara, l = _isiJuz(j);
          final dapat = l.fold(0, (a, x) => a + x.b.fold(0, (c, b) => c + bintangSambung(x.s, b.i, m))), jml = l.fold(0, (a, x) => a + x.b.length);
          final lulus = l.fold(0, (a, x) => a + x.b.fold(0, (c, b) => c + [for (var y = 0; y < 3; y++) if (bintangSambung(x.s, b.i, y) > 0) y].length)), persen = jml == 0 ? 0 : (lulus / (jml * 3) * 100).round();
          final akhir = MainKuis.data['sbk'] as Map?;
          return RangkaKuis(
            judul: 'Sambung Ayat',
            warna: _ungu,
            lagu: 'rumah',
            kunciIsi: const Key('sambung-pilih'),
            atas: Row(children: [
              IconButton(tooltip: 'Juz sebelumnya', onPressed: j == 1 ? null : () => _juz(j - 1), icon: const Icon(Icons.chevron_left, size: 30), color: Colors.white, disabledColor: const Color(0x55FFFFFF)),
              Expanded(
                child: Row(children: [
                  SizedBox(
                    width: 74,
                    height: 74,
                    child: Stack(fit: StackFit.expand, children: [
                      TweenAnimationBuilder<double>(tween: Tween(end: persen / 100), duration: gerak(context, 700), curve: Curves.easeOutCubic, builder: (_, v, __) => CircularProgressIndicator(value: v, strokeWidth: 8, strokeCap: StrokeCap.round, color: kuningKuis, backgroundColor: const Color(0x33FFFFFF))),
                      Center(child: Text('$persen%', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w900))),
                    ]),
                  ),
                  const SizedBox(width: 14),
                  Expanded(
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text('Juz $j', key: const Key('sambung-juz'), style: const TextStyle(fontSize: 26, height: 1.15, fontWeight: FontWeight.w800)),
                      const Text('Ketuk kata berikutnya sampai ayatnya lengkap.', style: TextStyle(fontSize: 14.5, height: 1.35)),
                    ]),
                  ),
                ]),
              ),
              IconButton(tooltip: 'Juz berikutnya', onPressed: j == 30 ? null : () => _juz(j + 1), icon: const Icon(Icons.chevron_right, size: 30), color: Colors.white, disabledColor: const Color(0x55FFFFFF)),
            ]),
            isi: [
              if (akhir != null) ...[
                TombolKuis('Lanjutkan ${namaSurah(int.parse('${akhir['k']}'.split('.').first))}, level ${(akhir['m'] as num) + 1}', key: const Key('sambung-lanjutkan'), ikon: Icons.play_arrow_rounded, ketuk: () => _mulai('${akhir['k']}', (akhir['m'] as num).toInt())),
                const SizedBox(height: 14),
              ],
              for (final (i, (n, ket)) in _cara.indexed) _pilihCara(context, i, n, ket, m == i),
              const SizedBox(height: 10),
              SizedBox(
                height: 62,
                child: ListView(
                  controller: _rel,
                  scrollDirection: Axis.horizontal,
                  children: [
                    for (final x in [..._urutan, for (var y = 1; y <= 28; y++) y])
                      Padding(
                        padding: const EdgeInsets.only(right: 8),
                        child: Semantics(
                          button: true,
                          selected: x == j,
                          label: 'Juz $x',
                          excludeSemantics: true,
                          child: InkWell(
                            key: Key('juz-$x'),
                            borderRadius: BorderRadius.circular(18),
                            onTap: () => _juz(x),
                            child: AnimatedContainer(
                              duration: gerak(context, 180),
                              width: 56,
                              alignment: Alignment.center,
                              decoration: BoxDecoration(color: x == j ? _ungu : Warna.kartu, borderRadius: BorderRadius.circular(18), border: Border.all(color: x == j ? _ungu : Warna.garisTipis)),
                              child: FittedBox(child: Column(mainAxisSize: MainAxisSize.min, children: [Text('Juz', style: TextStyle(fontSize: 12, color: x == j ? Colors.white : Warna.redup)), Text('$x', style: TextStyle(fontSize: 19, height: 1.1, fontWeight: FontWeight.w800, color: x == j ? Colors.white : Warna.tinta))])),
                            ),
                          ),
                        ),
                      ),
                  ],
                ),
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(2, 18, 2, 10),
                child: Row(children: [const Icon(Icons.star_rounded, size: 22, color: Color(0xFFE09A10)), const SizedBox(width: 6), Expanded(child: Text('$dapat dari ${jml * 3} bintang di Juz $j', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)))]),
              ),
              for (final x in l) _surah(context, x, m),
            ],
          );
        },
      );

  Widget _pilihCara(BuildContext context, int i, String n, String ket, bool on) => Padding(
        padding: const EdgeInsets.only(bottom: 8),
        child: Semantics(
          button: true,
          selected: on,
          child: InkWell(
            key: Key('cara-$i'),
            borderRadius: BorderRadius.circular(20),
            onTap: () {
              SuaraKuis.bunyi('ketuk');
              MainKuis.data['smm'] = i;
              MainKuis.simpan();
            },
            child: AnimatedContainer(
              duration: gerak(context, 180),
              padding: const EdgeInsets.fromLTRB(12, 10, 14, 10),
              decoration: BoxDecoration(color: on ? const Wl(0xFFF1E4F6) : Warna.kartu, borderRadius: BorderRadius.circular(20), border: Border.all(color: on ? _ungu : Warna.garisTipis, width: 2)),
              child: Row(children: [
                CircleAvatar(radius: 20, backgroundColor: on ? _ungu : Warna.rel, child: Text('${i + 1}', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w900, color: on ? Colors.white : Warna.tinta))),
                const SizedBox(width: 12),
                Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(n, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800)), Text(ket, style: const TextStyle(fontSize: 14, height: 1.35, color: Warna.redup))])),
                if (on) const Icon(Icons.check_circle, color: _ungu),
              ]),
            ),
          ),
        ),
      );

  Widget _surah(BuildContext context, _IsiSurah x, int m) {
    final satu = x.b.length == 1, bk = terbuka == x.s, sudah = x.b.where((b) => bintangSambung(x.s, b.i, m) > 0).length, punya = x.b.any((b) => [0, 1, 2].any((c) => bintangSambung(x.s, b.i, c) > 0));
    return Container(
      margin: const EdgeInsets.only(bottom: 10),
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(22), boxShadow: const [BoxShadow(color: Wg(0xFFDCE6E0), offset: Offset(0, 3))]),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        InkWell(
          key: Key('sambung-${x.s}'),
          onTap: () {
            if (satu) return _mulai('${x.s}.${x.b.first.i}', m);
            SuaraKuis.bunyi('ketuk');
            setState(() => terbuka = bk ? 0 : x.s);
          },
          child: Padding(
            padding: const EdgeInsets.fromLTRB(12, 11, 14, 11),
            child: Row(children: [
              CircleAvatar(radius: 21, backgroundColor: const Wl(0xFFF1E4F6), child: Text('${x.s}', style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w800, color: Wt(0xFF6A2F7E)))),
              const SizedBox(width: 12),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(namaSurah(x.s), style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
                  const SizedBox(height: 2),
                  if (satu) BarisBintang(bintangSambung(x.s, x.b.first.i, m), s: 19) else Text('$sudah dari ${x.b.length} bagian selesai', style: const TextStyle(fontSize: 14, color: Warna.redup)),
                  const SizedBox(height: 5),
                  Wrap(spacing: 4, runSpacing: 4, children: [
                    for (var c = 0; c < 3; c++)
                      Container(
                        width: 24,
                        height: 6,
                        decoration: BoxDecoration(borderRadius: BorderRadius.circular(6), color: x.b.every((b) => bintangSambung(x.s, b.i, c) > 0) ? benarKuis : x.b.any((b) => bintangSambung(x.s, b.i, c) > 0) ? kuningTua : Warna.rel),
                      ),
                  ]),
                ]),
              ),
              Text(daftarSurah[x.s - 1].arab, textDirection: TextDirection.rtl, style: gayaAyatMain.copyWith(fontSize: 21, height: 1.5)),
              if (!satu) Icon(bk ? Icons.expand_less : Icons.expand_more, color: Warna.redup),
            ]),
          ),
        ),
        if (bk && !satu)
          for (final b in x.b)
            InkWell(
              key: Key('bagian-${x.s}.${b.i}'),
              onTap: () => _mulai('${x.s}.${b.i}', m),
              child: Container(
                constraints: const BoxConstraints(minHeight: 50),
                padding: const EdgeInsets.fromLTRB(66, 8, 16, 8),
                decoration: const BoxDecoration(border: Border(top: BorderSide(color: Warna.garisTipis))),
                child: Row(children: [Expanded(child: Text(b.a == b.z ? 'Ayat ${b.a}' : 'Ayat ${b.a} sampai ${b.z}', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600))), BarisBintang(bintangSambung(x.s, b.i, m), s: 19)]),
              ),
            ),
        if (punya && (satu || bk)) TextButton(onPressed: () => _ulang(x.s), style: TextButton.styleFrom(minimumSize: const Size.fromHeight(44), foregroundColor: Warna.redup), child: const Text('Ulang surah ini')),
      ]),
    );
  }
}

// ================= MAIN =================
class LayarSambung extends StatelessWidget {
  const LayarSambung({super.key, required this.k, required this.m, this.benih});
  final String k; // "surah.bagian"
  final int m;
  final int? benih;

  @override
  Widget build(BuildContext context) => _MuatAyat(isi: (_) => _Main(k: k, m: m, benih: benih));
}

class _Main extends StatefulWidget {
  const _Main({required this.k, required this.m, this.benih});
  final String k;
  final int m;
  final int? benih;

  @override
  State<_Main> createState() => _MainState();
}

typedef _HasilSambung = ({int b, int poin, String naik, bool ganda, bool misi});

class _MainState extends State<_Main> {
  late String k = widget.k;
  late int m = widget.m;
  late int s, i, jml;
  late List<AyatSambung> ayat;
  int n = 0, p = 0, sudah = 0, keliru = 0, macet = 0, run = 0, tunjuk = 3, bantu = -1, goyangKe = 0;
  String goyang = '';
  bool jeda = false, gagal = false;
  _HasilSambung? hasil;
  Timer? _t;
  OverlayEntry? _terbang;
  final _kini = GlobalKey();
  final _gulir = ScrollController();

  @override
  void initState() {
    super.initState();
    _siapkan();
  }

  void _siapkan() {
    final [a, b] = k.split('.').map(int.parse).toList();
    s = a;
    i = b;
    final x = susunSambung(teksSurah, s, i, widget.benih ?? DateTime.now().millisecondsSinceEpoch & 0x7fffffff);
    ayat = x.ayat;
    jml = m == 2 ? ayat.fold(0, (a, q) => a + q.g1 - q.g0) : x.jml;
    n = sudah = keliru = macet = run = goyangKe = 0;
    p = m == 2 ? ayat.first.g0 : 0;
    tunjuk = 3;
    bantu = -1;
    goyang = '';
    jeda = gagal = false;
    hasil = null;
  }

  void _ganti(String ke, int cara) {
    _t?.cancel();
    SuaraKuis.hentiAyat();
    SuaraKuis.bunyi('pilih');
    MainKuis.data['sbk'] = {'k': ke, 'm': cara};
    MainKuis.simpan();
    setState(() {
      k = ke;
      m = cara;
      _siapkan();
    });
  }

  @override
  void dispose() {
    _t?.cancel();
    _terbang?.remove();
    _gulir.dispose();
    super.dispose();
  }

  AyatSambung get y => ayat[n];
  String get benar => y.k[min(p, y.k.length - 1)];

  /// Kata yang diketuk terbang dari tombolnya ke tempatnya di ayat.
  void _terbangkan(BuildContext dari, String v) {
    if (MediaQuery.disableAnimationsOf(context)) return;
    final a = dari.findRenderObject(), b = _kini.currentContext?.findRenderObject();
    if (a is! RenderBox || b is! RenderBox || !b.hasSize) return;
    final x = a.localToGlobal(a.size.center(Offset.zero)), z = b.localToGlobal(b.size.center(Offset.zero));
    _terbang?.remove();
    late final OverlayEntry o;
    o = OverlayEntry(
      builder: (_) => TweenAnimationBuilder<double>(
        tween: Tween(begin: 0, end: 1),
        duration: const Duration(milliseconds: 280),
        curve: Curves.easeOutCubic,
        onEnd: () {
          if (_terbang == o) {
            _terbang = null;
            o.remove();
          }
        },
        builder: (_, t, __) {
          final c = Offset.lerp(x, z, t)!;
          return Positioned(
            left: c.dx - 90,
            top: c.dy - 34,
            width: 180,
            height: 68,
            child: IgnorePointer(child: Opacity(opacity: 1 - t * .7, child: Center(child: Material(type: MaterialType.transparency, child: Text(v, textDirection: TextDirection.rtl, maxLines: 1, style: gayaAyatMain.copyWith(fontSize: 28 - t * 4, color: _tintaAyat(m))))))),
          );
        },
      ),
    );
    _terbang = o;
    Overlay.of(context).insert(o);
  }

  void _pilih(BuildContext dari, String v) {
    if (jeda || hasil != null) return;
    if (v != benar) {
      setState(() {
        keliru++;
        macet++;
        run = 0;
        goyang = v;
        goyangKe++;
      });
      SuaraKuis.getar(true);
      SuaraKuis.bunyi('salah');
      if (macet == 2) SuaraKuis.semangat();
      return;
    }
    _terbangkan(dari, v);
    SuaraKuis.getar();
    setState(() {
      p++;
      sudah++;
      macet = 0;
      run++;
      goyang = '';
    });
    if (p < (m == 2 ? y.g1 : y.k.length)) return unawaited(SuaraKuis.bunyi('kata', min(7, run - 1)));
    setState(() => jeda = true);
    SuaraKuis.bunyi('benar', min(4, n + 1));
    if (n < ayat.length - 1 && n.isEven) SuaraKuis.sorak(run >= 6 ? 'surah' : 'benar', 200);
    _t = Timer(const Duration(milliseconds: 950), () {
      if (!mounted) return;
      setState(() {
        jeda = false;
        if (n < ayat.length - 1) {
          n++;
          p = m == 2 ? y.g0 : 0;
        } else {
          _tutup();
        }
      });
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted && _gulir.hasClients) _gulir.animateTo(_gulir.position.maxScrollExtent, duration: gerak(context, 320) + const Duration(milliseconds: 1), curve: Curves.easeOut);
      });
    });
  }

  void _petunjuk() {
    if (jeda || macet >= 2 || tunjuk == 0) return;
    setState(() {
      tunjuk--;
      macet = 2;
      keliru++;
      run = 0;
    });
    SuaraKuis.bunyi('ketuk');
  }

  Future<void> _dengar() async {
    if (m > 0 && bantu != n) {
      setState(() {
        bantu = n;
        keliru++;
      });
    }
    if (!await SuaraKuis.bacaAyat(s, y.a) && mounted) setState(() => gagal = true);
  }

  void _tutup() {
    final b = keliru <= max(1, (jml * .03).round()) ? 3 : keliru <= max(3, jml * .12) ? 2 : 1, ganda = permainanHariIni(L.today()) == 'sambung', d = MainKuis.data;
    final poin = (min(40, 10 + (jml / 3).round()) * (m == 1 ? 2 : 1) - (3 - b) * 4) * (ganda ? 2 : 1);
    d['sm'] = {...((d['sm'] as Map?) ?? const {}), '$s.$i.$m': max(bintangSambung(s, i, m), b)};
    d['smm'] = m;
    final g = {...((d['g'] as Map?) ?? const {})}, lama = (g['sambung'] as Map?) ?? const {'b': 0, 'n': 0};
    g['sambung'] = {'tk': 1, 'b': max(((lama['b'] as num?) ?? 0).toInt(), b), 'n': ((lama['n'] as num?) ?? 0) + 1};
    d['g'] = g;
    MainKuis.catatMisi('g');
    final naik = MainKuis.catatMain(poin);
    hasil = (b: b, poin: poin, naik: naik, ganda: ganda, misi: MainKuis.klaimMisi());
  }

  @override
  Widget build(BuildContext context) {
    final l = _bagian(s), h = hasil;
    if (h != null) return _selesai(context, h, l);
    final kiri = i > 0 ? '$s.${i - 1}' : s > 1 ? '${s - 1}.${_bagian(s - 1).length - 1}' : null, kanan = i + 1 < l.length ? '$s.${i + 1}' : s < 114 ? '${s + 1}.0' : null;
    final ket = gagal ? 'Suara qari perlu sinyal.' : jeda ? 'Ayatnya lengkap!' : macet >= 2 ? 'Ketuk kata yang menyala.' : macet > 0 ? 'Belum tepat, coba lagi.' : m == 2 ? 'Kata apa yang hilang?' : sudah > 0 ? 'Ketuk kata berikutnya' : 'Ketuk kata pertama';
    final tepi = _tintaAyat(m);
    return SuasanaKuis(
      lagu: 'main',
      child: Scaffold(
        body: Stack(children: [
          Positioned.fill(child: JamLangit(lukis: (t) => _Langit(m, t))),
          Column(children: [
            SizedBox(height: atasKepala(context, 8) + 56, child: KepalaKuis(judul: '${namaSurah(s)}${l.length > 1 ? ', bagian ${i + 1}' : ''}', warna: tepi)),
            Padding(
              padding: const EdgeInsets.fromLTRB(18, 0, 18, 8),
              child: Row(children: [
                Text('Level ${m + 1}', style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w800, color: tepi)),
                const SizedBox(width: 10),
                Expanded(
                  child: Semantics(
                    label: '$sudah dari $jml kata',
                    child: TweenAnimationBuilder<double>(tween: Tween(end: jml == 0 ? 0 : sudah / jml), duration: gerak(context, 260), builder: (_, v, __) => ClipRRect(borderRadius: BorderRadius.circular(10), child: LinearProgressIndicator(value: v, minHeight: 11, color: kuningKuis, backgroundColor: tepi.withValues(alpha: .22)))),
                  ),
                ),
                if (run >= 3) ...[const SizedBox(width: 10), BeruntunKuis(run)],
              ]),
            ),
            Expanded(
              child: LayoutBuilder(
                builder: (context, b) => SingleChildScrollView(
                  key: const Key('sambung-ayat'),
                  controller: _gulir,
                  padding: const EdgeInsets.fromLTRB(20, 8, 20, 16),
                  child: ConstrainedBox(
                    constraints: BoxConstraints(minHeight: max(0, b.maxHeight - 24)),
                    child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.stretch, children: [for (var x = 0; x <= n; x++) _paragraf(x)]),
                  ),
                ),
              ),
            ),
            _kaki(context, ket, kiri, kanan),
          ]),
        ]),
      ),
    );
  }

  Widget _paragraf(int x) {
    final q = ayat[x], aktif = x == n, lengkap = !aktif || jeda, w = _tintaAyat(m), gaya = gayaAyatMain.copyWith(fontSize: aktif ? 29 : 23, color: aktif ? w : w.withValues(alpha: .62));
    InlineSpan kosong(bool kini) => WidgetSpan(alignment: PlaceholderAlignment.middle, child: Container(key: kini ? _kini : null, width: 58, height: 34, margin: const EdgeInsets.symmetric(horizontal: 4, vertical: 6), decoration: BoxDecoration(color: kini ? kuningKuis.withValues(alpha: .38) : w.withValues(alpha: .12), borderRadius: BorderRadius.circular(12), border: Border.all(color: kini ? kuningTua : w.withValues(alpha: .25), width: 2))));
    final isi = <InlineSpan>[];
    for (final (h, t) in q.k.indexed) {
      if (lengkap || h < p || (m == 2 && (h < q.g0 || h >= q.g1))) {
        isi.add(TextSpan(text: '$t ', style: aktif && !lengkap && h == p - 1 && run > 0 ? TextStyle(color: m == 1 ? kuningKuis : const Color(0xFF9A3412)) : null));
      } else if (m == 2) {
        isi.add(kosong(h == p));
      } else if (m == 1) {
        if (h == p) isi.add(kosong(true));
      } else if (h == p) {
        isi.add(WidgetSpan(alignment: PlaceholderAlignment.middle, child: Container(key: _kini, padding: const EdgeInsets.symmetric(horizontal: 6), decoration: BoxDecoration(color: kuningKuis.withValues(alpha: .4), borderRadius: BorderRadius.circular(12)), child: Text(t, textDirection: TextDirection.rtl, style: gaya.copyWith(height: 1.7, color: w.withValues(alpha: .4))))));
      } else {
        isi.add(TextSpan(text: ' $t ', style: TextStyle(color: w.withValues(alpha: .26))));
      }
    }
    if (lengkap) isi.add(TextSpan(text: ' \uFD3F${_arab(q.a)}\uFD3E', style: TextStyle(fontSize: aktif ? 22 : 18, color: m == 1 ? kuningKuis : const Color(0xFF8A5A12))));
    return Padding(padding: const EdgeInsets.symmetric(vertical: 5), child: Text.rich(TextSpan(children: isi), textDirection: TextDirection.rtl, textAlign: TextAlign.center, style: gaya));
  }

  Widget _kaki(BuildContext context, String ket, String? kiri, String? kanan) {
    final pilihan = y.o[min(p, y.k.length - 1)];
    Widget alat(IconData ic, String t, VoidCallback? f, {Key? key}) => Expanded(
          child: TextButton(
            key: key,
            onPressed: f,
            style: TextButton.styleFrom(minimumSize: const Size(0, 52), padding: const EdgeInsets.symmetric(horizontal: 4), foregroundColor: Warna.hijau),
            child: Column(mainAxisSize: MainAxisSize.min, children: [Icon(ic, size: 23), FittedBox(fit: BoxFit.scaleDown, child: Text(t, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700)))]),
          ),
        );
    return Container(
      width: double.infinity,
      decoration: const BoxDecoration(color: Warna.latar, borderRadius: BorderRadius.vertical(top: Radius.circular(28)), boxShadow: [BoxShadow(color: Color(0x33142A22), blurRadius: 20, offset: Offset(0, -4))]),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(16, 14, 16, 6),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            Semantics(liveRegion: true, child: Text(ket, key: const Key('sambung-ket'), textAlign: TextAlign.center, style: TextStyle(fontSize: 16.5, fontWeight: FontWeight.w800, color: macet > 0 ? const Wt(0xFFB23A2B) : jeda ? const Wt(0xFF17784A) : Warna.tinta))),
            const SizedBox(height: 12),
            AnimatedSwitcher(
              duration: gerak(context, 180),
              child: Column(key: ValueKey((n, p)), children: [
                for (var b = 0; b < pilihan.length; b += 2)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 12),
                    child: Row(textDirection: TextDirection.rtl, spacing: 12, children: [
                      for (var c = b; c < b + 2; c++)
                        Expanded(
                          child: c >= pilihan.length
                              ? const SizedBox.shrink()
                              : Goyang(
                                  ke: goyang == pilihan[c] ? goyangKe : 0,
                                  child: Builder(builder: (dari) => UbinKata(pilihan[c], key: Key('pilih-$c'), besar: polosKata(pilihan[c]).length > 9 ? 21 : 26, bantu: macet >= 2 && pilihan[c] == benar && !jeda, ketuk: jeda ? null : () => _pilih(dari, pilihan[c]))),
                                ),
                        ),
                    ]),
                  ),
              ]),
            ),
            Row(children: [
              alat(Icons.chevron_left, 'Sebelumnya', kiri == null ? null : () => _ganti(kiri, m)),
              alat(Icons.visibility_outlined, 'Petunjuk ($tunjuk)', macet >= 2 || jeda || tunjuk == 0 ? null : _petunjuk, key: const Key('sambung-petunjuk')),
              alat(Icons.volume_up_outlined, 'Dengar', _dengar),
              alat(Icons.chevron_right, 'Berikutnya', kanan == null ? null : () => _ganti(kanan, m)),
            ]),
          ]),
        ),
      ),
    );
  }

  Widget _selesai(BuildContext context, _HasilSambung h, List<(int, int)> l) {
    final (a, z) = l[i];
    final (String, String)? lagi = i + 1 < l.length ? ('$s.${i + 1}', 'Lanjut ayat ${l[i + 1].$1}') : s >= 78 ? ('${s - 1}.0', 'Lanjut ${namaSurah(s - 1)}') : s < 114 ? ('${s + 1}.0', 'Lanjut ${namaSurah(s + 1)}') : null;
    return HasilPermainan(
      key: ObjectKey(h),
      judul: 'Sambung Ayat',
      warna: _ungu,
      b: h.b,
      ucap: 'surah',
      kepala: '${namaSurah(s)}${l.length > 1 ? ' ayat $a sampai $z' : ''} selesai',
      ket: keliru > 0 ? '$jml kata, $keliru kali keliru atau dibantu.' : '$jml kata tanpa keliru.',
      angka: [('Poin', h.poin, '+'), ('Level', m + 1, ''), ('Total poin', MainKuis.poin, '')],
      naik: h.naik,
      kabar: [if (h.ganda) ('Pilihan hari ini: ', 'poinnya sudah 2 kali lipat'), if (h.misi) ('Tugas kebun hari ini selesai: ', '+$hadiahMisi poin')],
      aksi: [
        if (lagi != null) TombolKuis(lagi.$2, key: const Key('main-lagi'), ketuk: () => _ganti(lagi.$1, m)),
        if (m == 0) TextButton(onPressed: () => _ganti(k, 1), style: TextButton.styleFrom(minimumSize: const Size.fromHeight(52)), child: const Text('Coba dari hafalan')) else if (h.b < 3) TextButton(onPressed: () => _ganti(k, m), style: TextButton.styleFrom(minimumSize: const Size.fromHeight(52)), child: const Text('Ulangi untuk 3 bintang')),
        TextButton(onPressed: () => Navigator.of(context).maybePop(), style: TextButton.styleFrom(minimumSize: const Size.fromHeight(52)), child: const Text('Pilih surah lain')),
      ],
      bawah: [
        const Padding(padding: EdgeInsets.fromLTRB(2, 18, 2, 10), child: Text('Jelajahi surah ini', style: TextStyle(fontSize: 18.5, fontWeight: FontWeight.w800))),
        Row(spacing: 12, children: [
          for (final (ic, t, f) in [(Icons.menu_book_outlined, "Baca di Al-Qur'an", () => buka<void>(context, LayarQuranAyat(s: s, a: a))), (Icons.description_outlined, 'Terjemah & tafsir', () => buka<void>(context, LayarTafsirAyat(s: s, a: a)))])
            Expanded(child: OutlinedButton.icon(onPressed: f, icon: Icon(ic, size: 21), label: Text(t), style: OutlinedButton.styleFrom(minimumSize: const Size(0, 56), backgroundColor: Warna.kartu, foregroundColor: Warna.hijau, textStyle: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700)))),
        ]),
        const Padding(padding: EdgeInsets.fromLTRB(2, 18, 2, 10), child: Text('Dengarkan qari', style: TextStyle(fontSize: 18.5, fontWeight: FontWeight.w800))),
        for (final q in ayat)
          Container(
            margin: const EdgeInsets.only(bottom: 10),
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
            decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(20)),
            child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              Text(Quran.teks(s, q.a), textDirection: TextDirection.rtl, textAlign: TextAlign.right, style: gayaAyatMain.copyWith(fontSize: 24)),
              const SizedBox(height: 6),
              Align(alignment: Alignment.centerLeft, child: DuaAyat(s, q.a, label: 'Ayat ${q.a}')),
            ]),
          ),
      ],
    );
  }
}

Color _tintaAyat(int m) => m == 1 ? const Color(0xFFFFFFFF) : const Color(0xFF17324A);
String _arab(int n) => '$n'.split('').map((c) => String.fromCharCode(0x0660 + int.parse(c))).join();

/// Pemandangan di belakang permainan: siang (bayangan), malam (hafalan), senja (isi yang hilang).
class _Langit extends CustomPainter {
  _Langit(this.m, this.t) : super(repaint: t);
  final int m;
  final Animation<double> t;

  @override
  void paint(Canvas c, Size z) {
    final (a, b) = switch (m) { 1 => (const Color(0xFF162A5C), const Color(0xFF3B5AA0)), 2 => (const Color(0xFFFFB98A), const Color(0xFFFFE9C9)), _ => (const Color(0xFFA9DCF7), const Color(0xFFE9F8FF)) };
    c.drawRect(Offset.zero & z, Paint()..shader = LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [a, b]).createShader(Offset.zero & z));
    c.save();
    c.scale(z.width / 390);
    if (m == 1) {
      c.drawCircle(const Offset(318, 134), 25, Paint()..color = const Color(0xFFFFF3C4));
      c.drawCircle(const Offset(308, 127), 23, Paint()..color = const Color(0xFF233A78));
      for (final (i, (x, y)) in const [(40, 142), (88, 188), (150, 138), (205, 178), (250, 146), (350, 198), (22, 218), (124, 236), (286, 232)].indexed) {
        c.drawCircle(Offset(x.toDouble(), y.toDouble()), i % 3 == 0 ? 2.9 : 1.9, Paint()..color = const Color(0xFFFFF7D6).withValues(alpha: 1 - ayun(t.value + i * .6, 1.4, .6)));
      }
    } else {
      c.drawCircle(m == 2 ? const Offset(306, 178) : const Offset(326, 140), m == 2 ? 38 : 27, Paint()..color = m == 2 ? const Color(0xFFFFE08A) : const Color(0xFFFFD84D));
      for (final (x0, y, k) in const [(54.0, 156.0, 1.0), (214.0, 138.0, .8), (150.0, 212.0, .7)]) {
        final x = x0 + ayun(t.value + x0 / 20, 13, 24 * k), w = Paint()..color = Colors.white.withValues(alpha: m == 2 ? .55 : .92);
        for (final (dx, dy, r) in const [(-28.0, 0.0, 13.0), (-6.0, -8.0, 18.0), (18.0, -1.0, 14.0)]) {
          c.drawCircle(Offset(x + dx * k, y + dy * k), r * k, w);
        }
        c.drawRRect(RRect.fromRectAndRadius(Rect.fromLTRB(x - 40 * k, y - 2 * k, x + 32 * k, y + 13 * k), Radius.circular(8 * k)), w);
      }
    }
    c.restore();
  }

  @override
  bool shouldRepaint(_Langit o) => o.m != m;
}
