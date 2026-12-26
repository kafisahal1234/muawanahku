import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/data_web.dart';
import 'package:muawanahqu/logika.dart';
import 'package:muawanahqu/menu.dart';
import 'package:muawanahqu/waktu.dart';

import 'acuan_web.dart';

void main() {
  test('sidik sama dengan web', () => expect(sidik('123'), 'a665a45920422f9d417e4867efdc4fb8a04a1f3fff1fa07e998e86f7f7a27ae3'));

  test('sandi wali dinormalkan', () {
    expect(normSandi('Fulan 01012012'), 'fulan010112');
    expect(normSandi('fulan010112'), 'fulan010112');
  });

  test('jenis isian', () {
    expect(jenisMasuk('2600001', 'x'), Jenis.nis);
    expect(jenisMasuk('fulan010112384', ''), Jenis.kode);
    expect(jenisMasuk('ridho', 'ridho-uji'), Jenis.staf);
  });

  test('jadwal sholat sama dengan web', () {
    acuanSholat.forEach((tgl, menit) => expect(jadwalSholat(DateTime.parse('${tgl}T00:00:00Z')), menit, reason: tgl));
  });

  test('tanggal Hijriah sama dengan web', () {
    acuanHijriah.forEach((tgl, h) => expect(fmtHijriah(DateTime.parse('${tgl}T00:00:00Z')), h, reason: tgl));
  });

  test('menu dan tab mengikuti peran', () {
    final guru = menuStaf(['guru_mapel'], true).map((m) => m.label);
    expect(guru, contains('Rapor'));
    expect(guru, isNot(contains('Data Master')));
    expect(guru, isNot(contains('Infaq')));
    expect(tabStaf(['wadir_kesantrian', 'guru_tahfidz'], true), ['Beranda', 'Cari', 'Kabar', 'Riwayat', 'Akun']);
  });

  test('semua menu punya ikon', () {
    final semua = [
      ...menuStaf(['admin', 'musyrif', 'petugas_kesehatan', 'guru_tahfidz', 'wadir_kesantrian'], true),
      ...menuStaf(['yayasan'], false),
      ...menuWali(),
      const Menu('Lainnya', 'lainnya', 'emerald'),
    ];
    for (final m in semua) {
      expect(ikonSvg, contains('${m.ikon}:${m.warna}'));
      expect(warnaMuda, contains(m.warna));
    }
  });
}
