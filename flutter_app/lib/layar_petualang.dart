// Petualangan, Cerita Pilihan, Pilah Kartu, dan simulasi (src/petualang.js): satu pemain langkah untuk semuanya.
// Keliru tidak menghentikan permainan: dijelaskan, lalu dicoba lagi. Bintang dihitung dari jumlah keliru.
import 'dart:async';
import 'dart:math';

import 'package:share_plus/share_plus.dart';

import 'adegan.dart';
import 'alat_layar.dart';
import 'bagian_kuis.dart';
import 'kebun.dart' show Kelopak, Pohon;
import 'kuis.dart';
import 'layar_kuis.dart';
import 'layar_permainan.dart' show Goyang, gayaAyatMain;
import 'layar_tajwid_latih.dart' show LatihRekam;
import 'kembali.dart';
import 'material.dart';
import 'petualang.dart';
import 'quran.dart';
import 'suara_kuis.dart';
import 'tema.dart';
import 'terkait.dart';
import 'tulis_huruf.dart';

const pengingatSingkat = 'Bukan fatwa. Jika ada yang keliru atau belum jelas, silakan tanyakan kepada orang yang lebih paham.';

void mainkanLangkah(BuildContext context, String j, String id) {
  SuaraKuis.bunyi('pilih');
  buka<void>(context, LayarLangkah(j: j, id: id));
}

/// Lebah pemandu di panggung: satu kalimat pendek.
class Pemandu extends StatelessWidget {
  const Pemandu(this.t, {super.key});
  final String t;

  @override
  Widget build(BuildContext context) => Row(children: [
        const Gb('lebah', s: 46),
        const SizedBox(width: 12),
        Expanded(child: Text(t, key: const Key('pemandu'), style: const TextStyle(fontSize: 18, height: 1.35, fontWeight: FontWeight.w700, color: Colors.white))),
      ]);
}

// ================= PETA =================
const _liku = [50.0, 72.0, 78.0, 60.0, 34.0, 22.0, 36.0]; // letak mendatar tiap perhentian (persen), berulang
const _jarak = 124.0;

class LayarPeta extends StatelessWidget {
  const LayarPeta({super.key});
  static const _w = Color(0xFF1E7564);

  @override
  Widget build(BuildContext context) => MuatKuis(
        judul: 'Petualangan',
        warna: _w,
        isi: (context) => ValueListenableBuilder(
          valueListenable: MainKuis.berubah,
          builder: (context, _, __) {
            final kini = Petualang.perhentian, n = Petualang.selesaiPeta, l = Petualang.peta;
            return RangkaKuis(
              judul: 'Petualangan',
              warna: _w,
              lagu: 'rumah',
              kunciIsi: const Key('peta'),
              atas: Pemandu(n == 0 ? 'Pilih petualanganmu.' : kini != null ? 'Ayo kita lanjutkan perjalanannya.' : 'MasyaAllah, semua perhentian sudah kamu lewati. Ulangi yang kamu suka.'),
              isi: [
                LayoutBuilder(builder: (context, b) {
                  final lebar = b.maxWidth;
                  return SizedBox(
                    height: l.length * _jarak + 40,
                    child: Stack(children: [
                      Positioned.fill(child: CustomPaint(painter: _Jalan(l.length, n, Warna.rel))),
                      for (var i = 1; i < l.length; i += 3)
                        Positioned(
                          top: i * _jarak - 6,
                          left: _liku[i % _liku.length] > 50 ? 0 : null,
                          right: _liku[i % _liku.length] > 50 ? null : 0,
                          child: ExcludeSemantics(child: Pohon(const ['fiqih', 'quran', 'tajwid', 'adab', 'asma'][i ~/ 3 % 5], bt: i < n ? const [3, 3, 3, 3, 3] : const [1, 1, 1, 0, 0], lebar: 74)),
                        ),
                      for (final (i, p) in l.indexed)
                        Positioned(top: i * _jarak, left: _liku[i % _liku.length] / 100 * lebar - 72, width: 144, child: _Simpul(p: p, no: i + 1, kini: identical(p, kini))),
                    ]),
                  );
                }),
              ],
            );
          },
        ),
      );
}

class _Jalan extends CustomPainter {
  const _Jalan(this.n, this.sudah, this.w);
  final int n, sudah;
  final Color w;

  @override
  void paint(Canvas c, Size z) {
    Offset p(int i) => Offset(_liku[i % _liku.length] / 100 * z.width, i * _jarak + 40);
    Path jalur(int ke) {
      final j = Path()..moveTo(p(0).dx, p(0).dy);
      for (var i = 1; i < ke; i++) {
        final a = p(i - 1), b = p(i);
        j.cubicTo(a.dx, a.dy + _jarak * .55, b.dx, b.dy - _jarak * .55, b.dx, b.dy);
      }
      return j;
    }

    final cat = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 20
      ..strokeCap = StrokeCap.round;
    c.drawPath(jalur(n), cat..color = w);
    if (sudah > 0) c.drawPath(jalur(min(n, sudah + 1)), cat..color = const Color(0xFFFFD65C));
  }

  @override
  bool shouldRepaint(_Jalan o) => o.sudah != sudah || o.w != w;
}

class _Simpul extends StatelessWidget {
  const _Simpul({required this.p, required this.no, required this.kini});
  final Lakon p;
  final int no;
  final bool kini;

  @override
  Widget build(BuildContext context) {
    final b = p.bintang, w = Color(p.w);
    return TekanKuis(
      key: Key('peta-${p.id}'),
      label: 'Perhentian $no, ${p.n}${b > 0 ? ', $b bintang' : kini ? ', berikutnya' : ''}',
      ketuk: () => mainkanLangkah(context, 'peta', p.id),
      child: Column(children: [
        Stack(clipBehavior: Clip.none, children: [
          Container(
            width: 80,
            height: 80,
            alignment: Alignment.center,
            decoration: BoxDecoration(shape: BoxShape.circle, color: b > 0 || kini ? w : Color.lerp(w, Warna.kartu, .62), border: Border.all(color: kini ? kuningKuis : Colors.white, width: kini ? 6 : 4), boxShadow: [BoxShadow(color: gelapkan(w).withValues(alpha: .5), offset: const Offset(0, 5))]),
            child: Gb(p.gb, s: 44),
          ),
          if (b > 0) const Positioned(right: -2, bottom: -2, child: CircleAvatar(radius: 13, backgroundColor: benarKuis, child: Icon(Icons.check, size: 18, color: Colors.white))),
          if (kini) const Positioned(right: -14, top: -14, child: Gb('lebah', s: 34)),
        ]),
        const SizedBox(height: 6),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
          decoration: BoxDecoration(color: Warna.latar.withValues(alpha: .86), borderRadius: BorderRadius.circular(10)),
          child: Text(p.n, maxLines: 2, overflow: TextOverflow.ellipsis, textAlign: TextAlign.center, style: const TextStyle(fontSize: 14, height: 1.2, fontWeight: FontWeight.w800)),
        ),
      ]),
    );
  }
}

// ================= DAFTAR CERITA, PILAH, SIMULASI =================
class LayarCeritaPilihan extends StatelessWidget {
  const LayarCeritaPilihan({super.key});

  @override
  Widget build(BuildContext context) => MuatKuis(
        judul: 'Cerita Pilihan',
        warna: const Color(0xFF7A3B62),
        isi: (context) => ValueListenableBuilder(
          valueListenable: MainKuis.berubah,
          builder: (context, _, __) => RangkaKuis(
            judul: 'Cerita Pilihan',
            warna: const Color(0xFF7A3B62),
            lagu: 'rumah',
            kunciIsi: const Key('cerita-daftar'),
            atas: const Pemandu('Kamu yang menentukan jalan ceritanya.'),
            isi: [
              for (final c in Petualang.cerita) KartuCerita(c),
            ],
          ),
        ),
      );
}

/// Kartu satu cerita dengan gambar pembukanya.
class KartuCerita extends StatelessWidget {
  const KartuCerita(this.c, {super.key});
  final Lakon c;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(bottom: 16),
        child: TekanKuis(
                    key: Key('cerita-${c.id}'),
                    label: '${c.n}, ${c.ket}${c.bintang > 0 ? ', ${c.bintang} bintang' : ''}',
                    ketuk: () => mainkanLangkah(context, 'cerita', c.id),
                    child: Container(
                      clipBehavior: Clip.antiAlias,
                      decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(26), boxShadow: const [BoxShadow(color: Wg(0xFFDCE6E0), offset: Offset(0, 4))]),
                      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                        if (c.kaver != null) Adegan(c.kaver!, sudut: 0),
                        Container(
                          padding: const EdgeInsets.fromLTRB(16, 12, 16, 14),
                          decoration: BoxDecoration(border: Border(left: BorderSide(color: Color(c.w), width: 6))),
                          child: Row(children: [
                            Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(c.n, style: const TextStyle(fontSize: 18.5, fontWeight: FontWeight.w800)), Text(c.ket, style: const TextStyle(fontSize: 14.5, height: 1.35, color: Warna.redup))])),
                            if (c.bintang > 0) BarisBintang(c.bintang, s: 20) else const Icon(Icons.play_circle_fill, size: 34, color: Warna.hijau),
                          ]),
                        ),
                      ]),
                    ),
                  ),
      );
}

class LayarPilahKartu extends StatelessWidget {
  const LayarPilahKartu({super.key});

  @override
  Widget build(BuildContext context) => _rak('Pilah Kartu', 'Seret tiap kartu ke keranjang yang benar.', const Color(0xFFC2571A), 'pilah');
}

class LayarSimulasi extends StatelessWidget {
  const LayarSimulasi({super.key});

  @override
  Widget build(BuildContext context) => _rak('Simulasi', 'Coba sendiri, langkah demi langkah.', const Color(0xFF1C7FA6), 'sim');
}

Widget _rak(String judul, String ajak, Color warna, String j) => MuatKuis(
      judul: judul,
      warna: warna,
      isi: (context) => ValueListenableBuilder(
        valueListenable: MainKuis.berubah,
        builder: (context, _, __) {
          final l = Petualang.daftar(j);
          return RangkaKuis(
            judul: judul,
            warna: warna,
            lagu: 'rumah',
            kunciIsi: Key('rak-$j'),
            atas: Pemandu(ajak),
            isi: [
              for (var i = 0; i < l.length; i += 2)
                Padding(
                  padding: const EdgeInsets.only(bottom: 14),
                  child: IntrinsicHeight(child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, spacing: 12, children: [for (var k = i; k < i + 2; k++) Expanded(child: k < l.length ? KotakLakon(l[k]) : const SizedBox.shrink())])),
                ),
            ],
          );
        },
      ),
    );

class KotakLakon extends StatelessWidget {
  const KotakLakon(this.p, {super.key});
  final Lakon p;

  @override
  Widget build(BuildContext context) => TekanKuis(
        key: Key('${p.j}-${p.id}'),
        label: '${p.n}${p.bintang > 0 ? ', ${p.bintang} bintang' : ''}',
        ketuk: () => mainkanLangkah(context, p.j, p.id),
        child: Container(
          padding: const EdgeInsets.fromLTRB(12, 14, 12, 14),
          decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(24), boxShadow: const [BoxShadow(color: Wg(0xFFDCE6E0), offset: Offset(0, 4))]),
          child: Column(children: [
            Container(width: 76, height: 76, alignment: Alignment.center, decoration: BoxDecoration(color: Color(p.w).withValues(alpha: .16), shape: BoxShape.circle), child: Gb(p.gb, s: 50)),
            const SizedBox(height: 10),
            Text(p.n, textAlign: TextAlign.center, style: const TextStyle(fontSize: 16, height: 1.25, fontWeight: FontWeight.w800)),
            const SizedBox(height: 5),
            if (p.bintang > 0) BarisBintang(p.bintang, s: 19) else Text(p.j == 'pilah' ? '${(p.l.first['i'] as List).length} kartu' : 'Ketuk untuk mulai', style: const TextStyle(fontSize: 13.5, color: Warna.redup)),
          ]),
        ),
      );
}

// ================= PEMAIN LANGKAH =================
class LayarLangkah extends StatelessWidget {
  const LayarLangkah({super.key, required this.j, required this.id, this.acak = true});
  final String j, id;
  final bool acak; // false saat diuji: urutan pilihan tidak diacak

  @override
  Widget build(BuildContext context) => MuatKuis(judul: '', warna: const Color(0xFF1E7564), isi: (_) => _Main(key: ValueKey('$j.$id'), m: Petualang.cari(j, id), acak: acak));
}

class _Main extends StatefulWidget {
  const _Main({super.key, required this.m, required this.acak});
  final Lakon m;
  final bool acak;

  @override
  State<_Main> createState() => _MainState();
}

typedef _HasilLangkah = ({int b, int poin, String naik, bool misi});

class _MainState extends State<_Main> {
  int i = 0, salah = 0, putaran = 0;
  final kena = <int>{};
  String? jadi; // kabar sesudah langkah ini tuntas
  _HasilLangkah? hasil;
  Timer? _t;
  final gulir = ScrollController();

  Lakon get m => widget.m;
  Map get x => m.l[i];

  @override
  void initState() {
    super.initState();
    _ucapkan();
  }

  @override
  void dispose() {
    _t?.cancel();
    SuaraKuis.hentiBicara();
    SuaraKuis.hentiAyat();
    gulir.dispose();
    super.dispose();
  }

  void _ucapkan() {
    _t?.cancel();
    final u = '${x['u'] ?? ''}', isi = x['k'] == 'adegan' ? null : x['x'] as String?;
    _t = Timer(const Duration(milliseconds: 350), () async {
      if (await SuaraKuis.bicara(u) && isi != null && mounted && jadi == null) await SuaraKuis.bicara(isi, 160);
    });
  }

  void _selesai(String k) {
    if (jadi != null) return;
    _t?.cancel();
    setState(() => jadi = k);
    SuaraKuis.bunyi('benar', 3);
    SuaraKuis.getar();
    SuaraKuis.hentiBicara();
    if (x['k'] != 'buka') SuaraKuis.sorakBenar(1);
  }

  void _keliru() {
    _t?.cancel();
    setState(() {
      salah++;
      kena.add(i);
    });
    SuaraKuis.bunyi('salah');
    SuaraKuis.getar(true);
    SuaraKuis.hentiBicara();
    if (salah.isOdd) SuaraKuis.semangat();
  }

  void _lanjut() {
    SuaraKuis.hentiBicara();
    SuaraKuis.hentiAyat();
    if (i < m.l.length - 1) {
      SuaraKuis.bunyi('ketuk');
      setState(() {
        i++;
        jadi = null;
      });
      _ucapkan();
    } else {
      setState(() => hasil = Petualang.selesai(m, salah));
      if (m.j == 'peta') _t = Timer(const Duration(milliseconds: 900), () => SuaraKuis.bicara('Alhamdulillah, perhentian ini selesai!'));
    }
    if (gulir.hasClients) gulir.jumpTo(0);
  }

  void _ulang() {
    setState(() {
      i = salah = 0;
      putaran++;
      kena.clear();
      jadi = null;
      hasil = null;
    });
    _ucapkan();
  }

  @override
  Widget build(BuildContext context) {
    final h = hasil;
    if (h != null) return _Hasil(m: m, h: h, ulang: _ulang);
    final k = '${x['k']}', akhir = i == m.l.length - 1, bebas = const {'ajar', 'tiru', 'tindak'}.contains(k) || (k == 'adegan' && x['o'] == null);
    final p = _Langkah(x: x, jadi: jadi != null, selesai: _selesai, keliru: _keliru, acak: widget.acak);
    return RangkaKuis(
      judul: m.n,
      warna: Color(m.w),
      gulir: gulir,
      kunciIsi: const Key('langkah'),
      ruas: m.l.length > 1 ? [for (var y = 0; y < m.l.length; y++) y < i ? (kena.contains(y) ? 'no' : 'ok') : y == i ? 'kini' : ''] : null,
      atas: Pemandu('${x['u'] ?? ''}'),
      isi: [
        KeyedSubtree(
          key: ValueKey('$i.$putaran'),
          child: switch (k) {
            'ajar' => _Ajar(x),
            'adegan' => _Cerita(p),
            'buka' => _Buka(p),
            'pilih' => _Soal(p, _dariPilih(x)),
            'urut' => _Urut(p),
            'pilah' => _Pilah(p),
            'peraga' => _PeragaTanya(p),
            'wudhu' => _Wudhu(p),
            'sujud' => _Sujud(p),
            'matahari' => _Matahari(p),
            'tulis' => BidangTulis(teks: '${x['a']}', sudah: jadi != null, selesai: () => _selesai('Huruf ${x['n']} sudah jadi.')),
            'tiru' => _Tiru(x),
            _ => _Tindak(x),
          },
        ),
      ],
      bawah: jadi != null
          ? KakiKuis(key: ValueKey('kaki$i'), ok: true, judul: kena.contains(i) ? 'Akhirnya tepat' : 'Tepat sekali', isi: jadi!, teksLanjut: akhir ? 'Selesai' : 'Lanjut', lanjut: _lanjut)
          : bebas
              ? SafeArea(top: false, child: Padding(padding: const EdgeInsets.fromLTRB(18, 8, 18, 10), child: TombolKuis(k == 'tindak' ? 'Siap, saya kerjakan' : akhir ? 'Selesai' : 'Lanjut', key: const Key('kuis-lanjut'), ketuk: _lanjut)))
              : null,
    );
  }
}

class _Langkah {
  const _Langkah({required this.x, required this.jadi, required this.selesai, required this.keliru, required this.acak});
  final Map x;
  final bool jadi, acak;
  final void Function(String) selesai;
  final VoidCallback keliru;
  List<T> kocok<T>(List<T> l) => acak ? ([...l]..shuffle()) : [...l];
}

const _gayaTanya = TextStyle(fontSize: 21, height: 1.35, fontWeight: FontWeight.w800);
Widget _tanya(Object? t) => t == null || '$t'.isEmpty ? const SizedBox.shrink() : Padding(padding: const EdgeInsets.only(bottom: 14), child: Text('$t', key: const Key('langkah-tanya'), style: _gayaTanya));
Widget _akibat(String t, {bool ok = false}) => Container(
      key: const Key('langkah-akibat'),
      margin: const EdgeInsets.only(top: 14),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(color: ok ? const Wl(0xFFDDF5E6) : const Wl(0xFFFDE6E1), borderRadius: BorderRadius.circular(18)),
      child: Text(t, style: const TextStyle(fontSize: 16, height: 1.5)),
    );

// ---------- pilihan jawaban ----------
/// [teks, benar?, akibatnya] tiap pilihan.
List<(String, bool, String)> _dariPilih(Map x) => [for (final (i, t) in (x['o'] as List).indexed) ('$t', i == 0, i == 0 ? '${x['j'] ?? ''}' : 'Belum tepat. Coba pilih lagi.')];

class _Soal extends StatefulWidget {
  const _Soal(this.p, this.o, {this.cerita = false});
  final _Langkah p;
  final List<(String, bool, String)> o;
  final bool cerita; // akibatnya dibacakan pencerita

  @override
  State<_Soal> createState() => _SoalState();
}

class _SoalState extends State<_Soal> {
  late final u = widget.p.kocok(widget.o);
  final salah = <int>{};
  String akibat = '';
  Timer? _t;
  VoidCallback? _henti;

  @override
  void dispose() {
    _t?.cancel();
    _henti?.call();
    super.dispose();
  }

  void _ceritakan(String t, int ms) {
    if (!widget.cerita || t.isEmpty) return;
    _t?.cancel();
    _t = Timer(Duration(milliseconds: ms), () => _henti = SuaraKuis.dialog([('narator', t)], (_) {}));
  }

  void _ketuk(int i) {
    final (_, ok, k) = u[i];
    if (widget.p.jadi || salah.contains(i)) return;
    if (ok) {
      akibat = '';
      widget.p.selesai(k);
      _ceritakan(k, 1300);
    } else {
      setState(() {
        salah.add(i);
        akibat = k;
      });
      widget.p.keliru();
      _ceritakan(k, 1100);
    }
  }

  @override
  Widget build(BuildContext context) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        _tanya(widget.p.x['t']),
        for (final (i, (t, ok, _)) in u.indexed)
          Padding(
            padding: const EdgeInsets.only(bottom: 14),
            child: OpsiJawab(
              key: Key(ok ? 'opsi-benar' : 'opsi-salah$i'),
              tanda: true,
              nada: widget.p.jadi ? (ok ? 'benar' : 'redup') : salah.contains(i) ? 'salah' : '',
              ketuk: widget.p.jadi ? null : () => _ketuk(i),
              child: SizedBox(width: double.infinity, child: Text(t, style: const TextStyle(fontSize: 17.5, height: 1.35, fontWeight: FontWeight.w600))),
            ),
          ),
        if (akibat.isNotEmpty && !widget.p.jadi) _akibat(akibat),
      ]);
}

// ---------- ajar ----------
class _Ajar extends StatelessWidget {
  const _Ajar(this.x);
  final Map x;

  @override
  Widget build(BuildContext context) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        if (x['g'] != null) Adegan(x['g'] as Map) else if (x['gb'] != null) Center(child: Container(width: 150, height: 150, alignment: Alignment.center, decoration: const BoxDecoration(color: Warna.kartu, shape: BoxShape.circle), child: Gb('${x['gb']}', s: 100))),
        Container(
          margin: const EdgeInsets.only(top: 16),
          padding: const EdgeInsets.all(18),
          decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(24)),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text('${x['t']}', key: const Key('langkah-tanya'), style: _gayaTanya), const SizedBox(height: 8), Text('${x['x']}', style: const TextStyle(fontSize: 17.5, height: 1.6))]),
        ),
      ]);
}

// ---------- cerita: adegan diputar seperti film ----------
class _Cerita extends StatefulWidget {
  const _Cerita(this.p);
  final _Langkah p;

  @override
  State<_Cerita> createState() => _CeritaState();
}

class _CeritaState extends State<_Cerita> {
  late final l = [for (final d in (widget.p.x['d'] as List).cast<List>()) ('${d[0]}', '${d[1]}')];
  late bool usai = l.isEmpty || widget.p.jadi;
  int i = -1;
  Timer? _t;
  VoidCallback? _henti;

  @override
  void initState() {
    super.initState();
    if (!usai) _t = Timer(const Duration(milliseconds: 1400), _putar);
  }

  @override
  void dispose() {
    _t?.cancel();
    _henti?.call();
    super.dispose();
  }

  void _putar() {
    _henti?.call();
    setState(() {
      usai = false;
      i = 0;
    });
    _henti = SuaraKuis.dialog(l, (k) {
      if (!mounted) return;
      setState(() => k < 0 ? usai = true : i = k);
    });
  }

  void _lewati() {
    _t?.cancel();
    _henti?.call();
    _henti = null;
    setState(() => usai = true);
  }

  @override
  Widget build(BuildContext context) {
    final x = widget.p.x, kini = usai ? null : l[max(0, i)];
    String nama(String s) => Petualang.tokoh[s] ?? '';
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      Stack(children: [
        Adegan(x['g'] as Map, aktif: i < 0 ? '' : kini?.$1 ?? '', ke: max(0, i), kamera: !usai),
        Positioned(
          right: 10,
          top: 10,
          child: TextButton.icon(
            key: const Key('adegan-lewati'),
            onPressed: usai ? _putar : _lewati,
            icon: Icon(usai ? Icons.replay : Icons.skip_next, size: 20),
            label: Text(usai ? 'Putar lagi' : 'Lewati'),
            style: TextButton.styleFrom(minimumSize: const Size(0, 44), backgroundColor: const Color(0x99000000), foregroundColor: Colors.white, textStyle: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700)),
          ),
        ),
      ]),
      const SizedBox(height: 14),
      if (kini != null)
        AnimatedSwitcher(
          duration: gerak(context, 220),
          child: _baris(kini, nama(kini.$1), besar: true, key: ValueKey(i)),
        )
      else ...[
        for (final d in l) Padding(padding: const EdgeInsets.only(bottom: 8), child: _baris(d, nama(d.$1))),
        if (x['o'] != null) ...[
          const SizedBox(height: 12),
          _Soal(widget.p, [for (final o in (x['o'] as List).cast<List>()) ('${o[0]}', o[1] == 1, '${o[2]}')], cerita: true),
        ],
      ],
    ]);
  }

  Widget _baris((String, String) d, String nama, {bool besar = false, Key? key}) {
    final narator = d.$1 == 'narator';
    return Container(
      key: key,
      width: double.infinity,
      padding: EdgeInsets.symmetric(horizontal: 16, vertical: besar ? 16 : 10),
      decoration: BoxDecoration(color: narator ? const Wl(0xFFFFF7E0) : Warna.kartu, borderRadius: BorderRadius.circular(18)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        if (!narator) Text(nama, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w800, color: Warna.hijau)),
        Text(d.$2, style: TextStyle(fontSize: besar ? 19 : 16, height: 1.45, fontStyle: narator ? FontStyle.italic : FontStyle.normal, fontWeight: besar ? FontWeight.w600 : FontWeight.w400)),
      ]),
    );
  }
}

// ---------- buka satu per satu ----------
class _Buka extends StatefulWidget {
  const _Buka(this.p);
  final _Langkah p;

  @override
  State<_Buka> createState() => _BukaState();
}

class _BukaState extends State<_Buka> {
  final b = <int>{};

  @override
  Widget build(BuildContext context) {
    final l = (widget.p.x['i'] as List).cast<List>();
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      _tanya(widget.p.x['t']),
      for (final (i, y) in l.indexed)
        Padding(
          padding: const EdgeInsets.only(bottom: 10),
          child: Material(
            color: b.contains(i) ? const Wl(0xFFFFF3CF) : Warna.kartu,
            borderRadius: BorderRadius.circular(20),
            clipBehavior: Clip.antiAlias,
            child: InkWell(
              key: Key('buka-$i'),
              onTap: b.contains(i)
                  ? null
                  : () {
                      SuaraKuis.bunyi('kata', b.length);
                      SuaraKuis.getar();
                      setState(() => b.add(i));
                      if (b.length == l.length) widget.p.selesai('Semuanya sudah kamu buka.');
                    },
              child: Mekar(
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    CircleAvatar(radius: 16, backgroundColor: b.contains(i) ? kuningTua : Warna.rel, child: Text('${i + 1}', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800, color: b.contains(i) ? Colors.white : Warna.tinta))),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Padding(
                        padding: const EdgeInsets.only(top: 4),
                        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text('${y[0]}', style: const TextStyle(fontSize: 17.5, fontWeight: FontWeight.w800)), if (b.contains(i)) Padding(padding: const EdgeInsets.only(top: 4), child: Text('${y[1]}', style: const TextStyle(fontSize: 16, height: 1.5)))]),
                      ),
                    ),
                    if (!b.contains(i)) const Icon(Icons.expand_more, color: Warna.redup),
                  ]),
                ),
              ),
            ),
          ),
        ),
    ]);
  }
}

// ---------- urutkan ----------
class _Urut extends StatefulWidget {
  const _Urut(this.p);
  final _Langkah p;

  @override
  State<_Urut> createState() => _UrutState();
}

class _UrutState extends State<_Urut> {
  late final o = [for (final t in widget.p.x['o'] as List) '$t'];
  late final u = () {
    for (var i = 0; i < 9; i++) {
      final a = widget.p.kocok(o);
      if (a.first != o.first) return a;
    }
    return o.reversed.toList();
  }();
  int n = 0, ke = 0;
  String goyang = '';

  @override
  Widget build(BuildContext context) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        _tanya(widget.p.x['t']),
        for (final (i, t) in o.indexed)
          AnimatedContainer(
            duration: gerak(context, 200),
            margin: const EdgeInsets.only(bottom: 7),
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
            decoration: BoxDecoration(color: i < n ? const Wl(0xFFDDF5E6) : Warna.kartu, borderRadius: BorderRadius.circular(16), border: Border.all(color: i == n ? kuningTua : Warna.garisTipis, width: i == n ? 2 : 1)),
            child: Row(children: [
              CircleAvatar(radius: 14, backgroundColor: i < n ? benarKuis : Warna.rel, child: Text('${i + 1}', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w800, color: i < n ? Colors.white : Warna.tinta))),
              const SizedBox(width: 12),
              Expanded(child: Text(i < n ? t : ' ', style: const TextStyle(fontSize: 16, height: 1.3, fontWeight: FontWeight.w700))),
            ]),
          ),
        const SizedBox(height: 12),
        for (final t in u)
          if (o.indexOf(t) >= n)
            Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: Goyang(
                ke: goyang == t ? ke : 0,
                child: OpsiJawab(
                  key: Key('urut-${o.indexOf(t)}'),
                  tinggi: 54,
                  ketuk: () {
                    if (t == o[n]) {
                      SuaraKuis.bunyi('kata', n);
                      SuaraKuis.getar();
                      setState(() => n++);
                      if (n == o.length) widget.p.selesai('Urutannya tepat.');
                    } else {
                      setState(() {
                        goyang = t;
                        ke++;
                      });
                      widget.p.keliru();
                    }
                  },
                  child: SizedBox(width: double.infinity, child: Text(t, style: const TextStyle(fontSize: 17, height: 1.3, fontWeight: FontWeight.w600))),
                ),
              ),
            ),
      ]);
}

// ---------- pilah kartu ke dua keranjang ----------
class _Pilah extends StatefulWidget {
  const _Pilah(this.p);
  final _Langkah p;

  @override
  State<_Pilah> createState() => _PilahState();
}

class _PilahState extends State<_Pilah> {
  late final u = widget.p.kocok([for (final y in (widget.p.x['i'] as List).cast<List>()) ('${y[0]}', (y[1] as num).toInt(), '${y[2]}')]);
  int n = 0, ke = 0;
  final isi = [0, 0];
  (bool, String)? ket;
  double dx = 0;
  int? lempar;
  bool pegang = false;
  Timer? _t;

  @override
  void dispose() {
    _t?.cancel();
    super.dispose();
  }

  void _taruh(int k) {
    if (lempar != null || n >= u.length || widget.p.jadi) return;
    final (_, benar, kabar) = u[n];
    if (benar != k) {
      setState(() {
        dx = 0;
        pegang = false;
        ke++;
        ket = (false, kabar);
      });
      widget.p.keliru();
      return;
    }
    SuaraKuis.bunyi('kata', n);
    SuaraKuis.getar();
    setState(() {
      lempar = k;
      pegang = false;
      ket = (true, kabar);
      isi[k]++;
    });
    _t = Timer(const Duration(milliseconds: 230), () {
      if (!mounted) return;
      setState(() {
        lempar = null;
        dx = 0;
        n++;
      });
      if (n == u.length) widget.p.selesai('Semua kartu sudah di tempatnya.');
    });
  }

  @override
  Widget build(BuildContext context) {
    final x = widget.p.x, habis = n >= u.length, gbr = x['gbr'] == 1, ar = x['ar'] == 1, geser = lempar == null ? dx : lempar == 1 ? 210.0 : -210.0;
    Widget keranjang(int k, String nama, Color w) => Expanded(
          child: TekanKuis(
            key: Key('keranjang-$k'),
            label: 'Taruh ke $nama, sudah ${isi[k]} kartu',
            ketuk: () => _taruh(k),
            child: Container(
              constraints: const BoxConstraints(minHeight: 104),
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 12),
              decoration: BoxDecoration(color: w, borderRadius: const BorderRadius.vertical(top: Radius.circular(14), bottom: Radius.circular(30)), boxShadow: [BoxShadow(color: gelapkan(w), offset: const Offset(0, 5))]),
              child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                Text(nama, textAlign: TextAlign.center, style: const TextStyle(fontSize: 17, height: 1.2, fontWeight: FontWeight.w800, color: Colors.white)),
                const SizedBox(height: 6),
                Container(padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 3), decoration: BoxDecoration(color: const Color(0x33000000), borderRadius: BorderRadius.circular(14)), child: Text('${isi[k]}', style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w900, color: Colors.white))),
              ]),
            ),
          ),
        );
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      Text(habis ? 'Semua kartu selesai' : 'Kartu ${n + 1} dari ${u.length}', textAlign: TextAlign.center, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: Warna.redup)),
      const SizedBox(height: 12),
      SizedBox(
        height: 176,
        child: habis
            ? const Icon(Icons.check_circle, size: 92, color: benarKuis)
            : Stack(clipBehavior: Clip.none, alignment: Alignment.center, children: [
                if (n < u.length - 1) Transform.translate(offset: const Offset(0, 9), child: Transform.scale(scale: .94, child: _kartu(const SizedBox.shrink(), redup: true))),
                TanpaGeserKembali(child: GestureDetector(
                  key: const Key('pilah-kartu'),
                  onHorizontalDragStart: (_) => setState(() => pegang = true),
                  onHorizontalDragUpdate: (d) => setState(() => dx += d.delta.dx),
                  onHorizontalDragCancel: () => setState(() {
                    pegang = false;
                    dx = 0;
                  }),
                  onHorizontalDragEnd: (_) {
                    if (dx.abs() > 64) return _taruh(dx > 0 ? 1 : 0);
                    setState(() {
                      pegang = false;
                      dx = 0;
                    });
                  },
                  child: Goyang(
                    ke: ke,
                    child: AnimatedContainer(
                      key: ValueKey(n),
                      duration: pegang ? Duration.zero : gerak(context, 220),
                      transformAlignment: Alignment.center,
                      transform: Matrix4.translationValues(geser, geser.abs() * .12 + (lempar == null ? 0 : 90), 0)
                        ..rotateZ(geser * .05 * pi / 180)
                        ..multiply(Matrix4.diagonal3Values(lempar == null ? 1 : .4, lempar == null ? 1 : .4, 1)),
                      child: _kartu(gbr
                          ? Semantics(label: u[n].$1, child: Gb(u[n].$1, s: 112))
                          : Text(u[n].$1, key: const Key('langkah-tanya'), textDirection: ar ? TextDirection.rtl : null, textAlign: TextAlign.center, style: ar ? gayaAyatMain.copyWith(fontSize: 64, height: 1.5, color: Warna.tinta) : const TextStyle(fontSize: 20, height: 1.3, fontWeight: FontWeight.w800))),
                    ),
                  ),
                )),
              ]),
      ),
      const SizedBox(height: 22),
      Row(spacing: 14, children: [keranjang(0, '${x['a']}', const Color(0xFFC2571A)), keranjang(1, '${x['b']}', const Color(0xFF1F7A8C))]),
      if (ket case (final ok, final t)) _akibat(t, ok: ok),
    ]);
  }

  Widget _kartu(Widget isi, {bool redup = false}) => Container(
        width: 236,
        height: 156,
        padding: const EdgeInsets.all(14),
        alignment: Alignment.center,
        decoration: BoxDecoration(color: redup ? Warna.rel : Warna.kartu, borderRadius: BorderRadius.circular(26), border: Border.all(color: Warna.garisTipis, width: 2), boxShadow: redup ? null : const [BoxShadow(color: Color(0x33142A22), blurRadius: 12, offset: Offset(0, 5))]),
        child: FittedBox(fit: BoxFit.scaleDown, child: ConstrainedBox(constraints: const BoxConstraints(maxWidth: 200), child: isi)),
      );
}

// ---------- peraga lalu bertanya ----------
class _PeragaTanya extends StatefulWidget {
  const _PeragaTanya(this.p);
  final _Langkah p;

  @override
  State<_PeragaTanya> createState() => _PeragaTanyaState();
}

class _PeragaTanyaState extends State<_PeragaTanya> {
  late final d = [for (final y in widget.p.x['d'] as List) '$y'];
  int i = 0;
  bool pernah = false;
  Timer? _t;

  @override
  void initState() {
    super.initState();
    _putar();
  }

  @override
  void dispose() {
    _t?.cancel();
    super.dispose();
  }

  void _putar() {
    _t?.cancel();
    _t = Timer.periodic(const Duration(milliseconds: 1500), (t) {
      if (i >= d.length - 1) return t.cancel();
      SuaraKuis.bunyi('ketuk');
      setState(() {
        i++;
        if (i == d.length - 1) pernah = true;
      });
    });
  }

  @override
  Widget build(BuildContext context) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Container(padding: const EdgeInsets.all(12), decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(24)), child: Peraga(d[i], label: d[i])),
        const SizedBox(height: 10),
        Row(mainAxisAlignment: MainAxisAlignment.center, spacing: 8, children: [for (var k = 0; k < d.length; k++) Container(width: 12, height: 12, decoration: BoxDecoration(shape: BoxShape.circle, color: k <= i ? kuningTua : Warna.rel))]),
        const SizedBox(height: 14),
        if (pernah || widget.p.jadi) ...[
          _Soal(widget.p, _dariPilih(widget.p.x)),
          TextButton.icon(
            onPressed: () {
              setState(() => i = 0);
              _putar();
            },
            icon: const Icon(Icons.replay),
            label: const Text('Putar gerakannya lagi'),
            style: TextButton.styleFrom(minimumSize: const Size.fromHeight(48)),
          ),
        ] else
          const Text('Perhatikan gerakannya …', textAlign: TextAlign.center, style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: Warna.redup)),
      ]);
}

// ---------- simulasi ----------
Widget _minta(String t, {Widget? bawah}) => Container(
      width: double.infinity,
      margin: const EdgeInsets.only(bottom: 14),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(color: const Wl(0xFFFFF3CF), borderRadius: BorderRadius.circular(20)),
      child: Column(spacing: 8, children: [Text(t, key: const Key('langkah-tanya'), textAlign: TextAlign.center, style: const TextStyle(fontSize: 19, height: 1.3, fontWeight: FontWeight.w800)), if (bawah != null) bawah]),
    );
String _besar(String t) => t[0].toUpperCase() + t.substring(1);

class _Wudhu extends StatefulWidget {
  const _Wudhu(this.p);
  final _Langkah p;

  @override
  State<_Wudhu> createState() => _WudhuState();
}

class _WudhuState extends State<_Wudhu> {
  int n = 0, k = 0;
  String ket = '';

  void _ketuk(String id) {
    if (n >= urutWudhu.length || widget.p.jadi) return;
    final (kini, _, _) = urutWudhu[n];
    if (id != kini) {
      final ke = urutWudhu.indexWhere((y) => y.$1 == id), nama = urutWudhu[ke].$2;
      setState(() => ket = ke < n ? '${_besar(nama)} sudah selesai.' : 'Itu $nama, belum gilirannya.');
      widget.p.keliru();
      return;
    }
    SuaraKuis.bunyi('kata', k);
    SuaraKuis.getar();
    setState(() {
      ket = '';
      if (++k == 3) {
        k = 0;
        n++;
      }
    });
    if (k == 0) SuaraKuis.bunyi('daun');
    if (n == urutWudhu.length) widget.p.selesai('Wudhunya lengkap dan urut.');
  }

  @override
  Widget build(BuildContext context) {
    final b = n < urutWudhu.length && !widget.p.jadi ? urutWudhu[n] : null;
    return Column(children: [
      _minta(b == null ? 'Alhamdulillah, wudhunya selesai' : _besar(b.$2),
          bawah: b == null
              ? null
              : Row(mainAxisAlignment: MainAxisAlignment.center, spacing: 6, children: [
                  Container(padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4), decoration: BoxDecoration(color: b.$3 ? const Color(0xFF0E6B5D) : const Color(0xFF8A5A12), borderRadius: BorderRadius.circular(14)), child: Text(b.$3 ? 'Wajib' : 'Sunnah', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w800, color: Colors.white))),
                  const SizedBox(width: 6),
                  for (var i = 0; i < 3; i++) Icon(Icons.water_drop, size: 26, color: i < k ? const Color(0xFF35B4F0) : Warna.rel),
                ])),
      ConstrainedBox(constraints: const BoxConstraints(maxWidth: 360), child: TubuhWudhu(kini: b?.$1 ?? '', kena: k > 0 ? b?.$1 ?? '' : '', sudah: [for (final x in urutWudhu.take(widget.p.jadi ? 9 : n)) x.$1], ketuk: _ketuk)),
      if (ket.isNotEmpty) _akibat(ket),
    ]);
  }
}

class _Sujud extends StatefulWidget {
  const _Sujud(this.p);
  final _Langkah p;

  @override
  State<_Sujud> createState() => _SujudState();
}

class _SujudState extends State<_Sujud> {
  final dapat = <String>[];
  String salah = '', ket = '';

  void _ketuk(String id, bool ok, String nama) {
    if (widget.p.jadi || dapat.contains(id)) return;
    if (!ok) {
      setState(() {
        salah = id;
        ket = '$nama tidak termasuk tujuh anggota sujud.';
      });
      widget.p.keliru();
      return;
    }
    SuaraKuis.bunyi('kata', dapat.length);
    SuaraKuis.getar();
    setState(() {
      salah = '';
      dapat.add(id);
      ket = dapat.length < 7 ? '$nama.' : '';
    });
    if (dapat.length == 7) widget.p.selesai('Tujuh anggota sujud: dahi, dua telapak tangan, dua lutut, dan jari-jari dua kaki.');
  }

  @override
  Widget build(BuildContext context) => Column(children: [
        _minta(widget.p.jadi ? 'Tujuh anggota sujud lengkap' : 'Bagian mana yang menempel ketika sujud?', bawah: Text('${widget.p.jadi ? 7 : dapat.length} dari 7', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700))),
        ConstrainedBox(constraints: const BoxConstraints(maxWidth: 360), child: TubuhSujud(dapat: widget.p.jadi ? titikSujud.keys.toList() : dapat, salah: salah, ketuk: _ketuk)),
        if (ket.isNotEmpty && !widget.p.jadi) _akibat(ket, ok: salah.isEmpty),
      ]);
}

// matahari digeser; batas waktu menurut letak matahari dan bayangan (terbit 100, istiwa 450, bayangan sepanjang benda 625, terbenam 800)
const waktuMatahari = <(String, int, int, String)>[
  ('Shubuh', 0, 100, 'Shubuh mulai ketika fajar shadiq terbit sampai matahari terbit.'),
  ('', 100, 456, ''),
  ('Zhuhur', 456, 625, 'Zhuhur mulai ketika matahari tergelincir ke barat.'),
  ('Ashar', 625, 800, 'Ashar mulai ketika bayangan benda lebih panjang dari bendanya, sampai matahari terbenam.'),
  ('Maghrib', 800, 880, 'Maghrib mulai ketika matahari terbenam sampai mega merah hilang.'),
  ('Isya', 880, 1001, 'Isya mulai ketika mega merah hilang sampai fajar shadiq.'),
];
const _tanyaWaktu = ['Zhuhur', 'Ashar', 'Maghrib', 'Isya', 'Shubuh'];

class _Matahari extends StatefulWidget {
  const _Matahari(this.p);
  final _Langkah p;

  @override
  State<_Matahari> createState() => _MatahariState();
}

class _MatahariState extends State<_Matahari> {
  double p = 250;
  int n = 0;
  (bool, String)? ket;

  String get kabar => p < 100
      ? 'Cahaya fajar membentang di ufuk timur'
      : p < 430
          ? 'Matahari naik di sebelah timur'
          : p < 456
              ? 'Matahari tepat di atas kepala'
              : p < 625
                  ? 'Matahari condong ke barat, bayangan masih pendek'
                  : p < 800
                      ? 'Bayangan lebih panjang dari tongkatnya'
                      : p < 880
                          ? 'Matahari terbenam, langit kemerahan'
                          : 'Langit gelap, mega merah sudah hilang';

  void _jawab() {
    final (nama, _, _, jelas) = waktuMatahari.firstWhere((x) => p >= x.$2 && p < x.$3);
    if (nama != _tanyaWaktu[n]) {
      setState(() => ket = (false, nama.isEmpty ? 'Matahari sedang naik, belum masuk waktu sholat fardhu berikutnya. Geser lagi.' : 'Ini waktu $nama. $jelas Geser lagi.'));
      widget.p.keliru();
      return;
    }
    SuaraKuis.bunyi('benar', n + 1);
    SuaraKuis.getar();
    setState(() {
      n++;
      ket = (true, jelas);
    });
    if (n == _tanyaWaktu.length) widget.p.selesai('Kelima waktunya sudah kamu temukan.');
  }

  @override
  Widget build(BuildContext context) {
    final jalan = n < _tanyaWaktu.length && !widget.p.jadi;
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      _minta(jalan ? 'Cari waktu ${_tanyaWaktu[n]}' : 'Lima waktu sudah ditemukan', bawah: jalan ? Text('${n + 1} dari 5', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)) : null),
      ClipRRect(borderRadius: BorderRadius.circular(24), child: AspectRatio(aspectRatio: 360 / 230, child: Semantics(image: true, label: kabar, child: CustomPaint(painter: _LangitMatahari(p))))),
      const SizedBox(height: 8),
      Text(kabar, textAlign: TextAlign.center, style: const TextStyle(fontSize: 16, height: 1.35, fontWeight: FontWeight.w600)),
      TanpaGeserKembali(child: Slider(key: const Key('matahari'), min: 0, max: 1000, value: p, onChanged: (v) => setState(() => p = v), label: kabar, activeColor: kuningTua)),
      if (jalan) TombolKuis('Ini waktu ${_tanyaWaktu[n]}', key: const Key('matahari-jawab'), ketuk: _jawab),
      if (ket case (final ok, final t)) _akibat(t, ok: ok),
    ]);
  }
}

class _LangitMatahari extends CustomPainter {
  const _LangitMatahari(this.p);
  final double p;
  static const _l = <(double, Color, Color)>[
    (0, Color.fromARGB(255, 38, 52, 104), Color.fromARGB(255, 240, 170, 120)), (100, Color.fromARGB(255, 120, 170, 215), Color.fromARGB(255, 255, 205, 140)), (230, Color.fromARGB(255, 120, 200, 236), Color.fromARGB(255, 205, 238, 248)),
    (640, Color.fromARGB(255, 120, 200, 236), Color.fromARGB(255, 215, 238, 240)), (770, Color.fromARGB(255, 110, 130, 190), Color.fromARGB(255, 250, 170, 90)), (810, Color.fromARGB(255, 70, 60, 120), Color.fromARGB(255, 225, 95, 75)),
    (880, Color.fromARGB(255, 32, 40, 86), Color.fromARGB(255, 70, 60, 110)), (1000, Color.fromARGB(255, 16, 24, 58), Color.fromARGB(255, 30, 42, 84)),
  ];

  @override
  void paint(Canvas c, Size z) {
    c.scale(z.width / 360);
    final i = max(1, _l.indexWhere((x) => x.$1 >= p)), a = _l[i - 1], b = _l[i], f = ((p - a.$1) / (b.$1 - a.$1)).clamp(0.0, 1.0);
    const kotak = Rect.fromLTWH(0, 0, 360, 230);
    c.drawRect(kotak, Paint()..shader = LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color.lerp(a.$2, b.$2, f)!, Color.lerp(a.$3, b.$3, f)!]).createShader(kotak));
    final malam = p > 860 ? min(1.0, (p - 860) / 60) : p < 60 ? (60 - p) / 60 : 0.0;
    for (final (x, y) in const [(40.0, 30.0), (96.0, 60.0), (150.0, 24.0), (214.0, 52.0), (272.0, 26.0), (320.0, 66.0), (180.0, 92.0), (60.0, 100.0)]) {
      c.drawCircle(Offset(x, y), 2, Paint()..color = const Color(0xFFFFE9A8).withValues(alpha: malam));
    }
    final th = (p - 100) / 700 * pi, x = 180 - 150 * cos(th), y = 176 - 140 * sin(th);
    c.drawArc(const Rect.fromLTRB(30, 36, 330, 316), pi, pi, false, Paint()..style = PaintingStyle.stroke..strokeWidth = 2..color = const Color(0x73FFFFFF));
    if (p > 60 && p < 840) {
      c.drawCircle(Offset(x, y), 25, Paint()..color = const Color(0x66FFE08A));
      c.drawCircle(Offset(x, y), 17, Paint()..color = const Color(0xFFFFC531));
    }
    c.drawRect(const Rect.fromLTWH(0, 176, 360, 54), Paint()..color = p < 90 || p > 830 ? const Color(0xFF3F5B45) : const Color(0xFF8CBF72));
    if (p > 100 && p < 800) {
      final t = tan(th), bay = t == 0 ? 0.0 : (44 / t).clamp(-170.0, 170.0);
      c.drawLine(const Offset(180, 198), Offset(180 + bay, 204), Paint()..strokeWidth = 8..strokeCap = StrokeCap.round..color = const Color(0x9923402A));
    }
    c.drawLine(const Offset(180, 199), const Offset(180, 155), Paint()..strokeWidth = 7..strokeCap = StrokeCap.round..color = const Color(0xFF7A4A26));
    for (final (t, kiri) in const [('Timur', true), ('Barat', false)]) {
      final tp = TextPainter(text: TextSpan(text: t, style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: Colors.white)), textDirection: TextDirection.ltr)..layout();
      tp.paint(c, Offset(kiri ? 12 : 348 - tp.width, 208));
    }
  }

  @override
  bool shouldRepaint(_LangitMatahari o) => o.p != p;
}

// ---------- tirukan qari dan tindakan nyata ----------
class _Tiru extends StatelessWidget {
  const _Tiru(this.x);
  final Map x;

  @override
  Widget build(BuildContext context) {
    final s = (x['s'] as num).toInt(), a = (x['a'] as num).toInt(), l = IsiKuis.pendek[s];
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(24)),
      child: Column(children: [
        Text(l == null || a > l.length ? '' : l[a - 1], textDirection: TextDirection.rtl, textAlign: TextAlign.center, style: gayaAyatMain.copyWith(fontSize: 30)),
        LatihRekam(s: s, a: a, w: Tema.gelap ? WarnaQuran.malam : WarnaQuran.terang),
      ]),
    );
  }
}

class _Tindak extends StatelessWidget {
  const _Tindak(this.x);
  final Map x;

  @override
  Widget build(BuildContext context) {
    final b = x['b'] as List?;
    return Container(
      padding: const EdgeInsets.all(22),
      decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(26)),
      child: Column(children: [
        const CircleAvatar(radius: 38, backgroundColor: Color(0xFFFFE08A), child: Icon(Icons.check_rounded, size: 50, color: Color(0xFF4A3408))),
        const SizedBox(height: 14),
        const Text('Sekarang di dunia nyata', textAlign: TextAlign.center, style: _gayaTanya),
        const SizedBox(height: 8),
        Text('${x['t']}', textAlign: TextAlign.center, style: const TextStyle(fontSize: 18, height: 1.55)),
        if (b != null) TextButton(onPressed: () => bukaPelajaran(context, ('${(b[1] as List)[0]}', Map<String, Object>.from((b[1] as List)[1] as Map))), style: TextButton.styleFrom(minimumSize: const Size(0, 52)), child: Text('${b[0]}')),
      ]),
    );
  }
}

// ================= HASIL =================
class _Hasil extends StatelessWidget {
  const _Hasil({required this.m, required this.h, required this.ulang});
  final Lakon m;
  final _HasilLangkah h;
  final VoidCallback ulang;

  Lakon? get _lain {
    final l = Petualang.daftar(m.j), i = l.indexOf(m);
    if (m.j == 'peta') return i + 1 < l.length ? l[i + 1] : Petualang.perhentian;
    return l.where((x) => x.bintang == 0).firstOrNull ?? l[(i + 1) % l.length];
  }

  @override
  Widget build(BuildContext context) {
    final tg = Petualang.sesudah(m.j, m.id), lain = _lain;
    final gaya = TextButton.styleFrom(minimumSize: const Size.fromHeight(52));
    void ke(Widget w) {
      SuaraKuis.bunyi('pilih');
      Navigator.of(context).pushReplacement(MaterialPageRoute<void>(builder: (_) => w));
    }

    return Stack(children: [
      RangkaKuis(
        judul: m.n,
        warna: Color(m.w),
        kunciIsi: const Key('langkah-hasil'),
        atas: Column(children: [
          Gb(m.gb, s: 84),
          RayakanKuis(h.b, naik: h.naik.isNotEmpty),
          const SizedBox(height: 6),
          Text(h.b == 3 ? 'Tanpa keliru, MasyaAllah' : 'Alhamdulillah, selesai', textAlign: TextAlign.center, style: const TextStyle(fontSize: 25, height: 1.2, fontWeight: FontWeight.w800)),
          const SizedBox(height: 4),
          Text(m.j == 'peta' ? '${Petualang.selesaiPeta} dari ${Petualang.peta.length} perhentian sudah kamu lewati.' : h.b == 3 ? 'Kamu sudah menguasainya.' : 'Ulangi kapan saja untuk tiga bintang.', textAlign: TextAlign.center, style: const TextStyle(fontSize: 15.5)),
          const SizedBox(height: 8),
          Row(mainAxisAlignment: MainAxisAlignment.center, children: [AngkaNaik(h.poin, awal: '+', gaya: const TextStyle(fontSize: 24, fontWeight: FontWeight.w900, color: kuningKuis)), const Text(' poin', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700))]),
        ]),
        isi: [
          if (h.naik.isNotEmpty) kabarNaik('Naik pangkat: ', h.naik),
          if (h.misi) kabarNaik('Guci madu penuh: ', '+$hadiahMisi poin'),
          if (tg != null) ...[
            TombolKuis('Anak tangga ${tg.no}: ${tg.nama}', key: const Key('langkah-tangga'), ikon: Icons.stairs, ketuk: () => ke(tg.j == 'kuis' ? LayarMainKuis(t: tg.id, l: tg.l) : LayarLangkah(j: tg.j, id: tg.id))),
            const SizedBox(height: 6),
          ],
          if (lain != null && !(tg != null && tg.j == lain.j && tg.id == lain.id))
            tg == null
                ? TombolKuis('${m.j == 'peta' ? 'Perhentian berikutnya' : 'Berikutnya'}: ${lain.n}', key: const Key('langkah-lain'), ketuk: () => ke(LayarLangkah(j: m.j, id: lain.id)))
                : TextButton(onPressed: () => ke(LayarLangkah(j: m.j, id: lain.id)), style: gaya, child: Text('${m.j == 'peta' ? 'Perhentian berikutnya' : 'Berikutnya'}: ${lain.n}', textAlign: TextAlign.center)),
          TextButton(onPressed: () => SharePlus.instance.share(ShareParams(text: 'Aku baru menyelesaikan "${m.n}" di Games Islami MuawanahQu. Coba kamu juga: https://login.muawanahqu.com')), style: gaya, child: const Text('Ajak teman mencoba')),
          TextButton(key: const Key('langkah-ulang'), onPressed: ulang, style: gaya, child: const Text('Ulangi')),
          const BarisJuaraKuis(),
          if (m.tk.isNotEmpty) Terkait(id: m.tk, maks: 2),
          if (!m.umum && m.s.isNotEmpty) ...[
            const Padding(padding: EdgeInsets.fromLTRB(2, 22, 2, 10), child: Text('Pelajari dari sumbernya', style: TextStyle(fontSize: 18.5, fontWeight: FontWeight.w800))),
            for (final x in m.s)
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Material(
                  color: Warna.kartu,
                  borderRadius: BorderRadius.circular(18),
                  child: InkWell(
                    borderRadius: BorderRadius.circular(18),
                    onTap: () => bukaPelajaran(context, x.buka),
                    child: Padding(padding: const EdgeInsets.fromLTRB(16, 14, 10, 14), child: Row(children: [Expanded(child: Text(x.t, style: const TextStyle(fontSize: 15.5, height: 1.4, fontWeight: FontWeight.w600))), const Icon(Icons.chevron_right, color: Warna.redup)])),
                  ),
                ),
              ),
            const Text(pengingatSingkat, style: TextStyle(fontSize: 13, height: 1.5, color: Warna.redup)),
          ],
        ],
      ),
      if (h.b == 3) const Positioned.fill(child: Kelopak()),
    ]);
  }
}
