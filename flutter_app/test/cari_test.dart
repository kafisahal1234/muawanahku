// Cari: ejaan surah, kelompok hasil, hak tiap peran, dan layar rapi.
import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/belajar_tajwid.dart';
import 'package:muawanahqu/berkas.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/dzikir.dart';
import 'package:muawanahqu/fiqih.dart';
import 'package:muawanahqu/hp.dart';
import 'package:muawanahqu/layar_cari.dart';
import 'package:muawanahqu/menu.dart';
import 'package:muawanahqu/peran.dart';
import 'package:muawanahqu/tanya.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'quran_test.dart' show dariRepo, jalan, tampil;

void main() {
  final j = jsonDecode(File('test/acuan_aturan.json').readAsStringSync()) as Map<String, dynamic>;
  final data = {
    for (final e in (j['data'] as Map).entries) '${e.key}': {for (final d in (e.value as Map).entries) '${d.key}': (d.value as Map).cast<String, dynamic>()}
  };
  final sid = data['santriEdit']!.keys.first, nama = '${data['santriEdit']![sid]!['nama']}';

  void masuk(String id, List<String> peran) => Data.aktif = Pengguna(id: id, wali: id.startsWith('w_'), nama: 'Contoh', keterangan: '', menu: id.startsWith('w_') ? menuWali() : menuStaf(peran, true, mapel: const ['it']), tab: const [], peran: peran);
  Set<String> judul(String q, [String? k]) => {for (final g in cariSemua(q, (_) {})) if (k == null || g.k == k) for (final x in g.isi) x.judul};

  setUp(() async {
    SharedPreferences.setMockInitialValues({});
    await Hp.siap();
    Berkas.sumberUji = dariRepo;
    LayarCari.terakhir = null;
    L.tglUji = (j['hasil'] as Map)['hari'] as String;
    Toko.i.isiUji({
      for (final k in ['pengumuman', 'artikel', 'video', 'dataAwal', 'profil']) k: <String, Map<String, dynamic>>{},
      ...data,
      'alumni': {'a1': {'nama': 'Alumni Contoh', 'lulus': '2026', 'ts': 1}},
      'dokumen': {'d1': {'judul': 'Tata tertib contoh', 'kategori': 'Aturan santri', 'untuk': 'semua', 'isi': 'Aturan', 'ts': 1}, 'd2': {'judul': 'SOP tertib contoh', 'kategori': 'Formulir', 'untuk': 'staf', 'isi': 'Isi', 'ts': 1}},
    });
    await Dzikir.muat();
    await Fiqih.muat();
    await Tajwid.muat();
    await Tanya.muat();
  });

  test('ejaan surah dan isi bacaan', () {
    masuk('yudistira', ['guru_tahfidz']);
    expect(judul('kahfi', 'surah'), contains('Al-Kahf'));
    expect(judul("waqiah", 'surah'), contains("Al-Waqi'ah"));
    expect(judul('surat yasin', 'surah'), contains('Yasin'));
    expect(judul('ikhfa', 'tajwid'), isNotEmpty);
    expect(judul('doa safar', 'doa'), isNotEmpty);
    expect(judul('pembatal wudhu', 'tanya'), isNotEmpty);
    expect(judul('safinah', 'kitab'), isNotEmpty);
    expect(cariSemua('x', (_) {}), isEmpty);
  });

  test('tiap akun hanya menemukan yang menjadi haknya', () {
    masuk('khanza', ['admin']);
    expect(judul('data santri'), contains('Data santri'));
    expect(judul('surat izin', 'menu'), isNot(contains('Buat surat izin')));
    expect(judul('rekap', 'menu'), isEmpty, reason: 'Admin tidak memegang menu Wadir');
    expect(judul('hari ini', 'menu'), isNot(contains('Keadaan pondok hari ini')));
    expect(judul('al kahfi'), isEmpty, reason: 'Admin tanpa menu umum');
    expect(judul('data infaq'), contains('Data infaq'));
    serverAktif = true;
    expect(judul('data infaq'), isEmpty, reason: 'dipegang Akun Server');
    masuk('khanza', ['server']);
    expect(judul('data infaq'), contains('Data infaq'));
    expect(judul('data santri'), isEmpty);
    expect(judul(nama, 'santri'), isEmpty);
    serverAktif = false;
    masuk('kaafi', ['wadir_kesantrian']);
    expect(judul('surat izin'), contains('Buat surat izin'));
    expect(judul('kenaikan'), isNot(contains('Kenaikan kelas')));
    masuk('yudistira', ['guru_tahfidz']);
    expect(judul(nama, 'santri'), contains(nama));
    expect(judul('tertib', 'info'), {'Tata tertib contoh', 'SOP tertib contoh'});
    expect(judul('sandi'), isNot(contains('Guru dan akun')));
    masuk('w_$sid', const []);
    expect(judul(nama, 'santri'), isEmpty);
    expect(judul('alumni contoh', 'alumni'), isEmpty);
    expect(judul('tertib', 'info'), {'Tata tertib contoh'});
    expect(judul('izin', 'menu'), containsAll(['Izin', 'Ajukan izin']));
  });

  testWidgets('layar cari rapi dan menu terbuka', (t) async {
    for (final h in const [1.5, 1.0]) {
      for (final (id, peran) in [('yudistira', ['guru_tahfidz']), ('w_$sid', <String>[])]) {
        masuk(id, peran);
        LayarCari.terakhir = null;
        var dibuka = '';
        await tampil(t, LayarCari(bukaMenu: (m) => dibuka = m), huruf: h, ukuran: const Size(360, 5000));
        for (final q in ['doa', 'al', 'tajwid', 'zzzqqq', 'a']) {
          await t.enterText(find.byKey(const Key('cari-semua')), q);
          await jalan(t);
          expect(t.takeException(), isNull, reason: '$id $q $h');
        }
        await t.enterText(find.byKey(const Key('cari-semua')), 'tajwid iqra');
        await jalan(t);
        await t.tap(find.byWidgetPredicate((w) => w is Text && w.data == 'Tajwid').last);
        await t.pump();
        expect(dibuka, 'Tajwid');
        await t.pumpWidget(const SizedBox());
      }
    }
  });
}
