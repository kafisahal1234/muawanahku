// Permainan berpikir (src/gi_pikir.js dan kuis_balita.js): Siapa aku, Cuaca hati, Susun kata, Tebak kata, Warung, Sudoku gambar, Cermin, Pandu lebah,
// Ikuti bunyi, Dapur warna, Terapung atau tenggelam, Cari bayangan, Cari yang beda, Lanjutkan pola, dan Ayo berhitung.
import 'dart:async';
import 'dart:math';

import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';

import 'adegan.dart';
import 'alat_layar.dart';
import 'bagian_kuis.dart';
import 'gi.dart';
import 'layar_gi.dart';
import 'layar_permainan.dart' show Goyang;
import 'suara_kuis.dart';
import 'tema.dart';

final Map<String, JenisGi> pikirGi = {
  'siapa': JenisGi<QSiapa>(buatSiapa, (b, q) => _Siapa(b, q), ucap: (q) => q.x.t),
  'hati': JenisGi<QHati>(buatHati, (b, q) => _Hati(b, q), tanya: (_) => 'Bagaimana cuaca hatinya?', ucap: (q) => [q.x.t, 'Bagaimana cuaca hatinya?']),
  'kata': JenisGi<QKata>((k, d, m, l) => buatKata(k, d), (b, q) => _Kata(b, q)),
  'tebakkata': JenisGi<(String, String)>((k, d, m, l) => buatTebakKata(d, m, l), (b, q) => _TebakKata(b, q)),
  'warung': JenisGi<QWarung>((k, d, m, l) => buatWarung(k, d), (b, q) => _Warung(b, q), tanya: (q) => q.kembali ? 'Berapa kembaliannya?' : 'Bayar dengan uang yang pas!', ucap: (_) => const ['Bayar dengan uang yang pas!']),
  'sudoku': JenisGi<QSudoku>((k, d, m, l) => buatSudoku(k, d), (b, q) => _Sudoku(b, q)),
  'cermin': JenisGi<QCermin>((k, d, m, l) => buatCermin(k, d), (b, q) => _Cermin(b, q)),
  'lebah': JenisGi<QLebah>((k, d, m, l) => buatLebah(k, d), (b, q) => _PanduLebah(b, q)),
  'irama': JenisGi<QIrama>((k, d, m, l) => buatIrama(k, d), (b, q) => _Irama(b, q)),
  'campurwarna': JenisGi<QCampur>((k, d, m, l) => buatCampur(k, d), (b, q) => _Dapur(b, q), tanya: (q) => kalimatCampur(q.x)),
  'apung': JenisGi<({String gb, String n, bool apung, String j})>((k, d, m, l) => buatApung(k, d), (b, q) => _Apung(b, q), tanya: (_) => 'Terapung atau tenggelam?', ucap: (q) => ['${q.n}!', 'Terapung atau tenggelam?']),
  'bayang': JenisGi<QBayang>((k, d, m, l) => buatBayang(k, d), (b, q) => _Bayang(b, q)),
  'beda': JenisGi<QBeda>((k, d, m, l) => buatBeda(k, d), (b, q) => _Beda(b, q)),
  'pola': JenisGi<QPola>((k, d, m, l) => buatPola(k, d), (b, q) => _Pola(b, q)),
  'hitung': JenisGi<QHitung>((k, d, m, l) => buatHitung(k, d), (b, q) => _Hitung(b, q), tanya: (q) => 'Ada berapa ${q.nama}?'),
};

Widget _gambarPilihan(BabakGi b, List<String> op, String betul, VoidCallback benar) => jajarGi(kolom: op.length > 4 ? 3 : 2, [
      for (final a in op)
        PilihGi(key: Key(a == betul ? 'gi-benar' : 'gi-$a'), label: a, tinggi: 118, nada: b.nada(a == betul, a), ketuk: b.ok ? null : () => a == betul ? benar() : b.coba(a), child: Gb(a, s: 84)),
    ]);

class _Siapa extends StatelessWidget {
  const _Siapa(this.b, this.q);
  final BabakGi b;
  final QSiapa q;

  @override
  Widget build(BuildContext context) => Column(children: [
        SizedBox(height: 176, child: Center(child: BayangGb(q.x.gb, buka: b.ok))),
        ketGi(q.x.t.join(' ')),
        _gambarPilihan(b, q.op, q.x.gb, () => b.benar(['${besarkan(q.x.n)}!'], 2300)),
      ]);
}

class _Bayang extends StatelessWidget {
  const _Bayang(this.b, this.q);
  final BabakGi b;
  final QBayang q;

  @override
  Widget build(BuildContext context) => Column(children: [SizedBox(height: 190, child: Center(child: BayangGb(q.a, buka: b.ok))), _gambarPilihan(b, q.op, q.a, b.benar)]);
}

class _Beda extends StatelessWidget {
  const _Beda(this.b, this.q);
  final BabakGi b;
  final QBeda q;

  @override
  Widget build(BuildContext context) {
    final n = q.l.length, kolom = n <= 4 ? 2 : n <= 9 ? 3 : 4;
    return jajarGi(kolom: kolom, jarak: 10, [
      for (final (i, g) in q.l.indexed) PilihGi(key: Key(i == q.k ? 'gi-benar' : 'gi-$i'), label: 'Gambar ${i + 1}', tinggi: kolom == 2 ? 132 : kolom == 3 ? 104 : 80, nada: b.nada(i == q.k, i), ketuk: b.ok ? null : () => i == q.k ? b.benar() : b.coba(i), child: Gb(g, s: kolom == 2 ? 96 : kolom == 3 ? 70 : 52)),
    ]);
  }
}

class _Pola extends StatelessWidget {
  const _Pola(this.b, this.q);
  final BabakGi b;
  final QPola q;

  @override
  Widget build(BuildContext context) => Column(children: [
        Container(
          margin: const EdgeInsets.only(bottom: 20),
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 22),
          decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(26)),
          child: FittedBox(
            child: Row(spacing: 10, children: [
              for (final (bt, w) in q.p) Bangun(bt, w, s: 52),
              if (b.ok) Bangun(q.isi[q.jw].$1, q.isi[q.jw].$2, s: 60) else Container(width: 56, height: 56, alignment: Alignment.center, decoration: BoxDecoration(color: const Wl(0xFFFFF3CF), borderRadius: BorderRadius.circular(16), border: Border.all(color: kuningTua, width: 3)), child: const Text('?', style: TextStyle(fontSize: 28, fontWeight: FontWeight.w900))),
            ]),
          ),
        ),
        jajarGi(kolom: 3, [for (final x in q.op) PilihGi(key: Key(x == q.jw ? 'gi-benar' : 'gi-$x'), label: '${q.isi[x].$1} ${q.isi[x].$2}', tinggi: 104, nada: b.nada(x == q.jw, x), ketuk: b.ok ? null : () => x == q.jw ? b.benar() : b.coba(x), child: Bangun(q.isi[x].$1, q.isi[x].$2, s: 60))]),
      ]);
}

/// Menghitung sambil menyentuh gambarnya satu per satu.
class _Hitung extends StatefulWidget {
  const _Hitung(this.b, this.q);
  final BabakGi b;
  final QHitung q;

  @override
  State<_Hitung> createState() => _HitungState();
}

class _HitungState extends State<_Hitung> {
  final hit = <int>[];

  @override
  Widget build(BuildContext context) {
    final b = widget.b, q = widget.q, s = q.n <= 4 ? 92.0 : q.n <= 6 ? 78.0 : 64.0;
    return Column(children: [
      Container(
        width: double.infinity,
        margin: const EdgeInsets.only(bottom: 20),
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(26)),
        child: Wrap(alignment: WrapAlignment.center, spacing: 10, runSpacing: 10, children: [
          for (var i = 0; i < q.n; i++)
            Semantics(
              button: true,
              label: '${q.nama} ke-${i + 1}',
              child: GestureDetector(
                onTap: hit.contains(i) || b.ok
                    ? null
                    : () {
                        setState(() => hit.add(i));
                        SuaraKuis.bunyi('ketuk');
                        SuaraKuis.bicara(angkaGi[hit.length - 1]);
                      },
                child: AnimatedScale(
                  duration: gerak(context, 180),
                  scale: hit.contains(i) ? 1.08 : 1,
                  child: Stack(clipBehavior: Clip.none, children: [Gb(q.gb, s: s), if (hit.contains(i)) Positioned(right: -4, top: -4, child: CircleAvatar(radius: 14, backgroundColor: benarKuis, child: Text('${hit.indexOf(i) + 1}', style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w900, color: Colors.white))))]),
                ),
              ),
            ),
        ]),
      ),
      jajarGi(kolom: 3, [for (final n in q.op) PilihGi(key: Key(n == q.n ? 'gi-benar' : 'gi-$n'), label: '$n', tinggi: 92, nada: b.nada(n == q.n, n), ketuk: b.ok ? null : () => n == q.n ? b.benar([angkaGi[n - 1]], 1900) : b.coba(n), child: Text('$n', style: const TextStyle(fontSize: 40, fontWeight: FontWeight.w900)))]),
    ]);
  }
}

// ---------- cuaca hati ----------
String _awan(String w, int y) => '<path transform="translate(18 $y)" d="M12 38a15 15 0 0 1 1-30 21 21 0 0 1 40-3 17 17 0 0 1 10 33z" fill="$w"/>';
String svgCuaca(String c) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${switch (c) {
      'cerah' => '${[for (var i = 0; i < 8; i++) '<rect x="47" y="6" width="6" height="16" rx="3" fill="#F6B92C" transform="rotate(${i * 45} 50 50)"/>'].join()}<circle cx="50" cy="50" r="23" fill="#FFCF4A"/><path d="M41 53q9 9 18 0" stroke="#8A5A05" stroke-width="3.5" fill="none" stroke-linecap="round"/><circle cx="42" cy="45" r="2.8" fill="#8A5A05"/><circle cx="58" cy="45" r="2.8" fill="#8A5A05"/>',
      'hujan' => '${_awan('#A9BCCB', 14)}${[for (final x in const [30, 48, 66]) '<path d="M$x 62q-7 10 0 14 7-4 0-14z" fill="#3C8FD0"/>'].join()}',
      'petir' => '${_awan('#5E5A74', 10)}<path d="M54 46L36 70h13l-6 22 24-30H53l8-16z" fill="#FFC83D"/>',
      'gelap' => '<circle cx="50" cy="50" r="40" fill="#28335C"/><path d="M62 24a28 28 0 1 0 14 40 24 24 0 0 1-14-40z" fill="#F4DE9B"/><circle cx="70" cy="34" r="2.5" fill="#fff"/><circle cx="30" cy="26" r="2" fill="#fff"/>',
      'angin' => [for (final (y, p) in const [(30, 60), (48, 74), (66, 52)]) '<path d="M12 ${y}H${p}q14 0 14-10t-12-9" fill="none" stroke="#5E93B0" stroke-width="6" stroke-linecap="round"/>'].join(),
      _ => '${[for (final (i, w) in const ['#E5493B', '#F59A2F', '#F8D24A', '#3FA85A', '#2F7FC1', '#7E56B5'].indexed) '<path d="M${10 + i * 5} 70a${40 - i * 5} ${40 - i * 5} 0 0 1 ${80 - i * 10} 0" fill="none" stroke="$w" stroke-width="5.2"/>'].join()}<ellipse cx="15" cy="74" rx="14" ry="9" fill="#E6EEF3"/><ellipse cx="85" cy="74" rx="14" ry="9" fill="#E6EEF3"/>',
    }}</svg>';

class _Hati extends StatefulWidget {
  const _Hati(this.b, this.q);
  final BabakGi b;
  final QHati q;

  @override
  State<_Hati> createState() => _HatiState();
}

class _HatiState extends State<_Hati> {
  bool tahu = false, ucap = false;
  Timer? _a, _z;
  static const _pose = {'cerah': 'senang', 'pelangi': 'senang', 'petir': 'marah', 'gelap': 'kaget'};

  @override
  void initState() {
    super.initState();
    _a = Timer(const Duration(milliseconds: 700), () => setState(() => ucap = true));
    _z = Timer(Duration(milliseconds: 1300 + widget.q.x.t.length * 62), () => setState(() => ucap = false));
  }

  @override
  void dispose() {
    _a?.cancel();
    _z?.cancel();
    super.dispose();
  }

  void _cuaca(String c) {
    final x = widget.q.x, m = widget.b.m;
    if (tahu) return;
    if (c != x.c) return widget.b.coba(c);
    SuaraKuis.bunyi('kata', 3);
    SuaraKuis.getar();
    setState(() => tahu = true);
    SuaraKuis.urut(['${Gi.cuaca[c]}.', 'Apa yang sebaiknya kita lakukan?', if (m == 'balita' || m == 'anak') ...widget.q.b]);
  }

  @override
  Widget build(BuildContext context) {
    final b = widget.b, q = widget.q, x = q.x;
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      Adegan({
        'l': x.l,
        'i': [
          ['o', x.o, 178, {'pose': _pose[x.c] ?? 'sedih', 's': 1.25}]
        ]
      }, aktif: ucap ? x.o : ''),
      ketGi(x.t),
      if (!tahu)
        jajarGi(kolom: q.c.length > 4 ? 3 : 2, [
          for (final c in q.c) PilihGi(key: Key(c == x.c ? 'gi-cuaca' : 'gi-$c'), label: Gi.cuaca[c]!, tinggi: 116, nada: b.salah.contains(c) ? 'salah' : '', ketuk: () => _cuaca(c), child: Column(mainAxisSize: MainAxisSize.min, children: [SvgPicture.string(svgCuaca(c), width: 66, height: 66, excludeFromSemantics: true), Text(Gi.cuaca[c]!, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800))])),
        ])
      else ...[
        Row(mainAxisAlignment: MainAxisAlignment.center, spacing: 8, children: [SvgPicture.string(svgCuaca(x.c), width: 44, height: 44, excludeFromSemantics: true), Text(Gi.cuaca[x.c]!, style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w800))]),
        const SizedBox(height: 12),
        for (final t in q.b)
          Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: OpsiJawab(key: Key(t == x.b.first ? 'gi-benar' : 'gi-$t'), tanda: true, nada: b.nada(t == x.b.first, t), ketuk: b.ok ? null : () => t == x.b.first ? b.benar([x.j], 5200) : b.coba(t), child: SizedBox(width: double.infinity, child: Text(t, style: const TextStyle(fontSize: 17, height: 1.35, fontWeight: FontWeight.w600)))),
          ),
        if (b.ok) ketGi(x.j),
      ],
    ]);
  }
}

// ---------- susun kata ----------
class _Kata extends StatefulWidget {
  const _Kata(this.b, this.q);
  final BabakGi b;
  final QKata q;

  @override
  State<_Kata> createState() => _KataState();
}

class _KataState extends State<_Kata> {
  final pakai = <int>[];

  void _ketuk(int i) {
    final b = widget.b, q = widget.q;
    if (b.ok || pakai.contains(i)) return;
    if (q.h[i] != q.kata[pakai.length]) return b.coba((i, pakai.length));
    setState(() => pakai.add(i));
    SuaraKuis.bunyi('kata', pakai.length);
    SuaraKuis.getar();
    if (pakai.length == q.kata.length) b.benar(['${besarkan(q.kata.toLowerCase())}!'], 2100);
  }

  @override
  Widget build(BuildContext context) {
    final b = widget.b, q = widget.q;
    return Column(children: [
      SizedBox(height: 146, child: Center(child: AnimatedScale(duration: gerak(context, 420), curve: Curves.elasticOut, scale: b.ok ? 1.12 : 1, child: Gb(q.gb, s: 124)))),
      const SizedBox(height: 12),
      FittedBox(
        fit: BoxFit.scaleDown,
        child: Row(spacing: 8, children: [
          for (var i = 0; i < q.kata.length; i++)
            AnimatedContainer(
              duration: gerak(context, 180),
              width: 48,
              height: 58,
              alignment: Alignment.center,
              decoration: BoxDecoration(color: b.ok ? const Wl(0xFFDDF5E6) : i < pakai.length ? Warna.kartu : Warna.rel, borderRadius: BorderRadius.circular(14), border: Border.all(color: i == pakai.length ? kuningTua : Warna.garisTipis, width: i == pakai.length ? 3 : 1)),
              child: Text(i < pakai.length ? q.kata[i] : '', style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w900)),
            ),
        ]),
      ),
      const SizedBox(height: 22),
      Wrap(alignment: WrapAlignment.center, spacing: 10, runSpacing: 12, children: [
        for (final (i, h) in q.h.indexed)
          AnimatedOpacity(
            duration: gerak(context, 160),
            opacity: pakai.contains(i) ? .2 : 1,
            child: SizedBox(width: 62, child: PilihGi(key: Key('huruf-$i'), label: h, tinggi: 62, nada: b.salah.contains((i, pakai.length)) ? 'salah' : '', ketuk: () => _ketuk(i), child: Text(h, style: const TextStyle(fontSize: 27, fontWeight: FontWeight.w900)))),
          ),
      ]),
    ]);
  }
}

// ---------- tebak kata ----------
class _TebakKata extends StatefulWidget {
  const _TebakKata(this.b, this.q);
  final BabakGi b;
  final (String, String) q;

  @override
  State<_TebakKata> createState() => _TebakKataState();
}

class _TebakKataState extends State<_TebakKata> {
  final l = <String>[];
  String t = '';
  bool habis = false;
  static const _nilai = [Color(0xFF7C8781), Color(0xFFC98A12), Color(0xFF1F9A5F)];

  void _kirim() {
    final kata = widget.q.$1;
    if (widget.b.ok || habis) return;
    if (t.length < kata.length) return unawaited(SuaraKuis.bunyi('salah'));
    final x = t;
    setState(() {
      l.add(x);
      t = '';
      if (x != kata && l.length >= 6) habis = true;
    });
    x == kata ? widget.b.benar(const [], 2600) : widget.b.coba('k${l.length}');
  }

  @override
  Widget build(BuildContext context) {
    final (kata, petunjuk) = widget.q;
    final warna = <String, int>{};
    for (final x in l) {
      for (final (i, v) in nilaiKata(x, kata).indexed) {
        warna[x[i]] = max(warna[x[i]] ?? 0, v);
      }
    }
    Widget tombol(Widget isi, VoidCallback f, {Color? w, int lebar = 1, Key? key, String? label}) => Expanded(
          flex: lebar,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 2, vertical: 3),
            child: Semantics(
              label: label,
              button: true,
              child: Material(color: w ?? Warna.kartu, borderRadius: BorderRadius.circular(9), child: InkWell(key: key, borderRadius: BorderRadius.circular(9), onTap: f, child: SizedBox(height: 50, child: Center(child: isi)))),
            ),
          ),
        );
    return Column(children: [
      ketGi('Petunjuk: $petunjuk'),
      for (var i = 0; i < 6; i++)
        Padding(
          padding: const EdgeInsets.only(bottom: 6),
          child: ConstrainedBox(
            constraints: BoxConstraints(maxWidth: kata.length * 56),
            child: Row(spacing: 6, children: [
              for (var j = 0; j < kata.length; j++)
                () {
                  final x = i < l.length ? l[i] : i == l.length ? t : '', v = i < l.length ? nilaiKata(l[i], kata)[j] : -1;
                  return Expanded(
                    child: AspectRatio(
                      aspectRatio: 1,
                      child: AnimatedContainer(
                        duration: gerak(context, 160 + j * 90),
                        alignment: Alignment.center,
                        decoration: BoxDecoration(color: v < 0 ? Warna.kartu : _nilai[v], borderRadius: BorderRadius.circular(10), border: Border.all(color: v < 0 && j < x.length ? kuningTua : Warna.garisTipis, width: 2)),
                        child: FittedBox(child: Text(j < x.length ? x[j] : '', style: TextStyle(fontSize: 26, fontWeight: FontWeight.w900, color: v < 0 ? Warna.tinta : Colors.white))),
                      ),
                    ),
                  );
                }(),
            ]),
          ),
        ),
      const SizedBox(height: 8),
      if (habis) ...[
        ketGi('Jawabannya $kata', key: const Key('gi-jawaban')),
        TombolKuis('Lanjut', key: const Key('gi-lanjut'), ketuk: () => widget.b.benar(const [], 300)),
      ] else ...[
        for (final (i, br) in const ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'].indexed)
          Row(children: [
            if (i == 1) const Spacer(),
            if (i == 2) tombol(const Icon(Icons.check, size: 24, color: Colors.white), _kirim, w: Warna.hijau, lebar: 3, key: const Key('tebak-kirim'), label: 'Kirim jawaban'),
            for (final h in br.split(''))
              tombol(FittedBox(child: Text(h, style: TextStyle(fontSize: 19, fontWeight: FontWeight.w800, color: warna[h] == null ? Warna.tinta : Colors.white))), () {
                if (widget.b.ok || t.length >= kata.length) return;
                SuaraKuis.bunyi('ketuk');
                setState(() => t += h);
              }, w: warna[h] == null ? null : _nilai[warna[h]!], lebar: 2, key: Key('tebak-$h')),
            if (i == 1) const Spacer(),
            if (i == 2)
              tombol(const Icon(Icons.backspace_outlined, size: 21), () {
                SuaraKuis.bunyi('batal');
                if (t.isNotEmpty) setState(() => t = t.substring(0, t.length - 1));
              }, lebar: 3, key: const Key('tebak-hapus'), label: 'Hapus huruf'),
          ]),
        const SizedBox(height: 10),
        Wrap(alignment: WrapAlignment.center, spacing: 14, children: [
          for (final (n, x) in const [(2, 'tepat'), (1, 'ada, beda tempat'), (0, 'tidak ada')]) Row(mainAxisSize: MainAxisSize.min, spacing: 5, children: [Container(width: 15, height: 15, decoration: BoxDecoration(color: _nilai[n], borderRadius: BorderRadius.circular(4))), Text(x, style: const TextStyle(fontSize: 14))]),
        ]),
      ],
    ]);
  }
}

// ---------- warung ----------
const _warnaUang = {500: Color(0xFFB8A06A), 1000: Color(0xFF7C8F5A), 2000: Color(0xFF8B8F98), 5000: Color(0xFFB9813A), 10000: Color(0xFF7A5BA8), 20000: Color(0xFF3F8A5C)};
String _rp(int n) => 'Rp${ribuan(n)}';

class _Warung extends StatefulWidget {
  const _Warung(this.b, this.q);
  final BabakGi b;
  final QWarung q;

  @override
  State<_Warung> createState() => _WarungState();
}

class _WarungState extends State<_Warung> {
  final l = <int>[];
  int get jml => l.fold(0, (a, x) => a + x);

  Widget _uang(int n, VoidCallback f, {Key? key}) => Semantics(
        button: true,
        label: _rp(n),
        excludeSemantics: true,
        child: GestureDetector(
          key: key,
          onTap: f,
          child: Container(
            width: n < 1000 ? 58 : 92,
            height: n < 1000 ? 58 : 54,
            alignment: Alignment.center,
            decoration: BoxDecoration(color: _warnaUang[n], borderRadius: BorderRadius.circular(n < 1000 ? 29 : 10), border: Border.all(color: const Color(0x66FFFFFF), width: 2), boxShadow: const [BoxShadow(color: Color(0x33000000), offset: Offset(0, 3))]),
            child: FittedBox(child: Text(n < 1000 ? '$n' : '${n ~/ 1000} ribu', textAlign: TextAlign.center, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w900, color: Colors.white))),
          ),
        ),
      );

  void _bayar() {
    final b = widget.b, q = widget.q, perlu = q.kembali ? q.bayar - q.total : q.total;
    if (b.ok || l.isEmpty) return;
    if (jml == perlu) return b.benar(const ['Uangnya pas! Terima kasih.'], 2200);
    b.coba('b$jml.${l.length}');
    if (jml > perlu) SuaraKuis.bicara('Uangnya kebanyakan.');
  }

  @override
  Widget build(BuildContext context) {
    final b = widget.b, q = widget.q;
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(26)),
        child: Column(children: [
          Wrap(alignment: WrapAlignment.center, spacing: 22, runSpacing: 10, children: [for (final (gb, h) in q.b) Column(children: [Gb(gb, s: 76), const SizedBox(height: 5), Container(padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 3), decoration: BoxDecoration(color: const Wl(0xFFFFF3CF), borderRadius: BorderRadius.circular(10)), child: Text(_rp(h), style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w900)))])]),
          if (q.kembali) ketGi('Pembeli membayar ${_rp(q.bayar)}. Berapa kembaliannya?') else if (q.b.length > 1) ketGi('Hitung jumlahnya, lalu bayar.'),
          const SizedBox(height: 10),
          Container(
            width: double.infinity,
            constraints: const BoxConstraints(minHeight: 84),
            padding: const EdgeInsets.all(12),
            alignment: Alignment.center,
            decoration: BoxDecoration(color: const Color(0xFFB4835A), borderRadius: BorderRadius.circular(18)),
            child: l.isEmpty
                ? const Text('Taruh uangnya di sini', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: Colors.white))
                : Wrap(alignment: WrapAlignment.center, crossAxisAlignment: WrapCrossAlignment.center, spacing: 7, runSpacing: 7, children: [
                    for (final (i, n) in l.indexed)
                      _uang(n, () {
                        if (b.ok) return;
                        SuaraKuis.bunyi('batal');
                        setState(() => l.removeAt(i));
                      })
                  ]),
          ),
        ]),
      ),
      const SizedBox(height: 16),
      Wrap(alignment: WrapAlignment.center, crossAxisAlignment: WrapCrossAlignment.center, spacing: 10, runSpacing: 12, children: [
        for (final n in q.u)
          _uang(n, () {
            if (b.ok || l.length > 13) return;
            SuaraKuis.bunyi('ketuk');
            SuaraKuis.getar();
            setState(() => l
              ..add(n)
              ..sort((a, b) => b - a));
          }, key: Key('uang-$n'))
      ]),
      const SizedBox(height: 18),
      TombolKuis('${q.kembali ? 'Beri kembalian' : 'Bayar'}${q.bantu && l.isNotEmpty ? ' ${_rp(jml)}' : ''}', key: const Key('warung-bayar'), ketuk: l.isEmpty || b.ok ? null : _bayar),
    ]);
  }
}

// ---------- sudoku gambar ----------
class _Sudoku extends StatefulWidget {
  const _Sudoku(this.b, this.q);
  final BabakGi b;
  final QSudoku q;

  @override
  State<_Sudoku> createState() => _SudokuState();
}

class _SudokuState extends State<_Sudoku> {
  late final p = [...widget.q.s];
  late int pilih = p.indexOf(-1);

  void _isi(int v) {
    final b = widget.b, q = widget.q;
    if (b.ok || pilih < 0 || p[pilih] >= 0) return;
    if (q.j[pilih] != v) return b.coba((pilih, v));
    setState(() {
      p[pilih] = v;
      final n = p.indexOf(-1, pilih);
      pilih = n < 0 ? p.indexOf(-1) : n;
    });
    SuaraKuis.bunyi('kata', [for (var i = 0; i < p.length; i++) if (p[i] >= 0 && q.s[i] < 0) i].length % 8);
    SuaraKuis.getar();
    if (pilih < 0) b.benar(const [], 2200);
  }

  @override
  Widget build(BuildContext context) {
    final b = widget.b, q = widget.q, n = q.n;
    return Column(children: [
      ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 420),
        child: AspectRatio(
          aspectRatio: 1,
          child: Container(
            padding: const EdgeInsets.all(4),
            decoration: BoxDecoration(color: Warna.tinta.withValues(alpha: .6), borderRadius: BorderRadius.circular(18)),
            child: Column(children: [
              for (var y = 0; y < n; y++)
                Expanded(
                  child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                    for (var x = 0; x < n; x++)
                      Expanded(
                        child: () {
                          final i = y * n + x, v = p[i], tetap = q.s[i] >= 0;
                          return Semantics(
                            button: !tetap,
                            label: 'Baris ${y + 1} kolom ${x + 1}, ${v >= 0 ? q.g[v] : 'kosong'}',
                            child: GestureDetector(
                              key: Key('sdk-$i'),
                              onTap: v >= 0
                                  ? null
                                  : () {
                                      SuaraKuis.bunyi('ketuk');
                                      setState(() => pilih = i);
                                    },
                              child: Container(
                                margin: EdgeInsets.fromLTRB(1.5, 1.5, x % q.bw == q.bw - 1 && x < n - 1 ? 5 : 1.5, y.isOdd && y < n - 1 ? 5 : 1.5),
                                alignment: Alignment.center,
                                decoration: BoxDecoration(color: pilih == i ? const Wl(0xFFFFE9AE) : tetap ? Warna.latar : Warna.kartu, borderRadius: BorderRadius.circular(9), border: pilih == i ? Border.all(color: kuningTua, width: 3) : null),
                                child: v < 0 ? null : FractionallySizedBox(widthFactor: .76, heightFactor: .76, child: FittedBox(child: Gb(q.g[v]))),
                              ),
                            ),
                          );
                        }(),
                      ),
                  ]),
                ),
            ]),
          ),
        ),
      ),
      const SizedBox(height: 18),
      Row(spacing: 8, children: [for (var v = 0; v < n; v++) Expanded(child: PilihGi(key: Key('sdk-isi-$v'), label: q.g[v], tinggi: 62, nada: b.salah.contains((pilih, v)) ? 'salah' : '', ketuk: () => _isi(v), child: FittedBox(child: Gb(q.g[v], s: 44))))]),
    ]);
  }
}

// ---------- cermin ----------
class _Cermin extends StatefulWidget {
  const _Cermin(this.b, this.q);
  final BabakGi b;
  final QCermin q;

  @override
  State<_Cermin> createState() => _CerminState();
}

class _CerminState extends State<_Cermin> {
  final p = <(int, int), String>{};
  late String w = widget.q.w.first;

  void _ketuk(int y, int x) {
    final b = widget.b, q = widget.q;
    if (b.ok || x < q.n || p.containsKey((y, x))) return;
    if (q.p[(y, 2 * q.n - 1 - x)] != w) return b.coba((y, x, w));
    setState(() => p[(y, x)] = w);
    SuaraKuis.bunyi('kata', p.length % 8);
    SuaraKuis.getar();
    if (p.length == q.p.length) b.benar(const [], 2300);
  }

  @override
  Widget build(BuildContext context) {
    final b = widget.b, q = widget.q, n = q.n;
    return Column(children: [
      ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 420, maxHeight: 460),
        child: AspectRatio(
          aspectRatio: n * 2 / q.t,
          child: Container(
            decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(18)),
            padding: const EdgeInsets.all(6),
            child: Column(children: [
              for (var y = 0; y < q.t; y++)
                Expanded(
                  child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                    for (var x = 0; x < n * 2; x++) ...[
                      if (x == n) Container(width: 5, color: kuningTua),
                      Expanded(
                        child: () {
                          final c = x < n ? q.p[(y, x)] : p[(y, x)];
                          return Semantics(
                            label: 'Baris ${y + 1} kolom ${x + 1}${c == null ? '' : ', $c'}',
                            button: x >= n,
                            child: GestureDetector(
                              key: Key('cermin-$y-$x'),
                              behavior: HitTestBehavior.opaque,
                              onTap: () => _ketuk(y, x),
                              child: AnimatedContainer(duration: gerak(context, 160), margin: const EdgeInsets.all(2), decoration: BoxDecoration(color: c == null ? Warna.rel : warnaRupa[c], borderRadius: BorderRadius.circular(8), border: b.salah.contains((y, x, w)) ? Border.all(color: salahKuis, width: 3) : null)),
                            ),
                          );
                        }(),
                      ),
                    ],
                  ]),
                ),
            ]),
          ),
        ),
      ),
      const SizedBox(height: 18),
      if (q.w.length > 1)
        Row(mainAxisAlignment: MainAxisAlignment.center, spacing: 14, children: [
          for (final x in q.w)
            Semantics(
              button: true,
              selected: x == w,
              label: x,
              child: GestureDetector(
                key: Key('cermin-$x'),
                onTap: () {
                  SuaraKuis.bunyi('ketuk');
                  setState(() => w = x);
                },
                child: AnimatedContainer(duration: gerak(context, 160), width: x == w ? 64 : 54, height: x == w ? 64 : 54, decoration: BoxDecoration(shape: BoxShape.circle, color: warnaRupa[x], border: Border.all(color: x == w ? Warna.tinta : Colors.white, width: 4))),
              ),
            ),
        ]),
    ]);
  }
}

// ---------- pandu lebah ----------
class _PanduLebah extends StatefulWidget {
  const _PanduLebah(this.b, this.q);
  final BabakGi b;
  final QLebah q;

  @override
  State<_PanduLebah> createState() => _PanduLebahState();
}

class _PanduLebahState extends State<_PanduLebah> {
  final l = <String>[];
  late Petak p = widget.q.a;
  int jalan = -1;
  bool balik = false;
  late bool ambil = widget.q.t == null;
  Timer? _t;

  @override
  void dispose() {
    _t?.cancel();
    super.dispose();
  }

  void _gagal() {
    widget.b.coba('t${DateTime.now().microsecondsSinceEpoch}');
    SuaraKuis.bicara('Lebahnya menabrak. Perbaiki panahnya, ya!');
    _t = Timer(const Duration(milliseconds: 900), () => setState(() {
          jalan = -1;
          p = widget.q.a;
          ambil = widget.q.t == null;
          balik = false;
        }));
  }

  void _terbang() {
    final q = widget.q;
    if (widget.b.ok || jalan >= 0 || l.isEmpty) return;
    setState(() {
      p = q.a;
      ambil = q.t == null;
      jalan = 0;
    });
    void maju(int i) {
      if (i >= l.length) {
        setState(() => jalan = -1);
        return ambil && p == q.b ? widget.b.benar(const ['Lebah sampai ke bunga!'], 2500) : _gagal();
      }
      final (dx, dy, _) = arahGi[l[i]]!;
      final c = (p.$1 + dx, p.$2 + dy);
      if (dx != 0) balik = dx > 0;
      if (c.$1 < 0 || c.$2 < 0 || c.$1 >= q.n || c.$2 >= q.n || q.batu.contains(c)) {
        SuaraKuis.bunyi('letus');
        return _gagal();
      }
      SuaraKuis.bunyi('petik', 1 + i % 6);
      setState(() {
        jalan = i;
        p = c;
        if (c == q.t && !ambil) {
          ambil = true;
          SuaraKuis.bunyi('bintang', 1);
        }
      });
      _t = Timer(const Duration(milliseconds: 430), () => maju(i + 1));
    }

    _t = Timer(const Duration(milliseconds: 200), () => maju(0));
  }

  Widget _panah(String k, {double s = 24}) => Transform.rotate(angle: arahGi[k]!.$3 * pi / 180, child: Icon(Icons.arrow_forward_rounded, size: s, color: Colors.white));

  @override
  Widget build(BuildContext context) {
    final b = widget.b, q = widget.q, n = q.n, sibuk = jalan >= 0 || b.ok;
    return Column(children: [
      if (q.t != null) ketGi('Ambil madunya dulu, baru ke bunga.'),
      ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 380),
        child: AspectRatio(
          aspectRatio: 1,
          child: LayoutBuilder(builder: (context, c) {
            final s = c.maxWidth / n;
            return ClipRRect(
              borderRadius: BorderRadius.circular(22),
              child: Stack(children: [
                for (var i = 0; i < n * n; i++)
                  Positioned(
                    left: i % n * s,
                    top: i ~/ n * s,
                    width: s,
                    height: s,
                    child: ColoredBox(
                      color: (i % n + i ~/ n).isOdd ? const Color(0xFFA9D48C) : const Color(0xFFB9DF9C),
                      child: Center(
                        child: () {
                          final z = (i % n, i ~/ n);
                          return q.batu.contains(z)
                              ? Gb((z.$1 * 3 + z.$2).isOdd ? 'pohon' : 'gunung', s: s * .72)
                              : z == q.b
                                  ? Gb('bunga', s: s * .8)
                                  : z == q.t && !ambil
                                      ? Gb('madu', s: s * .7)
                                      : null;
                        }(),
                      ),
                    ),
                  ),
                AnimatedPositioned(duration: gerak(context, 380), curve: Curves.easeInOut, left: p.$1 * s, top: p.$2 * s, width: s, height: s, child: Center(child: Transform.flip(flipX: balik, child: Gb('lebah', s: s * .8)))),
              ]),
            );
          }),
        ),
      ),
      const SizedBox(height: 14),
      Wrap(alignment: WrapAlignment.center, spacing: 6, runSpacing: 6, children: [
        for (var i = 0; i < q.maks; i++)
          i < l.length
              ? Semantics(
                  button: true,
                  label: 'Hapus panah ${l[i]}',
                  child: GestureDetector(
                    onTap: sibuk
                        ? null
                        : () {
                            SuaraKuis.bunyi('batal');
                            setState(() => l.removeAt(i));
                          },
                    child: Container(width: 40, height: 40, decoration: BoxDecoration(color: jalan == i ? kuningTua : const Color(0xFFB7791F), borderRadius: BorderRadius.circular(12)), child: _panah(l[i])),
                  ),
                )
              : Container(width: 40, height: 40, decoration: BoxDecoration(color: Warna.rel, borderRadius: BorderRadius.circular(12))),
      ]),
      const SizedBox(height: 14),
      Row(mainAxisAlignment: MainAxisAlignment.center, spacing: 10, children: [
        for (final k in const ['kiri', 'atas', 'bawah', 'kanan'])
          Semantics(
            button: true,
            label: k,
            child: TekanKuis(
              key: Key('arah-$k'),
              label: k,
              ketuk: () {
                if (sibuk || l.length >= q.maks) return;
                SuaraKuis.bunyi('ketuk');
                SuaraKuis.getar();
                setState(() => l.add(k));
              },
              child: Container(width: 66, height: 62, decoration: BoxDecoration(color: const Color(0xFF2F6B57), borderRadius: BorderRadius.circular(18)), child: _panah(k, s: 34)),
            ),
          ),
      ]),
      const SizedBox(height: 16),
      TombolKuis('Terbangkan', key: const Key('lebah-terbang'), ikon: Icons.play_arrow_rounded, ketuk: sibuk || l.isEmpty ? null : _terbang),
    ]);
  }
}

// ---------- ikuti bunyi ----------
class _Irama extends StatefulWidget {
  const _Irama(this.b, this.q);
  final BabakGi b;
  final QIrama q;

  @override
  State<_Irama> createState() => _IramaState();
}

class _IramaState extends State<_Irama> {
  static const _w = [Color(0xFFE5493B), Color(0xFFF5B52A), Color(0xFF2E9E5B), Color(0xFF2F7FC1), Color(0xFF8A4FB8), Color(0xFFE0709E)], _hewan = ['kucing', 'bebek', 'katak', 'burung', 'kelinci', 'ayam'];
  late int n = widget.q.awal;
  int nyala = -1, pos = -1;
  final _j = <Timer>[];

  @override
  void initState() {
    super.initState();
    _putar(n, 2300);
  }

  @override
  void dispose() {
    _bersih();
    super.dispose();
  }

  void _bersih() {
    for (final t in _j) {
      t.cancel();
    }
    _j.clear();
  }

  void _nanti(int ms, VoidCallback f) => _j.add(Timer(Duration(milliseconds: ms), () => setState(f)));

  void _putar(int sampai, int tunda) {
    final q = widget.q;
    _bersih();
    pos = -1;
    for (var i = 0; i < sampai; i++) {
      _nanti(tunda + i * q.laju, () {
        nyala = q.l[i];
        SuaraKuis.bunyi('petik', 1 + q.l[i]);
      });
      _nanti(tunda + (i * q.laju + q.laju * .62).round(), () => nyala = -1);
    }
    _nanti(tunda + sampai * q.laju, () {
      pos = 0;
      if (sampai == q.awal) SuaraKuis.bicara('Sekarang giliranmu!');
    });
  }

  void _ketuk(int i) {
    final q = widget.q;
    if (pos < 0 || widget.b.ok) return;
    setState(() => nyala = i);
    if (q.l[pos] != i) {
      widget.b.coba('i${DateTime.now().microsecondsSinceEpoch}');
      setState(() => _putar(n, 1100));
      return _nanti(190, () => nyala = -1);
    }
    _nanti(190, () => nyala = -1);
    SuaraKuis.bunyi('petik', 1 + i);
    SuaraKuis.getar();
    if (pos + 1 < n) return setState(() => pos++);
    setState(() => pos = -1);
    if (n >= q.l.length) return widget.b.benar(const [], 2200);
    setState(() => n++);
    _nanti(250, () => _putar(n, 500));
  }

  @override
  Widget build(BuildContext context) {
    final b = widget.b, q = widget.q;
    return Column(children: [
      ketGi('${b.ok ? 'Selesai' : pos < 0 ? 'Dengarkan' : 'Giliranmu'}: $n dari ${q.l.length} bunyi', key: const Key('irama-ket')),
      jajarGi(kolom: q.pad > 4 ? 3 : q.pad == 3 ? 3 : 2, [
        for (var i = 0; i < q.pad; i++)
          Semantics(
            button: true,
            label: 'Bunyi ${i + 1}',
            child: Listener(
              key: Key('nada-$i'),
              onPointerDown: (_) => _ketuk(i),
              child: AnimatedContainer(
                duration: gerak(context, 120),
                height: 118,
                alignment: Alignment.center,
                transform: Matrix4.translationValues(0, nyala == i ? -8 : 0, 0),
                decoration: BoxDecoration(color: nyala == i ? _w[i] : _w[i].withValues(alpha: pos < 0 && !b.ok ? .38 : .62), borderRadius: BorderRadius.circular(28), border: Border.all(color: nyala == i ? Colors.white : const Color(0x00FFFFFF), width: 5)),
                child: AnimatedScale(duration: gerak(context, 120), scale: nyala == i ? 1.2 : 1, child: Gb(_hewan[i], s: 72)),
              ),
            ),
          ),
      ]),
      TextButton.icon(onPressed: pos < 0 || b.ok ? null : () => setState(() => _putar(n, 300)), icon: const Icon(Icons.hearing), label: const Text('Dengar lagi'), style: TextButton.styleFrom(minimumSize: const Size.fromHeight(52))),
    ]);
  }
}

// ---------- dapur warna ----------
class _Dapur extends StatelessWidget {
  const _Dapur(this.b, this.q);
  final BabakGi b;
  final QCampur q;

  @override
  Widget build(BuildContext context) => Column(children: [
        SizedBox(
          height: 190,
          child: Stack(alignment: Alignment.bottomCenter, children: [
            AnimatedContainer(
              duration: gerak(context, 900),
              width: 210,
              height: 104,
              decoration: BoxDecoration(color: b.ok ? warnaRupa[q.x[2]] : Warna.rel, borderRadius: const BorderRadius.vertical(top: Radius.circular(18), bottom: Radius.circular(80)), border: Border.all(color: const Color(0xFF7C8781), width: 7)),
            ),
            for (final (i, kiri) in const [(0, -46.0), (1, 46.0)]) AnimatedPositioned(duration: gerak(context, 500), curve: Curves.easeIn, bottom: b.ok ? 30 : 112, child: Transform.translate(offset: Offset(kiri, 0), child: AnimatedOpacity(duration: gerak(context, 600), opacity: b.ok ? 0 : 1, child: Bangun('tetes', q.x[i], s: 74)))),
          ]),
        ),
        if (b.ok) Text(besarkan(q.x[2]), style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w900)),
        const SizedBox(height: 16),
        jajarGi(kolom: q.op.length > 4 ? 3 : 2, [for (final w in q.op) PilihGi(key: Key(w == q.x[2] ? 'gi-benar' : 'gi-$w'), label: w, tinggi: 96, nada: b.nada(w == q.x[2], w), ketuk: b.ok ? null : () => w == q.x[2] ? b.benar(const [], 2500) : b.coba(w), child: Bangun('lingkaran', w, s: 66))]),
      ]);
}

// ---------- terapung atau tenggelam ----------
class _Apung extends StatefulWidget {
  const _Apung(this.b, this.q);
  final BabakGi b;
  final ({String gb, String n, bool apung, String j}) q;

  @override
  State<_Apung> createState() => _ApungState();
}

class _ApungState extends State<_Apung> {
  bool jatuh = false;
  Timer? _t;

  @override
  void dispose() {
    _t?.cancel();
    super.dispose();
  }

  void _tebak(bool v) {
    if (jatuh) return;
    setState(() => jatuh = true);
    SuaraKuis.bunyi('siram');
    _t = Timer(const Duration(milliseconds: 1150), () {
      if (v != widget.q.apung) widget.b.coba('v');
      final u = [widget.q.apung ? 'Terapung!' : 'Tenggelam!', widget.q.j];
      widget.b.benar(u, max(3600, 1700 + widget.q.j.length * 62));
    });
  }

  @override
  Widget build(BuildContext context) {
    final q = widget.q, b = widget.b;
    Widget tombol(String t, bool v, IconData i) => Expanded(child: PilihGi(key: Key(v ? 'gi-apung' : 'gi-karam'), label: t, tinggi: 96, ketuk: () => _tebak(v), child: Column(mainAxisSize: MainAxisSize.min, children: [Icon(i, size: 34, color: const Color(0xFF2483BE)), const SizedBox(height: 4), Text(t, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800))])));
    return Column(children: [
      ClipRRect(
        borderRadius: BorderRadius.circular(26),
        child: Container(
          height: 270,
          color: const Color(0xFFDDF1FA),
          child: Stack(alignment: Alignment.topCenter, children: [
            AnimatedPositioned(duration: gerak(context, 1050), curve: jatuh ? Curves.bounceOut : Curves.linear, top: !jatuh ? 8 : q.apung ? 78 : 176, child: Gb(q.gb, s: 90)),
            const Positioned(left: 0, right: 0, bottom: 0, height: 146, child: IgnorePointer(child: ColoredBox(color: Color(0x8C2F92C8)))),
            const Positioned(left: 0, right: 0, bottom: 142, height: 8, child: ColoredBox(color: Color(0xB3FFFFFF))),
          ]),
        ),
      ),
      const SizedBox(height: 16),
      if (b.ok) ketGi('${q.n} ${q.apung ? 'terapung' : 'tenggelam'}. ${q.j}') else Goyang(ke: 0, child: Row(spacing: 12, children: [tombol('Terapung', true, Icons.sailing), tombol('Tenggelam', false, Icons.anchor)])),
    ]);
  }
}
