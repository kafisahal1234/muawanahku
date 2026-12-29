// Menu, Tugas hari ini, Laporan, bilah tugas, dan tab bawah Beranda (rancangan HP).
import 'package:flutter/material.dart';
import 'package:flutter_svg/flutter_svg.dart';

import 'beranda.dart';
import 'data_web.dart';
import 'menu.dart';
import 'tema.dart';

String ikonTab(String n) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="${ikonGaris[n]}" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

Widget ikonGarisSvg(String n, double ukuran, Color warna) => SvgPicture.string(ikonTab(n), width: ukuran, height: ukuran, colorFilter: ColorFilter.mode(warna, BlendMode.srcIn));

/// Pita pemisah antarbagian.
const pemisahBagian = ColoredBox(color: Warna.latar, child: SizedBox(height: 8, width: double.infinity));

const gayaJudulBagian = TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: Warna.tinta);

class BagianMenu extends StatelessWidget {
  const BagianMenu({super.key, required this.tampil, required this.angka, required this.ketuk, this.atur});
  final List<Menu> tampil;
  final int Function(Menu) angka;
  final void Function(Menu) ketuk;
  final VoidCallback? atur;

  Widget _ubin(Menu m) {
    final n = angka(m);
    return Semantics(
      button: true,
      label: n > 0 ? '${m.label}, $n perlu dikerjakan' : m.label,
      excludeSemantics: true,
      onTap: () => ketuk(m),
      child: InkWell(
        borderRadius: BorderRadius.circular(18),
        onTap: () => ketuk(m),
        child: Column(children: [
          Stack(clipBehavior: Clip.none, children: [
            Container(
              width: 56,
              height: 56,
              alignment: Alignment.center,
              decoration: BoxDecoration(color: Color(warnaMuda[m.warna]!), borderRadius: BorderRadius.circular(18)),
              child: SvgPicture.string(ikonSvg['${m.ikon}:${m.warna}']!, width: 33, height: 33),
            ),
            if (n > 0)
              Positioned(
                top: -5,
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
          const SizedBox(height: 6),
          Text(m.label, textAlign: TextAlign.center, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 13, height: 1.2, fontWeight: FontWeight.w600, color: Warna.tinta)),
        ]),
      ),
    );
  }

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.fromLTRB(12, 8, 12, 14),
        child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          Padding(
            padding: const EdgeInsets.only(left: 4),
            child: Row(children: [
              const Expanded(child: Text('Menu', style: gayaJudulBagian)),
              if (atur != null)
                TextButton.icon(
                  key: const Key('atur'),
                  onPressed: atur,
                  icon: ikonGarisSvg('sliders', 16, Warna.hijau),
                  label: const Text('Atur', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: Warna.hijau)),
                )
              else
                const SizedBox(height: 40),
            ]),
          ),
          const SizedBox(height: 4),
          LayoutBuilder(builder: (context, batas) {
            // huruf sangat besar: 3 kolom agar label tidak terpotong
            final kolom = MediaQuery.textScalerOf(context).scale(13) > 18 ? 3 : 4;
            return Wrap(runSpacing: 14, children: [for (final m in tampil) SizedBox(width: batas.maxWidth / kolom, child: _ubin(m))]);
          }),
        ]),
      );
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
    final lebarJam = jam.isEmpty ? 0.0 : MediaQuery.textScalerOf(context).scale(54);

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
                SizedBox(width: jam.isEmpty ? 0 : 6),
                SizedBox(width: 22, child: Column(children: [rel(sambungAtas), tanda, rel(sambungBawah)])),
                const SizedBox(width: 12),
                Expanded(
                  child: Padding(
                    padding: const EdgeInsets.symmetric(vertical: 8),
                    child: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text(t.t, style: TextStyle(fontSize: 15, fontWeight: FontWeight.w600, color: t.ok ? Warna.redup : Warna.tinta)),
                      Text(t.s, style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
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
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 6),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Wrap(alignment: WrapAlignment.spaceBetween, crossAxisAlignment: WrapCrossAlignment.center, spacing: 10, children: [
          Text(beres ? 'Tugas hari ini beres' : 'Tugas hari ini', style: gayaJudulBagian),
          Text('$n dari ${wajib.length} selesai', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: Warna.redup)),
        ]),
        const SizedBox(height: 12),
        ExcludeSemantics(
          child: Row(children: [
            for (var i = 0; i < wajib.length; i++)
              Expanded(
                child: AnimatedContainer(
                  duration: gerak(context, 300),
                  height: 5,
                  margin: EdgeInsets.only(left: i == 0 ? 0 : 4),
                  decoration: BoxDecoration(color: i < n ? WarnaDasar.selesai : Warna.garisTipis, borderRadius: BorderRadius.circular(3)),
                ),
              ),
          ]),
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
            style: TextButton.styleFrom(minimumSize: const Size.fromHeight(48)),
            child: Row(mainAxisSize: MainAxisSize.min, children: [
              Text(semua ? 'Ringkas' : 'Lihat semua (${tugas.length})', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700, color: Warna.hijau)),
              Icon(semua ? Icons.expand_less : Icons.expand_more, size: 20, color: Warna.hijau),
            ]),
          ),
        if (keadaan != null) ...[
          const Divider(height: 1, color: Warna.garisTipis),
          InkWell(
            onTap: keadaan,
            child: ConstrainedBox(
              constraints: const BoxConstraints(minHeight: 48),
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
                  decoration: BoxDecoration(color: const Color(0x22FFFFFF), borderRadius: BorderRadius.circular(12)),
                  child: const Icon(Icons.calendar_today_outlined, size: 20, color: Warna.teksEmas),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Text('${laporan.first.judul} · terbit', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: Warna.teksEmas)),
                    Text(laporan.first.label, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700, color: Colors.white)),
                  ]),
                ),
                if (laporan.length > 1)
                  Container(
                    padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 3),
                    decoration: BoxDecoration(color: const Color(0xFFF2C14E), borderRadius: BorderRadius.circular(10)),
                    child: Text('${laporan.length} baru', style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w700, color: Wt(0xFF3B2A00))),
                  ),
                const SizedBox(width: 6),
                const Icon(Icons.chevron_right, size: 20, color: Colors.white),
              ]),
            ),
          ),
        ),
      );
}

/// Bilah tetap di atas tab: tugas yang sekarang perlu dikerjakan.
class BilahTugas extends StatelessWidget {
  const BilahTugas({super.key, required this.tugas, required this.kini, required this.ketuk});
  final List<Tugas> tugas;
  final DateTime kini;
  final void Function(Tugas) ketuk;

  @override
  Widget build(BuildContext context) {
    final t = tugasBerikut(tugas);
    final beres = !tugas.any((x) => !x.info && !x.ok);
    if (t == null && !beres) return const SizedBox.shrink();
    final sudah = t != null && menitJam(t.jam) <= kini.hour * 60 + kini.minute;
    return Padding(
      padding: const EdgeInsets.fromLTRB(8, 4, 8, 4),
      child: Container(
        key: const Key('bilah-tugas'),
        constraints: const BoxConstraints(minHeight: 62),
        padding: const EdgeInsets.fromLTRB(16, 8, 9, 8),
        decoration: BoxDecoration(color: WarnaDasar.dok, borderRadius: BorderRadius.circular(18)),
        child: Row(children: [
          Expanded(
            child: t == null
                ? const Text('Semua tugas beres', style: TextStyle(color: Colors.white, fontSize: 15, fontWeight: FontWeight.w700))
                : Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisSize: MainAxisSize.min, children: [
                    Text('${sudah ? 'Sekarang' : 'Berikutnya'} · ${t.jam}', style: const TextStyle(color: Warna.teksEmas, fontSize: 12.5, fontWeight: FontWeight.w600)),
                    Text(t.t, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Colors.white, fontSize: 15, fontWeight: FontWeight.w700)),
                  ]),
          ),
          if (t != null) ...[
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
          ],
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
  Widget build(BuildContext context) => SafeArea(
        top: false,
        minimum: const EdgeInsets.fromLTRB(12, 4, 12, 10),
        child: Center(
          heightFactor: 1,
          child: Container(
            constraints: const BoxConstraints(maxWidth: 480, minHeight: 58),
            decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(22), border: Border.all(color: Warna.garisTipis), boxShadow: const [BoxShadow(color: Color(0x40062819), blurRadius: 24, offset: Offset(0, 9), spreadRadius: -8)]),
            child: Material(
              color: Colors.transparent,
              child: Row(children: [
                for (final t in tab)
                  Expanded(
                    child: Semantics(
                      selected: aktif == t,
                      button: true,
                      child: InkWell(
                        key: Key('tab-$t'),
                        onTap: () => pilih(t),
                        child: Padding(
                          padding: const EdgeInsets.symmetric(vertical: 6),
                          child: Column(mainAxisSize: MainAxisSize.min, children: [
                            AnimatedContainer(
                              duration: gerak(context),
                              width: 56,
                              height: 30,
                              alignment: Alignment.center,
                              decoration: BoxDecoration(color: aktif == t ? Warna.aktif : Colors.transparent, borderRadius: BorderRadius.circular(15)),
                              child: Badge(isLabelVisible: t == titik, smallSize: 9, backgroundColor: WarnaDasar.merah, child: ikonGarisSvg(_ikon[t]!, 22, aktif == t ? Warna.hijau : Warna.redup)),
                            ),
                            const SizedBox(height: 2),
                            Text(t, maxLines: 1, overflow: TextOverflow.ellipsis,
                                textScaler: MediaQuery.textScalerOf(context).clamp(maxScaleFactor: 1.3),
                                style: TextStyle(fontSize: 12, fontWeight: aktif == t ? FontWeight.w700 : FontWeight.w600, color: aktif == t ? Warna.hijau : Warna.redup)),
                          ]),
                        ),
                      ),
                    ),
                  ),
              ]),
            ),
          ),
        ),
      );
}
