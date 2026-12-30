// Kotak notifikasi: hanya 7 hari, tanpa sholat dan story, lencana belum dibaca, rincian dan tujuan sesuai hak akun.
import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/hp.dart';
import 'package:muawanahqu/layar_kalender.dart';
import 'package:muawanahqu/layar_laporan.dart';
import 'package:muawanahqu/layar_notif.dart';
import 'package:muawanahqu/layar_profil.dart';
import 'package:muawanahqu/layar_kesantrian.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'quran_test.dart' show jalan, tampil;

void main() {
  final kini = DateTime.now().millisecondsSinceEpoch;
  void masuk(String id, List<String> peran) => Data.aktif = Pengguna(id: id, wali: id.startsWith('w_'), nama: 'Contoh', keterangan: '', menu: const [], tab: const [], peran: peran);
  Dok n(String k, String j, String i, String c, num lalu, [Map<String, Object>? b]) => {'k': k, 'j': j, 'i': i, 'c': c, 't': kini - (lalu * 3600000).round(), if (b != null) 'b': jsonEncode(b)};

  setUp(() async {
    SharedPreferences.setMockInitialValues({});
    await Hp.tulis('mk_kotak_baca_contoh', null);
    Toko.i.isiUji({
      for (final k in ['asramaEdit', 'halaqahEdit', 'kalender', 'izin', 'izinGuru', 'profil', 'setoran', 'dataAwal']) k: <String, Map<String, dynamic>>{},
      'staffEdit': {'contoh': {'nama': 'Ust. Contoh', 'roles': ['musyrif']}},
      'santriEdit': {'s1': {'nama': 'Santri Contoh Satu', 'kelas': '8', 'tglLahir': '2013-01-01'}},
      'pengumuman': {'p1': {'judul': 'Libur contoh', 'isi': 'Isi pengumuman contoh yang panjang', 'oleh': 'contoh', 'ts': kini}},
      'kotak': {
        for (final id in ['contoh', 'w_s1'])
          id: {
            'item': [
              n('pg:p1', 'Pengumuman baru', 'Libur contoh', 'info', .001, {'s': 'pengumuman'}),
              n('ml:s1:2027-01-01', 'Milad hari ini', 'Santri Contoh Satu genap 14 tahun', 'info', 30),
              n('rh:2027-01-10', 'Ringkasan harian', 'Izin aktif: 2 · Belum diabsen: 1 sesi. Setoran 40', 'laporan', 60),
              n('lb:2027-01-12', 'Besok libur', 'Libur contoh', 'info', 90, {'s': 'kalender'}),
              n('sholat:1', 'Waktu Ashar', '', 'sholat', 1),
              n('kabar-story:1', 'Story baru', '', 'harian', 1),
              n('pg:lama', 'Sudah lama', '', 'info', 24 * 8),
            ],
          },
      },
    });
    Kotak.berhenti();
  });

  testWidgets('digeser: hilang dari HP ini saja, bisa diurungkan', (t) async {
    masuk('contoh', ['musyrif']);
    await tampil(t, const LayarKotak(), ukuran: const Size(360, 1200));
    final x = Kotak.item.first, kunci = ValueKey('geser-${Kotak.idnya(x)}');
    await t.drag(find.byKey(kunci).first, const Offset(-340, 0));
    await t.pumpAndSettle();
    expect(find.byKey(kunci), findsNothing);
    expect(Kotak.item.length, 3);
    await t.tap(find.text('Urungkan'));
    await t.pumpAndSettle();
    expect(find.byKey(kunci), findsWidgets);
    expect(Kotak.item.length, 4);
    await t.pumpWidget(const SizedBox());
    await t.pump(const Duration(seconds: 6));
  });

  testWidgets('daftar, lencana, dan rincian', (t) async {
    masuk('contoh', ['musyrif']);
    for (final h in const [1.5, 1.0]) {
      await tampil(t, const LayarKotak(), huruf: h, ukuran: const Size(360, 2400));
      expect(t.takeException(), isNull);
      expect(find.text('Waktu Ashar'), findsNothing);
      expect(find.text('Story baru'), findsNothing);
      expect(find.text('Sudah lama'), findsNothing);
      expect(find.text('Hari ini'), findsOneWidget);
      expect(Kotak.item.length, 4);
      expect(Kotak.belum, 0, reason: 'dibuka = dibaca');
      for (final x in Kotak.item) {
        await t.pumpWidget(const SizedBox());
        await tampil(t, LayarRinciNotif(x: x), huruf: h, ukuran: const Size(360, 2400));
        expect(t.takeException(), isNull, reason: '${x['k']}');
      }
      await t.pumpWidget(const SizedBox());
    }
    await tampil(t, LayarRinciNotif(x: Kotak.item.first), ukuran: const Size(360, 2400));
    expect(find.text('Isi pengumuman contoh yang panjang'), findsOneWidget);
    await t.tap(find.byKey(const Key('buka-terkait')));
    await jalan(t);
    expect(find.text('Semua pengumuman'), findsOneWidget);
  });

  testWidgets('tujuan mengikuti hak akun', (t) async {
    masuk('contoh', ['musyrif']);
    Kotak.mulai();
    await t.pump();
    final l = Kotak.item;
    expect([for (final x in l) layarNotif(x).runtimeType.toString()], ['LayarPengumuman', 'LayarProfilSantri', 'LayarLaporan', 'LayarKalender']);
    expect(layarNotif(l[1]), isA<LayarProfilSantri>());
    expect(layarNotif(l[2]), isA<LayarLaporan>());
    expect(layarNotif({'k': 'x', 'b': jsonEncode({'s': 'pantauanAplikasi'})}), isNull);
    masuk('w_s1', const []);
    expect(layarNotif(l[2]), isNull, reason: 'wali tidak membuka laporan pondok');
    expect(layarNotif(l[3]), isA<LayarKalender>());
    expect(layarNotif({'k': 'izk:a', 'b': jsonEncode({'s': 'izinView', 'p': {'id': 'a'}})}), isA<LayarIzinSantri>(), reason: 'langsung ke surat izinnya');
    expect(layarNotif({'k': 'x', 'b': jsonEncode({'s': 'santri', 'p': {'sid': 's2'}})}), isNull);
    expect(barisIsi('Izin aktif: 2 · Belum diabsen: 1 sesi. Setoran 40'), [('Izin aktif', '2'), ('Belum diabsen', '1 sesi'), ('', 'Setoran 40')]);
  });
}
