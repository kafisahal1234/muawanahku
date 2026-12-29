// Kinerja Ustadz: nilai bulanan budaya kerja, untuk diri sendiri dan (pimpinan) semua ustadz (src/kinerja.js).
import 'dart:math';

import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'evaluasi.dart' show pondokStaf, urutStabil;
import 'gaya.dart';
import 'kinerja.dart';
import 'layar_laporan.dart' show HitungBertahap;
import 'material.dart';
import 'tahfidz.dart' show idBaru;
import 'tema.dart';
import 'kuis.dart';

const _kol = ['santriEdit', 'staffEdit', 'halaqahEdit', 'asramaEdit', 'kalender', 'jadwal', 'setoran', 'dataAwal', 'tahsin', 'tahsinAwal', 'target', 'absenHalaqah', 'absenKelas', 'mutabaah', 'mutLibur', 'izin', 'izinGuru', 'khidmah', 'kinerjaApresiasi'];
const _kalimat = [
  'Jangan bertanya "ini tugas siapa?" Bertanyalah, "apa yang bisa saya bantu agar tujuan pondok tercapai?"',
  'Budaya kerja adalah kebiasaan nyata setiap hari, bahkan ketika tidak ada yang mengawasi.',
  'Jangan hanya mengulang pekerjaan yang sama setiap hari, belajarlah agar menghasilkan kualitas lebih baik.',
  'Jangan hanya menggugurkan kewajiban. Pastikan amanah ditunaikan dengan kualitas terbaik dan memberikan manfaat.',
];
/// Kalimat budaya kerja hari ini, bergantian tiap hari seperti web (daftarnya bisa diatur Admin).
String _kalimatHariIni() {
  final st = L.kalender['setelan']?['slogan'], l = st is List ? [for (final x in st) if (x is Map && x['on'] != false && ada(x['t']) && x['j'] == 'budaya' && (x['u'] == 'semua' || x['u'] == 'staf')) '${x['t']}'] : _kalimat;
  return (l.isEmpty ? _kalimat : l)[hariKeKuis % (l.isEmpty ? _kalimat : l).length];
}

String _jabatan(Dok g) => L.peran(g).where((r) => r != 'yayasan').map((r) => L.namaPeran[r] ?? r).join(', ');

class LayarKinerja extends StatefulWidget {
  const LayarKinerja({super.key});

  @override
  State<LayarKinerja> createState() => _LayarKinerjaState();
}

class _LayarKinerjaState extends State<LayarKinerja> {
  String? tab, ym;

  Dok get _saya => L.staf(Data.aktif!.id) ?? L.saya;
  List<(String, String)> get _tab => [
        if (!Data.aktif!.peran.contains('yayasan')) ('saya', 'Saya'),
        if (kinerjaTerlihat(_saya).any((g) => g['id'] != Data.aktif!.id) || lihatSemuaKinerja(_saya)) ('ustadz', 'Ustadz'),
      ];

  List<String> get _bulan {
    final out = <String>[];
    for (var b = L.today().substring(0, 7), i = 0; i < 4 && (i == 0 || b.compareTo(L.st('mulaiPakai').substring(0, 7)) >= 0); i++, b = bulanSebelum(b)) {
      out.add(b);
    }
    return out;
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Kinerja',
        bantuan: 'kinerja',
        sub: () => 'Budaya kerja & tugas jabatan',
        kol: _kol,
        kunciIsi: const Key('kinerja-isi'),
        bawah: () => _tab.length > 1 ? DeretPilih<String>(diKepala: true, isi: _tab, nilai: tab ?? _tab.first.$1, pilih: (v) => setState(() => tab = v)) : null,
        isi: (context) {
          final t = tab ?? _tab.firstOrNull?.$1, b = ym ?? _bulan.first;
          return [
            Padding(padding: const EdgeInsets.only(bottom: 12), child: PilihPil<String>(isi: [for (final x in _bulan) (x, namaBulanTahun(x))], nilai: b, pilih: (v) => setState(() => ym = v))),
            if (t == 'saya') ..._isiSaya(b) else if (t == 'ustadz') _Ustadz(key: ValueKey(b), ym: b),
          ];
        },
      );

  List<Widget> _isiSaya(String b) {
    return [
      Container(
        margin: const EdgeInsets.only(bottom: 12),
        padding: const EdgeInsets.fromLTRB(14, 9, 14, 9),
        decoration: const BoxDecoration(color: Wl(0xFFF3EFE2), border: Border(left: BorderSide(color: Color(0xFFD9A32E), width: 3))),
        child: Text(_kalimatHariIni(), style: const TextStyle(fontSize: 13.5, height: 1.45, color: Warna.tinta, fontStyle: FontStyle.italic)),
      ),
      HitungBertahap<HasilKinerja?>(
        key: ValueKey('saya-$b'),
        tugas: [() => nilaiKinerjaStaf(_saya, b)],
        isi: (_, l) => l.first == null
            ? const Keadaan('Belum ada hari yang dihitung pada bulan ini.', ikon: Icons.bar_chart)
            : Column(children: [RingkasKinerja(l.first!), _Apresiasi(l.first!.g['id']), DaftarPerilaku(l.first!)]),
      ),
    ];
  }
}

/// Lingkaran nilai, tren, dan tiga poros.
class RingkasKinerja extends StatelessWidget {
  const RingkasKinerja(this.r, {super.key});
  final HasilKinerja r;

  @override
  Widget build(BuildContext context) {
    final p = r.total == null ? null : L.predikat(r.total), warna = p == null ? Warna.redup : warnaNada(p.nada).$2;
    return Kartu(anak: [
      Row(children: [
        Semantics(
          label: 'Nilai ${r.total ?? 'belum ada'}',
          child: SizedBox.square(
            dimension: 76,
            child: Stack(alignment: Alignment.center, children: [
              TweenAnimationBuilder<double>(
                tween: Tween(begin: 0, end: (r.total ?? 0) / 100),
                duration: gerak(context, 700),
                curve: Curves.easeOutCubic,
                builder: (c, v, a) => CustomPaint(size: const Size.square(76), painter: _Cincin(v, warna)),
              ),
              MediaQuery.withClampedTextScaling(maxScaleFactor: 1.3, child: Text('${r.total ?? '—'}', style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w700, color: Warna.tinta))),
            ]),
          ),
        ),
        const SizedBox(width: 16),
        Expanded(
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('${namaBulanTahun(r.ym)}${p == null ? '' : ' · Predikat ${p.h}'}', style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w700)),
            TrenKinerja(r),
            Text('Otomatis dari input di aplikasi · ${r.otomatis} dari 15 perilaku ada datanya', style: const TextStyle(fontSize: 12.5, height: 1.4, color: Warna.redup)),
          ]),
        ),
      ]),
      const Divider(height: 25, thickness: 1, color: Warna.garisTipis),
      for (final (i, (nama, _)) in porosKinerja.indexed)
        Padding(
          padding: const EdgeInsets.only(bottom: 6),
          child: Row(children: [
            SizedBox(width: MediaQuery.textScalerOf(context).scale(100), child: Text(nama, style: const TextStyle(fontSize: 13))),
            Expanded(child: Batang(r.poros[i] ?? 0)),
            SizedBox(width: MediaQuery.textScalerOf(context).scale(36), child: Text('${r.poros[i] ?? '—'}', textAlign: TextAlign.right, style: const TextStyle(fontSize: 13.5, fontWeight: FontWeight.w700))),
          ]),
        ),
    ]);
  }
}

class _Cincin extends CustomPainter {
  _Cincin(this.v, this.warna);
  final double v;
  final Color warna;

  @override
  void paint(Canvas c, Size s) {
    final k = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 8
      ..strokeCap = StrokeCap.round
      ..color = const Wl(0xFFD5E1DA);
    final r = Rect.fromLTWH(5, 5, s.width - 10, s.height - 10);
    c.drawArc(r, 0, 2 * pi, false, k);
    if (v > 0) c.drawArc(r, -pi / 2, 2 * pi * v, false, k..color = warna);
  }

  @override
  bool shouldRepaint(_Cincin l) => l.v != v || l.warna != warna;
}

class TrenKinerja extends StatelessWidget {
  const TrenKinerja(this.r, {super.key});
  final HasilKinerja r;

  @override
  Widget build(BuildContext context) {
    if (r.dasar == null || r.lalu == null) return const Text('Bulan pertama', style: TextStyle(fontSize: 12.5, color: Warna.redup));
    final d = r.dasar! - r.lalu!, b = namaBulanTahun(bulanSebelum(r.ym)).split(' ').first;
    return Text('${d > 0 ? 'Naik $d' : d < 0 ? 'Turun ${-d}' : 'Tetap'} dari $b', style: TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: d > 0 ? Warna.selesai : d < 0 ? Warna.lewat : Warna.redup));
  }
}

class DaftarPerilaku extends StatelessWidget {
  const DaftarPerilaku(this.r, {super.key});
  final HasilKinerja r;

  @override
  Widget build(BuildContext context) => Kartu(judul: '15 perilaku budaya kerja', anak: [
        for (final (i, (nama, ket)) in porosKinerja.indexed) ...[
          Padding(padding: const EdgeInsets.only(top: 8, bottom: 4), child: Text('$nama · $ket', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w700, color: Warna.redup))),
          for (final (n, p) in perilakuKinerja.indexed)
            if (p.poros == i)
              () {
                final h = r.hasil[p.id];
                final akhir = !perilakuKinerja.skip(n + 1).any((x) => x.poros == i);
                return Container(
                  constraints: const BoxConstraints(minHeight: 50),
                  padding: const EdgeInsets.symmetric(vertical: 6),
                  decoration: BoxDecoration(border: akhir ? null : const Border(bottom: BorderSide(color: Warna.garisTipis))),
                  child: Row(children: [
                    SizedBox(width: MediaQuery.textScalerOf(context).scale(32), child: Text('${n + 1}'.padLeft(2, '0'), style: const TextStyle(fontSize: 12.5, fontWeight: FontWeight.w700, color: Warna.redup))),
                    Expanded(
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text(p.nama, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700)),
                        Text(h?.$2 ?? 'Belum ada data otomatis', style: const TextStyle(fontSize: 12, color: Warna.redup)),
                      ]),
                    ),
                    const SizedBox(width: 12),
                    SizedBox(width: 58, child: h == null ? const Text('—') : Batang(h.$1)),
                    SizedBox(width: MediaQuery.textScalerOf(context).scale(31), child: Text(h == null ? '' : '${h.$1}', textAlign: TextAlign.right, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700))),
                  ]),
                );
              }(),
        ],
      ]);
}

class _Apresiasi extends StatelessWidget {
  const _Apresiasi(this.id);
  final Object? id;

  @override
  Widget build(BuildContext context) {
    final l = apresiasiKe(id).take(10).toList();
    if (l.isEmpty) return const SizedBox();
    return Kartu(judul: 'Apresiasi', anak: [
      for (final a in l)
        BarisDaftar(
          ikon: Icons.favorite_outline,
          judul: 'Jazakallah khairan${L.staf(a['dari']) == null ? '' : ' · ${L.pendek(a['dari'])}'}',
          ket: '${[perilakuKinerja.where((p) => p.id == a['p']).firstOrNull?.nama, if (ada(a['teks'])) '${a['teks']}'].whereType<String>().join(': ')}\n${L.fmtShort(L.tglWib(a['ts']))}',
        ),
    ]);
  }
}

class _Ustadz extends StatelessWidget {
  const _Ustadz({super.key, required this.ym});
  final String ym;

  @override
  Widget build(BuildContext context) {
    final saya = L.staf(Data.aktif!.id) ?? L.saya, semua = lihatSemuaKinerja(saya), l = [...kinerjaTerlihat(saya)]..sort((a, b) => '${a['nama']}'.compareTo('${b['nama']}'));
    return HitungBertahap<HasilKinerja?>(
      tugas: [for (final g in l) () => nilaiKinerjaStaf(g, ym)],
      isi: (context, rs) {
        final hasil = [for (final (i, g) in l.indexed) (g: g, r: rs[i])], selesai = rs.any((r) => r != null) && rs.last != null || l.isEmpty;
        final urut = selesai ? urutStabil(hasil, (a, b) => (b.r?.total ?? -1) - (a.r?.total ?? -1)) : hasil;
        String rt(bool Function(Dok) f) => '${rata([for (final x in hasil) if (f(x.g)) x.r?.total]) ?? '—'}';
        return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          if (semua)
            Kartu(anak: [
              DeretAngka([for (final p in const ['29', '21']) ('Pondok $p', rt((g) => pondokStaf(g).contains(p)), null, null), ('Semua', rt((_) => true), null, null)]),
            ]),
          const Catatan('Hanya nilai, predikat, dan tren. Isi input dan catatan tidak ditampilkan.'),
          if (l.isEmpty) const Keadaan('Belum ada ustadz yang bisa ditampilkan.'),
          if (l.isNotEmpty)
            Kartu(anak: [
              for (final x in urut)
                BarisDaftar(
                  key: Key('kinerja-${x.g['id']}'),
                  judul: '${x.g['nama']}',
                  ket: _jabatan(x.g),
                  kanan: x.r?.total == null
                      ? const Text('Belum ada data', style: TextStyle(fontSize: 12, color: Warna.redup))
                      : Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
                          Row(mainAxisSize: MainAxisSize.min, children: [
                            Text('${x.r!.total}', style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
                            const SizedBox(width: 6),
                            Pil(L.predikat(x.r!.total).h, nada: L.predikat(x.r!.total).nada),
                          ]),
                          TrenKinerja(x.r!),
                        ]),
                  ketuk: x.r == null ? null : () => buka<void>(context, _Rincian(x.r!)),
                ),
            ]),
        ]);
      },
    );
  }
}

class _Rincian extends StatelessWidget {
  const _Rincian(this.r);
  final HasilKinerja r;

  @override
  Widget build(BuildContext context) => LayarData(
        judul: '${r.g['nama']}',
        sub: () => '${_jabatan(r.g)} · ${namaBulanTahun(r.ym)}',
        kol: _kol,
        aksi: () => bisaMenilai(L.staf(Data.aktif!.id) ?? L.saya, r.g) ? TombolUtama(teks: 'Beri apresiasi', ikon: Icons.favorite_outline, ketuk: () => _apresiasi(context)) : null,
        isi: (_) => [RingkasKinerja(r), _Apresiasi(r.g['id']), DaftarPerilaku(r)],
      );

  Future<void> _apresiasi(BuildContext context) {
    var p = 'tim', teks = '';
    return lembar<void>(
        context,
        'Apresiasi untuk ${L.pendek(r.g['id'])}',
        (c, set) => [
              const Text('Pilih perilaku yang ingin diapresiasi.', style: TextStyle(fontSize: 13, color: Warna.redup)),
              const SizedBox(height: 8),
              PilihPil<String>(isi: [for (final x in perilakuKinerja) (x.id, x.nama)], nilai: p, pilih: (v) => set(() => p = v)),
              const SizedBox(height: 12),
              IsianTeks(label: 'Pesan (boleh kosong)', nilai: teks, baris: 2, maks: 200, contoh: 'Menemani santri sakit ke klinik', ubah: (v) => teks = v),
              TombolUtama(
                teks: 'Kirim Jazakallah khairan',
                ikon: Icons.favorite,
                ketuk: () async {
                  final ok = await simpan(context, () => Simpan.tulis('kinerjaApresiasi', idBaru('kja'), {'ke': r.g['id'], 'dari': Data.aktif!.id, 'p': p, 'teks': teks.trim(), 'ts': DateTime.now().millisecondsSinceEpoch}), 'Apresiasi terkirim ke ${L.pendek(r.g['id'])}');
                  if (ok && c.mounted) Navigator.pop(c);
                },
              ),
            ]);
  }
}
