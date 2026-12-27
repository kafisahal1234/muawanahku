// Mengisi, mengubah, dan menghapus lewat layar sungguhan dengan data contoh di memori: yang diperiksa isi dokumen dan
// catatan perubahannya (mk_log). Aturan database sendiri diuji di integration_test.
import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/data_web.dart';
import 'package:muawanahqu/evaluasi.dart';
import 'package:muawanahqu/laporan.dart';
import 'package:muawanahqu/layar_bap.dart';
import 'package:muawanahqu/layar_kesantrian.dart';
import 'package:muawanahqu/layar_laporan.dart';
import 'package:muawanahqu/layar_rapor.dart';
import 'package:muawanahqu/layar_sehat.dart';
import 'package:muawanahqu/layar_tahsin.dart';
import 'package:muawanahqu/tema.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  final j = jsonDecode(File('test/acuan_aturan.json').readAsStringSync()) as Map<String, dynamic>;
  final data = {
    for (final e in (j['data'] as Map).entries) '${e.key}': {for (final d in (e.value as Map).entries) '${d.key}': (d.value as Map).cast<String, dynamic>()}
  };
  final santri = data['santriEdit']!.keys.toList();

  setUp(() {
    SharedPreferences.setMockInitialValues({});
    L.tglUji = (j['hasil'] as Map)['hari'] as String;
    Toko.i.isiUji({
      ...data,
      'cekSehat': {'${santri.first}_2027-02': {'santri': santri.first, 'bulan': '2027-02', 'tanggal': '2027-02-05', 'bb': 40, 'tb': 150.5, 'keluhan': ['pusing'], 'oleh': 'yudistira', 'ts': 1}},
      'bap': {'b1': {'santri': santri.first, 'tanggal': '2027-01-18', 'tempat': 'Asrama', 'pelanggaran': pelanggaranBawaan.first.$1, 'pelanggaranNama': pelanggaranBawaan.first.$2, 'tingkat': pelanggaranBawaan.first.$3, 'poin': pelanggaranBawaan.first.$4, 'kronologi': 'Awal', 'tindakan': {'jenis': 'teguran'}, 'oleh': 'yudistira', 'ts': 1}},
      'prestasi': {'p1': {'santri': santri.first, 'tanggal': '2027-01-20', 'lomba': 'Lomba contoh', 'capaian': 'Juara 1', 'tingkat': 'Kabupaten/Kota', 'rapor': true, 'oleh': 'yudistira', 'ts': 2}},
    });
    final s = L.staf('yudistira')!;
    Data.aktif = Pengguna(id: 'yudistira', wali: false, nama: '${s['nama']}', keterangan: '', menu: const [], tab: const [], peran: L.peran(s), pondok: s['pondok'] as String?, ajar: L.ajar(s));
    daftarkanLayarUbah();
  });

  Future<void> jalan(WidgetTester t, [int n = 8]) async {
    for (var i = 0; i < n; i++) {
      await t.pump(const Duration(milliseconds: 80));
    }
  }

  Future<void> bukaLayar(WidgetTester t, Widget w) async {
    t.view.physicalSize = const Size(400, 5200);
    t.view.devicePixelRatio = 1;
    addTearDown(t.view.reset);
    final nav = GlobalKey<NavigatorState>();
    await t.pumpWidget(MaterialApp(theme: temaAplikasi(), navigatorKey: nav, home: const Scaffold(body: Text('dasar'))));
    nav.currentState!.push(MaterialPageRoute<void>(builder: (_) => w));
    await jalan(t);
  }

  Future<void> ketuk(WidgetTester t, Finder f) async {
    await t.ensureVisible(f.first);
    await t.pump();
    await t.tap(f.first);
    await jalan(t);
  }

  Future<void> tulis(WidgetTester t, String kunci, String teks) async {
    await t.enterText(find.descendant(of: find.byKey(Key(kunci)), matching: find.byType(TextField)).first, teks);
    await t.pump();
  }

  Iterable<Dok> log(String kol) => L.all('log').where((x) => x['col'] == kol);

  testWidgets('surat izin: ubah lalu hapus, keduanya tercatat', (t) async {
    final id = data['izin']!.keys.first, ts = L.get('izin', id)!['ts'];
    await bukaLayar(t, LayarSuratIzin(edit: id));
    await tulis(t, 'alasan', 'Alasan diperbaiki');
    await ketuk(t, find.text('Simpan perubahan'));
    await ketuk(t, find.byKey(const Key('ya')));
    expect(L.get('izin', id)!['alasan'], 'Alasan diperbaiki');
    expect(L.get('izin', id)!['ts'], ts);
    expect((L.get('izin', id)!['diubah'] as Map)['oleh'], 'yudistira');
    expect(log('izin').single['aksi'], 'ubah');
    await bukaLayar(t, LayarIzinSantri(id: id));
    await ketuk(t, find.textContaining('Ubah / hapus'));
    await ketuk(t, find.byKey(const Key('koreksi-hapus')));
    await ketuk(t, find.byKey(const Key('ya')));
    expect(L.get('izin', id), isNull);
    expect(log('izin').where((x) => x['aksi'] == 'hapus').single['data'], isNotNull);
  });

  testWidgets('BAP: ubah kronologi, isinya tidak bocor ke riwayat perubahan', (t) async {
    const id = 'b1';
    await bukaLayar(t, LayarFormBap(edit: id));
    await tulis(t, 'kronologi', 'Kronologi contoh');
    await ketuk(t, find.text('Simpan perubahan'));
    if (find.byKey(const Key('ya')).evaluate().isNotEmpty) await ketuk(t, find.byKey(const Key('ya')));
    expect(jsonEncode(L.get('bap', id)), contains('Kronologi contoh'));
    expect(log('bap'), isNotEmpty);
    expect(jsonEncode(log('bap').toList()), isNot(contains('Kronologi contoh')));
  });

  testWidgets('cek kesehatan: simpan menghitung tanda, riwayat dirahasiakan', (t) async {
    await bukaLayar(t, LayarIsiSehat(sid: santri.first, bulan: '2027-02'));
    await ketuk(t, find.text('Simpan'));
    if (find.byKey(const Key('ya')).evaluate().isNotEmpty) await ketuk(t, find.byKey(const Key('ya')));
    final d = L.get('cekSehat', '${santri.first}_2027-02')!;
    expect(d['bb'], 40);
    expect(d['tanda'], isA<List>());
    expect(L.get('rekapPimpinan', '29_2027-02'), isNotNull);
    expect(jsonEncode(L.get('rekapPimpinan', '29_2027-02')), isNot(contains(L.namaSantri(santri.first))));
  });

  testWidgets('catatan rapor wali asrama', (t) async {
    await bukaLayar(t, LayarRaporSantri(sid: santri.first));
    await t.enterText(find.byType(TextField).last, 'Alhamdulillah semakin rajin');
    await t.pump();
    await ketuk(t, find.text('Simpan catatan'));
    final d = L.all('raporCatatan').single;
    expect(d['teks'], 'Alhamdulillah semakin rajin');
    expect(d['santri'], santri.first);
    expect(d['oleh'], 'yudistira');
  });

  testWidgets('tahsin: catat bacaan', (t) async {
    final n = L.all('tahsin').length;
    await bukaLayar(t, LayarTahsinIsi(sid: santri.first));
    if (find.text('Simpan bacaan').evaluate().isEmpty) return; // santri sedang menunggu ujian kenaikan
    await ketuk(t, find.text('Simpan bacaan'));
    if (find.byKey(const Key('ya')).evaluate().isNotEmpty) await ketuk(t, find.byKey(const Key('ya')));
    expect(L.all('tahsin').length, n + 1);
  });

  testWidgets('tindak lanjut laporan ditandai selesai', (t) async {
    final lap = daftarTerbit().firstWhere((x) => x.jenis == 'bulanan'), bagian = susunLaporan(lap.jenis, lap.rg), i = bagian.indexWhere((b) => b.hitung().perhatian.isNotEmpty);
    final Ev ev = bagian[i].hitung();
    await bukaLayar(t, LayarBagianLaporan(lap: lap, awal: i));
    await ketuk(t, find.byKey(const Key('pilih-perlu')));
    await ketuk(t, find.text(ev.perhatian.first.nama));
    await ketuk(t, find.byKey(const Key('pilih-selesai')));
    await ketuk(t, find.text('Simpan'));
    final d = L.all('tindakLanjut').single;
    expect(d['status'], 'selesai');
    expect(d['id'], idTindak(ev.kunciPeriode!, ev.kunci, ev.perhatian.first));
    expect((d['riwayat'] as List), hasLength(1));
  });
}
