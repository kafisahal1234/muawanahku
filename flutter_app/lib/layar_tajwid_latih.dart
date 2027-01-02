// Latihan Tajwid dengan ayat asli: kuis bab, kuis hukum, cari hukum di ayat, kelompokkan hukum, berapa harakat, dan mengenal huruf.
// Tanpa batas waktu dan tanpa nyawa, 10 soal setiap kali main. Juga latihan membaca dengan merekam suara sendiri.
import 'dart:async';
import 'dart:io';
import 'dart:math' as math;

import 'package:flutter/services.dart';
import 'package:path_provider/path_provider.dart';
import 'package:record/record.dart';

import 'alat_layar.dart';
import 'belajar_tajwid.dart';
import 'gambar_tajwid.dart' show gayaArab;
import 'layar_fiqih.dart' show labelFiqih, wadahFiqih;
import 'layar_tajwid.dart';
import 'layar_tajwid_buku.dart' show LayarTemaTajwid;
import 'layar_tajwid_panduan.dart' show putarContohAyat;
import 'maktabah.dart' show AturKitab;
import 'material.dart';
import 'quran.dart';
import 'suara_kecil.dart';
import 'tema.dart' show gerak;

const _hijau = Color(0xFF2E9B6E), _merah = Color(0xFFD0563F);

/// Satu soal pilihan ganda; [ayat] menampilkan ayat dengan bagian yang ditandai, [huruf] satu huruf besar.
typedef SoalTajwid = ({String t, ContohAyat? ayat, HurufHijaiyah? huruf, List<String> pilihan, int benar, String j});

/// Soal bab: dari daftar soal, ditambah paling banyak 6 soal dari contoh ayat; diambil 8.
List<SoalTajwid> soalBab(BabTajwid b) {
  final l = <SoalTajwid>[
    for (final s in b.soal)
      if (acak([for (var i = 0; i < s.pilihan.length; i++) i]) case final o) (t: s.t, ayat: null, huruf: null, pilihan: [for (final i in o) s.pilihan[i]], benar: o.indexOf(s.benar), j: s.j),
  ];
  final ids = {for (final m in b.materi) if ((Tajwid.contoh[m.contoh] ?? const []).isNotEmpty) m.contoh}.toList();
  if (ids.length >= 2) {
    for (final id in [...acak(ids), ...acak(ids)].take(6)) {
      l.add(_soalHukum(id, ids, 'Bagian yang ditandai dibaca dengan hukum apa?'));
    }
  }
  return acak(l).take(8).toList();
}

SoalTajwid _soalHukum(String id, List<String> kelompok, String t) {
  final p = acak([id, ...acak(kelompok.where((x) => x != id)).take(3)]);
  return (t: t, ayat: ambil(Tajwid.contoh[id]!), huruf: null, pilihan: [for (final x in p) Tajwid.label[x] ?? x], benar: p.indexOf(id), j: Tajwid.inti(id));
}

List<SoalTajwid> soalHukum() {
  final l = <SoalTajwid>[];
  for (final k in acak([...Tajwid.kelompokHukum, ...Tajwid.kelompokHukum])) {
    final ada = [for (final id in k) if ((Tajwid.contoh[id] ?? const []).isNotEmpty) id];
    if (l.length < 10 && ada.length > 1) l.add(_soalHukum(ambil(ada), ada, 'Apa hukum bacaan pada bagian yang ditandai?'));
  }
  return l;
}

String namaHuruf(HurufHijaiyah h) => '${h.nama.split(' (').first}${h.id == 'h-ha' ? ' (ح)' : h.id == 'h-haa' ? ' (ه)' : ''}';

List<SoalTajwid> soalHuruf(String mode) => [
      for (final h in acak(Tajwid.huruf).take(10))
        if (mode == 'makhraj')
          (t: 'Huruf ini keluar dari mana?', ayat: null, huruf: h, pilihan: [for (final m in Tajwid.makhraj.values) m.$1], benar: Tajwid.makhraj.keys.toList().indexOf(h.makhraj), j: 'Huruf ${namaHuruf(h)} keluar dari ${Tajwid.makhraj[h.makhraj]!.$1}, ${Tajwid.makhraj[h.makhraj]!.$3.split(RegExp(' [—-] ')).first.toLowerCase()}.')
        else if (acak([h, ...acak(Tajwid.huruf.where((x) => x.id != h.id && !(const {'h-ha', 'h-haa'}.contains(x.id) && const {'h-ha', 'h-haa'}.contains(h.id)))).take(3)]) case final p)
          (t: 'Huruf apakah ini?', ayat: null, huruf: h, pilihan: [for (final x in p) namaHuruf(x)], benar: p.indexOf(h), j: 'Ini huruf ${namaHuruf(h)}, keluar dari ${Tajwid.makhraj[h.makhraj]!.$1}.'),
    ];

// ---------- bagian bersama ----------
class _BatangSoal extends StatelessWidget {
  const _BatangSoal({required this.i, required this.n, required this.benar, required this.w});
  final int i, n, benar;
  final WarnaQuran w;
  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.fromLTRB(2, 6, 2, 14),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Row(children: [Expanded(child: Text('Soal ${i + 1} dari $n', style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600, color: w.redup))), Text('$benar benar', style: TextStyle(fontSize: 13.5, color: w.redup))]),
          const SizedBox(height: 7),
          TweenAnimationBuilder<double>(tween: Tween(end: (i + 1) / n), duration: gerak(context, 260), builder: (_, v, __) => LinearProgressIndicator(value: v, minHeight: 6, borderRadius: BorderRadius.circular(4), color: WarnaQuran.emas, backgroundColor: w.garis)),
        ]),
      );
}

Widget _pilihan(String t, {required WarnaQuran w, required bool dijawab, required bool benar, required bool dipilih, required VoidCallback ketuk, required Key kunci, Widget? depan}) {
  final c = !dijawab ? null : benar ? _hijau : dipilih ? _merah : null;
  return Padding(
    padding: const EdgeInsets.only(top: 10),
    child: Opacity(
      opacity: dijawab && c == null ? .55 : 1,
      child: Material(
        color: c?.withValues(alpha: .16) ?? w.isi,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14), side: BorderSide(color: c ?? w.garis, width: c == null ? 1 : 1.6)),
        clipBehavior: Clip.antiAlias,
        child: InkWell(
          key: kunci,
          onTap: dijawab ? null : ketuk,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
            child: Row(children: [
              if (depan != null) Padding(padding: const EdgeInsets.only(right: 12), child: depan),
              Expanded(child: Text(t, style: TextStyle(fontSize: 15.5, height: 1.4, fontWeight: FontWeight.w600, color: w.tinta))),
              if (c != null) Icon(benar ? Icons.check_circle : Icons.cancel, color: c, semanticLabel: benar ? 'Jawaban benar' : 'Pilihan Anda'),
            ]),
          ),
        ),
      ),
    ),
  );
}

Widget _umpan(WarnaQuran w, bool ok, String judul, String isi, [List<Widget> bawah = const []]) => Semantics(
      liveRegion: true,
      child: kotakTajwid(w, judul: judul, warna: (ok ? _hijau : _merah).withValues(alpha: .12), nada: ok ? (w.gelap ? const Color(0xFF7FD3AE) : const Color(0xFF1B7A53)) : (w.gelap ? const Color(0xFFF0A492) : const Color(0xFFB3402E)), [
        if (isi.isNotEmpty) Text(isi, style: TextStyle(fontSize: 15, height: 1.6, color: w.tinta)),
        ...bawah,
      ]),
    );

Widget _dengar(BuildContext context, int s, int a) => Align(alignment: Alignment.centerLeft, child: TextButton.icon(onPressed: () => putarContohAyat(context, s, a), icon: const Icon(Icons.volume_up_outlined, size: 19), label: const Text('Dengarkan bacaan qari')));

/// Hasil latihan: nilai, pesan, yang perlu diulang, lalu tombol ulangi.
class _Hasil extends StatelessWidget {
  const _Hasil({required this.w, required this.benar, required this.n, required this.pesan, required this.ulang, this.terbaik, this.salah = const [], this.huruf = const [], this.ujung});
  final WarnaQuran w;
  final int benar, n;
  final String pesan;
  final VoidCallback ulang;
  final ({int best, int n})? terbaik;
  final List<String> salah;
  final List<HurufHijaiyah> huruf;
  final Widget? ujung;
  @override
  Widget build(BuildContext context) => ListView(padding: EdgeInsets.fromLTRB(16, 20, 16, 32 + ruangBawah(context)), children: [
        Center(
          child: SizedBox(
            width: 150,
            height: 150,
            child: Stack(fit: StackFit.expand, children: [
              TweenAnimationBuilder<double>(tween: Tween(begin: 0, end: benar / math.max(1, n)), duration: gerak(context, 800), curve: Curves.easeOutCubic, builder: (_, v, __) => CircularProgressIndicator(value: v, strokeWidth: 11, strokeCap: StrokeCap.round, color: WarnaQuran.emas, backgroundColor: w.garis)),
              Center(child: Column(mainAxisSize: MainAxisSize.min, children: [Text('$benar', key: const Key('nilai-latihan'), textScaler: TextScaler.noScaling, style: TextStyle(fontSize: 46, height: 1.1, fontWeight: FontWeight.w700, color: w.tinta)), Text('dari $n', textScaler: TextScaler.noScaling, style: TextStyle(fontSize: 15, color: w.redup))])),
            ]),
          ),
        ),
        const SizedBox(height: 16),
        Text(pesan, textAlign: TextAlign.center, style: TextStyle(fontSize: 17, height: 1.45, fontWeight: FontWeight.w600, color: w.tinta)),
        if (terbaik case final r?) Padding(padding: const EdgeInsets.only(top: 6), child: Text('Nilai terbaik ${r.best} dari ${r.n}', textAlign: TextAlign.center, style: TextStyle(fontSize: 14, color: w.redup))),
        if (salah.isNotEmpty) ...[
          labelFiqih('Perlu diulang', w),
          wadahFiqih(w, [for (final id in salah.toSet()) ListTile(title: Text(Tajwid.label[id] ?? id, style: TextStyle(fontWeight: FontWeight.w600, color: w.tinta)), subtitle: Text(Tajwid.inti(id), style: TextStyle(height: 1.45, color: w.redup)), trailing: Icon(Icons.chevron_right, color: w.redup), onTap: () => bukaHukum(context, id))]),
        ],
        if (huruf.isNotEmpty) ...[
          labelFiqih('Pelajari lagi', w),
          Wrap(spacing: 8, runSpacing: 8, children: [for (final h in huruf) ActionChip(label: Text('${h.ar}  ${h.nama.split(' (').first}'), onPressed: () => buka(context, LayarTemaTajwid(id: h.id)))]),
        ],
        if (ujung != null) Padding(padding: const EdgeInsets.only(top: 16), child: ujung),
        const SizedBox(height: 22),
        FilledButton(key: const Key('ulangi-latihan'), style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(52)), onPressed: ulang, child: const Text('Ulangi dengan soal baru')),
        const SizedBox(height: 8),
        TextButton(onPressed: () => Navigator.pop(context), child: const Text('Selesai')),
      ]);
}

/// Kata-kata ayat yang bisa diketuk satu per satu.
class _KataAyat extends StatelessWidget {
  const _KataAyat({required this.c, required this.w, required this.buka, required this.pilih, this.salah});
  final ContohAyat c;
  final WarnaQuran w;
  final bool buka;
  final int? salah;
  final ValueChanged<int> pilih;
  @override
  Widget build(BuildContext context) {
    final kena = {for (final x in c.sorot) x.$1};
    return Column(children: [
      Wrap(textDirection: TextDirection.rtl, alignment: WrapAlignment.center, spacing: 2, children: [
        for (final (i, k) in Quran.kelompok(c.s, c.a).indexed)
          Material(
            color: buka && kena.contains(i) ? _hijau.withValues(alpha: .22) : salah == i ? _merah.withValues(alpha: .2) : Colors.transparent,
            borderRadius: BorderRadius.circular(10),
            child: InkWell(
              key: Key('kata-$i'),
              borderRadius: BorderRadius.circular(10),
              onTap: buka ? null : () => pilih(i),
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                child: Text.rich(TextSpan(children: buka ? AyatSorot.kata(k, c.sorot.where((x) => x.$1 == i), w) : [TextSpan(text: k)]), textDirection: TextDirection.rtl, textScaler: TextScaler.noScaling, style: gayaArab.copyWith(fontSize: 27.0 * AturKitab.ukuran / 100, height: 2, color: w.tinta)),
              ),
            ),
          ),
      ]),
      Text(qs(c.s, c.a), style: TextStyle(fontSize: 13, color: w.redup)),
    ]);
  }
}

// ---------- kuis pilihan ganda ----------
/// Kuis bab ([bab]), kuis semua hukum (kosong), atau mengenal huruf ([huruf] = makhraj | huruf).
class LayarUjiTajwid extends StatefulWidget {
  const LayarUjiTajwid({super.key, this.bab = '', this.huruf = ''});
  final String bab, huruf;
  @override
  State<LayarUjiTajwid> createState() => _LayarUjiTajwidState();
}

class _LayarUjiTajwidState extends State<LayarUjiTajwid> {
  List<SoalTajwid> soal = const [];
  int i = 0, benar = 0;
  int? jawab;
  final salah = <HurufHijaiyah>[];

  @override
  void dispose() {
    SuaraKecil.henti();
    super.dispose();
  }

  BabTajwid? get b => Tajwid.babDari(widget.bab);
  void _mulai() {
    soal = widget.huruf.isNotEmpty ? soalHuruf(widget.huruf) : b == null ? soalHukum() : soalBab(b!);
    i = benar = 0;
    jawab = null;
    salah.clear();
  }

  void _pilih(int k) {
    final q = soal[i], ok = k == q.benar;
    ok ? HapticFeedback.lightImpact() : HapticFeedback.heavyImpact();
    if (ok) {
      benar++;
      MajuTajwid.tambahPoin(q.huruf != null ? 10 : 5);
      if (q.huruf == null) MajuTajwid.catat('benar');
    } else if (q.huruf case final h?) {
      salah.add(h);
    }
    setState(() => jawab = k);
  }

  void _lanjut() {
    if (i + 1 == soal.length) {
      if (b case final b?) {
        MajuTajwid.simpanBab(b.id, benar, soal.length);
      } else {
        MajuTajwid.simpanSkor(widget.huruf.isEmpty ? 'hukum' : widget.huruf, benar, soal.length);
        if (widget.huruf.isEmpty) MajuTajwid.catat('main');
        if (widget.huruf.isNotEmpty && benar == soal.length) MajuTajwid.tambahPoin(30);
      }
    }
    setState(() {
      i++;
      jawab = null;
    });
  }

  @override
  Widget build(BuildContext context) => KerangkaTajwid(
        judul: switch (widget.huruf) { 'makhraj' => 'Tebak Makhraj', 'huruf' => 'Kenali Huruf', _ => b == null ? (widget.bab.isEmpty ? 'Kuis Hukum Bacaan' : 'Latihan') : 'Latihan Bab ${b!.no}' },
        pemuat: () async {
          await Tajwid.muat();
          _mulai();
        },
        sudah: () => soal.isNotEmpty,
        isi: (context, w) {
          final n = soal.length;
          if (i >= n) {
            final lulus = benar / n >= .7, ses = b == null ? null : Tajwid.bab.elementAtOrNull(b!.no);
            return _Hasil(
              w: w,
              benar: benar,
              n: n,
              terbaik: b != null ? MajuTajwid.nilaiBab(b!.id) : MajuTajwid.skor(widget.huruf.isEmpty ? 'hukum' : widget.huruf),
              huruf: salah,
              pesan: widget.huruf.isNotEmpty
                  ? (benar == n ? 'MasyaAllah, semua benar!' : benar >= 8 ? 'Bagus sekali. Sedikit lagi sempurna.' : benar >= 5 ? 'Cukup baik. Pelajari lagi huruf yang salah.' : 'Tidak apa-apa. Pelajari dulu hurufnya, lalu coba lagi.')
                  : lulus ? (b == null ? 'Bagus, sudah banyak yang dikuasai.' : 'Lulus. Lanjutkan ke bab berikutnya.') : (b == null ? 'Pelajari lagi hukum yang tertukar, lalu coba lagi.' : 'Belum lulus (minimal 70%). Baca ulang babnya, lalu coba lagi.'),
              ujung: ses == null ? null : OutlinedButton(onPressed: () => Navigator.of(context).pushReplacement(MaterialPageRoute<void>(builder: (_) => LayarBabTajwid(id: ses.id))), child: Text('Bab berikutnya: ${ses.judul}', textAlign: TextAlign.center)),
              ulang: () => setState(_mulai),
            );
          }
          final q = soal[i], ok = jawab == q.benar;
          return ListView(key: ValueKey(i), padding: EdgeInsets.fromLTRB(16, 4, 16, 32 + ruangBawah(context)), children: [
            _BatangSoal(i: i, n: n, benar: benar, w: w),
            Text(q.t, style: TextStyle(fontSize: 17.5, height: 1.45, fontWeight: FontWeight.w700, color: w.tinta)),
            if (q.ayat case final c?) ...[
              const SizedBox(height: 6),
              AyatSorot(c, w: w),
              TextButton.icon(onPressed: () => putarContohAyat(context, c.s, c.a), icon: const Icon(Icons.volume_up_outlined, size: 19), label: Text(qs(c.s, c.a))),
            ],
            if (q.huruf case final h?) Center(child: Text(h.ar, textScaler: TextScaler.noScaling, style: gayaArab.copyWith(fontSize: 80, height: 1.8, color: w.sorot))),
            for (final (k, t) in q.pilihan.indexed) _pilihan(t, w: w, dijawab: jawab != null, benar: k == q.benar, dipilih: k == jawab, ketuk: () => _pilih(k), kunci: Key('jawab-$k')),
            if (jawab != null) ...[
              _umpan(w, ok, ok ? 'Benar' : 'Belum tepat', q.j, [if (q.huruf case final h?) Align(alignment: Alignment.centerLeft, child: TextButton(onPressed: () => buka(context, LayarTemaTajwid(id: h.id)), child: Text('Pelajari huruf ${h.nama.split(' (').first}')))]),
              const SizedBox(height: 16),
              FilledButton(key: const Key('lanjut-soal'), style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(52)), onPressed: _lanjut, child: Text(i + 1 < n ? 'Soal berikutnya' : 'Lihat hasil')),
            ],
          ]);
        },
      );
}

// ---------- tiga permainan ayat ----------
const _tingkatBuru = [
  ['izhar-halqi', 'ikhfa', 'iqlab', 'idgham-bighunnah', 'qalqalah-sughra', 'ghunnah', 'lam-syamsiyah', 'lam-qamariyah'],
  ['idgham-bilaghunnah', 'ikhfa-syafawi', 'idgham-mimi', 'izhar-syafawi', 'mad-wajib', 'mad-jaiz', 'jalalah-tebal', 'jalalah-tipis'],
  ['mad-lazim', 'qalqalah-kubra', 'mutajanisain', 'mutamatsilain', 'ra-tebal', 'ra-tipis', 'mad-iwadh', 'shilah-thawilah'],
];
const _tahap = [
  ('Nun sukun & tanwin', ['izhar-halqi', 'idgham-bighunnah', 'idgham-bilaghunnah', 'iqlab', 'ikhfa']),
  ('Mim sukun', ['ikhfa-syafawi', 'idgham-mimi', 'izhar-syafawi']),
  ('Alif lam', ['lam-qamariyah', 'lam-syamsiyah']),
  ("Qalqalah & ra'", ['qalqalah-sughra', 'qalqalah-kubra', 'ra-tebal', 'ra-tipis']),
  ('Mad', ['mad-thabii', 'mad-wajib', 'mad-jaiz', 'mad-lazim']),
];
const _panjang = {'mad-thabii': '2', 'mad-iwadh': '2', 'shilah-qashirah': '2', 'mad-wajib': '4 sampai 5', 'shilah-thawilah': '4 sampai 5', 'mad-lazim': '6'};

typedef SoalMain = ({String hukum, ContohAyat c, List<String> pilihan, String judul});

/// Soal ke-[n] sebuah permainan; ayat yang sama tidak dipakai dua kali dalam satu permainan.
SoalMain soalMain(String jenis, int n, Set<String> pakai) {
  final (judul, daftar) = switch (jenis) { 'sortir' => _tahap[(n ~/ 2) % _tahap.length], 'harakat' => ('', _panjang.keys.toList()), _ => ('', [for (final t in _tingkatBuru.take(n < 4 ? 1 : n < 7 ? 2 : 3)) ...t]) };
  final ada = [for (final id in daftar) if ((Tajwid.soal[id] ?? const []).isNotEmpty) id], baru = jenis == 'buru' && n >= 4 ? [for (final id in _tingkatBuru[n < 7 ? 1 : 2]) if (ada.contains(id)) id] : ada;
  late String id;
  late ContohAyat c;
  for (var k = 0; k < 40; k++) {
    id = ambil(acakTajwid.nextDouble() < .6 ? baru : ada);
    c = ambil(Tajwid.soal[id]!);
    if (pakai.add('${c.s}:${c.a}')) break;
  }
  return (hukum: id, c: c, pilihan: jenis == 'sortir' ? daftar : const [], judul: judul);
}

class LayarMainTajwid extends StatefulWidget {
  const LayarMainTajwid({super.key, required this.jenis});
  final String jenis;
  @override
  State<LayarMainTajwid> createState() => _LayarMainTajwidState();
}

class _LayarMainTajwidState extends State<LayarMainTajwid> {
  static const jumlah = 10;
  int i = -1, benar = 0;
  SoalMain? q;
  String? jawab;
  bool petunjuk = false;
  final salah = <String>[], pakai = <String>{};

  static const _awal = {
    'buru': ('Cari Hukum di Ayat', 'أَيْنَ', "Latih mata menemukan hukum tajwid langsung di ayat Al-Qur'an.", ['Tampil satu ayat dan nama satu hukum bacaan.', 'Ketuk kata yang dibaca dengan hukum itu.', 'Soal awal berisi hukum dasar; makin ke belakang makin beragam.', 'Tidak ada batas waktu, baca dengan tenang.']),
    'sortir': ('Kelompokkan Hukum', 'حُكْم', 'Bedakan hukum-hukum yang mirip dalam satu kelompok.', ['Tampil potongan kata dari ayat; bagian kuning adalah kuncinya.', 'Pilih hukum bacaan yang tepat.', "Soal bergantian per kelompok: nun sukun, mim sukun, alif lam, qalqalah dan ra', lalu mad.", 'Tidak ada batas waktu.']),
    'harakat': ('Berapa Harakat?', 'مَدّ', 'Latih ketepatan panjang bacaan mad.', ['Bagian yang ditandai kuning adalah bacaan panjang (mad).', 'Pilih panjangnya: 2, 4 sampai 5, atau 6 harakat.', 'Boleh mendengarkan bacaan qari dulu sebelum menjawab.', 'Tidak ada batas waktu.']),
  };

  @override
  void dispose() {
    SuaraKecil.henti();
    super.dispose();
  }

  void _mulai() => setState(() {
        benar = 0;
        salah.clear();
        pakai.clear();
        _soal(0);
      });
  void _soal(int n) {
    i = n;
    jawab = null;
    petunjuk = false;
    if (n < jumlah) q = soalMain(widget.jenis, n, pakai);
  }

  void _jawab(String v, bool ok) {
    if (jawab != null) return;
    ok ? HapticFeedback.lightImpact() : HapticFeedback.heavyImpact();
    if (ok) {
      benar++;
      MajuTajwid.tambahPoin(3);
      MajuTajwid.catat('benar');
    } else {
      salah.add(q!.hukum);
    }
    setState(() => jawab = v);
  }

  void _lanjut() {
    if (i + 1 == jumlah) {
      MajuTajwid.simpanSkor(widget.jenis, benar, jumlah);
      MajuTajwid.catat('main');
      MajuTajwid.tambahPoin(5);
    }
    setState(() => _soal(i + 1));
  }

  Widget _pembuka(WarnaQuran w) {
    final (judul, ar, ket, langkah) = _awal[widget.jenis]!;
    final r = MajuTajwid.skor(widget.jenis);
    return ListView(padding: EdgeInsets.fromLTRB(16, 16, 16, 32 + ruangBawah(context)), children: [
      Center(child: Container(width: 116, height: 116, alignment: Alignment.center, decoration: BoxDecoration(color: WarnaQuran.hijau.withValues(alpha: .15), shape: BoxShape.circle), child: Text(ar, textScaler: TextScaler.noScaling, style: gayaArab.copyWith(fontSize: 34, height: 1.7, color: w.sorot)))),
      const SizedBox(height: 14),
      Text(judul, textAlign: TextAlign.center, style: TextStyle(fontSize: 21, fontWeight: FontWeight.w700, color: w.tinta)),
      const SizedBox(height: 6),
      Text(ket, textAlign: TextAlign.center, style: TextStyle(fontSize: 15, height: 1.5, color: w.redup)),
      kotakTajwid(w, [for (final (n, t) in langkah.indexed) butirTajwid(t, w, no: n + 1)]),
      if (r != null) Padding(padding: const EdgeInsets.only(top: 12), child: Text('Nilai terbaik ${r.best} dari ${r.n}', textAlign: TextAlign.center, style: TextStyle(fontSize: 14, color: w.redup))),
      const SizedBox(height: 18),
      FilledButton(key: const Key('mulai-main'), style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(52)), onPressed: _mulai, child: const Text('Mulai $jumlah soal')),
    ]);
  }

  @override
  Widget build(BuildContext context) => KerangkaTajwid(
        judul: _awal[widget.jenis]!.$1,
        isi: (context, w) {
          if (i < 0) return _pembuka(w);
          if (i >= jumlah) return _Hasil(w: w, benar: benar, n: jumlah, terbaik: MajuTajwid.skor(widget.jenis), salah: salah, ulang: _mulai, pesan: benar >= 10 ? 'Sempurna' : benar >= 8 ? 'Sangat baik' : benar >= 6 ? 'Baik' : 'Perlu latihan lagi');
          final q = this.q!, c = q.c, label = Tajwid.label[q.hukum] ?? q.hukum, inti = Tajwid.inti(q.hukum);
          final kena = {for (final x in c.sorot) x.$1}, ok = switch (widget.jenis) { 'sortir' => jawab == q.hukum, 'harakat' => jawab == _panjang[q.hukum], _ => jawab != null && kena.contains(int.parse(jawab!)) };
          return ListView(key: ValueKey('$i-${pakai.length}'), padding: EdgeInsets.fromLTRB(16, 4, 16, 32 + ruangBawah(context)), children: [
            _BatangSoal(i: i, n: jumlah, benar: benar, w: w),
            if (widget.jenis == 'buru') ...[
              Text('Ketuk kata yang dibaca', textAlign: TextAlign.center, style: TextStyle(fontSize: 14, color: w.redup)),
              Text(label, key: const Key('hukum-dicari'), textAlign: TextAlign.center, style: TextStyle(fontSize: 20, height: 1.4, fontWeight: FontWeight.w700, color: w.sorot)),
              if (jawab == null) petunjuk ? Text(inti, textAlign: TextAlign.center, style: TextStyle(height: 1.5, color: w.tinta)) : TextButton(onPressed: () => setState(() => petunjuk = true), child: const Text('Lihat penjelasan singkat')),
              const SizedBox(height: 8),
              kotakTajwid(w, [_KataAyat(c: c, w: w, buka: jawab != null, salah: jawab == null || ok ? null : int.parse(jawab!), pilih: (k) => _jawab('$k', kena.contains(k)))]),
            ] else if (widget.jenis == 'sortir') ...[
              Text(q.judul, textAlign: TextAlign.center, style: TextStyle(fontSize: 14, color: w.redup)),
              kotakTajwid(w, [
                AyatSorot(c, w: w, besar: 32, dari: c.sorot.map((x) => x.$1).reduce(math.min), sampai: math.min(c.sorot.map((x) => x.$1).reduce(math.max), c.sorot.map((x) => x.$1).reduce(math.min) + 1)),
                Text(qs(c.s, c.a), textAlign: TextAlign.center, style: TextStyle(fontSize: 13, color: w.redup)),
              ]),
              for (final id in q.pilihan) _pilihan(Tajwid.label[id] ?? id, w: w, dijawab: jawab != null, benar: id == q.hukum, dipilih: id == jawab, ketuk: () => _jawab(id, id == q.hukum), kunci: Key('jawab-$id')),
            ] else ...[
              Text('Berapa panjang bagian yang ditandai?', textAlign: TextAlign.center, style: TextStyle(fontSize: 16.5, fontWeight: FontWeight.w700, color: w.tinta)),
              kotakTajwid(w, [AyatSorot(c, w: w), Text(qs(c.s, c.a), textAlign: TextAlign.center, style: TextStyle(fontSize: 13, color: w.redup)), Center(child: _dengar(context, c.s, c.a))]),
              for (final p in const ['2', '4 sampai 5', '6'])
                _pilihan('$p harakat', w: w, dijawab: jawab != null, benar: p == _panjang[q.hukum], dipilih: p == jawab, ketuk: () => _jawab(p, p == _panjang[q.hukum]), kunci: Key('jawab-$p'), depan: ExcludeSemantics(child: SizedBox(width: 104, child: Row(children: [for (var k = 0; k < (p == '2' ? 2 : p == '6' ? 6 : 5); k++) Container(width: 12, height: 12, margin: const EdgeInsets.only(right: 4), decoration: BoxDecoration(shape: BoxShape.circle, color: p == '4 sampai 5' && k == 4 ? WarnaQuran.emas : WarnaQuran.hijau))])))),
            ],
            if (jawab != null) ...[
              _umpan(w, ok, '${ok ? 'Benar' : 'Belum tepat'}: $label${widget.jenis == 'harakat' ? ', ${_panjang[q.hukum]} harakat' : ''}', '${!ok && widget.jenis == 'buru' ? 'Kata yang benar ditandai hijau, bagiannya diberi warna kuning. ' : ''}$inti', [if (widget.jenis != 'harakat') _dengar(context, c.s, c.a)]),
              const SizedBox(height: 16),
              FilledButton(key: const Key('lanjut-soal'), style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(52)), onPressed: _lanjut, child: Text(i + 1 < jumlah ? 'Soal berikutnya' : 'Lihat hasil')),
            ],
          ]);
        },
      );
}

/// Latihan singkat di akhir subbab: ketuk kata yang dibaca dengan hukum itu, dua kali kesempatan.
class LatihanSingkat extends StatefulWidget {
  const LatihanSingkat({super.key, required this.bank, required this.judul, required this.w});
  final List<ContohAyat> bank;
  final String judul;
  final WarnaQuran w;
  @override
  State<LatihanSingkat> createState() => _LatihanSingkatState();
}

class _LatihanSingkatState extends State<LatihanSingkat> {
  int n = 0, salah = 0;
  int? kata;
  bool ok = false;
  @override
  Widget build(BuildContext context) {
    final c = widget.bank[n % widget.bank.length], w = widget.w, selesai = ok || salah >= 2;
    return kotakTajwid(w, [
      Text.rich(TextSpan(children: [const TextSpan(text: 'Ketuk kata yang dibaca '), TextSpan(text: widget.judul, style: const TextStyle(fontWeight: FontWeight.w700))]), style: TextStyle(fontSize: 15, height: 1.5, color: w.tinta)),
      const SizedBox(height: 6),
      _KataAyat(
        c: c,
        w: w,
        buka: selesai,
        salah: ok ? null : kata,
        pilih: (k) => setState(() {
          kata = k;
          if (c.sorot.any((x) => x.$1 == k)) {
            ok = true;
            MajuTajwid.catat('benar');
          } else {
            salah++;
          }
        }),
      ),
      if (kata != null) Padding(padding: const EdgeInsets.only(top: 8), child: Text(ok ? 'Benar' : selesai ? 'Jawabannya ditandai hijau' : 'Belum tepat, coba sekali lagi', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: ok ? _hijau : _merah))),
      Wrap(spacing: 4, children: [
        TextButton.icon(onPressed: () => putarContohAyat(context, c.s, c.a), icon: const Icon(Icons.volume_up_outlined, size: 19), label: const Text('Dengarkan qari')),
        if (widget.bank.length > 1)
          TextButton.icon(
              onPressed: () => setState(() {
                    n++;
                    salah = 0;
                    kata = null;
                    ok = false;
                  }),
              icon: const Icon(Icons.refresh, size: 19),
              label: const Text('Ayat lain')),
      ]),
    ]);
  }
}

/// Dengar qari, tirukan dan rekam, lalu bandingkan. Rekaman hanya berkas sementara di HP ini, dihapus saat ditutup.
class LatihRekam extends StatefulWidget {
  const LatihRekam({super.key, required this.s, required this.a, required this.w});
  final int s, a;
  final WarnaQuran w;
  @override
  State<LatihRekam> createState() => _LatihRekamState();
}

class _LatihRekamState extends State<LatihRekam> {
  AudioRecorder? _rek;
  String? _berkas;
  String keadaan = 'diam';
  int detik = 0;
  Timer? _jam;

  @override
  void dispose() {
    _jam?.cancel();
    SuaraKecil.henti();
    final r = _rek, f = _berkas;
    if (r != null) {
      r.dispose().then((_) {
        if (f != null) File(f).delete().ignore();
      }).ignore();
    }
    super.dispose();
  }

  Future<void> _mulai() async {
    try {
      SuaraKecil.henti();
      final r = _rek ??= AudioRecorder();
      if (!await r.hasPermission()) {
        if (mounted) setState(() => keadaan = 'izin');
        return;
      }
      final f = '${(await getTemporaryDirectory()).path}/latihan-tajwid.m4a';
      await r.start(const RecordConfig(numChannels: 1, bitRate: 64000, echoCancel: true, noiseSuppress: true), path: f);
      if (!mounted) return;
      setState(() {
        _berkas = null;
        keadaan = 'rekam';
        detik = 0;
      });
      _jam = Timer.periodic(const Duration(seconds: 1), (_) => detik >= 29 ? _henti() : setState(() => detik++));
    } catch (e) {
      debugPrint('rekam: $e');
      if (mounted) setState(() => keadaan = 'gagal');
    }
  }

  Future<void> _henti() async {
    _jam?.cancel();
    final f = await _rek?.stop();
    if (mounted) {
      setState(() {
        _berkas = f;
        keadaan = f == null ? 'gagal' : 'ada';
      });
    }
  }

  Future<void> _bandingkan() async {
    setState(() => keadaan = 'banding');
    await putarContohAyat(context, widget.s, widget.a);
    await SuaraKecil.habis();
    if (!mounted || keadaan != 'banding') return;
    await SuaraKecil.putarBerkas(_berkas!);
    await SuaraKecil.habis();
    if (mounted) setState(() => keadaan = 'ada');
  }

  @override
  Widget build(BuildContext context) {
    final w = widget.w, ada = _berkas != null;
    Widget langkah(int n, String t, bool kini, bool sudah) => Expanded(child: Text('$n. $t', textAlign: TextAlign.center, style: TextStyle(fontSize: 13, height: 1.35, fontWeight: kini ? FontWeight.w700 : FontWeight.w400, color: kini || sudah ? w.sorot : w.redup)));
    return Padding(
      padding: const EdgeInsets.only(top: 6, bottom: 6),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Row(children: [langkah(1, 'Dengar', keadaan == 'diam', true), langkah(2, 'Tirukan dan rekam', keadaan == 'rekam', ada), langkah(3, 'Bandingkan', ada, false)]),
        const SizedBox(height: 8),
        Wrap(alignment: WrapAlignment.center, spacing: 8, runSpacing: 8, children: [
          OutlinedButton.icon(onPressed: keadaan == 'rekam' ? null : () => putarContohAyat(context, widget.s, widget.a), icon: const Icon(Icons.volume_up_outlined, size: 19), label: const Text('Dengar qari')),
          if (keadaan == 'rekam')
            FilledButton.icon(style: FilledButton.styleFrom(backgroundColor: _merah), onPressed: _henti, icon: const Icon(Icons.stop, size: 19), label: Text('Berhenti, $detik detik'))
          else
            FilledButton.icon(key: const Key('rekam'), onPressed: keadaan == 'banding' ? null : _mulai, icon: const Icon(Icons.mic, size: 19), label: Text(ada ? 'Rekam ulang' : 'Rekam suaraku')),
          if (ada && keadaan != 'rekam') ...[
            OutlinedButton.icon(onPressed: () => SuaraKecil.putarBerkas(_berkas!), icon: const Icon(Icons.play_arrow, size: 19), label: const Text('Putar rekamanku')),
            FilledButton.tonal(onPressed: keadaan == 'banding' ? null : _bandingkan, child: Text(keadaan == 'banding' ? 'Membandingkan' : 'Bandingkan')),
          ],
        ]),
        const SizedBox(height: 8),
        Text(
          switch (keadaan) {
            'izin' => 'Izin mikrofon belum diberikan. Buka pengaturan HP, lalu izinkan mikrofon untuk MuawanahQu.',
            'gagal' => 'Suara belum bisa direkam di HP ini.',
            _ => 'Rekaman hanya sementara di HP ini dan tidak dikirim ke mana pun. Minta guru menyimak untuk koreksi.',
          },
          textAlign: TextAlign.center,
          style: TextStyle(fontSize: 12.5, height: 1.5, color: w.redup),
        ),
      ]),
    );
  }
}
