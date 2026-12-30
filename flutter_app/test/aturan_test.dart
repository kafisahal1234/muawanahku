// Membandingkan lib/aturan.dart dengan hasil src/logic.js (test/acuan_aturan.json, dibuat uji/acuan_aturan.mjs).
import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/absen.dart';
import 'package:muawanahqu/beranda.dart' show butirCeklis;
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/evaluasi.dart';
import 'package:muawanahqu/jejak.dart';
import 'package:muawanahqu/kinerja.dart';
import 'package:muawanahqu/laporan.dart';
import 'package:muawanahqu/layar_santri.dart' show lencanaSantri;
import 'package:muawanahqu/pantau.dart';
import 'package:muawanahqu/rencana.dart';
import 'package:muawanahqu/tahfidz.dart';

void main() {
  final j = jsonDecode(File('test/acuan_aturan.json').readAsStringSync()) as Map<String, dynamic>;
  final h = j['hasil'] as Map<String, dynamic>;
  setUp(() {
    L.tglUji = h['hari'] as String;
    Toko.i.isiUji({
      for (final e in (j['data'] as Map).entries) '${e.key}': {for (final d in (e.value as Map).entries) '${d.key}': (d.value as Map).cast<String, dynamic>()}
    });
  });
  void sama(Object? dapat, Object? harus, String apa) => expect(jsonDecode(jsonEncode(dapat)), harus, reason: apa);

  final rg = <String, Rentang Function()>{
    'pekanan': () => L.periodeRange('pekanan'),
    'bulanan': () => L.periodeRange('bulanan'),
    'semester': () => L.periodeRange('semester'),
    'lalu': () => L.periodeRange('semester', '2026-12-01'),
  };
  List<Object?> kh(Hadir c) => [c.h, c.s, c.i, c.a, c.sesi, c.pct];

  test('kalender, semester, dan target sama dengan web', () {
    sama([L.kodeSemester(), L.akhiranSemester(), L.labelSemester()], h['kode'], 'kode semester');
    for (final e in rg.entries) {
      final r = e.value();
      sama([
        r.dari, r.sampai, r.label,
        for (final p in ['29', '21']) for (final k in ['halaqah', 'kbm', 'mutabaah']) L.hariAktifDalam(r, k, p).length,
        L.targetBaris(r, '29').baris, L.targetBaris(r, '21').hari,
      ], (h['rentang'] as Map)[e.key], e.key);
    }
  });

  test("libur: sesi, butir mutaba'ah, dan ceklis tiap tanggal sama dengan web", () {
    final l = h['harian'] as Map;
    expect(l.length, greaterThan(60));
    for (final e in l.entries) {
      final [t, p] = (e.key as String).split('|');
      final mut = L.hariAktif(t, 'mutabaah', p);
      sama([
        L.sesiJalan(t, p), mut, L.hariAktif(t, 'kbm', p), [for (final (n, i) in L.ibadah(t, p)) [n, i]], L.ibadah(t, p, {'ibadah': const []}).length,
        butirCeklis(t, L.sesiJalan(t, p), mut).keys.toList()..sort(),
      ], e.value, e.key as String);
      expect(sesiAktif(DateTime.parse('${t}T00:00:00Z'), p, L.kalender).sesi, L.sesiJalan(t, p));
    }
  });

  test('hafalan, tahsin, nilai, dan ujian sama dengan web', () {
    final m = h['mapel'] as String;
    expect(L.nilaiKey(m, '8'), h['kunciNilai']);
    for (final e in (h['santri'] as Map).entries) {
      final s = L.santri(e.key)!, o = e.value as Map;
      final x = L.hafal(s), c = L.capaianJuz(s), cs = L.capaianSemester(s), t = L.tahsinStatus(s), n = L.nilaiAkhir(e.key, m)!, a = L.alpaBeruntun(s);
      sama([x.selesai, x.aktif, x.baris, x.khatam, x.belumTasmi], o['hafalan'], 'hafalan ${e.key}');
      sama([c.juz, c.pct, c.tercapai, c.kurang], o['capaian'], 'capaian ${e.key}');
      sama([cs.baris, cs.juzBaru, cs.setor], o['semester'], 'semester ${e.key}');
      expect(x.jumlah, o['jumlah']);
      sama(t == null ? null : [t.label, t.pct, t.siapUjian, t.gagal, t.halSemester], o['tahsin'], 'tahsin ${e.key}');
      sama([n.pj, n.uts, n.uas, n.pas, n.rataAspek, n.hadir, n.akhir], o['nilai'], 'nilai ${e.key}');
      sama(L.kurangNilai(e.key, m), o['kurang'], 'kurang ${e.key}');
      sama([for (final k in L.kurangRapor(e.key)) [k.id, k.kurang]], o['kurangRapor'], 'rapor ${e.key}');
      sama([a.n, a.dari], o['alpa'], 'alpa ${e.key}');
      sama([for (final r in L.murojaahJuz(s)) [r.juz, r.tgl, r.hari]], o['murojaah'], 'murojaah ${e.key}');
      sama([for (final r in L.salahSantri(e.key)) [r.nama, r.n]], o['salah'], 'salah ${e.key}');
      sama([
        for (final jn in ['mid', 'smt']) [for (final (juz, l) in L.materiUjian(s, jn)) [juz, [for (final (k, nm) in l) [k, nm]]]]
      ], o['ujian'], 'ujian ${e.key}');
    }
  });

  test('libur di pantauan hafalan, rencana pekan, lencana, dan kabar wali sama dengan web', () {
    Object? pt(Tertinggal? x) => x == null ? null : [x.pct, x.dapat, x.target, x.hari, x.turun, x.kurang, x.sebab, x.skor];
    for (final e in (h['santri'] as Map).entries) {
      final s = L.santri(e.key)!, o = e.value as Map, r = rencanaSantri(s);
      sama(pt(tertinggal(s)), o['tertinggal'], 'tertinggal ${e.key}');
      sama(r == null ? null : [r.baris, r.murojaah, r.dapat, r.sudah.toList()..sort()], o['rencana'], 'rencana ${e.key}');
      sama([for (final x in lencanaSantri(s)) [x.judul, x.dapat, x.dapat ? '' : x.kurang]], o['lencana'], 'lencana ${e.key}');
      sama({for (final q in rg.entries) q.key: [for (final j in ['halaqah', 'kbm', 'asrama']) L.hariAktifDalam(q.value(), j, L.pondokSantriDok(s)).isNotEmpty]}, o['wali'], 'wali ${e.key}');
    }
    final d = jsonDecode(jsonEncode(j['data'])) as Map;
    (d['setoran'] as Map).removeWhere((_, x) => '${x['tanggal']}'.compareTo('${h['potong']}') >= 0);
    for (final x in (d['absenHalaqah'] as Map).values) {
      if ('${x['tanggal']}'.compareTo('2027-02-08') >= 0) x['status'] = {for (final k in (x['status'] as Map).keys) k: 'A'};
    }
    Toko.i.isiUji({for (final e in d.entries) '${e.key}': {for (final x in (e.value as Map).entries) '${x.key}': (x.value as Map).cast<String, dynamic>()}});
    for (final e in (h['tertinggal'] as Map).entries) {
      if (L.iqra(L.santri(e.key)!)) continue; // masih Iqro': tidak dinilai di layar mana pun
      sama(pt(tertinggal(L.santri(e.key)!)), e.value, 'tertinggal sesudah berhenti setor ${e.key}');
    }
  });

  test('rekap per periode sama dengan web', () {
    for (final e in (h['santri'] as Map).entries) {
      final s = L.santri(e.key)!;
      for (final q in rg.entries) {
        final r = q.value(), o = ((e.value as Map)['rg'] as Map)[q.key] as Map, apa = '${e.key} ${q.key}';
        final td = L.tahfidzDalam(e.key, r), hd = L.hafalanDalam(e.key, r), mp = L.mutPersen(s, r), iz = L.izinDalam(e.key, r), pl = L.pelanggaranDalam(e.key, r);
        sama(kh(td.kh), o['hq'], 'halaqah $apa');
        sama(kh(L.kehadiranKelas(e.key, null, r)), o['kl'], 'kelas $apa');
        sama([td.zBaris, td.zHari, td.zSetor, td.muro, td.muroHal, td.muroNilai, td.manzil, td.tasmiLulus, td.tasmiUji, td.tahsin, td.tahsinHal], o['td'], 'tahfidz $apa');
        sama([hd.baris, hd.setor, hd.hari], o['hd'], 'hafalan $apa');
        sama([mp.ibadah, mp.adab, mp.hari, mp.isi, mp.dikecualikan, mp.menyusul], o['mp'], 'mutabaah $apa');
        sama([iz.n, iz.telat], o['iz'], 'izin $apa');
        sama([pl.ringan, pl.sedang, pl.berat, pl.poinRingan, pl.poinSB], o['pl'], 'pelanggaran $apa');
      }
    }
    for (final e in (h['halaqah'] as Map).entries) {
      sama([for (final q in rg.values) () { final x = L.kinerjaHalaqah(e.key, q()); return [x.sesi, x.isi, x.pct]; }()], e.value, 'kinerja ${e.key}');
    }
    for (final e in (h['kelas'] as Map).entries) {
      sama([for (final q in rg.values) () { final x = L.kinerjaMapel(null, q(), kelas: '${e.key}'); return [x.sesi, x.absen, x.jurnal, x.pct, x.pctJ]; }()], e.value, 'kinerja kelas ${e.key}');
    }
  });

  Pengguna akun(String id) {
    final s = L.staf(id)!;
    return Pengguna(id: id, wali: false, nama: '', keterangan: '', menu: const [], tab: const [], peran: L.peran(s), pondok: s['pondok'] as String?, mudirPondok: s['mudirPondok'] as String?, ajar: L.ajar(s));
  }

  test('evaluasi (laporan dan rekap) sama dengan web', () {
    pasangKinerja();
    Data.aktif = akun('yudistira');
    final pasang = [for (final x in h['pasang'] as List) ('${(x as List)[0]}', '${x[1]}')], staf = [for (final g in ['yudistira', 'izzudin', 'kaafi', 'rangga']) if (L.staf(g) != null) L.staf(g)!];
    for (final k in ['pekanan', 'bulanan', 'semester']) {
      final r = rg[k]!();
      final hitung = <String, Ev Function(Rentang)>{
        'tahfidz': (x) => evTahfidz(L.daftarSantri, x),
        'asrama': (x) => evAsrama(L.daftarSantri, x),
        'kesantrian': (x) => evKesantrian(L.daftarSantri, x),
        'mapel': (x) => evMapel(pasang, x, nilai: k == 'semester'),
        'kinerja': (x) => evKinerja(staf, x),
        'ananda': (x) => evAnanda(L.daftarSantri[1], x),
      };
      for (final e in hitung.entries) {
        final ev = denganLalu(e.value, k, r), o = ((h['evaluasi'] as Map)[k] as Map)[e.key] as Map, apa = '${e.key} $k';
        sama(ev.kosong, o['kosong'], 'kosong $apa');
        sama([for (final x in ev.ringkas) [x.k, x.label, x.v, x.teks, x.ket, x.nada, x.lalu, x.laluLabel, selisihTeks(x, ev.laluLabel ?? 'periode lalu')]], o['angka'], 'angka $apa');
        sama(ev.kesimpulan, o['kesimpulan'], 'kesimpulan $apa');
        sama([for (final x in ev.perhatian) [x.id, x.nama, x.sub, x.isu, x.pj, x.pondok]], o['perhatian'], 'perhatian $apa');
        sama([for (final x in ev.baik) [x.id, x.nama, x.t]], o['baik'], 'baik $apa');
        sama(ev.kol, o['kol'], 'kolom $apa');
        sama([for (final b in ev.baris) [for (final x in b) '$x']], [for (final b in o['baris'] as List) [for (final x in b as List) '$x']], 'rincian $apa');
        expect(ev.catatan, o['catatan'], reason: 'catatan $apa');
        sama(ev.perhatianLalu == null ? null : [ev.perhatianLalu!.kunci, ev.perhatianLalu!.butir.length], o['lalu'], 'periode lalu $apa');
      }
    }
  });

  test('ceklis musyrif, kinerja, dan jadwal laporan sama dengan web', () {
    for (final e in (h['khidmah'] as Map).entries) {
      final x = rekapKhidmah(e.key, rg['bulanan']!());
      sama([x.hari, x.hariIsi, x.dikecualikan, x.pct, {for (final b in x.butir.entries) b.key: [b.value.$1, b.value.$2]}], e.value, 'ceklis ${e.key}');
    }
    for (final e in (h['kinerja'] as Map).entries) {
      final [id, ym] = '${e.key}'.split('|');
      final x = nilaiKinerjaStaf(L.staf(id)!, ym)!, o = e.value as Map;
      sama({for (final p in x.hasil.entries) p.key: p.value == null ? null : [p.value!.$1, p.value!.$2]}, o['hasil'], 'perilaku ${e.key}');
      sama([x.total, x.dasar, x.lalu, x.poros, x.otomatis], [o['total'], o['dasar'], o['lalu'], o['poros'], o['otomatis']], 'kinerja ${e.key}');
    }
    sama([for (final x in daftarTerbit()) [x.id, x.judul, x.label, x.terbit]], h['terbit'], 'terbit');
  });

  test('catatan perubahan: kolom teknis dibuang, isi bertingkat diuraikan', () {
    expect(bandingkan({'pts': {'a': 70}, 'ts': 1, 'guru': 'x'}, {'pts': {'a': 80, 'b': 60}, 'ts': 2, 'guru': 'y'}, 'nilaiMapel'), [
      {'k': 'pts.a', 'a': '70', 'b': '80'},
      {'k': 'pts.b', 'a': '', 'b': '60'},
    ]);
    expect(samaIsi({'a': 1.0, 'b': [1]}, {'b': [1], 'a': 1}), isTrue);
    expect(fmtBaris(315), '1 juz 1 hal.');
    expect(fmtAngka(1234.5), '1.234,5');
    expect(juzBaris(30), 345);
  });
}
