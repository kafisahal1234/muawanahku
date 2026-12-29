// Memotret layar dengan data contoh di komputer (tanpa HP dan tanpa server) untuk dibandingkan dengan web. Tidak ikut uji otomatis.
// Jalankan: GAMBAR=/tmp/g flutter test test/gambar_layar.dart [--plain-name beranda-tamu]
import 'dart:convert';
import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/berkas.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/fiqih.dart';
import 'package:muawanahqu/hp.dart';
import 'package:muawanahqu/layar.dart';
import 'package:muawanahqu/kamus_bahasa.dart';
import 'package:muawanahqu/layar_absen.dart';
import 'package:muawanahqu/layar_bahasa.dart' show LayarBahasa;
import 'package:muawanahqu/layar_laporan.dart';
import 'package:muawanahqu/layar_kesantrian.dart';
import 'package:muawanahqu/layar_asrama.dart';
import 'package:muawanahqu/layar_rapor.dart';
import 'package:muawanahqu/layar_kinerja.dart';
import 'package:muawanahqu/layar_sholat.dart';
import 'package:muawanahqu/layar_dzikir.dart';
import 'package:muawanahqu/layar_tajwid.dart';
import 'package:muawanahqu/layar_fiqih.dart';
import 'package:muawanahqu/layar_kitab.dart';
import 'package:muawanahqu/layar_video.dart';
import 'package:muawanahqu/layar_wali.dart';
import 'package:muawanahqu/layar_artikel.dart';
import 'package:muawanahqu/layar_kuis.dart';
import 'package:muawanahqu/layar_masuk.dart';
import 'package:muawanahqu/layar_tamu.dart';
import 'package:muawanahqu/menu.dart';
import 'package:muawanahqu/tamu.dart';
import 'package:muawanahqu/tema.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'quran_test.dart' show dariRepo;

final folder = Platform.environment['GAMBAR'] ?? '/tmp/gambar';
const _ukuran = Size(412, 892);

Map<String, Map<String, Dok>> _contoh() {
  final j = jsonDecode(File(Platform.environment['ISI'] ?? '../test/contoh/seed.json').readAsStringSync()) as Map<String, dynamic>;
  final w = DateTime.now().millisecondsSinceEpoch;
  final d = {
    for (final e in j.entries)
      if (e.value is Map) e.key: {for (final x in (e.value as Map).entries) if (x.value is Map) '${x.key}': (x.value as Map).cast<String, dynamic>()},
  };
  d['publik'] = {
    for (var i = 1; i < 6; i++)
      'milad-$i': {'id': 'milad-$i', 'waktu': w - i * 86400000, 'tipe': i == 1 ? 'pengumuman' : 'milad', 'label': 'Milad', 'rubrik': i == 1 ? 'Informasi Pondok' : 'Keluarga Besar', 'judul': i == 1 ? 'Libur semester ganjil' : 'Milad Santri Contoh $i', 'isi': 'Keluarga besar Al Muawanah bersyukur atas bertambahnya usia santri kami. Semoga Allah memberkahi umurnya.', 'nama': 'Santri Contoh $i', 'kelas': '7A', 'nSuka': i, 'suka': ['Ust. Contoh'], 'komen': []},
  };
  d['video'] = {'daftar': {'item': [for (var i = 0; i < 4; i++) {'i': 'contoh$i', 'j': 'Adab menuntut ilmu bagian ${i + 1} untuk santri', 'k': 'hikmah', 'c': 'Channel contoh', 't': w - i * 9999}]}};
  return d;
}

Pengguna _staf(Map<String, Map<String, Dok>> d, String id) {
  final s = d['staffEdit']![id]!, r = [for (final x in s['roles'] as List) '$x'], ajar = [for (final a in (s['ajar'] as List?) ?? const []) ('${(a as List)[0]}', '${a[1]}')];
  return Pengguna(id: id, wali: false, nama: '${s['pendek'] ?? s['nama']}'.replaceAll(' (contoh)', ''), keterangan: '', menu: menuStaf(r, ajar.isNotEmpty, mapel: [for (final (m, _) in ajar) m]), tab: const ['Beranda', 'Cari', 'Kabar', 'Riwayat', 'Akun'], peran: r, ajar: ajar);
}

/// Potret [w]; [gulir] = jarak gulir untuk tiap gambar berikutnya, [siapkan] = ketukan sebelum dipotret.
Future<void> potret(WidgetTester t, String nama, Widget w, {List<double> gulir = const [], bool gelap = false, Future<void> Function()? siapkan}) async {
  t.view
    ..physicalSize = _ukuran * 2
    ..devicePixelRatio = 2;
  debugDisableShadows = false;
  Tema.gelap = gelap;
  Tema.pilihan.value = gelap ? 'gelap' : 'terang';
  final kunci = GlobalKey();
  Future<void> diam([int n = 8]) async {
    for (var i = 0; i < n; i++) {
      await t.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 40)));
      await t.pump(const Duration(milliseconds: 120));
    }
  }

  Future<void> simpan(String n) => t.runAsync(() async {
        final g = await (kunci.currentContext!.findRenderObject()! as RenderRepaintBoundary).toImage();
        await File('$folder/$n.png').writeAsBytes((await g.toByteData(format: ui.ImageByteFormat.png))!.buffer.asUint8List());
      });

  try {
    await t.pumpWidget(RepaintBoundary(
      key: kunci,
      child: MaterialApp(debugShowCheckedModeBanner: false, theme: temaAplikasi(gelap), builder: (_, x) => MediaQuery(data: const MediaQueryData(size: _ukuran, devicePixelRatio: 2, disableAnimations: true), child: x!), home: w),
    ));
    await diam();
    await siapkan?.call();
    // gambar dari aset baru tampil sesudah dibaca sungguhan
    for (final e in find.byType(Image).evaluate().toList()) {
      if ((e.widget as Image).image case final AssetImage a) await t.runAsync(() => precacheImage(a, e));
    }
    await diam();
    await simpan(nama);
    for (final (i, y) in gulir.indexed) {
      await t.dragFrom(const Offset(200, 600), Offset(0, -y - 18));
      await diam();
      await simpan('$nama-${i + 1}');
    }
  } finally {
    debugDisableShadows = true;
    Tema.gelap = false;
    await t.pumpWidget(const SizedBox());
    await t.pump(const Duration(seconds: 10));
    t.view.reset();
  }
}

/// Layar yang dibuka dari menu, lewat akun staf contoh atau tamu (null).
final _layar = <(String, String?, Widget Function())>[
  ('tahfidz', 'yudistira', () => const LayarTahfidz(idGuru: 'yudistira', namaGuru: 'Ust. Yudistira')),
  ('laporan', 'yudistira', () => const LayarLaporan()),
  ('kesantrian', 'yudistira', () => const LayarKesantrian()),
  ('asrama', 'yudistira', () => const LayarAsrama()),
  ('rapor', 'yudistira', () => const LayarRapor()),
  ('kinerja', 'yudistira', () => const LayarKinerja()),
  ('sholat', null, () => const LayarSholat()),
  ('dzikir', null, () => const LayarDzikir()),
  ('tajwid', null, () => const LayarTajwid()),
  ('fiqih', null, () => const LayarFiqih()),
  ('kitab', null, () => const LayarMaktabah()),
  ('tanya', null, () => const LayarTanyaKitab()),
  ('video', null, () => const LayarVideo()),
  ('artikel', null, () => const LayarArtikel()),
  ('games', null, () => const LayarKuis()),
  ('masuk', null, () => LayarMasuk(sibuk: false, galat: '', masuk: (a, b) async {}, kembali: () {})),
];

/// Layar akun wali (ananda t001 pada data contoh).
final _wali = <(String, Widget Function())>[
  ('hafalan', () => const LayarHafalanAnanda()),
  ('ananda', () => const LayarAnanda()),
  ('izin', () => const LayarIzinWali()),
  ('aju', () => const LayarFormAju()),
  ('kontak', () => const LayarKontakUstadz()),
  ('biodata', () => const LayarBiodataAnanda()),
  ('ubahbio', () => const LayarUbahBiodata()),
  ('ringkas', () => const LayarRingkasBulan()),
  ('saran', () => const LayarSaran()),
];

Pengguna _akunWali() => Pengguna(id: 'w_t001', wali: true, nama: 'Ibrahim', keterangan: 'Wali santri', menu: menuWali(), tab: tabWali);

void main() {
  late Map<String, Map<String, Dok>> d;
  setUpAll(() async {
    Directory(folder).createSync(recursive: true);
    for (final f in jsonDecode(await rootBundle.loadString('FontManifest.json')) as List) {
      final l = FontLoader('${f['family']}');
      for (final x in f['fonts'] as List) {
        l.addFont(rootBundle.load('${x['asset']}'));
      }
      await l.load();
    }
  });
  setUp(() async {
    rootBundle.clear(); // simpanan aset dari uji sebelumnya tidak selesai di uji berikutnya
    SharedPreferences.setMockInitialValues({'mq:adzan': '0'});
    await Hp.siap();
    Berkas.sumberUji = dariRepo;
    await Fiqih.muat();
    KabarTamu.i.tutup();
    Data.aktif = null;
    Toko.i.isiUji(d = _contoh());
  });

  for (final gelap in const [false, true]) {
    final g = gelap ? '-gelap' : '';
    testWidgets('beranda-tamu$g', (t) => potret(t, 'beranda-tamu$g', LayarUtamaTamu(masuk: () {}), gelap: gelap, gulir: const [700, 700, 700]));
    for (final (tab, n) in const [("Al-Qur'an", 'quran'), ('Kabar', 'kabar'), ('Pondok', 'pondok'), ('Pengaturan', 'pengaturan')]) {
      testWidgets('tamu-$n$g', (t) => potret(t, 'tamu-$n$g', LayarUtamaTamu(masuk: () {}), gelap: gelap, gulir: const [600], siapkan: () => t.tap(find.byKey(Key('tab-$tab')))));
    }
    testWidgets('beranda-staf$g', (t) => potret(t, 'beranda-staf$g', LayarUtama(p: Data.aktif = _staf(d, 'yudistira'), keluar: () async {}), gelap: gelap, gulir: const [700, 700, 700]));
    for (final (n, id, w) in _layar) {
      testWidgets('$n$g', (t) {
        Data.aktif = id == null ? null : _staf(d, id);
        return potret(t, '$n$g', w(), gelap: gelap, gulir: const [600]);
      });
    }
    for (final (n, tulis, ketuk) in const [
      ('awal', null, null), ('cari', 'pin', null), ('kata_pintu', 'pintu', 'kata-utama'), ('kata_quran', 'matahari', 'kata-utama'), ('kata_beda', 'jalan', 'kata-utama'), ('kata_kerja', 'bangun tidur', 'kata-utama'),
      ('daftar', null, 'semua-kata'), ('ruang_pondok', null, 'tempat-pondok'), ('ruang_rumah', null, 'tempat-rumah'), ('ruang_kantor', null, 'tempat-kantor'),
      ('kelompok_quran', null, 'kumpul-quran'), ('kelompok_angka', null, 'kumpul-angka'),
    ]) {
      testWidgets('kamus-$n$g', (t) async {
        await t.runAsync(KamusBahasa.muat);
        await potret(t, 'kamus-$n$g', const LayarBahasa(), gelap: gelap, gulir: n == 'awal' ? const [600] : const [], siapkan: () async {
          if (tulis != null) await t.enterText(find.byKey(const Key('cari-kata')), tulis);
          await t.pump(const Duration(milliseconds: 300));
          if (ketuk == null) return;
          if (ketuk.startsWith('kumpul')) await t.dragFrom(const Offset(200, 700), const Offset(0, -500));
          await t.pump(const Duration(milliseconds: 300));
          await t.ensureVisible(find.byKey(Key(ketuk)));
          await t.pump(const Duration(milliseconds: 300));
          await t.tap(find.byKey(Key(ketuk)));
        });
      });
    }
    testWidgets('wali-home$g', (t) => potret(t, 'wali-home$g', LayarUtama(p: Data.aktif = _akunWali(), keluar: () async {}), gelap: gelap, gulir: const [700]));
    for (final (n, w) in _wali) {
      testWidgets('wali-$n$g', (t) {
        Data.aktif = _akunWali();
        return potret(t, 'wali-$n$g', w(), gelap: gelap, gulir: const [600]);
      });
    }
    for (final (tab, n) in const [('Cari', 'cari'), ('Kabar', 'kabar'), ('Riwayat', 'riwayat'), ('Akun', 'akun')]) {
      testWidgets('staf-$n$g', (t) => potret(t, 'staf-$n$g', LayarUtama(p: Data.aktif = _staf(d, 'yudistira'), keluar: () async {}), gelap: gelap, gulir: const [600], siapkan: () => t.tap(find.byKey(Key('tab-$tab')))));
    }
  }
}
