// Warna dan bagian tampilan yang dipakai bersama, ukurannya mengikuti gaya aplikasi web.
import 'layar_cara_nilai.dart';
import 'cara_nilai_web.dart';
import 'catat.dart' show TandaMenu;
import 'dart:math';

import 'package:flutter/services.dart';

import 'data_web.dart';
import 'kembali.dart';
import 'material.dart';
import 'tema.dart';

const hijau = Color(0xFF0B6B43);
const hijauTeks = Wt(0xFF0B6B43);
const hijauTua = Color(0xFF08502F);
const emas = Color(0xFFE2B55A);
const latar = Wl(0xFFF3F6F4);
const tinta = Wt(0xFF0E1A13);
const redup = Wt(0xFF3E4C44);
const garis = Wg(0xFFD6E1DA);

/// Jarak isi kepala layar dari tepi atas: selalu di bawah jam dan baterai dengan ruang kosong (Kafi 30 Des 2026, Samsung S26 FE:
/// judulnya menempel ke jam). Tanpa bilah status (mis. emulator layar penuh) memakai jarak [minimal] seperti di web.
double atasKepala(BuildContext context, double minimal) {
  final a = MediaQuery.paddingOf(context).top;
  return a > 0 ? a + 6 : minimal;
}

/// Layar yang tampil sebagai tab bawah: judulnya besar dan tanpa tombol kembali, sama dengan web.
class DalamTab extends InheritedWidget {
  const DalamTab({super.key, required super.child});
  static bool ya(BuildContext c) => c.getInheritedWidgetOfExactType<DalamTab>() != null;
  @override
  bool updateShouldNotify(DalamTab lama) => false;
}

/// Panah kembali di kepala layar, sama di semua halaman dalam: tanpa lingkaran supaya ringan dilihat, area sentuhnya tetap 48.
class TombolKembali extends StatelessWidget {
  const TombolKembali({super.key});

  @override
  Widget build(BuildContext context) => KembaliDekat(
        child: Material(
          type: MaterialType.transparency,
          child: InkResponse(
            key: const Key('kembali'),
            radius: 24,
            onTap: () => Navigator.of(context).maybePop(),
            child: const SizedBox(width: 48, height: 48, child: Icon(Icons.chevron_left, color: Colors.white, size: 28, semanticLabel: 'Kembali')),
          ),
        ),
      );
}

/// Kepala layar dalam: panah kembali, judul, keterangan, dan (opsional) deret pilihan; semuanya sejajar di tengah.
class Kepala extends StatelessWidget {
  const Kepala({super.key, required this.judul, this.sub, this.bawah, this.bantuan, this.kanan});
  final Widget? kanan;
  final String? bantuan; // kunci bantuanLayar
  final String judul;
  final String? sub;
  final Widget? bawah;

  @override
  Widget build(BuildContext context) {
    final tab = DalamTab.ya(context);
    return AnnotatedRegion(
        value: SystemUiOverlayStyle.light.copyWith(statusBarColor: Colors.transparent),
        child: Container(
          width: double.infinity,
          padding: EdgeInsets.fromLTRB(4, atasKepala(context, 9), 4, MediaQuery.paddingOf(context).top > 0 ? 6 : 9),
          decoration: const BoxDecoration(
            color: hijau,
            borderRadius: BorderRadius.vertical(bottom: Radius.circular(22)),
            boxShadow: [BoxShadow(color: Color(0x5907402A), blurRadius: 14, offset: Offset(0, 5))],
          ),
          child: Column(children: [
            if (bantuan != null) TandaMenu(bantuan!),
            ConstrainedBox(
              constraints: BoxConstraints(minHeight: tab ? 64 : 48),
              child: Row(children: [
                if (tab) const SizedBox(width: 20) else const TombolKembali(),
                Expanded(
                  child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text(judul, maxLines: 2, overflow: TextOverflow.ellipsis, style: TextStyle(color: Colors.white, fontSize: tab ? 27 : 19, letterSpacing: tab ? -.54 : -.2, fontWeight: FontWeight.w700, height: tab ? 1.35 : 1.25)),
                    if (sub != null)
                      Text(sub!, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Color(0xFFE3F2E9), fontSize: 12.5, height: 1.3, fontWeight: FontWeight.w600)),
                  ]),
                ),
                if (kanan != null) kanan!,
                if (bantuanLayar.containsKey(bantuan)) _tanya(context, bantuan!),
                const SizedBox(width: 4),
              ]),
            ),
            if (bawah != null) bawah!,
          ]),
        ),
      );
  }
}

/// Nama bagian di atas kelompok baris (huruf besar kecil di web).
class LabelBagian extends StatelessWidget {
  const LabelBagian(this.teks, {super.key, this.ket});
  final String teks;
  final String? ket;
  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.fromLTRB(6, 6, 6, 8),
        child: Text.rich(
          TextSpan(children: [
            TextSpan(text: teks.toUpperCase()),
            if (ket != null) TextSpan(text: ' · $ket', style: const TextStyle(letterSpacing: 0, fontWeight: FontWeight.w600, color: redup)),
          ]),
          style: TextStyle(fontSize: 12.5, height: 1.4, letterSpacing: .5, fontWeight: FontWeight.w700, color: ket != null ? hijauTeks : const Wt(0xFF5D6C64)),
          semanticsLabel: ket == null ? teks : '$teks, $ket',
        ),
      );
}

/// Satu baris menu: kotak ikon berwarna penuh, judul, keterangan, panah.
class BarisMenu extends StatelessWidget {
  const BarisMenu({super.key, required this.ikon, required this.judul, this.ket, this.nada = '', this.ketuk, this.kanan});
  final IconData ikon;
  final String judul, nada;
  final String? ket;
  final VoidCallback? ketuk;
  final Widget? kanan;

  static const _w = {'blue': Color(0xFF1E59C6), 'gold': Color(0xFFB98008), 'teal': Color(0xFF0D7A70), 'purple': Color(0xFF6C3CD8), 'slate': Color(0xFF3D5468), 'red': Color(0xFFC63A2D)};

  @override
  Widget build(BuildContext context) => InkWell(
        onTap: ketuk,
        child: ConstrainedBox(
          constraints: const BoxConstraints(minHeight: 59),
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
            child: Row(children: [
              Container(width: 36, height: 36, decoration: BoxDecoration(color: _w[nada] ?? hijau, borderRadius: BorderRadius.circular(11)), child: Icon(ikon, size: 20, color: Colors.white)),
              const SizedBox(width: 14),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(judul, style: const TextStyle(fontSize: 15.5, height: 1.35, fontWeight: FontWeight.w600)),
                  if (ket != null && ket!.isNotEmpty) Text(ket!, style: const TextStyle(fontSize: 12.5, height: 1.4, fontWeight: FontWeight.w500, color: redup)),
                ]),
              ),
              const SizedBox(width: 10),
              kanan ?? const Icon(Icons.chevron_right, size: 18, color: Wt(0xFF9AB0A5)),
            ]),
          ),
        ),
      );
}

/// Kelompok baris dalam satu kotak putih bergaris; antarbaris diberi garis tipis.
class GrupBaris extends StatelessWidget {
  const GrupBaris(this.anak, {super.key, this.mulai = 64});
  final List<Widget> anak;
  final double mulai; // awal garis pemisah
  @override
  Widget build(BuildContext context) => Container(
        margin: const EdgeInsets.only(bottom: 12),
        decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(18), border: Border.all(color: garis), boxShadow: const [BoxShadow(color: Color(0x0F0E281A), blurRadius: 6, offset: Offset(0, 2))]),
        clipBehavior: Clip.antiAlias,
        child: Material(
          type: MaterialType.transparency,
          child: Column(children: [
            for (final (i, x) in anak.indexed) ...[if (i > 0) Divider(height: 1, thickness: 1, indent: mulai, color: Warna.garisTipis), x],
          ]),
        ),
      );
}

Widget _tanya(BuildContext context, String kunci) {
  final (judul, isi) = bantuanLayar[kunci]!;
  return InkWell(
    customBorder: const CircleBorder(),
    onTap: () => showModalBottomSheet<void>(
      context: context,
      showDragHandle: true,
      builder: (_) => SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 20),
          child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(judul, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
            const SizedBox(height: 8),
            for (final t in isi) Padding(padding: const EdgeInsets.only(bottom: 6), child: Text('• $t')),
            if (layarCara.contains(kunci)) const TombolCaraNilai(key: Key('ke-cara-nilai'), tutup: true),
          ]),
        ),
      ),
    ),
    child: SizedBox(
      width: 48,
      height: 48,
      child: Center(
        child: Container(
          width: 28,
          height: 28,
          alignment: Alignment.center,
          decoration: BoxDecoration(shape: BoxShape.circle, border: Border.all(color: const Color(0x8CFFFFFF), width: 1.4)),
          child: const Text('?', style: TextStyle(color: Colors.white, fontSize: 15, height: 1.1, fontWeight: FontWeight.w700), semanticsLabel: 'Bantuan'),
        ),
      ),
    ),
  );
}

/// "11 Jan" dan "Senin, 11 Jan 2027", sama dengan fmtShort / fmtTgl di web.
String tglPendek(DateTime t) => '${t.day} ${_bulan[t.month - 1]}';
String tglRingkas(DateTime t) => '${_hari[t.weekday - 1]}, ${tglPendek(t)} ${t.year}';
const _bulan = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const _hari = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Ahad'];

/// Penanda: widget ini sudah berada di dalam [Kartu] (pesan kosong tidak perlu bingkai lagi, seperti web).
class DalamKartu extends InheritedWidget {
  const DalamKartu({super.key, required super.child});
  static bool ya(BuildContext c) => c.getInheritedWidgetOfExactType<DalamKartu>() != null;
  @override
  bool updateShouldNotify(DalamKartu l) => false;
}

/// Baris daftar yang diberi garis tipis di bawahnya bila disusul baris lain; [masuk] = mulai garis dari kiri.
abstract interface class BarisBergaris {
  double get masuk;
}

/// [anak] dengan garis tipis di antara baris yang berurutan.
List<Widget> bergaris(List<Widget> anak) => [
      for (final (i, a) in anak.indexed) ...[
        a,
        if (a is BarisBergaris && i + 1 < anak.length && anak[i + 1] is BarisBergaris) Container(height: 1, margin: EdgeInsets.only(left: (a as BarisBergaris).masuk), color: Warna.garisTipis),
      ],
    ];

/// Kartu putih bersudut bulat. Kartu berisi banyak baris dipotong oleh [kartuTerpotong] supaya yang digambar hanya yang terlihat.
class Kartu extends StatelessWidget {
  const Kartu({super.key, required this.anak, this.judul, this.kanan, this.pita = false});
  final bool pita; // garis hijau emas di atas, untuk surat resmi
  final List<Widget> anak;
  final String? judul;
  final Widget? kanan;

  Widget? get _kepala => judul == null // kiri memakai sisa lebar; kanan paling lebar separuh layar
      ? null
      : Padding(
          padding: const EdgeInsets.only(bottom: 10),
          child: Row(children: [
            Expanded(child: Text(judul!, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700))),
            if (kanan != null) Builder(builder: (c) => Container(margin: const EdgeInsets.only(left: 10), constraints: BoxConstraints(maxWidth: MediaQuery.sizeOf(c).width * .5), child: kanan)),
          ]),
        );

  Widget _isi(Widget w) => !pita
      ? w
      : Column(children: [
          Container(height: 5, decoration: const BoxDecoration(color: hijau, border: Border(bottom: BorderSide(color: Color(0xFFE2A93B), width: 2)))),
          Padding(padding: const EdgeInsets.all(16), child: w),
        ]);

  @override
  Widget build(BuildContext context) => Container(
        width: double.infinity,
        margin: const EdgeInsets.only(bottom: 12),
        padding: pita ? EdgeInsets.zero : const EdgeInsets.all(16),
        clipBehavior: pita ? Clip.antiAlias : Clip.none,
        decoration: BoxDecoration(
          color: Warna.kartu,
          borderRadius: BorderRadius.circular(20),
          border: Border.all(color: Tema.gelap ? const Color(0xFF26352C) : garis),
          boxShadow: const [BoxShadow(color: Color(0x0F0E281A), blurRadius: 6, offset: Offset(0, 2))],
        ),
        child: Material(
          type: MaterialType.transparency,
          child: _isi(DalamKartu(child: anak.length > 20 ? _Tumbuh([if (_kepala case final k?) k, ...bergaris(anak)]) : Column(crossAxisAlignment: CrossAxisAlignment.start, children: [if (_kepala case final k?) k, ...bergaris(anak)]))),
        ),
      );
}

/// Baris yang banyak ditambahkan sedikit demi sedikit tiap bingkai, supaya layar langsung tampil dan tidak tersendat.
class _Tumbuh extends StatefulWidget {
  const _Tumbuh(this.baris);
  final List<Widget> baris;

  @override
  State<_Tumbuh> createState() => _TumbuhState();
}

class _TumbuhState extends State<_Tumbuh> {
  int n = 14;

  @override
  Widget build(BuildContext context) {
    final b = widget.baris;
    if (n < b.length) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) setState(() => n += 14);
      });
    }
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: n < b.length ? b.sublist(0, n) : b);
  }
}

const _barisPotong = 4;

/// Isi daftar layar, dengan kartu panjang dipotong tiap [_barisPotong] baris. Potongannya menyambung seperti satu kartu,
/// tetapi ListView hanya membuat yang terlihat: membuka dan menggulir daftar 100 santri tetap ringan.
List<Widget> kartuTerpotong(List<Widget> isi) => [
      for (final (n, w) in isi.indexed)
        if (w is Kartu && !w.pita && w.anak.length > 12)
          ...[
            for (var i = 0; i < w.anak.length; i += _barisPotong)
              _PotonganKartu(
                key: ValueKey(('potongan', w.key ?? n, i)), // tidak boleh kembar walau ada beberapa kartu panjang
                kepala: i == 0 ? w._kepala : null,
                atas: i == 0,
                bawah: i + _barisPotong >= w.anak.length,
                anak: w.anak.sublist(i, min(i + _barisPotong, w.anak.length)),
                berikut: i + _barisPotong < w.anak.length ? w.anak[i + _barisPotong] : null,
              ),
          ]
        else
          w,
    ];

class _PotonganKartu extends StatelessWidget {
  const _PotonganKartu({super.key, required this.kepala, required this.atas, required this.bawah, required this.anak, this.berikut});
  final Widget? kepala, berikut;
  final bool atas, bawah;
  final List<Widget> anak;

  @override
  Widget build(BuildContext context) => Padding(
        padding: EdgeInsets.only(bottom: bawah ? 12 : 0),
        child: CustomPaint(
          painter: _LatarPotongan(atas, bawah, Warna.kartu.withValues(), Tema.gelap ? const Color(0xFF26352C) : garis.withValues()),
          child: Padding(
            padding: EdgeInsets.fromLTRB(17, atas ? 17 : 0, 17, bawah ? 17 : 0),
            child: Material(
              type: MaterialType.transparency,
              child: DalamKartu(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  if (kepala != null) kepala!,
                  ...bergaris(anak),
                  if (anak.last is BarisBergaris && berikut is BarisBergaris) Container(height: 1, margin: EdgeInsets.only(left: (anak.last as BarisBergaris).masuk), color: Warna.garisTipis),
                ]),
              ),
            ),
          ),
        ),
      );
}

class _LatarPotongan extends CustomPainter {
  const _LatarPotongan(this.atas, this.bawah, this.dasar, this.tepi);
  final bool atas, bawah;
  final Color dasar, tepi;

  @override
  void paint(Canvas canvas, Size size) {
    // sisi yang menyambung digambar lebih panjang lalu dipotong, jadi sudut bulatnya hanya di ujung kartu
    canvas.save();
    canvas.clipRect(Rect.fromLTRB(-12, atas ? -12 : 0, size.width + 12, size.height + (bawah ? 14 : 0)), doAntiAlias: false);
    final k = RRect.fromRectAndRadius(Rect.fromLTRB(0, atas ? 0 : -40, size.width, size.height + (bawah ? 0 : 40)), const Radius.circular(20));
    canvas.drawRRect(k.shift(const Offset(0, 2)), Paint()..color = const Color(0x0F0E281A)..maskFilter = const MaskFilter.blur(BlurStyle.normal, 3.5));
    canvas.drawRRect(k, Paint()..color = dasar);
    canvas.drawRRect(k.deflate(.5), Paint()..color = tepi..style = PaintingStyle.stroke..strokeWidth = 1);
    canvas.restore();
  }

  @override
  bool shouldRepaint(_LatarPotongan l) => l.atas != atas || l.bawah != bawah || l.dasar != dasar || l.tepi != tepi;
}

const _nada = {
  'green': (Wl(0xFFD9F0E3), Wt(0xFF08532F), Wg(0xFFBFE3CE)),
  'blue': (Wl(0xFFE6EEFC), Wt(0xFF17468F), Wg(0xFFC9D9F6)),
  'gold': (Wl(0xFFFBEFD5), Wt(0xFF6E4700), Wg(0xFFF0DCAC)),
  'red': (Wl(0xFFFCE4E0), Wt(0xFF8F2018), Wg(0xFFF4C4BC)),
  'purple': (Wl(0xFFEDE6FB), Wt(0xFF4B2E93), Wg(0xFFD9CBF5)),
  'muted': (Wl(0xFFE7ECE9), redup, Wg(0xFFD3DCD7)),
};

class Pil extends StatelessWidget {
  const Pil(this.teks, {super.key, this.nada = 'green'});
  final String teks, nada;

  @override
  Widget build(BuildContext context) {
    final (bg, fg, g) = _nada[nada]!;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(8), border: Border.all(color: g)),
      child: Text(teks, style: TextStyle(color: fg, fontSize: 12, fontWeight: FontWeight.w700)),
    );
  }
}

/// Tanda merah kecil "belum lengkap" di bawah nama.
class PilPeringatan extends StatelessWidget {
  const PilPeringatan(this.teks, {super.key});
  final String teks;
  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
        decoration: BoxDecoration(color: const Wl(0xFFFCE4E0), borderRadius: BorderRadius.circular(99)),
        child: Text.rich(
          TextSpan(children: [
            const WidgetSpan(alignment: PlaceholderAlignment.middle, child: Padding(padding: EdgeInsets.only(right: 3), child: Icon(Icons.warning_amber_outlined, size: 12, color: Wt(0xFFA8261C)))),
            TextSpan(text: teks),
          ]),
          style: const TextStyle(fontSize: 12, height: 1.4, fontWeight: FontWeight.w700, color: Wt(0xFFA8261C)),
        ),
      );
}

/// (dasar, teks, garis) untuk nada green/blue/gold/red/muted.
(Color, Color, Color) warnaNada(String nada) => _nada[nada] ?? _nada['muted']!;
