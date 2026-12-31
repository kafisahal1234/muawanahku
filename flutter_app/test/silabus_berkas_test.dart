// Pembaca berkas silabus di HP dibandingkan dengan hasil web untuk berkas contoh fiktif yang sama (uji/acuan_silabus.mjs).
import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/silabus_baca.dart';
import 'package:muawanahqu/silabus_berkas.dart';

Object _petak(Blok b) {
  if (b.teks != null) return {'jenis': 'teks', 'baris': [for (final x in b.teks!) x.t]};
  final sel = <String>[], no = <Sel, int>{};
  return {
    'jenis': 'tabel',
    'baris': [for (final r in b.baris) [for (final s in r) s == null ? -1 : no.putIfAbsent(s, () { sel.add(s.t); return sel.length - 1; })]],
    'sel': sel,
  };
}

void main() {
  final folder = Platform.environment['CONTOH'] ?? '../test/contoh/silabus', acuan = jsonDecode(File(Platform.environment['ACUAN'] ?? 'test/acuan_silabus.json').readAsStringSync()) as Map<String, dynamic>;
  // di web "لا" dari PDF terbaca "ال" karena pustakanya; di HP dibetulkan
  String arab(String t) => t.replaceAll('لا', 'ال');
  Object? rata(Object? x) => x is Map ? {for (final e in x.entries) e.key: rata(e.value)} : x is List ? [for (final y in x) rata(y)] : x is String ? arab(x) : x;

  for (final MapEntry(key: nama, value: a0) in acuan.entries) {
    test(nama, () {
      final a = a0 as Map<String, dynamic>, isi = (nama, File('$folder/$nama').readAsBytesSync());
      if (a.containsKey('galat')) {
        expect(() => bacaSilabus(isi), throwsA(isA<GalatSilabus>().having((g) => (g.judul, g.saran), 'pesan', (a['galat'], a['saran']))));
        return;
      }
      final b = bacaSilabus(isi);
      final harap = [for (final x in a['blok'] as List) x['jenis'] == 'teks' ? {'jenis': 'teks', 'baris': [for (final t in x['baris'] as List) t['t']]} : {'jenis': 'tabel', 'baris': x['baris'], 'sel': x['sel']}];
      expect(rata([for (final x in b.blok) _petak(x)]), rata(harap));
      expect((b.sebagian, b.terpotong), (a['sebagian'], a['terpotong']));
      final h = bacaBlok(b.blok);
      expect((h.jenis, h.mapel, h.smt, h.kelas?.n, h.kelas?.h), (a['jenis'], a['mapel'], a['smt'], a['kelas']?['n'], a['kelas']?['h']));
      expect(
        rata([for (final x in h.bagian) {'id': x.id, 'nama': x.nama, if (!x.daftar) 'judul': x.judul, if (!x.daftar) 'peta': x.peta, if (!x.daftar) 'kolom': [for (final k in x.kolom) [k.k, k.judul, k.contoh]], if (x.daftar) 'awal': x.awal, if (x.daftar) 'tingkat': [for (final t in x.tingkat) [t.d, t.n, t.contoh]]}]),
        rata([for (final x in a['bagian'] as List) {'id': x['id'], 'nama': x['nama'] ?? '', if (x['judul'] != null) 'judul': x['judul'], if (x['peta'] != null) 'peta': x['peta'], if (x['kolom'] != null) 'kolom': [for (final k in x['kolom'] as List) [k['k'], k['judul'], k['contoh']]], if (x['awal'] != null) 'awal': x['awal'], if (x['tingkat'] != null) 'tingkat': [for (final t in x['tingkat'] as List) [t['d'], t['n'], t['contoh']]]}]),
      );
      for (final s in a['susun'] as List) {
        final o = (s['opsi'] as Map).cast<String, dynamic>(), pakai = pilihAwal(h, '${s['kelas']}'), w = s['hasil'] as Map;
        expect(pakai, s['pakai']);
        final r = susunMateriBerkas(h, OpsiSilabus(pakai: pakai, jumlahPekan: 25, smt: o['smt'] as String? ?? '', jpPer: o['jpPer'] as int? ?? 0, pecah: o['pecah'] == true, otomatis: o['pekan'] == 'otomatis', tingkat: o['tingkat'] as int? ?? 0, pecahBaris: {...?(o['pecahBaris'] as List?)?.cast<int>()}));
        expect(
          rata([for (final x in r.butir) [x.kunci, x.bab, x.materi, x.tujuan, x.jp, x.pekan, x.asli, x.pasti, x.rincian, x.pekanAsli, x.pecahan, x.tanda.toList()]]),
          rata([for (final x in w['butir'] as List) [x['kunci'], x['bab'], x['materi'], x['tujuan'], x['jp'], x['pekan'] == '' ? 0 : x['pekan'], x['asli'], x['pasti'], x['rincian'], x['pekanAsli'], x['pecahan'] ?? 0, x['tanda']]]),
          reason: '$o',
        );
        expect(rata([for (final x in r.lompat) [x.t, x.sebab]]), rata([for (final x in w['lompat'] as List) [x['t'], x['sebab']]]));
        expect((r.dua, r.ganjil, r.genap, r.smtBerkas, r.pekanAda, r.pekanBisa, r.pekanDipakai, r.tanyaJp, r.satuan, arab(r.contohWaktu), r.nPecah),
            (w['dua'], w['jumlahSmt']['ganjil'], w['jumlahSmt']['genap'], w['smtBerkas'], w['pekan']['ada'], w['pekan']['bisa'], w['pekan']['dipakai'], w['tanyaJp'], w['satuan'], arab('${w['contohWaktu']}'), w['nPecah']));
      }
    });
  }
}
