// Pintu besar di Beranda Games Islami dan isi tiap ruangnya (src/gi_rumah.js, gi_ruang.js), serta permainan kecil untuk Balita (src/kuis_balita.js).
import 'dart:async';
import 'dart:math';

import 'package:flutter/material.dart';

import 'alat_layar.dart';
import 'bagian_kuis.dart';
import 'gi.dart';
import 'kebun.dart' show Kelopak;
import 'kuis.dart';
import 'layar_belajar.dart' show RakCetak;
import 'layar_film.dart';
import 'layar_gi.dart';
import 'layar_karya.dart';
import 'layar_keluarga.dart';
import 'layar_kuis.dart';
import 'layar_permainan.dart';
import 'layar_petualang.dart';
import 'layar_praktik.dart';
import 'petualang.dart';
import 'quran.dart' show jumlahAyat;
import 'suara_kuis.dart';
import 'tema.dart';

/// id, nama, warna, gambar utama, kiri, kanan, dan ajakan di dalam ruangnya.
const pintuGi = <String, (String, int, String, String, String, String)>{
  'tonton': ('Film dan cerita', 0xFF3E3A8F, 'bulan', 'kupu', 'unta', 'Duduk yang nyaman, lalu pilih.'),
  'karya': ('Gambar dan tulis', 0xFFD9468A, 'pelangi', 'pensil', 'kucing', 'Mau membuat apa hari ini?'),
  'main': ('Permainan', 0xFFE2703A, 'bola', 'balon', 'roket', 'Pilih permainannya.'),
  'quran': ("Al-Qur'an dan ibadah", 0xFF0E6B5D, 'masjid', 'buku', 'air', 'Belajar sambil bermain.'),
  'kuis': ('Kuis', 0xFF2766B5, 'lampu', 'bumi', 'gajah', 'Siap menjawab?'),
  'cetak': ('Lembar kerja', 0xFF9A6A0B, 'buku', 'bunga', 'pensil', 'Lihat dulu, lalu simpan jadi PDF.'),
};
const _urutPintu = {
  'balita': ['karya', 'main', 'tonton', 'quran', 'cetak'],
  'anak': ['karya', 'main', 'tonton', 'quran', 'kuis', 'cetak'],
  'remaja': ['kuis', 'quran', 'tonton', 'main', 'karya', 'cetak'],
  'dewasa': ['kuis', 'quran', 'tonton', 'main', 'karya', 'cetak'],
};

typedef KelompokGi = ({String id, String n, List<Widget> Function(BuildContext) isi});

Widget _baris(BuildContext context, String judul, String ket, String gb, int w, Widget Function() ke) => BarisMain(key: Key('baris-$judul'), judul: judul, ket: ket, gambar: gb, warna: Color(w), ketuk: () => buka<void>(context, ke()));

/// Kelompok isi satu ruang pada mode ini; kosong bila belum ada isinya.
List<KelompokGi> kelompokGi(String r, String m) {
  final l = mainSiap(m), kecil = m == 'balita';
  switch (r) {
    case 'tonton':
      return [
        (id: 'film', n: 'Film', isi: (_) => [RakFilm(key: ValueKey('film$m'), m: m, sirah: false)]),
        (id: 'sirah', n: 'Sirah Nabi', isi: (_) => [RakFilm(key: ValueKey('sirah$m'), m: m, sirah: true)]),
        if (!kecil) (id: 'cerita', n: 'Cerita pilihan', isi: (_) => [for (final c in Petualang.cerita) KartuCerita(c)]),
        if (!kecil) (id: 'video', n: 'Video', isi: (_) => [RakVideoKuis(key: ValueKey('video$m'), m: m)]),
      ];
    case 'karya':
      final s = [for (final x in l) if (x.r == 'seni') x];
      return [if (s.isNotEmpty) (id: 'karya', n: '', isi: (_) => [...kisiGi(s, m), const RakKarya()])];
    case 'main':
      return [
        for (final (id, n) in Gi.ruang)
          if (id != 'seni' && l.any((x) => x.r == id)) (id: id, n: n.split(' ').first, isi: (_) => kisiGi([for (final x in l) if (x.r == id) x], m)),
        if (!kecil)
          (
            id: 'lain',
            n: 'Lainnya',
            isi: (c) => [
                  _baris(c, 'Pilah kartu', 'Seret ke keranjang yang tepat', 'tas', 0xFFC2571A, LayarPilahKartu.new),
                  _baris(c, 'Permainan bertingkat', 'Susun ayat, pasangkan, dan lainnya', 'bola', 0xFF2766B5, LayarRakMain.new),
                  _baris(c, 'Simulasi', 'Wudhu, waktu sholat, dan anggota sujud', 'matahari', 0xFF1C7FA6, LayarSimulasi.new),
                  _baris(c, 'Main bersama', '2 sampai 4 orang, satu HP', 'rumah', 0xFFB0432B, LayarKeluarga.new),
                ]
          ),
      ];
    case 'quran':
      List<Widget> huruf(BuildContext c) => [
            _baris(c, 'Huruf kembar', 'Cari huruf hijaiyah yang sama', 'buku', 0xFF2F7FC1, () => const LayarBalita(g: 'huruf')),
            _baris(c, "Hewan di Al-Qur'an", 'Cari hewan yang disebut', 'unta', 0xFF7A5BC0, () => const LayarBalita(g: 'hewan')),
            _baris(c, 'Dengar surah', 'Ayat demi ayat bersama qari', 'telinga', 0xFF0E6B5D, LayarDengarSurah.new),
          ];
      List<Widget> ibadah(BuildContext c) => [
            _baris(c, 'Petualangan', '14 perhentian yang dipandu', 'masjid', 0xFF1E7564, LayarPeta.new),
            _baris(c, 'Praktik ibadah', 'Tonton, lalu tirukan', 'air', 0xFF0E7490, LayarPraktik.new),
            BarisMain(key: const Key('baris-Sambung ayat'), judul: 'Sambung ayat', ket: 'Hafalan per surah, tiga level', gambar: 'buku', warna: const Color(0xFF6E3A86), ketuk: () => bukaPermainan(c, 'sambung')),
          ];
      return [(id: 'quran', n: '', isi: (c) => kecil ? huruf(c) : [...ibadah(c), if (m == 'anak') ...huruf(c)])];
    case 'cetak':
      return [(id: 'cetak', n: '', isi: (_) => [RakCetak(key: ValueKey('cetak$m'), m: m)])];
    default:
      return [
        (
          id: 'kuis',
          n: '',
          isi: (c) {
            final hs = KuisBersama.hasil(putaranKini);
            return [
              _baris(c, 'Kuis bertingkat', 'Pilih tema, lalu naik level', 'bintang', 0xFF0E6B5D, LayarRakKuis.new),
              _baris(c, 'Kuis bersama hari ini', hs != null ? 'Skormu ${hs.skor} dari $jumlahBersama' : 'Lima soal yang sama untuk semua', 'matahari', 0xFF9A6A0B, LayarKuisBersama.new),
              _baris(c, 'Main bersama', '2 sampai 4 orang, satu HP', 'rumah', 0xFFB0432B, LayarKeluarga.new),
              BarisMain(key: const Key('baris-Kuis kilat'), judul: 'Kuis kilat', ket: 'Jawab sebanyak mungkin', gambar: 'roket', warna: const Color(0xFF6E3A86), ketuk: () => bukaPermainan(c, 'kilat')),
            ];
          }
        )
      ];
  }
}

/// Pintu besar di Beranda.
class PintuRuang extends StatelessWidget {
  const PintuRuang({super.key, required this.m});
  final String m;

  @override
  Widget build(BuildContext context) => Column(children: [
        for (final r in _urutPintu[m]!)
          if (kelompokGi(r, m).isNotEmpty) _pintu(context, r),
      ]);

  Widget _pintu(BuildContext context, String r) {
    final (n, w, a, b, c, _) = pintuGi[r]!;
    return Padding(
      padding: const EdgeInsets.only(bottom: 14),
      child: TekanKuis(
        key: Key('pintu-$r'),
        label: n,
        ketuk: () {
          SuaraKuis.bunyi('pilih');
          SuaraKuis.bicara('$n.');
          buka<void>(context, LayarRuang(r: r));
        },
        child: Container(
          constraints: const BoxConstraints(minHeight: 112),
          clipBehavior: Clip.antiAlias,
          decoration: BoxDecoration(color: Color(w), borderRadius: BorderRadius.circular(28), boxShadow: [BoxShadow(color: gelapkan(Color(w)), offset: const Offset(0, 6))]),
          child: Row(children: [
            Expanded(child: Padding(padding: const EdgeInsets.fromLTRB(20, 14, 8, 14), child: Text(n, style: const TextStyle(fontSize: 23, height: 1.2, fontWeight: FontWeight.w800, color: Colors.white)))),
            SizedBox(
              width: 168,
              height: 112,
              child: Stack(clipBehavior: Clip.none, children: [
                const Positioned(right: -30, top: -20, child: CircleAvatar(radius: 86, backgroundColor: Color(0x26FFFFFF))),
                Positioned(left: 4, top: 14, child: Gb(b, s: 46, putar: -.2)),
                Positioned(right: 6, top: 10, child: Gb(c, s: 44, putar: .18)),
                Positioned(left: 46, bottom: 4, child: Gb(a, s: 78)),
              ]),
            ),
          ]),
        ),
      ),
    );
  }
}

/// Permainan pilihan hari ini: didahulukan yang belum pernah dimainkan.
class MainHariIni extends StatelessWidget {
  const MainHariIni({super.key, required this.m});
  final String m;

  @override
  Widget build(BuildContext context) {
    final l = mainSiap(m), sisa = [for (final x in l) if (Gi.jumlah(x.id, m) == 0) x], a = sisa.isEmpty ? l : sisa, x = a[hariKeKuis % a.length], lv = Gi.level(x.id, m), w = Color(x.w);
    return TekanKuis(
      key: const Key('main-hari-ini'),
      label: 'Ayo main ${x.n}, level $lv',
      ketuk: () => bukaGi(context, x.id, m),
      child: Container(
        padding: const EdgeInsets.fromLTRB(20, 18, 16, 18),
        decoration: BoxDecoration(color: w, borderRadius: BorderRadius.circular(28), boxShadow: [BoxShadow(color: gelapkan(w), offset: const Offset(0, 6))]),
        child: Row(children: [
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              const Text('Ayo main', style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w600, color: Colors.white)),
              Text(x.n, style: const TextStyle(fontSize: 26, height: 1.2, fontWeight: FontWeight.w800, color: Colors.white)),
              Text('Level $lv', style: const TextStyle(fontSize: 15.5, color: Colors.white)),
              const SizedBox(height: 12),
              IgnorePointer(child: TombolKuis('Mulai', ikon: Icons.play_arrow_rounded, lebar: false, kecil: true, ketuk: () {})),
            ]),
          ),
          Container(width: 124, height: 124, alignment: Alignment.center, decoration: const BoxDecoration(color: Color(0x40FFFFFF), shape: BoxShape.circle), child: GambarGi(x.id, s: 84)),
        ]),
      ),
    );
  }
}

/// Isi satu ruang; satu kelompok sekali tampil, kelompok lain dipilih lewat baris di atas.
class LayarRuang extends StatefulWidget {
  const LayarRuang({super.key, required this.r});
  final String r;

  @override
  State<LayarRuang> createState() => _LayarRuangState();
}

class _LayarRuangState extends State<LayarRuang> {
  static final _ingat = <String, String>{}; // kelompok terakhir tiap ruang

  @override
  Widget build(BuildContext context) {
    final (judul, w, _, _, _, ajak) = pintuGi[widget.r]!;
    return MuatKuis(
      judul: judul,
      warna: Color(w),
      isi: (context) => ValueListenableBuilder(
        valueListenable: MainKuis.berubah,
        builder: (context, _, __) {
          final m = MainKuis.mode, l = kelompokGi(widget.r, m), kc = '${widget.r}$m', kini = l.where((x) => x.id == _ingat[kc]).firstOrNull ?? l.first;
          return RangkaKuis(
            judul: judul,
            warna: Color(w),
            lagu: 'rumah',
            kunciIsi: const Key('ruang'),
            atas: Text(ajak, style: const TextStyle(fontSize: 16.5, fontWeight: FontWeight.w600)),
            isi: [
              if (l.length > 1)
                SizedBox(
                  height: 60,
                  child: ListView(scrollDirection: Axis.horizontal, children: [
                    for (final x in l)
                      Padding(
                        padding: const EdgeInsets.only(right: 9, bottom: 12),
                        child: ChoiceChip(
                          key: Key('kelompok-${x.id}'),
                          label: Text(x.n, style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w800)),
                          showCheckmark: false,
                          selected: x.id == kini.id,
                          onSelected: (_) {
                            SuaraKuis.bunyi('ketuk');
                            setState(() => _ingat[kc] = x.id);
                          },
                        ),
                      ),
                  ]),
                ),
              ...kini.isi(context),
            ],
          );
        },
      ),
    );
  }
}

// ================= PERMAINAN KECIL =================
// hewan yang disebut dalam Al-Qur'an (terjemah Kemenag 2019): gambar, nama, surah, ayat
const hewanQuran = [('gajah', 'gajah', 105, 1), ('lebah', 'lebah', 16, 68), ('semut', 'semut', 27, 18), ('labalaba', 'laba-laba', 29, 41), ('sapi', 'sapi', 2, 67), ('unta', 'unta', 88, 17), ('burung', 'burung', 67, 19), ('kuda', 'kuda', 100, 1), ('ikan', 'ikan', 37, 142), ('serigala', 'serigala', 12, 13), ('katak', 'katak', 7, 133), ('ular', 'ular', 20, 20)];
const _miripHuruf = [['ب', 'ت', 'ث'], ['ج', 'ح', 'خ'], ['د', 'ذ'], ['ر', 'ز'], ['س', 'ش'], ['ص', 'ض'], ['ط', 'ظ'], ['ع', 'غ'], ['ف', 'ق']]; // huruf yang mirip baru dipasangkan di soal akhir

class LayarBalita extends StatelessWidget {
  const LayarBalita({super.key, required this.g, this.benih});
  final String g; // huruf atau hewan
  final int? benih;

  @override
  Widget build(BuildContext context) => MuatKuis(judul: '', warna: const Color(0xFF2F7FC1), isi: (_) => _Kecil(g, benih));
}

class _Kecil extends StatefulWidget {
  const _Kecil(this.g, this.benih);
  final String g;
  final int? benih;

  @override
  State<_Kecil> createState() => _KecilState();
}

class _KecilState extends State<_Kecil> {
  late List<(String, List<String>)> q;
  int i = 0;
  bool ok = false, tamat = false;
  final salah = <String>{};
  Timer? _t, _baca;
  bool get huruf => widget.g == 'huruf';
  (String, String, int, int) _hewan(String id) => hewanQuran.firstWhere((h) => h.$1 == id);
  String get ajak => huruf ? 'Cari huruf yang sama.' : 'Mana ${_hewan(q[i].$1).$2}?';

  @override
  void initState() {
    super.initState();
    _susun();
  }

  @override
  void dispose() {
    _t?.cancel();
    _baca?.cancel();
    super.dispose();
  }

  void _susun() {
    final d = Dadu(widget.benih ?? DateTime.now().millisecondsSinceEpoch & 0x7fffffff), semua = huruf ? Gi.huruf : [for (final h in hewanQuran) h.$1];
    List<String> mirip(String a) => [for (final x in _miripHuruf.where((x) => x.contains(a)).firstOrNull ?? const <String>[]) if (x != a) x];
    q = [
      for (final (n, a) in d.ambil(semua, 5).indexed)
        huruf ? (a, d.ak([a, if (n >= 3) ...mirip(a), ...d.ak(semua.where((x) => x != a && !mirip(a).contains(x)))].take(n < 2 ? 3 : 4))) : (a, d.ak([a, ...d.ambil(semua.where((x) => x != a), n < 2 ? 1 : 3)]))
    ];
    i = 0;
    ok = tamat = false;
    salah.clear();
    _bacakan();
  }

  void _bacakan() => _baca = Timer(const Duration(milliseconds: 500), () => SuaraKuis.bicara(ajak));

  void _ketuk(String a) {
    if (ok) return;
    if (a != q[i].$1) {
      setState(() => salah.add(a));
      SuaraKuis.getar(true);
      return unawaited(SuaraKuis.bunyi('salah'));
    }
    setState(() => ok = true);
    SuaraKuis.getar();
    SuaraKuis.bunyi('benar', min(5, i + 1));
    SuaraKuis.sorak('benar', 150);
    _t = Timer(Duration(milliseconds: huruf ? 1700 : 3600), () {
      if (i < q.length - 1) {
        setState(() {
          i++;
          ok = false;
          salah.clear();
        });
        return _bacakan();
      }
      final naik = MainKuis.catatMain(10);
      MainKuis.catatMisi('g');
      MainKuis.klaimMisi();
      SuaraKuis.bunyi('lulus', 3);
      SuaraKuis.sorak(naik.isEmpty ? 'menang' : 'naik', 900);
      setState(() => tamat = true);
    });
  }

  @override
  Widget build(BuildContext context) {
    final w = Color(huruf ? 0xFF2F7FC1 : 0xFF7A5BC0), judul = huruf ? 'Huruf kembar' : "Hewan di Al-Qur'an";
    if (tamat) {
      return Stack(children: [
        RangkaKuis(
          judul: judul,
          warna: w,
          lagu: 'adik',
          kunciIsi: const Key('kecil-hasil'),
          atas: const Column(children: [Gb('bintang', s: 120), SizedBox(height: 8), Text('MasyaAllah, hebat!', style: TextStyle(fontSize: 27, fontWeight: FontWeight.w800)), Text('+10 poin', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700))]),
          isi: [TombolKuis('Main lagi', key: const Key('kecil-lagi'), ikon: Icons.replay, ketuk: () => setState(_susun)), TextButton(onPressed: () => Navigator.pop(context), style: TextButton.styleFrom(minimumSize: const Size.fromHeight(54)), child: const Text('Pilih permainan lain'))],
        ),
        const Positioned.fill(child: Kelopak()),
      ]);
    }
    final (benar, op) = q[i];
    Text aksara(String a, double s) => Text(a, style: TextStyle(fontFamily: 'LPMQ', fontFamilyFallback: const ['Naskh'], fontSize: s, height: 1.5));
    return RangkaKuis(
      judul: judul,
      warna: w,
      lagu: 'adik',
      ruas: [for (var y = 0; y < q.length; y++) y < i || (y == i && ok) ? 'ok' : y == i ? 'kini' : ''],
      atas: Text(ajak, key: const Key('kecil-ajak'), textAlign: TextAlign.center, style: const TextStyle(fontSize: 25, fontWeight: FontWeight.w800)),
      isi: [
        if (huruf) Center(child: Container(width: 170, height: 170, margin: const EdgeInsets.only(bottom: 20), alignment: Alignment.center, decoration: BoxDecoration(color: Warna.kartu, shape: BoxShape.circle, border: Border.all(color: w, width: 5)), child: FittedBox(child: aksara(benar, 84)))),
        jajarGi(kolom: huruf && op.length == 3 ? 3 : 2, [
          for (final a in op)
            PilihGi(
              key: Key(a == benar ? 'gi-benar' : 'gi-$a'),
              label: huruf ? 'Huruf $a' : _hewan(a).$2,
              tinggi: huruf ? 116 : 150,
              nada: ok ? (a == benar ? 'benar' : 'redup') : salah.contains(a) ? 'salah' : '',
              ketuk: () => _ketuk(a),
              child: huruf ? FittedBox(child: aksara(a, 50)) : Gb(a, s: 116),
            ),
        ]),
        if (ok && !huruf) ketGi('${besarkan(_hewan(benar).$2)} disebut dalam Surah ${namaSurah(_hewan(benar).$3)} ayat ${_hewan(benar).$4}'),
      ],
    );
  }
}

/// Surah pendek dibacakan qari ayat demi ayat; ayat yang dibaca diperbesar.
class LayarDengarSurah extends StatefulWidget {
  const LayarDengarSurah({super.key});

  @override
  State<LayarDengarSurah> createState() => _LayarDengarSurahState();
}

class _LayarDengarSurahState extends State<LayarDengarSurah> {
  static const _surat = [1, 112, 113, 114, 108, 103, 110, 105], _w = Color(0xFF0E6B5D);
  int s = 0, a = 0, _no = 0;
  bool jalan = false, gagal = false;

  @override
  void dispose() {
    _no++;
    SuaraKuis.hentiAyat();
    super.dispose();
  }

  Future<void> _putar(int x, int i) async {
    final no = ++_no;
    setState(() {
      s = x;
      a = i;
      jalan = true;
      gagal = false;
    });
    final ok = await SuaraKuis.bacaAyat(x, i + 1);
    if (!mounted || no != _no) return;
    if (!ok) {
      return setState(() {
        gagal = true;
        jalan = false;
      });
    }
    if (i < jumlahAyat(x) - 1) return _putar(x, i + 1);
    setState(() => jalan = false);
    MainKuis.catatMain(5);
    unawaited(SuaraKuis.bunyi('lulus', 2));
    unawaited(SuaraKuis.bicara('Alhamdulillah, selesai.', 600));
  }

  void _henti() {
    _no++;
    SuaraKuis.hentiAyat();
    setState(() => jalan = false);
  }

  @override
  Widget build(BuildContext context) => MuatKuis(
        judul: 'Dengar surah',
        warna: _w,
        isi: (context) {
          if (s == 0) {
            return RangkaKuis(
              judul: 'Dengar surah',
              warna: _w,
              lagu: 'adik',
              kunciIsi: const Key('dengar'),
              atas: const Text('Pilih surah, lalu dengarkan.', textAlign: TextAlign.center, style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
              isi: [
                jajarGi([
                  for (final n in _surat)
                    if (IsiKuis.pendek[n] != null)
                      PilihGi(key: Key('dengar-$n'), label: 'Surah ${namaSurah(n)}', tinggi: 128, ketuk: () => _putar(n, 0), child: Column(mainAxisSize: MainAxisSize.min, children: [const CircleAvatar(radius: 23, backgroundColor: _w, child: Icon(Icons.play_arrow_rounded, size: 30, color: Colors.white)), const SizedBox(height: 7), Text(namaSurah(n), textAlign: TextAlign.center, style: const TextStyle(fontSize: 17.5, fontWeight: FontWeight.w800)), Text('${jumlahAyat(n)} ayat', style: const TextStyle(fontSize: 14, color: Warna.redup))])),
                ]),
              ],
            );
          }
          final l = IsiKuis.pendek[s]!;
          return RangkaKuis(
            judul: namaSurah(s),
            warna: _w,
            lagu: 'adik',
            kembali: () {
              _henti();
              setState(() => s = 0);
            },
            ruas: [for (var y = 0; y < l.length; y++) y < a ? 'ok' : y == a ? 'kini' : ''],
            atas: AnimatedSwitcher(duration: gerak(context, 260), child: Text(l[a], key: ValueKey(a), textDirection: TextDirection.rtl, textAlign: TextAlign.center, style: gayaAyatMain.copyWith(fontSize: 36, color: Colors.white))),
            isi: [
              Row(mainAxisAlignment: MainAxisAlignment.center, spacing: 18, children: [
                IconButton.filledTonal(tooltip: 'Ayat sebelumnya', onPressed: a == 0 ? null : () => _putar(s, a - 1), icon: const Icon(Icons.chevron_left, size: 34), constraints: const BoxConstraints(minWidth: 64, minHeight: 64)),
                IconButton.filled(key: const Key('dengar-putar'), tooltip: jalan ? 'Berhenti' : 'Dengarkan', onPressed: () => jalan ? _henti() : _putar(s, a), icon: Icon(jalan ? Icons.pause_rounded : Icons.play_arrow_rounded, size: 46), constraints: const BoxConstraints(minWidth: 88, minHeight: 88)),
                IconButton.filledTonal(tooltip: 'Ayat berikutnya', onPressed: a >= l.length - 1 ? null : () => _putar(s, a + 1), icon: const Icon(Icons.chevron_right, size: 34), constraints: const BoxConstraints(minWidth: 64, minHeight: 64)),
              ]),
              ketGi(gagal ? 'Suara qari perlu sinyal. Coba lagi saat internet tersambung.' : 'Ayat ${a + 1} dari ${l.length}. Ikuti bacaannya.'),
            ],
          );
        },
      );
}
