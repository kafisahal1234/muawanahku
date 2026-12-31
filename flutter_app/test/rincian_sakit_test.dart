// Rincian sakit tidak tampil dan tidak diminta di aplikasi HP, dan yang tersimpan dari web tidak hilang (pemilik 31 Des 2026 08.04).
import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/kesantrian.dart';
import 'package:muawanahqu/layar_cetak.dart';
import 'package:muawanahqu/layar_kesantrian.dart';
import 'package:muawanahqu/riwayat.dart';
import 'package:muawanahqu/tema.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  final awal = (((jsonDecode(File('test/acuan_aturan.json').readAsStringSync()) as Map)['data'] as Map)['santriEdit'] as Map).map((k, v) => MapEntry('$k', (v as Map).cast<String, dynamic>()));
  final sid = awal.keys.first;
  Dok surat([Dok o = const {}]) => {'id': 'i1', 'santri': sid, 'jenis': 'Perpulangan', 'sebab': 'sakit', 'alasan': 'demam berdarah contoh', 'keluar': keIso('2027-01-11T16:00'), 'kembali': keIso('2027-01-16T17:00'), 'penjemput': 'Bapak Contoh', 'status': 'aktif', 'oleh': 'k1', 'ts': 1, ...o};
  Dok kini() => L.get('izin', 'i1')!;
  setUp(() {
    SharedPreferences.setMockInitialValues({});
    L.tglUji = '2027-01-14';
    Toko.i.isiUji({'santriEdit': awal, 'staffEdit': {'k1': {'id': 'k1', 'nama': 'Ust. Contoh', 'pendek': 'Ust. Contoh', 'roles': ['wadir_kesantrian']}}, 'izin': {'i1': surat()}, for (final k in ['bap', 'izinAju', 'log']) k: <String, Dok>{}});
    Data.aktif = Pengguna(id: 'k1', wali: false, nama: 'Ust. Contoh', keterangan: '', menu: const [], tab: const [], peran: const ['wadir_kesantrian'], pondok: L.pondokSantriDok(L.santri(sid)!));
  });
  Future<void> tampil(WidgetTester t, Widget w) async {
    t.view
      ..physicalSize = const Size(400, 3000)
      ..devicePixelRatio = 1;
    addTearDown(t.view.reset);
    await t.pumpWidget(MaterialApp(key: UniqueKey(), theme: temaAplikasi(), home: w));
    await t.pumpAndSettle();
  }

  test('ringkasan, cetakan, pesan wali, dan catatan perubahan hanya menyebut Sakit', () {
    expect((L.karenaSurat(kini()), L.alasanSurat(kini()), L.bolehSurat(kini())), ('Sakit', null, true));
    expect(L.karenaSurat({...surat(), 'sebab': 'biasa', 'alasan': 'Acara keluarga'}), 'Izin biasa: Acara keluarga');
    expect(jsonEncode(Cetakan.surat('izin', 'i1', sid).data()).contains('demam'), isFalse);
    final s = {'id': sid, ...awal[sid]!}, tambah = {...surat(), 'perpanjang': [{'dari': keIso('2027-01-13T17:00'), 'alasan': 'demam belum turun'}]};
    expect([pesanIzin(s, kini()), pesanTambah(s, tambah)].join().contains('demam'), isFalse);
    expect(pesanIzin(s, kini()), contains('Alasan: Sakit'));
    final b = bacaBeda({'col': 'izin', 'id': 'i1', 'data': surat(), 'beda': []}, {'k': 'alasan', 'a': 'demam', 'b': 'tifus'});
    expect((b.dari, b.ke), ('Sakit', 'Sakit'));
  });

  testWidgets('layar surat tidak menampilkan rinciannya', (t) async {
    await tampil(t, const LayarIzinSantri(id: 'i1'));
    expect((find.textContaining('demam').evaluate().length, find.text('Sakit').evaluate().length, find.byKey(const Key('izin-cetak')).evaluate().length), (0, 1, 1));
  });

  testWidgets('mengubah surat dari HP tidak menghapus rincian dari web', (t) async {
    await tampil(t, const LayarSuratIzin(edit: 'i1'));
    expect((find.textContaining('demam').evaluate().length, find.byKey(const Key('alasan')).evaluate().length), (0, 0));
    await t.enterText(find.byType(TextField).last, 'Ibu Contoh');
    await t.tap(find.text('Simpan perubahan'));
    await t.pumpAndSettle();
    expect((kini()['alasan'], kini()['penjemput'], kini()['sebab']), ('demam berdarah contoh', 'Ibu Contoh', 'sakit'));
  });
}
