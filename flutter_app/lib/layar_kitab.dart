// Perpustakaan kitab pondok: rak per bidang, semua kitab dengan saringan, pengarang, info kitab, dan laporan salah ketik.
import 'dart:math' as math;

import 'geser.dart';
import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart' show Data, Simpan, Toko, Dok;
import 'layar_baca_kitab.dart';
import 'layar_belajar_kitab.dart';
import 'layar_dzikir.dart';
import 'layar_quran.dart';
import 'layar_tafsir.dart';
import 'maktabah.dart';
import 'material.dart';
import 'quran.dart' show WarnaQuran;
import 'tema.dart';
import 'terkait.dart';

const catatanKitab = 'Teks kitab dari cetakan lama yang bebas hak cipta. Terjemah dan penjelasan disusun dengan bantuan AI, perlu dicek kembali. Bila ragu dalam amalan, tanyakan guru.';

class KerangkaKitab extends StatelessWidget {
  const KerangkaKitab({super.key, required this.judul, required this.isi, this.aksi = const [], this.bawah, this.pemuat, this.sudah, this.sub, this.gantiTema = true});
  final String judul;
  final String? sub;
  final bool gantiTema; // tombol Gelap/Terang di kepala
  final List<Widget> aksi;
  final Widget Function(BuildContext, WarnaQuran) isi;
  final Widget? Function(BuildContext, WarnaQuran)? bawah;
  final Future<void> Function()? pemuat;
  final bool Function()? sudah;

  @override
  Widget build(BuildContext context) => KerangkaQuran(gaya: 'belajar', sub: sub, aksiTema: gantiTema ? AturKitab.gantiTema : null, judul: judul, pemuat: pemuat ?? Maktabah.muat, sudah: sudah ?? () => Maktabah.siap, tema: () => AturKitab.tema, dengar: AturKitab.berubah, aksi: aksi, isi: isi, bawah: bawah);
}

class KotakCariKitab extends StatefulWidget {
  const KotakCariKitab({super.key, required this.contoh, required this.w, required this.ubah, this.langsung = false, this.kirim});
  final String contoh;
  final WarnaQuran w;
  final ValueChanged<String> ubah;
  final bool langsung;
  final ValueChanged<String>? kirim;
  @override
  State<KotakCariKitab> createState() => _KotakCariKitabState();
}

class _KotakCariKitabState extends State<KotakCariKitab> {
  final c = TextEditingController();

  @override
  void dispose() {
    c.dispose();
    super.dispose();
  }

  void _ubah(String v) {
    setState(() {});
    widget.ubah(v);
  }

  @override
  Widget build(BuildContext context) => TextField(
        key: const Key('ketik-kitab'),
        controller: c,
        autofocus: widget.langsung,
        textInputAction: TextInputAction.search,
        onChanged: _ubah,
        onSubmitted: widget.kirim,
        style: TextStyle(color: widget.w.tinta),
        decoration: InputDecoration(
          hintText: widget.contoh,
          hintStyle: TextStyle(fontSize: 15.5, color: widget.w.redup),
          prefixIcon: Icon(Icons.search, size: 19, color: widget.w.tinta),
          suffixIcon: c.text.isEmpty
              ? null
              : IconButton(
                  tooltip: 'Hapus',
                  icon: const Icon(Icons.close, size: 18),
                  onPressed: () {
                    c.clear();
                    _ubah('');
                  },
                ),
          filled: true,
          fillColor: widget.w.isi,
          isDense: true,
          contentPadding: const EdgeInsets.symmetric(vertical: 15),
          enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide(color: widget.w.gelap ? widget.w.garis : const Color(0xFFB9CFC4))),
          border: OutlineInputBorder(borderRadius: BorderRadius.circular(16)),
        ),
      );
}

// ---------- sampul ----------
const _sudut = {'aqidah': 9, 'fiqih': 8, 'tajwid': 10, 'ushul': 6, 'hadits': 12, 'tafsir': 16, 'tasawuf': 7, 'lughah': 5, 'sirah': 14, 'adab': 11};

/// Sampul digambar aplikasi, bukan foto cetakan penerbit: satu warna dan satu bintang untuk tiap bidang ilmu.
class SampulKitab extends StatelessWidget {
  const SampulKitab(this.m, {super.key, this.lebar = 96});
  final Kitab m;
  final double lebar;

  @override
  Widget build(BuildContext context) {
    final ar = tanpaHarakat(m.ar), s = lebar / 300, panjang = ar.split(' ').fold(0, (a, k) => math.max(a, k.length));
    final besar = ar.length > 26 || panjang > 11 ? 30.0 : ar.length > 15 || panjang > 8 ? 38.0 : 48.0;
    return ExcludeSemantics(
      child: Opacity(
        opacity: m.status == 'segera' ? .55 : 1,
        child: ClipRRect(
          borderRadius: BorderRadius.horizontal(left: Radius.circular(10 * s + 2), right: Radius.circular(4 * s + 2)),
          child: SizedBox(
            width: lebar,
            height: lebar * 410 / 300,
            child: CustomPaint(
              painter: _HiasSampul(m.warna, _sudut[m.fan] ?? 8),
              child: MediaQuery.withNoTextScaling(
                child: Padding(
                  padding: EdgeInsets.fromLTRB(26 * s, 158 * s, 46 * s, 24 * s),
                  child: Column(children: [
                    Expanded(child: Center(child: Text(ar, textAlign: TextAlign.center, textDirection: TextDirection.rtl, maxLines: 3, overflow: TextOverflow.ellipsis, style: TextStyle(fontFamily: 'LPMQ', fontFamilyFallback: const ['Amiri', 'Naskh'], fontSize: besar * s, height: 1.45, fontWeight: FontWeight.w700, color: Warna.teksEmas)))),
                    Text(m.judul, textAlign: TextAlign.center, maxLines: 2, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 21 * s, height: 1.2, fontWeight: FontWeight.w700, color: Colors.white)),
                    if (lebar > 80 && m.kenal.isNotEmpty) Text(m.kenal, textAlign: TextAlign.center, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 17 * s, height: 1.4, color: Colors.white)),
                    if (lebar > 80) Text(Maktabah.namaPengarang(m.pengarang), textAlign: TextAlign.center, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 16 * s, height: 1.4, color: const Color(0xCCFFFFFF))),
                  ]),
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _HiasSampul extends CustomPainter {
  _HiasSampul(this.warna, this.n);
  final Color warna;
  final int n;

  List<Offset> _titik(int n, double r, [double awal = -math.pi / 2]) => [for (var i = 0; i < n; i++) Offset(139 + r * math.cos(awal + i * 2 * math.pi / n), 92 + r * math.sin(awal + i * 2 * math.pi / n))];

  @override
  void paint(Canvas canvas, Size size) {
    canvas.scale(size.width / 300, size.height / 410);
    const kotak = Rect.fromLTWH(0, 0, 300, 410);
    canvas
      ..drawRect(kotak, Paint()..color = warna)
      ..drawRect(kotak, Paint()..shader = const LinearGradient(colors: [Color(0x1AFFFFFF), Color(0x00FFFFFF), Color(0x29000000)]).createShader(kotak))
      ..drawRect(const Rect.fromLTWH(278, 0, 22, 410), Paint()..color = const Color(0x42000000));
    Paint garis(double t) => Paint()
      ..color = Warna.teksEmas
      ..style = PaintingStyle.stroke
      ..strokeWidth = t;
    canvas
      ..drawRect(const Rect.fromLTWH(12, 12, 254, 386), garis(2.6))
      ..drawRect(const Rect.fromLTWH(18, 18, 242, 374), garis(.9));
    for (final (x, y, sx, sy) in const [(18.0, 18.0, 1.0, 1.0), (260.0, 18.0, -1.0, 1.0), (18.0, 392.0, 1.0, -1.0), (260.0, 392.0, -1.0, -1.0)]) {
      canvas
        ..save()
        ..translate(x, y)
        ..scale(sx, sy)
        ..drawPath(Path()..moveTo(0, 34)..cubicTo(14, 32, 16, 26, 16, 16)..cubicTo(26, 16, 32, 14, 34, 0), garis(1.2))
        ..drawLine(const Offset(5, 5), const Offset(14, 14), garis(1.2))
        ..restore();
    }
    final a = _titik(n * 2, 61), b = _titik(n * 2, 53, -math.pi / 2 + math.pi / (n * 2)), t = _titik(n, 46), l = n < 7 ? 2 : (n * .36).floor();
    canvas
      ..drawPath(Path()..addPolygon([for (var i = 0; i < n * 2; i++) ...[a[i], b[i]]], true), garis(1.1))
      ..drawCircle(const Offset(139, 92), 49, Paint()..color = const Color(0x29000000))
      ..drawCircle(const Offset(139, 92), 49, garis(2.2));
    for (var i = 0; i < n; i++) {
      canvas.drawLine(t[i], t[(i + l) % n], garis(1.7));
    }
    canvas.drawCircle(const Offset(139, 92), 5, Paint()..color = Warna.teksEmas);
  }

  @override
  bool shouldRepaint(_HiasSampul lama) => lama.warna != warna || lama.n != n;
}

const _status = {'bertahap': 'Bertahap', 'teks': 'Teks Arab', 'segera': 'Sedang disusun', 'rujukan': 'Cetakan asli'};

class KartuKitab extends StatelessWidget {
  const KartuKitab(this.m, {super.key, required this.w});
  final Kitab m;
  final WarnaQuran w;

  @override
  Widget build(BuildContext context) => InkWell(
        key: Key('kitab-${m.k}'),
        borderRadius: BorderRadius.circular(12),
        onTap: () => buka(context, LayarInfoKitab(k: m.k)),
        child: SizedBox(
          width: 104,
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            SampulKitab(m, lebar: 104),
            const SizedBox(height: 6),
            Text(m.judul, maxLines: 2, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 13.5, height: 1.25, fontWeight: FontWeight.w600, color: w.tinta)),
            if (m.kenal.isNotEmpty) Text(m.kenal, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 12, height: 1.4, color: w.redup)),
            Text(_status[m.status] ?? Maktabah.namaPengarang(m.pengarang), maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 12, height: 1.4, color: _status[m.status] != null ? w.sorot : w.redup)),
          ]),
        ),
      );
}

class BarisKitab extends StatelessWidget {
  const BarisKitab(this.m, {super.key, required this.w, this.sub, this.ketuk, this.besar = false, this.barisSub = 2});
  final int barisSub; // paling banyak baris keterangan
  final bool besar; // sampul besar dengan ringkasan isi, seperti di rak bidang web
  final Kitab m;
  final WarnaQuran w;
  final String? sub;
  final VoidCallback? ketuk;

  @override
  Widget build(BuildContext context) => InkWell(
        key: Key('baris-${m.k}'),
        onTap: ketuk ?? () => buka(context, LayarInfoKitab(k: m.k)),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
          child: Row(children: [
            SampulKitab(m, lebar: besar ? 72 : 44),
            const SizedBox(width: 12),
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(m.judul, maxLines: 2, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 15, height: 1.3, fontWeight: FontWeight.w600, color: w.tinta)),
                if (m.kenal.isNotEmpty) Text(m.kenal, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 13, height: 1.35, color: w.redup)),
                Text(sub ?? [Maktabah.namaPengarang(m.pengarang), if (_status[m.status] case final s?) s].join(' · '), maxLines: barisSub, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 13, height: 1.35, color: w.redup)),
                if (besar && m.isi.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 3), child: Text(m.isi, maxLines: 2, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 13.5, height: 1.45, color: w.tinta.withValues(alpha: .85)))),
              ]),
            ),
            if (!besar) Icon(Icons.chevron_right, size: 18, color: w.redup),
          ]),
        ),
      );
}

Widget _wadah(WarnaQuran w, List<Widget> anak) => Material(
      color: w.isi,
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16), side: BorderSide(color: w.garis)),
      clipBehavior: Clip.antiAlias,
      child: Column(children: [for (final (i, x) in anak.indexed) ...[if (i > 0) Divider(height: 1, color: w.garis), x]]),
    );
Widget _label(String t, WarnaQuran w, {String ar = '', String sub = '', Color? warna}) => Container(
      margin: EdgeInsets.only(top: 22, bottom: warna == null ? 9 : 12),
      padding: EdgeInsets.only(bottom: warna == null ? 0 : 7),
      decoration: warna == null ? null : BoxDecoration(border: Border(bottom: BorderSide(color: warna.withValues(alpha: .4), width: 2))),
      child: Row(children: [
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(t, style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800, color: w.tinta)),
            if (sub.isNotEmpty) Text(sub, style: TextStyle(fontSize: 13, height: 1.35, color: w.redup)),
          ]),
        ),
        if (ar.isNotEmpty) Flexible(child: Text(ar, textDirection: TextDirection.rtl, style: TextStyle(fontFamily: 'LPMQ', fontFamilyFallback: const ['Amiri', 'Naskh'], fontSize: 25, height: 1.3, color: w.gelap || warna == null ? w.sorot : warna))),
      ]),
    );

// ---------- utama ----------
/// Isi perpustakaan, dipakai di dalam menu Fiqih & Kitab.
class IsiMaktabah extends StatefulWidget {
  const IsiMaktabah({super.key, required this.w});
  final WarnaQuran w;
  @override
  State<IsiMaktabah> createState() => _IsiMaktabahState();
}

class _IsiMaktabahState extends State<IsiMaktabah> {
  static const _urutTab = ['rak', 'semua', 'pengarang'];
  static String _tab = 'rak';
  String q = '', fan = '', jenis = '', status = '', qPg = '';
  bool daftar = false, mencari = false;
  List<({Kitab m, HalamanKitab h, String ar, String tr})>? dalam;

  static const _keadaan = {'siap': 'Siap dibaca', 'bertahap': 'Masih bertahap', 'teks': 'Teks Arab saja', 'segera': 'Sedang disusun', 'rujukan': 'Cetakan asli'};
  bool _cocokStatus(Kitab m, String s) => s.isEmpty || (s == 'siap' ? m.status == 'lengkap' || m.status == 'aplikasi' : m.status == s);

  List<Kitab> _saring({String f = '', String j = '', String s = ''}) => [for (final m in Maktabah.kitab) if ((f.isEmpty || m.fan == f) && (j.isEmpty || m.jenis == j) && _cocokStatus(m, s)) m];

  /// Mencari kalimat di semua kitab yang sudah tersimpan di HP ini.
  Future<void> _cariDalam() async {
    final kunci = q.trim();
    setState(() {
      mencari = true;
      dalam = null;
    });
    final hasil = <({Kitab m, HalamanKitab h, String ar, String tr})>[];
    try {
      final ada = await Maktabah.tersimpan();
      for (final m in Maktabah.kitab) {
        if (!ada.contains(m.k) || !mounted || q.trim() != kunci) continue;
        final hal = await Maktabah.buka(m.k);
        for (final r in await Maktabah.cariBelakang(hal, kunci, maks: 8)) {
          hasil.add((m: m, h: hal[r.i], ar: r.ar, tr: r.tr));
        }
        if (hasil.length >= 60) break;
      }
    } catch (e) {
      debugPrint('cari kitab: $e');
    }
    if (mounted && q.trim() == kunci) {
      setState(() {
        mencari = false;
        dalam = hasil;
      });
    }
  }

  List<Widget> _hasil(WarnaQuran w) {
    final n = normLatin(q), ar = adaArab(q), a = normArab(q.trim());
    bool cocok(String latin, String arab) => (n.isNotEmpty && normLatin(latin).contains(n)) || (ar && normArab(arab).contains(a));
    final kitab = [for (final m in Maktabah.kitab) if (cocok('${m.judul} ${m.kenal} ${m.lengkapLatin} ${Maktabah.namaPengarang(m.pengarang)} ${m.isi} ${Maktabah.bidangDari(m.fan).judul} ${m.jenis}', '${m.ar} ${m.lengkapArab} ${m.kenalArab}')) m];
    final pg = [for (final p in Maktabah.pengarang.values) if (cocok('${p.nama} ${p.asal}', p.ar)) p];
    return [
      if (kitab.isNotEmpty) ...[_label('Kitab', w), _wadah(w, [for (final m in kitab) BarisKitab(m, w: w)])],
      if (pg.isNotEmpty) ...[_label('Pengarang', w), _wadah(w, [for (final p in pg) _pengarang(p, w)])],
      const SizedBox(height: 14),
      if (dalam == null)
        OutlinedButton.icon(key: const Key('cari-dalam'), onPressed: mencari || q.trim().length < 3 ? null : _cariDalam, icon: mencari ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2)) : const Icon(Icons.manage_search, size: 20), label: Text(mencari ? 'Mencari di dalam kitab…' : 'Cari “${q.trim()}” di dalam kitab'))
      else if (dalam!.isEmpty)
        Text('Tidak ditemukan di kitab yang sudah tersimpan di HP ini. Kitab yang belum pernah dibuka belum ikut dicari.', style: TextStyle(height: 1.5, color: w.redup))
      else ...[
        _label('Di dalam kitab', w, sub: 'Dari kitab yang sudah tersimpan di HP ini'),
        _wadah(w, [
          for (final r in dalam!)
            ListTile(
              title: Text('${r.m.judul}, ${r.h.judul}', maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 13.5, fontWeight: FontWeight.w600, color: w.sorot)),
              subtitle: r.ar.isNotEmpty ? Text(r.ar, textDirection: TextDirection.rtl, style: TextStyle(fontFamily: 'LPMQ', fontFamilyFallback: const ['Amiri', 'Naskh'], fontSize: 18, height: 1.7, color: w.tinta)) : Text(r.tr, style: TextStyle(height: 1.45, color: w.tinta)),
              onTap: () => bukaKitab(context, r.m.k, n: r.h.n),
            ),
        ]),
      ],
    ];
  }

  Widget _pengarang(Pengarang p, WarnaQuran w) {
    final n = Maktabah.kitab.where((m) => m.pengarang == p.id).length;
    return ListTile(
      key: Key('pengarang-${p.id}'),
      title: Text(p.nama, style: TextStyle(fontSize: 15, fontWeight: FontWeight.w600, color: w.tinta)),
      subtitle: Text([if (p.wafat.isNotEmpty) 'w. ${p.wafat}', if (p.asal.isNotEmpty) p.asal, '$n kitab'].join(' · '), style: TextStyle(fontSize: 13, color: w.redup)),
      trailing: Icon(Icons.chevron_right, color: w.redup),
      onTap: () => buka(context, LayarPengarang(id: p.id)),
    );
  }

  /// Lemari kayu selebar layar; tiap bidang ilmu satu papan.
  Widget _lemari(WarnaQuran w) => LayoutBuilder(
        builder: (context, k) {
          final penuh = MediaQuery.sizeOf(context).width;
          return SizedBox(
            height: 202,
            child: OverflowBox(
              maxWidth: penuh,
              child: DecoratedBox(
                decoration: BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: w.gelap ? const [Color(0xFF2A2117), Color(0xFF211A12)] : const [Color(0xFFEFE6D3), Color(0xFFE6D8BC)])),
                child: SizedBox(
                  width: penuh,
                  height: 202,
                  child: ListView(scrollDirection: Axis.horizontal, padding: const EdgeInsets.symmetric(horizontal: 14), children: [
                    for (final f in Maktabah.bidang)
                      if (_saring(f: f.id) case final l when l.isNotEmpty)
                        Padding(
                          padding: const EdgeInsets.only(right: 14),
                          child: Column(mainAxisAlignment: MainAxisAlignment.end, children: [
                            Row(crossAxisAlignment: CrossAxisAlignment.end, children: [for (final m in l) _punggung(m)]),
                            Container(
                              height: 9,
                              width: math.max(l.length * 36.0, 56),
                              decoration: const BoxDecoration(gradient: LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0xFF8A5A2B), Color(0xFF6A421C)]), boxShadow: [BoxShadow(color: Color(0x55281400), blurRadius: 5, offset: Offset(0, 4))]),
                            ),
                            SizedBox(height: 33, child: Center(child: Text(f.judul.split(' ').first, textScaler: TextScaler.noScaling, style: TextStyle(fontSize: 11.5, fontWeight: FontWeight.w800, color: w.gelap ? const Color(0xFFE6D3AE) : const Color(0xFF4A2F12))))),
                          ]),
                        ),
                  ]),
                ),
              ),
            ),
          );
        },
      );

  Widget _punggung(Kitab m) {
    final tinggi = RegExp('Matan|Nazham|Risalah').hasMatch(m.jenis) ? 112.0 : RegExp('Syarah|Hasyiyah|Perbandingan').hasMatch(m.jenis) ? 146.0 : 130.0;
    Widget garis() => Column(mainAxisSize: MainAxisSize.min, children: [Container(height: 1, color: const Color(0x99F7D78C)), const SizedBox(height: 2), Container(height: 1, color: const Color(0x99F7D78C))]);
    return Semantics(
      button: true,
      label: m.judul,
      child: InkWell(
        onTap: () => buka(context, LayarInfoKitab(k: m.k)),
        child: Container(
          width: 34,
          height: tinggi,
          margin: const EdgeInsets.symmetric(horizontal: 1),
          foregroundDecoration: const BoxDecoration(borderRadius: BorderRadius.vertical(top: Radius.circular(4)), gradient: LinearGradient(colors: [Color(0x2EFFFFFF), Color(0x00000000), Color(0x00000000), Color(0x3D000000)], stops: [0, .3, .7, 1])),
          decoration: BoxDecoration(color: m.warna, borderRadius: const BorderRadius.vertical(top: Radius.circular(4))),
          child: Column(children: [
            const SizedBox(height: 9),
            const Icon(Icons.brightness_7, size: 9, color: Warna.teksEmas),
            const SizedBox(height: 6),
            garis(),
            Expanded(
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 3),
                child: RotatedBox(
                  quarterTurns: 1,
                  child: Center(child: Text(tanpaHarakat(m.ar), maxLines: 1, overflow: TextOverflow.clip, softWrap: false, textDirection: TextDirection.rtl, textScaler: TextScaler.noScaling, style: const TextStyle(fontFamily: 'LPMQ', fontFamilyFallback: const ['Amiri', 'Naskh'], fontSize: 14, height: 1.2, fontWeight: FontWeight.w700, color: Color(0xFFFBF3DC)))),
                ),
              ),
            ),
            garis(),
            const SizedBox(height: 7),
          ]),
        ),
      ),
    );
  }

  Widget _petak(List<Kitab> l, WarnaQuran w) => LayoutBuilder(
        builder: (context, k) {
          final kolom = math.max(2, (k.maxWidth + 12) ~/ 116), sela = (k.maxWidth - kolom * 104) / math.max(1, kolom - 1);
          return Wrap(spacing: sela - .01, runSpacing: 16, children: [for (final m in l) KartuKitab(m, w: w)]);
        },
      );

  Future<void> _pilihSaring(String judul, List<(String, String)> isi, String nilai, int Function(String) hitung, ValueChanged<String> pilih) => lembar<void>(context, judul, (c, set) => [
        for (final (v, t) in [('', 'Semua'), ...isi])
          if (hitung(v) > 0 || v == nilai)
            ListTile(
              contentPadding: EdgeInsets.zero,
              leading: Icon(v == nilai ? Icons.radio_button_checked : Icons.radio_button_off, color: v == nilai ? WarnaQuran.hijau : null),
              title: Text(t),
              trailing: Text('${hitung(v)}'),
              onTap: () {
                Navigator.pop(c);
                pilih(v);
              },
            ),
      ]);

  List<Widget> _semua(WarnaQuran w) {
    final l = _saring(f: fan, j: jenis, s: status), bidang = [for (final f in Maktabah.bidang) (f.id, f.judul)], jen = ({for (final m in Maktabah.kitab) if (m.jenis.isNotEmpty) m.jenis}.toList()..sort());
    Widget tombol(String t, String nilai, List<(String, String)> isi, VoidCallback f) => ActionChip(
          label: Text('$t: ${nilai.isEmpty ? 'Semua' : isi.firstWhere((x) => x.$1 == nilai).$2}'),
          avatar: const Icon(Icons.expand_more, size: 18),
          backgroundColor: nilai.isEmpty ? null : WarnaQuran.hijau.withValues(alpha: .16),
          onPressed: f,
        );
    final jenisL = [for (final x in jen) (x, x)], statusL = [for (final e in _keadaan.entries) (e.key, e.value)];
    return [
      const SizedBox(height: 10),
      Wrap(spacing: 8, runSpacing: 2, children: [
        tombol('Bidang', fan, bidang, () => _pilihSaring('Bidang ilmu', bidang, fan, (v) => _saring(f: v, j: jenis, s: status).length, (v) => setState(() => fan = v))),
        tombol('Jenis', jenis, jenisL, () => _pilihSaring('Jenis karya', jenisL, jenis, (v) => _saring(f: fan, j: v, s: status).length, (v) => setState(() => jenis = v))),
        tombol('Keadaan', status, statusL, () => _pilihSaring('Keadaan', statusL, status, (v) => _saring(f: fan, j: jenis, s: v).length, (v) => setState(() => status = v))),
      ]),
      Row(children: [
        Expanded(child: Text('${l.length} kitab', style: TextStyle(color: w.redup))),
        if (fan.isNotEmpty || jenis.isNotEmpty || status.isNotEmpty) TextButton(onPressed: () => setState(() => fan = jenis = status = ''), child: const Text('Hapus saringan')),
        IconButton(tooltip: daftar ? 'Tampilan sampul' : 'Tampilan daftar', onPressed: () => setState(() => daftar = !daftar), icon: Icon(daftar ? Icons.grid_view : Icons.view_list, color: w.redup)),
      ]),
      if (l.isEmpty) Text('Belum ada kitab dengan saringan ini. Hapus salah satu saringan.', style: TextStyle(color: w.redup)),
      for (final f in Maktabah.bidang)
        if ([for (final m in l) if (m.fan == f.id) m] case final k when k.isNotEmpty) ...[
          _label(f.judul, w, ar: f.ar, sub: '${k.length} kitab', warna: k.first.warna),
          daftar ? _wadah(w, [for (final m in k) BarisKitab(m, w: w)]) : _petak(k, w),
        ],
    ];
  }

  @override
  Widget build(BuildContext context) {
    final w = widget.w, akhir = [for (final x in AturKitab.riwayat) if (Maktabah.cari(x.k) != null) x].take(3).toList(), n = normLatin(qPg);
    final pg = Maktabah.pengarang.values.where((p) => n.isEmpty || normLatin('${p.nama} ${p.asal}').contains(n)).toList();
    int jml(Pengarang p) => Maktabah.kitab.where((m) => m.pengarang == p.id).length;
    pg.sort((a, b) => jml(b) != jml(a) ? jml(b) - jml(a) : a.nama.compareTo(b.nama));
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      Row(children: [
        Expanded(child: Text('${Maktabah.kitab.length} kitab dari ${{for (final m in Maktabah.kitab) m.pengarang}.length} pengarang', style: TextStyle(fontSize: 14, color: w.redup))),
        Text('مَكْتَبَةُ الْمَعُوْنَةِ', textDirection: TextDirection.rtl, textScaler: TextScaler.noScaling, style: TextStyle(fontFamily: 'LPMQ', fontFamilyFallback: const ['Amiri', 'Naskh'], fontSize: 23, height: 1.5, color: w.tautan)),
      ]),
      const SizedBox(height: 8),
      KotakCariKitab(
        contoh: 'Judul, pengarang, atau kalimat di kitab',
        w: w,
        ubah: (v) => setState(() {
          q = v;
          dalam = null;
          mencari = false;
        }),
        kirim: (v) => v.trim().length > 2 ? _cariDalam() : null,
      ),
      if (q.trim().length >= 2)
        ..._hasil(w)
      else ...[
        if (akhir.isNotEmpty) ...[
          _label('Lanjutkan membaca', w),
          _wadah(w, [for (final x in akhir) BarisKitab(Maktabah.cari(x.k)!, w: w, sub: x.j, ketuk: () => bukaKitab(context, x.k, n: x.n))]),
        ],
        const SizedBox(height: 14),
        SegmentedButton<String>(
          showSelectedIcon: false,
          segments: const [ButtonSegment(value: 'rak', label: Text('Rak bidang')), ButtonSegment(value: 'semua', label: Text('Semua kitab')), ButtonSegment(value: 'pengarang', label: Text('Pengarang'))],
          selected: {_tab},
          onSelectionChanged: (v) => setState(() => _tab = v.first),
        ),
        GeserTab(ke: _urutTab.indexOf(_tab), banyak: 3, pindah: (i) => setState(() => _tab = _urutTab[i]), child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        if (_tab == 'rak') ...[
          const SizedBox(height: 10),
          _lemari(w),
          Padding(padding: const EdgeInsets.fromLTRB(2, 9, 2, 0), child: Text('Ketuk punggung kitab untuk membukanya. Geser untuk melihat rak berikutnya.', style: TextStyle(fontSize: 13, height: 1.4, color: w.redup))),
          for (final f in Maktabah.bidang)
            if (_saring(f: f.id) case final l when l.isNotEmpty) ...[
              _label(f.judul, w, ar: f.ar, sub: f.ket, warna: l.first.warna),
              if (l.length > 2)
                SizedBox(
                  height: 150 + MediaQuery.textScalerOf(context).scale(52),
                  child: ListView.separated(scrollDirection: Axis.horizontal, physics: const FisikaPas(116), itemCount: l.length, separatorBuilder: (_, __) => const SizedBox(width: 12), itemBuilder: (_, i) => KartuKitab(l[i], w: w)),
                )
              else
                for (final m in l) Padding(padding: const EdgeInsets.only(bottom: 10), child: _wadah(w, [BarisKitab(m, w: w, besar: true)])),
            ],
        ] else if (_tab == 'semua')
          ..._semua(w)
        else ...[
          const SizedBox(height: 12),
          KotakCariKitab(key: const Key('cari-pengarang'), contoh: 'Cari nama pengarang', w: w, ubah: (v) => setState(() => qPg = v)),
          _label('${pg.length} pengarang', w),
          if (pg.isEmpty) Text('Nama itu belum ada. Coba sebagian namanya saja.', style: TextStyle(color: w.redup)) else _wadah(w, [for (final p in pg) _pengarang(p, w)]),
        ],
        ])),
      ],
      if (bolehKelolaKitab()) ...[
        const SizedBox(height: 18),
        _wadah(w, [
          ListTile(
            key: const Key('koreksi-kitab'),
            leading: Icon(Icons.flag_outlined, color: w.sorot),
            title: Text('Laporan salah ketik', style: TextStyle(fontWeight: FontWeight.w600, color: w.tinta)),
            subtitle: Text('Kiriman pembaca dari tombol bendera di halaman kitab', style: TextStyle(color: w.redup)),
            trailing: Icon(Icons.chevron_right, color: w.redup),
            onTap: () => buka(context, const LayarKoreksiKitab()),
          ),
        ]),
      ],
      Padding(padding: const EdgeInsets.fromLTRB(4, 18, 4, 0), child: Text(catatanKitab, style: TextStyle(fontSize: 12.5, height: 1.5, color: w.redup))),
    ]);
  }
}

bool bolehKelolaKitab() => Data.aktif?.wali == false && Data.aktif!.peran.any(const ['server', 'admin', 'mudir', 'wadir_tahfidz', 'wadir_kurikulum'].contains);

class LayarMaktabah extends StatelessWidget {
  const LayarMaktabah({super.key});
  @override
  Widget build(BuildContext context) => KerangkaKitab(
        judul: 'Kitab',
        sub: 'Maktabah pondok',
        isi: (context, w) => ListView(padding: EdgeInsets.fromLTRB(12, 16, 12, 28 + MediaQuery.paddingOf(context).bottom), children: [IsiMaktabah(w: w)]),
      );
}

// ---------- info kitab ----------
class LayarInfoKitab extends StatelessWidget {
  const LayarInfoKitab({super.key, required this.k});
  final String k;

  (String, VoidCallback)? _tuju(BuildContext context, String t) => switch (t) {
        'dzikir' => ('Dzikir & Doa', () => buka(context, const LayarDzikir())),
        'quran' => ("Al-Qur'an", () => buka(context, const LayarQuran())),
        'tafsir' => ('Terjemah & Tafsir', () => buka(context, const LayarTafsirAyat())),
        _ => switch (Maktabah.cari(t)) { final m? => (m.judul, () => buka(context, LayarInfoKitab(k: t))), _ => null },
      };

  @override
  Widget build(BuildContext context) => KerangkaKitab(
        judul: 'Info kitab',
        isi: (context, w) {
          final m = Maktabah.cari(k);
          if (m == null) return const Center(child: Keadaan('Kitab tidak ditemukan.', ikon: Icons.menu_book_outlined));
          final p = Maktabah.pengarang[m.pengarang], f = Maktabah.bidangDari(m.fan), simpanan = AturKitab.simpanan.contains(k), pernah = AturKitab.riwayat.any((x) => x.k == k), belajar = m.src == 'paket' || m.src == 'arbain';
          final lain = [for (final x in Maktabah.kitab) if (x.k != k && (x.fan == m.fan || x.pengarang == m.pengarang)) x].take(8).toList();
          final info = [
            ('Judul lengkap', m.lengkapLatin), ('Dikenal sebagai', m.kenal), ('Pengarang', p?.nama ?? ''), ('Wafat', p?.wafat ?? ''), ('Asal', p?.asal ?? ''), ('Bidang ilmu', f.judul), ('Mazhab', m.mazhab), ('Jenis karya', m.jenis), ('Hubungan karya', m.hubungan),
            ('Halaman', m.cetakan), ('Isi', m.isi), ('Sumber teks', m.sumber),
            ('Hak distribusi', m.k == 'tafsirkemenag' ? 'Data resmi Kementerian Agama RI' : 'Karya ulama klasik, bebas hak cipta${m.src == 'teks' && m.status != 'lengkap' ? '' : '. Terjemah & penjelasan disusun dengan bantuan AI.'}'),
          ];
          final kait = [for (final (t, ket) in m.tautan) if (_tuju(context, t) case (final j, final fn)) (j, ket, fn)];
          return ListView(padding: EdgeInsets.fromLTRB(16, 10, 16, 28 + MediaQuery.paddingOf(context).bottom), children: [
            Center(child: SampulKitab(m, lebar: 168)),
            const SizedBox(height: 16),
            Text(m.judul, textAlign: TextAlign.center, style: TextStyle(fontSize: 22, height: 1.25, fontWeight: FontWeight.w700, color: w.tinta)),
            if (m.kenal.isNotEmpty) Text(m.kenal, key: const Key('kenal-kitab'), textAlign: TextAlign.center, style: TextStyle(fontSize: 14.5, height: 1.5, color: w.redup)),
            Text(m.lengkapArab.isNotEmpty ? m.lengkapArab : m.ar, textAlign: TextAlign.center, textDirection: TextDirection.rtl, style: TextStyle(fontFamily: 'LPMQ', fontFamilyFallback: const ['Amiri', 'Naskh'], fontSize: 20, height: 1.8, color: w.sorot)),
            if (p != null) TextButton(onPressed: () => buka(context, LayarPengarang(id: p.id)), child: Text(p.nama, textAlign: TextAlign.center)),
            Text([f.judul, if (m.n > 0) '${m.k == 'arbain' ? 42 : m.n} ${m.satuan}', if (_status[m.status] case final s?) s].join(' · '), textAlign: TextAlign.center, style: TextStyle(color: w.redup)),
            const SizedBox(height: 14),
            if (m.bisaDibaca)
              FilledButton.icon(key: const Key('baca-kitab'), style: FilledButton.styleFrom(minimumSize: const Size(0, 50)), onPressed: () => bukaKitab(context, k), icon: const Icon(Icons.menu_book_outlined, size: 20), label: Text(pernah ? 'Lanjutkan membaca' : 'Baca kitab'))
            else if (m.src == 'layar')
              FilledButton.icon(onPressed: () => buka(context, const LayarTafsirAyat()), icon: const Icon(Icons.menu_book_outlined, size: 20), label: Text('Buka ${m.judul}'))
            else
              Text('Kitab ini sedang disusun. Bagian yang selesai langsung muncul di sini.', textAlign: TextAlign.center, style: TextStyle(height: 1.5, color: w.redup)),
            const SizedBox(height: 8),
            Row(children: [
              Expanded(
                child: OutlinedButton.icon(
                  key: const Key('simpan-kitab'),
                  onPressed: () {
                    AturKitab.gantiSimpan(k);
                    pesan(context, simpanan ? 'Dihapus dari simpanan' : 'Kitab disimpan');
                  },
                  icon: Icon(simpanan ? Icons.bookmark : Icons.bookmark_outline, size: 20),
                  label: Text(simpanan ? 'Disimpan' : 'Simpan'),
                ),
              ),
              if (m.bisaDibaca && belajar) ...[
                const SizedBox(width: 10),
                Expanded(child: OutlinedButton.icon(key: const Key('belajar-kitab'), onPressed: () => buka(context, LayarBelajarKitab(k: k)), icon: const Icon(Icons.track_changes, size: 20), label: Text(AturKitab.targetBelajar(k) > 0 ? 'Target & kuis' : 'Belajar', maxLines: 1))),
              ],
            ]),
            if (m.bisaDibaca)
              Padding(
                padding: const EdgeInsets.only(top: 10),
                child: Text('Diunduh sekali saat dibuka (${m.byte >= 1 << 20 ? '${(m.byte / (1 << 20)).toStringAsFixed(1).replaceAll('.', ',')} MB' : '${(m.byte / 1024).ceil()} KB'}), sesudah itu bisa dibaca tanpa internet.', textAlign: TextAlign.center, style: TextStyle(fontSize: 12.5, height: 1.45, color: w.redup)),
              ),
            if (m.src == 'teks')
              Padding(padding: const EdgeInsets.only(top: 8), child: Text('Teks Arabnya lengkap, bisa dicari, distabilo, dan diberi catatan.${m.status == 'lengkap' ? ' Harakat dan terjemahnya dibuat dengan bantuan AI, bisa keliru.' : m.terjemah.isNotEmpty ? ' Terjemahnya dipasang bertahap: ${m.terjemah}.' : ''}', textAlign: TextAlign.center, style: TextStyle(fontSize: 13, height: 1.5, color: w.redup))),
            if (p != null && p.bio.isNotEmpty) ...[_label('Tentang pengarang', w), Text(p.bio, style: TextStyle(fontSize: 15, height: 1.6, color: w.tinta))],
            _label('Informasi', w),
            for (final (a, b) in info)
              if (b.isNotEmpty)
                Padding(
                  padding: const EdgeInsets.symmetric(vertical: 6, horizontal: 4),
                  child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [SizedBox(width: 118, child: Text(a, style: TextStyle(fontSize: 13.5, color: w.redup))), Expanded(child: Text(b, style: TextStyle(fontSize: 14.5, height: 1.45, color: w.tinta)))]),
                ),
            if (kait.isNotEmpty) ...[
              _label('Terhubung dengan', w),
              _wadah(w, [for (final (j, ket, fn) in kait) ListTile(title: Text(j, style: TextStyle(fontWeight: FontWeight.w600, color: w.tinta)), subtitle: ket.isEmpty ? null : Text(ket, style: TextStyle(color: w.redup)), trailing: Icon(Icons.chevron_right, color: w.redup), onTap: fn)]),
            ],
            Terkait(id: 'kitab:$k', maks: 6),
            if (lain.isNotEmpty) ...[
              _label('Kitab lain di bidang ${f.judul}', w),
              SizedBox(height: 150 + MediaQuery.textScalerOf(context).scale(52), child: ListView.separated(scrollDirection: Axis.horizontal, physics: const FisikaPas(116), itemCount: lain.length, separatorBuilder: (_, __) => const SizedBox(width: 12), itemBuilder: (_, i) => KartuKitab(lain[i], w: w))),
            ],
          ]);
        },
      );
}

class LayarPengarang extends StatelessWidget {
  const LayarPengarang({super.key, required this.id});
  final String id;

  @override
  Widget build(BuildContext context) => KerangkaKitab(
        judul: 'Pengarang',
        isi: (context, w) {
          final p = Maktabah.pengarang[id];
          if (p == null) return const SizedBox.shrink();
          final l = [for (final m in Maktabah.kitab) if (m.pengarang == id) m];
          return ListView(padding: EdgeInsets.fromLTRB(16, 10, 16, 28 + MediaQuery.paddingOf(context).bottom), children: [
            Text(p.ar, textAlign: TextAlign.center, textDirection: TextDirection.rtl, style: TextStyle(fontFamily: 'LPMQ', fontFamilyFallback: const ['Amiri', 'Naskh'], fontSize: 25, height: 1.8, color: w.sorot)),
            Text(p.nama, textAlign: TextAlign.center, style: TextStyle(fontSize: 21, height: 1.3, fontWeight: FontWeight.w700, color: w.tinta)),
            Text([if (p.wafat.isNotEmpty) 'Wafat ${p.wafat}', if (p.asal.isNotEmpty) p.asal].join(' · '), textAlign: TextAlign.center, style: TextStyle(height: 1.6, color: w.redup)),
            const SizedBox(height: 14),
            Text(p.bio, style: TextStyle(fontSize: 15, height: 1.6, color: w.tinta)),
            _label('Kitab (${l.length})', w),
            if (l.isNotEmpty) _wadah(w, [for (final m in l) BarisKitab(m, w: w, sub: m.isi)]),
          ]);
        },
      );
}

// ---------- laporan salah ketik ----------
class LayarKoreksiKitab extends StatelessWidget {
  const LayarKoreksiKitab({super.key});

  static String _waktu(num ms) {
    final m = (DateTime.now().millisecondsSinceEpoch - ms) ~/ 60000;
    return m < 1 ? 'baru saja' : m < 60 ? '$m menit lalu' : m < 1440 ? '${m ~/ 60} jam lalu' : '${m ~/ 1440} hari lalu';
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Laporan salah ketik',
        kol: const ['koreksiKitab'],
        isi: (context) {
          final l = <Dok>[...Toko.i.semua('koreksiKitab')]..sort((a, b) => (b['ts'] as num).compareTo(a['ts'] as num));
          return [
            const Catatan('Dikirim pembaca dari tombol bendera di halaman kitab. Cek di cetakan asli, perbaiki teksnya, lalu tandai selesai.'),
            if (l.isEmpty) const Keadaan('Belum ada laporan salah ketik.', ikon: Icons.flag_outlined),
            for (final d in l)
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                    Text('${d['judul']}', style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w700)),
                    Text('hlm ${d['hal']} · ${_waktu(d['ts'] as num)}', style: const TextStyle(fontSize: 13)),
                    if ((d['kata'] as List?)?.isNotEmpty ?? false) Text((d['kata'] as List).join(' '), textDirection: TextDirection.rtl, style: const TextStyle(fontFamily: 'LPMQ', fontFamilyFallback: const ['Amiri', 'Naskh'], fontSize: 22, height: 1.8)),
                    if ('${d['teks'] ?? ''}'.isNotEmpty) Padding(padding: const EdgeInsets.symmetric(vertical: 6), child: Text('${d['teks']}', style: const TextStyle(height: 1.5))),
                    Text('Pelapor: ${d['nama'] ?? d['oleh']}', style: const TextStyle(fontSize: 13)),
                    const SizedBox(height: 8),
                    Row(children: [
                      Expanded(child: OutlinedButton(onPressed: () => bukaKitab(context, '${d['k']}', n: (d['n'] as num).toInt()), child: const Text('Buka halaman'))),
                      const SizedBox(width: 10),
                      Expanded(
                        child: FilledButton(
                          onPressed: () async {
                            if (await tanya(context, 'Tandai selesai?', 'Laporan ini dihapus dari daftar.', 'Selesai') && context.mounted) await simpan(context, () => Simpan.buang('koreksiKitab', '${d['id']}'), 'Ditandai selesai');
                          },
                          child: const Text('Selesai'),
                        ),
                      ),
                    ]),
                  ]),
                ),
              ),
          ];
        },
      );
}
