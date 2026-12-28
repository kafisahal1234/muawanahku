// Games Islami (src/kuis_level.js, kuis.js, kuis_pemain.js, kuis_juara.js, gi_rumah.js): Beranda, kuis bertingkat, Kuis bersama, papan juara, dan tantangan harian.
// Lulus (paling sedikit 4 dari 6 benar) membuka level berikutnya, menumbuhkan satu dahan pohon, dan memberi 1–3 bintang.
import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';

import 'alat_layar.dart';
import 'bagian.dart';
import 'bagian_kuis.dart';
import 'berkas.dart' show GagalMuat;
import 'data.dart';
import 'harian.dart' show putaranKuis;
import 'kabar.dart';
import 'kebun.dart';
import 'kuis.dart';
import 'layar_baca_kitab.dart';
import 'layar_baca_quran.dart';
import 'layar_dzikir.dart';
import 'layar_fiqih.dart';
import 'layar_kabar.dart' show lembarLapor;
import 'layar_permainan.dart';
import 'layar_petualang.dart';
import 'layar_praktik.dart';
import 'layar_quran.dart';
import 'layar_sholat.dart';
import 'layar_tajwid.dart' show LayarBabTajwid;
import 'layar_tangga.dart';
import 'petualang.dart';
import 'suara_kuis.dart';
import 'tema.dart';

Color _w(TemaKuis t) => Color(t.w);
String get _putaran => putaranKuis(Data.sekarang()).putaran;

/// Halaman aplikasi yang membahas satu soal.
void bukaPelajaran(BuildContext context, (String, Map<String, Object>) b) {
  final (j, x) = b;
  buka<void>(
      context,
      switch (j) {
        'ayat' => LayarQuranAyat(s: x['s'] as int, a: x['a'] as int),
        'asma' => const LayarBacaDzikir(k: 'asmaul-husna'),
        'doa' => LayarBacaDzikir(k: 'doa', s: x['k'] as String, i: x['i'] as int),
        'kitab' => LayarBacaKitab(k: x['k'] as String, n: x['n'] as int),
        'tajwid' => LayarBabTajwid(id: x['id'] as String),
        'quran' => const LayarQuran(),
        'sholat' => const LayarSholat(),
        'praktik' => LayarModulPraktik(id: x['id'] as String),
        _ => LayarSoalFiqih(id: x['id'] as String),
      });
}

/// Memuat soal dan gambar kuis dulu; sesudah sekali terbuka bisa dimainkan tanpa internet.
class MuatKuis extends StatefulWidget {
  const MuatKuis({super.key, required this.judul, required this.warna, required this.isi});
  final String judul;
  final Color warna;
  final Widget Function(BuildContext) isi;

  @override
  State<MuatKuis> createState() => _MuatKuisState();
}

class _MuatKuisState extends State<MuatKuis> {
  String galat = '';
  bool get _siap => IsiKuis.siap && Petualang.siap;

  @override
  void initState() {
    super.initState();
    if (!_siap) _muat();
  }

  Future<void> _muat() async {
    if (galat.isNotEmpty) setState(() => galat = '');
    try {
      await IsiKuis.muat();
      await Petualang.muat();
    } catch (e) {
      debugPrint('kuis: $e');
      galat = e is GagalMuat ? e.pesan : 'Permainan belum bisa dimuat. Periksa internet lalu coba lagi.';
    }
    if (mounted) setState(() {});
  }

  @override
  Widget build(BuildContext context) => _siap
      ? widget.isi(context)
      : Scaffold(
          body: Column(children: [
            ColoredBox(color: widget.warna, child: KepalaKuis(judul: widget.judul)),
            Expanded(child: Center(child: galat.isEmpty ? const CircularProgressIndicator() : Padding(padding: const EdgeInsets.all(16), child: Keadaan(galat, ikon: Icons.wifi_off, aksi: 'Coba lagi', ketuk: _muat)))),
          ]),
        );
}

// ================= BERANDA =================
class LayarKuis extends StatefulWidget {
  const LayarKuis({super.key, this.tab = 'beranda'});
  final String tab;

  @override
  State<LayarKuis> createState() => _LayarKuisState();
}

class _LayarKuisState extends State<LayarKuis> {
  late String tab = widget.tab;
  final gulir = ScrollController();

  @override
  void initState() {
    super.initState();
    PapanKuis.kirimNanti();
  }

  @override
  void dispose() {
    gulir.dispose();
    super.dispose();
  }

  void _ke(String t) {
    if (t == tab) return;
    SuaraKuis.bunyi('ketuk');
    setState(() => tab = t);
    if (gulir.hasClients) gulir.jumpTo(0);
  }

  @override
  Widget build(BuildContext context) => MuatKuis(judul: 'Games Islami', warna: WarnaDasar.hijau, isi: (context) => ValueListenableBuilder(valueListenable: MainKuis.berubah, builder: (context, _, __) => _layar(context)));

  Widget _layar(BuildContext context) {
    final sudah = MainKuis.sudahPilih, mode = MainKuis.mode, balita = mode == 'balita', w = waktuLangit(Data.sekarang()), warna = teksLangit(w);
    final bagian = [('beranda', 'Beranda', Icons.park_outlined, Icons.park), if (!balita) ('tugas', 'Tantangan', Icons.emoji_events_outlined, Icons.emoji_events), ('juara', 'Juara', Icons.leaderboard_outlined, Icons.leaderboard)];
    if (!bagian.any((b) => b.$1 == tab)) tab = 'beranda';
    return SuasanaKuis(
      lagu: 'rumah',
      child: Scaffold(
        body: ListView(
          key: const Key('kuis-rumah'),
          controller: gulir,
          padding: EdgeInsets.only(bottom: 24 + (sudah ? 0 : MediaQuery.paddingOf(context).bottom)),
          children: [
            Langit(
              waktu: w,
              child: Padding(
                padding: const EdgeInsets.only(bottom: 44),
                child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                  KepalaKuis(judul: tab == 'beranda' || !sudah ? 'Games Islami' : bagian.firstWhere((b) => b.$1 == tab).$2, warna: warna),
                  if (sudah && tab == 'beranda') _Pemain(warna: warna),
                ]),
              ),
            ),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: AnimatedSwitcher(
                duration: gerak(context, 220),
                child: KeyedSubtree(
                  key: ValueKey('$tab$mode$sudah${MainKuis.idPemain}'),
                  child: !sudah ? const _PilihAwal() : switch (tab) { 'tugas' => const _TabTugas(), 'juara' => TabJuara(main: () => _ke('beranda')), _ => const _TabBeranda() },
                ),
              ),
            ),
          ],
        ),
        bottomNavigationBar: !sudah
            ? null
            : NavigationBar(
                height: 68,
                backgroundColor: Warna.kartu,
                indicatorColor: const Wl(0xFFFFE9AE),
                selectedIndex: bagian.indexWhere((b) => b.$1 == tab),
                onDestinationSelected: (i) => _ke(bagian[i].$1),
                destinations: [
                  for (final (id, n, i, a) in bagian)
                    NavigationDestination(
                      key: Key('kuis-tab-$id'),
                      icon: Badge(isLabelVisible: id == 'tugas' && MainKuis.sisaMisi + Petualang.sisaTujuh > 0, label: Text('${MainKuis.sisaMisi + Petualang.sisaTujuh}'), child: Icon(i)),
                      selectedIcon: Icon(a, color: const Wt(0xFF6A4700)),
                      label: n,
                    ),
                ],
              ),
      ),
    );
  }
}

class _Pemain extends StatelessWidget {
  const _Pemain({required this.warna});
  final Color warna;

  @override
  Widget build(BuildContext context) {
    final g = pangkatDari(MainKuis.poin);
    return Semantics(
      button: true,
      label: 'Pemain ${MainKuis.namaPemain}, pangkat ${g.nama}. Ganti atau tambah nama',
      excludeSemantics: true,
      child: InkWell(
        key: const Key('kuis-pemain'),
        onTap: () {
          SuaraKuis.bunyi('ketuk');
          lembarPemain(context);
        },
        child: Padding(
          padding: const EdgeInsets.fromLTRB(16, 4, 16, 2),
          child: Row(children: [
            Emblem(g, s: 50),
            const SizedBox(width: 12),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Row(children: [
                  Flexible(child: Text(MainKuis.namaPemain, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800, color: warna))),
                  Icon(Icons.expand_more, size: 22, color: warna),
                ]),
                const SizedBox(height: 4),
                ConstrainedBox(constraints: const BoxConstraints(maxWidth: 210), child: ClipRRect(borderRadius: BorderRadius.circular(8), child: LinearProgressIndicator(value: g.isi.clamp(.04, 1).toDouble(), minHeight: 8, color: const Color(0xFFE59A1C), backgroundColor: const Color(0x80FFFFFF)))),
                const SizedBox(height: 4),
                Text('${g.nama}, ${ribuan(MainKuis.poin)} poin', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600, color: warna)),
              ]),
            ),
          ]),
        ),
      ),
    );
  }
}

class _PilihAwal extends StatelessWidget {
  const _PilihAwal();

  @override
  Widget build(BuildContext context) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        const Text('Siapa yang mau main hari ini?', style: TextStyle(fontSize: 28, height: 1.2, fontWeight: FontWeight.w800)),
        const SizedBox(height: 4),
        const Text('Bisa diganti kapan saja.', style: TextStyle(fontSize: 16, color: Warna.redup)),
        const SizedBox(height: 18),
        for (var i = 0; i < 4; i += 2)
          Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: Row(spacing: 12, children: [
              for (final (k, m) in modeKuis.sublist(i, i + 2).indexed)
                Expanded(
                  child: TweenAnimationBuilder<double>(
                    tween: Tween(begin: 0, end: 1),
                    duration: gerak(context, 420 + (i + k) * 110),
                    curve: Curves.easeOutBack,
                    builder: (_, v, a) => Opacity(opacity: v.clamp(0, 1).toDouble(), child: Transform.translate(offset: Offset(0, 28 * (1 - v)), child: a)),
                    child: TekanKuis(
                      key: Key('mode-${m.id}'),
                      label: m.n,
                      ketuk: () => _aturMode(m),
                      child: Container(
                        height: 178,
                        padding: const EdgeInsets.fromLTRB(8, 14, 8, 16),
                        decoration: BoxDecoration(color: Color(m.w), borderRadius: BorderRadius.circular(30), boxShadow: [BoxShadow(color: gelapkan(Color(m.w)), offset: const Offset(0, 6))]),
                        child: Column(mainAxisAlignment: MainAxisAlignment.end, children: [
                          Expanded(child: SvgPicture.string(svgMode(m.id), excludeFromSemantics: true)),
                          const SizedBox(height: 8),
                          Text(m.n, style: const TextStyle(fontSize: 21, fontWeight: FontWeight.w800, color: Colors.white)),
                        ]),
                      ),
                    ),
                  ),
                ),
            ]),
          ),
      ]);
}

void _aturMode(Mode m) {
  SuaraKuis.bunyi('pilih');
  SuaraKuis.bicara('${m.n}.');
  MainKuis.aturMode(m.id);
}

/// Satu baris tipis pilihan mode: Balita, Anak-anak, Remaja, Dewasa.
class PilihMode extends StatelessWidget {
  const PilihMode({super.key});

  @override
  Widget build(BuildContext context) {
    final kini = MainKuis.sudahPilih ? MainKuis.mode : '';
    return Container(
      margin: const EdgeInsets.only(bottom: 18),
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(18)),
      child: Row(children: [
        for (final m in modeKuis)
          Expanded(
            child: Semantics(
              button: true,
              selected: kini == m.id,
              child: InkWell(
                key: Key('ganti-mode-${m.id}'),
                borderRadius: BorderRadius.circular(14),
                onTap: kini == m.id ? null : () => _aturMode(m),
                child: AnimatedContainer(
                  duration: gerak(context, 200),
                  height: 46,
                  alignment: Alignment.center,
                  decoration: BoxDecoration(color: kini == m.id ? Color(m.w) : Color(m.w).withValues(alpha: 0), borderRadius: BorderRadius.circular(14)),
                  child: FittedBox(fit: BoxFit.scaleDown, child: Text(m.n, style: TextStyle(fontSize: 14, fontWeight: FontWeight.w800, color: kini == m.id ? Colors.white : Warna.tinta))),
                ),
              ),
            ),
          ),
      ]),
    );
  }
}

void mainkanKuis(BuildContext context, String t, int l) {
  SuaraKuis.bunyi('pilih');
  SuaraKuis.sorak('mulai');
  buka<void>(context, LayarMainKuis(t: t, l: l));
}

/// Tema dan level yang ditawarkan untuk dilanjutkan; null bila semua level sudah lulus.
({TemaKuis t, int l, bool baru})? _lanjutan() {
  final tm = [for (final id in temaMode(MainKuis.mode)) temaDari(id)], baru = !tm.any((t) => MainKuis.lulus(t.id) > 0), akhir = '${MainKuis.data['akhir'] ?? ''}';
  final t = tm.where((t) => t.id == akhir && MainKuis.berikut(t.id) > 0).firstOrNull ?? (baru ? temaDari(temaAwal[MainKuis.mode]!) : null) ?? tm.where((t) => MainKuis.berikut(t.id) > 0).firstOrNull;
  return t == null ? null : (t: t, l: MainKuis.berikut(t.id), baru: baru);
}

class KartuLanjut extends StatelessWidget {
  const KartuLanjut({super.key});

  @override
  Widget build(BuildContext context) {
    final x = _lanjutan(), w = x == null ? Color(temaCampur.w) : _w(x.t);
    final (kecil, judul, ket, tombol) = x == null ? ('Semua level sudah lulus', 'Main campuran', '6 soal dari semua tema', 'Main') : (x.baru ? 'Mulai dari sini' : 'Lanjutkan', x.t.n, 'Level ${x.l}: ${x.t.lv[x.l - 1]}', x.baru ? 'Mulai main' : 'Main');
    return TekanKuis(
      key: const Key('kuis-lanjutkan'),
      label: '$kecil: $judul, $ket',
      ketuk: () => mainkanKuis(context, x?.t.id ?? 'campur', x?.l ?? 0),
      child: Container(
        constraints: const BoxConstraints(minHeight: 188),
        clipBehavior: Clip.antiAlias,
        decoration: BoxDecoration(color: w, borderRadius: BorderRadius.circular(28), boxShadow: [BoxShadow(color: gelapkan(w), offset: const Offset(0, 6))]),
        child: Stack(children: [
          const Positioned(right: -26, bottom: -34, child: CircleAvatar(radius: 88, backgroundColor: Color(0x2BFFFFFF))),
          Positioned(right: 8, bottom: 4, child: Pohon(x?.t.id ?? 'doa', bt: x == null ? const [3, 3, 3, 3, 3] : MainKuis.semuaBintang(x.t.id), lebar: 138, bayangan: true)),
          Padding(
            padding: const EdgeInsets.fromLTRB(20, 18, 132, 18),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(kecil, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: Colors.white)),
              Text(judul, style: const TextStyle(fontSize: 25, height: 1.2, fontWeight: FontWeight.w800, color: Colors.white)),
              const SizedBox(height: 4),
              Text(ket, style: const TextStyle(fontSize: 15, height: 1.35, color: Colors.white)),
              const SizedBox(height: 14),
              IgnorePointer(child: TombolKuis(tombol, ikon: Icons.play_arrow_rounded, lebar: false, kecil: true, ketuk: () {})),
            ]),
          ),
        ]),
      ),
    );
  }
}

class _TabBeranda extends StatelessWidget {
  const _TabBeranda();

  @override
  Widget build(BuildContext context) {
    final hs = KuisBersama.hasil(_putaran);
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      const PilihMode(),
      const PintuTangga(),
      const SizedBox(height: 16),
      const KartuLanjut(),
      const SizedBox(height: 22),
      BarisMain(key: const Key('pintu-rak'), judul: 'Kuis bertingkat', ket: 'Pilih tema, lalu naik level', gambar: 'bintang', warna: const Color(0xFF0E6B5D), ketuk: () => buka<void>(context, const LayarRakKuis())),
      BarisMain(key: const Key('pintu-bersama'), judul: 'Kuis bersama', ket: hs != null ? 'Skormu ${hs.skor} dari $jumlahBersama' : 'Lima soal yang sama untuk semua', gambar: 'matahari', warna: const Color(0xFF9A6A0B), ketuk: () => buka<void>(context, const LayarKuisBersama())),
      BarisMain(key: const Key('pintu-main'), judul: 'Permainan', ket: 'Sambung ayat, panen buah, dan lainnya', gambar: 'bola', warna: const Color(0xFF6E3A86), ketuk: () => buka<void>(context, const LayarRakMain())),
      if (MainKuis.mode != 'balita') ...[
        BarisMain(key: const Key('pintu-peta'), judul: 'Petualangan', ket: '14 perhentian yang dipandu, ${Petualang.selesaiPeta} sudah kamu lewati', gambar: 'masjid', warna: const Color(0xFF1E7564), ketuk: () => buka<void>(context, const LayarPeta())),
        BarisMain(key: const Key('pintu-cerita'), judul: 'Cerita pilihan', ket: 'Kamu yang menentukan jalan ceritanya', gambar: 'bulan', warna: const Color(0xFF7A3B62), ketuk: () => buka<void>(context, const LayarCeritaPilihan())),
        BarisMain(key: const Key('pintu-praktik'), judul: 'Praktik ibadah', ket: 'Wudhu, tayammum, sholat: tonton, susun, kerjakan', gambar: 'air', warna: const Color(0xFF0E7490), ketuk: () => buka<void>(context, const LayarPraktik())),
        BarisMain(key: const Key('pintu-pilah'), judul: 'Pilah kartu', ket: 'Seret ke keranjang yang tepat', gambar: 'tas', warna: const Color(0xFFC2571A), ketuk: () => buka<void>(context, const LayarPilahKartu())),
        BarisMain(key: const Key('pintu-sim'), judul: 'Simulasi', ket: 'Wudhu, waktu sholat, dan anggota sujud', gambar: 'matahari', warna: const Color(0xFF1C7FA6), ketuk: () => buka<void>(context, const LayarSimulasi())),
      ],
      BarisMain(key: const Key('pintu-campur'), judul: 'Main campuran', ket: '6 soal dari tema yang sudah terbuka', gambar: 'pelangi', warna: Color(temaCampur.w), ketuk: () => mainkanKuis(context, 'campur', 0)),
      if (MainKuis.poin > 0) ...[const SizedBox(height: 8), const BarisJuaraKuis()],
    ]);
  }
}

/// Baris besar bergambar menuju satu permainan.
class BarisMain extends StatelessWidget {
  const BarisMain({super.key, required this.judul, required this.ket, required this.gambar, required this.warna, required this.ketuk});
  final String judul, ket, gambar;
  final Color warna;
  final VoidCallback ketuk;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(bottom: 12),
        child: TekanKuis(
          label: '$judul, $ket',
          ketuk: () {
            SuaraKuis.bunyi('pilih');
            ketuk();
          },
          child: Container(
            constraints: const BoxConstraints(minHeight: 84),
            padding: const EdgeInsets.all(12),
            decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(24), boxShadow: const [BoxShadow(color: Wg(0xFFDCE6E0), offset: Offset(0, 4))]),
            child: Row(children: [
              Container(width: 60, height: 60, alignment: Alignment.center, decoration: BoxDecoration(color: warna.withValues(alpha: .16), borderRadius: BorderRadius.circular(18)), child: Gb(gambar, s: 46)),
              const SizedBox(width: 14),
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(judul, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800)), Text(ket, style: const TextStyle(fontSize: 14, height: 1.35, color: Warna.redup))])),
              const Icon(Icons.chevron_right, color: Warna.redup),
            ]),
          ),
        ),
      );
}

// ================= KUIS BERTINGKAT =================
const _gambarTema = {'hitungku': ('apel', 'balon'), 'hewanku': ('singa', 'kupu'), 'warnaku': ('pelangi', 'balon'), 'inggris': ('buku', 'bus'), 'tahukah': ('roket', 'bumi')};

class LayarRakKuis extends StatelessWidget {
  const LayarRakKuis({super.key});

  @override
  Widget build(BuildContext context) => MuatKuis(
        judul: 'Kuis bertingkat',
        warna: const Color(0xFF0E6B5D),
        isi: (context) => ValueListenableBuilder(
          valueListenable: MainKuis.berubah,
          builder: (context, _, __) => RangkaKuis(
            judul: 'Kuis bertingkat',
            warna: const Color(0xFF0E6B5D),
            lagu: 'rumah',
            kunciIsi: const Key('kuis-rak'),
            atas: const Text('Pilih isinya, lalu naiki levelnya satu per satu.', style: TextStyle(fontSize: 15.5)),
            isi: [
              const PilihMode(),
              const KartuLanjut(),
              for (final (i, (judul, isi)) in rakTema[MainKuis.mode]!.indexed) ...[
                Padding(padding: const EdgeInsets.fromLTRB(2, 24, 2, 12), child: Text(judul, style: const TextStyle(fontSize: 18.5, fontWeight: FontWeight.w800))),
                _kisi(context, [for (final id in isi) temaDari(id), if (i == 0) temaCampur]),
              ],
            ],
          ),
        ),
      );

  Widget _kisi(BuildContext context, List<TemaKuis> l) => LayoutBuilder(builder: (context, b) {
        final kolom = b.maxWidth > 560 ? 3 : 2, w = (b.maxWidth - 12 * (kolom - 1)) / kolom;
        return Wrap(spacing: 12, runSpacing: 14, children: [for (final t in l) SizedBox(width: w, child: _kartu(context, t))]);
      });

  Widget _kartu(BuildContext context, TemaKuis t) {
    final campur = t.id == 'campur', n = MainKuis.lulus(t.id), w = _w(t), g = _gambarTema[t.id];
    return TekanKuis(
      key: Key('tema-${t.id}'),
      label: campur ? 'Campuran, soal dari semua tema' : '${t.n}, $n dari 5 level lulus',
      ketuk: () {
        if (campur) return mainkanKuis(context, 'campur', 0);
        SuaraKuis.bunyi('daun');
        buka<void>(context, LayarTemaKuis(t: t.id));
      },
      child: Container(
        height: 156,
        clipBehavior: Clip.antiAlias,
        decoration: BoxDecoration(color: w, borderRadius: BorderRadius.circular(24), boxShadow: [BoxShadow(color: gelapkan(w), offset: const Offset(0, 5))]),
        child: Stack(children: [
          const Positioned(right: -14, bottom: -22, child: CircleAvatar(radius: 56, backgroundColor: Color(0x2BFFFFFF))),
          if (g != null) ...[
            Positioned(right: 50, bottom: 10, child: Gb(g.$2, s: 44, putar: -.16)),
            Positioned(right: 8, bottom: 10, child: Gb(g.$1, s: 64, putar: .12)),
          ] else
            Positioned(right: 2, bottom: 2, child: Pohon(campur ? 'doa' : t.id, bt: campur ? const [1, 2, 3, 1, 2] : MainKuis.semuaBintang(t.id), bayangan: !campur)),
          Padding(
            padding: const EdgeInsets.all(14),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(t.n, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 18, height: 1.2, fontWeight: FontWeight.w800, color: Colors.white)),
              if (campur) const Padding(padding: EdgeInsets.only(top: 3, right: 40), child: Text('Soal dari semua tema', style: TextStyle(fontSize: 13.5, height: 1.3, color: Colors.white))),
              const Spacer(),
              if (!campur)
                for (var k = 5; k >= 1; k--) Container(width: 22, height: 7, margin: const EdgeInsets.only(top: 4), decoration: BoxDecoration(color: MainKuis.bintang(t.id, k) > 0 ? kuningKuis : const Color(0x4DFFFFFF), borderRadius: BorderRadius.circular(5))),
            ]),
          ),
        ]),
      ),
    );
  }
}

/// Lima level satu tema dengan pohonnya.
class LayarTemaKuis extends StatelessWidget {
  const LayarTemaKuis({super.key, required this.t});
  final String t;

  @override
  Widget build(BuildContext context) => ValueListenableBuilder(
        valueListenable: MainKuis.berubah,
        builder: (context, _, __) {
          final x = temaDari(t), n = MainKuis.lulus(t), sb = MainKuis.semuaBintang(t), bt = sb.fold(0, (a, b) => a + b);
          final (pohon, qs, qa, ayat) = tanamanTema[t] ?? tanamanTema['doa']!;
          return RangkaKuis(
            judul: x.n,
            warna: _w(x),
            lagu: 'rumah',
            kunciIsi: const Key('kuis-tema'),
            atas: Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(n == 5 ? 'Semua level lulus' : '$n dari 5 level lulus', style: const TextStyle(fontSize: 21, height: 1.25, fontWeight: FontWeight.w800)),
                  const SizedBox(height: 3),
                  Text('$bt dari 15 bintang', style: const TextStyle(fontSize: 15)),
                  TextButton(
                    onPressed: () => bukaPelajaran(context, ('ayat', {'s': qs, 'a': qa})),
                    style: TextButton.styleFrom(foregroundColor: Colors.white, padding: EdgeInsets.zero, alignment: Alignment.centerLeft, minimumSize: const Size(0, 44)),
                    child: Text('Pohon $pohon, QS. $ayat', style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600, decoration: TextDecoration.underline, decorationColor: Colors.white)),
                  ),
                ]),
              ),
              PohonGoyang(t, bt: sb, saatGoyang: () {
                SuaraKuis.bunyi('daun');
                SuaraKuis.getar();
              }),
            ]),
            isi: [for (var l = 1; l <= 5; l++) _level(context, x, l)],
          );
        },
      );

  Widget _level(BuildContext context, TemaKuis x, int l) {
    final b = MainKuis.bintang(t, l), buka = MainKuis.terbuka(t, l), kini = buka && b == 0, w = _w(x), teks = kini ? Colors.white : buka ? Warna.tinta : Warna.redup;
    return Padding(
      padding: const EdgeInsets.only(bottom: 14),
      child: TekanKuis(
        key: Key('level-$l'),
        label: 'Level $l, ${x.lv[l - 1]}${b > 0 ? ', $b bintang' : buka ? '' : ', masih terkunci'}',
        ketuk: () {
          if (buka) return mainkanKuis(context, t, l);
          SuaraKuis.bunyi('batal');
          pesan(context, 'Lulus level ${l - 1} dulu');
        },
        child: Container(
          constraints: const BoxConstraints(minHeight: 84),
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
          decoration: BoxDecoration(
            color: kini ? w : buka ? Warna.kartu : null,
            borderRadius: BorderRadius.circular(22),
            border: buka ? null : Border.all(color: Warna.rel, width: 2),
            boxShadow: buka ? [BoxShadow(color: kini ? gelapkan(w) : const Wg(0xFFDCE6E0), offset: const Offset(0, 4))] : null,
          ),
          child: Row(children: [
            Container(width: 52, height: 52, alignment: Alignment.center, decoration: BoxDecoration(color: kini ? const Color(0x33FFFFFF) : b > 0 ? w : Warna.garisTipis, borderRadius: BorderRadius.circular(17)), child: buka ? Text('$l', style: const TextStyle(fontSize: 24, fontWeight: FontWeight.w800, color: Colors.white)) : const Icon(Icons.lock_outline, color: Warna.redup)),
            const SizedBox(width: 14),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, spacing: 3, children: [
                Text(x.lv[l - 1], style: TextStyle(fontSize: 17, height: 1.25, fontWeight: FontWeight.w800, color: teks)),
                if (b > 0) BarisBintang(b) else Text(buka ? '$soalSelevel soal' : 'Lulus level ${l - 1} dulu', style: TextStyle(fontSize: 14, color: kini ? Colors.white : Warna.redup)),
              ]),
            ),
            if (kini) const IgnorePointer(child: TombolKuis('Main', lebar: false, kecil: true, ketuk: _kosong)) else if (buka) Text('Ulangi', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800, color: Color.lerp(w, Warna.tinta, .2))),
          ]),
        ),
      ),
    );
  }
}

void _kosong() {}

// ================= BERMAIN =================
class LayarMainKuis extends StatelessWidget {
  const LayarMainKuis({super.key, required this.t, required this.l, this.benih});
  final String t;
  final int l;
  final int? benih; // tetap saat diuji

  @override
  Widget build(BuildContext context) => MuatKuis(judul: temaDari(t).n, warna: _w(temaDari(t)), isi: (_) => _Main(key: ValueKey('$t$l'), t: t, l: l, benih: benih));
}

class _Main extends StatefulWidget {
  const _Main({super.key, required this.t, required this.l, this.benih});
  final String t;
  final int l;
  final int? benih;

  @override
  State<_Main> createState() => _MainState();
}

typedef _Hasil = ({int n, int b, bool baru, String naik, bool misi, List<int> lama});

class _MainState extends State<_Main> {
  late String t = widget.t;
  late int l = widget.l;
  late List<SoalKuis> soal = _susun();
  List<JawabKuis?> jw = List.filled(soalSelevel, null);
  int i = 0, run = 0, maks = 0, poin = 0, dapat = 0;
  bool bantu = true;
  List<int> hilang = const [];
  _Hasil? hasil;
  final gulir = ScrollController();
  Timer? _baca;

  List<SoalKuis> _susun() => susunSoal(t, l, widget.benih ?? DateTime.now().millisecondsSinceEpoch & 0x7fffffff, mode: MainKuis.mode, lihat: MainKuis.lihat, terbuka: MainKuis.terbuka);

  @override
  void initState() {
    super.initState();
    _bacakan();
  }

  @override
  void dispose() {
    _baca?.cancel();
    gulir.dispose();
    super.dispose();
  }

  /// Soal langsung dibacakan bila ada rekamannya dan suara orang menyala.
  void _bacakan() {
    _baca?.cancel();
    final q = soal[i];
    _baca = Timer(const Duration(milliseconds: 550), () => SuaraKuis.bicara(q.ucap ?? q.t));
  }

  void _ulang(String tema, int level) {
    SuaraKuis.bunyi('pilih');
    SuaraKuis.sorak('lagi');
    setState(() {
      t = tema;
      l = level;
      soal = _susun();
      jw = List.filled(soal.length, null);
      i = run = maks = poin = dapat = 0;
      bantu = true;
      hilang = const [];
      hasil = null;
    });
    if (gulir.hasClients) gulir.jumpTo(0);
    _bacakan();
  }

  void _jawab(JawabKuis j) {
    if (jw[i] != null) return;
    _baca?.cancel();
    final q = soal[i];
    setState(() {
      jw[i] = j;
      if (j.ok) {
        run++;
        if (run > maks) maks = run;
        dapat = 10 + (run >= 3 ? 5 : 0);
        poin += dapat;
      } else {
        run = 0;
        dapat = 0;
      }
    });
    SuaraKuis.getar(!j.ok);
    if (j.ok) {
      SuaraKuis.bunyi('benar', run);
      if (SuaraKuis.ada(q.sebut)) {
        SuaraKuis.bicara(q.sebut, 350);
      } else {
        SuaraKuis.sorakBenar(run);
      }
      MainKuis.catatMisi('r', run);
    } else {
      SuaraKuis.bunyi('salah');
      SuaraKuis.semangat();
    }
    if (q.lanjutan) SuaraKuis.bacaNanti(q.buka!.$2['s'] as int, (q.buka!.$2['a'] as int) + 1, j.ok ? 1500 : 1100);
    MainKuis.catatLihat(q.kunci);
  }

  void _lanjut() {
    SuaraKuis.hentiAyat();
    SuaraKuis.bunyi('ketuk');
    if (i < soal.length - 1) {
      setState(() {
        i++;
        hilang = const [];
      });
      if (gulir.hasClients) gulir.jumpTo(0);
      _bacakan();
      return;
    }
    final n = jw.where((j) => j?.ok ?? false).length, b = bintangDari(n, soal.length), campur = t == 'campur', lama = MainKuis.semuaBintang(t), baru = !campur && b > 0 && MainKuis.bintang(t, l) == 0;
    if (!campur) MainKuis.catatBintang(t, l, b);
    final naik = MainKuis.catatMain(poin);
    if (b > 0 && !campur) MainKuis.catatMisi('l');
    setState(() => hasil = (n: n, b: b, baru: baru, naik: naik, misi: MainKuis.klaimMisi(), lama: lama));
    if (gulir.hasClients) gulir.jumpTo(0);
  }

  void _bantu() {
    SuaraKuis.bunyi('daun');
    final salah = [for (var k = 0; k < soal[i].opsi.length; k++) if (k != soal[i].benar) k]..shuffle();
    setState(() {
      bantu = false;
      hilang = salah.take(2).toList();
    });
  }

  @override
  Widget build(BuildContext context) {
    final x = temaDari(t), campur = t == 'campur', judul = campur ? 'Campuran' : '${x.n}, level $l', h = hasil;
    if (h != null) return HasilKuis(key: ValueKey('hasil$t$l'), judul: judul, warna: _w(x), t: t, l: l, soal: soal, jw: jw, poin: poin, maks: maks, h: h, ulang: _ulang, gulir: gulir);
    final q = soal[i], j = jw[i], benar = jw.where((j) => j?.ok ?? false).length;
    return RangkaKuis(
      judul: judul,
      warna: _w(x),
      gulir: gulir,
      kunciIsi: const Key('kuis-main'),
      kanan: run >= 2 ? BeruntunKuis(run) : null,
      ruas: [for (final (k, y) in jw.indexed) y != null ? (y.ok ? 'ok' : 'no') : k == i ? 'kini' : ''],
      atas: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        TanyaKuis(q, sudah: j != null),
        Align(alignment: Alignment.centerRight, child: ExcludeSemantics(child: PohonMain(tema: campur ? 'doa' : t, bt: campur ? const [0, 0, 0, 0, 0] : MainKuis.semuaBintang(t), isi: campur ? (benar > 0 ? (0, .4 + benar / 10) : null) : (l - 1, benar > 0 ? .25 + benar * .12 : 0), tambah: j != null && j.ok ? dapat : 0, ke: i))),
      ]),
      isi: [
        AnimatedSwitcher(duration: gerak(context, 260), child: KeyedSubtree(key: ValueKey('$i${q.kunci}'), child: JawabanKuis(q: q, jw: j, hilang: hilang, jawab: _jawab))),
        if (q.k == 'p' && j == null && bantu && q.opsi.length > 3)
          Padding(
            padding: const EdgeInsets.only(top: 18),
            child: TextButton(
              key: const Key('kuis-bantu'),
              onPressed: _bantu,
              style: TextButton.styleFrom(minimumSize: const Size.fromHeight(52), foregroundColor: Warna.hijau),
              child: const Column(children: [Text('Hilangkan 2 jawaban salah', style: TextStyle(fontSize: 15.5, fontWeight: FontWeight.w800)), Text('1 kali tiap level', style: TextStyle(fontSize: 13, color: Warna.redup))]),
            ),
          ),
      ],
      bawah: j == null
          ? null
          : KakiKuis(
              key: ValueKey('kaki$i'),
              ok: j.ok,
              judul: j.ok ? pujiKuis(i, run) : 'Belum tepat',
              kanan: j.ok ? '+$dapat poin' : '',
              isi: q.j.isNotEmpty ? q.j : !j.ok && q.k == 'p' ? 'Jawabannya ditandai hijau.' : '',
              sumber: q.s,
              ayat: q.lanjutan ? (q.buka!.$2['s'] as int, (q.buka!.$2['a'] as int) + 1) : null,
              teksLanjut: i < soal.length - 1 ? 'Lanjut' : 'Lihat hasil',
              lanjut: _lanjut,
            ),
    );
  }
}

/// Kalimat berlatar kuning: naik tingkat, dahan tumbuh, tugas selesai.
Widget kabarNaik(String a, String b) => Container(
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      decoration: BoxDecoration(color: const Wl(0xFFFFF3CF), borderRadius: BorderRadius.circular(18)),
      child: Text.rich(TextSpan(children: [TextSpan(text: a), TextSpan(text: b, style: const TextStyle(fontWeight: FontWeight.w800))]), textAlign: TextAlign.center, style: const TextStyle(fontSize: 16, height: 1.4)),
    );

/// Tiga angka di layar hasil.
class AngkaHasil extends StatelessWidget {
  const AngkaHasil(this.isi, {super.key});
  final List<(String, int, String)> isi;

  @override
  Widget build(BuildContext context) => Row(children: [
        for (final (n, v, awal) in isi)
          Expanded(child: Column(children: [Text(n, style: const TextStyle(fontSize: 13.5, color: Colors.white)), AngkaNaik(v, awal: awal, gaya: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800, color: Colors.white))])),
      ]);
}

class HasilKuis extends StatefulWidget {
  const HasilKuis({super.key, required this.judul, required this.warna, required this.t, required this.l, required this.soal, required this.jw, required this.poin, required this.maks, required this.h, required this.ulang, this.gulir});
  final String judul, t;
  final Color warna;
  final int l, poin, maks;
  final List<SoalKuis> soal;
  final List<JawabKuis?> jw;
  final _Hasil h;
  final void Function(String, int) ulang;
  final ScrollController? gulir;

  @override
  State<HasilKuis> createState() => _HasilKuisState();
}

class _HasilKuisState extends State<HasilKuis> {
  bool tumbuh = false; // pohon tampil seperti sebelum main, lalu tumbuh
  Timer? _t;

  @override
  void initState() {
    super.initState();
    _t = Timer(const Duration(milliseconds: 550), () => setState(() => tumbuh = true));
  }

  @override
  void dispose() {
    _t?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final (:n, :b, :baru, :naik, :misi, :lama) = widget.h;
    final t = widget.t, l = widget.l, campur = t == 'campur', lagi = !campur && b > 0 && l < 5;
    final salah = [for (final (i, q) in widget.soal.indexed) if (!(widget.jw[i]?.ok ?? false)) q];
    return Stack(children: [
      RangkaKuis(
        judul: widget.judul,
        warna: widget.warna,
        gulir: widget.gulir,
        kunciIsi: const Key('kuis-hasil-layar'),
        atas: Column(children: [
          if (!campur) Pohon(t, bt: tumbuh ? MainKuis.semuaBintang(t) : lama, lebar: 150),
          RayakanKuis(b, naik: naik.isNotEmpty),
          const SizedBox(height: 6),
          Text(b == 3 ? 'MasyaAllah, benar semua' : b > 0 ? (campur ? 'Bagus, terus belajar' : 'Level $l lulus') : 'Sedikit lagi', key: const Key('kuis-judul-hasil'), textAlign: TextAlign.center, style: const TextStyle(fontSize: 26, height: 1.2, fontWeight: FontWeight.w800)),
          const SizedBox(height: 4),
          Text('$n dari ${widget.soal.length} benar${b > 0 ? '' : '. Perlu ${soalSelevel - 2} benar untuk ${campur ? 'dapat bintang' : 'lulus'}'}.', textAlign: TextAlign.center, style: const TextStyle(fontSize: 15.5)),
          const Padding(padding: EdgeInsets.symmetric(vertical: 14), child: Divider(color: Color(0x47FFFFFF), height: 1)),
          AngkaHasil([('Poin', widget.poin, '+'), ('Beruntun', widget.maks, ''), ('Total poin', MainKuis.poin, '')]),
        ]),
        isi: [
          if (naik.isNotEmpty) kabarNaik('Naik tingkat: ', naik) else if (baru && l < 5) kabarNaik('Satu dahan tumbuh. Level ${l + 1} terbuka: ', temaDari(t).lv[l]),
          if (misi) kabarNaik('Tugas kebun hari ini selesai: ', '+$hadiahMisi poin'),
          const BarisJuaraKuis(),
          const SizedBox(height: 14),
          TombolKuis(lagi ? 'Main level ${l + 1}' : b > 0 ? 'Main lagi' : 'Coba lagi', key: const Key('kuis-lagi'), ketuk: () => widget.ulang(t, lagi ? l + 1 : l)),
          const SizedBox(height: 6),
          TextButton(
            style: TextButton.styleFrom(minimumSize: const Size.fromHeight(50), foregroundColor: Warna.hijau, textStyle: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
            onPressed: lagi && b < 3 ? () => widget.ulang(t, l) : () => Navigator.of(context).maybePop(),
            child: Text(lagi && b < 3 ? 'Ulangi untuk 3 bintang' : campur ? 'Pilih tema' : 'Lihat semua level'),
          ),
          if (!temaUmum.contains(t)) const Padding(padding: EdgeInsets.only(top: 6), child: Text('Bukan fatwa. Jika ada yang keliru atau belum jelas, silakan tanyakan kepada orang yang lebih paham.', textAlign: TextAlign.center, style: TextStyle(fontSize: 13.5, color: Warna.redup))),
          if (salah.isNotEmpty) const Padding(padding: EdgeInsets.fromLTRB(2, 22, 2, 12), child: Text('Pelajari yang belum tepat', style: TextStyle(fontSize: 18.5, fontWeight: FontWeight.w800))),
          for (final q in salah) UlasSoal(q),
        ],
      ),
      if (b == 3) const Positioned.fill(child: Kelopak()),
    ]);
  }
}

/// Soal yang belum tepat beserta jawabannya dan pintu ke pelajarannya.
class UlasSoal extends StatelessWidget {
  const UlasSoal(this.q, {super.key});
  final SoalKuis q;

  @override
  Widget build(BuildContext context) {
    final a = q.jawaban;
    TextStyle arab(double s) => TextStyle(fontFamily: 'LPMQ', fontFamilyFallback: const ['Naskh'], fontSize: s, height: 1.8);
    return Container(
      width: double.infinity,
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(20)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, spacing: 6, children: [
        Text(q.t, style: const TextStyle(fontSize: 16, height: 1.4, fontWeight: FontWeight.w700)),
        if (q.ar != null) SizedBox(width: double.infinity, child: Text(q.ar!, textDirection: TextDirection.rtl, style: arab(22))),
        if (a.isNotEmpty)
          Container(width: double.infinity, padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8), decoration: BoxDecoration(color: const Wl(0xFFDDF5E6), borderRadius: BorderRadius.circular(12)), child: Text(a, textDirection: arabSaja(a) ? TextDirection.rtl : null, style: arabSaja(a) ? arab(22) : const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)))
        else if (q.k == 'u')
          for (final (i, o) in q.o.indexed) Text('${i + 1}. $o', style: const TextStyle(fontSize: 15.5))
        else
          for (final (c, d) in q.pas) Row(children: [Expanded(child: Text(c, style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w700))), Expanded(child: Text(d, style: const TextStyle(fontSize: 15.5)))]),
        if (q.j.isNotEmpty) Text(q.j, style: const TextStyle(fontSize: 15, height: 1.5)),
        if (q.s.isNotEmpty) Text(q.s, style: const TextStyle(fontSize: 13, color: Warna.redup)),
        if (q.buka case final b?) TextButton.icon(onPressed: () => bukaPelajaran(context, b), iconAlignment: IconAlignment.end, icon: const Icon(Icons.chevron_right, size: 20), label: const Text('Pelajari'), style: TextButton.styleFrom(padding: EdgeInsets.zero, minimumSize: const Size(0, 44), textStyle: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w800))),
      ]),
    );
  }
}

// ================= KUIS BERSAMA =================
class LayarKuisBersama extends StatefulWidget {
  const LayarKuisBersama({super.key});

  @override
  State<LayarKuisBersama> createState() => _LayarKuisBersamaState();
}

class _LayarKuisBersamaState extends State<LayarKuisBersama> {
  final pt = _putaran;
  final gulir = ScrollController();
  static const warna = Color(0xFF0E6B5D);
  bool main = false, raya = false, muat = true, lalu = false;
  int i = 0, mulai = 0;
  List<int?> jawab = List.filled(jumlahBersama, null);

  @override
  void initState() {
    super.initState();
    _papan();
  }

  @override
  void dispose() {
    gulir.dispose();
    super.dispose();
  }

  Future<void> _papan() async {
    try {
      await Toko.i.siapkan(const ['santriEdit', 'staffEdit']);
      await KuisBersama.muat();
    } catch (e) {
      debugPrint('papan kuis: $e');
    }
    if (mounted) setState(() => muat = false);
  }

  void _mulai() {
    SuaraKuis.bunyi('pilih');
    SuaraKuis.sorak('mulai');
    setState(() {
      main = true;
      i = 0;
      jawab = List.filled(jumlahBersama, null);
      mulai = DateTime.now().millisecondsSinceEpoch;
    });
    if (gulir.hasClients) gulir.jumpTo(0);
  }

  int _run(List<SoalKuis> soal, int dari) {
    var n = 0;
    for (var k = dari; k >= 0 && jawab[k] == soal[k].benar; k--) {
      n++;
    }
    return n;
  }

  void _jawab(List<SoalKuis> soal, int j) {
    if (jawab[i] != null) return;
    final q = soal[i], ok = j == q.benar;
    setState(() => jawab[i] = j);
    final run = _run(soal, i);
    SuaraKuis.getar(!ok);
    SuaraKuis.bunyi(ok ? 'benar' : 'salah', run);
    if (ok) {
      SuaraKuis.sorakBenar(run);
      MainKuis.catatMisi('r', run);
    } else {
      SuaraKuis.semangat();
    }
    if (q.lanjutan) SuaraKuis.bacaNanti(q.buka!.$2['s'] as int, (q.buka!.$2['a'] as int) + 1, 1400);
  }

  Future<void> _lanjut(List<SoalKuis> soal) async {
    SuaraKuis.hentiAyat();
    SuaraKuis.bunyi('ketuk');
    if (gulir.hasClients) gulir.jumpTo(0);
    if (i < soal.length - 1) return setState(() => i++);
    var skor = 0;
    for (final (k, q) in soal.indexed) {
      if (jawab[k] == q.benar) skor++;
    }
    final ms = (DateTime.now().millisecondsSinceEpoch - mulai).clamp(0, 3600000);
    if (skor > 0) MainKuis.catatMain(skor * 10);
    final j = KuisBersama.simpan(pt, skor, ms, jawab);
    setState(() {
      main = false;
      raya = true;
    });
    try {
      await j;
      await KuisBersama.muat();
    } catch (e) {
      debugPrint('kuis: $e');
      if (mounted) pesan(context, 'Skor tersimpan di HP ini. Papan juara diperbarui saat ada internet.');
    }
    if (mounted) setState(() {});
  }

  @override
  Widget build(BuildContext context) => MuatKuis(
        judul: 'Kuis bersama',
        warna: warna,
        isi: (context) {
          final soal = soalBersama(pt);
          if (main) return _main(context, soal);
          final h = KuisBersama.hasil(pt), p = putaranKuis(Data.sekarang());
          final kepala = h != null
              ? Column(children: [
                  if (raya) RayakanKuis(h.skor >= 5 ? 3 : h.skor >= 4 ? 2 : h.skor >= 3 ? 1 : 0, key: const Key('raya')),
                  Text('${h.skor}/$jumlahBersama', key: const Key('bersama-skor'), style: const TextStyle(fontSize: 46, height: 1.2, fontWeight: FontWeight.w800)),
                  Text(h.skor >= 5 ? 'MasyaAllah, semua benar!' : h.skor >= 4 ? 'Bagus sekali, hampir sempurna.' : h.skor >= 3 ? 'Lumayan, terus belajar ya.' : 'Tidak apa-apa, coba lagi di putaran berikutnya.', textAlign: TextAlign.center, style: const TextStyle(fontSize: 19, height: 1.3, fontWeight: FontWeight.w800)),
                  const SizedBox(height: 4),
                  Text('Selesai dalam ${durasiKuis(h.ms)}. Soal baru hadir hari ${p.baru}.', textAlign: TextAlign.center, style: const TextStyle(fontSize: 15)),
                ])
              : Column(children: [
                  const Icon(Icons.star_rounded, size: 70, color: kuningKuis),
                  Text('Berlaku sampai ${p.sampai}', textAlign: TextAlign.center, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
                  const SizedBox(height: 6),
                  const Text("$jumlahBersama soal ringan: lanjutan ayat, Asmaul Husna, doa harian, dan mengenal surah. Soal baru setiap Senin, Rabu, dan Jum'at, satu kali main tiap putaran.", textAlign: TextAlign.center, style: TextStyle(fontSize: 15, height: 1.45)),
                  const SizedBox(height: 16),
                  TombolKuis('Mulai kuis', key: const Key('bersama-mulai'), ikon: Icons.play_arrow_rounded, ketuk: _mulai),
                ]);
          return Stack(children: [
            RangkaKuis(
              judul: 'Kuis bersama',
              warna: warna,
              lagu: 'rumah',
              gulir: gulir,
              kunciIsi: const Key('kuis-bersama'),
              atas: kepala,
              isi: [
                Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(22)),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                    const Text('Papan juara', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
                    const SizedBox(height: 12),
                    DeretPilih<bool>(isi: const [(false, 'Pekan ini'), (true, 'Pekan lalu')], nilai: lalu, pilih: (v) => setState(() => lalu = v)),
                    const SizedBox(height: 8),
                    ..._isiPapan(),
                    const SizedBox(height: 8),
                    const Text('Skor tiap putaran dijumlah dalam satu pekan (3 putaran, paling tinggi $maksPekan).', textAlign: TextAlign.center, style: TextStyle(fontSize: 13, height: 1.4, color: Warna.redup)),
                  ]),
                ),
                if (h != null) const Padding(padding: EdgeInsets.fromLTRB(2, 22, 2, 12), child: Text('Pembahasan', style: TextStyle(fontSize: 18.5, fontWeight: FontWeight.w800))),
                if (h != null) for (final q in soal) UlasSoal(q),
              ],
            ),
            if (raya && h?.skor == 5) const Positioned.fill(child: Kelopak()),
          ]);
        },
      );

  List<Widget> _isiPapan() {
    final w = L.weekStart(L.today()), l = KuisBersama.papan(lalu ? L.addDays(w, -7) : w), saya = Data.aktif?.id, ke = l.indexWhere((x) => x.oleh == saya);
    Widget baris(({String oleh, int skor, int ms, int n, int rk}) x) {
      final p = KabarData.pelaku(x.oleh), aku = x.oleh == saya;
      return Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 9),
        decoration: BoxDecoration(color: aku ? Warna.hijauMuda : null, borderRadius: BorderRadius.circular(14)),
        child: Row(children: [
          SizedBox(width: 34, child: Text('${x.rk}', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: x.rk <= 3 ? const Wt(0xFFB8860B) : Warna.redup))),
          Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(aku ? 'Anda' : p.nama, style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w700)), Text(p.peran, style: const TextStyle(fontSize: 13, color: Warna.redup))])),
          const SizedBox(width: 8),
          Column(crossAxisAlignment: CrossAxisAlignment.end, children: [Text('${x.skor}/$maksPekan', style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w800)), Text('${x.n} putaran, ${durasiKuis(x.ms)}', style: const TextStyle(fontSize: 12.5, color: Warna.redup))]),
        ]),
      );
    }

    if (l.isEmpty) return [if (muat) const Padding(padding: EdgeInsets.all(20), child: Center(child: CircularProgressIndicator())) else Keadaan(lalu ? 'Belum ada yang main pekan lalu.' : 'Belum ada yang main pekan ini. Jadilah yang pertama.', ikon: Icons.emoji_events_outlined)];
    return [
      for (final x in l.take(10)) baris(x),
      if (ke >= 10) ...[const Text('…', textAlign: TextAlign.center), baris(l[ke])],
      Padding(padding: const EdgeInsets.only(top: 6), child: Text('${l.length} peserta, urut menurut skor lalu waktu tercepat', textAlign: TextAlign.center, style: const TextStyle(fontSize: 13, color: Warna.redup))),
    ];
  }

  Widget _main(BuildContext context, List<SoalKuis> soal) {
    final q = soal[i], j = jawab[i], ok = j == q.benar, run = j == null ? (i > 0 ? _run(soal, i - 1) : 0) : _run(soal, i);
    return RangkaKuis(
      judul: 'Kuis bersama',
      warna: warna,
      gulir: gulir,
      kunciIsi: const Key('kuis-main'),
      kanan: run >= 2 ? BeruntunKuis(run) : null,
      ruas: [for (final (k, y) in jawab.take(soal.length).indexed) y != null ? (y == soal[k].benar ? 'ok' : 'no') : k == i ? 'kini' : ''],
      atas: TanyaKuis(q, sudah: j != null),
      isi: [AnimatedSwitcher(duration: gerak(context, 260), child: KeyedSubtree(key: ValueKey(i), child: JawabanKuis(q: q, jw: j == null ? null : JawabKuis(ok, i: j), jawab: (x) => _jawab(soal, x.i))))],
      bawah: j == null
          ? null
          : KakiKuis(
              key: ValueKey('kaki$i'),
              ok: ok,
              judul: ok ? pujiKuis(i, run) : 'Belum tepat',
              isi: ok ? '' : 'Jawabannya ditandai hijau.',
              sumber: q.s,
              ayat: q.lanjutan ? (q.buka!.$2['s'] as int, (q.buka!.$2['a'] as int) + 1) : null,
              teksLanjut: i < soal.length - 1 ? 'Lanjut' : 'Lihat hasil',
              lanjut: () => _lanjut(soal),
            ),
    );
  }
}

// ================= PEMAIN =================
Future<void> lembarPemain(BuildContext context) {
  String? ubah; // id yang sedang ditulis; '+' = nama baru
  var teks = '', galat = '';
  return lembar<void>(context, 'Siapa yang main?', (c, set) {
    final l = MainKuis.daftar, kini = l.firstWhere((x) => x.aktif, orElse: () => l.first);
    void isian(String? id, String awal) => set(() {
          ubah = id;
          teks = awal;
          galat = '';
        });
    return [
      for (final x in l)
        Row(children: [
          Expanded(
            child: BarisDaftar(
              key: Key('pemain-${x.id}'),
              judul: x.nama,
              ket: '${ribuan(x.poin)} poin',
              ikon: x.aktif ? Icons.check_circle : Icons.circle_outlined,
              ketuk: () {
                SuaraKuis.bunyi('pilih');
                MainKuis.pilih(x.id);
                set(() => ubah = null);
              },
            ),
          ),
          IconButton(tooltip: 'Ubah nama ${x.nama}', onPressed: () => isian(x.id, x.nama), icon: const Icon(Icons.edit_outlined, size: 20)),
          if (x.id.isNotEmpty)
            IconButton(
              tooltip: 'Hapus ${x.nama}',
              icon: const Icon(Icons.delete_outline, size: 20, color: Warna.merah),
              onPressed: () async {
                if (!await tanya(c, 'Hapus nama ini?', 'Poin dan bintang ${x.nama} di HP ini dihapus.', 'Hapus')) return;
                await MainKuis.hapus(x.id);
                if (c.mounted) set(() {});
              },
            ),
        ]),
      const SizedBox(height: 10),
      if (ubah != null) ...[
        IsianTeks(key: ValueKey('nama$ubah'), label: ubah == '+' ? 'Nama baru' : 'Ubah nama', nilai: teks, maks: 24, ubah: (v) => teks = v),
        if (galat.isNotEmpty) Padding(padding: const EdgeInsets.only(bottom: 10), child: Text(galat, style: const TextStyle(color: Warna.merah, fontWeight: FontWeight.w600))),
        TombolUtama(
            key: const Key('pemain-simpan'),
            teks: 'Simpan',
            ketuk: () async {
              final g = MainKuis.simpanNama(ubah == '+' ? null : ubah, teks);
              set(() {
                galat = g ?? '';
                if (g == null) ubah = null;
              });
            }),
      ] else if (l.length < maksPemain)
        TombolUtama(key: const Key('pemain-tambah'), teks: 'Tambah nama', ikon: Icons.person_add_alt, ketuk: () async => isian('+', ''))
      else
        const Catatan('Sudah $maksPemain nama. Hapus satu untuk menambah.'),
      const SizedBox(height: 14),
      const Catatan('Tiap nama punya poin dan bintang sendiri, tersimpan di HP ini. Papan juara Kuis bersama hanya menghitung nama pertama.'),
      TextButton(
        style: TextButton.styleFrom(foregroundColor: Warna.merah),
        onPressed: () async {
          if (!await tanya(c, 'Ulang dari awal?', 'Poin dan bintang ${kini.nama} di HP ini dihapus.', 'Ulang')) return;
          await MainKuis.ulang();
          if (c.mounted) set(() {});
        },
        child: Text('Ulang dari awal untuk ${kini.nama}'),
      ),
    ];
  });
}

// ================= TANTANGAN =================
class _TabTugas extends StatefulWidget {
  const _TabTugas();

  @override
  State<_TabTugas> createState() => _TabTugasState();
}

class _TabTugasState extends State<_TabTugas> {
  static String k = 'hari'; // pilihan terakhir diingat selama aplikasi terbuka

  @override
  Widget build(BuildContext context) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Container(
          margin: const EdgeInsets.only(bottom: 16),
          padding: const EdgeInsets.all(4),
          decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(18)),
          child: Row(children: [
            for (final (id, n) in const [('hari', 'Hari ini'), ('tangga', 'Tangga Juara'), ('tujuh', '7 hari')])
              Expanded(
                child: Semantics(
                  button: true,
                  selected: k == id,
                  child: InkWell(
                    key: Key('tugas-$id'),
                    borderRadius: BorderRadius.circular(14),
                    onTap: () {
                      SuaraKuis.bunyi('ketuk');
                      setState(() => k = id);
                    },
                    child: AnimatedContainer(
                      duration: gerak(context, 200),
                      height: 48,
                      padding: const EdgeInsets.symmetric(horizontal: 6),
                      alignment: Alignment.center,
                      decoration: BoxDecoration(color: k == id ? kuningKuis : const Color(0x00FFD65C), borderRadius: BorderRadius.circular(14)),
                      child: FittedBox(fit: BoxFit.scaleDown, child: Text(n, style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800, color: k == id ? teksKuning : Warna.tinta))),
                    ),
                  ),
                ),
              ),
          ]),
        ),
        ...switch (k) { 'tangga' => const [TanggaJuara()], 'tujuh' => const [PintuJalan(), TantanganTujuhHari()], _ => const [_HariIni(), KartuMisiNyata()] },
      ]);
}

class _HariIni extends StatelessWidget {
  const _HariIni();

  @override
  Widget build(BuildContext context) {
    final ok = MainKuis.misiSelesai, h = MainKuis.beruntun, isi = tugasHarian.fold(0.0, (a, t) => a + (MainKuis.nilaiMisi(t.$1) / t.$2).clamp(0, 1)) / tugasHarian.length;
    Widget kotak(List<Widget> l) => Container(margin: const EdgeInsets.only(bottom: 14), padding: const EdgeInsets.all(18), decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(24)), child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: l));
    return Column(key: const Key('kuis-tantangan'), crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      kotak([
        Row(children: [
          Guci(ok ? 1 : isi),
          const SizedBox(width: 16),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, spacing: 4, children: [
              Text(ok ? 'Guci madu sudah penuh' : 'Penuhi guci madu', style: const TextStyle(fontSize: 20, height: 1.25, fontWeight: FontWeight.w800)),
              Text(ok ? 'Hadiah $hadiahMisi poin sudah masuk. Besok ada tugas baru.' : 'Selesaikan tiga tugas hari ini, hadiahnya $hadiahMisi poin.', style: const TextStyle(fontSize: 14.5, height: 1.45, color: Warna.redup)),
            ]),
          ),
        ]),
        const SizedBox(height: 14),
        for (final (k, n, teks) in tugasHarian)
          () {
            final x = MainKuis.nilaiMisi(k).clamp(0, n), jadi = x >= n;
            return Padding(
              padding: const EdgeInsets.symmetric(vertical: 8),
              child: Row(children: [
                CircleAvatar(radius: 15, backgroundColor: jadi ? benarKuis : Warna.garisTipis, child: jadi ? const Icon(Icons.check, size: 18, color: Colors.white) : null),
                const SizedBox(width: 12),
                Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, spacing: 6, children: [Text(teks, style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w600)), Batang(x / n * 100, nada: jadi ? 'green' : 'gold')])),
                const SizedBox(width: 12),
                Text('$x dari $n', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w800)),
              ]),
            );
          }(),
      ]),
      kotak([
        Text(h > 1 ? '$h hari beruntun' : h == 1 ? 'Sudah main hari ini' : 'Main setiap hari', style: const TextStyle(fontSize: 18.5, fontWeight: FontWeight.w800)),
        const SizedBox(height: 14),
        Row(children: [
          for (final x in MainKuis.pekan)
            Expanded(
              child: Column(spacing: 5, children: [
                Container(width: 34, height: 34, decoration: BoxDecoration(shape: BoxShape.circle, color: x.main ? kuningKuis : Warna.garisTipis, border: x.kini ? Border.all(color: kuningTua, width: 2) : null), child: x.main ? const Icon(Icons.check, size: 20, color: teksKuning) : null),
                Text(x.nama, textAlign: TextAlign.center, style: TextStyle(fontSize: 11.5, height: 1.2, fontWeight: x.kini ? FontWeight.w800 : FontWeight.w500)),
              ]),
            ),
        ]),
      ]),
    ]);
  }
}

// ================= JUARA =================
class _KartuPangkat extends StatelessWidget {
  const _KartuPangkat();

  @override
  Widget build(BuildContext context) {
    final g = pangkatDari(MainKuis.poin);
    return Container(
      margin: const EdgeInsets.only(bottom: 16),
      padding: const EdgeInsets.fromLTRB(16, 18, 0, 14),
      decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(24)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Padding(
          padding: const EdgeInsets.only(right: 16),
          child: Row(children: [
            Emblem(g, s: 70),
            const SizedBox(width: 16),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, spacing: 3, children: [
                Text('Pangkatmu, kelas ${kelasPangkat[g.kelas]!.$1}', style: const TextStyle(fontSize: 13.5, color: Warna.redup)),
                Text(g.nama, style: const TextStyle(fontSize: 23, fontWeight: FontWeight.w800)),
                Text(g.ke != null ? '${ribuan(g.sisa)} poin lagi menuju ${g.ke}' : 'Pangkat tertinggi. MasyaAllah!', style: const TextStyle(fontSize: 14.5)),
                Batang(g.isi * 100, nada: 'gold'),
              ]),
            ),
          ]),
        ),
        const SizedBox(height: 14),
        SizedBox(
          height: 80 + MediaQuery.textScalerOf(context).scale(26),
          child: ListView(
            scrollDirection: Axis.horizontal,
            controller: ScrollController(initialScrollOffset: ((g.no - 2) * 96).clamp(0, 9999).toDouble()),
            children: [
              for (final (i, (p, n, k)) in daftarPangkat.indexed)
                SizedBox(
                  width: 96,
                  child: Column(children: [
                    Emblem(null, no: i + 1, kelas: k, s: 40, redup: i + 1 > g.no),
                    const SizedBox(height: 4),
                    Text(n, maxLines: 1, style: TextStyle(fontSize: 13, fontWeight: i + 1 == g.no ? FontWeight.w800 : FontWeight.w600)),
                    Text(i + 1 == g.no ? 'Sekarang' : '${ribuan(p)} poin', style: const TextStyle(fontSize: 12, color: Warna.redup)),
                  ]),
                ),
            ],
          ),
        ),
      ]),
    );
  }
}

const _warnaHuruf = [Color(0xFF0E6B5D), Color(0xFF1F5E93), Color(0xFF7A3B8F), Color(0xFFA24A24), Color(0xFFA03A5C), Color(0xFF8A5A12)];
Widget _huruf(BarisJuara r, [double s = 20]) => CircleAvatar(radius: s, backgroundColor: _warnaHuruf[r.nama.runes.fold(0, (a, c) => a + c) % _warnaHuruf.length], child: Text(r.nama.isEmpty ? '?' : String.fromCharCode(r.nama.runes.first).toUpperCase(), style: TextStyle(fontSize: s * .9, fontWeight: FontWeight.w800, color: Colors.white)));

class TabJuara extends StatefulWidget {
  const TabJuara({super.key, required this.main});
  final VoidCallback main;

  @override
  State<TabJuara> createState() => _TabJuaraState();
}

class _TabJuaraState extends State<TabJuara> {
  bool pondok = false, pekan = true, galat = false;
  int batas = 100;
  ({List<BarisJuara> l, bool lagi})? isi;

  @override
  void initState() {
    super.initState();
    _mulai();
  }

  Future<void> _mulai() async {
    if (PapanKuis.perluTahu) PapanKuis.tahu();
    await PapanKuis.kirim();
    await _muat();
  }

  Future<void> _muat() async {
    final kunci = (pondok, pekan);
    try {
      final x = await PapanKuis.baca(pondok: pondok, pekan: pekan, batas: batas);
      if (!mounted || kunci != (pondok, pekan)) return;
      setState(() {
        isi = x;
        galat = false;
      });
    } catch (e) {
      debugPrint('papan juara: $e');
      if (mounted) setState(() => galat = true);
    }
  }

  void _ganti(void Function() f) {
    SuaraKuis.bunyi('ketuk');
    setState(() {
      f();
      isi = null;
      galat = false;
      batas = 100;
    });
    _muat();
  }

  Future<void> _ikut(bool v) async {
    await PapanKuis.aturIkut(v);
    if (mounted) await _muat();
  }

  Future<void> _hapus(BarisJuara r) async {
    if (!await tanya(context, 'Hapus dari papan?', '${r.nama} dihapus dari papan juara ini.', 'Hapus') || !mounted) return;
    if (await simpan(context, () => Simpan.buang(pondok ? 'papanPondok' : 'papanUmum', r.id), 'Sudah dihapus')) await _muat();
  }

  Widget? _aksi(BarisJuara r, String saya) => KabarData.admin
      ? IconButton(tooltip: 'Hapus ${r.nama} dari papan', icon: const Icon(Icons.close, size: 18), onPressed: () => _hapus(r))
      : r.id == saya
          ? null
          : IconButton(
              tooltip: 'Laporkan nama ${r.nama}',
              icon: const Icon(Icons.flag_outlined, size: 18, color: Warna.redup),
              onPressed: () async {
                if (await lembarLapor(context, jenis: 'nama', target: '${pondok ? 'pondok' : 'umum'}.${r.id}', isi: r.nama, dari: '')) await _muat();
              });

  @override
  Widget build(BuildContext context) {
    final l = isi?.l, saya = PapanKuis.idSaya(pondok), ke = l?.indexWhere((r) => r.id == saya) ?? -1, tiga = l?.take(3).toList() ?? const <BarisJuara>[], sembunyi = !pondok && PapanKuis.sembunyi;
    Widget podium(int i) {
      final r = i < tiga.length ? tiga[i] : null, tinggi = const [104.0, 78.0, 60.0][i];
      return Expanded(
        child: Column(mainAxisAlignment: MainAxisAlignment.end, children: [
          if (r != null) ...[
            if (i == 0) const Icon(Icons.workspace_premium, size: 30, color: Color(0xFFE0A01C)),
            _huruf(r, i == 0 ? 30 : 24),
            const SizedBox(height: 6),
            Text(r.nama, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w800)),
            Text(ribuan(r.n), style: const TextStyle(fontSize: 13.5, color: Warna.redup)),
          ],
          const SizedBox(height: 6),
          TweenAnimationBuilder<double>(
            tween: Tween(begin: 0, end: 1),
            duration: gerak(context, 500 + i * 120),
            curve: Curves.easeOutBack,
            builder: (_, v, a) => SizedBox(height: tinggi * v.clamp(0, 1.1), child: a),
            child: Container(width: double.infinity, alignment: Alignment.center, decoration: BoxDecoration(color: r == null ? Warna.garisTipis : const [Color(0xFFF6C54B), Color(0xFFB9C6D0), Color(0xFFD9A06B)][i], borderRadius: const BorderRadius.vertical(top: Radius.circular(16))), child: FittedBox(child: Text('${i + 1}', style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w800, color: Color(0xFF3D2A00))))),
          ),
        ]),
      );
    }

    return Column(key: const Key('kuis-juara'), crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      const _KartuPangkat(),
      DeretPilih<bool>(isi: const [(false, 'Umum'), (true, 'Keluarga pondok')], nilai: pondok, pilih: (v) => _ganti(() => pondok = v)),
      const SizedBox(height: 10),
      DeretPilih<bool>(isi: const [(true, 'Pekan ini'), (false, 'Sepanjang waktu')], nilai: pekan, pilih: (v) => _ganti(() => pekan = v)),
      const SizedBox(height: 16),
      if (sembunyi)
        Perhatian('Namamu sedang disembunyikan dari papan umum.', aksi: 'Tampilkan sebagai ${PapanKuis.namaDepan}', ketuk: () => _ikut(true))
      else if (!pondok && PapanKuis.perluTahu)
        _tahu(),
      if (galat)
        Keadaan('Papan juara tampil saat tersambung ke internet.', ikon: Icons.wifi_off, aksi: 'Coba lagi', ketuk: _muat)
      else if (l == null)
        const Padding(padding: EdgeInsets.all(32), child: Center(child: CircularProgressIndicator()))
      else if (l.isEmpty)
        Keadaan('Belum ada juara${pekan ? ' pekan ini' : ''}. Jadilah yang pertama.', ikon: Icons.emoji_events_outlined, aksi: 'Main sekarang', ketuk: widget.main)
      else ...[
        Row(crossAxisAlignment: CrossAxisAlignment.end, spacing: 8, children: [for (final i in const [1, 0, 2]) podium(i)]),
        const SizedBox(height: 12),
        for (final (i, r) in l.indexed)
          if (i >= 3 || KabarData.admin)
            Container(
              padding: const EdgeInsets.fromLTRB(12, 6, 4, 6),
              margin: const EdgeInsets.only(bottom: 6),
              constraints: const BoxConstraints(minHeight: 58),
              decoration: BoxDecoration(color: r.id == saya ? Warna.hijauMuda : Warna.kartu, borderRadius: BorderRadius.circular(16)),
              child: Row(children: [
                SizedBox(width: 36, child: Text('${i + 1}', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: Warna.redup))),
                _huruf(r, 17),
                const SizedBox(width: 10),
                Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(r.nama, style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w700)), if (const {'wali': 'Wali', 'staff': 'Ustadz', 'pondok': 'Warga pondok'}[r.peran] case final p?) Text(p, style: const TextStyle(fontSize: 12.5, color: Warna.redup))])),
                Text(ribuan(r.n), style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
                _aksi(r, saya) ?? const SizedBox(width: 12),
              ]),
            ),
        if (isi!.lagi)
          TextButton(
              onPressed: () {
                batas += 100;
                _muat();
              },
              child: const Text('Tampilkan peringkat berikutnya')),
        Container(
          margin: const EdgeInsets.only(top: 8),
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(color: WarnaDasar.hijau, borderRadius: BorderRadius.circular(18)),
          child: DefaultTextStyle.merge(
            style: const TextStyle(color: Colors.white),
            child: Row(spacing: 12, children: [
              if (ke >= 0) Text('#${ke + 1}', style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(ke >= 0 ? 'Peringkatmu' : sembunyi ? 'Namamu disembunyikan' : 'Kamu belum ada di papan ini', style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w800)),
                  Text(ke > 0 ? '${ribuan(l[ke - 1].n - l[ke].n + 1)} poin lagi melewati ${l[ke - 1].nama}' : ke == 0 ? 'Kamu di puncak. Pertahankan.' : sembunyi ? 'Poinmu tetap tersimpan di HP ini.' : 'Selesaikan satu permainan untuk masuk papan.', style: const TextStyle(fontSize: 13.5, height: 1.35)),
                ]),
              ),
              if (ke >= 0) Text(ribuan(l[ke].n), style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
            ]),
          ),
        ),
      ],
      if (!pondok && PapanKuis.ikut && !PapanKuis.perluTahu) TextButton(onPressed: () => _ikut(false), child: const Text('Sembunyikan namaku dari papan umum')),
      const SizedBox(height: 18),
      const _Lencana(),
    ]);
  }

  Widget _tahu() => Container(
        margin: const EdgeInsets.only(bottom: 14),
        padding: const EdgeInsets.fromLTRB(16, 14, 10, 6),
        decoration: BoxDecoration(color: const Wl(0xFFFFF3CF), borderRadius: BorderRadius.circular(18)),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Text('Kamu masuk papan juara. Namamu tampil sebagai ${PapanKuis.namaDepan}.', style: const TextStyle(fontSize: 15, height: 1.45)),
          Row(mainAxisAlignment: MainAxisAlignment.end, children: [
            TextButton(onPressed: () => _ikut(false), child: const Text('Sembunyikan')),
            TextButton(key: const Key('juara-oke'), onPressed: () => _ikut(true), child: const Text('Oke', style: TextStyle(fontWeight: FontWeight.w800))),
          ]),
        ]),
      );
}

/// Lencana prestasi, dihitung dari kemajuan pemain ini.
class _Lencana extends StatelessWidget {
  const _Lencana();

  @override
  Widget build(BuildContext context) {
    final d = MainKuis.data, sm = [for (final k in ((d['sm'] as Map?) ?? const {}).keys) if ('$k'.endsWith('.1')) k].length, hari = MainKuis.beruntunTerpanjang, poin = MainKuis.poin;
    final lv = [for (final x in ((d['b'] as Map?) ?? const {}).values) ...(x as Map).values.map((v) => (v as num).toInt())];
    final l = [('Langkah pertama', poin > 0 ? 1 : 0, 1), ('3 hari beruntun', hari, 3), ('7 hari beruntun', hari, 7), ('Hafal pertama', sm, 1), ('10 bagian hafalan', sm, 10), ('500 poin', poin, 500), ('10 dahan tumbuh', lv.length, 10), ('10 level bintang 3', lv.where((x) => x == 3).length, 10)];
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(24)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Text('Lencana ${l.where((x) => x.$2 >= x.$3).length} dari ${l.length}', style: const TextStyle(fontSize: 18.5, fontWeight: FontWeight.w800)),
        const SizedBox(height: 14),
        LayoutBuilder(
          builder: (context, b) => Wrap(runSpacing: 16, children: [
            for (final (n, a, z) in l)
              SizedBox(
                width: b.maxWidth / (b.maxWidth > 520 ? 4 : 3),
                child: Column(spacing: 4, children: [
                  CircleAvatar(radius: 26, backgroundColor: a >= z ? kuningKuis : Warna.garisTipis, child: Icon(a >= z ? Icons.star_rounded : Icons.lock_outline, color: a >= z ? const Color(0xFF8A5A05) : Warna.redup, size: a >= z ? 32 : 22)),
                  Text(n, textAlign: TextAlign.center, style: const TextStyle(fontSize: 13, height: 1.25, fontWeight: FontWeight.w700)),
                  Text(a >= z ? 'Diraih' : '$a dari $z', style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
                ]),
              ),
          ]),
        ),
      ]),
    );
  }
}

/// Poin pekan ini dan pintu ke papan juara.
class BarisJuaraKuis extends StatelessWidget {
  const BarisJuaraKuis({super.key});

  @override
  Widget build(BuildContext context) {
    final n = MainKuis.poinPekan;
    if (n == 0) return const SizedBox.shrink();
    return Material(
      color: Warna.kartu,
      borderRadius: BorderRadius.circular(18),
      child: InkWell(
        borderRadius: BorderRadius.circular(18),
        onTap: () {
          SuaraKuis.bunyi('ketuk');
          buka<void>(context, const LayarKuis(tab: 'juara'));
        },
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
          child: Row(children: [
            const Icon(Icons.emoji_events, color: Color(0xFFE0A01C)),
            const SizedBox(width: 10),
            Expanded(child: Text('${ribuan(n)} poin pekan ini', style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w700))),
            const Text('Papan juara', style: TextStyle(fontSize: 14, color: Warna.redup)),
            const Icon(Icons.chevron_right, size: 20, color: Warna.redup),
          ]),
        ),
      ),
    );
  }
}
