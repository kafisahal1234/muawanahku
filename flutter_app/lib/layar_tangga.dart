// Tangga Juara (30 anak tangga dalam 5 babak) dan tantangan 7 hari (src/arena_tangga.js, petualang.js): isi tab Tantangan Games Islami.
import 'package:flutter/material.dart';

import 'alat_layar.dart';
import 'bagian.dart';
import 'bagian_kuis.dart';
import 'data.dart';
import 'layar_kuis.dart';
import 'layar_petualang.dart';
import 'layar_praktik.dart';
import 'petualang.dart';
import 'suara_kuis.dart';
import 'tema.dart';

void mainTangga(BuildContext context, AnakTangga x) {
  if (!Petualang.terbuka(x)) {
    SuaraKuis.bunyi('batal');
    pesan(context, 'Selesaikan dulu anak tangga ${x.no - 1}');
    return;
  }
  x.j == 'kuis' ? mainkanKuis(context, x.id, x.l) : mainkanLangkah(context, x.j, x.id);
}

/// Hadiah babak yang baru tuntas, diberikan sekali sesudah layar tergambar.
void _hadiah(BuildContext context) => WidgetsBinding.instance.addPostFrameCallback((_) {
      final baru = Petualang.klaimBabak();
      if (baru.isEmpty) return;
      SuaraKuis.bunyi('lulus', 3, 300);
      SuaraKuis.bicara('Selamat! Kamu naik tingkat!');
      if (context.mounted) pesan(context, 'Babak ${baru.join(' dan ')} tuntas. +${hadiahBabak * baru.length} poin');
    });

Widget _bar(double isi, {Color w = kuningKuis}) => ClipRRect(borderRadius: BorderRadius.circular(9), child: LinearProgressIndicator(value: isi.clamp(0, 1).toDouble(), minHeight: 9, color: w, backgroundColor: const Color(0x40000000)));

/// Kartu besar di Beranda: anak tangga berikutnya.
class PintuTangga extends StatelessWidget {
  const PintuTangga({super.key});

  @override
  Widget build(BuildContext context) {
    _hadiah(context);
    final x = Petualang.tanggaKini, n = Petualang.jumlahTangga, jml = Petualang.tangga.length, b = Petualang.babak[x?.b ?? 4];
    final kecil = x == null ? 'Tangga Juara tuntas' : 'Babak ${x.b + 1} · ${b.k} · anak tangga ${x.no} dari $jml', judul = x?.nama ?? 'Semua babak selesai', ket = x == null ? 'Ulangi yang mana saja untuk tiga bintang.' : '${x.macam} berikutnya di Tangga Juara.';
    return TekanKuis(
      key: const Key('pintu-tangga'),
      label: '$kecil: $judul. $ket',
      ketuk: x == null ? () {} : () => mainTangga(context, x),
      child: Container(
        padding: const EdgeInsets.fromLTRB(20, 18, 16, 18),
        decoration: BoxDecoration(color: Color(b.w), borderRadius: BorderRadius.circular(28), boxShadow: [BoxShadow(color: gelapkan(Color(b.w)), offset: const Offset(0, 6))]),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            Expanded(
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(kecil, style: const TextStyle(fontSize: 13.5, height: 1.35, fontWeight: FontWeight.w600, color: Colors.white)),
                const SizedBox(height: 3),
                Text(judul, style: const TextStyle(fontSize: 23, height: 1.2, fontWeight: FontWeight.w800, color: Colors.white)),
                const SizedBox(height: 3),
                Text(ket, style: const TextStyle(fontSize: 14.5, height: 1.35, color: Colors.white)),
              ]),
            ),
            const SizedBox(width: 12),
            Container(width: 84, height: 84, alignment: Alignment.center, decoration: const BoxDecoration(color: Color(0x33FFFFFF), shape: BoxShape.circle), child: Gb(x?.gb ?? 'bintang', s: 58)),
          ]),
          const SizedBox(height: 14),
          _bar(n / jml),
          if (x != null) ...[const SizedBox(height: 14), IgnorePointer(child: TombolKuis(n > 0 ? 'Lanjutkan' : 'Mulai', ikon: Icons.play_arrow_rounded, lebar: false, kecil: true, ketuk: () {}))],
        ]),
      ),
    );
  }
}

/// Seluruh tangga, babak demi babak; hanya satu babak terbuka supaya tidak panjang.
class TanggaJuara extends StatefulWidget {
  const TanggaJuara({super.key});

  @override
  State<TanggaJuara> createState() => _TanggaJuaraState();
}

class _TanggaJuaraState extends State<TanggaJuara> {
  late int buka = Petualang.tanggaKini?.b ?? 4;

  @override
  Widget build(BuildContext context) {
    _hadiah(context);
    final l = Petualang.tangga, n = Petualang.jumlahTangga, kini = Petualang.tanggaKini;
    return Column(key: const Key('tangga'), crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      const Text('Tangga Juara', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800)),
      const SizedBox(height: 4),
      Text(n == l.length ? 'MasyaAllah, semua anak tangga sudah kamu naiki.' : 'Dari yang paling mudah sampai paling sulit. $n dari ${l.length} anak tangga.', style: const TextStyle(fontSize: 15, height: 1.45, color: Warna.redup)),
      const SizedBox(height: 12),
      ClipRRect(borderRadius: BorderRadius.circular(9), child: LinearProgressIndicator(value: n / l.length, minHeight: 10, color: kuningTua, backgroundColor: Warna.rel)),
      const SizedBox(height: 16),
      for (final (i, b) in Petualang.babak.indexed) _babak(i, b, [for (final x in l) if (x.b == i) x], kini),
    ]);
  }

  Widget _babak(int i, Babak b, List<AnakTangga> l, AnakTangga? kini) {
    final sudah = l.where(Petualang.sudah).length, tuntas = sudah == l.length, bisa = Petualang.terbuka(l.first), w = Color(b.w), ini = buka == i;
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(24), border: Border.all(color: ini ? w : Warna.garisTipis, width: ini ? 2 : 1)),
      child: Column(children: [
        Semantics(
          button: true,
          expanded: ini,
          child: InkWell(
            key: Key('babak-$i'),
            onTap: () {
              SuaraKuis.bunyi('ketuk');
              setState(() => buka = ini ? -1 : i);
            },
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Row(children: [
                CircleAvatar(radius: 21, backgroundColor: bisa ? w : Warna.rel, child: tuntas ? const Icon(Icons.check, color: Colors.white) : bisa ? Text('${i + 1}', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w900, color: Colors.white)) : const Icon(Icons.lock_outline, size: 20, color: Warna.redup)),
                const SizedBox(width: 12),
                Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text('Babak ${i + 1}: ${b.n}', style: const TextStyle(fontSize: 17.5, fontWeight: FontWeight.w800)), Text('${b.k} · ${tuntas ? 'tuntas, +$hadiahBabak poin' : '$sudah dari ${l.length}'}', style: const TextStyle(fontSize: 14, color: Warna.redup))])),
                Icon(ini ? Icons.expand_less : Icons.expand_more, color: Warna.redup),
              ]),
            ),
          ),
        ),
        AnimatedSize(
          duration: gerak(context, 240),
          alignment: Alignment.topCenter,
          child: !ini ? const SizedBox(width: double.infinity) : Column(children: [for (final x in l) _anak(x, identical(x, kini), w), const SizedBox(height: 8)]),
        ),
      ]),
    );
  }

  Widget _anak(AnakTangga x, bool kini, Color w) {
    final s = Petualang.sudah(x), bisa = Petualang.terbuka(x), b = Petualang.bintangTangga(x);
    return Semantics(
      button: true,
      label: 'Anak tangga ${x.no}, ${x.macam} ${x.nama}${s ? ', $b bintang' : bisa ? '' : ', terkunci'}',
      excludeSemantics: true,
      child: InkWell(
        key: Key('anak-${x.no}'),
        onTap: () => mainTangga(context, x),
        child: Container(
          color: kini ? w.withValues(alpha: .1) : null,
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
          child: Row(children: [
            Container(width: 48, height: 48, alignment: Alignment.center, decoration: BoxDecoration(color: s || kini ? w.withValues(alpha: .18) : Warna.rel, borderRadius: BorderRadius.circular(16)), child: bisa ? Gb(x.gb, s: 34) : const Icon(Icons.lock_outline, size: 20, color: Warna.redup)),
            const SizedBox(width: 12),
            Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text('${x.no}. ${x.macam}', style: const TextStyle(fontSize: 13, color: Warna.redup)), Text(x.nama, style: TextStyle(fontSize: 16, height: 1.3, fontWeight: FontWeight.w700, color: bisa ? Warna.tinta : Warna.redup))])),
            const SizedBox(width: 8),
            if (s) BarisBintang(b, s: 17) else if (kini) CircleAvatar(radius: 18, backgroundColor: w, child: const Icon(Icons.play_arrow_rounded, color: Colors.white)),
          ]),
        ),
      ),
    );
  }
}

/// Baris menuju Jalan hari ini, dengan empat titik kemajuan.
class PintuJalan extends StatelessWidget {
  const PintuJalan({super.key});

  @override
  Widget build(BuildContext context) {
    final l = Petualang.langkahJalan, n = l.where((x) => x).length;
    return BarisMain(
      key: const Key('pintu-jalan'),
      judul: n == 4 ? 'Jalan hari ini selesai' : 'Jalan hari ini',
      ket: n == 4 ? 'Besok ada pelajaran dan misi baru' : '$n dari 4 langkah: belajar ${Petualang.modulHariIni.n.toLowerCase()}, main, misi',
      gambar: 'matahari',
      warna: const Color(0xFF0E6B5D),
      ketuk: () => buka<void>(context, const LayarJalan()),
    );
  }
}

/// Satu kebiasaan baik selama tujuh hari; hari yang terlewat tidak menghapus hitungan.
class TantanganTujuhHari extends StatelessWidget {
  const TantanganTujuhHari({super.key});

  @override
  Widget build(BuildContext context) {
    final x = Petualang.tujuh, lama = Petualang.tujuhSelesai;
    Widget kotak(List<Widget> l) => Container(key: const Key('tujuh'), margin: const EdgeInsets.only(bottom: 14), padding: const EdgeInsets.all(18), decoration: BoxDecoration(color: Warna.kartu, borderRadius: BorderRadius.circular(24)), child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: l));
    if (x == null) {
      return kotak([
        const Text('Tantangan 7 hari', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
        const SizedBox(height: 4),
        const Text('Pilih satu, lalu kerjakan sekali sehari. Boleh terlewat sehari, hitungannya tidak hilang.', style: TextStyle(fontSize: 15, height: 1.45, color: Warna.redup)),
        const SizedBox(height: 10),
        for (final t in Petualang.tantangan)
          InkWell(
            key: Key('tujuh-${t.id}'),
            borderRadius: BorderRadius.circular(18),
            onTap: () {
              SuaraKuis.bunyi('pilih');
              SuaraKuis.bicara('Tantangan dimulai hari ini. Semangat!');
              Petualang.mulaiTujuh(t.id);
            },
            child: Padding(
              padding: const EdgeInsets.symmetric(vertical: 9),
              child: Row(children: [
                Container(width: 54, height: 54, alignment: Alignment.center, decoration: BoxDecoration(color: Color(t.w).withValues(alpha: .16), borderRadius: BorderRadius.circular(18)), child: Gb(t.gb, s: 38)),
                const SizedBox(width: 12),
                Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(t.n, style: const TextStyle(fontSize: 16.5, fontWeight: FontWeight.w800)), Text(lama.contains(t.id) ? 'Pernah selesai' : t.ket, style: const TextStyle(fontSize: 14, height: 1.35, color: Warna.redup))])),
                const Icon(Icons.chevron_right, color: Warna.redup),
              ]),
            ),
          ),
      ]);
    }
    final n = x.h.length, sudah = x.h.contains(L.today()), tamat = n >= 7, w = Color(x.t.w), gaya = TextButton.styleFrom(minimumSize: const Size(0, 48));
    return kotak([
      Row(children: [
        Container(width: 64, height: 64, alignment: Alignment.center, decoration: BoxDecoration(color: w.withValues(alpha: .16), borderRadius: BorderRadius.circular(20)), child: Gb(x.t.gb, s: 46)),
        const SizedBox(width: 14),
        Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [Text(x.t.n, style: const TextStyle(fontSize: 19, height: 1.25, fontWeight: FontWeight.w800)), Text(tamat ? 'Tujuh hari selesai. Semoga menjadi kebiasaan.' : x.t.ket, style: const TextStyle(fontSize: 14.5, height: 1.4, color: Warna.redup))])),
      ]),
      const SizedBox(height: 16),
      Semantics(
        label: '$n dari 7 hari',
        excludeSemantics: true,
        child: Row(spacing: 6, children: [
          for (var i = 1; i <= 7; i++)
            Expanded(
              child: AspectRatio(
                aspectRatio: 1,
                child: Container(
                  alignment: Alignment.center,
                  decoration: BoxDecoration(shape: BoxShape.circle, color: i <= n ? w : Warna.rel, border: i == n + 1 && !sudah ? Border.all(color: kuningTua, width: 3) : null),
                  child: i <= n ? const Icon(Icons.check, size: 20, color: Colors.white) : Text('$i', style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w800)),
                ),
              ),
            ),
        ]),
      ),
      const SizedBox(height: 16),
      if (tamat)
        TombolKuis('Pilih tantangan baru', ketuk: () => Petualang.mulaiTujuh(null))
      else
        TombolKuis(sudah ? 'Hari ini sudah, sampai besok' : 'Hari ini sudah saya kerjakan',
            key: const Key('tujuh-tandai'),
            ketuk: sudah
                ? null
                : () {
                    SuaraKuis.bunyi('benar', n + 1);
                    SuaraKuis.getar();
                    if (Petualang.tandaiTujuh()) {
                      SuaraKuis.bunyi('lulus', 3, 400);
                      pesan(context, 'MasyaAllah, tujuh hari selesai. +$poinTujuh poin');
                    } else {
                      SuaraKuis.bicara('Satu hari lagi selesai. Teruskan!', 300);
                    }
                  }),
      const SizedBox(height: 6),
      Wrap(alignment: WrapAlignment.center, spacing: 6, children: [
        if (!tamat)
          if (x.t.buka case (final t, final b)) TextButton(onPressed: () => bukaPelajaran(context, b), style: gaya, child: Text(t)),
        TextButton(onPressed: () => bukaPelajaran(context, x.t.s.buka), style: gaya, child: const Text('Baca haditsnya')),
        if (!tamat) TextButton(onPressed: () => Petualang.mulaiTujuh(null), style: gaya, child: const Text('Ganti')),
      ]),
    ]);
  }
}
