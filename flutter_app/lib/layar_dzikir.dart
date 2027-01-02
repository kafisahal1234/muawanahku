// Dzikir & Doa: bacaan menurut waktu, wirid, doa per kategori, kalam ulama, hadits Arba'in, dan tasbih digital.
import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/services.dart';

import 'geser.dart';
import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart' show Data;
import 'data_dzikir.dart';
import 'dzikir.dart';
import 'layar_baca_kitab.dart';
import 'layar_quran.dart';
import 'material.dart';
import 'quran.dart';
import 'tema.dart';
import 'rujukan.dart';

const pengingatKitab = 'Bukan fatwa. Jika ada yang keliru atau belum jelas, silakan tanyakan kepada orang yang lebih paham.';

const _ikon = <String, IconData>{
  'pagi-petang': Icons.wb_sunny_outlined, 'tidur': Icons.nightlight_outlined, 'sholat': Icons.self_improvement, 'dzikir': Icons.auto_awesome_outlined, 'ampun': Icons.favorite_outline, 'hati': Icons.favorite_outline,
  'mustajab': Icons.auto_awesome_outlined, 'keseharian': Icons.home_outlined, 'rezeki': Icons.work_outline, 'tolak-bala': Icons.shield_outlined, 'kesehatan': Icons.health_and_safety_outlined, 'perjalanan': Icons.directions_car_outlined,
  'ilmu': Icons.school_outlined, 'waktu': Icons.schedule, 'sedih': Icons.sentiment_dissatisfied_outlined, 'diri': Icons.star_outline, 'rumah-tangga': Icons.family_restroom, 'hamil': Icons.child_friendly_outlined, 'wudhu': Icons.water_drop_outlined,
  'para-nabi': Icons.menu_book_outlined, 'baca-quran': Icons.auto_stories_outlined, 'shalat': Icons.self_improvement, 'haji': Icons.public, 'kematian': Icons.nights_stay_outlined, 'santri': Icons.groups_outlined, 'sepuluh': Icons.wb_twilight,
  'kalam': Icons.format_quote, 'amal': Icons.volunteer_activism_outlined, 'lisan': Icons.chat_bubble_outline, 'akhlak': Icons.star_outline, 'sahabat': Icons.group_outlined, 'sabar': Icons.shield_outlined, 'dunia': Icons.public,
};
IconData ikonDzikir(String s, [String k = '']) => _ikon[s] ?? _ikon[k] ?? Icons.volunteer_activism_outlined;

/// Bacaan yang disarankan menurut jam sekarang.
({String waktu, String judul, String k, String s}) waktuDzikir() {
  final j = Data.sekarang().hour;
  if (j >= 3 && j < 11) return (waktu: 'pagi', judul: 'Dzikir pagi', k: 'matsurat', s: 'sugro-pagi');
  if (j >= 11 && j < 15) return (waktu: 'siang', judul: 'Wirid sesudah sholat', k: 'setelah-sholat', s: '');
  if (j >= 15 && j < 19) return (waktu: 'petang', judul: 'Dzikir petang', k: 'matsurat', s: 'sugro-petang');
  return (waktu: 'malam', judul: 'Sebelum tidur', k: 'kitab', s: 'tidur');
}

String jumlahBacaan(int n, String k) => '$n ${k == 'arbain' ? 'hadits' : k == 'asmaul-husna' ? 'nama' : k == 'kalam' ? 'nasihat' : 'bacaan'}';

class KerangkaDzikir extends StatelessWidget {
  const KerangkaDzikir({super.key, required this.judul, required this.isi, this.aksi = const [], this.bawah});
  final String judul;
  final List<Widget> aksi;
  final Widget Function(BuildContext, WarnaQuran) isi;
  final Widget? Function(BuildContext, WarnaQuran)? bawah;

  @override
  Widget build(BuildContext context) => KerangkaQuran(
        gaya: 'dzikir',
        judul: judul,
        pemuat: Dzikir.muat,
        sudah: () => Dzikir.siap,
        tema: () => AturDzikir.tema,
        dengar: AturDzikir.berubah,
        aksi: [
          Builder(
            builder: (context) {
              final gelap = Theme.of(context).brightness == Brightness.dark;
              return IconButton(tooltip: gelap ? 'Layar terang' : 'Layar gelap', onPressed: () => AturDzikir.gantiTema(gelap ? 'terang' : 'gelap'), icon: Icon(gelap ? Icons.light_mode_outlined : Icons.dark_mode_outlined));
            },
          ),
          ...aksi,
        ],
        isi: isi,
        bawah: bawah,
      );
}

Widget _judulBagian(String t, WarnaQuran w, [int? n]) => Padding(
      padding: const EdgeInsets.fromLTRB(4, 18, 4, 8),
      child: Text(n == null ? t : '$t · $n', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: w.tinta)),
    );
Widget _rujuk(String t, WarnaQuran w) => t.isEmpty ? const SizedBox.shrink() : Padding(padding: const EdgeInsets.fromLTRB(4, 14, 4, 0), child: Text(t, style: TextStyle(fontSize: 12.5, height: 1.5, color: w.redup)));

/// Kelompok baris dalam satu wadah membulat.
class _Kelompok extends StatelessWidget {
  const _Kelompok(this.anak, this.w);
  final List<Widget> anak;
  final WarnaQuran w;

  @override
  Widget build(BuildContext context) => Material(
        color: w.isi,
        borderRadius: BorderRadius.circular(18),
        clipBehavior: Clip.antiAlias,
        child: Column(children: [
          for (final (i, x) in anak.indexed) ...[if (i > 0) Divider(height: 1, color: w.garis), x],
        ]),
      );
}

class _Baris extends StatelessWidget {
  const _Baris({super.key, required this.w, required this.judul, required this.ketuk, this.ikon, this.nomor, this.sub = '', this.kanan = '', this.selesai = false});
  final WarnaQuran w;
  final String judul, sub, kanan;
  final IconData? ikon;
  final int? nomor;
  final bool selesai;
  final VoidCallback ketuk;

  @override
  Widget build(BuildContext context) => InkWell(
        onTap: ketuk,
        child: Container(
          constraints: const BoxConstraints(minHeight: 62),
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 9),
          child: Row(children: [
            Container(
              width: 38,
              height: 38,
              alignment: Alignment.center,
              decoration: BoxDecoration(color: w.gelap ? const Color(0xFF20352A) : const Color(0xFFEAF5EF), shape: BoxShape.circle),
              child: ikon != null ? Icon(ikon, size: 20, color: w.gelap ? const Color(0xFF5FD39A) : const Color(0xFF0E7A4C)) : Text('$nomor', textScaler: TextScaler.noScaling, style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: w.gelap ? const Color(0xFF5FD39A) : const Color(0xFF0E7A4C))),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(judul, style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700, height: 1.3, color: w.tinta)),
                if (sub.isNotEmpty) Text(sub, maxLines: 2, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 13, height: 1.35, color: w.redup)),
              ]),
            ),
            if (kanan.isNotEmpty) Padding(padding: const EdgeInsets.only(left: 8), child: Text(kanan, style: TextStyle(fontSize: 13, color: w.redup))),
            const SizedBox(width: 4),
            Icon(selesai ? Icons.check_circle : Icons.chevron_right, size: 20, color: selesai ? WarnaQuran.hijau : w.redup, semanticLabel: selesai ? 'Sudah dibaca hari ini' : null),
          ]),
        ),
      );
}

class _KotakCari extends StatelessWidget {
  const _KotakCari({required this.c, required this.ubah, required this.contoh, required this.w, this.fokus});
  final TextEditingController c;
  final ValueChanged<String> ubah;
  final String contoh;
  final WarnaQuran w;
  final VoidCallback? fokus;

  @override
  Widget build(BuildContext context) => TextField(
        key: const Key('cari-doa'),
        controller: c,
        onTap: fokus,
        onChanged: ubah,
        style: TextStyle(color: w.tinta),
        decoration: InputDecoration(
          hintText: contoh,
          hintStyle: TextStyle(fontSize: 15.5, color: w.redup),
          prefixIcon: Icon(Icons.search, size: 19, color: w.redup),
          suffixIcon: c.text.isEmpty
              ? null
              : IconButton(
                  tooltip: 'Hapus pencarian',
                  icon: const Icon(Icons.close, size: 18),
                  onPressed: () {
                    c.clear();
                    ubah('');
                  },
                ),
          filled: true,
          fillColor: w.isi,
          isDense: true,
          contentPadding: const EdgeInsets.symmetric(vertical: 16),
          enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: w.garis)),
          border: OutlineInputBorder(borderRadius: BorderRadius.circular(16)),
        ),
      );
}

// ---------- utama ----------
class LayarDzikir extends StatefulWidget {
  const LayarDzikir({super.key, this.tab});
  final String? tab;
  @override
  State<LayarDzikir> createState() => _LayarDzikirState();
}

class _LayarDzikirState extends State<LayarDzikir> {
  static String _tabAkhir = 'wirid';
  static const _urutTab = ['wirid', 'doa', 'kalam', 'hadits'];
  late String tab = widget.tab ?? _tabAkhir;
  final _c = TextEditingController();
  bool kataKunci = false;

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  void _baca(String k, [String s = '', int? i]) => buka(context, LayarBacaDzikir(k: k, s: s, i: i));

  List<Widget> _hasil(WarnaQuran w) {
    final q = _c.text.trim(), r = Dzikir.cari(q);
    if (r.cocok.isEmpty && r.terkait.isEmpty) {
      return [
        Padding(padding: const EdgeInsets.fromLTRB(4, 18, 4, 10), child: Text('Belum ada bacaan tentang “$q” di sini. Coba salah satu ini:', style: TextStyle(color: w.redup))),
        Wrap(spacing: 8, runSpacing: 4, children: [for (final c in contohCariDoa) ActionChip(label: Text(c), onPressed: () => setState(() => _c.text = 'doa $c'))]),
      ];
    }
    Widget baris(Bacaan x) => _Baris(w: w, ikon: ikonDzikir(x.s, x.k), judul: Dzikir.judul(x.it, x.k), sub: [x.grup, if (x.k != 'asmaul-husna') Dzikir.cuplik(x.it, r.dibetulkan.isEmpty ? q : r.dibetulkan)].where((t) => t.isNotEmpty).join(' · '), ketuk: () => _baca(x.k, x.s, x.i));
    return [
      if (r.dibetulkan.isNotEmpty) Padding(padding: const EdgeInsets.fromLTRB(4, 14, 4, 0), child: Text('Menampilkan hasil untuk “${r.dibetulkan}”', style: TextStyle(color: w.redup))),
      if (r.cocok.isNotEmpty) ...[_judulBagian('Paling cocok', w, r.cocok.length), _Kelompok([for (final x in r.cocok) baris(x)], w)],
      if (r.terkait.isNotEmpty) ...[_judulBagian(r.cocok.isEmpty ? 'Yang berkaitan' : 'Masih berkaitan', w, r.terkait.length), _Kelompok([for (final x in r.terkait) baris(x)], w)],
    ];
  }

  Widget _wirid(WarnaQuran w, String k, String s, String judul, IconData ikon) {
    final x = Dzikir.set(k, s);
    if (x == null) return const SizedBox.shrink();
    final n = AturDzikir.dibaca(x), dari = x.isi.length;
    return _Baris(key: Key('wirid-${x.kunci}'), w: w, ikon: ikon, judul: judul, sub: n >= dari ? 'Sudah dibaca hari ini' : n > 0 ? '$n dari $dari bacaan' : jumlahBacaan(dari, k), selesai: n >= dari, ketuk: () => _baca(k, s));
  }

  List<Widget> _isiTab(WarnaQuran w) {
    switch (tab) {
      case 'simpan':
        final semua = {for (final x in Dzikir.semua()) kunciBacaan(x.k, x.s, x.i): x};
        final l = [for (final z in AturDzikir.simpanan) if (semua[z] case final x?) x];
        return [
          _judulBagian('Bacaan tersimpan', w),
          if (l.isEmpty) Text('Belum ada yang disimpan. Saat membaca, ketuk tombol penanda di kanan atas.', style: TextStyle(color: w.redup)) else _Kelompok([for (final (j, x) in l.indexed) _Baris(w: w, nomor: j + 1, judul: Dzikir.judul(x.it, x.k), sub: x.grup, ketuk: () => _baca(x.k, x.s, x.i))], w),
        ];
      case 'hadits':
        final h = Dzikir.ko('arbain');
        if (h == null) return const [];
        return [
          _judulBagian("Hadits Arba'in Nawawi · 42 hadits pilihan", w),
          _Kelompok([for (final x in Dzikir.semua([h])) _Baris(w: w, nomor: (x.it['no'] as num?)?.toInt() ?? x.i + 1, judul: teksDari(x.it['judul']), ketuk: () => _baca('arbain', x.s, x.i))], w),
          _rujuk(h.rujuk, w),
        ];
      case 'kalam':
        final kl = Dzikir.ko('kalam');
        if (kl == null) return const [];
        return [
          _judulBagian('Nasihat ulama dari kitab-kitab di aplikasi', w),
          _Kelompok([for (final z in kl.sub) _Baris(w: w, ikon: ikonDzikir(z.id), judul: z.judul, kanan: '${z.isi.length}', ketuk: () => buka(context, LayarKoleksiDzikir(k: 'kalam', s: z.id)))], w),
          _rujuk(kl.rujuk, w),
        ];
      case 'doa':
        final dc = Dzikir.ko('doa')!, st = Dzikir.ko('santri');
        final ada = {for (final g in kelompokDoa) ...g.$2}, sisa = [for (final z in dc.sub) if (!ada.contains(z.id)) z.id];
        return [
          for (final (g, l) in [...kelompokDoa, if (sisa.isNotEmpty) ('Lainnya', sisa)]) ...[
            _judulBagian(g, w),
            _Kelompok([
              for (final id in l)
                if (id == 'santri' && st != null)
                  _Baris(w: w, ikon: ikonDzikir(id), judul: st.judul, kanan: '${st.isi.length}', ketuk: () => buka(context, const LayarKoleksiDzikir(k: 'santri')))
                else
                  for (final z in dc.sub)
                    if (z.id == id) _Baris(key: Key('doa-$id'), w: w, ikon: ikonDzikir(id), judul: z.judul, kanan: '${z.isi.length}', ketuk: () => buka(context, LayarKoleksiDzikir(k: 'doa', s: id))),
            ], w),
          ],
          _rujuk(dc.rujukKitab, w),
        ];
      default:
        final m = Dzikir.ko('matsurat')!, kitab = Dzikir.ko('wirid-kitab');
        return [
          _judulBagian("Al-Ma'tsurat", w),
          _Kelompok([for (final s in m.sub) _wirid(w, 'matsurat', s.id, "Al-Ma'tsurat ${s.judul.replaceFirst(' · ', ' ')}", s.id.endsWith('pagi') ? Icons.wb_sunny_outlined : Icons.nightlight_outlined)], w),
          _judulBagian('Wirid lainnya', w),
          _Kelompok([
            _wirid(w, 'setelah-sholat', '', 'Wirid Setelah Sholat', Icons.self_improvement),
            _wirid(w, 'sholawat', '', 'Sholawat', Icons.favorite_outline),
            _wirid(w, 'asmaul-husna', '', 'Asmaul Husna', Icons.auto_awesome_outlined),
          ], w),
          if (kitab != null) ...[_judulBagian('Dari kitab', w), _Kelompok([for (final s in kitab.sub) _wirid(w, 'wirid-kitab', s.id, s.judul, ikonDzikir(s.id))], w)],
          _rujuk("Al-Ma'tsurat susunan Imam Hasan Al-Banna. Rujukan: almatsurat.com · Ayat & terjemah: Al-Qur'an Kemenag", w),
        ];
    }
  }

  ButtonStyle _tombolPutih(WarnaQuran w, [bool aktif = false]) => OutlinedButton.styleFrom(
        minimumSize: const Size(0, 48),
        padding: const EdgeInsets.symmetric(horizontal: 8),
        backgroundColor: aktif ? (w.gelap ? const Color(0xFF20352A) : const Color(0xFFEAF5EF)) : w.isi,
        foregroundColor: w.gelap ? w.tinta : const Color(0xFF1F3D30),
        side: BorderSide(color: w.garis),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        textStyle: const TextStyle(fontFamily: 'Inter', fontSize: 14, letterSpacing: -.09, fontWeight: FontWeight.w600),
      );

  Widget _sekarang(WarnaQuran w) {
    final k = waktuDzikir(), x = Dzikir.set(k.k, k.s);
    if (x == null) return const SizedBox.shrink();
    final n = AturDzikir.dibaca(x), dari = x.isi.length, beres = n >= dari;
    return Material(
      color: Colors.transparent,
      child: Ink(
        decoration: BoxDecoration(borderRadius: BorderRadius.circular(14), color: w.gelap ? const Color(0xFF14402D) : const Color(0xFF0E6B45)),
        child: InkWell(
          key: const Key('dzikir-kini'),
          borderRadius: BorderRadius.circular(14),
          onTap: () => _baca(k.k, k.s),
          child: Padding(
            padding: const EdgeInsets.fromLTRB(12, 10, 10, 10),
            child: Row(children: [
              CircleAvatar(radius: 18, backgroundColor: const Color(0x24FFFFFF), child: Icon(k.waktu == 'pagi' ? Icons.wb_sunny_outlined : k.waktu == 'siang' ? Icons.volunteer_activism_outlined : Icons.nightlight_outlined, color: const Color(0xFFF5D27A), size: 20)),
              const SizedBox(width: 12),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(k.judul, style: const TextStyle(color: Colors.white, fontSize: 16, height: 1.25, fontWeight: FontWeight.w700)),
                  Text(beres ? 'Sudah dibaca hari ini' : '$n dari $dari bacaan', style: const TextStyle(color: Color(0xFFDDEFE5), fontSize: 13)),
                ]),
              ),
              const SizedBox(width: 12),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 13, vertical: 9),
                decoration: BoxDecoration(color: w.gelap ? const Color(0xFFDDF1E7) : Colors.white, borderRadius: BorderRadius.circular(18)),
                child: Text(beres ? 'Baca lagi' : n > 0 ? 'Lanjutkan' : 'Mulai', style: const TextStyle(fontSize: 14, color: Color(0xFF0E6B45), fontWeight: FontWeight.w700)),
              ),
            ]),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) => KerangkaDzikir(
        judul: 'Dzikir & Doa',
        isi: (context, w) {
          final akhir = AturDzikir.akhir, set = akhir == null ? null : Dzikir.set(akhir.k, akhir.s);
          final itAkhir = set != null && akhir!.i < set.isi.length ? set.isi[akhir.i] : null, simpanan = AturDzikir.simpanan.length;
          return ListView(padding: EdgeInsets.fromLTRB(16, 6, 16, 28 + MediaQuery.paddingOf(context).bottom), children: [
            _KotakCari(
              c: _c,
              w: w,
              contoh: 'Cari: mau tidur, hutang, galau…',
              fokus: () => setState(() => kataKunci = true),
              ubah: (v) => setState(() {
                if (v.isEmpty) kataKunci = false;
              }),
            ),
            if (_c.text.trim().isNotEmpty)
              ..._hasil(w)
            else if (kataKunci) ...[
              for (final (g, l) in kataKunciDoa) ...[
                _judulBagian(g, w),
                Wrap(spacing: 8, runSpacing: 2, children: [for (final c in l) ActionChip(key: Key('kunci-$c'), label: Text(c), onPressed: () => setState(() => _c.text = c))]),
              ],
              TextButton(
                onPressed: () {
                  FocusScope.of(context).unfocus();
                  setState(() => kataKunci = false);
                },
                child: const Text('Tutup kata kunci'),
              ),
            ] else ...[
              const SizedBox(height: 12),
              _sekarang(w),
              const SizedBox(height: 10),
              Row(children: [
                Expanded(child: OutlinedButton.icon(key: const Key('buka-tasbih'), onPressed: () => buka(context, const LayarTasbih()), style: _tombolPutih(w), icon: const Icon(Icons.repeat, size: 19), label: const Text('Tasbih Digital'))),
                const SizedBox(width: 10),
                Expanded(child: OutlinedButton.icon(key: const Key('buka-simpanan'), onPressed: () => setState(() => tab = tab == 'simpan' ? 'wirid' : 'simpan'), style: _tombolPutih(w, tab == 'simpan'), icon: const Icon(Icons.bookmark_outline, size: 19), label: Text(simpanan == 0 ? 'Tersimpan' : 'Tersimpan ($simpanan)'))),
              ]),
              if (itAkhir != null)
                ListTile(
                  contentPadding: const EdgeInsets.symmetric(horizontal: 4),
                  title: Text('Terakhir dibaca', style: TextStyle(fontSize: 12.5, color: w.redup)),
                  subtitle: Text(Dzikir.judul(itAkhir, akhir!.k), maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 15, fontWeight: FontWeight.w600, color: w.tinta)),
                  trailing: Icon(Icons.chevron_right, color: w.redup),
                  onTap: () => _baca(akhir.k, akhir.s, akhir.i),
                )
              else
                const SizedBox(height: 12),
              SegmentedButton<String>(
                showSelectedIcon: false,
                emptySelectionAllowed: true,
                segments: const [ButtonSegment(value: 'wirid', label: Text('Wirid')), ButtonSegment(value: 'doa', label: Text('Doa')), ButtonSegment(value: 'kalam', label: Text('Kalam')), ButtonSegment(value: 'hadits', label: Text('Hadits'))],
                selected: {if (tab != 'simpan') tab},
                onSelectionChanged: (v) => setState(() => tab = _tabAkhir = v.isEmpty ? tab : v.first),
              ),
              GeserTab(ke: _urutTab.indexOf(tab), banyak: tab == 'simpan' ? 0 : _urutTab.length, pindah: (i) => setState(() => tab = _tabAkhir = _urutTab[i]), child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: _isiTab(w))),
            ],
          ]);
        },
      );
}

// ---------- satu kategori ----------
class LayarKoleksiDzikir extends StatefulWidget {
  const LayarKoleksiDzikir({super.key, required this.k, this.s = ''});
  final String k, s;
  @override
  State<LayarKoleksiDzikir> createState() => _LayarKoleksiDzikirState();
}

class _LayarKoleksiDzikirState extends State<LayarKoleksiDzikir> {
  final _c = TextEditingController();

  @override
  void dispose() {
    _c.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => KerangkaDzikir(
        judul: Dzikir.set(widget.k, widget.s)?.judul ?? 'Doa',
        isi: (context, w) {
          final set = Dzikir.set(widget.k, widget.s);
          if (set == null) return const Center(child: Keadaan('Kategori ini tidak ditemukan.', ikon: Icons.search_off));
          final semua = [for (final (i, it) in set.isi.indexed) (k: widget.k, s: widget.s, i: i, it: it, grup: set.judul)];
          final q = _c.text.trim(), r = q.isEmpty ? null : Dzikir.cari(q, semua), daftar = r == null ? semua : [...r.cocok, ...r.terkait];
          final hit = AturDzikir.hitungan(set.kunci), kitab = set.isi.any((it) => it['kitab'] != null);
          return ListView(padding: EdgeInsets.fromLTRB(16, 6, 16, 28 + MediaQuery.paddingOf(context).bottom), children: [
            FilledButton(key: const Key('baca-urut'), onPressed: () => buka(context, LayarBacaDzikir(k: widget.k, s: widget.s)), style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(50)), child: Text('Baca berurutan · ${jumlahBacaan(set.isi.length, widget.k)}')),
            const SizedBox(height: 10),
            _KotakCari(c: _c, w: w, contoh: 'Cari', ubah: (_) => setState(() {})),
            const SizedBox(height: 12),
            if (daftar.isEmpty)
              Text('Tidak ada doa yang cocok dengan “$q”.', style: TextStyle(color: w.redup))
            else
              _Kelompok([
                for (final x in daftar)
                  _Baris(w: w, nomor: x.i + 1, judul: Dzikir.judul(x.it, x.k), sub: x.it['kitab'] == null ? '' : x.k == 'kalam' ? teksDari(x.it['sumber']).replaceFirst(RegExp('.* · '), '') : teksDari(x.it['sumber']), selesai: (hit['${x.i}'] ?? 0) >= ulangDari(x.it), ketuk: () => buka(context, LayarBacaDzikir(k: x.k, s: x.s, i: x.i))),
              ], w),
            _rujuk(set.ko.rujuk, w),
            if (widget.k == 'doa' && kitab) ...[_rujuk(set.ko.rujukKitab, w), _rujuk(pengingatKitab, w)],
          ]);
        },
      );
}

// ---------- membaca ----------
final _akhirKalimat = RegExp('[\u060c\u061b.\u061f!\u06d6-\u06dc]\$'), _spasi = RegExp(r'\s+');

/// Lafaz panjang dipecah per kalimat mengikuti tanda bacanya; teksnya tidak diubah.
List<String> perKalimat(String t) {
  final kata = t.split(_spasi).where((x) => x.isNotEmpty).toList();
  if (kata.length <= 12) return [t];
  final hasil = <String>[];
  var b = <String>[];
  for (final (i, w) in kata.indexed) {
    b.add(w);
    if (_akhirKalimat.hasMatch(w) && b.length >= 4 && kata.length - i - 1 >= 3) {
      hasil.add(b.join(' '));
      b = [];
    }
  }
  if (b.isNotEmpty) hasil.add(b.join(' '));
  return hasil;
}

/// Huruf doa, dzikir, dan kalam: Amiri (pilihan Ustadz Kafi, 2 Januari 2027). Ayat tetap LPMQ karena tanda ruku' tidak ada di Amiri.
/// Bahasa Arab harus disebut: pada HP berbahasa Indonesia Amiri memakai koma Jawi yang terbalik.
const gayaDoa = TextStyle(fontFamily: 'Amiri', fontFamilyFallback: ['Naskh'], locale: Locale('ar'));

class TeksArab extends StatelessWidget {
  const TeksArab(this.t, {super.key, required this.ukuran, required this.w, this.tengah = true});
  final String t;
  final double ukuran;
  final WarnaQuran w;
  final bool tengah;

  @override
  Widget build(BuildContext context) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        for (final x in perKalimat(t)) Text(x, textDirection: TextDirection.rtl, textAlign: tengah ? TextAlign.center : TextAlign.right, textScaler: TextScaler.noScaling, style: gayaDoa.copyWith(fontSize: ukuran, height: 1.95, color: w.tinta)),
      ]);
}

/// Biji tasbih melingkar.
class _Lingkar extends CustomPainter {
  const _Lingkar(this.isi, this.kosong, this.r);
  final int isi;
  final Color kosong;
  final double r;

  @override
  void paint(Canvas c, Size s) {
    final p = Paint();
    for (var j = 0; j < 33; j++) {
      final a = j / 33 * 2 * math.pi - math.pi / 2;
      c.drawCircle(Offset(s.width / 2 + s.width * .45 * math.cos(a), s.height / 2 + s.height * .45 * math.sin(a)), s.width * r, p..color = j < isi ? WarnaQuran.emas : kosong);
    }
  }

  @override
  bool shouldRepaint(_Lingkar l) => l.isi != isi || l.kosong != kosong;
}

const _situs = {'suaramuhammadiyah.id': 'Suara Muhammadiyah', 'muhammadiyah.or.id': 'Muhammadiyah', 'nu.or.id': 'NU Online', 'mui.or.id': 'MUI', 'kemenag.go.id': 'Kemenag'};
String namaSitus(String u) => _situs.entries.where((e) => u.contains(e.key)).firstOrNull?.value ?? (Uri.tryParse(u)?.host ?? u).replaceFirst('www.', '');

/// Isi satu bacaan: lafaz, latin, arti, keterangan, dalil, dan sumbernya.
class IsiBacaan extends StatelessWidget {
  const IsiBacaan(this.it, {super.key, required this.w});
  final Butir it;
  final WarnaQuran w;

  @override
  Widget build(BuildContext context) {
    final uk = AturDzikir.ukuran, latin = AturDzikir.pilihan('latin') ? teksDari(it['latin']) : '', arti = AturDzikir.pilihan('arti') ? teksDari(it['arti']) : '';
    final lengkap = it['lengkap'] as Map?, kitab = it['kitab'] as Map?, baca = [for (final u in it['baca'] as List? ?? const []) '$u'];
    final gayaArti = TextStyle(fontSize: 15, height: 1.6, color: w.tinta);
    Widget kotak(String j, String t) => Container(
          width: double.infinity,
          margin: const EdgeInsets.only(top: 14),
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(color: w.isi, borderRadius: BorderRadius.circular(16)),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(j, style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700, color: WarnaQuran.emas)), const SizedBox(height: 4), Text(t, style: TextStyle(fontSize: 14, height: 1.55, color: w.tinta))]),
        );
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      if (it['ayat'] case final List ayat)
        for (final a in ayat) ...[
          Text.rich(TextSpan(children: [TextSpan(text: '${(a as Map)['arab']} '), TextSpan(text: angkaArab((a['no'] as num).toInt()), style: const TextStyle(color: WarnaQuran.emas))]), textDirection: TextDirection.rtl, textAlign: TextAlign.center, textScaler: TextScaler.noScaling, style: TextStyle(fontFamily: 'LPMQ', fontFamilyFallback: const ['Naskh'], fontSize: uk, height: 2, color: w.tinta)),
          if (arti.isNotEmpty || AturDzikir.pilihan('arti')) Padding(padding: const EdgeInsets.only(bottom: 10), child: Text(teksDari(a['arti']), textAlign: TextAlign.center, style: gayaArti)),
        ]
      else ...[
        if (teksDari(it['arab']).isNotEmpty) TeksArab(teksDari(it['arab']), ukuran: uk, w: w),
        if (latin.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 14), child: Text(latin, textAlign: TextAlign.center, style: TextStyle(fontSize: 14.5, height: 1.6, fontStyle: FontStyle.italic, color: w.redup))),
        if (arti.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 12), child: Text(arti, textAlign: TextAlign.center, style: gayaArti)),
      ],
      if (teksDari(it['ket']).isNotEmpty) Padding(padding: const EdgeInsets.only(top: 12), child: Text(teksDari(it['ket']), style: TextStyle(fontSize: 13.5, height: 1.5, color: w.redup))),
      if (teksDari(it['fadh']).isNotEmpty) kotak('Keutamaan & dalil', teksDari(it['fadh'])),
      if (teksDari(it['cara']).isNotEmpty) kotak('Waktu & cara membaca', teksDari(it['cara'])),
      if (lengkap != null)
        Theme(
          data: Theme.of(context).copyWith(dividerColor: Colors.transparent),
          child: ExpansionTile(
            initiallyExpanded: teksDari(it['arti']).isEmpty,
            tilePadding: EdgeInsets.zero,
            title: const Text('Hadits lengkapnya', style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w700)),
            children: [TeksArab(teksDari(lengkap['ar']), ukuran: uk * .82, w: w, tengah: false), const SizedBox(height: 10), Text(teksDari(lengkap['tr']), style: gayaArti)],
          ),
        ),
      if (kitab != null)
        ListTile(
          contentPadding: EdgeInsets.zero,
          leading: const Icon(Icons.menu_book_outlined, color: WarnaQuran.hijau),
          title: const Text('Buka di kitabnya', style: TextStyle(fontSize: 14.5, fontWeight: FontWeight.w600)),
          subtitle: Text(teksDari(kitab['bab'])),
          trailing: const Icon(Icons.chevron_right),
          onTap: () => bukaKitab(context, '${kitab['id']}', n: (kitab['fasal'] as num).toInt(), blok: (kitab['blok'] as num?)?.toInt(), terbuka: [(kitab['fasal'] as num).toInt()], kutip: Kutipan(ar: teksDari(it['arab']).isNotEmpty ? teksDari(it['arab']) : teksDari(lengkap?['ar']), tr: teksDari(it['arti']))),
        ),
      if (baca.isNotEmpty) ...[
        const SizedBox(height: 14),
        Text('Sumber penjelasan', style: TextStyle(fontSize: 13, color: w.redup)),
        Wrap(spacing: 8, children: [for (final (j, u) in baca.indexed) ActionChip(avatar: const Icon(Icons.open_in_new, size: 15), label: Text(baca.take(j).any((v) => namaSitus(v) == namaSitus(u)) ? '${namaSitus(u)} ${baca.take(j + 1).where((v) => namaSitus(v) == namaSitus(u)).length}' : namaSitus(u)), onPressed: () => bukaTautan(context, u))]),
      ],
      Padding(padding: const EdgeInsets.only(top: 16), child: Text(teksDari(it['sumber']).isNotEmpty ? teksDari(it['sumber']) : it['quran'] != null ? "Al-Qur'an Kemenag" : '', textAlign: TextAlign.center, style: TextStyle(fontSize: 12.5, color: w.redup))),
    ]);
  }
}

class LayarBacaDzikir extends StatefulWidget {
  const LayarBacaDzikir({super.key, required this.k, this.s = '', this.i});
  final String k, s;

  /// Kosong = membaca berurutan sekumpulan bacaan.
  final int? i;
  @override
  State<LayarBacaDzikir> createState() => _LayarBacaDzikirState();
}

class _LayarBacaDzikirState extends State<LayarBacaDzikir> {
  List<({String s, int i, Butir it})> urut = const [];
  int p = 0;
  bool usai = false, siap = false;
  Timer? _tunda;
  PageController? _geser;

  @override
  void dispose() {
    _tunda?.cancel();
    _geser?.dispose();
    super.dispose();
  }

  String _kunci(String s) => s.isEmpty ? widget.k : '${widget.k}/$s';
  String _tempat(int j) {
    final x = kunciBacaan(widget.k, urut[j].s, urut[j].i);
    return Dzikir.pindah[x] ?? x;
  }

  void _mulai(SetBacaan set) {
    if (siap) return;
    siap = true;
    if (widget.k == 'arbain' && widget.i != null) {
      urut = [for (final x in Dzikir.semua([set.ko])) (s: x.s, i: x.i, it: x.it)];
    } else {
      urut = [for (final (i, it) in set.isi.indexed) (s: widget.s, i: i, it: it)];
    }
    final h = AturDzikir.hitungan(set.kunci);
    final awal = widget.i != null ? urut.indexWhere((x) => x.s == widget.s && x.i == widget.i) : urut.indexWhere((x) => (h['${x.i}'] ?? 0) < ulangDari(x.it));
    p = math.max(0, awal);
    _geser = PageController(initialPage: p);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted && urut.isNotEmpty) AturDzikir.catatAkhir(_tempat(p));
    });
  }

  void _ke(int j) {
    _tunda?.cancel();
    if (j < 0 || j >= urut.length) return;
    if (usai) {
      setState(() {
        usai = false;
        p = j;
        _geser?.dispose();
        _geser = PageController(initialPage: j);
      });
      return;
    }
    final lama = gerak(context, 260);
    lama == Duration.zero ? _geser!.jumpToPage(j) : _geser!.animateToPage(j, duration: lama, curve: Curves.easeOut);
  }

  Future<void> _hitung(SetBacaan set) async {
    final x = urut[p], kunci = _kunci(x.s), ulang = ulangDari(x.it), n = AturDzikir.hitungan(kunci)['${x.i}'] ?? 0;
    _tunda?.cancel();
    if (n >= ulang) {
      await AturDzikir.hitung(kunci, x.i, 0);
      return;
    }
    final beres = n + 1 >= ulang;
    beres ? HapticFeedback.mediumImpact() : HapticFeedback.selectionClick();
    await AturDzikir.hitung(kunci, x.i, n + 1);
    if (!beres || !mounted) return;
    final h = AturDzikir.hitungan(kunci), semua = set.kunci == kunci && [for (final (i, it) in set.isi.indexed) (h['$i'] ?? 0) >= ulangDari(it)].every((v) => v);
    if (semua) {
      await AturDzikir.tandaiSelesai(kunci);
      _tunda = Timer(const Duration(milliseconds: 500), () {
        if (mounted) setState(() => usai = true);
      });
    } else if (AturDzikir.pilihan('lanjut') && p < urut.length - 1) {
      final j = p + 1;
      _tunda = Timer(const Duration(milliseconds: 700), () {
        if (mounted) _ke(j);
      });
    }
  }

  void _atur() => lembar<void>(context, 'Tampilan', (c, set) {
        Widget saklar(String t, String k) => SwitchListTile(contentPadding: EdgeInsets.zero, title: Text(t, style: const TextStyle(fontSize: 15)), value: AturDzikir.pilihan(k), onChanged: (v) => AturDzikir.atur({k: v}).then((_) => set(() {})));
        return [
          GeserUkuran(judul: 'Ukuran huruf Arab', nilai: AturDzikir.ukuran, dari: 20, sampai: 44, langkah: 1, ubah: (v) => AturDzikir.atur({'uk': v.round()}).then((_) => set(() {})), contoh: 'سُبْحَانَ اللّٰهِ وَبِحَمْدِهٖ', arab: true, gaya: gayaDoa),
          saklar('Tampilkan latin', 'latin'),
          saklar('Tampilkan arti', 'arti'),
          saklar('Lanjut otomatis setelah hitungan penuh', 'lanjut'),
          if (widget.i == null) saklar('Tampilkan sebagai daftar panjang', 'daftar'),
        ];
      });

  @override
  Widget build(BuildContext context) => ListenableBuilder(
        listenable: AturDzikir.berubah,
        builder: (context, _) {
          final set = Dzikir.set(widget.k, widget.s), asmaul = widget.k == 'asmaul-husna', daftar = widget.i == null && (asmaul || AturDzikir.pilihan('daftar'));
          return KerangkaDzikir(
            judul: widget.k == 'arbain' ? "Hadits Arba'in" : set?.judul ?? 'Dzikir',
            aksi: [
              if (!daftar && siap && urut.isNotEmpty)
                IconButton(
                  key: const Key('simpan-doa'),
                  tooltip: AturDzikir.simpanan.contains(_tempat(p)) ? 'Hapus dari simpanan' : 'Simpan bacaan ini',
                  onPressed: () {
                    final ada = AturDzikir.simpanan.contains(_tempat(p));
                    AturDzikir.gantiSimpan(_tempat(p));
                    pesan(context, ada ? 'Dihapus dari simpanan' : 'Disimpan');
                  },
                  icon: Icon(AturDzikir.simpanan.contains(_tempat(p)) ? Icons.bookmark : Icons.bookmark_outline),
                ),
              IconButton(tooltip: 'Pengaturan tampilan', onPressed: _atur, icon: const Icon(Icons.tune)),
            ],
            isi: (context, w) {
              final x = Dzikir.set(widget.k, widget.s);
              if (x == null) return const Center(child: Keadaan('Bacaan ini tidak ditemukan.', ikon: Icons.search_off));
              if (daftar) return _daftar(context, w, x, asmaul);
              _mulai(x);
              if (usai) return _selesai(w, x);
              return Column(children: [
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 0, 16, 4),
                  child: Row(children: [
                    Expanded(child: ClipRRect(borderRadius: BorderRadius.circular(4), child: LinearProgressIndicator(value: (p + 1) / urut.length, minHeight: 5, color: WarnaQuran.emas, backgroundColor: w.garis))),
                    const SizedBox(width: 10),
                    Text('${p + 1} / ${urut.length}', style: TextStyle(fontSize: 12.5, color: w.redup)),
                  ]),
                ),
                Expanded(
                  child: PageView.builder(
                    key: const Key('bacaan'),
                    controller: _geser,
                    itemCount: urut.length,
                    onPageChanged: (j) {
                      _tunda?.cancel();
                      setState(() => p = j);
                      AturDzikir.catatAkhir(_tempat(j));
                    },
                    itemBuilder: (context, j) {
                      final it = urut[j].it, ulang = ulangDari(it);
                      return ListView(padding: EdgeInsets.fromLTRB(18, 12, 18, 24 + ruangBawah(context)), children: [
                        Text(Dzikir.judul(it, widget.k), textAlign: TextAlign.center, style: TextStyle(fontSize: 19, fontWeight: FontWeight.w700, height: 1.3, color: w.tinta)),
                        if (ulang > 1) Padding(padding: const EdgeInsets.only(top: 6), child: Text('Dibaca $ulang×', textAlign: TextAlign.center, style: const TextStyle(fontWeight: FontWeight.w700, color: WarnaQuran.emas))),
                        const SizedBox(height: 16),
                        IsiBacaan(it, w: w),
                        if (j == urut.length - 1) _rujuk(x.ko.rujuk, w),
                        if (it['kitab'] != null) _rujuk(pengingatKitab, w),
                      ]);
                    },
                  ),
                ),
              ]);
            },
            bawah: (context, w) {
              final x = Dzikir.set(widget.k, widget.s);
              if (x == null || daftar || !siap || usai || urut.isEmpty) return null;
              final y = urut[p], ulang = ulangDari(y.it), n = AturDzikir.hitungan(_kunci(y.s))['${y.i}'] ?? 0, beres = n >= ulang;
              return Container(
                decoration: BoxDecoration(color: w.isi, border: Border(top: BorderSide(color: w.garis))),
                child: SafeArea(
                  top: false,
                  child: Padding(
                    padding: const EdgeInsets.symmetric(vertical: 8, horizontal: 16),
                    child: Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
                      IconButton.outlined(key: const Key('sebelum'), tooltip: 'Sebelumnya', onPressed: p == 0 ? null : () => _ke(p - 1), icon: const Icon(Icons.chevron_left)),
                      Semantics(
                        button: true,
                        label: beres ? 'Selesai, ketuk untuk mengulang' : 'Hitung, $n dari $ulang',
                        excludeSemantics: true,
                        child: InkResponse(
                          key: const Key('hitung'),
                          radius: 52,
                          onTap: () => _hitung(x),
                          child: CustomPaint(
                            painter: _Lingkar(beres ? 33 : n * 33 ~/ ulang, w.garis, .028),
                            child: SizedBox(
                              width: 92,
                              height: 92,
                              child: Center(
                                child: AnimatedSwitcher(
                                  duration: gerak(context, 160),
                                  transitionBuilder: (c, a) => ScaleTransition(scale: a, child: c),
                                  child: beres
                                      ? const Icon(Icons.check, key: ValueKey('ok'), size: 34, color: WarnaQuran.hijau)
                                      : ulang > 1
                                          ? Column(key: ValueKey(n), mainAxisSize: MainAxisSize.min, children: [Text('$n', textScaler: TextScaler.noScaling, style: TextStyle(fontSize: 24, fontWeight: FontWeight.w800, height: 1.1, color: w.tinta)), Text('dari $ulang', textScaler: TextScaler.noScaling, style: TextStyle(fontSize: 11.5, color: w.redup))])
                                          : Text('Sudah\ndibaca', key: const ValueKey('sudah'), textAlign: TextAlign.center, textScaler: TextScaler.noScaling, style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w600, color: w.tinta)),
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),
                      IconButton.outlined(key: const Key('berikut'), tooltip: 'Berikutnya', onPressed: p >= urut.length - 1 ? null : () => _ke(p + 1), icon: const Icon(Icons.chevron_right)),
                    ]),
                  ),
                ),
              );
            },
          );
        },
      );

  Widget _selesai(WarnaQuran w, SetBacaan x) => Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(28),
          child: Column(children: [
            TweenAnimationBuilder<double>(
              tween: Tween(begin: 0, end: 1),
              duration: gerak(context, 900),
              curve: Curves.easeOutCubic,
              builder: (context, v, anak) => CustomPaint(painter: _Lingkar((33 * v).round(), w.garis, .024), child: anak),
              child: const SizedBox(width: 150, height: 150, child: Icon(Icons.check, size: 56, color: WarnaQuran.hijau)),
            ),
            const SizedBox(height: 18),
            Text('Alhamdulillah', style: TextStyle(fontSize: 24, fontWeight: FontWeight.w800, color: w.tinta)),
            const SizedBox(height: 6),
            Text('${x.judul} sudah dibaca hari ini.', textAlign: TextAlign.center, style: TextStyle(color: w.redup)),
            const SizedBox(height: 22),
            FilledButton(key: const Key('usai'), onPressed: () => Navigator.of(context).pop(), style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(50)), child: const Text('Selesai')),
            TextButton(onPressed: () => _ke(0), child: const Text('Lihat dari awal')),
          ]),
        ),
      );

  Widget _daftar(BuildContext context, WarnaQuran w, SetBacaan x, bool asmaul) {
    final h = AturDzikir.hitungan(x.kunci), semua = AturDzikir.selesai(x.kunci);
    return ListView.builder(
      padding: EdgeInsets.fromLTRB(14, 4, 14, 28 + MediaQuery.paddingOf(context).bottom),
      itemCount: x.isi.length + 1,
      itemBuilder: (context, i) {
        if (i == x.isi.length) {
          return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            const SizedBox(height: 14),
            if (semua)
              Text('✓ ${x.judul} sudah dibaca hari ini', textAlign: TextAlign.center, style: const TextStyle(fontWeight: FontWeight.w700, color: WarnaQuran.hijau))
            else
              FilledButton(
                key: const Key('tandai-semua'),
                onPressed: () async {
                  await AturDzikir.tandaiSelesai(x.kunci);
                  HapticFeedback.mediumImpact();
                  if (context.mounted) pesan(context, 'Alhamdulillah, ${x.judul} sudah dibaca hari ini');
                },
                style: FilledButton.styleFrom(minimumSize: const Size.fromHeight(50)),
                child: const Text('Tandai semua sudah dibaca'),
              ),
            _rujuk(x.ko.rujuk, w),
          ]);
        }
        final it = x.isi[i];
        if (asmaul) {
          return Container(
            constraints: const BoxConstraints(minHeight: 62),
            decoration: BoxDecoration(border: Border(bottom: BorderSide(color: w.garis))),
            padding: const EdgeInsets.symmetric(vertical: 8),
            child: Row(children: [
              SizedBox(width: 36, child: Text('${i + 1}', textAlign: TextAlign.center, style: const TextStyle(fontWeight: FontWeight.w700, color: WarnaQuran.emas))),
              const SizedBox(width: 8),
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(teksDari(it['latin']), style: TextStyle(fontSize: 15.5, fontWeight: FontWeight.w700, color: w.tinta)), if (AturDzikir.pilihan('arti')) Text(teksDari(it['arti']), style: TextStyle(fontSize: 13.5, color: w.redup))])),
              const SizedBox(width: 8),
              Text(teksDari(it['arab']), textDirection: TextDirection.rtl, textScaler: TextScaler.noScaling, style: gayaDoa.copyWith(fontSize: AturDzikir.ukuran * .9, height: 1.6, color: w.tinta)),
            ]),
          );
        }
        final ulang = ulangDari(it), n = h['$i'] ?? 0, beres = n >= ulang;
        return Container(
          margin: const EdgeInsets.only(bottom: 14),
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(borderRadius: BorderRadius.circular(18), border: Border.all(color: beres ? WarnaQuran.hijau : w.garis, width: beres ? 1.6 : 1)),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            Text('${i + 1}. ${teksDari(it['judul'])}${ulang > 1 ? ' · $ulang×' : ''}', style: TextStyle(fontSize: 15.5, fontWeight: FontWeight.w700, color: w.tinta)),
            const SizedBox(height: 10),
            IsiBacaan(it, w: w),
            const SizedBox(height: 10),
            beres
                ? OutlinedButton.icon(onPressed: () => AturDzikir.hitung(x.kunci, i, 0), icon: const Icon(Icons.check, size: 18), label: const Text('Selesai'))
                : FilledButton.tonal(
                    onPressed: () {
                      HapticFeedback.selectionClick();
                      AturDzikir.hitung(x.kunci, i, n + 1);
                    },
                    child: Text(ulang > 1 ? '$n / $ulang' : 'Sudah dibaca'),
                  ),
          ]),
        );
      },
    );
  }
}

// ---------- tasbih digital ----------
class LayarTasbih extends StatelessWidget {
  const LayarTasbih({super.key});

  @override
  Widget build(BuildContext context) => KerangkaDzikir(
        judul: 'Tasbih Digital',
        aksi: [
          IconButton(
            key: const Key('nol-tasbih'),
            tooltip: 'Ulang dari nol',
            onPressed: () async {
              if (AturDzikir.tasbih.total < 34 || await tanya(context, 'Ulang dari nol?', 'Hitungan dan total akan dikosongkan.', 'Ulang')) await AturDzikir.aturTasbih({'n': 0, 'total': 0});
            },
            icon: const Icon(Icons.restart_alt),
          ),
        ],
        isi: (context, w) {
          final t = AturDzikir.tasbih, sisa = t.t == 0 ? t.n : t.n % t.t, putaran = t.t == 0 ? 0 : t.n ~/ t.t;
          void ketuk() {
            final n = t.n + 1, capai = t.t > 0 && n % t.t == 0;
            if (t.getar) capai ? HapticFeedback.heavyImpact() : HapticFeedback.lightImpact();
            if (t.suara) SystemSound.play(capai ? SystemSoundType.alert : SystemSoundType.click);
            AturDzikir.aturTasbih({'n': n, 'total': t.total + 1});
          }

          return ListView(padding: EdgeInsets.fromLTRB(20, 16, 20, 30 + ruangBawah(context)), children: [
            Center(
              child: Semantics(
                button: true,
                label: 'Hitung, sekarang $sisa',
                excludeSemantics: true,
                child: InkResponse(
                  key: const Key('tasbih'),
                  onTap: ketuk,
                  radius: 150,
                  child: CustomPaint(
                    painter: _Lingkar(t.t == 0 ? t.n % 33 : sisa * 33 ~/ t.t, w.garis, .022),
                    child: SizedBox(
                      width: 270,
                      height: 270,
                      child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                        AnimatedSwitcher(duration: gerak(context, 120), transitionBuilder: (c, a) => ScaleTransition(scale: Tween(begin: .85, end: 1.0).animate(a), child: c), child: Text('$sisa', key: ValueKey(t.n), textScaler: TextScaler.noScaling, style: TextStyle(fontSize: 76, fontWeight: FontWeight.w800, height: 1.1, color: w.tinta))),
                        Text(t.t == 0 ? 'ketuk untuk menghitung' : 'dari ${t.t}', textScaler: TextScaler.noScaling, style: TextStyle(fontSize: 15, color: w.redup)),
                      ]),
                    ),
                  ),
                ),
              ),
            ),
            const SizedBox(height: 14),
            Text(putaran > 0 ? 'Putaran ke-${putaran + 1} · ${t.n} kali' : t.n > 0 ? '${t.n} kali' : 'Ketuk lingkaran untuk menghitung', textAlign: TextAlign.center, style: TextStyle(fontWeight: FontWeight.w600, color: w.tinta)),
            const SizedBox(height: 18),
            SegmentedButton<int>(showSelectedIcon: false, segments: const [ButtonSegment(value: 33, label: Text('33')), ButtonSegment(value: 99, label: Text('99')), ButtonSegment(value: 100, label: Text('100')), ButtonSegment(value: 0, label: Text('Bebas'))], selected: {t.t}, onSelectionChanged: (v) => AturDzikir.aturTasbih({'t': v.first, 'n': 0})),
            const SizedBox(height: 10),
            SwitchListTile(contentPadding: EdgeInsets.zero, secondary: const Icon(Icons.volume_up_outlined), title: const Text('Suara'), value: t.suara, onChanged: (v) => AturDzikir.aturTasbih({'suara': v})),
            SwitchListTile(contentPadding: EdgeInsets.zero, secondary: const Icon(Icons.vibration), title: const Text('Getar'), value: t.getar, onChanged: (v) => AturDzikir.aturTasbih({'getar': v})),
            const SizedBox(height: 8),
            Text('Total semua hitungan: ${t.total}', textAlign: TextAlign.center, style: TextStyle(color: w.redup)),
          ]);
        },
      );
}
