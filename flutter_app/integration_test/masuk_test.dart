// Masuk sungguhan ke emulator Firebase yang memakai firestore.rules pondok dan data fiktif (test/contoh/seed.json).
import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:muawanahqu/antrean.dart';
import 'package:muawanahqu/simpanan.dart';
import 'package:muawanahqu/berkas.dart';
import 'package:muawanahqu/bekal.dart';
import 'package:muawanahqu/catat.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/data_web.dart' show halaqahBawaan;
import 'package:muawanahqu/kuis.dart' show IsiKuis;
import 'package:muawanahqu/layar_absen.dart';
import 'package:muawanahqu/layar_cetak.dart';
import 'package:muawanahqu/layar_hari_ini.dart';
import 'package:muawanahqu/layar_info.dart';
import 'package:muawanahqu/layar_kesantrian.dart';
import 'package:muawanahqu/layar_kinerja.dart';
import 'package:muawanahqu/layar_laporan.dart';
import 'package:muawanahqu/layar_master.dart';
import 'package:muawanahqu/layar_situs.dart' show LayarInfaqAdmin;
import 'package:muawanahqu/logika.dart' show sidik, sidikCocok;
import 'package:muawanahqu/peran.dart';
import 'package:muawanahqu/potong_video.dart';
import 'package:muawanahqu/sambungan.dart';
import 'package:muawanahqu/layar_nilai.dart';
import 'package:muawanahqu/layar_notif.dart';
import 'package:muawanahqu/murottal.dart';
import 'package:muawanahqu/layar_akun.dart' show versiHp;
import 'package:muawanahqu/layar_pdf.dart';
import 'package:muawanahqu/layar_pemakaian.dart';
import 'package:muawanahqu/layar_rapor.dart';
import 'package:muawanahqu/layar_rekap.dart';
import 'package:muawanahqu/layar_saran.dart';
import 'package:muawanahqu/layar_sehat.dart';
import 'package:muawanahqu/layar_seru.dart';
import 'package:muawanahqu/layar_silabus.dart';
import 'package:muawanahqu/layar_tahsin.dart';
import 'package:muawanahqu/layar_wali.dart';
import 'package:muawanahqu/main.dart' as app;
import 'package:muawanahqu/sambutan.dart';
import 'package:muawanahqu/tamu.dart';
import 'package:muawanahqu/tema.dart';
import 'package:path_provider/path_provider.dart';
import 'package:video_player/video_player.dart';

/// Pintu masuk tanpa layar dicari Android di berkas utama. Di APK yang dibagikan itu lib/main.dart; di uji ini berkas ini, jadi diteruskan.
@pragma('vm:entry-point')
Future<void> lokasiLatar() => app.lokasiLatar();

void main() {
  final ikat = IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  Future<void> tunggu(WidgetTester t, Finder f) async {
    for (var i = 0; i < 300; i++) {
      await t.pump(const Duration(milliseconds: 100));
      if (f.evaluate().isNotEmpty && find.byType(Sambutan).evaluate().isEmpty) return; // animasi sambutan menutup layar sampai selesai
    }
    fail('tidak muncul: $f');
  }

  Future<void> gambar(WidgetTester t, String nama) async {
    for (var i = 0; i < 10; i++) {
      await t.pump(const Duration(milliseconds: 100));
    }
    await ikat.takeScreenshot(nama);
    // layar utuh HP (dengan jam & baterai) dipotret dari komputer penguji, lihat uji/jalan.sh
    if (const ['2-beranda-staf', '2d-beranda-hari-ini', '2g-lembar-absen', '11b-mutabaah', '11c-ceklis'].contains(nama)) {
      debugPrint('FOTO_HP hp-$nama');
      for (var i = 0; i < 40; i++) {
        await t.pump(const Duration(milliseconds: 100));
      }
    }
  }

  Future<void> isi(WidgetTester t, String u, String s) async {
    await tunggu(t, find.byWidgetPredicate((w) => w.key == const Key('tab-Pondok') || w.key == const Key('sandi')));
    if (find.byKey(const Key('tab-Pondok')).evaluate().isNotEmpty) {
      // aplikasi terbuka sebagai tamu: layar masuk ada di tab Pondok
      await t.tap(find.byKey(const Key('tab-Pondok')));
      await tunggu(t, find.byKey(const Key('tamu-masuk')));
      await t.ensureVisible(find.byKey(const Key('tamu-masuk')));
      await t.pump(const Duration(milliseconds: 300));
      await t.tap(find.byKey(const Key('tamu-masuk')));
      await tunggu(t, find.byKey(const Key('sandi')));
    }
    if (find.byKey(const Key('ganti-akun')).evaluate().isNotEmpty) {
      await t.tap(find.byKey(const Key('ganti-akun'))); // akun terakhir diingat di HP
    }
    await tunggu(t, find.byKey(const Key('username')));
    await t.enterText(find.byKey(const Key('username')), u);
    await t.enterText(find.byKey(const Key('sandi')), s);
    FocusManager.instance.primaryFocus?.unfocus();
    await t.pump(const Duration(milliseconds: 600));
    await t.ensureVisible(find.byKey(const Key('masuk')));
    await t.tap(find.byKey(const Key('masuk')));
  }

  /// Tunggu peralihan layar selesai dulu, supaya hanya ada satu tombol kembali.
  Future<void> kembali(WidgetTester t) async {
    for (var i = 0; i < 12; i++) {
      await t.pump(const Duration(milliseconds: 100));
    }
    await t.tap(find.byKey(const Key('kembali')).last);
  }

  Future<void> keluar(WidgetTester t) async {
    await t.tap(find.byKey(const Key('tab-Akun')));
    await tunggu(t, find.byKey(const Key('keluar')));
    // pesan "tersimpan/terhapus" yang masih tampil bisa menutupi tombol di layar masuk
    ScaffoldMessenger.of(t.element(find.byKey(const Key('keluar')))).clearSnackBars();
    await t.pump(const Duration(milliseconds: 400));
    await t.ensureVisible(find.byKey(const Key('keluar')));
    await t.pump(const Duration(milliseconds: 300));
    await t.tap(find.byKey(const Key('keluar')));
    await tunggu(t, find.byKey(const Key('ya')));
    await t.tap(find.byKey(const Key('ya')));
    await tunggu(t, find.byKey(const Key('tab-Pondok')));
  }

  /// Buka satu layar di atas Beranda dengan data dan aturan sungguhan, potret, lalu kembali.
  final gagal = <String>[];

  Future<void> lihat(WidgetTester t, String nama, Widget layar, {String? ada}) async {
    final nav = t.state<NavigatorState>(find.byType(Navigator).first);
    try {
      nav.push(MaterialPageRoute<void>(builder: (_) => layar));
      for (var i = 0; i < 6; i++) {
        await t.pump(const Duration(milliseconds: 100));
      }
      for (var i = 0; i < 300 && find.byType(CircularProgressIndicator).evaluate().isNotEmpty; i++) {
        await t.pump(const Duration(milliseconds: 100));
      }
      expect(find.textContaining('belum bisa dimuat'), findsNothing, reason: nama);
      if (ada != null) expect(find.textContaining(ada), findsWidgets, reason: nama);
      await gambar(t, nama);
    } catch (e) {
      debugPrint('BAGIAN GAGAL [$nama]: $e');
      gagal.add('$nama: ${'$e'.split('\n').take(6).join(' | ')}');
      await gambar(t, 'gagal-$nama').catchError((_) {});
    }
    nav.popUntil((r) => r.isFirst);
    for (var i = 0; i < 6; i++) {
      await t.pump(const Duration(milliseconds: 100));
    }
  }

  Finder angka(String menu, String n) => find.descendant(of: find.byKey(Key('angka-$menu')), matching: find.text(n));

  testWidgets('staf dan wali bisa masuk, sandi salah ditolak', (t) async {
    await app.main();
    await ikat.convertFlutterSurfaceToImage();
    await tunggu(t, find.byKey(const Key('nama-pondok')));
    await gambar(t, '1-tamu-beranda');
    await t.tap(find.byKey(const Key('tab-Kabar')));
    await tunggu(t, find.textContaining('Kabar', findRichText: true));
    await gambar(t, '1b-tamu-kabar');

    await isi(t, 'ridho', 'salah');
    await tunggu(t, find.text('Username atau kata sandi salah.'));

    await isi(t, 'yudistira', 'yudistira-uji');
    await tunggu(t, find.byKey(const Key('nama')));
    expect(find.text('Kesantrian'), findsOneWidget);
    Future<void> geser(Finder f, double dy) async {
      for (var i = 0; i < 12 && f.hitTestable().evaluate().isEmpty; i++) {
        await t.drag(find.byKey(const Key('beranda')), Offset(0, dy));
        await t.pump(const Duration(milliseconds: 300));
      }
    }

    Future<bool> ditolak(Future<Object?> Function() f) async {
      try {
        await f();
        return false;
      } on FirebaseException catch (e) {
        return e.code == 'permission-denied';
      }
    }

    const server = GetOptions(source: Source.server);
    final db = FirebaseFirestore.instance, kini = DateTime.now().millisecondsSinceEpoch;
    final santri = find.byWidgetPredicate((w) => w.key is ValueKey<String> && (w.key! as ValueKey<String>).value.startsWith('santri-'));

    // Satu bagian yang gagal dicatat lalu dilewati (kembali ke Beranda), supaya sekali uji menunjukkan semua yang perlu diperbaiki.
    Future<void> bagian(String nama, Future<void> Function() isinya) async {
      Object? salah;
      StackTrace jejak = StackTrace.empty;
      // galat dari tombol yang bekerja sendiri (tidak ditunggu uji) ikut dicatat di bagian ini, bukan menghentikan seluruh uji
      void lepas(Object e, StackTrace s) {
        final teks = 'BAGIAN GAGAL [$nama] di luar uji: ${'$e'.split('\n').take(4).join(' | ')} | ${'$s'.split('\n').where((x) => x.contains('muawanahqu/')).take(3).join(' < ')}';
        debugPrint(teks);
        gagal.add(teks);
      }

      final selesai = Completer<void>();
      runZonedGuarded(() async {
        try {
          await isinya();
        } catch (e, s) {
          salah = e;
          jejak = s;
        }
        selesai.complete();
      }, lepas);
      await selesai.future;
      final tersisa = t.takeException();
      if (tersisa != null && salah == null) lepas(tersisa as Object, StackTrace.empty);
      if (salah != null) {
        final e = salah!, s = jejak;
        final di = RegExp(r'masuk_test\.dart:(\d+)').allMatches('$s').map((m) => m.group(1)).toSet().join(' < ');
        final teks = 'BAGIAN GAGAL [$nama] baris $di: ${'$e'.split('\n').take(6).join(' | ')}';
        debugPrint(teks);
        gagal.add(teks);
        await gambar(t, 'gagal-$nama').catchError((_) {});
        FocusManager.instance.primaryFocus?.unfocus();
        t.state<NavigatorState>(find.byType(Navigator).first).popUntil((r) => r.isFirst);
        for (var i = 0; i < 12; i++) {
          await t.pump(const Duration(milliseconds: 100));
        }
      }
    }

    // Angka merah dan "Tugas hari ini" sama dengan web untuk akun ini (Senin 11 Jan 2027).
    await bagian('beranda', () async {
      await tunggu(t, find.byKey(const Key('tugas')));
      expect(find.text('6 belum selesai'), findsOneWidget);
      expect(angka('Tahfidz', '8'), findsOneWidget);
      expect(find.byKey(const Key('angka-Asrama Saya')), findsOneWidget);
      expect(angka('Laporan', '4'), findsOneWidget);
      await gambar(t, '2-beranda-staf');
      // ukuran sentuh dan label tombol mengikuti pedoman Flutter
      final semantik = t.ensureSemantics();
      await expectLater(t, meetsGuideline(labeledTapTargetGuideline));
      semantik.dispose();
      await t.tap(find.textContaining('Menuju '));
      await tunggu(t, find.byKey(const Key('kembali')));
      await gambar(t, '2f-jadwal-sholat');
      await kembali(t);
      for (var i = 0; i < 8; i++) {
        await t.pump(const Duration(milliseconds: 100));
      }

      await geser(find.byKey(const Key('tugas-semua')), -150);
      await t.tap(find.byKey(const Key('tugas-semua')));
      await t.pump(const Duration(milliseconds: 300));
      await geser(find.text('Ceklis musyrif'), -150);
      await gambar(t, '2b-beranda-tugas');
      await geser(find.byKey(const Key('hari-ini')), -200);
      expect(find.byKey(const Key('hari-ini-geser')), findsOneWidget); // ayat, hadits, dan dzikir digeser seperti di web
      await gambar(t, '2d-beranda-hari-ini');
      final tabArtikel = find.descendant(of: find.byKey(const Key('kajian')), matching: find.text('Artikel'));
      await geser(tabArtikel, -200);
      await t.tap(tabArtikel);
      await t.pump(const Duration(milliseconds: 300));
      await geser(find.text('Artikel contoh untuk uji'), -150);
      await gambar(t, '2e-beranda-kajian');
      await geser(find.byKey(const Key('atur')), 300);
      await t.tap(find.byKey(const Key('atur')));
      await tunggu(t, find.byKey(const Key('simpan-menu')));
      await gambar(t, '2c-atur');
      await t.tap(find.byKey(const Key('lepas-Rapor')));
      await t.pump(const Duration(milliseconds: 300));
      await t.tap(find.byKey(const Key('simpan-menu')));
      await tunggu(t, find.text('Menu'));
      for (var i = 0; i < 8; i++) {
        await t.pump(const Duration(milliseconds: 100));
      }
      expect(find.text('Rapor'), findsNothing);
    });

    // Absen halaqah: isian awal dari izin, satu santri alpa, simpan, lalu baca dokumennya.
    await bagian('absen', () async {
      await t.tap(find.text('Tahfidz'));
      await tunggu(t, find.text('Absen Halaqah'));
      await t.tap(find.text('Absen Halaqah'));
      await tunggu(t, find.byKey(const Key('simpan')));
      expect(find.text('Terisi sendiri'), findsOneWidget); // t001 sedang izin: terkunci dari surat izinnya
      final pertama = find.byWidgetPredicate((w) => w.key is ValueKey<String> && (w.key! as ValueKey<String>).value.endsWith('-A')).first;
      await t.tap(pertama);
      await t.tap(find.byKey(const Key('t005-T')));
      await t.pump(const Duration(milliseconds: 300));
      await gambar(t, '4-absen');
      await t.tap(find.byKey(const Key('simpan')));
      await tunggu(t, find.byKey(const Key('sudah')));
      final dok = (await FirebaseFirestore.instance.collection('mk_absenHalaqah').doc('h1_2027-01-11_Shubuh').get()).data()!;
      expect(dok.keys.toSet(), {'halaqah', 'tanggal', 'sesi', 'status', 'telat', 'surat', 'guru', 'ts'});
      expect((dok['status'] as Map)['t005'], 'H');
      expect(dok['telat'], {'t005': true});
      expect(dok['surat'], {'t001': 'uji-izin'});
      expect(dok['guru'], 'yudistira');
      expect((dok['status'] as Map).values.where((v) => v == 'A'), hasLength(1));
      expect((dok['status'] as Map).values.where((v) => v == 'I'), hasLength(1));
      await gambar(t, '5-absen-tersimpan');
      await kembali(t);
      await tunggu(t, find.text('Menu Tahfidz'));
      await gambar(t, '6-tahfidz');
    });

    // Ziyadah: santri pertama setor 10 baris, lalu baca dokumennya.
    await bagian('ziyadah', () async {
      await t.tap(find.byKey(const Key('menu-Ziyadah')));
      await tunggu(t, santri);
      await gambar(t, '7-ziyadah-daftar');
      await t.tap(santri.first);
      await tunggu(t, find.byKey(const Key('baris')));
      await t.enterText(find.descendant(of: find.byKey(const Key('baris')), matching: find.byType(TextField)), '10');
      FocusManager.instance.primaryFocus?.unfocus();
      await gambar(t, '8-ziyadah-input');
      await t.tap(find.byKey(const Key('simpan')));
      await tunggu(t, find.text('Sudah setor (1)'));
      final z = (await FirebaseFirestore.instance.collection('mk_setoran').where('jenis', isEqualTo: 'ziyadah').where('tanggal', isEqualTo: '2027-01-11').get()).docs.single;
      expect(z.id.startsWith('z'), isTrue);
      expect(z.data().keys.toSet(), {'santri', 'jenis', 'tanggal', 'sesi', 'juz', 'sebelum', 'sesudah', 'baris', 'salah', 'nilai', 'lulus', 'guru', 'ts'});
      expect(z['baris'], 10);
      expect((z['sesudah'] as int) - (z['sebelum'] as int), 10);
      expect(z['guru'], 'yudistira');
      await kembali(t);
      await tunggu(t, find.text('Menu Tahfidz'));
    });

    // Murojaah: simpan isian bawaan untuk santri pertama.
    await bagian('murojaah', () async {
      await t.tap(find.byKey(const Key('menu-Murojaah')));
      await tunggu(t, santri);
      await t.tap(santri.first);
      await tunggu(t, find.byKey(const Key('simpan')));
      await gambar(t, '9-murojaah');
      await t.ensureVisible(find.byKey(const Key('simpan')));
      await t.pump(const Duration(milliseconds: 300));
      await t.tap(find.byKey(const Key('simpan')));
      await tunggu(t, find.textContaining('Sudah setor ('));
      final m = (await FirebaseFirestore.instance.collection('mk_setoran').where('jenis', isEqualTo: 'murojaah').get()).docs.single;
      expect(m.data().keys.toSet(), {'santri', 'jenis', 'tanggal', 'sesi', 'juz', 'halDari', 'halSampai', 'salah', 'nilai', 'lulus', 'guru', 'ts'});
      // Koreksi: ubah murojaah tadi jadi satu kesalahan, lalu hapus. Keduanya tercatat di riwayat perubahan (mk_log).
      final sudah = find.byWidgetPredicate((w) => w.key is ValueKey<String> && (w.key! as ValueKey<String>).value.startsWith('sudah-'));
      await tunggu(t, sudah);
      await t.ensureVisible(sudah.first);
      await t.pump(const Duration(milliseconds: 300));
      await t.tap(sudah.first);
      final riwayat = find.byWidgetPredicate((w) => w.key is ValueKey<String> && (w.key! as ValueKey<String>).value.startsWith('riwayat-'));
      Future<void> bukaRiwayat() async {
        await tunggu(t, find.byKey(const Key('simpan')));
        for (var i = 0; i < 8 && riwayat.hitTestable().evaluate().isEmpty; i++) {
          await t.drag(find.byType(ListView).last, const Offset(0, -250));
          await t.pump(const Duration(milliseconds: 300));
        }
        await t.tap(riwayat.first);
        await tunggu(t, find.byKey(const Key('koreksi-hapus')));
        await t.pump(const Duration(milliseconds: 400));
      }

      await bukaRiwayat();
      await gambar(t, '9b-koreksi');
      await t.tap(find.byKey(const Key('koreksi-ubah')));
      await tunggu(t, find.text('Koreksi Murojaah'));
      await tunggu(t, find.byKey(const Key('salah')));
      await t.enterText(find.descendant(of: find.byKey(const Key('salah')), matching: find.byType(TextField)), '1');
      FocusManager.instance.primaryFocus?.unfocus();
      await t.pump(const Duration(milliseconds: 600));
      await tunggu(t, find.byKey(const Key('simpan')));
      await t.ensureVisible(find.byKey(const Key('simpan')));
      await t.pump(const Duration(milliseconds: 300));
      await t.tap(find.byKey(const Key('simpan')));
      await tunggu(t, find.text('Input Murojaah'));
      final koreksi = (await FirebaseFirestore.instance.collection('mk_setoran').where('jenis', isEqualTo: 'murojaah').get()).docs.single;
      expect(koreksi['salah'], 1);
      expect(koreksi['ts'], m['ts']);
      expect((koreksi['diubah'] as Map)['oleh'], 'yudistira');
      // tunggu layar selesai membaca ulang (nilai jadi 97)
      await tunggu(t, find.text('Lulus · 97'));
      await bukaRiwayat();
      await t.tap(find.byKey(const Key('koreksi-hapus')));
      await tunggu(t, find.byKey(const Key('ya')));
      await t.tap(find.byKey(const Key('ya')));
      await tunggu(t, find.text('Belum ada murojaah.'));
      expect((await FirebaseFirestore.instance.collection('mk_setoran').where('jenis', isEqualTo: 'murojaah').get()).docs, isEmpty);
      final log = (await FirebaseFirestore.instance.collection('mk_log').where('col', isEqualTo: 'setoran').get()).docs;
      expect(log.map((d) => d['aksi']).toSet(), {'ubah', 'hapus'});
      expect(log.firstWhere((d) => d['aksi'] == 'hapus')['data'], isNotNull);
      await kembali(t);
      await tunggu(t, santri);
      await kembali(t);
      await tunggu(t, find.text('Menu Tahfidz'));
      await kembali(t);
      // Kembali ke Beranda: angka dan tugas dibaca ulang (absen Shubuh sudah diisi; dari 9 santri satu sudah setor, satu sedang pulang).
      await tunggu(t, find.text('5 belum selesai'));
      expect(angka('Tahfidz', '7'), findsOneWidget);
    });

    // Absen cepat dari daftar tugas: satu alpa, simpan, baca dokumennya.
    await bagian('absen-cepat', () async {
      final dhuha0 = find.text('Absen halaqah Dhuha');
      await tunggu(t, dhuha0);
      final gulir = Scrollable.of(t.element(dhuha0)).position, semula = gulir.pixels;
      await Scrollable.ensureVisible(t.element(dhuha0), alignment: .5);
      await t.pump(const Duration(milliseconds: 300));
      await t.tap(dhuha0);
      await tunggu(t, find.byKey(const Key('lembar-simpan')));
      // tunggu lembar selesai naik, supaya ketukan tidak meleset
      for (var i = 0; i < 10; i++) {
        await t.pump(const Duration(milliseconds: 100));
      }
      await t.tap(find.byWidgetPredicate((w) => w.key is ValueKey<String> && (w.key! as ValueKey<String>).value.startsWith('lembar-') && (w.key! as ValueKey<String>).value.endsWith('-A')).first);
      await gambar(t, '2g-lembar-absen');
      await t.tap(find.byKey(const Key('lembar-simpan')));
      await tunggu(t, find.text('4 belum selesai'));
      final dhuha = (await FirebaseFirestore.instance.collection('mk_absenHalaqah').doc('h1_2027-01-11_Dhuha').get()).data()!;
      expect(dhuha.keys.toSet(), {'halaqah', 'tanggal', 'sesi', 'status', 'surat', 'guru', 'ts'});
      expect((dhuha['status'] as Map).values.where((v) => v == 'A'), hasLength(1));
      await gambar(t, '2h-sesudah-simpan');
      gulir.jumpTo(semula); // bagian berikutnya mengandalkan letak gulir semula (nama di kepala Beranda masih terpasang)
      await t.pump(const Duration(milliseconds: 300));
    });

    // Infaq: isi nominal dan nama, kirim konfirmasi (diterima aturan database).
    await bagian('infaq', () async {
      ScaffoldMessenger.of(t.element(find.byKey(const Key('beranda')))).clearSnackBars();
      await t.pump(const Duration(milliseconds: 500));
      await geser(find.byKey(const Key('infaq')), 250);
      await t.tap(find.byKey(const Key('infaq')));
      await tunggu(t, find.byKey(const Key('infaq-sekarang')));
      await t.tap(find.byKey(const Key('infaq-sekarang')));
      await tunggu(t, find.byKey(const Key('infaq-nominal')));
      await gambar(t, '10-infaq');
      await t.enterText(find.byKey(const Key('infaq-nominal')), '50000');
      Future<void> gulirKe(Key k) async {
        await t.scrollUntilVisible(find.byKey(k), 200, scrollable: find.descendant(of: find.byKey(const ValueKey('daftar-infaq-pilih')), matching: find.byType(Scrollable)).first);
        await t.pump(const Duration(milliseconds: 300));
      }

      await gulirKe(const Key('infaq-nama'));
      await t.enterText(find.byKey(const Key('infaq-nama')), 'Hamba Uji');
      FocusManager.instance.primaryFocus?.unfocus();
      await t.pump(const Duration(milliseconds: 600));
      await gulirKe(const Key('infaq-lanjut'));
      await t.tap(find.byKey(const Key('infaq-lanjut')));
      await tunggu(t, find.byKey(const Key('infaq-simpan-gambar')));
      await gambar(t, '10b-infaq-qris');
      await t.scrollUntilVisible(find.byKey(const Key('infaq-kirim')), 250, scrollable: find.descendant(of: find.byKey(const ValueKey('daftar-infaq-bayar')), matching: find.byType(Scrollable)).first);
      await t.pump(const Duration(milliseconds: 300));
      await t.tap(find.byKey(const Key('infaq-kirim')));
      await tunggu(t, find.byKey(const Key('infaq-selesai')));
      await t.tap(find.byKey(const Key('infaq-selesai')));
      await tunggu(t, find.byKey(const Key('infaq-pembuka')));
      await gambar(t, '10c-infaq-pembuka');
      Navigator.of(t.element(find.byKey(const Key('infaq-pembuka')))).pop();
      await tunggu(t, find.byKey(const Key('nama')));
    });

    // Asrama Saya: isi mutaba'ah, koreksi, hapus (tercatat di mk_log), lalu centang ceklis.
    await bagian('asrama', () async {
      ScaffoldMessenger.of(t.element(find.byKey(const Key('beranda')))).clearSnackBars();
      await geser(find.text('Asrama Saya'), 250);
      await t.tap(find.text('Asrama Saya'));
      await tunggu(t, find.byKey(const Key("menu-Mutaba'ah")));
      await gambar(t, '11-asrama');
      await t.tap(find.byKey(const Key("menu-Mutaba'ah")));
      await tunggu(t, find.byKey(const Key('mut-simpan')));
      await gambar(t, '11b-mutabaah');
      await t.tap(find.byKey(const Key('mut-simpan')));
      await tunggu(t, find.textContaining('tersimpan'));
      final mut = (await FirebaseFirestore.instance.collection('mk_mutabaah').where('tanggal', isEqualTo: '2027-01-11').get()).docs.single;
      expect(mut.data().keys.toSet(), {'santri', 'tanggal', 'ibadah', 'butir', 'adab', 'guru', 'ts'});
      ScaffoldMessenger.of(t.element(find.byKey(const Key('mut-daftar')))).clearSnackBars();
      await t.pump(const Duration(milliseconds: 500));
      await t.tap(find.byKey(Key('mut-${mut['santri']}')));
      await tunggu(t, find.byKey(const Key('mut-sudah')));
      Future<void> gulirMut(Key k) async {
        await t.scrollUntilVisible(find.byKey(k), 250, scrollable: find.descendant(of: find.byKey(const Key('mut-daftar')), matching: find.byType(Scrollable)).first);
        await t.pump(const Duration(milliseconds: 300));
      }

      await gulirMut(const Key('mut-ubah'));
      await t.tap(find.byKey(const Key('mut-ubah')));
      await tunggu(t, find.byKey(const Key('mut-simpan')));
      // satu butir benar-benar diubah: simpan tanpa perubahan memang tidak ditulis dan tidak dicatat di riwayat
      t.widget<ListView>(find.byKey(const Key('mut-daftar'))).controller!.jumpTo(0);
      await t.pump(const Duration(milliseconds: 300));
      await gulirMut(const Key('adab-0'));
      await t.tap(find.byKey(const Key('adab-0')));
      await t.pump(const Duration(milliseconds: 300));
      await t.tap(find.byKey(const Key('mut-simpan')));
      await tunggu(t, find.text("Mutaba'ah diperbarui"));
      final koreksi = (await FirebaseFirestore.instance.collection('mk_mutabaah').doc(mut.id).get()).data()!;
      expect((koreksi['adab'] as List).contains(0), isNot((mut['adab'] as List).contains(0)));
      expect(koreksi['diubah'], isNotNull);
      ScaffoldMessenger.of(t.element(find.byKey(const Key('mut-daftar')))).clearSnackBars();
      await t.pump(const Duration(milliseconds: 500));
      await gulirMut(const Key('mut-hapus'));
      await t.tap(find.byKey(const Key('mut-hapus')));
      await tunggu(t, find.byKey(const Key('ya')));
      await t.tap(find.byKey(const Key('ya')));
      await tunggu(t, find.text("Mutaba'ah dihapus"));
      expect((await FirebaseFirestore.instance.collection('mk_mutabaah').where('tanggal', isEqualTo: '2027-01-11').get()).docs, isEmpty);
      final logMut = (await FirebaseFirestore.instance.collection('mk_log').where('col', isEqualTo: 'mutabaah').get()).docs;
      expect(logMut.map((d) => d['aksi']).toSet(), {'ubah', 'hapus'});
      await kembali(t);
      await tunggu(t, find.byKey(const Key('menu-Ceklis Musyrif')));
      await t.tap(find.byKey(const Key('menu-Ceklis Musyrif')));
      await tunggu(t, find.byKey(const Key('ceklis-bangun')));
      await t.tap(find.byKey(const Key('ceklis-bangun')));
      await tunggu(t, find.text('Tersimpan'));
      await gambar(t, '11c-ceklis');
      final kh = (await FirebaseFirestore.instance.collection('mk_khidmah').doc('yudistira_2027-01-11').get()).data()!;
      expect(kh.keys.toSet(), {'musyrif', 'asrama', 'tanggal', 'cek', 'ts', 'ubah'});
      expect(kh['cek'], contains('bangun'));
      await kembali(t);
      await tunggu(t, find.byKey(const Key("menu-Mutaba'ah")));
      await kembali(t);
      await tunggu(t, find.byKey(const Key('nama')));
    });

    // Mapel: absen kelas di luar jadwal, koreksi (tercatat), lalu jurnal.
    await bagian('mapel', () async {
      final mapel = find.textContaining(RegExp(r'^Mapel '));
      if (mapel.evaluate().isEmpty) {
        await geser(find.text('Lainnya'), 250);
        await t.tap(find.text('Lainnya'));
        await t.pump(const Duration(milliseconds: 500));
      }
      await geser(mapel.first, -150);
      await t.tap(mapel.first);
      await tunggu(t, find.byKey(const Key('menu-Absen Kelas')));
      await gambar(t, '12-mapel');
      await t.ensureVisible(find.byKey(const Key('menu-Absen Kelas')));
      await t.pump(const Duration(milliseconds: 300));
      await t.tap(find.byKey(const Key('menu-Absen Kelas')));
      await tunggu(t, find.byKey(const Key('kelas-8')));
      await t.tap(find.byKey(const Key('kelas-8')));
      await tunggu(t, find.byKey(const Key('kelas-simpan')));
      await gambar(t, '12b-absen-kelas');
      await t.tap(find.byKey(const Key('kelas-simpan')));
      await tunggu(t, find.byKey(const Key('kelas-sudah')));
      var kelas = (await FirebaseFirestore.instance.collection('mk_absenKelas').get()).docs.single;
      expect(kelas.data().keys.toSet(), {'jadwal', 'kelas', 'mapel', 'guru', 'tanggal', 'status', 'telat', 'surat', 'materi', 'target', 'ts'});
      ScaffoldMessenger.of(t.element(find.byKey(const Key('kelas-sudah')))).clearSnackBars();
      await t.pump(const Duration(milliseconds: 500));
      await t.ensureVisible(find.byKey(const Key('isi-jurnal')));
      await t.pump(const Duration(milliseconds: 300));
      await t.tap(find.byKey(const Key('isi-jurnal')));
      await tunggu(t, find.byKey(const Key('jurnal-materi')));
      await t.enterText(find.byKey(const Key('jurnal-materi')), 'Materi uji');
      FocusManager.instance.primaryFocus?.unfocus();
      await t.pump(const Duration(milliseconds: 600));
      await t.scrollUntilVisible(find.byKey(const Key('jurnal-simpan')), 250, scrollable: find.descendant(of: find.byKey(const Key('jurnal-daftar')), matching: find.byType(Scrollable)).first);
      await t.pump(const Duration(milliseconds: 300));
      await t.tap(find.byKey(const Key('jurnal-simpan')));
      await tunggu(t, find.byKey(const Key('kelas-sudah'))); // kembali ke absen sesudah jurnal tersimpan
      await t.pump(const Duration(milliseconds: 500));
      kelas = (await FirebaseFirestore.instance.collection('mk_absenKelas').get()).docs.single;
      expect(kelas['materi'], 'Materi uji');
      expect((kelas['status'] as Map), isNotEmpty);
      await kembali(t);
      await tunggu(t, find.byKey(const Key('kelas-8')));
      await kembali(t);
      await tunggu(t, find.byKey(const Key('menu-Absen Kelas')));

      // Izin guru: ajukan, ubah, hapus; ubah dan hapus tercatat di mk_log.
      await t.scrollUntilVisible(find.byKey(const Key('menu-Izin Guru')), 250, scrollable: find.byType(Scrollable).last);
      await t.pump(const Duration(milliseconds: 300));
      await t.tap(find.byKey(const Key('menu-Izin Guru')));
      await tunggu(t, find.text('Belum ada izin.'));
      final daftarIzin = find.descendant(of: find.byKey(const Key('izin-daftar')), matching: find.byType(Scrollable)).first;
      Future<void> simpanIzin(String alasan) async {
        // langsung ke kotaknya: papan ketik HP tiruan kadang mengembalikan tulisan lama
        t.widget<TextField>(find.byKey(const Key('izin-alasan'))).controller!.text = alasan;
        await t.pump(const Duration(milliseconds: 200));
        FocusManager.instance.primaryFocus?.unfocus();
        await t.pump(const Duration(milliseconds: 600));
        await t.scrollUntilVisible(find.byKey(const Key('izin-simpan')), 200, scrollable: daftarIzin);
        await t.pump(const Duration(milliseconds: 300));
        await t.tap(find.byKey(const Key('izin-simpan')));
        await t.pump(const Duration(seconds: 2));
        ScaffoldMessenger.of(t.element(find.byKey(const Key('izin-daftar')))).clearSnackBars();
        await t.pump(const Duration(milliseconds: 500));
      }
      Future<void> pilihIzin(String kunci) async {
        final butir = find.textContaining('· ketuk untuk ubah/hapus');
        await t.scrollUntilVisible(butir, 200, scrollable: daftarIzin);
        await t.pump(const Duration(milliseconds: 300));
        await t.tap(butir);
        await tunggu(t, find.byKey(Key(kunci)));
        await t.pump(const Duration(milliseconds: 500));
        await t.tap(find.byKey(Key(kunci)));
        await t.pump(const Duration(milliseconds: 600));
      }
      await simpanIzin('Izin contoh');
      var izinGuru = (await FirebaseFirestore.instance.collection('mk_izinGuru').where('alasan', isEqualTo: 'Izin contoh').get()).docs.single;
      expect(izinGuru.data().keys.toSet(), {'guru', 'tanggal', 'jenis', 'alasan', 'pengganti', 'ts'});
      await gambar(t, '13-izin-guru');
      await pilihIzin('izin-ubah');
      await simpanIzin('Izin diubah');
      izinGuru = (await FirebaseFirestore.instance.collection('mk_izinGuru').where('alasan', isEqualTo: 'Izin diubah').get()).docs.single;
      expect(izinGuru.data()['diubah'], isNotNull);
      await pilihIzin('izin-hapus');
      await t.tap(find.byKey(const Key('ya')));
      await t.pump(const Duration(seconds: 2));
      expect((await FirebaseFirestore.instance.collection('mk_izinGuru').where('alasan', isEqualTo: 'Izin diubah').get()).docs, isEmpty);
      final catatan = await FirebaseFirestore.instance.collection('mk_log').where('col', isEqualTo: 'izinGuru').get();
      expect([for (final d in catatan.docs) d['aksi']]..sort(), ['hapus', 'ubah']);
      await kembali(t);
      await tunggu(t, find.byKey(const Key('menu-Izin Guru')));
      await kembali(t);
      await tunggu(t, find.byKey(const Key('nama')));
      // folder "Lainnya" tetap terbuka sesudah kembali dari menunya
      t.state<NavigatorState>(find.byType(Navigator).first).popUntil((r) => r.isFirst);
      await t.pump(const Duration(milliseconds: 600));
    });

    // Putaran 2: simpan, koreksi, dan hapus tiap jenis dokumen baru, lalu buka layarnya (isi formulir diuji di simpan_test).
    Future<Set<String>> aksiLog(String kol, String id) async => {for (final d in (await db.collection('mk_log').where('col', isEqualTo: kol).get()).docs) if (d['id'] == id) '${d['aksi']}'};
    const dasar = {'santri': 't001', 'oleh': 'yudistira', 'ts': 1799620000000};
    final uji = <(String, String, Map<String, dynamic>, Map<String, dynamic>)>[
      ('izin', 'uji-i', {...dasar, 'jenis': 'Keluar', 'status': 'aktif', 'keluar': '2027-01-10T08:00:00.000Z', 'kembali': '2027-01-12T08:00:00.000Z', 'alasan': 'Izin contoh'}, {'alasan': 'Izin diubah'}),
      ('bap', 'uji-b', {'santri': 't001', 'pencatat': 'yudistira', 'tanggal': '2027-01-10', 'jenis': 'Terlambat contoh', 'tingkat': 'Ringan', 'poin': 5, 'kronologi': 'Rahasia contoh', 'ts': 1799620000000}, {'kronologi': 'Rahasia diubah'}),
      ('cekSehat', 't001_2027-01', {...dasar, 'bulan': '2027-01', 'tanggal': '2027-01-09', 'bb': 40, 'tb': 150, 'keluhan': ['pusing'], 'tanda': <String>[]}, {'bb': 41}),
      ('prestasi', 'uji-p', {...dasar, 'tanggal': '2027-01-09', 'lomba': 'Lomba contoh', 'capaian': 'Juara 1', 'tingkat': 'Kabupaten/Kota', 'rapor': true}, {'capaian': 'Juara 2'}),
      ('raporCatatan', 't001_midgenap', {'santri': 't001', 'periode': 'mid', 'sem': 'Genap', 'teks': 'Catatan contoh', 'oleh': 'yudistira', 'ts': 1799620000000}, {'teks': 'Catatan diubah'}),
      ('tahsin', 'uji-t', {'santri': 't001', 'tanggal': '2027-01-09', 'jilid': 1, 'halDari': 1, 'halSampai': 2, 'nilai': 80, 'guru': 'yudistira', 'ts': 1799620000000}, {'nilai': 85}),
      ('nilaiTahfidz', 'uji-nt', {'santri': 't001', 'smt': 90, 'guru': 'yudistira', 'ts': 1799620000000}, {'smt': 92}),
      ('nilaiMapel', 'it_8', {'mapel': 'it', 'kelas': '8', 'pts': {'t001': 80}, 'guru': 'yudistira', 'ts': 1799620000000}, {'pts': {'t001': 88}}),
      ('silabus', 'uji-s', {'mapel': 'it', 'kelas': '8', 'materi': [<String, dynamic>{'id': 'm1', 'judul': 'Materi contoh'}], 'oleh': 'yudistira', 'ts': 1799620000000}, {'status': 'diajukan'}),
      ('ttd', 'yudistira', {'img': 'data:image/png;base64,iVBORw0KGgo=', 'w': 10, 'h': 10, 'cara': 'tulis', 'hitam': 1, 'ts': 1799620000000}, {'cara': 'foto'}),
      ('tindakLanjut', 'uji-tl', {'status': 'baru', 'pj': 'yudistira', 'riwayat': <Object>[], 'oleh': 'yudistira', 'ts': 1799620000000}, {'status': 'selesai'}),
    ];
    for (final (kol, id, dok, ubah) in uji) {
      await bagian('simpan $kol', () async {
        await Toko.i.siapkan([kol]);
        await Simpan.tulis(kol, id, dok);
        for (var i = 0; i < 100 && L.get(kol, id) == null; i++) {
          await t.pump(const Duration(milliseconds: 100));
        }
        await Simpan.tulis(kol, id, ubah, gabung: true, ket: 'Uji $kol');
        final kini = (await db.collection('mk_$kol').doc(id).get(const GetOptions(source: Source.server))).data()!;
        expect(kini.keys, containsAll(dok.keys), reason: kol);
        expect('${kini[ubah.keys.first]}', '${ubah.values.first}', reason: kol);
      });
    }
    await bagian('ustadz pengganti', () async {
      final lain = halaqahBawaan.firstWhere((x) => x['guru'] != 'yudistira');
      final h = (await Data.muatHalaqah('yudistira', halaqah: '${lain['id']}'))!;
      expect((h.id, h.idGuru), (lain['id'], 'yudistira'));
      await lihat(t, '13b-pengganti', LayarTahfidz(idGuru: 'yudistira', namaGuru: 'Contoh', halaqah: h.id));
    });
    await bagian('catatan rahasia', () async {
      await Simpan.tulis('kinerjaApresiasi', 'uji-ka', {'ke': 'ridho', 'dari': 'yudistira', 'p': 'a1', 'teks': 'Terima kasih', 'ts': 1799620000000});
      await Simpan.tulis('rekapPimpinan', '29_2027-01', {'pondok': '29', 'bulan': '2027-01', 'ts': 1799620000000}, gabung: true);
      final rahasia = (await db.collection('mk_log').where('col', isEqualTo: 'bap').get()).docs;
      expect(rahasia, isNotEmpty);
      expect('${[for (final d in rahasia) d.data()]}', isNot(contains('Rahasia')));
    });

    await lihat(t, '14-kesantrian', const LayarKesantrian());
    await lihat(t, '14b-izin', const LayarIzinSantri(id: 'uji-i'), ada: 'Izin diubah');
    await lihat(t, '14c-rekap-kesantrian', const LayarRekapKesantrian());
    await lihat(t, '15-cek-kesehatan', const LayarCekSehat());
    await lihat(t, '16-rapor', const LayarRapor());
    await lihat(t, '16b-rapor-santri', const LayarRaporSantri(sid: 't001'), ada: 'Ibrahim Saputra');
    // Lembar A4 dari kode web: tampil di HP, lalu PDF dan Word-nya benar-benar jadi.
    LayarCetakUji.tanpaBagikan = true;
    for (final (nama, judul, cetakan, word) in [
      ('16c-surat-izin', 'Surat izin', Cetakan.surat('izin', 'uji-i', 't001'), false),
      ('16d-surat-bap', 'Berita acara', Cetakan.surat('bap', 'uji-b', 't001'), false),
      ('16e-rapor-a4', 'Rapor akhir semester', Cetakan.rapor('t001', 'smt', null), true),
      ('16f-laporan-ananda', 'Laporan ananda', Cetakan.ananda(['t001'], '2027-01-12'), false),
      ('16h-jawaban', 'Jawaban', Cetakan.jawab({'tanya': 'Apa rukun wudhu?', 'topik': 'Wudhu', 't': '**Rukun wudhu ada enam.**\n\n**Rinciannya**\n1. Niat\n2. Membasuh wajah', 'sumber': [{'sb': 'Safinah', 'jd': 'Rukun wudhu', 'ar': 'فُرُوْضُ الْوُضُوْءِ سِتَّةٌ', 'tr': 'Rukun wudhu ada enam.', 'sumber': ''}]}), false),
    ]) {
      await bagian('lembar $judul', () async {
        t.state<NavigatorState>(find.byType(Navigator).first).push(MaterialPageRoute<void>(builder: (_) => LayarCetak(judul: judul, cetakan: cetakan, word: word)));
        await tunggu(t, find.byKey(const Key('cetak-siap')));
        await gambar(t, nama);
        debugPrint('FOTO_HP hp-$nama');
        for (final jenis in ['pdf', if (word) 'docx']) {
          LayarCetakUji.terakhir = null;
          await t.tap(find.byKey(Key('cetak-$jenis')));
          for (var i = 0; i < 600 && LayarCetakUji.terakhir == null; i++) {
            await t.pump(const Duration(milliseconds: 100));
          }
          final b = LayarCetakUji.terakhir!;
          expect(String.fromCharCodes(b.take(4)), jenis == 'pdf' ? '%PDF' : 'PK\u0003\u0004', reason: judul);
          expect(b.length, greaterThan(20000), reason: judul);
          debugPrint('LEMBAR $judul $jenis ${b.length ~/ 1024} KB');
        }
        t.state<NavigatorState>(find.byType(Navigator).first).pop();
        await t.pump(const Duration(seconds: 1));
      });
    }
    for (final g in const ['lari', 'ketapel', 'gelembung', 'menara']) {
      await bagian('permainan $g', () async {
        await IsiKuis.muat();
        t.state<NavigatorState>(find.byType(Navigator).first).push(MaterialPageRoute<void>(builder: (_) => LayarSeru(g: g, m: 'anak')));
        await tunggu(t, find.byKey(const Key('seru-siap')));
        for (var i = 0; i < 15; i++) {
          await t.pump(const Duration(milliseconds: 200));
        }
        await gambar(t, '16g-seru-$g');
        debugPrint('FOTO_HP hp-16g-seru-$g');
        t.state<NavigatorState>(find.byType(Navigator).first).pop();
        await t.pump(const Duration(seconds: 1));
      });
    }
    // Pembaca PDF di dalam aplikasi, memakai PDF yang baru saja jadi.
    await bagian('baca pdf', () async {
      final isi = LayarCetakUji.terakhir!;
      t.state<NavigatorState>(find.byType(Navigator).first).push(MaterialPageRoute<void>(builder: (_) => LayarPdf(judul: 'Dokumen contoh', isi: () async => isi)));
      await tunggu(t, find.byKey(const Key('pdf-siap')));
      await t.pump(const Duration(seconds: 1));
      await gambar(t, '16i-baca-pdf');
      debugPrint('FOTO_HP hp-16i-baca-pdf');
      t.state<NavigatorState>(find.byType(Navigator).first).pop();
      await t.pump(const Duration(seconds: 1));
    });
    await lihat(t, '17-hari-ini', const LayarHariIni());
    await lihat(t, '18-laporan', const LayarLaporan());
    await lihat(t, '19-kinerja', const LayarKinerja());
    await lihat(t, '20-silabus', const LayarSilabusEdit(mapel: 'it', kelas: '8'));
    await lihat(t, '20b-nilai', const LayarNilaiMapel(mapel: 'it', kelas: '8'));
    await lihat(t, '21-tahsin', const LayarTahsin());
    await lihat(t, '21b-rekap-tahfidz', const LayarRekapTahfidz());
    await bagian('gelap', () async {
      Tema.atur('gelap');
      await tunggu(t, find.byKey(const Key('nama')));
      await gambar(t, '21c-beranda-gelap');
      await lihat(t, '21d-hari-ini-gelap', const LayarHariIni());
      await lihat(t, '21e-kesehatan-gelap', const LayarCekSehat());
    });
    Tema.atur('terang');
    await tunggu(t, find.byKey(const Key('nama')));

    for (final (kol, id, _, _) in uji) {
      if (kol == 'bap' || kol == 'cekSehat') continue; // dipakai di uji hak lihat Mudir di bawah
      await bagian('hapus $kol', () async {
        await Simpan.hapus(kol, id, ket: 'Uji hapus $kol');
        expect((await db.collection('mk_$kol').doc(id).get(const GetOptions(source: Source.server))).exists, isFalse, reason: kol);
        expect(await aksiLog(kol, id), {'ubah', 'hapus'}, reason: kol);
      });
    }
    await bagian('salinan tamu', () async {
      await db.collection('mk_publik').doc('uji-tamu').set({'id': 'uji-tamu', 'waktu': kini, 'tipe': 'pengumuman', 'label': 'Pengumuman', 'rubrik': 'Informasi Pondok', 'judul': 'Kabar contoh untuk tamu', 'isi': 'Isi contoh.', 'pengumuman': true, 'nSuka': 0});
    });
    // Tanpa internet: akun tetap terbuka, absen masuk antrean, lalu terkirim sekali saat tersambung lagi.
    await bagian('luring', () async {
      final h = (await Data.muatHalaqah('yudistira'))!, sesi = h.sesi.last, ref = db.collection('mk_absenHalaqah').doc('${h.id}_2027-01-11_$sesi');
      expect((await ref.get(server)).exists, isFalse, reason: sesi);
      await db.disableNetwork();
      // disableNetwork tidak menahan transaksi (di HP yang sungguh tanpa sinyal transaksinya gagal), jadi aplikasi dibuat tahu dulu bahwa sambungannya putus
      expect(await Sambungan.coba(), isFalse);
      expect(Sambungan.putus.value, isTrue);
      final tunda = Data.simpanAbsen(h, sesi, {for (final s in h.santri) s.id: 'H'});
      for (var i = 0; i < 90; i++) {
        await t.pump(const Duration(milliseconds: 100));
      }
      expect(await tunda, HasilKirim.antre);
      // isian lain juga masuk antrean dan langsung tampil di layar
      final anak = h.santri.first, mut = db.collection('mk_mutabaah').doc('${anak.id}_2027-01-12');
      final masuk = Antrean.masuk;
      await DataAsrama.simpanMutabaah(anak, '2027-01-12', const [0, 1], const [0], null, menyusul: false);
      expect(Antrean.masuk, masuk + 1);
      expect(Antrean.tempel('mutabaah', const {}), contains(mut.id));
      await tunggu(t, find.byKey(const Key('bar-status')));
      await gambar(t, '18-luring-beranda');
      expect((await Data.muatHalaqah('yudistira'))!.santri.length, h.santri.length);
      expect((await Data.absenTersimpan(h, sesi))!.menunggu, isTrue);
      expect((await Data.lanjutkan())!.id, 'yudistira');
      await t.tap(find.byKey(const Key('bar-status')));
      await tunggu(t, find.text('Isian belum terkirim'));
      await gambar(t, '18b-luring-antrean');
      await db.enableNetwork();
      // terkirim sendiri, tanpa menekan apa pun
      for (var i = 0; i < 900 && Antrean.isi.isNotEmpty; i++) {
        await t.pump(const Duration(milliseconds: 100));
      }
      await tunggu(t, find.text('Semua isian sudah terkirim.'));
      expect((await mut.get(server)).data()!['ibadah'], [0, 1]);
      final d = (await ref.get(server)).data()!;
      expect(d.keys.toSet(), {'halaqah', 'tanggal', 'sesi', 'status', 'guru', 'ts'});
      await kembali(t);
      await tunggu(t, find.byKey(const Key('nama')));
    });
    // Yang tertulis di HP hanya yang boleh, dan hilang sesudah keluar akun.
    final simpanan = Directory('${(await getApplicationCacheDirectory()).path}/pondok');
    await bagian('isi simpanan', () async {
      await Future<void>.delayed(const Duration(seconds: 4));
      // data pondok disalin sendiri di belakang layar, juga BAP (terkunci) karena akun ini wali asrama
      for (var i = 0; i < 600 && !(Simpanan.ada('bap@toko') && Simpanan.ada('cekSehat@toko')); i++) {
        await t.pump(const Duration(milliseconds: 100));
      }
      for (final k in ['setoran@toko', 'mutabaah@toko', 'jadwal', 'bap@toko', 'cekSehat@toko']) {
        expect(Simpanan.ada(k), isTrue, reason: k);
      }
      final teks = [for (final f in simpanan.listSync(recursive: true).whereType<File>()) latin1.decode(f.readAsBytesSync())].join();
      expect(teks, isNotEmpty);
      for (final k in ['pelanggaran', 'kronologi', 'keluhan', 'tdSis']) {
        expect(teks, isNot(contains('"$k"')), reason: k);
      }
    });
    // Hemat bacaan: catatan lama dilanjutkan dari HP, isinya tetap sama persis dengan database.
    await bagian('catatan lama dari HP', () async {
      final db = FirebaseFirestore.instance, kini = DateTime.now().millisecondsSinceEpoch;
      await db.doc('mk_ubahLama/_aktif').set({'ts': kini});
      Future<void> buka(bool dariHp) async {
        Toko.i.tutup();
        await Toko.i.siapkan(const ['santriEdit', 'halaqahEdit', 'asramaEdit', 'staffEdit', 'absenHalaqah', 'mutabaah', 'izin']);
        for (var i = 0; i < 150 && const ['absenHalaqah', 'mutabaah', 'izin'].any(Toko.i.basi); i++) {
          await t.pump(const Duration(milliseconds: 100));
        }
        for (final k in const ['absenHalaqah', 'mutabaah', 'izin']) {
          expect(Toko.i.dariHpUji(k), dariHp, reason: k);
          final ada = (await db.collection('mk_$k').get(const GetOptions(source: Source.server))).docs;
          expect(Toko.i[k].keys.toSet(), {for (final d in ada) d.id}, reason: k);
        }
        for (var i = 0; i < 60; i++) {
          await t.pump(const Duration(milliseconds: 100)); // salinannya ditulis 3 detik kemudian
        }
      }

      for (final k in const ['absenHalaqah', 'mutabaah', 'izin']) {
        await Simpanan.hapus('$k@toko');
      }
      await buka(false);
      await buka(true);
    });
    await bagian('isi luring', () async {
      for (var i = 0; i < 2400 && !Bekal.lengkap; i++) {
        await t.pump(const Duration(milliseconds: 100));
      }
      debugPrint('BEKAL ${Bekal.status.value}');
      expect(Bekal.lengkap, isTrue);
      expect(await Berkas.ada('tafsir/18.json'), isTrue);
    });
    await keluar(t);
    if (simpanan.existsSync()) gagal.add('simpanan masih ada sesudah keluar');

    // Mudir hanya menerima rekapan: rincian BAP dan kesehatan ditolak database, layarnya tetap terbuka tanpa nama santri.
    await isi(t, 'syamsul', 'syamsul-uji');
    await tunggu(t, find.byKey(const Key('nama')));
    await bagian('hak Mudir', () async {
      expect(await ditolak(() => db.collection('mk_bap').get(server)), isTrue);
      expect(await ditolak(() => db.collection('mk_cekSehat').get(server)), isTrue);
      expect(await ditolak(() => db.collection('mk_bap').doc('uji-b').set({'santri': 't001'})), isTrue);
      expect(await ditolak(() => db.collection('mk_rekapPimpinan').doc('29_2027-01').set({'pondok': '29'})), isTrue);
      expect((await db.collection('mk_rekapPimpinan').doc('29_2027-01').get(server)).exists, isTrue);
    });
    await lihat(t, '22-mudir-kesantrian', const LayarRekapKesantrian());
    await lihat(t, '22b-mudir-hari-ini', const LayarHariIni());
    await lihat(t, '22c-mudir-laporan', const LayarLaporan());
    await keluar(t);

    // Admin: hanya administrasi. Tiap jenis dokumennya disimpan, dikoreksi, lalu dihapus menurut aturan pondok.
    await isi(t, 'khanza', 'khanza-uji');
    await tunggu(t, find.byKey(const Key('nama')));
    await bagian('menu Admin', () async {
      for (final m in const ['Pantauan Santri', 'Kurikulum', 'Kesantrian', 'Pengelolaan Tahfidz', 'Hari Ini', 'Kamus Bahasa']) {
        expect(find.text(m), findsNothing, reason: 'Admin tanpa menu Wadir dan menu umum');
      }
    });
    // Catatan otomatis untuk Admin: tersimpan menurut aturan pondok, angkanya terjumlah, dan HP bisa dikeluarkan dari daftar.
    await bagian('catatan pemakaian', () async {
      final bln = DateTime.now().toUtc().add(const Duration(hours: 7)).toIso8601String().substring(0, 7), u = Data.uid, id = 'khanza_$bln';
      final awal = ((await db.collection('mk_pakai').doc(id).get(server)).data()?['tanya'] as int?) ?? 0;
      for (var i = 0; i < 2; i++) {
        await Data.tambahAngka('pakai', id, {'pelaku': 'khanza', 'jenis': 'staff', 'bln': bln, 'ts': kini}, {'h': {'01': {'d': 20, 'b': 1}}, 'mn': {'tahfidz': 1}, 'tanya': 1, 'ai': {'gemini-3.5-flash-lite': {'n': 1, 'i': 10, 'o': 5}}});
      }
      final p = (await db.collection('mk_pakai').doc(id).get(server)).data()!;
      expect(p['tanya'], awal + 2);
      expect(((p['h'] as Map)['01'] as Map)['d'], greaterThanOrEqualTo(40));
      await Data.tulisLangsung('hadir', u, {'pelaku': 'khanza', 'jenis': 'staff', 'on': true, 'sejak': kini, 'ts': kini, 'versi': versiHp});
      await Data.tulisLangsung('perangkat', u, {'pelaku': 'khanza', 'hp': await Catat.namaHp(), 'versi': versiHp, 'ts': kini});
      await Catat.galat(StateError('Galat contoh'), StackTrace.current);
      expect((await Data.terbaru('galat', 'ts', 5)).map((x) => x['pesan']), contains('Bad state: Galat contoh'));
      expect((await Data.terbaru('perangkat', 'ts', 50)).any((x) => x['id'] == u && '${x['hp']}'.startsWith('Android ')), isTrue);
      await Data.tulisLangsung('umpanAI', 'uji-um', {'nilai': 'naik', 'tanya': '[Tanya Kitab] contoh', 'jawab': 'x', 'alasan': '', 'catatan': '', 'oleh': 'khanza', 'peran': 'staf', 'ts': kini, 'selesai': true});
    });
    await lihat(t, '22d-admin-pantauan', const LayarPantauPengguna());
    await lihat(t, '22e-admin-pemakaian-akun', const LayarPemakaianAkun(), ada: 'Pemakaian Akun');
    const foto = 'data:image/jpeg;base64,/9j/4AAQ';
    final admin = <(String, String, Map<String, dynamic>, Map<String, dynamic>?)>[
      ('pengumuman', 'uji-pg', {'judul': 'Pengumuman contoh', 'isi': 'Isi', 'lampiran': '', 'link': '', 'poster': '', 'oleh': 'khanza', 'ts': kini}, {'isi': 'Isi diubah'}),
      ('alumni', 'uji-al', {'nama': 'Alumni contoh', 'nis': '', 'lulus': '2025', 'lanjut': '', 'kota': '', 'hp': '', 'catatan': '', 'ts': kini}, {'kota': 'Metro'}),
      ('alumniKabar', 'uji-ak', {'alumni': 'uji-al', 'nama': 'Alumni contoh', 'lulus': '2025', 'judul': 'Kabar contoh', 'isi': '', 'publik': false, 'ts': kini, 'oleh': 'khanza'}, {'judul': 'Kabar diubah'}),
      ('dokumen', 'uji-dk', {'judul': 'Dokumen contoh', 'kategori': 'Aturan santri', 'untuk': 'semua', 'isi': 'Isi', 'oleh': 'khanza', 'ts': kini}, {'isi': 'Isi diubah'}),
      ('survei', 'uji-sv', {'judul': 'Survei contoh', 'soal': [<String, dynamic>{'t': 'Pertanyaan contoh', 'j': 'nilai'}], 'sampai': '2027-02-01', 'oleh': 'khanza', 'ts': kini}, {'judul': 'Survei diubah'}),
      ('albumFoto', 'uji-ab_0', {'album': 'uji-ab', 'i': 0, 'foto': foto, 'ts': kini}, null),
      ('album', 'uji-ab', {'oleh': 'khanza', 'teks': 'Kegiatan contoh', 'n': 1, 'ts': kini}, null),
      ('sorotan', 'uji-so', {'foto': foto, 'teks': '', 'judul': 'Kegiatan', 'oleh': 'khanza', 'ts': kini}, null),
    ];
    for (final (kol, id, dok, ubah) in admin) {
      await bagian('simpan $kol', () async {
        await Toko.i.siapkan([kol]);
        await Simpan.tulis(kol, id, dok);
        for (var i = 0; i < 100 && L.get(kol, id) == null; i++) {
          await t.pump(const Duration(milliseconds: 100));
        }
        if (ubah != null) await Simpan.tulis(kol, id, ubah, gabung: true, ket: 'Uji $kol');
        final ada = (await db.collection('mk_$kol').doc(id).get(server)).data()!;
        expect(ada.keys, containsAll(dok.keys), reason: kol);
        if (ubah != null) expect(ada[ubah.keys.first], ubah.values.first, reason: kol);
      });
    }
    await lihat(t, '23-admin-data-master', const LayarMaster());
    await lihat(t, '23b-admin-pengumuman', const LayarPengumuman(), ada: 'Pengumuman contoh');
    await lihat(t, '23c-admin-alumni', const LayarAlumni(), ada: 'Alumni contoh');
    await lihat(t, '23d-admin-saran', const LayarSaranPimpinan());
    await lihat(t, '23e-notifikasi', const LayarKotak());
    // Akun Server dibuat Admin, sandinya tersimpan sebagai sidik dari sidiknya.
    const akunServer = 'serveruji', sandiServer = 'contohserver1';
    await bagian('buat Akun Server', () async {
      expect(await Data.aturanServer(), 'siap');
      await lihat(t, '23f-admin-akun', const LayarAkunAdmin(), ada: 'Buat Akun Server');
      await Simpan.tulis('staffEdit', 'gserveruji', {'nama': 'Server Contoh', 'pendek': 'Server', 'username': akunServer, 'roles': ['server'], 'ajar': [], 'hp': '', 'tampilWali': false, 'mudirPondok': ''});
      await Simpan.tulis('akun', akunServer, {'hash': sidikCocok(sidik('$akunServer:$sandiServer'), true), 'kuat': true, 'tk': 'server', 'diubah': kini});
    });
    await keluar(t);

    await isi(t, '2600001', 'ibrahim040911');
    await tunggu(t, find.byKey(const Key('nama')));
    await bagian('hak wali', () async {
      expect(find.text('Izin'), findsOneWidget);
      await gambar(t, '3-beranda-wali');
      // Wali: menulis atas nama ananda saja, dan tidak bisa membaca catatan santri lain.
      await Simpan.tulis('saran', 'uji-sr', {'santri': 't001', 'oleh': 'w_t001', 'kat': 'Lainnya', 'teks': 'Saran contoh', 'ts': kini, 'status': 'baru'});
      await Simpan.tulis('izinAju', 'uji-aj', {'santri': 't001', 'oleh': 'w_t001', 'jenis': 'Keluar', 'keluar': '2027-01-12T08:00', 'kembali': '2027-01-12T16:00', 'alasan': 'Contoh', 'penjemput': '', 'status': 'menunggu', 'ts': kini});
      await Simpan.tulis('surveiJawab', 'uji-sv__t001', {'survei': 'uji-sv', 'santri': 't001', 'oleh': 'w_t001', 'j': [5], 'ts': kini});
      await Simpan.tulis('kabarReaksi', 'album-uji-ab__w_t001', {'kabar': 'album-uji-ab', 'oleh': 'w_t001', 'ts': kini});
      await Simpan.tulis('kabarKomen', 'uji-km', {'kabar': 'album-uji-ab', 'oleh': 'w_t001', 'teks': 'Barakallah', 'ts': kini});
      await Simpan.buang('kabarReaksi', 'album-uji-ab__w_t001');
      await Simpan.buang('kabarKomen', 'uji-km');
      for (final (kol, id) in const [('saran', 'uji-sr'), ('izinAju', 'uji-aj'), ('surveiJawab', 'uji-sv__t001')]) {
        expect((await db.collection('mk_$kol').doc(id).get(server)).exists, isTrue, reason: kol);
      }
      expect(await ditolak(() => db.collection('mk_kabarKomen').doc('uji-x').set({'kabar': 'album-uji-ab', 'oleh': 'w_t002', 'teks': 'x', 'ts': kini})), isTrue);
      expect(await ditolak(() => db.collection('mk_izinAju').doc('uji-x').set({'santri': 't002', 'oleh': 'w_t002', 'jenis': 'Keluar', 'keluar': '', 'kembali': '', 'alasan': 'x', 'status': 'menunggu', 'ts': kini})), isTrue);
      for (final kol in const ['mk_bap', 'mk_izin', 'mk_alumni', 'mk_log', 'mk_ttd']) {
        expect(await ditolak(() => db.collection(kol).get(server)), isTrue, reason: kol);
      }
      expect(await ditolak(() => db.collection('mk_santriEdit').doc('t002').get(server)), isTrue);
    });
    await lihat(t, '24-wali-hafalan', const LayarHafalanAnanda());
    await lihat(t, '24b-wali-ananda', const LayarAnanda());
    await lihat(t, '24c-wali-izin', const LayarIzinWali());
    await lihat(t, '24d-wali-info', const LayarDokumen(), ada: 'Dokumen contoh');
    await keluar(t);

    // Tanpa akun: kabar umum terbaca, suka satu per HP, dan data pondok tetap tertutup.
    await bagian('hak tamu', () async {
      await t.tap(find.byKey(const Key('tab-Kabar')));
      await tunggu(t, find.byKey(const Key('suka-uji-tamu')));
      Future<Object?> suka() async => (await db.collection('mk_publik').doc('uji-tamu').get(server)).data()!['nTamu'];
      expect(await KabarTamu.i.gantiSuka('uji-tamu', true), isTrue);
      expect(await suka(), 1);
      expect(await ditolak(() => Data.sukaTamu('uji-tamu', true)), isTrue, reason: 'suka kedua dari HP yang sama');
      expect(await suka(), 1);
      await gambar(t, '25-tamu-kabar');
      expect(await KabarTamu.i.gantiSuka('uji-tamu', false), isTrue);
      expect(await suka(), 0);
      await Data.tulisTamu({'nama': 'Tamu Contoh', 'gol': 'dewasa', 'ts': kini, 'terakhir': kini});
      expect((await db.collection('mk_tamu').doc(await Data.sesiTamu()).get(server)).data()!['nama'], 'Tamu Contoh');
      for (final kol in const ['mk_santriEdit', 'mk_staffEdit', 'mk_setoran', 'mk_profil', 'mk_tamu', 'mk_kabarKomen', 'mk_pengumuman']) {
        expect(await ditolak(() => db.collection(kol).get(server)), isTrue, reason: kol);
      }
      expect(await ditolak(() => db.collection('mk_publik').doc('uji-tamu').update({'judul': 'diubah'})), isTrue);
      await t.tap(find.byKey(const Key('tab-Pondok')));
      await tunggu(t, find.byKey(const Key('tamu-masuk')));
      await gambar(t, '25b-tamu-pondok');
      await t.tap(find.byKey(const Key('tab-Pengaturan')));
      await tunggu(t, find.text('Umum'));
      expect(find.text('Lima waktu, juga 15 menit sebelumnya'), findsOneWidget, reason: 'tamu diberi tahu waktu sholat sendiri');
      await gambar(t, '25c-tamu-pengaturan');
      await t.tap(find.byKey(const Key('tab-Pondok')));
      await tunggu(t, find.byKey(const Key('tamu-masuk')));
    });

    // Pemotong video story dengan video sungguhan (dibuat uji/jalan.sh, 45 detik 1080p).
    if (Platform.isAndroid) {
      await bagian('Potong video', () async {
        final f = File('${(await getTemporaryDirectory()).path}/uji-video.mp4');
        final m = await HttpClient().getUrl(Uri.parse('${const String.fromEnvironment('ASAL_HP')}uji-video.mp4'));
        await (await m.close()).pipe(f.openWrite());
        expect(await PotongVideo.bingkai(f, 10), isNotNull);
        final asli = VideoPlayerController.file(f);
        await asli.initialize();
        final nav = t.state<NavigatorState>(find.byType(Navigator).first);
        nav.push(MaterialPageRoute<void>(builder: (_) => LayarPotongVideo(berkas: f, besar: f.lengthSync(), durasi: asli.value.duration.inMilliseconds / 1000, video: asli)));
        await tunggu(t, find.byKey(const Key('lama-potong')));
        await t.pump(const Duration(seconds: 1));
        await t.drag(find.byKey(const Key('potong-kiri')), const Offset(180, 0));
        await gambar(t, '25d-potong-video');
        await t.tap(find.byKey(const Key('lanjut-potong')));
        for (var i = 0; i < 1500 && find.byKey(const Key('teks-video')).evaluate().isEmpty; i++) {
          await t.pump(const Duration(milliseconds: 100));
        }
        expect(find.byKey(const Key('teks-video')), findsOneWidget, reason: 'sampai ke layar keterangan');
        await gambar(t, '25e-video-terpotong');
        nav.popUntil((r) => r.isFirst);
        await t.pump(const Duration(seconds: 1));
        final h = (await PotongVideo.potong(f, 5, 12))!;
        final v = VideoPlayerController.file(h);
        await v.initialize();
        debugPrint('VIDEO: ${f.lengthSync()} menjadi ${h.lengthSync()} bita, ${v.value.duration.inMilliseconds} ms, ${v.value.size}');
        expect(v.value.duration.inMilliseconds, inInclusiveRange(6700, 7400));
        expect(v.value.size.shortestSide, 720);
        expect(h.lengthSync(), lessThan(30 * 1024 * 1024));
        await v.dispose();
      });
    }

    // Akun Server: pertama kali masuk memindahkan isi aplikasi dan infaq dari Admin (paling akhir, karena mengubah hak Admin).
    await isi(t, akunServer, sandiServer);
    await tunggu(t, find.byKey(const Key('nama')));
    await bagian('Akun Server', () async {
      for (var i = 0; i < 200 && !serverAktif; i++) {
        await t.pump(const Duration(milliseconds: 100));
      }
      expect(serverAktif, isTrue);
      expect((await db.collection('mk_server').doc('aktif').get(server)).data()!['oleh'], 'gserveruji');
      expect((await db.collection('mk_akun').doc('khanza').get(server)).data()!['tk'], 'admin');
      final menu = [for (final m in Data.aktif!.menu) m.label];
      expect(menu, containsAll(['Akun Admin', 'Infaq']));
      expect(menu, isNot(contains("Al-Qur'an")), reason: 'Server tanpa menu umum');
      await db.collection('mk_infaq').limit(1).get(server);
      await gambar(t, '26-server-beranda');
    });
    await lihat(t, '26b-server-infaq', const LayarInfaqAdmin());
    await lihat(t, '26c-server-akun', const LayarAkunAdmin(), ada: 'Server dan Admin');
    await lihat(t, '26d-server-pantauan', const LayarPantauServer(), ada: 'Laporan konten');
    await keluar(t);
    await isi(t, 'khanza', 'khanza-uji');
    await tunggu(t, find.byKey(const Key('nama')));
    await bagian('Admin sesudah Server aktif', () async {
      expect(serverAktif, isTrue);
      expect(Data.aktif!.konten, isFalse, reason: 'menu Infaq akun ini (Admin merangkap guru) kini membuka halaman berinfaq, bukan data pemberi');
      expect(await ditolak(() => db.collection('mk_infaq').limit(1).get(server)), isTrue);
    });
    await lihat(t, '27-admin-data-master', const LayarMaster(), ada: 'Pendaftar Santri Baru');
    await lihat(t, '27b-admin-akun', const LayarAkunAdmin(), ada: 'Tambah akun guru');
    await keluar(t);
    // Kendali murottal di panel notifikasi: panelnya dibuka dan dipotret dari komputer penguji (uji/jalan.sh), hasilnya dicatat di log.
    await Murottal.putar(2, 5);
    for (var i = 0; i < 60 && !Murottal.kini.value.main; i++) {
      await Future<void>.delayed(const Duration(milliseconds: 250));
    }
    debugPrint('MUROTTAL: ${Murottal.kini.value} ${Murottal.galat.value}');
    debugPrint('FOTO_HP panel-murottal');
    await Future<void>.delayed(const Duration(seconds: 9));
    Murottal.berhenti();
    expect(gagal, isEmpty, reason: gagal.join('\n'));
  });
}
