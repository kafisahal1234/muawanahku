// Impor jadwal mengajar dan data awal hafalan dari berkas atau teks tempelan (ImporJadwal dan ImporAwal di src/s_ai.js).
// Dibaca di HP ini tanpa AI. Hasilnya selalu diperiksa dulu, tidak pernah langsung tersimpan.
import 'package:flutter/foundation.dart' show compute;

import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'data_web.dart';
import 'gaya.dart';
import 'impor.dart';
import 'jadwal_inti.dart';
import 'jadwal_simpan.dart';
import 'layar_kurikulum.dart' show kelasSemua;
import 'layar_pengelolaan.dart' show kolTahfidz;
import 'material.dart';
import 'pilih_berkas.dart';
import 'pilih_santri.dart';
import 'tahfidz.dart' show posLabel;
import 'tema.dart';

/// Kartu memilih berkas atau menempel teks.
class _PilihDokumen extends StatefulWidget {
  const _PilihDokumen({required this.baca, required this.contoh, required this.kolom});
  final void Function(String nama, IsiDokumen isi) baca;
  final String contoh, kolom;

  @override
  State<_PilihDokumen> createState() => _PilihDokumenState();
}

class _PilihDokumenState extends State<_PilihDokumen> {
  bool tempel = false, sibuk = false;
  String teks = '';

  Future<void> _jalan(Future<(String, IsiDokumen)?> Function() f) async {
    if (sibuk) return;
    setState(() => sibuk = true);
    try {
      final d = await f();
      if (d != null && mounted) widget.baca(d.$1, d.$2);
    } catch (e) {
      debugPrint('impor: ${e is GagalBaca ? e : e.runtimeType}'); // isi dokumen tidak ikut tertulis di catatan HP
      if (mounted) pesan(context, e is GagalBaca ? e.pesan : 'Berkas tidak bisa dibaca.');
    } finally {
      if (mounted) setState(() => sibuk = false);
    }
  }

  Future<void> _berkas() => _jalan(() async {
        final b = await PilihBerkas.ambil('tabel');
        if (b == null) return null;
        final isi = PilihBerkas.uji != null || b.isi.length < 200000 ? bacaDokumen((b.nama, b.isi)) : await compute(bacaDokumen, (b.nama, b.isi));
        return (b.nama, isi);
      });

  @override
  Widget build(BuildContext context) => Kartu(anak: [
        DeretPilih<bool>(isi: const [(false, 'Pilih berkas'), (true, 'Tempel teks')], nilai: tempel, pilih: (v) => setState(() => tempel = v)),
        const SizedBox(height: 14),
        if (tempel) ...[
          IsianTeks(key: const Key('impor-teks'), label: 'Tempel isi dokumen', nilai: teks, baris: 8, contoh: widget.contoh, ubah: (v) => setState(() => teks = v)),
          TombolUtama(teks: 'Baca data', ikon: Icons.search, ketuk: teks.trim().isEmpty || sibuk ? null : () => _jalan(() async => ('teks tempelan', dariTeks(teks)))),
        ] else
          TombolUtama(teks: sibuk ? 'Membaca berkas…' : 'Pilih berkas Excel, Word, atau CSV', ikon: Icons.upload_file_outlined, ketuk: sibuk ? null : _berkas),
        const SizedBox(height: 12),
        Text(widget.kolom, style: const TextStyle(fontSize: 12.5, height: 1.45, color: Warna.redup)),
      ]);
}

// ================= DATA AWAL HAFALAN =================
class _Santri {
  _Santri(this.r, this.sid, this.st) : ikut = st == 'cocok' || st == 'cek';
  final BarisHafalan r;
  String sid, st;
  bool ikut;
}

class LayarImporAwal extends StatefulWidget {
  const LayarImporAwal({super.key});

  @override
  State<LayarImporAwal> createState() => _LayarImporAwalState();
}

class _LayarImporAwalState extends State<LayarImporAwal> {
  List<_Santri>? rows;
  String dok = '';

  void _baca(String nama, IsiDokumen d) {
    final l = cocokFormat(d.teks) ? bacaFormatHafalan(d.teks) : hafalanDariTabel(d.tabel);
    if (l.isEmpty) throw const GagalBaca('Tidak ada data santri yang terbaca dari dokumen ini.');
    final dipakai = <String>{};
    setState(() {
      dok = nama;
      rows = [for (final r in l) _cocok(r, dipakai)];
    });
  }

  /// Nama dicocokkan; santri di halaqah yang disebut di pesan didahulukan.
  static _Santri _cocok(BarisHafalan r, Set<String> dipakai) {
    var (best: s, sc: sc) = (best: null as Dok?, sc: 0.0);
    if (r.halaqah.isNotEmpty) {
      final h = L.daftarHalaqah.where((h) => mirip(r.halaqah, '${h['nama']}'.replaceFirst(RegExp(r'^Halaqah\s+', caseSensitive: false), '')) >= .7 || mirip(r.halaqah, L.pendek(h['guru'])) >= .7).firstOrNull;
      if (h != null) {
        final c = cocokkan(r.nama, L.santriHalaqahId(h['id']));
        if (c.sc >= .55) { s = c.best; sc = c.sc > .8 ? c.sc : .8; }
      }
    }
    if (s == null) {
      final c = cocokkan(r.nama, L.daftarSantri);
      if (c.sc >= .6) { s = c.best; sc = c.sc; }
    }
    if (s == null) return _Santri(r, '', 'tidak');
    return _Santri(r, '${s['id']}', !dipakai.add('${s['id']}') ? 'ganda' : sc >= .8 ? 'cocok' : 'cek');
  }

  Future<void> _simpan(List<_Santri> ikut) async {
    final kembar = {for (final x in ikut) x.sid}.length != ikut.length;
    if (kembar) return pesan(context, 'Ada santri yang terpilih dua kali. Periksa dulu yang bertanda ganda.');
    var quran = 0, iqro = 0;
    final ok = await simpan(context, () async {
      for (final x in [...ikut]) {
        final cap = {'oleh': Data.aktif!.id, 'ts': DateTime.now().millisecondsSinceEpoch, 'tgl': L.today()}, t = x.r.tahsin, a = x.r.awal;
        if (t != null) {
          await Simpan.tulis('tahsinAwal', x.sid, {'tingkat': 'iqra', 'jilid': t.jilid, 'hal': t.hal, 'awalSem': t.awalSem == null ? null : {'jilid': t.awalSem!.jilid, 'hal': t.awalSem!.hal}, 'lulus': t.lulus, 'ujian': t.hal >= L.iqraHal, ...cap});
          iqro++;
        } else if (a != null) {
          await Simpan.tulis('dataAwal', x.sid, {'selesai': a.selesai, 'aktif': a.aktif, 'baris': a.baris, 'awalSemHal': a.awalSemHal, 'totalLapor': a.totalLapor, ...cap});
          quran++;
        }
        x.ikut = false; // yang sudah tersimpan tidak dikirim lagi bila sisanya diulang
      }
      await Simpan.catat('ubah', 'dataAwal', 'impor', "Impor data awal: $quran santri Al-Qur'an, $iqro santri Iqro' dari $dok");
    }, "Tersimpan: $quran santri Al-Qur'an, $iqro santri Iqro'");
    if (!mounted) return;
    if (ok) return Navigator.pop(context);
    setState(() {});
    if (quran + iqro > 0) pesan(context, '${quran + iqro} santri sudah tersimpan. Tekan Simpan lagi untuk sisanya.');
  }

  @override
  Widget build(BuildContext context) {
    final l = rows, ikut = [for (final x in l ?? const <_Santri>[]) if (x.ikut && x.sid.isNotEmpty) x];
    return LayarData(
      judul: 'Unggah Data Awal',
      bantuan: 'imporAwal',
      sub: () => 'Dari pesan atau dokumen',
      kol: kolTahfidz,
      aksi: () => l == null ? null : TombolUtama(teks: 'Simpan ${ikut.length} santri', ketuk: ikut.isEmpty ? null : () => _simpan(ikut)),
      isi: (context) => l == null
          ? [
              const Petunjuk("Tempel pesan pendataan hafalan dari WhatsApp (boleh beberapa halaqah sekaligus), atau pilih berkas. Santri Al-Qur'an masuk ke Data Awal Hafalan, santri Iqro' masuk ke Tahsin."),
              _PilihDokumen(baca: _baca, contoh: '1. Nama santri\nHafalan Awal Semester : 7 Juz\nTotal Hafalan : 9 Juz 13 Halaman\nJuz Yang Sudah di Hafal : 29,30,1,2,3,4,5,6,7\nHafalan Sekarang : Juz 8 Halaman 14', kolom: 'Untuk tabel, pakai judul kolom: Nama, Juz selesai, Juz sedang, Halaman. Hasilnya diperiksa dulu sebelum disimpan. PDF dan foto belum bisa dibaca di aplikasi ini.'),
            ]
          : [
              Kartu(judul: 'Hasil bacaan', kanan: TextButton(onPressed: () => setState(() => rows = null), child: const Text('Ulangi')), anak: [
                DeretAngka([('Cocok', '${l.where((x) => x.st == 'cocok').length}', null, null), ('Perlu dicek', '${l.where((x) => x.st == 'cek' || x.st == 'ganda' || x.r.catatan.isNotEmpty).length}', null, 'gold'), ('Tidak ditemukan', '${l.where((x) => x.st == 'tidak').length}', null, null)]),
                const SizedBox(height: 10),
                Text('Dari $dok. Periksa yang bertanda kuning sebelum menyimpan.', style: const TextStyle(fontSize: 12.5, height: 1.4, color: Warna.redup)),
              ]),
              for (final (i, x) in l.indexed) _baris(i, x),
            ],
    );
  }

  Widget _baris(int i, _Santri x) {
    final a = x.r.awal, t = x.r.tahsin;
    final isi = t != null
        ? "Iqro' ${t.jilid} hal. ${t.hal}${t.awalSem == null ? '' : " · awal semester Iqro' ${t.awalSem!.jilid} hal. ${t.awalSem!.hal}"}${t.lulus.isEmpty ? '' : ' · lulus jilid ${t.lulus.join(', ')}'}"
        : 'Hafal ${a!.selesai.length} juz${a.selesai.isEmpty ? '' : ' (${a.selesai.join(', ')})'} · sedang ${posLabel(a.aktif, a.baris)}${a.awalSemHal == null ? '' : ' · awal semester ${teksHal(a.awalSemHal!)}'}';
    return Kartu(key: Key('impor-$i'), anak: [
      Row(children: [
        Expanded(child: Text(x.r.nama, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w700))),
        const SizedBox(width: 8),
        Pil(const {'cocok': 'Cocok', 'cek': 'Cek nama', 'ganda': 'Ganda'}[x.st] ?? 'Tidak ada', nada: const {'cocok': 'green', 'cek': 'gold', 'ganda': 'red'}[x.st] ?? 'muted'),
      ]),
      const SizedBox(height: 4),
      Text(isi, style: const TextStyle(fontSize: 13, height: 1.45)),
      for (final c in x.r.catatan) Padding(padding: const EdgeInsets.only(top: 4), child: Text(c, style: const TextStyle(fontSize: 12.5, height: 1.4, color: Wt(0xFF8A5A00)))),
      const SizedBox(height: 12),
      IsianPilihan(label: 'Disimpan untuk', contoh: 'Tidak dipakai', nilai: x.sid, isi: [('', 'Tidak dipakai', ''), for (final s in L.daftarSantri) ('${s['id']}', '${s['nama']}', 'Kelas ${s['kelas']}')], pilih: (v) => setState(() { x.sid = v; x.st = v.isEmpty ? 'tidak' : 'cocok'; x.ikut = v.isNotEmpty; })),
      BarisCentang(teks: 'Ikut disimpan', on: x.ikut && x.sid.isNotEmpty, ketuk: x.sid.isEmpty ? null : () => setState(() => x.ikut = !x.ikut)),
    ]);
  }
}

// ================= JADWAL MENGAJAR =================
class _Slot {
  _Slot(BarisJadwal r) : hari = r.hari, mulai = r.mulai, selesai = r.selesai, kelas = r.kelas, mapel = r.mapel, guru = r.guru, asal = r.asal;
  String hari, mulai, selesai, kelas, mapel, guru;
  final String asal;
  bool get siap => ![hari, mulai, selesai, kelas, mapel, guru].contains('') && selesai.compareTo(mulai) > 0;
  Dok get isi => {'hari': hari, 'kelas': kelas, 'mapel': mapel, 'guru': guru, 'mulai': mulai, 'selesai': selesai};
}

class LayarImporJadwal extends StatefulWidget {
  const LayarImporJadwal({super.key});

  @override
  State<LayarImporJadwal> createState() => _LayarImporJadwalState();
}

class _LayarImporJadwalState extends State<LayarImporJadwal> {
  List<_Slot>? rows;
  String dok = '';
  bool kosongkan = false;

  static List<Dok> get _guru => [for (final s in L.daftarStaf) if (L.peran(s).contains('guru_mapel')) s];

  void _baca(String nama, IsiDokumen d) {
    final l = jadwalDariTabel(d.tabel, kelas: kelasSemua, guru: _guru, pengampu: (m, k) => '${L.pengampu(m, k)?['id'] ?? ''}', jamHari: jamHari);
    if (l.isEmpty) throw const GagalBaca('Tidak ada jadwal yang terbaca.');
    setState(() {
      dok = nama;
      rows = [for (final r in l) _Slot(r)];
    });
  }

  /// Guru yang sama di dua kelas, atau satu kelas dua mapel, pada jam yang sama di dokumen ini.
  bool _bentrok(_Slot r) => r.siap && rows!.any((x) => !identical(x, r) && x.siap && tabrak(x.isi, r.isi));

  Future<void> _simpan(List<_Slot> siap) async {
    if (siap.any((r) => siap.any((x) => !identical(x, r) && x.kelas == r.kelas && tabrak(x.isi, r.isi)))) return pesan(context, 'Ada kelas yang mendapat dua mapel pada jam yang sama. Perbaiki dulu yang bertanda bentrok.');
    final lama = L.jadwalAll, pakai = <Object?>{};
    final ok = await simpan(context, () async {
      // pelajaran lama di kelas dan jam yang sama diganti oleh isi dokumen
      for (final r in siap) {
        final x = r.isi, kena = [for (final j in lama) if (!pakai.contains(j['id']) && j['kelas'] == x['kelas'] && tabrak(j, x)) j];
        pakai.addAll(kena.map((j) => j['id']));
        for (final j in kena.skip(1)) {
          await hapusJadwal(j);
        }
        await simpanJadwal(kena.firstOrNull, x);
      }
      if (kosongkan) {
        for (final j in lama) {
          if (!pakai.contains(j['id'])) await hapusJadwal(j);
        }
      }
      await Simpan.catat('ubah', 'jadwal', 'impor', 'Impor jadwal mengajar dari $dok: ${siap.length} pelajaran');
    }, '${siap.length} jadwal disimpan');
    if (ok && mounted) Navigator.pop(context);
  }

  @override
  Widget build(BuildContext context) {
    final l = rows, siap = [for (final r in l ?? const <_Slot>[]) if (r.siap) r];
    return LayarData(
      judul: 'Impor Jadwal',
      bantuan: 'imporJadwal',
      sub: () => 'Dari Excel, Word, atau CSV',
      kol: const ['jadwal', 'staffEdit', 'kalender'],
      aksi: () => l == null ? null : TombolUtama(teks: 'Simpan ${siap.length} jadwal', ketuk: siap.isEmpty ? null : () => _simpan(siap)),
      isi: (context) => l == null
          ? [
              const Petunjuk('Pilih berkas jadwal, periksa hasil bacaannya, lalu simpan. Guru yang tidak tertulis diisi dari guru pengampu kelas itu.'),
              _PilihDokumen(baca: _baca, contoh: 'Hari;Jam;Kelas;Mapel;Guru\nSenin;07.30-09.00;7;Fiqih;\nSenin;Jam 2;8;IT;', kolom: 'Pakai tabel dengan judul kolom: Hari, Jam, Kelas, Mapel, Guru. Satu baris untuk satu pelajaran. Jam boleh ditulis 07.30-09.00 atau Jam 1. PDF dan foto belum bisa dibaca di aplikasi ini.'),
            ]
          : [
              Kartu(judul: 'Hasil bacaan', kanan: TextButton(onPressed: () => setState(() => rows = null), child: const Text('Ulangi')), anak: [
                DeretAngka([('Siap disimpan', '${siap.length}', null, null), ('Perlu dilengkapi', '${l.length - siap.length}', null, 'gold')]),
                const SizedBox(height: 6),
                BarisCentang(teks: 'Kosongkan jadwal lama yang tidak ada di dokumen', on: kosongkan, ketuk: () => setState(() => kosongkan = !kosongkan)),
              ]),
              for (final h in [...hariKbm, ''])
                if (l.any((r) => r.hari == h)) Kartu(judul: h.isEmpty ? 'Hari belum dikenali' : h, anak: [for (final (i, r) in l.indexed) if (r.hari == h) _baris(i, r)]),
            ],
    );
  }

  Widget _baris(int i, _Slot r) {
    final b = _bentrok(r);
    return BarisDaftar(
      key: Key('slot-$i'),
      polos: true,
      judul: '${r.mulai.isEmpty || r.selesai.isEmpty ? (r.mulai.isEmpty ? 'Jam ?' : r.mulai) : teksJam(r.isi)} · Kelas ${r.kelas.isEmpty ? '?' : r.kelas}',
      ket: '${mapelBawaan[r.mapel] ?? 'Mapel belum dikenali'} · ${r.guru.isEmpty ? 'guru belum dikenali' : L.pendek(r.guru)}${r.siap ? '' : '\nDokumen: ${r.asal}'}',
      kanan: Pil(b ? 'Bentrok' : r.siap ? 'Siap' : 'Lengkapi', nada: b ? 'red' : r.siap ? 'green' : 'gold'),
      ketuk: () => _ubah(r),
    );
  }

  Future<void> _ubah(_Slot r) => lembar<void>(context, 'Perbaiki jadwal', (c, set) {
        void u(void Function() f) {
          set(f);
          setState(() {});
        }

        return [
          Text('Di dokumen: ${r.asal}', style: const TextStyle(fontSize: 13, color: Warna.redup)),
          const SizedBox(height: 12),
          IsianPilihan(label: 'Hari', nilai: r.hari, isi: [for (final h in hariKbm) (h, h, '')], pilih: (v) => u(() => r.hari = v)),
          Row(children: [
            Expanded(child: IsianJam(label: 'Jam mulai', contoh: 'Mulai', nilai: r.mulai, ubah: (v) => u(() => r.mulai = v))),
            const SizedBox(width: 8),
            Expanded(child: IsianJam(label: 'Jam selesai', contoh: 'Selesai', nilai: r.selesai, awal: r.mulai.isEmpty ? '07.30' : r.mulai, ubah: (v) => u(() => r.selesai = v))),
          ]),
          if (r.mulai.isNotEmpty && r.selesai.isNotEmpty && r.selesai.compareTo(r.mulai) <= 0) const Padding(padding: EdgeInsets.only(top: 6), child: Text('Jam selesai harus sesudah jam mulai', style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: Warna.lewat))),
          const SizedBox(height: 14),
          IsianPilihan(label: 'Kelas', nilai: r.kelas, isi: [for (final k in kelasSemua) (k, 'Kelas $k', '')], pilih: (v) => u(() => r.kelas = v)),
          IsianPilihan(label: 'Mata pelajaran', nilai: r.mapel, isi: [for (final m in mapelBawaan.entries) (m.key, m.value, '')], pilih: (v) => u(() => r.mapel = v)),
          IsianPilihan(label: 'Guru', nilai: r.guru, isi: [for (final s in _guru) ('${s['id']}', '${s['nama']}', '')], pilih: (v) => u(() => r.guru = v)),
          TombolUtama(teks: 'Selesai', ketuk: () async => Navigator.pop(c)),
          const SizedBox(height: 8),
          TombolUtama(teks: 'Lewati baris ini', garis: true, merah: true, ikon: Icons.close, ketuk: () async { setState(() => rows!.remove(r)); Navigator.pop(c); }),
        ];
      });
}
