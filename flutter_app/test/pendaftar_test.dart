// Pembaruan web v26.4 sampai v26.10: pendaftar santri baru, poster tamu, slogan, saringan kabar, dan hak Admin (data contoh di memori).
import 'dart:convert';
import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/kabar.dart';
import 'package:muawanahqu/layar_kabar.dart';
import 'package:muawanahqu/layar_master.dart';
import 'package:muawanahqu/layar_notif.dart';
import 'package:muawanahqu/layar_pendaftar.dart';
import 'package:muawanahqu/layar_situs.dart';
import 'package:muawanahqu/peran.dart';
import 'package:muawanahqu/poster_tamu.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'quran_test.dart' show jalan, tampil;

const tinggi = Size(400, 4200);
final gambar = 'data:image/jpeg;base64,${base64Encode(File('assets/logo.png').readAsBytesSync())}';

/// Tiga pendaftar fiktif: bukti cocok, bukti memakai nomor transaksi yang sama, dan tanpa bukti.
Map<String, Map<String, Dok>> contohPendaftar() {
  final ts = DateTime.parse('2026-12-31T09:00:00+07:00').millisecondsSinceEpoch;
  Dok d(String j, String nama, int i, {List<String> berkas = const ['bukti'], Dok? baca, String status = 'baru'}) => {
        'jenjang': j, 'tahun': '2027/2028', 'nama': nama, 'hp': '081200000001', 'berkas': berkas, 'ts': ts + i, 'status': status, //
        'isi': jsonEncode({'nama': nama, 'panggilan': 'Contoh', 'sekolah': 'SD Contoh', 'tempat': 'Metro', 'lahir': '2014-05-01', 'ayah': 'Bapak Contoh', 'hpAyah': '081200000001', 'ibu': 'Ibu Contoh', 'hpIbu': '081200000002', 'rekomendasi': 'Teman'}),
        if (baca != null) 'baca': baca,
      };
  const cocok = {'sah': true, 'jml': 250000, 'tgl': '2026-12-31', 'terima': 'Yayasan Wakaf Hartati Suyoko', 'rek': '7158558558', 'ref': 'TRX 001'};
  return {
    'pendaftar': {
      'abcde12345abcde12345': d('SMP', 'Calon Santri Satu', 3, baca: cocok),
      'fghij12345abcde12345': d('SMA', 'Calon Santri Dua', 2, baca: {...cocok, 'jml': 200000, 'ref': 'TRX-002'}),
      'klmno12345abcde12345': d('SMA', 'Calon Santri Tiga', 1, berkas: const []),
    },
    'pendaftarBerkas': {for (final i in ['abcde12345abcde12345', 'fghij12345abcde12345']) '${i}_bukti': {'isi': gambar, 'ts': ts}},
  };
}

void main() {
  void masuk(List<String> peran, {bool ajar = false, String id = 'uji'}) =>
      Data.aktif = Pengguna(id: id, wali: id.startsWith('w_'), nama: 'Contoh', keterangan: '', menu: const [], tab: const [], peran: peran, ajar: ajar ? const [('fiqih', '7')] : const []);

  setUp(() {
    SharedPreferences.setMockInitialValues({});
    L.tglUji = '2026-12-31';
    Toko.i.isiUji({
      ...contohPendaftar(),
      for (final k in {...kolKabar, 'slide', 'kalender', 'staffEdit', 'santriEdit', 'halaqahEdit', 'asramaEdit', 'jadwal', 'log'}) k: <String, Dok>{},
      'santriEdit': {'s1': {'nama': 'Santri Contoh', 'kelas': '7'}},
    });
    serverAktif = true;
    masuk(['admin']);
  });
  tearDown(() => serverAktif = false);

  Future<void> ketuk(WidgetTester t, Finder f) async {
    await t.ensureVisible(f.first);
    await t.pump();
    await t.tap(f.first);
    await jalan(t);
  }

  Dok x(String awal) => L.all('pendaftar').firstWhere((d) => '${d['id']}'.startsWith(awal));

  test('bukti dicocokkan dan pesan WhatsApp sama dengan web', () {
    expect([for (final c in cocokkanBukti(x('abcde'))!) c.$1], everyElement(isTrue));
    expect(cocokkanBukti(x('fghij'))![1], (false, 'Jumlah Rp200.000'));
    expect(cocokkanBukti(x('klmno')), isNull);
    final sama = {...x('fghij'), 'baca': {...x('fghij')['baca'] as Map, 'ref': 'trx001'}};
    expect(cocokkanBukti(sama)!.last, (false, 'Nomor transaksi trx001 sudah dipakai pendaftar lain'));
    expect(nomorPendaftar(x('abcde')), 'SMP-ABCDE');
    expect(pesanPendaftar(x('abcde'), 'bayar'), "Assalamu'alaikum, Bapak/Ibu. Biaya pendaftaran Calon Santri Satu (SMP-ABCDE) ke SMP Kampung Qur'an Al-Muawanah sebesar Rp250.000 sudah kami terima. Kabar berikutnya kami sampaikan lewat WhatsApp ini. Jazakumullahu khairan.");
  });

  test('pendaftar hanya untuk Admin dan Akun Server', () {
    final n = {'b': '{"s":"pendaftarAdmin"}'};
    expect((bolehPendaftar, layarNotif(n) is LayarPendaftar), (true, true));
    for (final r in ['mudir', 'wadir_kurikulum', 'guru_mapel', 'yayasan']) {
      masuk([r]);
      expect((bolehPendaftar, layarNotif(n)), (false, null), reason: r);
    }
    masuk(const [], id: 'w_s1');
    expect((bolehPendaftar, layarNotif(n)), (false, null));
  });

  testWidgets('daftar pendaftar: saring, cari, dan tertutup untuk yang lain', (t) async {
    await tampil(t, const LayarPendaftar(), ukuran: tinggi);
    expect(find.text('Calon Santri Satu'), findsOneWidget);
    expect((find.text('Bukti cocok').evaluate().length, find.text('Bukti berbeda').evaluate().length, find.text('Belum ada bukti').evaluate().length), (1, 1, 1));
    await ketuk(t, find.byKey(const Key('pilih-SMP')));
    expect((find.text('Calon Santri Satu').evaluate().length, find.text('Calon Santri Dua').evaluate().length), (1, 0));
    await ketuk(t, find.byKey(const Key('saring-terima')));
    expect(find.text('Tidak ada di bagian ini.'), findsOneWidget);
    await t.pumpWidget(const SizedBox());
    masuk(['mudir']);
    await tampil(t, const LayarPendaftar(), ukuran: tinggi);
    expect(find.text('Halaman ini hanya untuk Admin.'), findsOneWidget);
    expect(find.text('Calon Santri Satu'), findsNothing);
  });

  testWidgets('alur pendaftar: cek bayar, keputusan, catatan, dan hapus beserta buktinya', (t) async {
    const id = 'abcde12345abcde12345';
    final asli = {...x('abcde')};
    await tampil(t, const LayarRinciPendaftar(id: id), ukuran: tinggi);
    expect(find.text('Sudah masuk uangnya?'), findsOneWidget);
    expect(find.text('Transfer berhasil'), findsOneWidget);
    await ketuk(t, find.byKey(const Key('wa-bayar')));
    expect(x('abcde')['status'], 'bayar');
    expect(find.text('Diterima di pondok?'), findsOneWidget);
    await ketuk(t, find.byKey(const Key('ke-baru')));
    await ketuk(t, find.byKey(const Key('wa-bayar')));
    await ketuk(t, find.byKey(const Key('batal-daftar')));
    expect(x('abcde')['status'], 'batal');
    await t.enterText(find.descendant(of: find.byKey(const Key('catatan-daftar')), matching: find.byType(EditableText)), 'Contoh catatan');
    await jalan(t);
    await ketuk(t, find.byKey(const Key('simpan-catatan')));
    expect(x('abcde')['catatan'], 'Contoh catatan');
    // aturan database hanya mengizinkan empat kolom ini berubah
    final kini = x('abcde');
    expect({for (final k in {...asli.keys, ...kini.keys}) if ('${asli[k]}' != '${kini[k]}') k}.difference({'status', 'catatan', 'baca', 'ubah'}), isEmpty);
    expect(L.all('log'), isEmpty, reason: 'data pendaftar tidak masuk Riwayat perubahan');
    await ketuk(t, find.byKey(const Key('hapus-daftar')));
    await ketuk(t, find.text('Hapus'));
    expect((L.get('pendaftar', id), L.get('pendaftarBerkas', '${id}_bukti')), (null, null));
  });

  testWidgets('poster tamu: susunannya sama dengan halaman tamu, urutan ditukar tanpa mengubah waktunya', (t) async {
    Toko.i.isiUji({
      'slide': {
        'a': {'tipe': 'polos', 'judul': 'Haflah', 'aktif': true, 'urut': 1, 'ts': 11},
        'b': {'tipe': 'polos', 'judul': 'Bazar', 'aktif': true, 'urut': 2, 'ts': 22},
        'c': {'tipe': 'poster', 'judul': 'PSB lama', 'aktif': true, 'urut': 3, 'ts': 33},
        'd': {'tipe': 'polos', 'judul': 'Mati', 'aktif': false, 'urut': 4, 'ts': 44},
      },
    });
    masuk(['server']);
    final susun = susunPoster(L.all('slide').toList());
    final glb = Psb.spanduk.containsKey(Psb.status().kini); // spanduk gelombang menggantikan slide PSB umum selama dibuka
    expect([for (final s in susun.tampil) s['id']], [...glb ? ['gelombang', 'kenali'] : ['kenali', 'psb'], 'jadwal', 'a', 'b']);
    expect({for (final l in susun.lewat) l.s['id']: l.sebab}, {'c': 'psb', 'd': 'status'});
    await tampil(t, const LayarPosterTamu(), ukuran: const Size(400, 9000));
    expect(find.text('5 poster tampil'), findsOneWidget);
    expect(find.text('Bawaan aplikasi'), findsNWidgets(3));
    expect(find.text('TERSIMPAN, TIDAK TAMPIL'), findsOneWidget);
    await ketuk(t, find.byTooltip('Turunkan').first);
    expect((L.get('slide', 'a')!['urut'], L.get('slide', 'b')!['urut']), (2, 1));
    expect((L.get('slide', 'a')!['ts'], L.get('slide', 'b')!['ts'], L.get('slide', 'c')!['ts']), (11, 22, 33));
    await ketuk(t, find.byKey(const Key('nyala-c')));
    expect((L.get('slide', 'c')!['ts'] as int) > Psb.dibuat, isTrue);
    expect([for (final s in daftarPosterTamu(L.all('slide').toList())) s['id']], isNot(contains('psb')));
  });

  test('slogan: hanya yang tampil di Kinerja, dan semua boleh disembunyikan', () {
    expect((daftarSlogan().length, sloganHariIni() != null), (5, true));
    Toko.i.isiUji({'kalender': {'setelan': {'slogan': [{'id': 'x', 't': 'Dalil lama', 'j': 'dalil', 'u': 'semua', 'on': true}, {'id': 'y', 't': 'Untuk wali', 'j': 'budaya', 'u': 'wali', 'on': true}, {'id': 'z', 't': 'Kerja', 'j': 'budaya', 'u': 'staf', 'on': false}]}}});
    expect([for (final s in daftarSlogan()) s['id']], ['z']);
    expect(sloganHariIni(), isNull);
  });

  test('saringan kabar', () {
    Kabar k(String id, String tipe, [String? sid]) => Kabar(id: id, tipe: tipe, label: '', rubrik: '', judul: '', isi: '', waktu: 1, sid: sid);
    final l = [k('1', 'tasmi', 's1'), k('2', 'milad', 's2'), k('3', 'album'), k('4', 'resmi'), k('5', 'pengingat')];
    List<String> id(String s) => [for (final x in saringKabar(l, s)) x.id];
    masuk(const [], id: 'w_s1');
    expect((id(''), id('ananda'), id('prestasi'), id('kegiatan'), id('umum'), id('milad')).toString(), '([1, 2, 3, 4, 5], [1], [1], [3], [4], [2])');
    masuk(['admin']);
    expect(id('ananda'), isEmpty);
  });

  testWidgets('Admin yang hanya mengurus akun tidak melihat riwayat dan laporan konten', (t) async {
    List<String> isi() => [for (final (_, l) in menuMaster()) for (final m in l) for (final x in m.isi) x.$1];
    expect(isi(), containsAll(['Pendaftar Santri Baru', 'Pemakaian akun', 'Unduh ke Excel']));
    for (final n in ['Riwayat perubahan', 'Laporan konten', 'Pantauan aplikasi', 'Slogan', 'Poster tamu']) {
      expect(isi(), isNot(contains(n)));
    }
    expect((KabarData.pengurus, layarNotif({'b': '{"s":"laporanIsi"}'})), (false, null));
    await tampil(t, const LayarLogPerubahan(), ukuran: tinggi);
    expect(find.text('Riwayat perubahan hanya dibuka Akun Server.'), findsOneWidget);
    masuk(['admin'], ajar: true);
    expect(KabarData.pengurus, isTrue);
    masuk(['server']);
    expect(isi(), containsAll(['Riwayat perubahan', 'Laporan konten', 'Pantauan aplikasi', 'Slogan', 'Pendaftar Santri Baru']));
    expect(KabarData.pengurus, isTrue);
  });
}
