// Hemat bacaan akun staf: catatan lama dipakai dari HP, isinya tetap sama dengan database (lib/arsip_hp.dart; tiruan hemat_emu.mjs 3b di web).
import 'dart:io';

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:fake_cloud_firestore/fake_cloud_firestore.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/antrean.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/sambungan.dart';
import 'package:muawanahqu/simpanan.dart';

const hariMs = 86400000;

void main() {
  late Directory d;
  late FakeFirebaseFirestore db;
  final kini = DateTime.now().millisecondsSinceEpoch;
  String hari(int n) => DateTime.fromMillisecondsSinceEpoch(kini + 7 * 3600000 - n * hariMs, isUtc: true).toIso8601String().substring(0, 10);
  Future<void> tulis(String jalur, Map<String, dynamic>? x) => x == null ? db.doc(jalur).delete() : db.doc(jalur).set(x);
  Future<void> tandai(String kol, String id, {int? ts}) => tulis('mk_ubahLama/$kol~$id', {'kol': kol, 'id': id, 'ts': ts ?? DateTime.now().millisecondsSinceEpoch});
  Future<void> jeda([int ms = 250]) => Future<void>.delayed(Duration(milliseconds: ms));
  Map<String, dynamic> setor(int h, {String s = 't001', int nilai = 80}) => {'santri': s, 'jenis': 'murojaah', 'tanggal': hari(h), 'ts': kini - h * hariMs, 'nilai': nilai};
  Object? nilai(String id) => Toko.i.dok('setoran', id)?['nilai'];
  List<String> isi([String kol = 'setoran']) => Toko.i[kol].keys.toList()..sort();
  Future<CapArsip?> cap([String kol = 'setoran']) async => (await Simpanan.baca('$kol@toko'))?.cap;

  Future<void> buka({List<String> peran = const ['wadir_tahfidz'], List<String> kol = const ['setoran', 'izin']}) async {
    Data.aktif = Pengguna(id: 'ustadz-a', wali: false, nama: 'A', keterangan: '', menu: const [], tab: const [], peran: peran);
    await Simpanan.buka('ustadz-a');
    await Toko.i.siapkan(kol);
    await jeda();
  }

  Future<void> tutup() async {
    Toko.i.tutup();
    await Simpanan.tutup();
  }

  setUp(() async {
    d = Directory.systemTemp.createTempSync('arsip');
    Antrean.folderUji = Simpanan.folderUji = d;
    Simpanan.gudangKunci = ({bool baru = false}) async => List.filled(32, 7);
    Toko.jedaTulis = const Duration(milliseconds: 20);
    Data.dbUji = db = FakeFirebaseFirestore();
    await tulis('mk_setoran/N1', setor(20));
    await tulis('mk_setoran/H1', setor(15));
    await tulis('mk_setoran/N3', setor(1));
    await tulis('mk_izin/Z1', {'santri': 't001', 'jenis': 'Skorsing', 'alasan': 'x', 'ts': kini - 12 * hariMs});
    await tulis('mk_izin/Z2', {'santri': 't001', 'jenis': 'Keluar', 'ts': kini - hariMs});
  });
  tearDown(() async {
    Toko.i.tutup();
    Data.dbUji = null;
    Data.aktif = null;
    await Simpanan.hapusSemua();
    Simpanan.gudangKunci = null;
    Sambungan.tutup();
    d.deleteSync(recursive: true);
  });
  Future<void> aktif() => tulis('mk_ubahLama/_aktif', {'ts': kini});

  test('server belum terbukti menandai: tidak ada yang dilanjutkan dari HP', () async {
    await buka();
    expect(isi(), ['H1', 'N1', 'N3']);
    expect(await cap(), isNull);
    await tutup();
    await tulis('mk_setoran/H1', setor(15, nilai: 99));
    await buka();
    expect(nilai('H1'), 99);
  });

  test('dibuka lagi: yang lama dari HP, yang baru dari server, isinya tetap lengkap', () async {
    await aktif();
    await buka();
    final c = (await cap())!;
    expect(c.jam, lessThanOrEqualTo(kini - 3600000 + 60000));
    await tutup();
    // diubah TANPA penanda: bukti bahwa yang lama tidak diunduh lagi
    await tulis('mk_setoran/H1', setor(15, nilai: 99));
    await tulis('mk_setoran/N3', setor(1, nilai: 91));
    await tulis('mk_setoran/N4', setor(0));
    await buka();
    expect(isi(), ['H1', 'N1', 'N3', 'N4']);
    expect((nilai('H1'), nilai('N3')), (80, 91));
    expect(isi('izin'), ['Z1', 'Z2']);
    expect(Toko.i.dok('izin', 'Z1')!['alasan'], 'x');
    expect(Toko.i.basi('setoran'), isFalse);
    expect(await cap(), isNotNull, reason: 'tetap bisa dilanjutkan pada pembukaan berikutnya');
  });

  test('catatan lama yang dikoreksi, ditambah susulan, dan dihapus ikut berubah', () async {
    await aktif();
    await buka();
    await tutup();
    // saat aplikasi tertutup
    await tulis('mk_setoran/H1', setor(15, nilai: 99));
    await tandai('setoran', 'H1');
    await tulis('mk_setoran/H2', setor(14));
    await tandai('setoran', 'H2');
    await tulis('mk_izin/Z1', null);
    await tandai('izin', 'Z1');
    await buka();
    expect(isi(), ['H1', 'H2', 'N1', 'N3']);
    expect((nilai('H1'), isi('izin').join()), (99, 'Z2'));
    // saat aplikasi terbuka
    await tulis('mk_setoran/H1', setor(15, nilai: 70));
    await tandai('setoran', 'H1', ts: kini + 5000);
    await tulis('mk_setoran/N1', null);
    await tandai('setoran', 'N1', ts: kini + 5001);
    await tulis('mk_setoran/H2', setor(2, nilai: 60)); // tanggalnya dipindah ke pekan ini
    await tandai('setoran', 'H2', ts: kini + 5002);
    await jeda();
    expect(isi(), ['H1', 'H2', 'N3']);
    expect((nilai('H1'), nilai('H2')), (70, 60));
    await tulis('mk_setoran/H2', null);
    await jeda();
    expect(isi(), ['H1', 'N3']);
    await tutup();
    await buka();
    expect((isi().join(' '), nilai('H1')), ('H1 N3', 70));
  });

  test('lebih dari 300 perubahan: diunduh penuh', () async {
    await aktif();
    await buka();
    await tutup();
    await tulis('mk_setoran/H1', setor(15, nilai: 99)); // tanpa penanda
    for (var i = 0; i < 301; i++) {
      await tandai('setoran', 'x$i');
    }
    await buka();
    expect((isi().join(' '), nilai('H1')), ('H1 N1 N3', 99));
    expect(Toko.i.basi('setoran'), isFalse);
  });

  test('lebih dari 30 hari, atau santri bimbingan berganti: diunduh penuh', () async {
    await aktif();
    final m = {'H1': setor(15, nilai: 1)};
    await Simpanan.buka('ustadz-a');
    await Simpanan.simpan('setoran@toko', m, cap: (jam: kini - 31 * hariMs, lingkup: ''));
    await buka();
    expect((isi().join(' '), nilai('H1')), ('H1 N1 N3', 80));
    await tutup();
    await Simpanan.buka('ustadz-a');
    await Simpanan.simpan('setoran@toko', m, cap: (jam: kini - hariMs, lingkup: 'santri lain'));
    await buka();
    expect((isi().join(' '), nilai('H1')), ('H1 N1 N3', 80));
  });

  test('guru: hanya setoran santrinya, dan berpindah ke unduhan sepekan begitu itu lebih hemat', () async {
    await aktif();
    await tulis('mk_halaqahEdit/hx', {'guru': 'ustadz-a', 'nama': 'Halaqah X', 'pondok': '29'});
    await tulis('mk_santriEdit/sx', {'nama': 'Santri X', 'halaqah': 'hx', 'kelas': '7A', 'pondok': '29'});
    for (var i = 0; i < 2000; i++) {
      await tulis('mk_setoran/a$i', setor(20 + i % 90, s: 'sx'));
    }
    await tulis('mk_setoran/b1', setor(1, s: 'sx'));
    const induk = ['santriEdit', 'staffEdit', 'halaqahEdit', 'asramaEdit', 'setoran'];
    await buka(peran: const ['guru_tahfidz'], kol: induk);
    expect(L.lingkupSantri().map((s) => s.id).toList(), ['sx']);
    expect((isi().length, isi().contains('N3')), (2001, false));
    expect((await cap())!.lingkup, isNotEmpty);
    await tutup();
    await tulis('mk_setoran/a5', setor(25, s: 'sx', nilai: 99)); // tanpa penanda: bukti yang lama dari HP
    await tulis('mk_setoran/b2', setor(0, s: 'sx'));
    await buka(peran: const ['guru_tahfidz'], kol: induk);
    expect((isi().length, isi().contains('N3'), nilai('a5')), (2002, false, 80));
    await tulis('mk_setoran/N5', setor(0)); // santri lain
    await tulis('mk_setoran/b3', setor(0, s: 'sx'));
    await jeda();
    expect((isi().length, isi().contains('N5')), (2003, false));
  });

  test('salinan untuk layar yang belum dibuka juga melanjutkan yang lama', () async {
    await aktif();
    await buka(kol: const ['santriEdit']);
    expect(await Toko.i.bekaliUji('setoran'), isTrue);
    expect((await cap())!.lingkup, '');
    await tulis('mk_setoran/H1', setor(15, nilai: 99)); // tanpa penanda
    await tulis('mk_setoran/N1', null);
    await tandai('setoran', 'N1');
    await tulis('mk_setoran/N4', setor(0));
    expect(await Toko.i.bekaliUji('setoran'), isTrue);
    final s = (await Simpanan.baca('setoran@toko'))!.isi;
    expect((s.keys.toSet().difference({'H1', 'N3', 'N4'}).length, s.length, s['H1']!['nilai']), (0, 3, 80));
  });

  test('keluar akun menghapus salinannya', () async {
    await aktif();
    await buka();
    expect(Simpanan.ada('setoran@toko'), isTrue);
    Toko.i.tutup();
    await Simpanan.hapusSemua();
    expect(d.listSync(recursive: true).whereType<File>(), isEmpty);
  });

  test('batas tanggal mengikuti jam server, izin memakai jam pembuatannya', () {
    final jam = DateTime.utc(2027, 1, 10, 18).millisecondsSinceEpoch; // 11 Jan 01.00 WIB
    expect(ArsipHp.sejak(jam), '2027-01-04');
    expect(ArsipHp.baru('setoran', {'tanggal': '2027-01-04'}, '2027-01-04'), isTrue);
    expect(ArsipHp.baru('setoran', {'tanggal': '2027-01-03'}, '2027-01-04'), isFalse);
    expect(ArsipHp.baru('setoran', {}, '2027-01-04'), isFalse);
    expect(ArsipHp.baru('izin', {'ts': DateTime.utc(2027, 1, 3, 17).millisecondsSinceEpoch}, '2027-01-04'), isTrue);
    expect(ArsipHp.baru('izin', {'ts': DateTime.utc(2027, 1, 3, 16, 59).millisecondsSinceEpoch}, '2027-01-04'), isFalse);
  });

  test('koleksinya sama dengan yang ditandai server', () {
    final web = File('../tools/notif/ubah_lama.mjs');
    if (!web.existsSync()) return;
    for (final e in ArsipHp.kolom.entries) {
      expect(web.readAsStringSync(), contains('${e.key}: "${e.value}"'));
    }
  });
}
