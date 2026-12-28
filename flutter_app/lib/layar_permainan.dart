// Permainan Games Islami (src/kuis_game.js, kuis_game2.js, kuis_kilat.js): Susun Ayat, Jejak Ayat, Panen Buah, Simak Qari, Tebak Surah, Kartu Pasangan, Benar atau Salah, dan Kilat 60 Detik.
// Setiap permainan punya 5 tingkat; naik satu tingkat setelah mendapat 2 bintang.
import 'dart:async';
import 'dart:math';

import 'package:flutter/gestures.dart';
import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';

import 'alat_layar.dart';
import 'bagian_kuis.dart';
import 'data.dart';
import 'kebun.dart' show Kelopak;
import 'kuis.dart';
import 'layar_baca_quran.dart';
import 'layar_kuis.dart';
import 'layar_sambung.dart';
import 'permainan.dart';
import 'suara_kuis.dart';
import 'tema.dart';

const gayaAyatMain = TextStyle(fontFamily: 'LPMQ', fontFamilyFallback: ['Naskh'], height: 1.9);

void bukaPermainan(BuildContext context, String g) {
  if (g != 'sambung') SuaraKuis.sorak('mulai');
  buka<void>(context, g == 'sambung' ? const LayarPilihSambung() : LayarPermainan(g: g));
}

// ================= RAK =================
class LayarRakMain extends StatelessWidget {
  const LayarRakMain({super.key});
  static const _warna = Color(0xFF6E3A86);

  @override
  Widget build(BuildContext context) => MuatKuis(
        judul: 'Permainan',
        warna: _warna,
        isi: (context) => ValueListenableBuilder(
          valueListenable: MainKuis.berubah,
          builder: (context, _, __) {
            final kini = permainanDari(permainanHariIni(L.today())), sisa = [for (final x in daftarPermainan) if (x.id != kini.id) x];
            return RangkaKuis(
              judul: 'Permainan',
              warna: _warna,
              lagu: 'rumah',
              kunciIsi: const Key('main-rak'),
              atas: const Text('Pilih satu, lalu naiki tingkatnya.', style: TextStyle(fontSize: 15.5)),
              isi: [
                KartuPermainan(kini, utama: true),
                const SizedBox(height: 14),
                for (var i = 0; i < sisa.length; i += 2)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 14),
                    child: IntrinsicHeight(child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, spacing: 12, children: [for (var k = i; k < i + 2; k++) Expanded(child: k < sisa.length ? KartuPermainan(sisa[k]) : const SizedBox.shrink())])),
                  ),
              ],
            );
          },
        ),
      );
}

class KartuPermainan extends StatelessWidget {
  const KartuPermainan(this.x, {super.key, this.utama = false});
  final Permainan x;
  final bool utama;

  String get _ket {
    if (x.id == 'sambung') {
      final n = ((MainKuis.data['sm'] as Map?) ?? const {}).values.fold<int>(0, (a, b) => a + (b as num).toInt());
      return n > 0 ? '$n bintang' : x.ket;
    }
    return ((MainKuis.data['g'] as Map?) ?? const {}).containsKey(x.id) ? 'Tingkat ${tingkatMain(x.id)} dari $maksTingkat' : x.ket;
  }

  @override
  Widget build(BuildContext context) {
    final w = Color(x.w), gambar = SvgPicture.string('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 64">${gambarPermainan[x.id]}</svg>', width: utama ? 157 : 124, height: utama ? 84 : 66, excludeFromSemantics: true);
    final teks = Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
      if (utama)
        Container(
          margin: const EdgeInsets.only(bottom: 8),
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
          decoration: BoxDecoration(color: kuningKuis, borderRadius: BorderRadius.circular(20)),
          child: const Text('Hari ini poin 2 kali lipat', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w800, color: teksKuning)),
        ),
      Text(x.n, style: TextStyle(fontSize: utama ? 22 : 17, height: 1.2, fontWeight: FontWeight.w800, color: Colors.white)),
      const SizedBox(height: 3),
      Text(_ket, style: const TextStyle(fontSize: 14, height: 1.3, color: Color(0xEBFFFFFF))),
    ]);
    return TekanKuis(
      key: Key('main-${x.id}'),
      label: '${x.n}, $_ket${utama ? ', hari ini poin 2 kali lipat' : ''}',
      ketuk: () {
        SuaraKuis.bunyi('pilih');
        bukaPermainan(context, x.id);
      },
      child: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(color: w, borderRadius: BorderRadius.circular(26), boxShadow: [BoxShadow(color: gelapkan(w), offset: const Offset(0, 5))]),
        child: utama
            ? Row(children: [Expanded(child: teks), const SizedBox(width: 10), Flexible(child: FittedBox(fit: BoxFit.scaleDown, child: gambar))])
            : Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Center(child: FittedBox(fit: BoxFit.scaleDown, child: gambar)), const SizedBox(height: 12), teks]),
      ),
    );
  }
}

// ================= SATU PERMAINAN =================
typedef HasilMain = ({int n, int dari, int b, bool naikTk, bool ganda, String naik, bool misi});

/// Permainan yang sedang berjalan.
class SesiMain {
  SesiMain(this.x, this.tk, this.soal, this.segar);
  final Permainan x;
  final int tk;
  final List<Object> soal;
  final VoidCallback segar;
  final no = Object();
  int i = 0, run = 0, poin = 0, balik = 0;
  final jw = <({bool ok, int poin})>[];
  HasilMain? hasil;

  int get benar => jw.where((j) => j.ok).length;

  void jawab(bool ok, int n) {
    jw.add((ok: ok, poin: n));
    run = ok ? run + 1 : 0;
    poin += n;
    SuaraKuis.getar(!ok);
    SuaraKuis.bunyi(ok ? 'benar' : 'salah', run);
    if (ok) {
      SuaraKuis.sorakBenar(run);
      MainKuis.catatMisi('r', run);
    } else {
      SuaraKuis.semangat();
    }
    segar();
  }

  void maju() {
    if (i < soal.length - 1) {
      i++;
    } else {
      tutup(benar, soal.length);
    }
    segar();
  }

  void tutup(int n, int dari, [int? bintang]) {
    if (hasil != null) return;
    final b = bintang ?? (n >= dari ? 3 : n >= dari * .8 ? 2 : n >= dari * .6 ? 1 : 0), g = {...((MainKuis.data['g'] as Map?) ?? const {})}, lama = (g[x.id] as Map?) ?? const {'tk': 1, 'b': 0, 'n': 0};
    final ltk = ((lama['tk'] as num?) ?? 1).toInt(), naikTk = b >= 2 && tk < maksTingkat && ltk == tk, ganda = x.id == permainanHariIni(L.today());
    g[x.id] = {'tk': naikTk ? tk + 1 : ltk, 'b': max(((lama['b'] as num?) ?? 0).toInt(), b), 'n': ((lama['n'] as num?) ?? 0) + 1};
    MainKuis.data['g'] = g;
    if (ganda) poin *= 2;
    MainKuis.catatMisi('g');
    final naik = MainKuis.catatMain(poin);
    hasil = (n: n, dari: dari, b: b, naikTk: naikTk, ganda: ganda, naik: naik, misi: MainKuis.klaimMisi());
    SuaraKuis.getar(b > 0);
  }
}

class LayarPermainan extends StatelessWidget {
  const LayarPermainan({super.key, required this.g, this.benih});
  final String g;
  final int? benih; // tetap saat diuji

  @override
  Widget build(BuildContext context) {
    final x = permainanDari(g);
    return MuatKuis(judul: x.n, warna: Color(x.w), isi: (_) => _Permainan(x: x, benih: benih));
  }
}

class _Permainan extends StatefulWidget {
  const _Permainan({required this.x, this.benih});
  final Permainan x;
  final int? benih;

  @override
  State<_Permainan> createState() => _PermainanState();
}

class _PermainanState extends State<_Permainan> {
  late SesiMain s = _baru();

  SesiMain _baru() {
    final x = widget.x, tk = tingkatMain(x.id), r = pengacak(widget.benih ?? DateTime.now().millisecondsSinceEpoch & 0x7fffffff), m = MainKuis.mode;
    return SesiMain(
        x,
        tk,
        switch (x.id) {
          'susun' => buatSusun(tk, r),
          'tebak' => buatTebak(tk, r),
          'kartu' => [buatKartu(tk, r)],
          'geser' => buatGeser(tk, r, mode: m, lihat: MainKuis.lihat),
          'jejak' => buatJejak(tk, r),
          'panen' => buatPanen(tk, r),
          'simak' => buatSimak(tk, r),
          _ => buatKilat(tk, r, mode: m, lihat: MainKuis.lihat),
        },
        () {
          if (mounted) setState(() {});
        });
  }

  void _lagi() {
    SuaraKuis.bunyi('pilih');
    SuaraKuis.sorak('lagi');
    setState(() => s = _baru());
  }

  @override
  Widget build(BuildContext context) {
    final x = widget.x, h = s.hasil;
    if (h != null) {
      return HasilPermainan(
        key: ObjectKey(h),
        judul: x.n,
        warna: Color(x.w),
        b: h.b,
        kepala: h.b == 3 ? 'MasyaAllah, luar biasa' : h.b > 0 ? 'Bagus, selesai' : 'Sedikit lagi',
        ket: x.id == 'kilat' ? '${h.n} jawaban benar dalam 60 detik.' : x.id == 'kartu' ? '${h.dari} pasangan dalam ${s.balik} kali membalik.' : '${h.n} dari ${h.dari} benar.',
        angka: [('Poin', s.poin, '+'), ('Tingkat', s.tk, ''), ('Total poin', MainKuis.poin, '')],
        naik: h.naik,
        kabar: [if (h.naikTk) ('Tingkat baru terbuka: ', 'tingkat ${s.tk + 1}'), if (h.ganda) ('Pilihan hari ini: ', 'poinnya sudah 2 kali lipat'), if (h.misi) ('Tugas kebun hari ini selesai: ', '+$hadiahMisi poin')],
        aksi: [
          TombolKuis(h.naikTk ? 'Main tingkat ${s.tk + 1}' : 'Main lagi', key: const Key('main-lagi'), ketuk: _lagi),
          TextButton(onPressed: () => Navigator.of(context).maybePop(), style: TextButton.styleFrom(minimumSize: const Size.fromHeight(52)), child: const Text('Pilih permainan lain')),
        ],
      );
    }
    final kunci = ValueKey((s.no, x.id == 'geser' || x.id == 'kilat' ? 0 : s.i)), q = s.soal.isEmpty ? null : s.soal[min(s.i, s.soal.length - 1)];
    return switch (q) {
      final SoalSusun q => _Susun(key: kunci, s: s, q: q),
      final SoalTebak q => _Tebak(key: kunci, s: s, q: q),
      final SoalKartu q => _Kartu(key: kunci, s: s, q: q),
      final SoalJejak q => _Jejak(key: kunci, s: s, q: q),
      final SoalPanen q => _Panen(key: kunci, s: s, q: q),
      final SoalSimak q => _Simak(key: kunci, s: s, q: q),
      SoalGeser() => _Geser(key: kunci, s: s),
      _ => _Kilat(key: kunci, s: s),
    };
  }
}

/// Layar hasil yang sama untuk semua permainan.
class HasilPermainan extends StatelessWidget {
  const HasilPermainan({super.key, required this.judul, required this.warna, required this.b, required this.kepala, required this.ket, required this.angka, required this.aksi, this.kabar = const [], this.naik = '', this.ucap = '', this.bawah = const []});
  final String judul, kepala, ket, naik, ucap;
  final Color warna;
  final int b;
  final List<(String, int, String)> angka;
  final List<(String, String)> kabar;
  final List<Widget> aksi, bawah;

  @override
  Widget build(BuildContext context) => Stack(children: [
        RangkaKuis(
          judul: judul,
          warna: warna,
          kunciIsi: const Key('main-hasil'),
          atas: Column(children: [
            RayakanKuis(b, naik: naik.isNotEmpty, ucap: ucap),
            const SizedBox(height: 6),
            Text(kepala, key: const Key('main-judul-hasil'), textAlign: TextAlign.center, style: const TextStyle(fontSize: 26, height: 1.2, fontWeight: FontWeight.w800)),
            const SizedBox(height: 4),
            Text(ket, textAlign: TextAlign.center, style: const TextStyle(fontSize: 15.5)),
            const Padding(padding: EdgeInsets.symmetric(vertical: 14), child: Divider(color: Color(0x47FFFFFF), height: 1)),
            AngkaHasil(angka),
          ]),
          isi: [
            if (naik.isNotEmpty) kabarNaik('Naik pangkat: ', naik),
            for (final (a, b) in kabar) kabarNaik(a, b),
            const BarisJuaraKuis(),
            const SizedBox(height: 14),
            ...aksi,
            ...bawah,
          ],
        ),
        if (b == 3) const Positioned.fill(child: IgnorePointer(child: Kelopak())),
      ]);
}

// ---------- bagian yang dipakai bersama ----------
/// Kerangka satu soal: warna permainan di atas, papan di tengah, kaki sesudah dijawab.
Widget _rangka(SesiMain s, {required Widget atas, required List<Widget> isi, Widget? bawah, bool ruas = true}) => RangkaKuis(
      judul: s.x.n,
      warna: Color(s.x.w),
      kunciIsi: const Key('main-isi'),
      kanan: s.run >= 2 ? BeruntunKuis(s.run) : _Tingkat(s.tk),
      ruas: !ruas ? null : [for (var k = 0; k < s.soal.length; k++) k < s.jw.length ? (s.jw[k].ok ? 'ok' : 'no') : k == s.jw.length ? 'kini' : ''],
      atas: atas,
      isi: isi,
      bawah: bawah,
    );

class _Tingkat extends StatelessWidget {
  const _Tingkat(this.n);
  final int n;
  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
        decoration: BoxDecoration(color: const Color(0x33000000), borderRadius: BorderRadius.circular(20)),
        child: Text('Tingkat $n', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w800, color: Colors.white)),
      );
}

Widget _kaki(SesiMain s, {required String belum, String isi = '', String sumber = '', Widget? tambahan}) {
  final j = s.jw[s.i];
  return KakiKuis(
    key: ValueKey('kaki${s.i}'),
    ok: j.ok,
    judul: j.ok ? pujiKuis(s.i, s.run) : belum,
    kanan: j.poin > 0 ? '+${j.poin} poin' : '',
    isi: isi,
    sumber: sumber,
    tambahan: tambahan,
    teksLanjut: s.i < s.soal.length - 1 ? 'Lanjut' : 'Lihat hasil',
    lanjut: () {
      SuaraKuis.hentiAyat();
      SuaraKuis.bunyi('ketuk');
      s.maju();
    },
  );
}

/// Dengarkan ayatnya dan buka di Al-Qur'an.
class DuaAyat extends StatelessWidget {
  const DuaAyat(this.s, this.a, {super.key, this.dengar, this.label = 'Dengarkan'});
  final int s, a;
  final int? dengar; // ayat yang didengarkan bila berbeda
  final String label;

  @override
  Widget build(BuildContext context) => Wrap(spacing: 10, runSpacing: 8, children: [
        TombolAyat(s, dengar ?? a, label: label),
        OutlinedButton.icon(
          onPressed: () {
            SuaraKuis.hentiAyat();
            buka<void>(context, LayarQuranAyat(s: s, a: a));
          },
          icon: const Icon(Icons.menu_book_outlined, size: 20),
          label: const Text('Buka ayatnya'),
          style: OutlinedButton.styleFrom(minimumSize: const Size(0, 46), backgroundColor: Warna.kartu, foregroundColor: Warna.hijau, textStyle: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
        ),
      ]);
}

/// Bergoyang sekali setiap [ke] bertambah.
class Goyang extends StatelessWidget {
  const Goyang({super.key, required this.ke, required this.child});
  final int ke;
  final Widget child;

  @override
  Widget build(BuildContext context) => TweenAnimationBuilder<double>(
        key: ValueKey(ke),
        tween: Tween(begin: ke == 0 ? 1 : 0, end: 1),
        duration: gerak(context, 420),
        builder: (_, v, a) => Transform.translate(offset: Offset(sin(v * pi * 5) * 8 * (1 - v), 0), child: a),
        child: child,
      );
}

/// Papan putih tempat ayat tersusun.
class _PapanAyat extends StatelessWidget {
  const _PapanAyat({required this.isi, this.jadi = false, this.tinggi = 74});
  final InlineSpan isi;
  final bool jadi;
  final double tinggi;

  @override
  Widget build(BuildContext context) => AnimatedContainer(
        duration: gerak(context, 260),
        width: double.infinity,
        margin: const EdgeInsets.only(top: 12),
        constraints: BoxConstraints(minHeight: tinggi),
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        alignment: Alignment.center,
        decoration: BoxDecoration(color: jadi ? const Color(0xFFE4F8EC) : Colors.white, borderRadius: BorderRadius.circular(20)),
        child: Text.rich(isi, textDirection: TextDirection.rtl, textAlign: TextAlign.center, style: gayaAyatMain.copyWith(fontSize: 27, color: WarnaDasar.tinta)),
      );
}

const _titik = TextSpan(text: ' ـــ', style: TextStyle(color: Color(0xFFD99A1B)));
Widget _judulAtas(String t, [String kecil = '']) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      Text(t, key: const Key('main-tanya'), style: const TextStyle(fontSize: 23, height: 1.25, fontWeight: FontWeight.w800, color: Colors.white)),
      if (kecil.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 4), child: Text(kecil, style: const TextStyle(fontSize: 15.5, height: 1.4, color: Color(0xEBFFFFFF)))),
    ]);
Widget _caraMain(String t) => Padding(padding: const EdgeInsets.only(bottom: 14), child: Text(t, textAlign: TextAlign.center, style: const TextStyle(fontSize: 15.5, height: 1.4, fontWeight: FontWeight.w600, color: Warna.redup)));

/// Ubin kata Arab.
class UbinKata extends StatelessWidget {
  const UbinKata(this.t, {super.key, this.ketuk, this.bantu = false, this.pakai = false, this.warna, this.besar = 25});
  final String t;
  final VoidCallback? ketuk;
  final bool bantu, pakai;
  final Color? warna;
  final double besar;

  @override
  Widget build(BuildContext context) => Semantics(
        button: true,
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: ketuk,
          child: AnimatedOpacity(
            opacity: pakai ? .25 : 1,
            duration: gerak(context, 200),
            child: AnimatedContainer(
              duration: gerak(context, 200),
              constraints: const BoxConstraints(minWidth: 62, minHeight: 58),
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 3),
              decoration: BoxDecoration(color: bantu ? const Wl(0xFFFFE9AE) : Warna.kartu, borderRadius: BorderRadius.circular(18), border: Border.all(color: bantu ? kuningTua : Warna.garisTipis, width: 2), boxShadow: [BoxShadow(color: bantu ? kuningTua : const Wg(0xFFD5DFDA), offset: const Offset(0, 4))]),
              child: Center(widthFactor: 1, heightFactor: 1, child: Text(t, textDirection: TextDirection.rtl, textAlign: TextAlign.center, style: gayaAyatMain.copyWith(fontSize: besar, height: 1.75, color: Warna.tinta))),
            ),
          ),
        ),
      );
}

// ---------- Susun Ayat ----------
class _Susun extends StatefulWidget {
  const _Susun({super.key, required this.s, required this.q});
  final SesiMain s;
  final SoalSusun q;

  @override
  State<_Susun> createState() => _SusunState();
}

class _SusunState extends State<_Susun> {
  final isi = <int>[];
  int keliru = 0, macet = 0, goyang = -1;

  void _ketuk((String, int) x) {
    final s = widget.s, a = widget.q.x;
    if (s.jw.length > s.i || isi.contains(x.$2)) return;
    if (x.$1 == a.k[isi.length]) {
      setState(() {
        isi.add(x.$2);
        macet = 0;
      });
      SuaraKuis.getar();
      if (isi.length < a.k.length) return unawaited(SuaraKuis.bunyi('kata', isi.length - 1));
      s.jawab(keliru <= 1, keliru == 0 ? 12 : keliru == 1 ? 8 : 3);
      SuaraKuis.bacaNanti(a.s, a.a);
    } else {
      setState(() {
        keliru++;
        macet++;
        goyang = x.$2;
      });
      SuaraKuis.getar(true);
      SuaraKuis.bunyi('batal');
    }
  }

  @override
  Widget build(BuildContext context) {
    final s = widget.s, q = widget.q, a = q.x, sudah = s.jw.length > s.i, k = isi.length;
    return _rangka(
      s,
      atas: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        _judulAtas('QS. ${namaSurah(a.s)} ayat ${a.a}', q.lalu == null ? 'Ayat pertama surah ini.' : 'Lanjutan dari ayat ini:'),
        if (q.lalu case final String l) Text(l, textDirection: TextDirection.rtl, textAlign: TextAlign.right, style: gayaAyatMain.copyWith(fontSize: 21, color: const Color(0xE6FFFFFF))),
        _PapanAyat(jadi: sudah, isi: TextSpan(text: a.k.take(sudah ? a.k.length : k).join(' '), children: [if (!sudah) _titik])),
      ]),
      isi: [
        if (!sudah) _caraMain(macet >= 2 ? 'Kata berikutnya sudah ditandai.' : k > 0 ? 'Ketuk kata berikutnya.' : 'Ketuk kata yang pertama.'),
        Wrap(textDirection: TextDirection.rtl, alignment: WrapAlignment.center, spacing: 10, runSpacing: 14, children: [
          for (final x in q.acak)
            Goyang(
              ke: goyang == x.$2 ? keliru : 0,
              child: UbinKata(x.$1, key: Key('kata-${x.$2}'), pakai: sudah || isi.contains(x.$2), bantu: macet >= 2 && !isi.contains(x.$2) && k < a.k.length && x.$1 == a.k[k], ketuk: sudah || isi.contains(x.$2) ? null : () => _ketuk(x)),
            ),
        ]),
      ],
      bawah: !sudah ? null : _kaki(s, belum: 'Ayatnya sudah tersusun', isi: s.jw[s.i].ok ? '' : 'Lebih dari satu kali keliru, jadi belum dihitung benar.', tambahan: DuaAyat(a.s, a.a)),
    );
  }
}

// ---------- Tebak Surah ----------
class _Tebak extends StatefulWidget {
  const _Tebak({super.key, required this.s, required this.q});
  final SesiMain s;
  final SoalTebak q;

  @override
  State<_Tebak> createState() => _TebakState();
}

class _TebakState extends State<_Tebak> {
  int terbuka = 2, pilih = 0;

  int get nilai => const [15, 12, 9, 6][min(3, (terbuka - 1) ~/ 2)];

  @override
  Widget build(BuildContext context) {
    final s = widget.s, a = widget.q.x, sudah = s.jw.length > s.i, n = sudah ? a.k.length : min(terbuka, a.k.length);
    return _rangka(
      s,
      atas: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        _judulAtas('Potongan ayat surah apa?', sudah ? '' : 'Kalau benar sekarang dapat $nilai poin.'),
        _PapanAyat(
          jadi: sudah,
          isi: TextSpan(text: a.k.take(n).join(' '), children: [
            for (final w in a.k.skip(n)) WidgetSpan(alignment: PlaceholderAlignment.middle, child: Container(width: min(90.0, 22.0 + w.length * 4), height: 14, margin: const EdgeInsets.symmetric(horizontal: 5, vertical: 14), decoration: BoxDecoration(color: const Color(0xFFDDD5EE), borderRadius: BorderRadius.circular(8)))),
          ]),
        ),
        if (!sudah)
          Align(
            child: TextButton.icon(
              key: const Key('tebak-buka'),
              onPressed: n >= a.k.length
                  ? null
                  : () {
                      SuaraKuis.getar();
                      SuaraKuis.bunyi('daun');
                      setState(() => terbuka = min(a.k.length, terbuka + 2));
                    },
              icon: const Icon(Icons.visibility_outlined, size: 21),
              label: Text(n < a.k.length ? 'Buka 2 kata lagi' : 'Semua kata sudah terbuka'),
              style: TextButton.styleFrom(minimumSize: const Size(0, 48), foregroundColor: Colors.white, disabledForegroundColor: const Color(0xB3FFFFFF), textStyle: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w700)),
            ),
          ),
      ]),
      isi: [
        for (final v in widget.q.opsi)
          Padding(
            padding: const EdgeInsets.only(bottom: 14),
            child: OpsiJawab(
              key: Key('surah-$v'),
              tanda: true,
              nada: !sudah ? '' : v == a.s ? 'benar' : v == pilih ? 'salah' : 'redup',
              ketuk: sudah
                  ? null
                  : () {
                      pilih = v;
                      s.jawab(v == a.s, v == a.s ? nilai : 0);
                      SuaraKuis.bacaNanti(a.s, a.a);
                    },
              child: SizedBox(width: double.infinity, child: Text(namaSurah(v), style: const TextStyle(fontSize: 18.5, fontWeight: FontWeight.w700))),
            ),
          ),
      ],
      bawah: !sudah ? null : _kaki(s, belum: 'Belum tepat', isi: 'QS. ${namaSurah(a.s)} ayat ${a.a}', tambahan: DuaAyat(a.s, a.a)),
    );
  }
}

// ---------- Kartu Pasangan ----------
const _warnaPasang = [Wl(0xFFDDF3EA), Wl(0xFFFCF0D4), Wl(0xFFE2EFFA), Wl(0xFFFBE3EA), Wl(0xFFEEE8FA), Wl(0xFFFFE7D9)];

class _Kartu extends StatefulWidget {
  const _Kartu({super.key, required this.s, required this.q});
  final SesiMain s;
  final SoalKartu q;

  @override
  State<_Kartu> createState() => _KartuState();
}

class _KartuState extends State<_Kartu> {
  final terbuka = <int>[], dapat = <int>[], _t = <Timer>[];
  String kata = '';

  void _nanti(int ms, VoidCallback f) => _t.add(Timer(Duration(milliseconds: ms), () {
        if (mounted) f();
      }));

  @override
  void dispose() {
    for (final t in _t) {
      t.cancel();
    }
    super.dispose();
  }

  void _ketuk(int i) {
    final s = widget.s, q = widget.q;
    if (terbuka.length > 1 || terbuka.contains(i) || dapat.contains(q.kartu[i].i)) return;
    setState(() => terbuka.add(i));
    SuaraKuis.getar();
    SuaraKuis.bunyi('kartu');
    if (terbuka.length < 2) return;
    s.balik++;
    final x = q.kartu[terbuka[0]], y = q.kartu[terbuka[1]];
    if (x.i != y.i) {
      _nanti(480, () => SuaraKuis.bunyi('batal'));
      _nanti(1150, () {
        setState(terbuka.clear);
        SuaraKuis.bunyi('kartu');
      });
      return;
    }
    _nanti(420, () {
      setState(() {
        dapat.add(x.i);
        terbuka.clear();
        kata = '${q.pas[x.i].$1}: ${q.pas[x.i].$2}';
      });
      s.poin += 5;
      SuaraKuis.getar(true);
      SuaraKuis.bunyi('benar', dapat.length);
      SuaraKuis.sorakBenar(dapat.length);
      if (dapat.length == q.pas.length) {
        _nanti(1300, () {
          s.poin += s.balik <= 10 ? 20 : s.balik <= 15 ? 10 : 0;
          s.tutup(dapat.length, q.pas.length, s.balik <= 10 ? 3 : s.balik <= 15 ? 2 : 1);
          s.segar();
        });
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final s = widget.s, q = widget.q;
    return _rangka(
      s,
      ruas: false,
      atas: _judulAtas(q.jenis, kata.isEmpty ? 'Balik dua kartu. Ingat letaknya, lalu temukan pasangannya.' : kata),
      isi: [
        for (var b = 0; b < q.kartu.length; b += 3)
          Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: Row(spacing: 10, children: [
              for (var i = b; i < b + 3; i++)
                Expanded(
                  child: _KartuBalik(
                    key: Key('kartu-$i'),
                    k: q.kartu[i],
                    no: i + 1,
                    buka: terbuka.contains(i) || dapat.contains(q.kartu[i].i),
                    warna: dapat.contains(q.kartu[i].i) ? _warnaPasang[dapat.indexOf(q.kartu[i].i) % _warnaPasang.length] : null,
                    ketuk: () => _ketuk(i),
                  ),
                ),
            ]),
          ),
        const SizedBox(height: 6),
        Text('${dapat.length} dari ${q.pas.length} pasangan. ${s.balik > 0 ? '${s.balik} kali membalik. ' : ''}Sampai 10 kali dapat 3 bintang.', textAlign: TextAlign.center, style: const TextStyle(fontSize: 14.5, height: 1.4, color: Warna.redup)),
      ],
    );
  }
}

class _KartuBalik extends StatelessWidget {
  const _KartuBalik({super.key, required this.k, required this.no, required this.buka, required this.ketuk, this.warna});
  final KartuMain k;
  final int no;
  final bool buka;
  final Color? warna;
  final VoidCallback ketuk;

  @override
  Widget build(BuildContext context) => Semantics(
        button: true,
        label: buka ? k.t : 'Kartu $no, tertutup',
        excludeSemantics: true,
        child: GestureDetector(
          onTap: ketuk,
          child: TweenAnimationBuilder<double>(
            tween: Tween(end: buka ? 1 : 0),
            duration: gerak(context, 340),
            curve: Curves.easeInOut,
            builder: (_, v, __) {
              final depan = v > .5;
              return Transform(
                alignment: Alignment.center,
                transform: Matrix4.identity()
                  ..setEntry(3, 2, .0014)
                  ..rotateY(depan ? (v - 1) * pi : v * pi),
                child: Container(
                  height: 118,
                  padding: const EdgeInsets.all(6),
                  alignment: Alignment.center,
                  decoration: BoxDecoration(
                    color: depan ? warna ?? Warna.kartu : const Color(0xFF0E6B5D),
                    borderRadius: BorderRadius.circular(18),
                    border: Border.all(color: depan ? (warna == null ? Warna.garisTipis : benarKuis) : const Color(0xFFF3BE52), width: 2.5),
                    boxShadow: const [BoxShadow(color: Color(0x33142A22), offset: Offset(0, 4))],
                  ),
                  child: depan
                      ? FittedBox(
                          fit: BoxFit.scaleDown,
                          child: ConstrainedBox(
                            constraints: const BoxConstraints(maxWidth: 104),
                            child: Column(mainAxisSize: MainAxisSize.min, children: [
                              if (k.ar.isNotEmpty) Text(k.ar, textDirection: TextDirection.rtl, textAlign: TextAlign.center, style: gayaAyatMain.copyWith(fontSize: 24, height: 1.6)),
                              Text(k.t, textAlign: TextAlign.center, style: TextStyle(fontSize: k.arti ? 15 : 16.5, height: 1.25, fontWeight: k.arti ? FontWeight.w600 : FontWeight.w800)),
                            ]),
                          ),
                        )
                      : const Icon(Icons.auto_awesome, size: 38, color: Color(0xFFF3BE52)),
                ),
              );
            },
          ),
        ),
      );
}

// ---------- Benar atau Salah ----------
class _Geser extends StatefulWidget {
  const _Geser({super.key, required this.s});
  final SesiMain s;

  @override
  State<_Geser> createState() => _GeserState();
}

class _GeserState extends State<_Geser> {
  double dx = 0;
  bool? lempar;
  bool pegang = false;
  Timer? _t;

  @override
  void dispose() {
    _t?.cancel();
    super.dispose();
  }

  void _jawab(bool v) {
    final s = widget.s, i = s.jw.length;
    if (lempar != null || i >= s.soal.length) return;
    final q = s.soal[i] as SoalGeser, ok = v == q.y;
    setState(() {
      lempar = v;
      pegang = false;
    });
    SuaraKuis.bunyi('geser');
    if (q.kunci != null) MainKuis.catatLihat(q.kunci!);
    _t = Timer(const Duration(milliseconds: 240), () {
      if (!mounted) return;
      lempar = null;
      dx = 0;
      s.i = min(i + 1, s.soal.length - 1);
      s.jawab(ok, ok ? 5 + (s.run >= 2 ? 2 : 0) : 0);
    });
  }

  @override
  Widget build(BuildContext context) {
    final s = widget.s, n = s.soal.length, i = s.jw.length, usai = i >= n, lebar = MediaQuery.sizeOf(context).width, x = lempar == null ? dx : (lempar! ? lebar : -lebar) * 1.2;
    final lalu = i > 0 ? (s.soal[i - 1] as SoalGeser, s.jw[i - 1]) : null;
    return _rangka(
      s,
      atas: SizedBox(
        height: 250,
        child: Stack(clipBehavior: Clip.none, alignment: Alignment.center, children: [
          for (final k in [2, 1])
            if (i < n - k) Transform.translate(offset: Offset(0, k * 9), child: Transform.scale(scale: 1 - k * .05, child: const _KartuGeser(isi: SizedBox.shrink(), redup: true))),
          if (usai)
            const _KartuGeser(isi: Text('Semua kartu sudah dijawab.', textAlign: TextAlign.center, style: TextStyle(fontSize: 19, fontWeight: FontWeight.w700, color: WarnaDasar.tinta)))
          else
            GestureDetector(
              key: const Key('geser-kartu'),
              onHorizontalDragStart: (_) => setState(() => pegang = true),
              onHorizontalDragUpdate: (d) => setState(() => dx += d.delta.dx),
              onHorizontalDragCancel: () => setState(() {
                pegang = false;
                dx = 0;
              }),
              onHorizontalDragEnd: (_) {
                if (dx.abs() > 80) return _jawab(dx > 0);
                setState(() {
                  pegang = false;
                  dx = 0;
                });
              },
              child: AnimatedContainer(
                key: ValueKey(i),
                duration: pegang ? Duration.zero : gerak(context, 230),
                transformAlignment: Alignment.center,
                transform: Matrix4.translationValues(x, 0, 0)..rotateZ(x / 22 * pi / 180),
                child: _KartuGeser(cap: x, isi: _isi(s.soal[i] as SoalGeser)),
              ),
            ),
        ]),
      ),
      isi: [
        if (usai)
          TombolKuis('Lihat hasil', key: const Key('kuis-lanjut'), ketuk: () {
            s.tutup(s.benar, n);
            s.segar();
          })
        else
          Row(spacing: 12, children: [
            for (final (v, t, ic, w) in const [(false, 'Salah', Icons.close, salahKuis), (true, 'Benar', Icons.check, benarKuis)])
              Expanded(child: TombolKuis(t, key: Key('geser-$t'), ikon: ic, warna: w, warnaTeks: Colors.white, ketuk: () => _jawab(v))),
          ]),
        const SizedBox(height: 16),
        if (lalu case (final q, final j))
          Container(
            key: const Key('geser-bahas'),
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(color: j.ok ? const Wl(0xFFDDF5E6) : const Wl(0xFFFDE6E1), borderRadius: BorderRadius.circular(20)),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(children: [Expanded(child: Text(j.ok ? pujiKuis(i, s.run) : 'Belum tepat', style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800))), if (j.poin > 0) Text('+${j.poin}', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800))]),
              if (!j.ok) Padding(padding: const EdgeInsets.only(top: 4), child: Text('"${q.t}"', style: const TextStyle(fontSize: 15, height: 1.45, color: Warna.redup))),
              const SizedBox(height: 4),
              Text(q.j, style: const TextStyle(fontSize: 16, height: 1.5)),
              if (q.s.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 4), child: Text(q.s, style: const TextStyle(fontSize: 13.5, height: 1.4, color: Warna.redup))),
            ]),
          )
        else
          _caraMain('Geser kartu ke kanan bila benar, ke kiri bila salah.'),
      ],
    );
  }

  Widget _isi(SoalGeser q) => Column(mainAxisSize: MainAxisSize.min, children: [
        if (q.ar != null) Text(q.ar!, textDirection: TextDirection.rtl, style: gayaAyatMain.copyWith(fontSize: 34, color: WarnaDasar.tinta)),
        Text(q.t, key: const Key('main-tanya'), textAlign: TextAlign.center, style: const TextStyle(fontSize: 20, height: 1.4, fontWeight: FontWeight.w700, color: WarnaDasar.tinta)),
      ]);
}

class _KartuGeser extends StatelessWidget {
  const _KartuGeser({required this.isi, this.redup = false, this.cap = 0});
  final Widget isi;
  final bool redup;
  final double cap;

  @override
  Widget build(BuildContext context) => Container(
        width: double.infinity,
        height: 218,
        padding: const EdgeInsets.all(20),
        decoration: BoxDecoration(color: redup ? const Color(0x73FFFFFF) : Colors.white, borderRadius: BorderRadius.circular(28), boxShadow: redup ? null : const [BoxShadow(color: Color(0x33000000), blurRadius: 14, offset: Offset(0, 6))]),
        child: Stack(children: [
          Positioned.fill(child: Center(child: SingleChildScrollView(child: isi))),
          for (final (t, w, a, v) in [('Benar', benarKuis, Alignment.topRight, cap), ('Salah', salahKuis, Alignment.topLeft, -cap)])
            if (v > 4)
              Align(
                alignment: a,
                child: Opacity(
                  opacity: (v / 90).clamp(0, 1).toDouble(),
                  child: Container(padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 4), decoration: BoxDecoration(color: w, borderRadius: BorderRadius.circular(12)), child: Text(t, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: Colors.white))),
                ),
              ),
        ]),
      );
}

// ---------- Jejak Ayat ----------
class _Jejak extends StatefulWidget {
  const _Jejak({super.key, required this.s, required this.q});
  final SesiMain s;
  final SoalJejak q;

  @override
  State<_Jejak> createState() => _JejakState();
}

class _JejakState extends State<_Jejak> {
  static const _tinggi = 84.0;
  int k = 0, keliru = 0, macet = 0, goyang = -1;
  int? _p;
  bool _buntu = false;
  double _lebar = 1;

  /// True bila petak itu kata berikutnya.
  bool _injak(int p) {
    final s = widget.s, q = widget.q, a = q.x;
    if (s.jw.length > s.i || k >= a.k.length || q.j.take(k).contains(p)) return false;
    if (q.j[k] == p) {
      setState(() {
        k++;
        macet = 0;
      });
      SuaraKuis.getar();
      if (k < a.k.length) {
        SuaraKuis.bunyi('kata', k - 1);
      } else {
        s.jawab(keliru <= 1, keliru == 0 ? 14 : keliru == 1 ? 9 : 3);
        SuaraKuis.bacaNanti(a.s, a.a);
      }
      return true;
    }
    setState(() {
      keliru++;
      macet++;
      goyang = p;
    });
    SuaraKuis.getar(true);
    SuaraKuis.bunyi('batal');
    return false;
  }

  int _petak(Offset o, bool longgar) {
    final x = o.dx / _lebar * kolomJejak, y = o.dy / _tinggi;
    if (x < 0 || y < 0 || x >= kolomJejak || y >= widget.q.baris) return -1;
    return longgar || ((x % 1 - .5).abs() < .33 && (y % 1 - .5).abs() < .36) ? y.floor() * kolomJejak + x.floor() : -1;
  }

  void _turun(PointerDownEvent e) {
    final p = _petak(e.localPosition, true);
    if (p < 0) return;
    final lama = widget.q.j.take(k).contains(p);
    _p = p;
    _buntu = !lama && !_injak(p);
  }

  void _gerak(PointerMoveEvent e) {
    if (_p == null) return;
    final p = _petak(e.localPosition, false), q = widget.q;
    if (p < 0 || p == _p) return;
    _p = p;
    if (q.j.take(k).contains(p)) {
      _buntu = false;
    } else if ((k < q.j.length && p == q.j[k]) || !_buntu) {
      _buntu = !_injak(p);
    }
  }

  void _lepas(PointerEvent _) => _p = null;

  @override
  Widget build(BuildContext context) {
    final s = widget.s, q = widget.q, a = q.x, sudah = s.jw.length > s.i, warna = Color(s.x.w);
    return _rangka(
      s,
      atas: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        _judulAtas('QS. ${namaSurah(a.s)} ayat ${a.a}', sudah ? '' : macet >= 2 ? 'Kata berikutnya sudah ditandai.' : k > 0 ? 'Teruskan ke kata di sebelahnya.' : 'Tarik jari dari kata pertama, lalu ke kata di sebelahnya.'),
        _PapanAyat(jadi: sudah, isi: TextSpan(text: a.k.take(k).join(' '), children: [if (!sudah) _titik])),
      ]),
      isi: [
        LayoutBuilder(builder: (context, b) {
          _lebar = b.maxWidth;
          return RawGestureDetector(
            // jari yang menarik di papan tidak menggulir layar
            gestures: {EagerGestureRecognizer: GestureRecognizerFactoryWithHandlers<EagerGestureRecognizer>(EagerGestureRecognizer.new, (_) {})},
            child: Listener(
              key: const Key('jejak-papan'),
              behavior: HitTestBehavior.opaque,
              onPointerDown: _turun,
              onPointerMove: _gerak,
              onPointerUp: _lepas,
              onPointerCancel: _lepas,
              child: SizedBox(
                height: _tinggi * q.baris,
                child: CustomPaint(
                  painter: _GarisJejak(q.j.take(k).toList(), q.baris),
                  child: Column(children: [
                    for (var y = 0; y < q.baris; y++)
                      Expanded(
                        child: Row(children: [
                          for (var x = 0; x < kolomJejak; x++)
                            Expanded(child: _ubin(context, y * kolomJejak + x, sudah, warna)),
                        ]),
                      ),
                  ]),
                ),
              ),
            ),
          );
        }),
      ],
      bawah: !sudah ? null : _kaki(s, belum: 'Jejaknya sudah ketemu', isi: s.jw[s.i].ok ? '' : 'Lebih dari satu kali keliru, jadi belum dihitung benar.', tambahan: DuaAyat(a.s, a.a)),
    );
  }

  Widget _ubin(BuildContext context, int p, bool sudah, Color warna) {
    final q = widget.q, i = q.j.indexOf(p), lewat = i >= 0 && i < k, bantu = macet >= 2 && i == k && !sudah;
    return Semantics(
      button: true,
      selected: lewat,
      onTap: sudah ? null : () => _injak(p),
      child: Goyang(
        ke: goyang == p ? keliru : 0,
        child: Opacity(
          opacity: sudah && !lewat ? .35 : 1,
          child: AnimatedContainer(
            key: Key('jejak-$p'),
            duration: gerak(context, 180),
            margin: const EdgeInsets.all(6),
            padding: const EdgeInsets.symmetric(horizontal: 4),
            alignment: Alignment.center,
            decoration: BoxDecoration(color: lewat ? warna : bantu ? const Wl(0xFFFFE9AE) : Warna.kartu, borderRadius: BorderRadius.circular(20), border: Border.all(color: lewat ? kuningKuis : bantu ? kuningTua : Warna.garisTipis, width: 2)),
            child: FittedBox(fit: BoxFit.scaleDown, child: Text(q.isi[p], textDirection: TextDirection.rtl, style: gayaAyatMain.copyWith(fontSize: 25, height: 1.7, color: lewat ? Colors.white : Warna.tinta))),
          ),
        ),
      ),
    );
  }
}

class _GarisJejak extends CustomPainter {
  const _GarisJejak(this.j, this.baris);
  final List<int> j;
  final int baris;

  @override
  void paint(Canvas c, Size z) {
    if (j.length < 2) return;
    final w = z.width / kolomJejak, h = z.height / baris;
    c.drawPath(
        Path()..addPolygon([for (final p in j) Offset((p % kolomJejak + .5) * w, (p ~/ kolomJejak + .5) * h)], false),
        Paint()
          ..style = PaintingStyle.stroke
          ..strokeWidth = 18
          ..strokeCap = StrokeCap.round
          ..strokeJoin = StrokeJoin.round
          ..color = const Color(0xFFFFD65C));
  }

  @override
  bool shouldRepaint(_GarisJejak o) => o.j.length != j.length;
}

// ---------- Panen Buah ----------
const _pohonPanen =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 330 330" preserveAspectRatio="none"><path d="M148 330c8-40 6-70 4-110h26c-2 40-4 70 6 110z" fill="#8A5A34"/><path d="M165 4c46-6 78 14 92 40 40 2 66 34 60 72 16 30 10 70-20 88-8 38-46 58-84 48-28 20-68 20-96 0-38 10-76-10-84-48-30-18-36-58-20-88-6-38 20-70 60-72 14-26 46-46 92-40z" fill="#4E9E57"/><path d="M165 22c36-4 62 12 74 34 30 2 50 24 46 54-40-26-200-26-240 0-4-30 16-52 46-54 12-22 38-38 74-34z" fill="#6DBB68"/></svg>';
const _warnaBuah = [(Color(0xFFC9401F), Colors.white), (Color(0xFFF0B429), teksKuning), (Color(0xFFB2336F), Colors.white), (Color(0xFFF19A34), teksKuning)];
String _keranjang(int n) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 58">${[for (var i = 0; i < n; i++) '<circle cx="${30 + i % 5 * 15}" cy="${18 - i ~/ 5 * 9}" r="9" fill="${const ['#E4572E', '#F0B429', '#C2417F', '#E58B1E'][i % 4]}"/>'].join()}<path d="M8 21h104l-11 32a6 6 0 0 1-6 4H25a6 6 0 0 1-6-4z" fill="#C98A3C"/><path d="M8 21h104l-2.5 8h-99z" fill="#E0A95B"/><path d="M36 30l5 26M60 30v26M84 30l-5 26M17 41h86" stroke="#A56C28" stroke-width="2.5" fill="none"/></svg>';

class _Panen extends StatefulWidget {
  const _Panen({super.key, required this.s, required this.q});
  final SesiMain s;
  final SoalPanen q;

  @override
  State<_Panen> createState() => _PanenState();
}

class _PanenState extends State<_Panen> {
  final petik = <int>[], salah = <int>[];
  Timer? _t;

  @override
  void dispose() {
    _t?.cancel();
    super.dispose();
  }

  int get jml => widget.q.buah.where((b) => b.$2).length;

  void _ketuk(int i) {
    if (petik.contains(i) || salah.contains(i) || petik.length == jml) return;
    if (widget.q.buah[i].$2) {
      setState(() => petik.add(i));
      SuaraKuis.getar();
      SuaraKuis.bunyi('petik', petik.length);
      if (petik.length == jml) {
        final x = salah.length;
        _t = Timer(const Duration(milliseconds: 650), () => widget.s.jawab(x <= 1, x == 0 ? 12 : x == 1 ? 8 : 3));
      }
    } else {
      setState(() => salah.add(i));
      SuaraKuis.getar(true);
      SuaraKuis.bunyi('salah');
    }
  }

  @override
  Widget build(BuildContext context) {
    final s = widget.s, q = widget.q, sudah = s.jw.length > s.i, sisa = jml - petik.length;
    return _rangka(
      s,
      atas: _judulAtas(q.t, sisa == jml ? 'Ada $jml buah yang sesuai.' : sisa > 0 ? 'Tinggal $sisa lagi.' : 'Semua sudah dipetik.'),
      isi: [
        Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 420),
            child: AspectRatio(
              aspectRatio: 1 / 1.06,
              child: Stack(children: [
                Positioned.fill(child: ExcludeSemantics(child: SvgPicture.string(_pohonPanen, fit: BoxFit.fill))),
                Positioned.fill(
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(16, 16, 16, 58),
                    child: Column(children: [
                      for (var y = 0; y < 3; y++) Expanded(child: Row(children: [for (var x = 0; x < 3; x++) Expanded(child: _buah(context, y * 3 + x))])),
                    ]),
                  ),
                ),
              ]),
            ),
          ),
        ),
        Center(child: SvgPicture.string(_keranjang(petik.length), width: 124, excludeFromSemantics: true)),
      ],
      bawah: !sudah
          ? null
          : _kaki(
              s,
              belum: 'Panennya selesai',
              isi: s.jw[s.i].ok ? '' : 'Lebih dari satu buah keliru, jadi belum dihitung benar.',
              sumber: q.s,
              tambahan: Align(
                alignment: Alignment.centerLeft,
                child: OutlinedButton.icon(
                  onPressed: () => bukaPelajaran(context, q.buka),
                  icon: const Icon(Icons.menu_book_outlined, size: 20),
                  label: const Text('Pelajari'),
                  style: OutlinedButton.styleFrom(minimumSize: const Size(0, 46), backgroundColor: Warna.kartu, foregroundColor: Warna.hijau, textStyle: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
                ),
              ),
            ),
    );
  }

  Widget _buah(BuildContext context, int i) {
    final q = widget.q, t = q.buah[i].$1, sudah = petik.contains(i), no = salah.contains(i);
    final (w, tk) = _warnaBuah[i % 4];
    return Goyang(
      ke: no ? 1 : 0,
      child: AnimatedOpacity(
        duration: gerak(context, 380),
        opacity: sudah ? 0 : no ? .4 : 1,
        child: AnimatedSlide(
          duration: gerak(context, 380),
          curve: Curves.easeIn,
          offset: Offset(0, sudah ? 1.2 : 0),
          child: Semantics(
            button: true,
            enabled: !sudah && !no,
            child: GestureDetector(
              key: Key('buah-$i'),
              behavior: HitTestBehavior.opaque,
              onTap: () => _ketuk(i),
              child: Container(
                margin: const EdgeInsets.all(4),
                padding: const EdgeInsets.all(8),
                alignment: Alignment.center,
                decoration: BoxDecoration(color: w, borderRadius: BorderRadius.circular(34), boxShadow: [BoxShadow(color: gelapkan(w, .28), offset: const Offset(0, 4))]),
                child: FittedBox(
                  fit: BoxFit.scaleDown,
                  child: ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 96),
                    child: Text(t, textAlign: TextAlign.center, textDirection: q.ar ? TextDirection.rtl : null, style: q.ar ? gayaAyatMain.copyWith(fontSize: q.kata ? 24 : 34, height: 1.6, color: tk) : TextStyle(fontSize: 14.5, height: 1.2, fontWeight: FontWeight.w800, color: tk)),
                  ),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

// ---------- Simak Qari ----------
class _Simak extends StatefulWidget {
  const _Simak({super.key, required this.s, required this.q});
  final SesiMain s;
  final SoalSimak q;

  @override
  State<_Simak> createState() => _SimakState();
}

class _SimakState extends State<_Simak> {
  static const _tanya = {'ayat': 'Ayat mana yang dibaca?', 'surah': 'Ayat ini dari surah apa?', 'lanjut': 'Apa ayat sesudahnya?'};
  bool sudah = false, gagal = false;
  int pilih = -1;
  Timer? _t;

  (int, int) get _ini => (widget.q.x.s, widget.q.x.a);

  @override
  void initState() {
    super.initState();
    SuaraKuis.ayatMain.addListener(_dengar);
    if (widget.s.i > 0) _t = Timer(const Duration(milliseconds: 450), _putar);
  }

  @override
  void dispose() {
    _t?.cancel();
    SuaraKuis.ayatMain.removeListener(_dengar);
    super.dispose();
  }

  void _dengar() {
    if (mounted && SuaraKuis.ayatMain.value == _ini && !sudah) setState(() => sudah = true);
  }

  Future<void> _putar() async {
    if (SuaraKuis.ayatMain.value == _ini) return SuaraKuis.hentiAyat();
    setState(() => gagal = false);
    final ok = await SuaraKuis.bacaAyat(_ini.$1, _ini.$2);
    if (!ok && mounted && widget.s.jw.length <= widget.s.i) setState(() => gagal = true);
  }

  @override
  Widget build(BuildContext context) {
    final s = widget.s, q = widget.q, a = q.x, jadi = s.jw.length > s.i;
    return _rangka(
      s,
      atas: Column(children: [
        SizedBox(width: double.infinity, child: _judulAtas(_tanya[q.jenis]!)),
        const SizedBox(height: 14),
        ValueListenableBuilder(
          valueListenable: SuaraKuis.ayatMain,
          builder: (context, v, _) {
            final main = v == _ini;
            return Column(children: [
              Semantics(
                button: true,
                label: main ? 'Hentikan bacaan' : sudah ? 'Dengarkan lagi' : 'Dengarkan ayat',
                excludeSemantics: true,
                child: GestureDetector(
                  key: const Key('simak-putar'),
                  onTap: _putar,
                  child: AnimatedContainer(
                    duration: gerak(context, 400),
                    width: 112,
                    height: 112,
                    decoration: BoxDecoration(color: kuningKuis, shape: BoxShape.circle, boxShadow: [BoxShadow(color: const Color(0x4DFFFFFF), spreadRadius: main ? 16 : 6), const BoxShadow(color: Color(0x40000000), offset: Offset(0, 5), blurRadius: 6)]),
                    child: Icon(main ? Icons.graphic_eq : Icons.volume_up_rounded, size: 56, color: teksKuning),
                  ),
                ),
              ),
              const SizedBox(height: 20),
              Text(gagal ? 'Suaranya belum bisa diputar. Periksa sinyal, lalu ketuk lagi.' : main ? 'Simak baik-baik.' : sudah ? 'Boleh didengarkan lagi.' : 'Ketuk untuk mendengar bacaan qari.', textAlign: TextAlign.center, style: const TextStyle(fontSize: 15.5, height: 1.4, color: Colors.white)),
            ]);
          },
        ),
      ]),
      isi: [
        for (final (i, o) in q.opsi.indexed)
          Padding(
            padding: const EdgeInsets.only(bottom: 14),
            child: Opacity(
              opacity: sudah || jadi ? 1 : .5,
              child: OpsiJawab(
                key: Key('simak-$i'),
                tanda: true,
                nada: !jadi ? '' : o.ok ? 'benar' : i == pilih ? 'salah' : 'redup',
                ketuk: jadi || !sudah
                    ? null
                    : () {
                        SuaraKuis.hentiAyat();
                        pilih = i;
                        s.jawab(o.ok, o.ok ? 12 : 0);
                      },
                child: SizedBox(width: double.infinity, child: Text(o.t, textDirection: o.ar ? TextDirection.rtl : null, style: o.ar ? gayaAyatMain.copyWith(fontSize: 24, height: 1.8) : const TextStyle(fontSize: 18.5, fontWeight: FontWeight.w700))),
              ),
            ),
          ),
      ],
      bawah: !jadi ? null : _kaki(s, belum: 'Belum tepat', isi: 'QS. ${namaSurah(a.s)} ayat ${a.a}', tambahan: DuaAyat(a.s, a.a, dengar: q.jenis == 'lanjut' ? a.a + 1 : a.a, label: q.jenis == 'lanjut' ? 'Dengarkan lanjutannya' : 'Dengarkan')),
    );
  }
}

// ---------- Kilat 60 Detik ----------
class _Kilat extends StatefulWidget {
  const _Kilat({super.key, required this.s});
  final SesiMain s;

  @override
  State<_Kilat> createState() => _KilatState();
}

class _KilatState extends State<_Kilat> {
  static const _lama = 60000;
  int siap = 3, sisa = _lama;
  JawabKuis? jw;
  Timer? _mulai, _jam, _lanjut;
  int _lalu = 0;

  @override
  void initState() {
    super.initState();
    SuaraKuis.bunyi('kata');
    _mulai = Timer.periodic(const Duration(milliseconds: 750), (t) {
      setState(() => siap--);
      if (siap > 0) return unawaited(SuaraKuis.bunyi('kata', 3 - siap));
      t.cancel();
      SuaraKuis.bunyi('pilih');
      _jam = Timer.periodic(const Duration(milliseconds: 100), _detak);
    });
  }

  /// Waktu tidak berjalan selama aplikasi tidak terlihat.
  void _detak(Timer t) {
    final k = t.tick * 100, d = k - _lalu, dulu = (sisa / 1000).ceil();
    _lalu = k;
    if (d > 1500 || !(ModalRoute.of(context)?.isCurrent ?? true)) return;
    sisa = max(0, sisa - d);
    final kini = (sisa / 1000).ceil();
    if (kini != dulu) {
      setState(() {});
      if (kini > 0 && kini <= 5) SuaraKuis.bunyi('ketuk');
    }
    if (sisa <= 0) {
      t.cancel();
      _usai();
    }
  }

  void _usai() {
    _lanjut?.cancel();
    final s = widget.s, n = s.benar;
    SuaraKuis.bunyi('tingkat');
    SuaraKuis.hentiBicara();
    s.tutup(n, s.jw.length, n >= targetKilat[2] ? 3 : n >= targetKilat[1] ? 2 : n >= targetKilat[0] ? 1 : 0);
    s.segar();
  }

  @override
  void dispose() {
    _mulai?.cancel();
    _jam?.cancel();
    _lanjut?.cancel();
    super.dispose();
  }

  void _jawab(JawabKuis j) {
    final s = widget.s;
    if (jw != null || siap > 0 || s.hasil != null) return;
    s.run = j.ok ? s.run + 1 : 0;
    final n = j.ok ? 5 + min(5, s.run ~/ 3) : 0;
    s.jw.add((ok: j.ok, poin: n));
    s.poin += n;
    SuaraKuis.getar(!j.ok);
    SuaraKuis.bunyi(j.ok ? 'benar' : 'salah', min(5, s.run));
    if (s.run > 0 && s.run % 5 == 0) SuaraKuis.sorak('runtun', 100);
    setState(() => jw = j);
    _lanjut = Timer(Duration(milliseconds: j.ok ? 380 : 950), () => setState(() {
          s.i++;
          jw = null;
        }));
  }

  @override
  Widget build(BuildContext context) {
    final s = widget.s, detik = (sisa / 1000).ceil();
    if (siap > 0) {
      return _rangka(
        s,
        ruas: false,
        atas: SizedBox(
          height: 320,
          child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
            const Text('Jawab sebanyak-banyaknya dalam 60 detik', textAlign: TextAlign.center, style: TextStyle(fontSize: 20, height: 1.35, fontWeight: FontWeight.w700)),
            TweenAnimationBuilder<double>(key: ValueKey(siap), tween: Tween(begin: 1.6, end: 1), duration: gerak(context, 500), curve: Curves.easeOutBack, builder: (_, v, a) => Transform.scale(scale: v, child: a), child: Text('$siap', style: const TextStyle(fontSize: 110, height: 1.3, fontWeight: FontWeight.w900, color: kuningKuis))),
          ]),
        ),
        isi: const [],
      );
    }
    final q = s.soal[s.i % s.soal.length] as SoalKuis;
    Widget angka(int n, String t) => Expanded(child: Column(children: [Text('$n', style: const TextStyle(fontSize: 30, fontWeight: FontWeight.w900)), Text(t, style: const TextStyle(fontSize: 13.5))]));
    return _rangka(
      s,
      ruas: false,
      atas: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Row(children: [
          angka(s.benar, 'benar'),
          Semantics(
            label: '$detik detik lagi',
            excludeSemantics: true,
            child: SizedBox(
              width: 84,
              height: 84,
              child: Stack(fit: StackFit.expand, children: [
                CircularProgressIndicator(value: sisa / _lama, strokeWidth: 8, strokeCap: StrokeCap.round, color: detik <= 10 ? const Color(0xFFFFC2B3) : kuningKuis, backgroundColor: const Color(0x33FFFFFF)),
                Center(child: Text('$detik', key: const Key('kilat-sisa'), style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w900))),
              ]),
            ),
          ),
          angka(s.run, 'beruntun'),
        ]),
        const SizedBox(height: 14),
        TanyaKuis(q, sudah: true),
      ]),
      isi: [KeyedSubtree(key: ValueKey(s.i), child: JawabanKuis(q: q, jw: jw, jawab: _jawab))],
    );
  }
}
