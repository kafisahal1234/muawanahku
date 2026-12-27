// Terjemah dan tafsir Kemenag (Tahlili dan Wajiz) per ayat, serta pencarian kata di dalamnya.
import 'package:flutter/material.dart';

import 'alat_layar.dart';
import 'bagian.dart';
import 'berkas.dart';
import 'layar_baca_quran.dart';
import 'layar_quran.dart';
import 'mushaf.dart';
import 'quran.dart';

const _tab = [('terjemah', 'Terjemah'), ('tahlili', 'Tahlili'), ('wajiz', 'Wajiz')];
const _sumberTafsir = 'Sumber: Kemenag RI (LPMQ)';

String _alamat(int s) => 'tafsir/$s.json';
Future<void> _muatTafsir(int s) => Berkas.json<List>(_alamat(s));
String? _tafsir(int s, int a, String tab) {
  if (tab == 'terjemah') return Quran.terjemah(s, a);
  final d = Berkas.siap<List>(_alamat(s));
  if (d == null) return null;
  final x = a <= d.length ? d[a - 1] : null;
  return x is List ? '${x[tab == 'wajiz' ? 0 : 1] ?? ''}' : '';
}

class _PilihTab extends StatelessWidget {
  const _PilihTab(this.tab, this.ganti);
  final String tab;
  final ValueChanged<String> ganti;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.fromLTRB(14, 6, 14, 8),
        child: SegmentedButton<String>(
          showSelectedIcon: false,
          expandedInsets: EdgeInsets.zero,
          segments: [for (final (k, l) in _tab) ButtonSegment(value: k, label: Text(l))],
          selected: {tab},
          onSelectionChanged: (v) {
            AturQuran.tulis({'tfTab': v.first});
            ganti(v.first);
          },
        ),
      );
}

final _arab = RegExp('[\u0600-\u06ff\u0750-\u08ff\ufb50-\ufdff\ufe70-\ufeff]'), _latin = RegExp('[A-Za-z\u00c0-\u024f\u1e00-\u1eff]');
final _nomor = RegExp(r'^(\d{1,2})\.\s+(.*)$', dotAll: true);

/// Paragraf tafsir: kutipan Arab tampil besar dari kanan, daftar bernomor rapi. Teksnya tidak diubah.
class TeksTafsir extends StatelessWidget {
  const TeksTafsir(this.teks, {super.key, required this.ukuran, required this.w});
  final String teks;
  final double ukuran;
  final WarnaQuran w;

  @override
  Widget build(BuildContext context) {
    final gaya = TextStyle(fontSize: ukuran, height: 1.65, color: w.tinta);
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      for (final p in teks.split(RegExp(r'\n+')).map((x) => x.trim()).where((x) => x.isNotEmpty))
        Padding(
          padding: const EdgeInsets.only(bottom: 12),
          child: () {
            if (_arab.allMatches(p).length > _latin.allMatches(p).length) {
              return Text(p, textDirection: TextDirection.rtl, textAlign: TextAlign.right, style: TextStyle(fontFamily: 'Naskh', fontSize: ukuran + 7, height: 1.95, color: w.tinta));
            }
            final m = _nomor.firstMatch(p);
            if (m == null) return Text(p, style: gaya);
            return Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              SizedBox(width: 28, child: Text('${m[1]}.', style: gaya.copyWith(fontWeight: FontWeight.w700))),
              Expanded(child: Text(m[2]!, style: gaya)),
            ]);
          }(),
        ),
    ]);
  }
}

class LayarTafsirAyat extends StatefulWidget {
  const LayarTafsirAyat({super.key, this.s = 1, this.a = 1, this.tab});
  final int s, a;
  final String? tab;
  @override
  State<LayarTafsirAyat> createState() => _LayarTafsirAyatState();
}

class _LayarTafsirAyatState extends State<LayarTafsirAyat> {
  late int s = widget.s, a = widget.a;
  late String tab = widget.tab ?? AturQuran.tabTafsir;
  String galat = '';
  final _gulir = ScrollController();

  @override
  void initState() {
    super.initState();
    _muat();
  }

  @override
  void dispose() {
    _gulir.dispose();
    super.dispose();
  }

  Future<void> _muat() async {
    final milik = s;
    galat = '';
    WidgetsBinding.instance.addPostFrameCallback((_) => AturQuran.tulis({'tfAkhir': {'s': s, 'a': a}}));
    try {
      await _muatTafsir(milik);
    } catch (e) {
      if (milik == s) galat = '$e';
    }
    if (mounted) setState(() {});
  }

  void _ke(Ayat x) {
    setState(() {
      s = x.$1;
      a = x.$2;
    });
    if (_gulir.hasClients) _gulir.jumpTo(0);
    _muat();
  }

  @override
  Widget build(BuildContext context) => KerangkaQuran(
        judul: 'Tafsir',
        terjemah: true,
        aksi: [
          IconButton(
            key: const Key('pergi-tafsir'),
            tooltip: 'Pergi ke surah dan ayat',
            onPressed: () async {
              if (!Quran.siap) return;
              final x = await pergiKe(context, surah: s);
              if (x != null && mounted) _ke(x.$1);
            },
            icon: const Icon(Icons.format_list_bulleted),
          ),
          IconButton(
            tooltip: 'Ukuran huruf',
            onPressed: () => lembar<void>(context, 'Ukuran huruf', (_, __) => [
                  ListenableBuilder(
                    listenable: AturQuran.berubah,
                    builder: (context, _) => Column(children: [
                      GeserUkuran(judul: 'Ukuran teks Arab', nilai: AturQuran.ukuran, dari: 18, sampai: 44, langkah: 2, ubah: (v) => AturQuran.tulis({'ukuran': v.round()}), contoh: basmalah, arab: true),
                      GeserUkuran(judul: 'Ukuran terjemah & tafsir', nilai: AturQuran.ukuranTafsir, dari: 13, sampai: 22, langkah: 1, ubah: (v) => AturQuran.tulis({'ukTf': v.round()}), contoh: 'Dengan nama Allah Yang Maha Pengasih, Maha Penyayang.'),
                    ]),
                  ),
                ]),
            icon: const Icon(Icons.format_size),
          ),
        ],
        isi: (context, w) {
          final maju = ayatSesudah(s, a), mundur = ayatSebelum(s, a), u = AturQuran.ukuranTafsir, isi = _tafsir(s, a, tab);
          final (tr, kaki) = Quran.terjemahLengkap(s, a);
          return Column(children: [
            Container(
              color: w.isi,
              child: Row(children: [
                IconButton(tooltip: 'Ayat sebelumnya', onPressed: mundur == null ? null : () => _ke(mundur), icon: const Icon(Icons.chevron_left)),
                Expanded(child: Text(labelAyat((s, a)), textAlign: TextAlign.center, style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700))),
                IconButton(key: const Key('tafsir-maju'), tooltip: 'Ayat berikutnya', onPressed: maju == null ? null : () => _ke(maju), icon: const Icon(Icons.chevron_right)),
              ]),
            ),
            Expanded(
              child: ListView(controller: _gulir, padding: EdgeInsets.fromLTRB(16, 10, 16, 24 + MediaQuery.paddingOf(context).bottom), children: [
                TeksAyat(s, a, ukuran: AturQuran.ukuran, w: w),
                const SizedBox(height: 8),
                _PilihTab(tab, (v) => setState(() => tab = v)),
                if (tab != 'terjemah' && galat.isNotEmpty)
                  Keadaan(galat, ikon: Icons.wifi_off, aksi: 'Coba lagi', ketuk: _muat)
                else if (isi == null)
                  const Padding(padding: EdgeInsets.all(40), child: MemuatIsi())
                else ...[
                  Text('$_sumberTafsir · ${switch (tab) { 'tahlili' => 'Tafsir Tahlili', 'wajiz' => 'Tafsir Wajiz', _ => 'Terjemah Kemenag Edisi Penyempurnaan 2019' }}', style: TextStyle(fontSize: 12.5, color: w.redup)),
                  const SizedBox(height: 10),
                  if (tab == 'terjemah') ...[
                    Text(tr.replaceAllMapped(RegExp(r'\[\[(\d+)\]\]'), (m) => ' ${m[1]})'), style: TextStyle(fontSize: u, height: 1.65, color: w.tinta)),
                    for (final (n, t) in kaki) Padding(padding: const EdgeInsets.only(top: 8), child: Text('$n) $t', style: TextStyle(fontSize: u - 2, height: 1.55, color: w.redup))),
                  ] else
                    TeksTafsir(isi, ukuran: u, w: w),
                ],
                const SizedBox(height: 14),
                OutlinedButton.icon(onPressed: () => buka(context, LayarQuranAyat(s: s, a: a)), style: OutlinedButton.styleFrom(minimumSize: const Size.fromHeight(48)), icon: const Icon(Icons.menu_book_outlined, size: 19), label: Text('Baca surah ${namaSurah(s)}')),
              ]),
            ),
          ]);
        },
      );
}

/// Huruf dasar untuk mencari tanpa tanda transliterasi: "fatihah" menemukan "Fātiḥah". Panjang teks tetap sama.
String hurufDasar(String t) {
  final b = StringBuffer();
  for (final c in t.toLowerCase().split('')) {
    b.write(_dasar[c] ?? c);
  }
  return b.toString();
}

final _dasar = {
  for (final (k, isi) in const [('a', 'āáàâäãăạ'), ('i', 'īíìîïị'), ('u', 'ūúùûüụ'), ('e', 'ēéèêë'), ('o', 'ōóòôö'), ('h', 'ḥḫ'), ('s', 'ṣśšṡ'), ('d', 'ḍḏ'), ('t', 'ṭṯ'), ('z', 'ẓżž'), ('g', 'ġǧ'), ('k', 'ḳ'), ('n', 'ñṇ'), ('r', 'ṛ'), ('j', 'ǰ')])
    for (final c in isi.split('')) c: k,
};

class LayarCariTafsir extends StatefulWidget {
  const LayarCariTafsir({super.key});
  @override
  State<LayarCariTafsir> createState() => _LayarCariTafsirState();
}

class _LayarCariTafsirState extends State<LayarCariTafsir> {
  String tab = AturQuran.tabTafsir, q = '', galat = '';
  int muat = 0, _no = 0;
  bool jalan = false;
  List<(Ayat, String)> hasil = const [];

  /// Tafsir dibuka surah demi surah selagi mencari; yang sudah tersimpan tidak diunduh lagi.
  Future<void> _cari() async {
    final no = ++_no, k = hurufDasar(q.trim()), t = tab, dapat = <(Ayat, String)>[];
    setState(() {
      hasil = const [];
      galat = '';
      jalan = k.length >= 3;
      muat = 0;
    });
    if (k.length < 3) return;
    await Future<void>.delayed(const Duration(milliseconds: 350));
    for (var s = 1; s <= 114; s++) {
      if (no != _no || !mounted) return;
      if (t != 'terjemah') {
        try {
          await _muatTafsir(s);
        } catch (e) {
          if (mounted && no == _no) setState(() => galat = '$e');
          break;
        }
      }
      for (var a = 1; a <= jumlahAyat(s) && dapat.length < 80; a++) {
        final x = _tafsir(s, a, t) ?? '', i = hurufDasar(x).indexOf(k);
        if (i < 0) continue;
        final dari = (i - 70).clamp(0, x.length), sampai = (i + k.length + 110).clamp(0, x.length);
        dapat.add(((s, a), '${dari > 0 ? '…' : ''}${x.substring(dari, sampai).replaceAll('\n', ' ')}${sampai < x.length ? '…' : ''}'));
      }
      if (!mounted || no != _no) return;
      if (t != 'terjemah' && (s % 6 == 0 || s == 114)) {
        setState(() {
          muat = s;
          hasil = List.of(dapat);
        });
      }
      if (dapat.length >= 80) break;
    }
    if (mounted && no == _no) {
      setState(() {
        hasil = dapat;
        jalan = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) => KerangkaQuran(
        judul: 'Terjemah & Tafsir',
        terjemah: true,
        isi: (context, w) {
          final x = AturQuran.akhirTafsir ?? AturQuran.akhir ?? (1, 1);
          return Column(children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(14, 4, 14, 2),
              child: TextField(
                key: const Key('kata-tafsir'),
                style: TextStyle(color: w.tinta),
                onChanged: (v) {
                  q = v;
                  _cari();
                },
                decoration: InputDecoration(hintText: 'Tulis kata pencarian', prefixIcon: const Icon(Icons.search, size: 20), filled: true, fillColor: w.isi, border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: BorderSide.none)),
              ),
            ),
            _PilihTab(tab, (v) {
              tab = v;
              _cari();
            }),
            Expanded(
              child: q.trim().length < 3
                  ? ListView(padding: const EdgeInsets.all(28), children: [
                      const Icon(Icons.auto_stories_outlined, size: 72, color: WarnaQuran.tombol),
                      const SizedBox(height: 14),
                      const Text("Cari kata dalam terjemah dan tafsir Al-Qur'an", textAlign: TextAlign.center, style: TextStyle(fontSize: 16.5, fontWeight: FontWeight.w700)),
                      const SizedBox(height: 8),
                      Text('Tulis kata kunci di kolom atas untuk mencarinya dalam terjemah, tafsir tahlili, dan tafsir wajiz.', textAlign: TextAlign.center, style: TextStyle(height: 1.5, color: w.redup)),
                      const SizedBox(height: 18),
                      FilledButton(key: const Key('tafsir-per-ayat'), onPressed: () => buka(context, LayarTafsirAyat(s: x.$1, a: x.$2, tab: tab)), style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(50)), child: const Text('Lihat per ayat')),
                      const SizedBox(height: 12),
                      Text('$_sumberTafsir (Tafsir Tahlili & Tafsir Wajiz)', textAlign: TextAlign.center, style: TextStyle(fontSize: 12.5, color: w.redup)),
                    ])
                  : ListView(padding: const EdgeInsets.only(bottom: 24), children: [
                      if (galat.isNotEmpty) Keadaan(galat, ikon: Icons.wifi_off, aksi: 'Coba lagi', ketuk: _cari),
                      if (jalan && tab != 'terjemah') Padding(padding: const EdgeInsets.all(12), child: Text('Menyiapkan tafsir $muat dari 114 surah…', textAlign: TextAlign.center, style: TextStyle(color: w.redup))),
                      for (final (h, t) in hasil)
                        ListTile(
                          title: Text('QS. ${namaSurah(h.$1)}: Ayat ${h.$2}', style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700)),
                          subtitle: Text(t, style: TextStyle(fontSize: 13.5, height: 1.5, color: w.redup)),
                          onTap: () => buka(context, LayarTafsirAyat(s: h.$1, a: h.$2, tab: tab)),
                        ),
                      if (!jalan && galat.isEmpty && hasil.isEmpty) const Padding(padding: EdgeInsets.all(24), child: Text('Tidak ditemukan.', textAlign: TextAlign.center)),
                      if (hasil.length >= 80) const Padding(padding: EdgeInsets.all(16), child: Text('Menampilkan 80 hasil pertama. Perjelas kata kunci.', textAlign: TextAlign.center)),
                    ]),
            ),
          ]);
        },
      );
}
