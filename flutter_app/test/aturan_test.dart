// Membandingkan lib/aturan.dart dengan hasil src/logic.js (test/acuan_aturan.json, dibuat uji/acuan_aturan.mjs).
import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/absen.dart';
import 'package:muawanahqu/asal_nilai.dart';
import 'package:muawanahqu/aturan_nilai.dart';
import 'package:muawanahqu/beranda.dart' show butirCeklis;
import 'package:muawanahqu/cara_nilai_web.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/data_web.dart' show butirAdab;
import 'package:muawanahqu/evaluasi.dart';
import 'package:muawanahqu/jejak.dart';
import 'package:muawanahqu/kinerja.dart';
import 'package:muawanahqu/laporan.dart';
import 'package:muawanahqu/layar_kurikulum.dart' show NilaiRanking, bobotRanking, nilaiRanking, susunRanking;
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
  num bul(num x) => (x * 1000000).round() / 1000000;
  List<Object?> kh(Hadir c, [int? sesi]) => [c.h, c.t, c.s, c.i, c.a, sesi ?? c.sesi, c.bagi, bul(c.dapat), c.pct, c.cukup, c.teks('halaqah')];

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
        sama([mp.ibadah, mp.adab, mp.hari, mp.isi, mp.dikecualikan, mp.menyusul, bul(mp.potong), [bul(mp.nIbadah.$1), mp.nIbadah.$2], [mp.nAdab.$1, mp.nAdab.$2], L.mutKurang((hari: mp.hari, isi: mp.isi))], o['mp'], 'mutabaah $apa');
        final pb = L.mutPerButir(s, r);
        sama([pb.hari, pb.isi, pb.ibadah, pb.adab], o['pb'], 'per butir $apa');
        sama(L.hadirMapel(e.key, L.mapelKelas('${s['kelas']}'), r), o['hm'], 'gabungan mapel $apa');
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

  test('Terlambat, surat izin, dan butir ibadah tiap hari sama dengan web', () {
    final ids = (h['santri'] as Map).keys.toList();
    for (final e in (h['status'] as Map).entries) {
      final t = e.key as String;
      sama([
        for (final id in ids)
          [
            for (final se in sesiHalaqah) L.statusHalaqah(L.santri(id)!, t, se), //
            [for (final j in L.jadwalPada(t)) if (j['kelas'] == L.santri(id)!['kelas']) L.statusKelas(id, j, t)],
            L.suratPenuh(L.santri(id)!, t) != null,
            [for (final x in L.nilaiIbadah(L.santri(id)!, t, L.get('mutabaah', '${id}_$t'))) [x.nama, x.i, x.nilai]],
          ]
      ], e.value, 'status $t');
      sama(kh(L.hadirHari(t, L.daftarSantri), 0), (h['hadirHari'] as Map)[t], 'hari ini $t');
    }
  });

  // jam pelajaran 10.15: keluar pukul 16.00 tidak mengubah kelas pagi itu, keluar pukul 08.00 mengubahnya
  test('surat izin mengikuti jam pelajaran', () {
    final t = [for (var i = 0; i < 40; i++) L.addDays('2027-01-04', i)].firstWhere((t) => L.jadwalPada(t).any((j) => j['jam'] == 'j1')), j = L.jadwalPada(t).firstWhere((j) => j['jam'] == 'j1');
    for (final (jam, harap) in [('16:00', null), ('08:00', 'I')]) {
      final u = SuratIzin({'x': {'id': 'x', 'santri': 'zz', 'jenis': 'Perpulangan', 'sebab': 'biasa', 'status': 'aktif', 'keluar': DateTime.parse('${t}T$jam:00+07:00').toUtc().toIso8601String(), 'kembali': DateTime.parse('${L.addDays(t, 2)}T17:00:00+07:00').toUtc().toIso8601String()}});
      final p = u.pada('zz', t, L.jamJadwal(j['id'], t));
      expect(p == null ? null : statusSurat(p), harap, reason: jam);
    }
  });

  test('isi rincian nilai sama dengan web', () {
    Object? r(IsiAsal x, [bool mut = false]) => {
          'nilai': x.nilai, //
          'baris': [for (final (a, b, c, d) in x.baris) [a, b, c, d]],
          'cara': x.cara,
          if (mut) 'butir': [for (final (t, l) in x.butir) [t, [for (final (n, v) in l) [n, v]]]],
        };
    for (final e in (h['rincian'] as Map).entries) {
      for (final q in rg.entries) {
        final o = (e.value as Map)[q.key] as List, p = q.value();
        sama(r(isiAsal(AsalNilai('halaqah', p, sid: e.key))), o[0], 'rincian halaqah ${e.key} ${q.key}');
        sama(r(isiAsal(AsalNilai('kelas', p, sid: e.key))), o[1], 'rincian kelas ${e.key} ${q.key}');
        sama(r(isiAsal(AsalNilai('mut', p, sid: e.key)), true), o[2], 'rincian mutabaah ${e.key} ${q.key}');
      }
    }
  });

  test('halaman cara nilai memakai bobot yang sama dengan hitungannya', () {
    for (final (t, v, _) in daftarNilaiCara.take(5)) {
      final k = namaStatus.entries.firstWhere((e) => e.value == t).key;
      expect(v, bobotStatus[k] == null ? 'tidak dihitung' : '${nilaiStatus(k)}');
    }
    expect(bagianCara['guru_tahfidz']!.$2.first.$3, contains('93%'));
    expect(ketHadir, contains('terlambat 80, izin 50, sakit tidak dihitung, alpa 0'));
  });

  test('Ranking Prestasi sama dengan web', () {
    for (final (k, mid) in [('mid', true), ('smt', false)]) {
      final r = susunRanking([for (final s in L.daftarSantri) nilaiRanking(s, mid)]);
      List<Object?> b(NilaiRanking x, int? no) => [x.s['id'], [for (final (i, _, _) in bobotRanking) x.k[i] == null ? null : bul(x.k[i]!)], x.bagianMut == null ? null : [for (final y in x.bagianMut!) [y.$1, y.$2]], x.poin, x.kurang, x.belum, x.total, no];
      sama([[for (final (no, x) in r.ok) b(x, no)], [for (final x in r.belum) b(x, null)]], (h['ranking'] as Map)[k], 'ranking $k');
    }
  });

  // hitungan-kehadiran.md bagian 10: masukan dan hasil yang sama untuk web dan aplikasi HP
  test('contoh hitungan kehadiran bagian 10', () {
    Hadir k(Map<String, int> n, [String t = '2027-01-11']) {
      final c = Hadir();
      for (final e in n.entries) {
        for (var i = 0; i < e.value; i++) {
          c.tambah(e.key, t);
        }
      }
      return c;
    }

    expect(k({'H': 40, 'T': 3, 'I': 2, 'S': 1}).pct, 96);
    expect(k({'H': 55, 'I': 6}).pct, 95);
    expect(k({'H': 55, 'S': 6}).pct, 100);
    expect(k({'H': 55, 'T': 6}).pct, 98);
    expect(k({'H': 55, 'A': 6}).pct, 90);
    expect(k({'H': 2, 'T': 1}).pct, 93);
    expect(k({'S': 5}).pct, isNull);
    expect(k({'H': 7, 'I': 3}, '2026-12-30').pct, 70);
    expect((k({'H': 6, 'S': 9}).cukup, k({'H': 8, 'S': 8}).cukup), (false, true));
    expect(Hadir.jumlah([k({'H': 9, 'A': 1}), k({'H': 1, 'A': 1})]).pct, 83);

    // 7 dan 8: surat Selasa 07.30 sampai dicatat kembali Jumat 06.00; Ibadah dan Adab pekan itu tetap 100
    final d = jsonDecode(jsonEncode(j['data'])) as Map;
    final id = (h['santri'] as Map).keys.first as String, hq = (d['santriEdit'] as Map)[id]['halaqah'];
    for (final (sebab, pct, cukup) in [('biasa', 70, true), ('sakit', 100, false)]) {
      final hari = [for (var i = 0; i < 5; i++) L.addDays('2027-02-08', i)];
      L.tglUji = '2027-02-12';
      d['kalender'] = {'setelan': (d['kalender'] as Map)['setelan']};
      d['absenHalaqah'] = {for (final t in hari) for (final se in sesiHalaqah) '${hq}_${t}_$se': {'halaqah': hq, 'tanggal': t, 'sesi': se, 'status': {id: 'H'}}};
      d['izin'] = {'x': {'santri': id, 'jenis': 'Perpulangan', 'sebab': sebab, 'status': 'kembali', 'keluar': '2027-02-09T00:30:00.000Z', 'kembali': '2027-02-11T23:00:00.000Z', 'kembaliAktual': '2027-02-11T23:00:00.000Z'}};
      d['mutabaah'] = {for (final t in hari) if (t != '2027-02-10' && t != '2027-02-11') '${id}_$t': {'santri': id, 'tanggal': t, 'butir': 21, 'ibadah': [for (var i = 0; i < 21; i++) i], 'adab': [for (var i = 0; i < butirAdab.length; i++) i]}};
      Toko.i.isiUji({for (final e in d.entries) '${e.key}': {for (final x in (e.value as Map).entries) '${x.key}': (x.value as Map).cast<String, dynamic>()}});
      const Rentang r = (dari: '2027-02-08', sampai: '2027-02-12', label: '');
      final x = L.kehadiranHalaqah(id, r), m = L.mutPersen(L.santri(id)!, r);
      expect((x.pct, x.cukup, x.h, x.tot, m.ibadah, m.adab), (pct, cukup, 6, 15, 100, 100), reason: sebab);
    }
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
