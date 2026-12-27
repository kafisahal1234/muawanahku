// Nilai ujian tahfidz tengah dan akhir semester (UjianList dan Ujian di src/s_tahfidz.js).
import 'package:flutter/material.dart';

import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'data_web.dart';
import 'gaya.dart';
import 'tema.dart';

const _kol = ['santriEdit', 'staffEdit', 'halaqahEdit', 'asramaEdit', 'kalender', 'setoran', 'dataAwal', 'tahsin', 'tahsinAwal', 'nilaiTahfidz'];

/// "Juz 30, 29, 1–6"; Juz 29/30 yang belum utuh: "30 (12 surah)".
String ringkasMateri(List<(int, List<(String, String)>)> mt) {
  final lb = <String>[], lain = <int>[];
  for (final (j, it) in mt) {
    j >= 29 ? lb.add(it.length == surahAkhirBaris[j]!.length ? '$j' : '$j (${it.length} surah)') : lain.add(j);
  }
  for (var i = 0; i < lain.length;) {
    var k = i;
    while (k + 1 < lain.length && lain[k + 1] == lain[k] + 1) {
      k++;
    }
    lb.add(k > i ? '${lain[i]}–${lain[k]}' : '${lain[i]}');
    i = k + 1;
  }
  return 'Juz ${lb.join(', ')}';
}

num? _angka(Object? v) => v is num ? v : num.tryParse('$v');

class LayarUjianTahfidz extends StatefulWidget {
  const LayarUjianTahfidz({super.key, required this.halaqah});
  final String halaqah;

  @override
  State<LayarUjianTahfidz> createState() => _LayarUjianTahfidzState();
}

class _LayarUjianTahfidzState extends State<LayarUjianTahfidz> {
  String jenis = 'mid';

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Nilai Mid/Semester',
        bantuan: 'ujianList',
        kol: _kol,
        sub: () => 'Ujian tahfidz · ${L.halaqah(widget.halaqah)?['nama'] ?? ''}',
        bawah: () => DeretPilih<String>(diKepala: true, isi: const [('mid', 'Mid semester'), ('smt', 'Akhir semester')], nilai: jenis, pilih: (v) => setState(() => jenis = v)),
        kunciIsi: const Key('ujian-isi'),
        isi: (context) {
          final l = L.santriHalaqahId(widget.halaqah);
          return [
            const Catatan('Juz 29–30 dinilai per surah, juz lain per juz. Nilai masuk rapor otomatis.'),
            if (l.isEmpty)
              const Keadaan('Belum ada santri di halaqah ini.')
            else
              Kartu(anak: [
                for (final s in l)
                  () {
                    final v = [for (final x in ((L.get('nilaiTahfidz', L.idUjian(s['id']))?[jenis] as Map?) ?? const {}).values) if (_angka(x) != null) _angka(x)!], mt = L.materiUjian(s, jenis), r = rata(v);
                    return BarisDaftar(
                      key: Key('ujian-${s['id']}'),
                      judul: '${s['nama']}',
                      ket: mt.isEmpty ? 'Belum ada hafalan untuk dinilai' : 'Dinilai: ${ringkasMateri(mt)}',
                      kanan: r == null ? const Pil('Belum', nada: 'muted') : Pil('Rata $r', nada: r >= L.kkmNilai ? 'green' : 'red'),
                      ketuk: () => buka(context, LayarUjianIsi(sid: '${s['id']}', jenis: jenis)),
                    );
                  }(),
              ]),
          ];
        },
      );
}

class LayarUjianIsi extends StatefulWidget {
  const LayarUjianIsi({super.key, required this.sid, required this.jenis});
  final String sid, jenis;

  @override
  State<LayarUjianIsi> createState() => _LayarUjianIsiState();
}

class _LayarUjianIsiState extends State<LayarUjianIsi> {
  Map<String, dynamic>? v;

  @override
  Widget build(BuildContext context) => LayarData(
        judul: widget.jenis == 'mid' ? 'Nilai Mid Semester' : 'Nilai Akhir Semester',
        bantuan: 'ujian',
        kol: _kol,
        sub: () => '${L.santri(widget.sid)?['nama'] ?? ''}',
        kunciIsi: const Key('ujian-form'),
        aksi: () {
          final s = L.santri(widget.sid);
          if (s == null || L.materiUjian(s, widget.jenis).isEmpty) return null;
          return TombolUtama(
            teks: 'Simpan nilai',
            ketuk: () async {
              final isi = {'sem': L.kodeSemester(), widget.jenis: v, 'santri': widget.sid, 'ts': DateTime.now().millisecondsSinceEpoch, 'oleh': Data.aktif!.id};
              if (await simpan(context, () => Simpan.tulis('nilaiTahfidz', L.idUjian(widget.sid), isi, gabung: true, ket: 'Nilai ujian tahfidz ${s['nama']}'), 'Nilai ujian tersimpan') && context.mounted) Navigator.pop(context);
            },
          );
        },
        isi: (context) {
          final s = L.santri(widget.sid);
          if (s == null) return const [Keadaan('Santri tidak ditemukan.')];
          final n = v ??= {...?((L.get('nilaiTahfidz', L.idUjian(widget.sid))?[widget.jenis] as Map?)?.cast<String, dynamic>())}, mt = L.materiUjian(s, widget.jenis);
          if (mt.isEmpty) return [Keadaan(widget.jenis == 'mid' ? 'Belum ada hafalan sampai tanggal mid semester.' : 'Belum ada hafalan semester ini.')];
          return [
            for (final (j, it) in mt)
              Kartu(judul: 'Juz $j', kanan: const Text('Nilai · Predikat', style: TextStyle(fontSize: 12.5, color: Warna.redup)), anak: [
                for (final (k, lab) in it)
                  Padding(
                    padding: const EdgeInsets.symmetric(vertical: 5),
                    child: Row(children: [
                      Expanded(child: Text(lab, style: const TextStyle(fontSize: 14.5, fontWeight: FontWeight.w600))),
                      KotakAngka(key: Key('nilai-$k'), nilai: _angka(n[k]), label: 'Nilai $lab', ubah: (x) => setState(() => n[k] = x ?? '')),
                      SizedBox(width: 38, child: Text(_angka(n[k]) == null ? '—' : L.predikat(_angka(n[k])).h, textAlign: TextAlign.center, style: const TextStyle(fontWeight: FontWeight.w700, color: Warna.hijau))),
                    ]),
                  ),
              ]),
          ];
        },
      );
}
