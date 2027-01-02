// Permainan bergerak Games Islami: Lari, Ketapel, Gelembung, Menara (src/seru_layar.js). Mesinnya kode web yang sama (uji/seru/masuk.js),
// berjalan di halaman tertutup; soal, suara, rekor, poin, dan hasilnya diurus di sini.
// Tersimpan di MainKuis.data['seru']['<game>.<mode>'] = {r: rekor, ke: sampai tempat atau level ke berapa, n: berapa kali main}, sama dengan web.
import 'dart:async';
import 'dart:convert';
import 'dart:math';

import 'package:flutter/foundation.dart';
import 'package:webview_flutter/webview_flutter.dart';

import 'alat_layar.dart';
import 'bagian.dart';
import 'bagian_kuis.dart';
import 'berkas.dart';
import 'kuis.dart';
import 'layar_petualang.dart' show pengingatSingkat;
import 'material.dart';
import 'suara_kuis.dart';
import 'tema.dart';

const seruMain = <String, (String, String, int)>{
  'lari': ('Lari', 'Pilih jalan yang benar', 0xFF2E8B57),
  'ketapel': ('Ketapel', 'Bidik balon jawaban', 0xFFC2571A),
  'gelembung': ('Gelembung', 'Pecahkan warna yang sama', 0xFF5B4A9E),
  'menara': ('Menara', 'Susun setinggi mungkin', 0xFF1F7A8C),
};
const tempatLari = ['Kampung', 'Kebun kurma', 'Sore di taman', 'Malam berbintang', 'Tepi pantai'];

typedef CatatanSeru = ({int r, int ke, int n});
int _i(Object? v) => ((v as num?) ?? 0).toInt();
CatatanSeru catatanSeru(String g, String m) {
  final x = (MainKuis.data['seru'] as Map?)?['$g.$m'] as Map? ?? const {};
  return (r: _i(x['r']), ke: _i(x['ke']), n: _i(x['n']));
}

String ketSeru(String g, CatatanSeru c) => g == 'gelembung' ? 'Level ${c.ke + 1}' : c.r > 0 ? 'Rekor ${ribuan(c.r)}' : seruMain[g]!.$2;
String get pelariSeru => MainKuis.data['seruT'] == 'putri' ? 'putri' : 'adik';

/// Hasil satu permainan: bintang, rekor, dan poinnya dicatat. Hitungannya sama dengan web.
typedef HasilSeru = ({int skor, int b, bool baru, int rekor, int poin, bool menang, String teks, String lanjut, List<Map> keliru});
HasilSeru catatSeru(String g, String m, Map h) {
  final c = catatanSeru(g, m), skor = _i(h['skor']), benar = _i(h['benar']), dari = _i(h['dari']), tembak = _i(h['tembakan']), lantai = _i(h['lantai']), menang = h['menang'] == true;
  final b = switch (g) {
    'gelembung' => !menang ? 0 : tembak <= 24 ? 3 : tembak <= 40 ? 2 : 1,
    'menara' => lantai >= 30 ? 3 : lantai >= 15 ? 2 : lantai >= 5 ? 1 : 0,
    _ => benar >= dari ? 3 : benar >= dari * .7 ? 2 : benar > 0 ? 1 : 0,
  };
  final baru = skor > c.r && c.r > 0, rekor = max(c.r, skor), maju = g != 'gelembung' || menang, ke = c.ke + (maju ? 1 : 0), poin = 5 + b * 3 + (baru ? 5 : 0);
  MainKuis.data['seru'] = {...(MainKuis.data['seru'] as Map? ?? const {}), '$g.$m': {'r': rekor, 'ke': ke, 'n': c.n + 1}};
  final naik = MainKuis.catatMain(poin);
  MainKuis.catatMisi('g');
  MainKuis.klaimMisi();
  if (b > 0) SuaraKuis.sorak(naik.isEmpty ? 'menang' : 'naik', 500);
  return (
    skor: skor,
    b: b,
    baru: baru,
    rekor: rekor,
    poin: poin,
    menang: menang,
    teks: switch (g) { 'menara' => '$lantai lantai', 'gelembung' => menang ? '$tembak tembakan' : 'Belum bersih', _ => '$benar dari $dari benar' },
    lanjut: switch (g) { 'lari' => 'Lanjut ke ${tempatLari[ke % 5]}', 'ketapel' => 'Ronde berikutnya', 'gelembung' => menang ? 'Level ${ke + 1}' : 'Coba lagi', _ => 'Main lagi' },
    keliru: [for (final x in (h['keliru'] as List? ?? const []).take(4)) x as Map],
  );
}

// ---------- gambar ----------
const _letak = <String, (int, int, int, int)>{
  'pohon': (752, 0, 135, 227), 'kurma': (0, 281, 134, 214), 'pohon2': (136, 281, 124, 205), 'lampu': (658, 281, 32, 192), 'rumah': (460, 281, 196, 200), 'arab': (580, 497, 172, 160), //
  'semak': (834, 666, 122, 60), 'rumah2': (262, 281, 196, 200), 'batu': (0, 757, 102, 52), 'balon0': (116, 497, 114, 167), 'ketapel': (692, 281, 112, 177), //
  'bola0': (180, 666, 88, 89), 'bola1': (906, 497, 88, 89), 'bola2': (270, 666, 88, 89), 'bola3': (360, 666, 88, 89), 'bola4': (0, 666, 88, 89),
};

/// Satu benda dari lembar gambar 3D (src/seru/letak.js), [t] = tingginya.
class BendaSeru extends StatelessWidget {
  const BendaSeru(this.n, {super.key, required this.t});
  final String n;
  final double t;

  @override
  Widget build(BuildContext context) {
    final (x, y, w, h) = _letak[n]!;
    final s = t / h;
    return SizedBox(
      width: w * s,
      height: t,
      child: ClipRect(
        child: OverflowBox(
          alignment: Alignment.topLeft,
          minWidth: 0,
          minHeight: 0,
          maxWidth: double.infinity,
          maxHeight: double.infinity,
          child: Transform.translate(offset: Offset(-x * s, -y * s), child: Image.asset('assets/seru/main.webp', width: 1024 * s, height: 809 * s, fit: BoxFit.fill, excludeFromSemantics: true)),
        ),
      ),
    );
  }
}

/// Tokoh yang sedang berlari: empat gambar bergantian, lalu dibalik untuk langkah kaki yang lain.
class PelariSeru extends StatefulWidget {
  const PelariSeru({super.key, required this.tokoh, required this.t});
  final String tokoh;
  final double t;

  @override
  State<PelariSeru> createState() => _PelariSeruState();
}

class _PelariSeruState extends State<PelariSeru> with SingleTickerProviderStateMixin {
  late final a = AnimationController(vsync: this, duration: const Duration(milliseconds: 680));

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    MediaQuery.disableAnimationsOf(context) || Berkas.uji ? a.stop() : a.repeat();
  }

  @override
  void dispose() {
    a.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final l = widget.t * 193 / 379, g = Image.asset('assets/seru/lari_${widget.tokoh}.webp', width: l * 4, height: widget.t, fit: BoxFit.fill, excludeFromSemantics: true);
    return RepaintBoundary(
      child: SizedBox(
        width: l,
        height: widget.t,
        child: ClipRect(
          child: AnimatedBuilder(
            animation: a,
            child: g,
            builder: (_, g) {
              final k = (a.value * 8).floor() % 8;
              return Transform.flip(
                flipX: k >= 4,
                child: OverflowBox(alignment: Alignment.topLeft, minWidth: 0, maxWidth: double.infinity, child: Transform.translate(offset: Offset(-l * (k % 4), 0), child: g)),
              );
            },
          ),
        ),
      ),
    );
  }
}

// ---------- pintu di Beranda Games ----------
/// Satu ajakan besar (Lari), lalu tiga permainan lain.
class PintuSeru extends StatelessWidget {
  const PintuSeru({super.key, required this.m});
  final String m;

  void _buka(BuildContext context, String g) {
    SuaraKuis.bunyi('pilih');
    buka<void>(context, LayarSeru(g: g, m: m));
  }

  static const _langit = [(0xFF8FD3F0, 0xFF7CC46A), (0xFFF7D9A0, 0xFFDDB36A), (0xFFF6A86B, 0xFF7FAE5B), (0xFF1E2F66, 0xFF2F5D4C), (0xFF7FD0EA, 0xFFEBD6A0)];

  Widget _gambar(String g) => switch (g) {
        'ketapel' => const Row(mainAxisSize: MainAxisSize.min, children: [BendaSeru('balon0', t: 74), BendaSeru('ketapel', t: 62)]),
        'gelembung' => const SizedBox(width: 112, child: Wrap(alignment: WrapAlignment.center, children: [BendaSeru('bola2', t: 36), BendaSeru('bola0', t: 36), BendaSeru('bola1', t: 36), BendaSeru('bola3', t: 36), BendaSeru('bola4', t: 36)])),
        _ => Column(mainAxisAlignment: MainAxisAlignment.end, children: [
            for (final (l, w, x) in const [(42.0, 0xFFE4572E, 5.0), (52.0, 0xFF3FA7D6, -3.0), (58.0, 0xFF59B368, 3.0), (64.0, 0xFFF4C243, 0.0)])
              Transform.translate(offset: Offset(x, 0), child: Container(width: l, height: 20, decoration: BoxDecoration(color: Color(w), borderRadius: BorderRadius.circular(5)))),
          ]),
      };

  Widget _utama(BuildContext context) {
    final c = catatanSeru('lari', m), t = c.ke % 5;
    final (atas, bawah) = _langit[t];
    const bayang = [Shadow(color: Color(0x80082822), offset: Offset(0, 2), blurRadius: 8)];
    return TekanKuis(
      key: const Key('seru-lari'),
      label: 'Lari. ${c.n > 0 ? '${tempatLari[t]}, rekor ${ribuan(c.r)}. Lanjut' : 'Lewati papan jawaban yang benar. Mulai'}',
      ketuk: () => _buka(context, 'lari'),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(30),
        child: SizedBox(
          height: 212,
          child: LayoutBuilder(
            builder: (_, k) => Stack(children: [
              Positioned.fill(child: CustomPaint(painter: _Jalan(Color(atas), Color(bawah)))),
              Positioned(right: k.maxWidth * .03, top: 16, child: BendaSeru(const ['pohon', 'kurma', 'pohon2', 'lampu', 'kurma'][t], t: 112)),
              Positioned(left: k.maxWidth * .42, top: 34, child: BendaSeru(const ['rumah', 'arab', 'semak', 'rumah2', 'batu'][t], t: const [74.0, 70.0, 40.0, 74.0, 34.0][t])),
              Positioned(left: k.maxWidth * .69 - 35, bottom: 12, child: PelariSeru(key: ValueKey(pelariSeru), tokoh: pelariSeru, t: 138)),
              Positioned(
                left: 20,
                bottom: 18,
                width: k.maxWidth * .46,
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  const Text('Lari', style: TextStyle(fontSize: 40, height: 1, fontWeight: FontWeight.w800, color: Colors.white, shadows: bayang)),
                  const SizedBox(height: 4),
                  Text(c.n > 0 ? '${tempatLari[t]}, rekor ${ribuan(c.r)}' : 'Lewati papan jawaban yang benar', style: const TextStyle(fontSize: 14.5, height: 1.3, fontWeight: FontWeight.w700, color: Colors.white, shadows: bayang)),
                  const SizedBox(height: 12),
                  FittedBox(
                    fit: BoxFit.scaleDown,
                    child: Container(
                    padding: const EdgeInsets.fromLTRB(12, 8, 18, 8),
                    decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(99)),
                    child: Row(mainAxisSize: MainAxisSize.min, children: [
                      const Icon(Icons.play_arrow_rounded, size: 22, color: Color(0xFF14453C)),
                      const SizedBox(width: 4),
                      Text(c.n > 0 ? 'Lanjut' : 'Mulai', style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800, color: Color(0xFF14453C))),
                    ]),
                  )),
                ]),
              ),
            ]),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        _utama(context),
        const SizedBox(height: 8),
        Align(
          alignment: Alignment.centerRight,
          child: Container(
            padding: const EdgeInsets.all(3),
            decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(99)),
            child: Row(mainAxisSize: MainAxisSize.min, children: [
              for (final (id, n) in const [('adik', 'Putra'), ('putri', 'Putri')])
                Semantics(
                  button: true,
                  selected: pelariSeru == id,
                  child: InkWell(
                    key: Key('pelari-$id'),
                    borderRadius: BorderRadius.circular(99),
                    onTap: () {
                      SuaraKuis.bunyi('ketuk');
                      MainKuis.data['seruT'] = id;
                      MainKuis.simpan();
                    },
                    child: Container(
                      height: 40,
                      padding: const EdgeInsets.symmetric(horizontal: 18),
                      alignment: Alignment.center,
                      decoration: BoxDecoration(color: pelariSeru == id ? const Color(0xFF0E6B5D) : null, borderRadius: BorderRadius.circular(99)),
                      child: Text(n, style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700, color: pelariSeru == id ? Colors.white : Warna.redup)),
                    ),
                  ),
                ),
            ]),
          ),
        ),
        const SizedBox(height: 12),
        IntrinsicHeight(
          child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, spacing: 12, children: [
            for (final g in const ['ketapel', 'gelembung', 'menara'])
              Expanded(
                child: TekanKuis(
                  key: Key('seru-$g'),
                  label: '${seruMain[g]!.$1}. ${ketSeru(g, catatanSeru(g, m))}',
                  ketuk: () => _buka(context, g),
                  child: Container(
                    padding: const EdgeInsets.fromLTRB(6, 12, 6, 14),
                    decoration: BoxDecoration(color: Color(seruMain[g]!.$3), borderRadius: BorderRadius.circular(26)),
                    child: Column(children: [
                      SizedBox(height: 96, child: FittedBox(fit: BoxFit.scaleDown, child: SizedBox(height: 96, child: Center(child: _gambar(g))))),
                      const SizedBox(height: 8),
                      FittedBox(fit: BoxFit.scaleDown, child: Text(seruMain[g]!.$1, style: const TextStyle(fontSize: 18, height: 1.1, fontWeight: FontWeight.w800, color: Colors.white))),
                      const SizedBox(height: 4),
                      Text(ketSeru(g, catatanSeru(g, m)), textAlign: TextAlign.center, style: const TextStyle(fontSize: 12.5, height: 1.25, fontWeight: FontWeight.w600, color: Colors.white)),
                    ]),
                  ),
                ),
              ),
          ]),
        ),
      ]);
}

class _Jalan extends CustomPainter {
  const _Jalan(this.atas, this.bawah);
  final Color atas, bawah;

  @override
  void paint(Canvas c, Size z) {
    final y = z.height * .46, w = z.width, h = z.height - y;
    c.drawRect(Rect.fromLTWH(0, 0, w, y + 1), Paint()..color = atas);
    c.drawRect(Rect.fromLTWH(0, y, w, h), Paint()..color = bawah);
    c.drawPath(Path()..addPolygon([Offset(w * .66, y), Offset(w * .72, y), Offset(w * 1.04, z.height), Offset(w * .34, z.height)], true), Paint()..color = const Color(0xFF8A8F98));
  }

  @override
  bool shouldRepaint(_Jalan o) => o.atas != atas;
}

// ---------- layar permainan ----------
class LayarSeru extends StatefulWidget {
  const LayarSeru({super.key, required this.g, required this.m});
  final String g, m;

  @override
  State<LayarSeru> createState() => LayarSeruState();
}

@visibleForTesting
class LayarSeruState extends State<LayarSeru> {
  WebViewController? _web;
  String galat = '';
  HasilSeru? hasil;
  bool _siap = false;
  int _ke = 0;
  final _acak = Random();
  late Map<String, Object?> _lihat;

  @override
  void initState() {
    super.initState();
    _lihat = {for (final e in MainKuis.lihat.entries) '${e.key}': e.value};
    _muat();
  }

  @override
  void dispose() {
    SuaraKuis.hentiBicara();
    super.dispose();
  }

  /// Soal berikutnya, makin sulit sejalan dengan permainan; yang baru saja keluar tidak diulang.
  List<Map<String, Object>> soalBaru(int n) {
    final ke = catatanSeru(widget.g, widget.m).ke, dasar = widget.m == 'anak' ? 1 : 2, l = <Map<String, Object>>[];
    for (var i = 0; i < n; i++) {
      for (final q in soalSeru(widget.m, dasar + min(3, (ke * 2 + _ke++) ~/ 3), 1, _acak.nextInt(1 << 30), lihat: _lihat)) {
        _lihat['${q['kunci']}'] = _i(_lihat['${q['kunci']}']) + 1;
        l.add(q);
      }
    }
    return l;
  }

  Future<void> _muat() async {
    setState(() => galat = '');
    try {
      if (WebViewPlatform.instance == null) throw const GagalMuat('Permainan ini tidak bisa dibuka di perangkat ini.');
      final hal = '${await Berkas.pasang(['seru'])}/seru.html';
      final w = WebViewController();
      await w.setJavaScriptMode(JavaScriptMode.unrestricted);
      await w.setBackgroundColor(const Color(0xFFBFE3F2));
      await w.enableZoom(false);
      await w.addJavaScriptChannel('Aplikasi', onMessageReceived: (m) => terima(jsonDecode(m.message) as Map));
      await w.setNavigationDelegate(NavigationDelegate(onNavigationRequest: (r) => r.isMainFrame && !r.url.startsWith('file:') ? NavigationDecision.prevent : NavigationDecision.navigate));
      if (!mounted) return;
      setState(() => _web = w);
      await w.loadFile(hal);
    } catch (e) {
      debugPrint('seru: $e');
      if (mounted) setState(() => galat = e is GagalMuat ? e.pesan : 'Permainan belum bisa dimuat. Periksa internet lalu coba lagi.');
    }
  }

  void _mulai(bool langsung) {
    final c = catatanSeru(widget.g, widget.m);
    _ke = 0;
    _js('mulai', {'g': widget.g, 'adik': widget.m == 'anak', 'ke': c.ke, 'rekor': c.r, 'langsung': langsung, 'tenang': MediaQuery.disableAnimationsOf(context), 'tokoh': pelariSeru, 'soal': soalBaru(18)});
  }

  void _js(String fungsi, Object isi) => unawaited(_web?.runJavaScript('$fungsi(${jsonEncode(isi)})'));

  void _bunyi(String n, int i) {
    final (b, v) = switch (n) {
      'geser' || 'letak' => ('ketuk', 0),
      'lompat' => ('daun', 0),
      'tersandung' => ('letus', 0),
      'soal' || 'mulai' => ('pilih', 0),
      'rapi' => ('kata', i),
      'pecah' => ('petik', i + 1),
      'lontar' => ('geser', 0),
      'bintang' => ('bintang', i),
      'benar' => ('benar', i == 0 ? 1 : i),
      'lulus' => ('lulus', 3),
      'salah' => ('salah', 0),
      _ => ('', 0),
    };
    if (b.isNotEmpty) SuaraKuis.bunyi(b, v);
  }

  void terima(Map x) {
    if (!mounted) return;
    switch (x['s']) {
      case 'siap':
        setState(() => _siap = true);
        _mulai(false);
      case 'soal':
        _js('tambahSoal', soalBaru(12));
      case 'bunyi':
        _bunyi('${x['n']}', _i(x['i']));
      case 'getar':
        SuaraKuis.getar(_i(x['ms']) > 25);
      case 'baca':
        SuaraKuis.bicara('${x['t']}');
      case 'jawab':
        SuaraKuis.hentiBicara();
        MainKuis.catatLihat('${x['kunci']}');
        if (x['ok'] == true) MainKuis.catatMisi('r', 1);
      case 'keluar':
        Navigator.of(context).maybePop();
      case 'selesai':
        setState(() => hasil = catatSeru(widget.g, widget.m, x['h'] as Map));
    }
  }

  @override
  Widget build(BuildContext context) {
    final (nama, _, w) = seruMain[widget.g]!;
    return SuasanaKuis(
      lagu: widget.m == 'anak' ? 'rumah' : 'main',
      child: Scaffold(
        key: const Key('layar-seru'),
        backgroundColor: const Color(0xFFBFE3F2),
        body: Stack(children: [
          if (_web != null) Positioned.fill(child: SafeArea(child: WebViewWidget(controller: _web!))),
          if (!_siap || galat.isNotEmpty)
            Positioned.fill(
              child: ColoredBox(
                color: Theme.of(context).scaffoldBackgroundColor,
                child: Column(children: [
                  ColoredBox(color: Color(w), child: KepalaKuis(judul: nama)),
                  Expanded(child: Center(child: galat.isEmpty ? const CircularProgressIndicator() : Padding(padding: const EdgeInsets.all(16), child: Keadaan(galat, ikon: Icons.videogame_asset_off_outlined, aksi: 'Coba lagi', ketuk: _muat)))),
                ]),
              ),
            ),
          if (_siap && galat.isEmpty) const Positioned(key: Key('seru-siap'), width: 1, height: 1, left: 0, top: 0, child: SizedBox()),
          if (hasil case final h?)
            Positioned.fill(
              child: _Hasil(h, lagi: () {
                SuaraKuis.bunyi('tingkat');
                setState(() => hasil = null);
                _mulai(true);
              }),
            ),
        ]),
      ),
    );
  }
}

class _Hasil extends StatelessWidget {
  const _Hasil(this.h, {required this.lagi});
  final HasilSeru h;
  final VoidCallback lagi;

  @override
  Widget build(BuildContext context) => ColoredBox(
        color: const Color(0x80082220),
        child: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(16, 20, 16, 24),
              child: TweenAnimationBuilder<double>(
                tween: Tween(begin: 0, end: 1),
                duration: gerak(context, 420),
                curve: Curves.easeOutBack,
                builder: (_, v, a) => Opacity(opacity: v.clamp(0, 1).toDouble(), child: Transform.translate(offset: Offset(0, 40 * (1 - v)), child: a)),
                child: Container(
                  key: const Key('seru-hasil'),
                  constraints: const BoxConstraints(maxWidth: 430),
                  padding: const EdgeInsets.fromLTRB(18, 22, 18, 16),
                  decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(30)),
                  child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                    Center(child: BarisBintang(h.b, s: 52)),
                    const SizedBox(height: 6),
                    Text(ribuan(h.skor), textAlign: TextAlign.center, style: const TextStyle(fontSize: 54, height: 1, fontWeight: FontWeight.w800, color: Warna.tinta)),
                    const SizedBox(height: 8),
                    if (h.baru)
                      Center(
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 5),
                          decoration: BoxDecoration(color: const Color(0xFFF4C243), borderRadius: BorderRadius.circular(99)),
                          child: const Text('Rekor baru!', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: Color(0xFF3A2A00))),
                        ),
                      )
                    else
                      Text('Rekormu ${ribuan(h.rekor)}', textAlign: TextAlign.center, style: const TextStyle(fontSize: 14, color: Warna.redup)),
                    const SizedBox(height: 10),
                    Text('${h.teks}, +${h.poin} poin', textAlign: TextAlign.center, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: Warna.tinta)),
                    const SizedBox(height: 14),
                    TombolKuis(h.lanjut, key: const Key('seru-lagi'), ikon: Icons.play_arrow_rounded, ketuk: lagi),
                    const SizedBox(height: 6),
                    TextButton(key: const Key('seru-lain'), style: TextButton.styleFrom(minimumSize: const Size.fromHeight(50)), onPressed: () => Navigator.of(context).maybePop(), child: const Text('Pilih permainan lain')),
                    if (h.keliru.isNotEmpty) ...[
                      const Divider(height: 24),
                      const Text('Yang perlu diingat', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800, color: Warna.tinta)),
                      for (final q in h.keliru)
                        Padding(
                          padding: const EdgeInsets.symmetric(vertical: 10),
                          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                            Text('${q['kutip'] ?? ''}'.isEmpty ? '${q['t']}' : '${q['kutip']}', style: const TextStyle(fontSize: 14.5, height: 1.45, color: Warna.redup)),
                            const SizedBox(height: 3),
                            Text('${(q['opsi'] as List)[_i(q['benar'])]}', style: const TextStyle(fontSize: 16, height: 1.4, fontWeight: FontWeight.w800, color: Warna.tinta)),
                            if ('${q['j'] ?? ''}'.isNotEmpty) Text('${q['j']}', style: const TextStyle(fontSize: 14.5, height: 1.5, color: Warna.tinta)),
                            if ('${q['s'] ?? ''}'.isNotEmpty) Text('${q['s']}', style: const TextStyle(fontSize: 13, height: 1.45, color: Warna.redup)),
                          ]),
                        ),
                      if (h.keliru.any((q) => !temaTanpaPengingat.contains(q['tema']))) const Text(pengingatSingkat, style: TextStyle(fontSize: 13, height: 1.5, color: Warna.redup)),
                    ],
                  ]),
                ),
              ),
            ),
          ),
        ),
      );
}
