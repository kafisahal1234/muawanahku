// Praktik ibadah (tonton, susun urutan, praktikkan), Jalan hari ini, dan misi di dunia nyata (src/kuis_praktik.js).
// Langkahnya dari Safinatun Najah: fasal 6, 16, 24, dan 54.
import 'dart:async';

import 'package:flutter/material.dart';

import 'adegan.dart';
import 'alat_layar.dart';
import 'bagian_kuis.dart';
import 'data.dart';
import 'kuis.dart';
import 'layar_baca_kitab.dart';
import 'layar_kuis.dart';
import 'layar_permainan.dart' show Goyang, bukaPermainan, gayaAyatMain;
import 'layar_petualang.dart' show Pemandu, pengingatSingkat;
import 'permainan.dart';
import 'petualang.dart';
import 'suara_kuis.dart';
import 'tema.dart';

const _tahap = [('tonton', 'Tonton'), ('urut', 'Susun urutan'), ('praktik', 'Praktikkan')];

class LayarPraktik extends StatelessWidget {
  const LayarPraktik({super.key});
  static const _w = Color(0xFF0E6B5D);

  @override
  Widget build(BuildContext context) => MuatKuis(
        judul: 'Praktik ibadah',
        warna: _w,
        isi: (context) => ValueListenableBuilder(
          valueListenable: MainKuis.berubah,
          builder: (context, _, __) => RangkaKuis(
            judul: 'Praktik ibadah',
            warna: _w,
            lagu: 'rumah',
            kunciIsi: const Key('praktik-daftar'),
            atas: const Row(children: [
              Peraga('takbir', label: 'Peraga takbir', tinggi: 110),
              SizedBox(width: 14),
              Expanded(child: Text('Lihat gerakannya, susun urutannya, lalu kerjakan sendiri.', style: TextStyle(fontSize: 17, height: 1.4, fontWeight: FontWeight.w600))),
            ]),
            isi: [
              for (final m in Petualang.modul)
                Padding(
                  padding: const EdgeInsets.only(bottom: 14),
                  child: TekanKuis(
                    key: Key('praktik-${m.id}'),
                    label: '${m.n}, ${m.ket}',
                    ketuk: () {
                      SuaraKuis.bunyi('pilih');
                      buka<void>(context, LayarModulPraktik(id: m.id));
                    },
                    child: Container(
                      padding: const EdgeInsets.fromLTRB(18, 16, 16, 16),
                      decoration: BoxDecoration(color: Color(m.w), borderRadius: BorderRadius.circular(26), boxShadow: [BoxShadow(color: gelapkan(Color(m.w)), offset: const Offset(0, 5))]),
                      child: Row(children: [
                        Expanded(
                          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                            Text(m.n, style: const TextStyle(fontSize: 21, fontWeight: FontWeight.w800, color: Colors.white)),
                            const SizedBox(height: 3),
                            Text(m.ket, style: const TextStyle(fontSize: 14.5, height: 1.35, color: Color(0xEBFFFFFF))),
                          ]),
                        ),
                        const SizedBox(width: 10),
                        for (final (k, _) in _tahap) Padding(padding: const EdgeInsets.only(left: 5), child: Icon(Petualang.sudahPraktik(m.id, k) ? Icons.check_circle : Icons.circle_outlined, size: 24, color: Petualang.sudahPraktik(m.id, k) ? kuningKuis : const Color(0x99FFFFFF))),
                      ]),
                    ),
                  ),
                ),
            ],
          ),
        ),
      );
}

class LayarModulPraktik extends StatelessWidget {
  const LayarModulPraktik({super.key, required this.id});
  final String id;

  @override
  Widget build(BuildContext context) => MuatKuis(judul: 'Praktik ibadah', warna: LayarPraktik._w, isi: (_) => _Modul(Petualang.modulDari(id)));
}

class _Modul extends StatefulWidget {
  const _Modul(this.m);
  final ModulPraktik m;

  @override
  State<_Modul> createState() => _ModulState();
}

class _ModulState extends State<_Modul> {
  late String tab = _tahap.where((t) => !Petualang.sudahPraktik(widget.m.id, t.$1)).firstOrNull?.$1 ?? 'tonton';
  int dapat = 0, ulang = 0;

  void _selesai() {
    final p = Petualang.tandaiPraktik(widget.m.id, tab);
    if (p > 0 && mounted) setState(() => dapat = p);
  }

  @override
  Widget build(BuildContext context) {
    final m = widget.m, kunci = ValueKey('$tab$ulang');
    return RangkaKuis(
      judul: m.n,
      warna: Color(m.w),
      kunciIsi: const Key('praktik'),
      atas: Row(spacing: 8, children: [
        for (final (k, n) in _tahap)
          Expanded(
            child: Semantics(
              button: true,
              selected: tab == k,
              child: InkWell(
                key: Key('tahap-$k'),
                borderRadius: BorderRadius.circular(16),
                onTap: () {
                  SuaraKuis.bunyi('ketuk');
                  setState(() {
                    tab = k;
                    dapat = 0;
                    ulang++;
                  });
                },
                child: AnimatedContainer(
                  duration: gerak(context, 180),
                  height: 50,
                  padding: const EdgeInsets.symmetric(horizontal: 6),
                  alignment: Alignment.center,
                  decoration: BoxDecoration(color: tab == k ? kuningKuis : const Color(0x33000000), borderRadius: BorderRadius.circular(16)),
                  child: FittedBox(
                    fit: BoxFit.scaleDown,
                    child: Row(children: [
                      if (Petualang.sudahPraktik(m.id, k)) Padding(padding: const EdgeInsets.only(right: 4), child: Icon(Icons.check, size: 18, color: tab == k ? teksKuning : Colors.white)),
                      Text(n, style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800, color: tab == k ? teksKuning : Colors.white)),
                    ]),
                  ),
                ),
              ),
            ),
          ),
      ]),
      isi: [
        switch (tab) { 'tonton' => TontonPraktik(key: kunci, m: m, selesai: _selesai), 'urut' => _UrutPraktik(key: kunci, m: m, selesai: _selesai), _ => _Praktikkan(key: kunci, m: m, selesai: _selesai) },
        if (dapat > 0) Padding(padding: const EdgeInsets.only(top: 14), child: kabarNaik('Tahap ini selesai: ', '+$dapat poin')),
        if (m.catatan.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 14), child: Text(m.catatan, style: const TextStyle(fontSize: 14.5, height: 1.5))),
        Padding(padding: const EdgeInsets.only(top: 14), child: Text('Sumber: Safinatun Najah, fasal ${m.fasal}. $pengingatSingkat', style: const TextStyle(fontSize: 13, height: 1.5, color: Warna.redup))),
        TextButton(onPressed: () => buka<void>(context, LayarBacaKitab(k: 'safinah', n: m.fasal)), style: TextButton.styleFrom(minimumSize: const Size.fromHeight(50)), child: const Text('Baca fasalnya di kitab')),
      ],
    );
  }
}

Widget _panggung(ModulPraktik m, LangkahPraktik x, {double tinggi = 230}) => Container(
      width: double.infinity,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(26)),
      child: Center(child: Peraga(x.g, depan: m.depan, debu: m.debu, label: x.n, tinggi: tinggi)),
    );
Widget _keterangan(LangkahPraktik x) => Padding(
      padding: const EdgeInsets.symmetric(vertical: 14),
      child: Column(children: [
        Text(x.n, key: const Key('praktik-langkah'), textAlign: TextAlign.center, style: const TextStyle(fontSize: 22, height: 1.25, fontWeight: FontWeight.w800)),
        Text(x.ar, textDirection: TextDirection.rtl, textAlign: TextAlign.center, style: gayaAyatMain.copyWith(fontSize: 25)),
        Text(x.j, textAlign: TextAlign.center, style: const TextStyle(fontSize: 16.5, height: 1.55)),
      ]),
    );

/// Peraga berjalan sendiri langkah demi langkah.
class TontonPraktik extends StatefulWidget {
  const TontonPraktik({super.key, required this.m, required this.selesai});
  final ModulPraktik m;
  final VoidCallback selesai;

  @override
  State<TontonPraktik> createState() => _TontonPraktikState();
}

class _TontonPraktikState extends State<TontonPraktik> {
  int i = 0;
  bool jalan = true;
  Timer? _t;

  List<LangkahPraktik> get l => widget.m.l;

  @override
  void initState() {
    super.initState();
    _atur();
  }

  @override
  void dispose() {
    _t?.cancel();
    SuaraKuis.hentiBicara();
    super.dispose();
  }

  void _atur() {
    _t?.cancel();
    if (!jalan) return;
    SuaraKuis.bicara('${l[i].n}. ${l[i].j}');
    final ms = 3500 + l[i].j.length * 75;
    _t = Timer(Duration(milliseconds: ms > 22000 ? 22000 : ms), () {
      if (!mounted) return;
      if (i == l.length - 1) {
        setState(() => jalan = false);
        widget.selesai();
      } else {
        setState(() => i++);
        _atur();
      }
    });
  }

  void _ke(int n) {
    SuaraKuis.hentiBicara();
    setState(() {
      jalan = false;
      i = n;
    });
    _atur();
    if (n == l.length - 1) widget.selesai();
  }

  @override
  Widget build(BuildContext context) {
    final akhir = i == l.length - 1;
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      _panggung(widget.m, l[i]),
      const SizedBox(height: 12),
      Semantics(label: 'Langkah ${i + 1} dari ${l.length}', child: Row(spacing: 5, children: [for (var k = 0; k < l.length; k++) Expanded(child: AnimatedContainer(duration: gerak(context, 200), height: 7, decoration: BoxDecoration(color: k <= i ? Color(widget.m.w) : Warna.rel, borderRadius: BorderRadius.circular(7))))])),
      _keterangan(l[i]),
      Row(children: [
        IconButton.filledTonal(key: const Key('tonton-mundur'), tooltip: 'Langkah sebelumnya', onPressed: i == 0 ? null : () => _ke(i - 1), icon: const Icon(Icons.chevron_left, size: 30), constraints: const BoxConstraints(minWidth: 56, minHeight: 56)),
        const SizedBox(width: 12),
        Expanded(
          child: TombolKuis(jalan ? 'Jeda' : akhir ? 'Putar ulang' : 'Putar', key: const Key('tonton-putar'), ikon: jalan ? Icons.pause : akhir ? Icons.replay : Icons.play_arrow, ketuk: () {
            SuaraKuis.bunyi('ketuk');
            SuaraKuis.hentiBicara();
            setState(() {
              if (!jalan && akhir) i = 0;
              jalan = !jalan;
            });
            _atur();
          }),
        ),
        const SizedBox(width: 12),
        IconButton.filledTonal(key: const Key('tonton-maju'), tooltip: 'Langkah berikutnya', onPressed: akhir ? null : () => _ke(i + 1), icon: const Icon(Icons.chevron_right, size: 30), constraints: const BoxConstraints(minWidth: 56, minHeight: 56)),
      ]),
    ]);
  }
}

class _UrutPraktik extends StatefulWidget {
  const _UrutPraktik({super.key, required this.m, required this.selesai});
  final ModulPraktik m;
  final VoidCallback selesai;

  @override
  State<_UrutPraktik> createState() => _UrutPraktikState();
}

class _UrutPraktikState extends State<_UrutPraktik> {
  late final acak = [for (var i = 0; i < widget.m.l.length; i++) i]..shuffle();
  final pakai = <int>{};
  int n = 0, keliru = 0, goyang = -1;

  // butir bernama sama (mis. "Takbir") boleh ditukar: yang dicocokkan namanya
  void _ketuk(int k) {
    final l = widget.m.l;
    if (l[k].n != l[n].n) {
      setState(() {
        keliru++;
        goyang = k;
      });
      SuaraKuis.bunyi('salah');
      SuaraKuis.getar(true);
      return;
    }
    SuaraKuis.bunyi('kata', n + 1);
    SuaraKuis.getar();
    setState(() {
      pakai.add(k);
      n++;
    });
    if (n == l.length) {
      SuaraKuis.bunyi('lulus', 3, 200);
      widget.selesai();
    }
  }

  @override
  Widget build(BuildContext context) {
    final l = widget.m.l, habis = n == l.length;
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      _panggung(widget.m, l[n == 0 ? 0 : n - 1], tinggi: 150),
      const SizedBox(height: 14),
      Text(habis ? (keliru > 0 ? 'Selesai dengan $keliru kali keliru.' : 'MasyaAllah, urutannya tepat semua.') : n > 0 ? 'Setelah "${l[n - 1].n}", apa berikutnya?' : 'Ketuk langkah yang paling pertama.', key: const Key('praktik-tanya'), textAlign: TextAlign.center, style: const TextStyle(fontSize: 19, height: 1.35, fontWeight: FontWeight.w800)),
      if (habis) Center(child: Padding(padding: const EdgeInsets.only(top: 8), child: BarisBintang(keliru == 0 ? 3 : keliru <= 2 ? 2 : 1, s: 44))),
      const SizedBox(height: 14),
      if (n > 0) Wrap(spacing: 7, runSpacing: 7, children: [for (var k = 0; k < n; k++) Container(padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7), decoration: BoxDecoration(color: const Wl(0xFFDDF5E6), borderRadius: BorderRadius.circular(14)), child: Text('${k + 1}. ${l[k].n}', style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700)))]),
      const SizedBox(height: 14),
      for (final k in acak)
        if (!pakai.contains(k))
          Padding(padding: const EdgeInsets.only(bottom: 12), child: Goyang(ke: goyang == k ? keliru : 0, child: OpsiJawab(key: Key('susun-$k'), tinggi: 54, ketuk: () => _ketuk(k), child: SizedBox(width: double.infinity, child: Text(l[k].n, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w600)))))),
    ]);
  }
}

class _Praktikkan extends StatefulWidget {
  const _Praktikkan({super.key, required this.m, required this.selesai});
  final ModulPraktik m;
  final VoidCallback selesai;

  @override
  State<_Praktikkan> createState() => _PraktikkanState();
}

class _PraktikkanState extends State<_Praktikkan> {
  int i = 0;

  @override
  void dispose() {
    SuaraKuis.hentiBicara();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final l = widget.m.l, habis = i == l.length, x = l[habis ? l.length - 1 : i];
    final kata = habis
        ? 'Alhamdulillah, semua langkah sudah kamu kerjakan. Supaya yakin, tunjukkan juga kepada guru atau orang tuamu.'
        : i == 0
            ? 'Berdirilah di tempat yang cukup, taruh HP di depanmu, lalu ikuti pelan-pelan.'
            : i == l.length - 1
                ? 'Ini langkah terakhir.'
                : 'Langkah ${i + 1} dari ${l.length}. Kerjakan dulu, baru lanjut.';
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      Text(kata, textAlign: TextAlign.center, style: const TextStyle(fontSize: 16.5, height: 1.45, fontWeight: FontWeight.w700)),
      const SizedBox(height: 14),
      _panggung(widget.m, x),
      if (habis)
        TextButton(onPressed: () => setState(() => i = 0), style: TextButton.styleFrom(minimumSize: const Size.fromHeight(52)), child: const Text('Ulangi dari awal'))
      else ...[
        _keterangan(x),
        TombolKuis('Sudah saya lakukan', key: const Key('praktik-sudah'), ketuk: () {
          SuaraKuis.bunyi('benar', i);
          SuaraKuis.getar();
          setState(() => i++);
          if (i == l.length) widget.selesai();
        }),
        if (i > 0) TextButton(onPressed: () => setState(() => i--), style: TextButton.styleFrom(minimumSize: const Size.fromHeight(50)), child: const Text('Kembali satu langkah')),
      ],
    ]);
  }
}

// ================= MISI NYATA =================
class KartuMisiNyata extends StatelessWidget {
  const KartuMisiNyata({super.key, this.segar});
  final VoidCallback? segar;

  @override
  Widget build(BuildContext context) {
    final sudah = Petualang.misiSudah;
    return Container(
      margin: const EdgeInsets.only(bottom: 14),
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(26)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        const Text('Misi di dunia nyata', style: TextStyle(fontSize: 18.5, fontWeight: FontWeight.w800)),
        const SizedBox(height: 3),
        const Text('Kerjakan dulu, baru tandai. Jujur ya, Allah Maha Melihat.', style: TextStyle(fontSize: 14.5, height: 1.4, color: Warna.redup)),
        const SizedBox(height: 8),
        for (final x in Petualang.misiHariIni)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 7),
            child: Row(children: [
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(x.t, style: TextStyle(fontSize: 16, height: 1.4, fontWeight: FontWeight.w600, decoration: sudah.contains(x.id) ? TextDecoration.lineThrough : null)),
                  if (x.buka case final b?) TextButton(onPressed: () => bukaPelajaran(context, b), style: TextButton.styleFrom(padding: EdgeInsets.zero, minimumSize: const Size(0, 40), alignment: Alignment.centerLeft), child: Text(x.b)),
                ]),
              ),
              const SizedBox(width: 10),
              Semantics(
                button: true,
                label: sudah.contains(x.id) ? 'Sudah: ${x.t}' : 'Tandai selesai: ${x.t}',
                excludeSemantics: true,
                child: InkWell(
                  key: Key('misi-${x.id}'),
                  borderRadius: BorderRadius.circular(26),
                  onTap: sudah.contains(x.id)
                      ? null
                      : () {
                          SuaraKuis.bunyi('benar', sudah.length + 1);
                          SuaraKuis.getar();
                          Petualang.tandaiMisi(x.id);
                          segar?.call();
                        },
                  child: Container(width: 52, height: 52, alignment: Alignment.center, decoration: BoxDecoration(shape: BoxShape.circle, color: sudah.contains(x.id) ? benarKuis : const Wl(0xFFFFE9AE)), child: sudah.contains(x.id) ? const Icon(Icons.check, color: Colors.white) : const Text('+$poinMisi', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w900))),
                ),
              ),
            ]),
          ),
      ]),
    );
  }
}

// ================= JALAN HARI INI =================
const _sapa = ['Kita mulai dengan melihat gerakannya. Santai saja, sebentar kok.', 'Bagus. Sekarang dua pertanyaan kecil, boleh diulang sampai benar.', 'Saatnya main. Pilih satu permainan atau satu level kuis.', 'Terakhir, bawa ke dunia nyata. Cukup satu misi.', 'Alhamdulillah, jalan hari ini selesai. Besok ada yang baru.'];

class LayarJalan extends StatelessWidget {
  const LayarJalan({super.key});

  @override
  Widget build(BuildContext context) => MuatKuis(judul: 'Jalan hari ini', warna: LayarPraktik._w, isi: (_) => const _Jalan());
}

class _Jalan extends StatefulWidget {
  const _Jalan();

  @override
  State<_Jalan> createState() => _JalanState();
}

class _JalanState extends State<_Jalan> {
  String terbuka = '';
  bool tuntas = false;

  void _beres(String k) {
    SuaraKuis.bunyi('lulus', 2);
    Petualang.tandaiJalan(k);
    setState(() => terbuka = '');
    _klaim();
  }

  void _klaim() {
    if (Petualang.klaimJalan()) SuaraKuis.bunyi('lulus', 3, 300);
  }

  @override
  Widget build(BuildContext context) => ValueListenableBuilder(
        valueListenable: MainKuis.berubah,
        builder: (context, _, __) {
          final m = Petualang.modulHariIni, s = Petualang.langkahJalan, kini = s.indexOf(false), g = permainanDari(permainanHariIni(L.today()));
          if (kini < 0 && !Petualang.jalan('ok')) WidgetsBinding.instance.addPostFrameCallback((_) => _klaim());
          Widget pos(int i, String judul, String ket, [List<Widget> isi = const []]) => Container(
                margin: const EdgeInsets.only(bottom: 14),
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(24), border: Border.all(color: i == kini ? kuningTua : Warna.garisTipis, width: i == kini ? 2.5 : 1)),
                child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                  Row(children: [
                    CircleAvatar(radius: 19, backgroundColor: s[i] ? benarKuis : i == kini ? kuningTua : Warna.rel, child: s[i] ? const Icon(Icons.check, color: Colors.white) : Text('${i + 1}', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w900, color: i == kini ? Colors.white : Warna.tinta))),
                    const SizedBox(width: 12),
                    Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(judul, style: const TextStyle(fontSize: 17.5, fontWeight: FontWeight.w800)), Text(ket, style: const TextStyle(fontSize: 14, height: 1.35, color: Warna.redup))])),
                  ]),
                  if (isi.isNotEmpty) const SizedBox(height: 12),
                  ...isi,
                ]),
              );
          return RangkaKuis(
            judul: 'Jalan hari ini',
            warna: Color(m.w),
            kunciIsi: const Key('jalan'),
            atas: Pemandu(_sapa[kini < 0 ? 4 : kini]),
            isi: [
              pos(0, 'Pelajari: ${m.n}', 'Tonton peraganya sampai selesai', [
                if (terbuka == 'belajar') ...[
                  TontonPraktik(m: m, selesai: () => setState(() => tuntas = true)),
                  if (tuntas) Padding(padding: const EdgeInsets.only(top: 10), child: TombolKuis('Sudah paham', key: const Key('jalan-paham'), ketuk: () => _beres('belajar'))),
                ] else if (s[0])
                  TextButton(onPressed: () => setState(() => terbuka = 'belajar'), child: const Text('Tonton lagi'))
                else
                  TombolKuis('Mulai', key: const Key('jalan-mulai'), ketuk: () => setState(() => terbuka = 'belajar')),
              ]),
              pos(1, 'Cek pemahaman', 'Dua pertanyaan tentang urutannya', [
                if (!s[1] && s[0]) terbuka == 'cek' ? _Cek(m: m, selesai: () => _beres('cek')) : TombolKuis('Jawab', key: const Key('jalan-cek'), ketuk: () => setState(() => terbuka = 'cek')),
              ]),
              pos(2, 'Main sebentar', 'Pilihan hari ini: ${g.n}, poinnya 2 kali lipat', [if (!s[2]) TombolKuis('Main ${g.n}', kecil: true, ketuk: () => bukaPermainan(context, g.id))]),
              pos(3, 'Satu misi nyata', 'Pilih salah satu di bawah'),
              KartuMisiNyata(segar: _klaim),
              if (Petualang.jalan('ok')) kabarNaik('Jalan hari ini selesai: ', '+$poinJalan poin'),
              const Text(pengingatSingkat, style: TextStyle(fontSize: 13, height: 1.5, color: Warna.redup)),
            ],
          );
        },
      );
}

class _Cek extends StatefulWidget {
  const _Cek({required this.m, required this.selesai});
  final ModulPraktik m;
  final VoidCallback selesai;

  @override
  State<_Cek> createState() => _CekState();
}

class _CekState extends State<_Cek> {
  late final soal = () {
    final l = widget.m.l, r = pengacak(DateTime.parse('${L.today()}T00:00:00Z').millisecondsSinceEpoch ~/ 86400000 * 31 + l.length), ada = <String>{};
    return [
      for (final i in acakDaftar([for (var i = 0; i < l.length - 1; i++) i], (r() * 1e9).floor()).where((i) => ada.add(l[i].n)).take(2))
        (t: 'Setelah "${l[i].n}", apa berikutnya?', benar: l[i + 1].n, opsi: acakDaftar([l[i + 1].n, ...acakDaftar({for (final x in l) if (x.n != l[i].n && x.n != l[i + 1].n) x.n}, (r() * 1e9).floor()).take(2)], (r() * 1e9).floor()))
    ];
  }();
  int i = 0;
  String pilih = '';

  @override
  Widget build(BuildContext context) {
    final q = soal[i], ok = pilih == q.benar;
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      Text(q.t, style: const TextStyle(fontSize: 18, height: 1.35, fontWeight: FontWeight.w800)),
      const SizedBox(height: 12),
      for (final o in q.opsi)
        Padding(
          padding: const EdgeInsets.only(bottom: 12),
          child: OpsiJawab(
            key: Key(o == q.benar ? 'cek-benar' : 'cek-$o'),
            tinggi: 54,
            tanda: true,
            nada: pilih == o ? (ok ? 'benar' : 'salah') : '',
            ketuk: ok
                ? null
                : () {
                    setState(() => pilih = o);
                    SuaraKuis.bunyi(o == q.benar ? 'benar' : 'salah', i + 1);
                    SuaraKuis.getar(o != q.benar);
                  },
            child: SizedBox(width: double.infinity, child: Text(o, style: const TextStyle(fontSize: 16.5, fontWeight: FontWeight.w600))),
          ),
        ),
      if (ok)
        TombolKuis(i < soal.length - 1 ? 'Lanjut' : 'Selesai cek', key: const Key('cek-lanjut'), ketuk: () {
          if (i == soal.length - 1) return widget.selesai();
          setState(() {
            i++;
            pilih = '';
          });
        })
      else if (pilih.isNotEmpty)
        const Text('Belum tepat, coba sekali lagi.', style: TextStyle(fontSize: 15.5, fontWeight: FontWeight.w600)),
    ]);
  }
}
