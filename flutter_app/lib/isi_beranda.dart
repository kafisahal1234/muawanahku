// Menu, Tugas hari ini, Laporan, bilah tugas, dan tab bawah Beranda (rancangan HP).
import 'dart:math' show max;

import 'package:flutter_svg/flutter_svg.dart';

import 'beranda.dart';
import 'data_web.dart';
import 'ikon.dart' show LukisGaris;
import 'gerak_tampil.dart';
import 'material.dart';
import 'menu.dart';
import 'tema.dart';
import 'teks_utuh.dart';

Widget ikonGarisSvg(String n, double ukuran, Color warna) => SizedBox.square(dimension: ukuran, child: CustomPaint(painter: LukisGaris(n, warna)));

/// Pita pemisah antarbagian.
const pemisahBagian = PemisahBagian();

class PemisahBagian extends StatelessWidget {
  const PemisahBagian({super.key});
  @override
  Widget build(BuildContext context) => ColoredBox(
        color: Nuansa.tamu(context) ? WarnaTamu.muda : (Tema.gelap ? const Color(0xFF060C09) : const Color(0xFFE2EBE6)),
        child: const SizedBox(height: 8, width: double.infinity),
      );
}

const gayaJudulBagian = TextStyle(fontSize: 17, height: 1.4, fontWeight: FontWeight.w700, letterSpacing: -.17, color: Warna.tinta);

TextStyle judulBagian(BuildContext context) => Nuansa.tamu(context) ? gayaJudulBagian.copyWith(color: WarnaTamu.tinta) : gayaJudulBagian;

/// Tablet dan layar lebar: 15 menu + Lainnya dalam dua baris, sama dengan web di PC. HP: 7 + Lainnya.
bool layarLebar(BuildContext context) => MediaQuery.sizeOf(context).width >= 600;
int maksMenu(BuildContext context, int jumlah) => layarLebar(context) ? (jumlah <= 16 ? jumlah : 15) : (jumlah <= 8 ? jumlah : 7);

/// Satu ikon menu dengan namanya. [melayang]: di atas latar gelap folder "Lainnya".
class UbinMenu extends StatelessWidget {
  const UbinMenu(this.m, {super.key, required this.n, required this.tamu, required this.ketuk, this.melayang = false});
  final Menu m;
  final int n;
  final bool tamu, melayang;
  final VoidCallback ketuk;

  @override
  Widget build(BuildContext context) {
    final kotak = !tamu || melayang;
    return Semantics(
      button: true,
      label: n > 0 ? '${m.label}, $n perlu dikerjakan' : m.label,
      excludeSemantics: true,
      onTap: ketuk,
      child: InkWell(
        borderRadius: BorderRadius.circular(18),
        onTap: ketuk,
        child: Column(children: [
          Stack(clipBehavior: Clip.none, children: [
            // tamu: ikon besar tanpa kotak warna, sama dengan web
            Container(
              width: kotak ? 56 : 52,
              height: kotak ? 56 : 50,
              alignment: Alignment.center,
              decoration: !kotak ? null : BoxDecoration(color: Tema.gelap ? Color.lerp(Color(warnaMuda[m.warna]!), Colors.black, .18) : Color(warnaMuda[m.warna]!), borderRadius: BorderRadius.circular(18)),
              child: SvgPicture.string(ikonSvg['${m.ikon}:${m.warna}']!, width: kotak ? 34 : 44, height: kotak ? 34 : 44),
            ),
            if (n > 0)
              Positioned(
                top: -6,
                right: -8,
                child: Container(
                  key: Key('angka-${m.label}'),
                  constraints: const BoxConstraints(minWidth: 22, minHeight: 22),
                  padding: const EdgeInsets.symmetric(horizontal: 5),
                  alignment: Alignment.center,
                  decoration: BoxDecoration(color: WarnaDasar.merah, borderRadius: BorderRadius.circular(11), border: Border.all(color: Warna.kartu, width: 2)),
                  child: Text(n > 99 ? '99+' : '$n', textScaler: TextScaler.noScaling, style: const TextStyle(fontSize: 11, height: 1, fontWeight: FontWeight.w700, color: Colors.white)),
                ),
              ),
          ]),
          SizedBox(height: tamu ? 4 : 6),
          TeksUtuh(m.label,
              gaya: TextStyle(fontSize: tamu ? 12.5 : 13, height: 1.2, fontWeight: FontWeight.w600, letterSpacing: tamu ? -.25 : -.156, color: melayang ? Colors.white : tamu ? WarnaTamu.tinta : const Wt(0xFF0E1A13))),
        ]),
      ),
    );
  }
}

class BagianMenu extends StatelessWidget {
  const BagianMenu({super.key, required this.tampil, required this.angka, required this.ketuk, this.atur});
  final List<Menu> tampil;
  final int Function(Menu) angka;
  final void Function(Menu) ketuk;
  final VoidCallback? atur;

  @override
  Widget build(BuildContext context) {
    final tamu = Nuansa.tamu(context), aksen = tamu ? WarnaTamu.teks : Warna.hijau, sisi = tamu ? 16.0 : 12.0;
    return Padding(
        padding: EdgeInsets.fromLTRB(sisi, tamu && layarLebar(context) ? 14 : 4, sisi, 14),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Padding(
            padding: const EdgeInsets.only(left: 4),
            child: Row(children: [
              Expanded(child: Text('Menu', style: judulBagian(context))),
              if (atur != null)
                TextButton.icon(
                  key: const Key('atur'),
                  onPressed: atur,
                  style: TextButton.styleFrom(padding: const EdgeInsets.only(left: 8, right: 4), minimumSize: const Size(48, 44), tapTargetSize: MaterialTapTargetSize.shrinkWrap),
                  icon: ikonGarisSvg('sliders', 15, aksen),
                  label: Text('Atur', style: TextStyle(fontSize: tamu ? 14 : 13.5, fontWeight: FontWeight.w700, letterSpacing: 0, color: aksen)),
                )
              else
                const SizedBox(height: 44),
            ]),
          ),
          SizedBox(height: tamu ? 5 : 2),
          LayoutBuilder(builder: (context, batas) {
            // huruf sangat besar: 3 kolom agar label tidak terpotong
            final n = tampil.length, kolom = MediaQuery.textScalerOf(context).scale(13) > 18 ? 3 : !layarLebar(context) ? 4 : n <= 8 ? max(n, 4) : (n / 2).ceil();
            return Wrap(runSpacing: tamu ? 18 : 16, children: [for (final m in tampil) SizedBox(width: batas.maxWidth / kolom, child: UbinMenu(m, n: angka(m), tamu: tamu, ketuk: () => ketuk(m)))]);
          }),
        ]),
      );
  }
}

int menitJam(String j) {
  final m = RegExp(r'(\d{1,2})[.:](\d{2})').firstMatch(j);
  return m == null ? 9999 : int.parse(m[1]!) * 60 + int.parse(m[2]!);
}

bool berjam(Tugas t) => menitJam(t.jam) < 24 * 60;

/// Tugas wajib berjam paling awal yang belum selesai (untuk bilah tugas).
Tugas? tugasBerikut(List<Tugas> l) {
  Tugas? hasil;
  for (final t in l) {
    if (t.ok || t.info || !berjam(t)) continue;
    if (hasil == null || menitJam(t.jam) < menitJam(hasil.jam)) hasil = t;
  }
  return hasil;
}

/// Tempat "Tugas hari ini" selama dibaca, setinggi tugas yang terakhir tampil, supaya kartu di bawahnya tidak terdorong.
class BayanganTugas extends StatelessWidget {
  const BayanganTugas({super.key, required this.banyak});
  final int banyak; // jumlah tugas terakhir di HP ini; yang tampil paling banyak 4
  int get baris => banyak > 4 ? 4 : banyak;

  @override
  Widget build(BuildContext context) {
    final s = MediaQuery.textScalerOf(context);
    Widget balok(double l, double t) => Container(width: l, height: t, decoration: BoxDecoration(color: Warna.garisTipis, borderRadius: BorderRadius.circular(t / 2)));
    return Semantics(
      label: 'Memuat tugas hari ini',
      child: Padding(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 4),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          SizedBox(height: s.scale(17) * 1.4, child: Align(alignment: Alignment.centerLeft, child: balok(130, 14))),
          const SizedBox(height: 10),
          balok(double.infinity, 5),
          const SizedBox(height: 6),
          for (var i = 0; i < baris; i++)
            SizedBox(
              height: max(56, s.scale(15) * 1.3 + s.scale(12.5) * 1.4 + 17),
              child: Row(children: [
                SizedBox(width: s.scale(48) - 1, child: Align(alignment: const Alignment(-.3, 0), child: balok(34, 12))),
                Container(width: 22, height: 22, decoration: const BoxDecoration(color: Warna.garisTipis, shape: BoxShape.circle)),
                const SizedBox(width: 14),
                Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [balok(const [150.0, 178.0, 128.0, 160.0][i % 4], 12), const SizedBox(height: 9), balok(const [96.0, 120.0, 84.0, 108.0][i % 4], 10)]),
              ]),
            ),
          if (banyak > 4) const SizedBox(height: 44),
        ]),
      ),
    );
  }
}

class BagianTugas extends StatelessWidget {
  const BagianTugas({super.key, required this.tugas, required this.kini, required this.semua, required this.lihat, required this.ketuk, this.keadaan});
  final List<Tugas> tugas;
  final DateTime kini;
  final bool semua;
  final VoidCallback lihat;
  final void Function(Tugas) ketuk;
  final VoidCallback? keadaan;

  @override
  Widget build(BuildContext context) {
    final wajib = [for (final t in tugas) if (!t.info) t];
    final n = wajib.where((t) => t.ok).length;
    final beres = wajib.isNotEmpty && n == wajib.length;
    final kiniMenit = kini.hour * 60 + kini.minute;
    final sekarang = tugasBerikut(tugas);
    final ringkas = [...tugas.where((t) => !t.ok), ...tugas.where((t) => t.ok)].take(4).toList();
    final jam = semua ? tugas.where(berjam).toList() : ringkas.where(berjam).toList();
    final tanpaJam = semua ? tugas.where((t) => !berjam(t)).toList() : ringkas.where((t) => !berjam(t)).toList();
    // tidak ada tugas berjam: kolom jam dihilangkan supaya baris tidak menjorok
    final lebarJam = jam.isEmpty ? 0.0 : MediaQuery.textScalerOf(context).scale(48);

    Widget baris(Tugas t, {bool sambungAtas = false, bool sambungBawah = false}) {
      final lewat = !t.ok && !t.info && menitJam(t.jam) <= kiniMenit;
      final kiniIni = identical(t, sekarang);
      final Widget tanda = Container(
        width: 22,
        height: 22,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          shape: BoxShape.circle,
          color: t.ok ? WarnaDasar.selesai : (kiniIni || t.info ? const Wl(0xFFFFF4DA) : Warna.kartu),
          border: t.ok ? null : Border.all(color: kiniIni || t.info ? Warna.emas : (lewat ? Warna.lewat : Warna.rel), width: 2),
        ),
        child: t.ok
            ? const Icon(Icons.check, size: 15, color: Colors.white)
            : t.info
                ? const Icon(Icons.star, size: 13, color: Wt(0xFF8F5F00))
                : kiniIni
                    ? const Icon(Icons.circle, size: 9, color: Wt(0xFF8F5F00))
                    : null,
      );
      Widget rel(bool ada) => Expanded(child: Center(child: SizedBox(width: 2, child: ada ? const ColoredBox(color: Warna.rel, child: SizedBox.expand()) : null)));
      return Semantics(
        button: true,
        child: InkWell(
          onTap: () => ketuk(t),
          child: ConstrainedBox(
            constraints: const BoxConstraints(minHeight: 56),
            child: IntrinsicHeight(
              child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                SizedBox(
                  width: lebarJam,
                  child: berjam(t)
                      ? Center(
                          child: Container(
                            padding: const EdgeInsets.symmetric(horizontal: 4, vertical: 3),
                            decoration: lewat ? BoxDecoration(color: Warna.lewatDasar, borderRadius: BorderRadius.circular(8)) : null,
                            child: Text(t.jam, softWrap: false, style: TextStyle(fontSize: 13, fontWeight: FontWeight.w700, color: lewat ? Warna.lewat : Warna.redup, fontFeatures: const [FontFeature.tabularFigures()])),
                          ),
                        )
                      : null,
                ),
                SizedBox(width: jam.isEmpty ? 4 : 3),
                SizedBox(width: 22, child: Column(children: [rel(sambungAtas), tanda, rel(sambungBawah)])),
                SizedBox(width: jam.isEmpty ? 9 : 13),
                Expanded(
                  child: Padding(
                    padding: const EdgeInsets.symmetric(vertical: 8),
                    child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text(t.t, style: TextStyle(fontSize: 15, height: 1.3, letterSpacing: 0, fontWeight: FontWeight.w600, color: t.ok ? Warna.redup : Warna.tinta)),
                      const SizedBox(height: 1),
                      Text(t.s, style: const TextStyle(fontSize: 12.5, height: 1.4, color: Warna.redup)),
                    ]),
                  ),
                ),
                const Icon(Icons.chevron_right, size: 20, color: Warna.redup),
              ]),
            ),
          ),
        ),
      );
    }

    return Padding(
      key: const Key('tugas'),
      padding: const EdgeInsets.fromLTRB(12, 16, 16, 4),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Padding(padding: const EdgeInsets.only(left: 4), child: Wrap(alignment: WrapAlignment.spaceBetween, crossAxisAlignment: WrapCrossAlignment.center, spacing: 10, children: [
          Text(beres ? 'Tugas hari ini beres' : 'Tugas hari ini', style: gayaJudulBagian),
          Text('$n dari ${wajib.length} selesai', style: const TextStyle(fontSize: 13, height: 1.4, fontWeight: FontWeight.w600, color: Warna.redup)),
        ])),
        const SizedBox(height: 10),
        ExcludeSemantics(
          child: Padding(padding: const EdgeInsets.only(left: 4), child: Row(children: [
            for (var i = 0; i < wajib.length; i++)
              Expanded(
                child: AnimatedContainer(
                  duration: gerak(context, 300),
                  height: 5,
                  margin: EdgeInsets.only(left: i == 0 ? 0 : 4),
                  decoration: BoxDecoration(color: i < n ? WarnaDasar.selesai : Warna.garisTipis, borderRadius: BorderRadius.circular(3)),
                ),
              ),
          ])),
        ),
        const SizedBox(height: 6),
        Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            for (var i = 0; i < jam.length; i++) baris(jam[i], sambungAtas: i > 0, sambungBawah: i < jam.length - 1),
            if (tanpaJam.isNotEmpty && jam.isNotEmpty) const Divider(height: 9, color: Warna.garisTipis),
            for (final t in tanpaJam) baris(t),
        ]),
        if (tugas.length > 4)
          TextButton(
            key: const Key('tugas-semua'),
            onPressed: lihat,
            style: TextButton.styleFrom(minimumSize: const Size.fromHeight(44), tapTargetSize: MaterialTapTargetSize.shrinkWrap),
            child: Row(mainAxisSize: MainAxisSize.min, children: [
              Text(semua ? 'Ringkas' : 'Lihat semua (${tugas.length})', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: Warna.hijau)),
              Icon(semua ? Icons.expand_less : Icons.expand_more, size: 20, color: Warna.hijau),
            ]),
          ),
        if (keadaan != null) ...[
          const Divider(height: 1, indent: 4, color: Warna.garisTipis),
          InkWell(
            onTap: keadaan,
            child: Container(
              padding: const EdgeInsets.only(left: 4),
              constraints: const BoxConstraints(minHeight: 46),
              child: const Row(children: [
                Expanded(child: Text('Keadaan pondok hari ini', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: Warna.hijau))),
                Icon(Icons.chevron_right, size: 20, color: Warna.hijau),
              ]),
            ),
          ),
        ],
      ]),
    );
  }
}

/// Pintu pimpinan ke keadaan pondok saat tidak ada tugas (bila ada, pintunya di dalam kartu tugas).
class BarisKeadaan extends StatelessWidget {
  const BarisKeadaan({super.key, required this.buka});
  final VoidCallback buka;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.symmetric(horizontal: 12),
        child: Material(
          color: Warna.kartu,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16), side: const BorderSide(color: Warna.garisTipis)),
          child: InkWell(
            borderRadius: BorderRadius.circular(16),
            onTap: buka,
            child: const Padding(
              padding: EdgeInsets.symmetric(horizontal: 16, vertical: 14),
              child: Row(children: [
                Expanded(child: Text('Keadaan pondok hari ini', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: Warna.hijau))),
                Icon(Icons.chevron_right, size: 20, color: Warna.hijau),
              ]),
            ),
          ),
        ),
      );
}

class KartuLaporan extends StatelessWidget {
  const KartuLaporan({super.key, required this.laporan, required this.buka});
  final List<Laporan> laporan;
  final VoidCallback buka;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.fromLTRB(12, 0, 12, 12),
        child: Material(
          color: WarnaDasar.dok,
          borderRadius: BorderRadius.circular(18),
          child: InkWell(
            borderRadius: BorderRadius.circular(18),
            onTap: buka,
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: Row(children: [
                Container(
                  width: 44,
                  height: 44,
                  decoration: BoxDecoration(color: const Color(0x1FFFFFFF), borderRadius: BorderRadius.circular(12), border: Border.all(color: const Color(0x29FFFFFF))),
                  child: const Icon(Icons.bar_chart_rounded, size: 21, color: Warna.teksEmas),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text('${laporan.first.judul} · terbit', style: const TextStyle(fontSize: 12, height: 1.4, fontWeight: FontWeight.w700, letterSpacing: .24, color: Warna.teksEmas)),
                    Text(laporan.first.label, style: const TextStyle(fontSize: 15, height: 1.25, fontWeight: FontWeight.w800, color: Colors.white)),
                  ]),
                ),
                if (laporan.length > 1)
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                    decoration: BoxDecoration(color: const Color(0xFFF5C24E), borderRadius: BorderRadius.circular(99)),
                    child: Text('${laporan.length} baru', style: const TextStyle(fontSize: 11.5, height: 1.4, fontWeight: FontWeight.w800, color: Color(0xFF5A3D00))),
                  ),
                const SizedBox(width: 12),
                Container(width: 26, height: 26, decoration: const BoxDecoration(color: Color(0x24FFFFFF), shape: BoxShape.circle), child: const Icon(Icons.chevron_right, size: 18, color: Colors.white)),
              ]),
            ),
          ),
        ),
      );
}

/// Bilah tetap di atas tab: tugas yang sekarang perlu dikerjakan. Tidak ada yang perlu dikerjakan = tidak ada bilah;
/// kabar bahwa semuanya beres sudah tertulis di judul "Tugas hari ini" (Kafi, 1 Jan 2027).
class BilahTugas extends StatelessWidget {
  const BilahTugas({super.key, required this.tugas, required this.kini, required this.ketuk});
  final List<Tugas> tugas;
  final DateTime kini;
  final void Function(Tugas) ketuk;

  @override
  Widget build(BuildContext context) {
    final t = tugasBerikut(tugas);
    if (t == null) return const SizedBox.shrink();
    final sudah = menitJam(t.jam) <= kini.hour * 60 + kini.minute;
    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 4, 12, 0),
      child: Container(
        key: const Key('bilah-tugas'),
        constraints: const BoxConstraints(minHeight: 62),
        padding: const EdgeInsets.fromLTRB(16, 8, 9, 8),
        decoration: BoxDecoration(color: Tema.gelap ? const Color(0xFF0E4A31) : WarnaDasar.dok, borderRadius: BorderRadius.circular(18), border: Border.all(color: const Color(0x40FFFFFF)), boxShadow: const [BoxShadow(color: Color(0x80062819), blurRadius: 22, offset: Offset(0, 8), spreadRadius: -10)]),
        child: Row(children: [
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
                    Text('${sudah ? 'Sekarang' : 'Berikutnya'} · ${t.jam}', style: const TextStyle(color: Warna.teksEmas, fontSize: 12.5, fontWeight: FontWeight.w600)),
                    Text(t.t, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontSize: 15, fontWeight: FontWeight.w700)),
                  ]),
          ),
          const SizedBox(width: 10),
            FilledButton(
              key: const Key('bilah-aksi'),
              onPressed: () => ketuk(t),
              style: FilledButton.styleFrom(
                backgroundColor: Warna.emas,
                foregroundColor: const Color(0xFF3E2703),
                minimumSize: const Size(84, 48),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(13)),
              ),
              child: Text(t.tujuan.startsWith('absen:') ? 'Absen' : 'Buka', style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
            ),
        ]),
      ),
    );
  }
}

class TabBawah extends StatelessWidget {
  const TabBawah({super.key, required this.tab, required this.aktif, required this.pilih, this.titik = ''});
  final String titik; // tab yang diberi titik merah
  final List<String> tab;
  final String aktif;
  final void Function(String) pilih;

  static const _ikon = {
    'Beranda': 'home', 'Jadwal': 'calendar', 'Cari': 'search', 'Kabar': 'kabar', 'Riwayat': 'clock', 'Akun': 'user', 'Tim': 'users',
    'Kalender': 'calendar', 'Pantauan': 'eye', 'Data Master': 'grid', 'Daftar Akun': 'users', 'Hafalan': 'bookopen', 'Ananda': 'heart',
    "Al-Qur'an": 'buka', 'Pondok': 'globe', 'Pengaturan': 'settings',
  };

  @override
  Widget build(BuildContext context) {
    final tamu = Nuansa.tamu(context);
    final redup = tamu ? WarnaTamu.redup : Warna.redup, nyala = tamu ? WarnaTamu.teks : Warna.hijau, dasar = tamu ? WarnaTamu.kartu : Warna.kartu;
    return SafeArea(
      top: false,
      minimum: const EdgeInsets.fromLTRB(12, 8, 12, 10),
      child: Center(
        heightFactor: 1,
        child: Container(
          constraints: const BoxConstraints(maxWidth: 480, minHeight: 62),
          padding: const EdgeInsets.symmetric(horizontal: 4),
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: dasar,
            borderRadius: BorderRadius.circular(31),
            border: Border.all(color: tamu ? WarnaTamu.garis : Warna.garisTipis),
            boxShadow: const [BoxShadow(color: Color(0x6B06281A), blurRadius: 28, offset: Offset(0, 10), spreadRadius: -10)],
          ),
          child: Material(
            color: Colors.transparent,
            child: LayoutBuilder(builder: (context, b) {
              // satu ukuran untuk semua tab, mengikuti nama terpanjang, supaya tidak ada yang keluar tepi
              final skala = skalaUtuh(context, tab, TextStyle(fontSize: 12, letterSpacing: tamu ? -.12 : 0, fontWeight: FontWeight.w700), b.maxWidth / tab.length - 3, maks: 1.15, sebaris: true);
              return Row(children: [
              for (final t in tab)
                Expanded(
                  child: Semantics(
                    selected: aktif == t,
                    button: true,
                    child: InkWell(
                      key: Key('tab-$t'),
                      borderRadius: BorderRadius.circular(14),
                      onTap: () => pilih(t),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(vertical: 6),
                        child: Column(mainAxisSize: MainAxisSize.min, children: [
                          AnimatedContainer(
                            duration: gerak(context),
                            width: tamu ? 52 : 56,
                            height: 30,
                            alignment: Alignment.center,
                            decoration: BoxDecoration(color: aktif == t ? (tamu ? WarnaTamu.u : Warna.aktif) : Colors.transparent, borderRadius: BorderRadius.circular(15)),
                            child: Stack(clipBehavior: Clip.none, children: [
                              Memantul(ya: aktif == t, child: ikonGarisSvg(_ikon[t]!, tamu ? 23 : 24, aktif == t ? (tamu ? Colors.white : Warna.hijau) : redup)),
                              if (t == titik)
                                Positioned(
                                  top: -4,
                                  right: -5,
                                  child: Container(width: 13, height: 13, decoration: BoxDecoration(color: const Color(0xFFFF3040), shape: BoxShape.circle, border: Border.all(color: dasar, width: 2))),
                                ),
                            ]),
                          ),
                          const SizedBox(height: 1),
                          Text(t, maxLines: 1, softWrap: false, overflow: TextOverflow.visible,
                              textScaler: skala,
                              style: TextStyle(fontSize: 12, height: 1.1, letterSpacing: tamu ? -.12 : 0, fontWeight: aktif == t && !tamu ? FontWeight.w700 : FontWeight.w600, color: aktif == t ? nyala : redup)),
                        ]),
                      ),
                    ),
                  ),
                ),
              ]);
            }),
          ),
        ),
      ),
    );
  }
}
