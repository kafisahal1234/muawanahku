// Masuk sungguhan ke emulator Firebase yang memakai firestore.rules pondok dan data fiktif (test/contoh/seed.json).
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:integration_test/integration_test.dart';
import 'package:muawanahqu/main.dart' as app;

void main() {
  final ikat = IntegrationTestWidgetsFlutterBinding.ensureInitialized();

  Future<void> tunggu(WidgetTester t, Finder f) async {
    for (var i = 0; i < 300; i++) {
      await t.pump(const Duration(milliseconds: 100));
      if (f.evaluate().isNotEmpty) return;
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
    await tunggu(t, find.byWidgetPredicate((w) => w.key == const Key('buka') || w.key == const Key('username')));
    if (find.byKey(const Key('buka')).evaluate().isNotEmpty) {
      await t.tap(find.byKey(const Key('buka')));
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
    await t.tap(find.byKey(const Key('keluar')));
    await tunggu(t, find.byKey(const Key('buka')));
  }

  Finder angka(String menu, String n) => find.descendant(of: find.byKey(Key('angka-$menu')), matching: find.text(n));

  testWidgets('staf dan wali bisa masuk, sandi salah ditolak', (t) async {
    await app.main();
    await ikat.convertFlutterSurfaceToImage();
    await tunggu(t, find.byKey(const Key('buka')));
    await gambar(t, '1-masuk');

    await isi(t, 'ridho', 'salah');
    await tunggu(t, find.text('Username atau kata sandi salah.'));

    await isi(t, 'yudistira', 'yudistira-uji');
    await tunggu(t, find.byKey(const Key('nama')));
    expect(find.text('Kesantrian'), findsOneWidget);
    // Angka merah dan "Tugas hari ini" sama dengan web untuk akun ini (Senin 11 Jan 2027).
    await tunggu(t, find.byKey(const Key('tugas')));
    expect(find.text('1 dari 7 selesai'), findsOneWidget);
    expect(angka('Tahfidz', '9'), findsOneWidget);
    expect(find.byKey(const Key('angka-Asrama Saya')), findsOneWidget);
    expect(angka('Laporan', '4'), findsOneWidget);
    await gambar(t, '2-beranda-staf');
    // ukuran sentuh dan label tombol mengikuti pedoman Flutter
    final semantik = t.ensureSemantics();
    await expectLater(t, meetsGuideline(labeledTapTargetGuideline));
    semantik.dispose();
    await t.tap(find.textContaining('Jadwal lengkap'));
    await tunggu(t, find.text('Tutup'));
    await gambar(t, '2f-jadwal-sholat');
    await t.tap(find.text('Tutup'));
    for (var i = 0; i < 6; i++) {
      await t.pump(const Duration(milliseconds: 100));
    }
    Future<void> geser(Finder f, double dy) async {
      for (var i = 0; i < 12 && f.hitTestable().evaluate().isEmpty; i++) {
        await t.drag(find.byKey(const Key('beranda')), Offset(0, dy));
        await t.pump(const Duration(milliseconds: 300));
      }
    }

    await geser(find.byKey(const Key('tugas-semua')), -150);
    await t.tap(find.byKey(const Key('tugas-semua')));
    await t.pump(const Duration(milliseconds: 300));
    await geser(find.text('Izin santri'), -150);
    await gambar(t, '2b-beranda-tugas');
    await geser(find.byKey(const Key('hari-ini')), -200);
    expect(find.text("Baca di Al-Qur'an"), findsOneWidget);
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

    // Absen halaqah: isian awal dari izin, satu santri alpa, simpan, lalu baca dokumennya.
    await t.tap(find.text('Tahfidz'));
    await tunggu(t, find.text('Absen Halaqah'));
    await t.tap(find.text('Absen Halaqah'));
    await tunggu(t, find.byKey(const Key('simpan')));
    expect(find.textContaining('sedang izin'), findsOneWidget);
    final pertama = find.byWidgetPredicate((w) => w.key is ValueKey<String> && (w.key! as ValueKey<String>).value.endsWith('-A')).first;
    await t.tap(pertama);
    await gambar(t, '4-absen');
    await t.tap(find.byKey(const Key('simpan')));
    await tunggu(t, find.byKey(const Key('sudah')));
    final dok = (await FirebaseFirestore.instance.collection('mk_absenHalaqah').doc('h1_2027-01-11_Shubuh').get()).data()!;
    expect(dok.keys.toSet(), {'halaqah', 'tanggal', 'sesi', 'status', 'guru', 'ts'});
    expect(dok['guru'], 'yudistira');
    expect((dok['status'] as Map).values.where((v) => v == 'A'), hasLength(1));
    expect((dok['status'] as Map).values.where((v) => v == 'I'), hasLength(1));
    await gambar(t, '5-absen-tersimpan');
    await kembali(t);
    await tunggu(t, find.text('Menu Tahfidz'));
    await gambar(t, '6-tahfidz');

    // Ziyadah: santri pertama setor 10 baris, lalu baca dokumennya.
    await t.tap(find.byKey(const Key('menu-Ziyadah')));
    final santri = find.byWidgetPredicate((w) => w.key is ValueKey<String> && (w.key! as ValueKey<String>).value.startsWith('santri-'));
    await tunggu(t, santri);
    await gambar(t, '7-ziyadah-daftar');
    await t.tap(santri.first);
    await tunggu(t, find.byKey(const Key('baris')));
    await t.enterText(find.descendant(of: find.byKey(const Key('baris')), matching: find.byType(TextField)), '10');
    FocusManager.instance.primaryFocus?.unfocus();
    await gambar(t, '8-ziyadah-input');
    await t.tap(find.byKey(const Key('simpan')));
    await tunggu(t, find.byKey(const Key('ya')));
    await t.tap(find.byKey(const Key('ya')));
    await tunggu(t, find.text('Sudah setor (1)'));
    final z = (await FirebaseFirestore.instance.collection('mk_setoran').where('jenis', isEqualTo: 'ziyadah').where('tanggal', isEqualTo: '2027-01-11').get()).docs.single;
    expect(z.id.startsWith('z'), isTrue);
    expect(z.data().keys.toSet(), {'santri', 'jenis', 'tanggal', 'sesi', 'juz', 'sebelum', 'sesudah', 'baris', 'salah', 'nilai', 'lulus', 'guru', 'ts'});
    expect(z['baris'], 10);
    expect((z['sesudah'] as int) - (z['sebelum'] as int), 10);
    expect(z['guru'], 'yudistira');
    await kembali(t);
    await tunggu(t, find.text('Menu Tahfidz'));

    // Murojaah: simpan isian bawaan untuk santri pertama.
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
    // Kembali ke Beranda: angka dan tugas dibaca ulang (absen Shubuh sudah diisi, satu santri sudah setor).
    await tunggu(t, find.text('2 dari 7 selesai'));
    expect(angka('Tahfidz', '8'), findsOneWidget);

    // Absen cepat dari bilah tugas: satu alpa, simpan, baca dokumennya.
    await t.tap(find.byKey(const Key('bilah-aksi')));
    await tunggu(t, find.byKey(const Key('lembar-simpan')));
    // tunggu lembar selesai naik, supaya ketukan tidak meleset
    for (var i = 0; i < 10; i++) {
      await t.pump(const Duration(milliseconds: 100));
    }
    await t.tap(find.byWidgetPredicate((w) => w.key is ValueKey<String> && (w.key! as ValueKey<String>).value.startsWith('lembar-') && (w.key! as ValueKey<String>).value.endsWith('-A')).first);
    await gambar(t, '2g-lembar-absen');
    await t.tap(find.byKey(const Key('lembar-simpan')));
    await tunggu(t, find.text('3 dari 7 selesai'));
    final dhuha = (await FirebaseFirestore.instance.collection('mk_absenHalaqah').doc('h1_2027-01-11_Dhuha').get()).data()!;
    expect(dhuha.keys.toSet(), {'halaqah', 'tanggal', 'sesi', 'status', 'guru', 'ts'});
    expect((dhuha['status'] as Map).values.where((v) => v == 'A'), hasLength(1));
    await gambar(t, '2h-sesudah-simpan');

    // Infaq: isi nominal dan nama, kirim konfirmasi (diterima aturan database).
    ScaffoldMessenger.of(t.element(find.byKey(const Key('beranda')))).clearSnackBars();
    await t.pump(const Duration(milliseconds: 500));
    await geser(find.byKey(const Key('infaq')), 250);
    await t.tap(find.byKey(const Key('infaq')));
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
    await tunggu(t, find.byKey(const Key('nama')));

    // Asrama Saya: isi mutaba'ah, koreksi, hapus (tercatat di mk_log), lalu centang ceklis.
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
    expect(mut.data().keys.toSet(), {'santri', 'tanggal', 'ibadah', 'adab', 'guru', 'ts'});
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
    await t.tap(find.byKey(const Key('mut-simpan')));
    await tunggu(t, find.text("Mutaba'ah diperbarui"));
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

    // Mapel: absen kelas di luar jadwal, koreksi (tercatat), lalu jurnal.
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
    await t.tap(find.byKey(const Key('menu-Absen Kelas')));
    await tunggu(t, find.byKey(const Key('kelas-8')));
    await t.tap(find.byKey(const Key('kelas-8')));
    await tunggu(t, find.byKey(const Key('kelas-simpan')));
    await gambar(t, '12b-absen-kelas');
    await t.tap(find.byKey(const Key('kelas-simpan')));
    await tunggu(t, find.byKey(const Key('kelas-sudah')));
    var kelas = (await FirebaseFirestore.instance.collection('mk_absenKelas').get()).docs.single;
    expect(kelas.data().keys.toSet(), {'jadwal', 'kelas', 'mapel', 'guru', 'tanggal', 'status', 'materi', 'target', 'ts'});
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
    await t.tap(find.text('Izin Guru'));
    await tunggu(t, find.text('Belum ada izin.'));
    final daftarIzin = find.descendant(of: find.byKey(const Key('izin-daftar')), matching: find.byType(Scrollable)).first;
    Future<void> simpanIzin(String alasan) async {
      await t.enterText(find.byKey(const Key('izin-alasan')), alasan);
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
    await tunggu(t, find.byKey(const Key('menu-Absen Kelas')));
    await kembali(t);
    await tunggu(t, find.byKey(const Key('nama')));
    await keluar(t);

    await isi(t, '2600001', 'ibrahim040911');
    await tunggu(t, find.byKey(const Key('nama')));
    expect(find.text('Izin'), findsOneWidget);
    await gambar(t, '3-beranda-wali');
    await keluar(t);
  });
}
