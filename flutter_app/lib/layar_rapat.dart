// Rapat Evaluasi Bulanan per pondok untuk Mudir dan Wadir (src/s_rapat.js): angka tiap bidang dibanding bulan lalu, paling banyak
// lima hal per bidang, kemajuan silabus, lalu keputusan rapat. mk_rapat/<pondok>_<YYYY-MM> {pondok, bulan, keputusan [{teks, pj, tenggat}], hadir, oleh, ts}.
import 'package:flutter/material.dart';

import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'evaluasi.dart';
import 'gaya.dart';
import 'laporan.dart';
import 'layar_laporan.dart';
import 'pilih_santri.dart' show IsianPilihan;
import 'silabus.dart' show RingkasSilabus;
import 'tahfidz.dart' show idBaru;
import 'tema.dart';
import 'unduh.dart';

const _maksButir = 5;

bool get bolehRapat => !Data.aktif!.wali && Data.aktif!.peran.any((r) => r == 'mudir' || r.startsWith('wadir_'));

/// Mudir satu pondok dan Wadir Kesantrian (tanpa peran Wadir lain) hanya melihat pondoknya.
List<String> pondokRapat() {
  final a = Data.aktif!, r = a.peran, mp = L.mudirPondok(r, a.mudirPondok);
  if (mp != null) return mp;
  if (r.contains('wadir_tahfidz') || r.contains('wadir_kurikulum')) return const ['29', '21'];
  return r.contains('wadir_kesantrian') && ada(a.pondok) ? [a.pondok!] : const ['29', '21'];
}

class LayarRapat extends StatefulWidget {
  const LayarRapat({super.key});
  @override
  State<LayarRapat> createState() => _LayarRapatState();
}

class _LayarRapatState extends State<LayarRapat> {
  final lingkup = bolehRapat ? pondokRapat() : const <String>[];
  late String p = lingkup.firstOrNull ?? '29', bulan = L.today().substring(0, 7);

  void _geser(int n) => setState(() => bulan = L.geserPeriode('bulanan', '$bulan-01', n).substring(0, 7));

  @override
  Widget build(BuildContext context) {
    if (!bolehRapat) return const Scaffold(body: Column(children: [Kepala(judul: 'Rapat Evaluasi Bulanan'), Padding(padding: EdgeInsets.all(12), child: Keadaan('Lembar rapat evaluasi untuk Mudir dan Wadir.', ikon: Icons.assignment_outlined))]));
    final kini = L.today().substring(0, 7);
    return LayarData(
      judul: 'Rapat Evaluasi Bulanan',
      bantuan: 'rapatEvaluasi',
      sub: () => 'Pondok $p · ${L.periodeRange('bulanan', '$bulan-01').label}',
      kol: [...kolEvaluasi(), 'rapat'],
      kunciIsi: const Key('rapat-isi'),
      bawah: () => lingkup.length < 2 ? null : DeretPilih<String>(diKepala: true, isi: [for (final x in lingkup) (x, 'Pondok $x')], nilai: p, pilih: (v) => setState(() => p = v)),
      isi: (context) {
        final rg = L.periodeRange('bulanan', '$bulan-01'), awal = L.st('mulaiPakai'), bidang = bidangPondok(p);
        return [
          Kartu(anak: [
            Row(children: [
              IconButton(tooltip: 'Bulan sebelumnya', onPressed: awal.length >= 7 && bulan.compareTo(awal.substring(0, 7)) <= 0 ? null : () => _geser(-1), icon: const Icon(Icons.chevron_left)),
              Expanded(
                child: Column(children: [
                  Text(rg.label, textAlign: TextAlign.center, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
                  Text(bulan == kini ? 'Bulan berjalan, angka sampai hari ini' : '${L.fmtShort(rg.dari)} sampai ${L.fmtShort(rg.sampai)}', textAlign: TextAlign.center, style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
                ]),
              ),
              IconButton(tooltip: 'Bulan berikutnya', onPressed: bulan.compareTo(kini) >= 0 ? null : () => _geser(1), icon: const Icon(Icons.chevron_right)),
            ]),
          ]),
          HitungBertahap<Ev>(
            key: ValueKey('rapat|$p|$bulan'),
            tugas: [for (final b in bidang) () => L.ingat('rapat|$p|$bulan|${b.kelompok}', () => denganLalu(b.hitung, 'bulanan', rg)..judul = b.judul)],
            isi: (context, l) => Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
              Catatan('Bahan rapat: angka utama tiap bidang dibanding bulan lalu, paling banyak $_maksButir hal yang perlu ditindaklanjuti per bidang beserta statusnya, lalu catat keputusan rapat di bawah.${l.contains(null) ? '' : ' Total ${l.fold(0, (a, e) => a + e!.perhatian.length)} hal perlu tindak lanjut bulan ini.'}'),
              for (final (i, b) in bidang.indexed)
                if (l[i] case final ev?) _Bidang(ev, b.judul) else Kartu(judul: b.judul, anak: const [LinearProgressIndicator(minHeight: 3), SizedBox(height: 8), Text('Menghitung…', style: TextStyle(color: Warna.redup))]),
            ]),
          ),
          _Keputusan(key: ValueKey('keputusan|$p|$bulan'), p: p, bulan: bulan),
          TombolUtama(
            key: const Key('rapat-pdf'),
            garis: true,
            teks: 'Unduh lembar rapat (PDF)',
            ikon: Icons.download_outlined,
            ketuk: () => _unduhRapat(context, p, bulan, [for (final b in bidang) L.ingat('rapat|$p|$bulan|${b.kelompok}', () => denganLalu(b.hitung, 'bulanan', rg)..judul = b.judul)]),
          ),
        ];
      },
    );
  }
}

String _selisihPendek(AngkaEv r) {
  if (r.lalu == null || r.v == null) return '';
  final d = ((r.v! - r.lalu!) * 10).round() / 10;
  return d == 0 ? 'tetap' : '${d > 0 ? 'naik' : 'turun'} ${fmtAngka(d.abs())}${r.sat == '%' ? ' poin' : r.satLalu}';
}

Future<void> _unduhRapat(BuildContext context, String p, String bulan, List<Ev> evs) {
  const judul = 'Lembar Rapat Evaluasi Bulanan';
  final label = L.periodeRange('bulanan', '$bulan-01').label, rapat = L.get('rapat', '${p}_$bulan'), sl = [for (final e in evs) if (e.silabus != null) e.silabus!].firstOrNull;
  final tl = <List<Object?>>[];
  for (final ev in evs) {
    if (!pakaiTindak(ev)) continue;
    for (final b in ev.perhatian.take(3)) {
      final pj = pjTindak(ev, b);
      tl.add([tl.length + 1, ev.judul, b.nama, b.isu.take(2).join('; '), pj.isEmpty ? '—' : pj, statusTindakTeks(ev, b)]);
    }
  }
  final kep = [for (final k in rapat?['keputusan'] as List? ?? const []) if (k is Map && ada(k['teks'])) k];
  return unduhPdf(
    context,
    '$judul - Pondok $p - $label',
    () async => tabelKePdf(
      judul: judul,
      sub: 'Pondok $p · $label',
      catatan: 'Angka dihitung otomatis oleh MuawanahQu dari data yang diinput para ustadz (sama dengan Laporan Berkala bulanan), dibanding bulan lalu.${ada(rapat?['hadir']) ? ' Hadir: ${rapat!['hadir']}.' : ''}',
      oleh: dicetakOleh(),
      ttd: await ttdUntukPdf('rapat'),
      bagian: [
        BagianTabel('Angka utama per bidang', const ['Bidang', 'Angka utama (dibanding bulan lalu)', 'Tindak lanjut bulan lalu'], [
          for (final ev in evs)
            [
              ev.judul,
              ev.ringkas.take(6).map((r) => '${r.label}: ${r.teks}${r.lalu == null ? '' : ' (${_selisihPendek(r)})'}').join('\n'),
              if (laluTindak(ev) case final t?) '${t.selesai} selesai, ${t.belum} belum' else '—',
            ]
        ]),
        BagianTabel('Perlu tindak lanjut (3 teratas per bidang)', const ['No', 'Bidang', 'Nama', 'Masalah', 'PJ', 'Status'], tl),
        if (sl != null)
          BagianTabel('Kemajuan silabus', const ['No', 'Mapel', 'Kelas', 'Materi tuntas', 'Persen', 'Keadaan'], [
            for (final (i, x) in sl.baris.indexed) [i + 1, mapelNama(x.mapel), x.kelas, x.p.total > 0 ? '${x.p.selesai} dari ${x.p.total}' : '–', x.p.total > 0 ? '${x.p.pct ?? 0}%' : '–', x.p.nada.$1]
          ]),
        BagianTabel('Keputusan rapat', const ['No', 'Keputusan', 'PJ', 'Tenggat'], [
          for (final (i, k) in kep.indexed) [i + 1, k['teks'], ada(k['pj']) ? L.pendek(k['pj']) : '—', ada(k['tenggat']) ? L.fmtTgl('${k['tenggat']}', false) : '—']
        ]),
      ],
    ),
  );
}

class _Bidang extends StatelessWidget {
  const _Bidang(this.ev, this.judul);
  final Ev ev;
  final String judul;

  @override
  Widget build(BuildContext context) {
    final lebih = ev.perhatian.length - _maksButir;
    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      KartuEvaluasi(ev, judul: judul, daftar: false, rinci: false, kesimpulan: false, bawah: [
        if (ev.silabus case final s?) KemajuanSilabus(s),
        if (ev.perhatian.isNotEmpty) ...[
          const Padding(padding: EdgeInsets.only(top: 14, bottom: 4), child: Text('Perlu tindak lanjut', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700))),
          for (final b in ev.perhatian.take(_maksButir)) BarisButir(b: b, bidang: ev.kunci, periode: ev.kunciPeriode),
          if (lebih > 0) Text('dan $lebih lainnya (lihat Laporan Berkala bulanan)', style: const TextStyle(fontSize: 13, color: Warna.redup)),
        ] else if (!ev.kosong)
          const Padding(padding: EdgeInsets.only(top: 10), child: Vonis('Tidak ada yang perlu ditindaklanjuti.', 'green')),
      ]),
    ]);
  }
}

class KemajuanSilabus extends StatelessWidget {
  const KemajuanSilabus(this.s, {super.key});
  final RingkasSilabus s;

  @override
  Widget build(BuildContext context) => s.baris.isEmpty
      ? const SizedBox()
      : Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          const Padding(padding: EdgeInsets.only(top: 14, bottom: 4), child: Text('Kemajuan silabus', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w700))),
          Text('${s.setuju} dari ${s.baris.length} silabus sudah disetujui${s.tunggu > 0 ? ', ${s.tunggu} menunggu diperiksa' : ''}${s.belum > 0 ? ', ${s.belum} belum disusun' : ''}.', style: const TextStyle(fontSize: 14, height: 1.45)),
          for (final x in s.baris)
            if (x.p.total > 0)
              Padding(
                padding: const EdgeInsets.only(top: 10),
                child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                  Row(children: [
                    Expanded(child: Text('${mapelNama(x.mapel)} ${x.kelas}', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600))),
                    Text('${x.p.pct ?? 0}%', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w700)),
                  ]),
                  const SizedBox(height: 4),
                  Batang(x.p.pct ?? 0, nada: x.p.nada.$2 == 'red' ? 'red' : 'green'),
                  Text(x.p.nada.$1, style: TextStyle(fontSize: 12.5, color: x.p.nada.$2 == 'muted' ? Warna.redup : warnaNada(x.p.nada.$2).$2)),
                ]),
              ),
        ]);
}

typedef _K = ({String id, Map<String, String> isi});

class _Keputusan extends StatefulWidget {
  const _Keputusan({super.key, required this.p, required this.bulan});
  final String p, bulan;
  @override
  State<_Keputusan> createState() => _KeputusanState();
}

class _KeputusanState extends State<_Keputusan> {
  late List<_K> l;
  late String hadir;
  bool ubah = false;
  Object? _ts;

  String get _id => '${widget.p}_${widget.bulan}';
  Dok? get _rapat => L.get('rapat', _id);
  _K _baru([Map? x]) => (id: idBaru('k'), isi: {'teks': '${x?['teks'] ?? ''}', 'pj': '${x?['pj'] ?? ''}', 'tenggat': '${x?['tenggat'] ?? (x == null ? L.addDays(L.today(), 7) : '')}'});

  void _awal() {
    final r = _rapat;
    _ts = r?['ts'];
    hadir = '${r?['hadir'] ?? ''}';
    l = [for (final x in r?['keputusan'] as List? ?? const []) _baru(x as Map)];
    if (l.isEmpty) l.add(_baru(const {}));
    ubah = false;
  }

  @override
  void initState() {
    super.initState();
    _awal();
  }

  Future<void> _simpan() async {
    final kp = [for (final k in l) if (k.isi['teks']!.trim().isNotEmpty) {'teks': k.isi['teks']!.trim(), 'pj': k.isi['pj'], 'tenggat': k.isi['tenggat']}].take(20).toList();
    final ok = await simpan(context, () => Simpan.tulis('rapat', _id, {'pondok': widget.p, 'bulan': widget.bulan, 'keputusan': kp, 'hadir': hadir.trim(), 'oleh': Data.aktif!.id, 'ts': DateTime.now().millisecondsSinceEpoch}), 'Keputusan rapat tersimpan');
    if (ok && mounted) setState(_awal);
  }

  @override
  Widget build(BuildContext context) {
    final r = _rapat;
    if (!ubah && r?['ts'] != _ts) _awal(); // disimpan dari HP lain
    void tandai(VoidCallback f) => setState(() {
          f();
          ubah = true;
        });
    final staf = [for (final s in L.daftarStaf) if (s['id'] != 'admin') s]..sort((a, b) => '${a['nama']}'.compareTo('${b['nama']}'));
    return Kartu(judul: 'Keputusan rapat', anak: [
      Text(r?['ts'] != null ? 'Terakhir disimpan ${L.fmtTgl(L.tglWib(r!['ts']), false)} oleh ${L.pendek(r['oleh'])}' : 'Tulis hasil rapat, siapa yang mengerjakan, dan tenggatnya', style: const TextStyle(fontSize: 12.5, color: Warna.redup)),
      const SizedBox(height: 12),
      for (final (i, k) in l.indexed)
        Container(
          key: ValueKey(k.id),
          margin: const EdgeInsets.only(bottom: 12),
          padding: const EdgeInsets.fromLTRB(12, 4, 12, 0),
          decoration: BoxDecoration(color: Warna.latar, borderRadius: BorderRadius.circular(14)),
          child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            Row(children: [
              Expanded(child: Text('Keputusan ${i + 1}', style: const TextStyle(fontWeight: FontWeight.w700))),
              IconButton(tooltip: 'Hapus keputusan ${i + 1}', onPressed: () => tandai(() => l.removeAt(i)), icon: const Icon(Icons.delete_outline, size: 20)),
            ]),
            IsianTeks(key: Key('keputusan-$i'), label: 'Isi keputusan', baris: 2, maks: 300, contoh: 'Misal: santri yang poinnya mendekati SP dipanggil bersama wali', nilai: k.isi['teks']!, ubah: (v) => tandai(() => k.isi['teks'] = v)),
            IsianPilihan(label: 'Penanggung jawab', nilai: k.isi['pj']!, isi: [('', 'Belum ditentukan', ''), for (final s in staf) ('${s['id']}', '${s['nama']}', '')], pilih: (v) => tandai(() => k.isi['pj'] = v)),
            IsianTanggal(label: 'Tenggat', nilai: k.isi['tenggat']!, ubah: (v) => tandai(() => k.isi['tenggat'] = v)),
          ]),
        ),
      TextButton.icon(key: const Key('keputusan-tambah'), onPressed: l.length >= 20 ? null : () => tandai(() => l.add(_baru())), icon: const Icon(Icons.add), label: const Text('Tambah keputusan')),
      const SizedBox(height: 6),
      IsianTeks(key: const Key('rapat-hadir'), label: 'Yang hadir', petunjuk: 'Boleh dikosongkan', maks: 300, contoh: 'Misal: Mudir, Wadir Tahfidz, wali asrama', nilai: hadir, ubah: (v) => tandai(() => hadir = v)),
      TombolUtama(key: const Key('rapat-simpan'), teks: ubah || r == null ? 'Simpan keputusan' : 'Tersimpan', ketuk: ubah ? _simpan : null),
    ]);
  }
}
