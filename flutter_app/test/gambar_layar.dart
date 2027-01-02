// Memotret layar dengan data contoh di komputer (tanpa HP dan tanpa server) untuk dibandingkan dengan web. Tidak ikut uji otomatis.
// Jalankan: GAMBAR=/tmp/g flutter test test/gambar_layar.dart [--plain-name beranda-tamu]
import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/adzan.dart';
import 'package:muawanahqu/asal_nilai.dart';
import 'package:muawanahqu/lembar_rincian.dart';
import 'package:muawanahqu/layar_cara_nilai.dart';
import 'package:muawanahqu/berkas.dart';
import 'package:muawanahqu/catat_kembali.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/fiqih.dart';
import 'package:muawanahqu/hp.dart';
import 'package:muawanahqu/infaq_kabar.dart';
import 'package:muawanahqu/kabar_infaq.dart';
import 'package:muawanahqu/potong_video.dart';
import 'package:muawanahqu/poster_tamu.dart' show PosterGeser;
import 'package:muawanahqu/layar.dart';
import 'package:muawanahqu/layar_asisten.dart';
import 'package:muawanahqu/layar_google.dart';
import 'package:muawanahqu/layar_impor.dart';
import 'package:muawanahqu/obrolan.dart';
import 'package:muawanahqu/pendaftaran.dart';
import 'package:muawanahqu/kamus_bahasa.dart';
import 'package:muawanahqu/layar_absen.dart';
import 'package:muawanahqu/layar_bahasa.dart' show LayarBahasa;
import 'package:muawanahqu/layar_laporan.dart';
import 'package:muawanahqu/layar_kesantrian.dart';
import 'package:muawanahqu/layar_asrama.dart';
import 'package:muawanahqu/layar_rapor.dart';
import 'package:muawanahqu/layar_kinerja.dart';
import 'package:muawanahqu/atur_sholat.dart';
import 'package:muawanahqu/layar_atur_sholat.dart';
import 'package:muawanahqu/layar_sholat.dart';
import 'package:muawanahqu/layar_dzikir.dart';
import 'package:muawanahqu/layar_tajwid.dart';
import 'package:muawanahqu/layar_fiqih.dart';
import 'package:muawanahqu/layar_kitab.dart';
import 'package:muawanahqu/layar_video.dart';
import 'package:muawanahqu/layar_baca_quran.dart';
import 'package:muawanahqu/quran.dart';
import 'package:muawanahqu/riwayat.dart' show LayarUbahAbsen;
import 'package:muawanahqu/layar_akun.dart';
import 'package:muawanahqu/layar_bap.dart';
import 'package:muawanahqu/layar_hari_ini.dart';
import 'package:muawanahqu/layar_info.dart';
import 'package:muawanahqu/layar_izin_guru.dart';
import 'package:muawanahqu/layar_kalender.dart';
import 'package:muawanahqu/layar_kurikulum.dart';
import 'package:muawanahqu/layar_mapel.dart';
import 'package:muawanahqu/layar_pemakaian.dart';
import 'package:muawanahqu/layar_master.dart';
import 'package:muawanahqu/layar_mutabaah.dart';
import 'package:muawanahqu/layar_nilai.dart';
import 'package:muawanahqu/layar_notif.dart';
import 'package:muawanahqu/layar_pendaftar.dart';
import 'package:muawanahqu/layar_pengelolaan.dart';
import 'package:muawanahqu/layar_situs.dart' show LayarPosterTamu;
import 'package:muawanahqu/layar_rekap.dart';
import 'package:muawanahqu/layar_santri.dart';
import 'package:muawanahqu/layar_saran.dart';
import 'package:muawanahqu/layar_sehat.dart';
import 'package:muawanahqu/layar_setoran.dart';
import 'package:muawanahqu/layar_silabus.dart';
import 'package:muawanahqu/layar_silabus_unggah.dart';
import 'package:muawanahqu/silabus.dart';
import 'package:muawanahqu/tema_pekan.dart';
import 'package:muawanahqu/layar_tahsin.dart';
import 'package:muawanahqu/layar_tahun.dart';
import 'package:muawanahqu/layar_wali.dart';
import 'package:muawanahqu/alat_layar.dart' show buka;
import 'package:muawanahqu/isi_beranda.dart' show UbinMenu;
import 'package:muawanahqu/layar_artikel.dart';
import 'package:muawanahqu/layar_baca_kitab.dart';
import 'package:muawanahqu/maktabah.dart' show AturKitab;
import 'package:muawanahqu/layar_kuis.dart';
import 'package:muawanahqu/layar_sambung.dart';
import 'package:muawanahqu/rujukan.dart';
import 'package:muawanahqu/layar_masuk.dart';
import 'package:muawanahqu/lupa_sandi.dart';
import 'package:muawanahqu/layar_tajwid_panduan.dart';
import 'package:muawanahqu/layar_simpan_tamu.dart';
import 'package:muawanahqu/layar_tamu.dart';
import 'package:muawanahqu/menu.dart';
import 'package:muawanahqu/tamu.dart';
import 'package:muawanahqu/tanya.dart';
import 'package:muawanahqu/tema.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'pendaftar_test.dart' show contohPendaftar;
import 'quran_test.dart' show dariRepo;

final folder = Platform.environment['GAMBAR'] ?? '/tmp/gambar';
/// UKURAN=800x1280 untuk tablet, ATAS=36 untuk ruang jam dan baterai, BAWAH=48 untuk tombol HP
/// (tiga tombol; 20 = mode geser): layar digulir sampai habis lalu tulisan yang tertutup tombol HP dicetak "TERTUTUP".
final _atas = double.parse(Platform.environment['ATAS'] ?? '0'), _bawah = double.parse(Platform.environment['BAWAH'] ?? '0');
final _ukuran = switch (Platform.environment['UKURAN']?.split('x')) { [final l, final t] => Size(double.parse(l), double.parse(t)), _ => const Size(412, 892) };

/// HURUF=1.3 untuk huruf HP yang dibesarkan.
final _huruf = double.parse(Platform.environment['HURUF'] ?? '1');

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
  (d['nilaiTahfidz'] ??= {}).putIfAbsent('t001', () => {'smt': {for (final (i, k) in const ['78', 'j30', '79', '80', '83', '84', '85', 'j29', '86', '87', '88', '89', 'j1', '2', '18', '109'].indexed) k.startsWith('j') ? k : 's:$k': 62 + i * 7 % 38}});
  final h = DateTime.fromMillisecondsSinceEpoch(w, isUtc: true).add(const Duration(hours: 7)).toIso8601String(), b = h.substring(0, 7), hk = [for (var i = 6; i >= 0; i--) '${int.parse(h.substring(8, 10)) - i}'.padLeft(2, '0')]..removeWhere((x) => x.compareTo('01') < 0);
  final orang = [for (final k in d['staffEdit']!.keys.take(9)) (k, 'staff'), for (final k in d['santriEdit']!.keys.take(14)) ('w_$k', 'wali'), ('t_1', 'tamu')];
  d['hadir'] = {for (final (i, (k, j)) in orang.take(5).indexed) 'u$i': {'pelaku': k, 'jenis': j, 'on': true, 'sejak': w - i * 400000, 'ts': w}};
  d['pakai'] = {for (final (i, (k, j)) in orang.indexed) '${k}_$b': {'pelaku': k, 'jenis': j, 'bln': b, 'ts': w, 'h': {for (final (n, t) in hk.indexed) if ((i + n) % 3 != 0) t: {'d': 200 + 90 * i, 'b': 1 + n}}, 'mn': {'tahfidz': 3, if (i.isEven) 'rapor': 2, if (i % 3 == 0) 'maktabah': 5}, 'tanya': i, 'ai': {'gemini-3.5-flash-lite': {'n': i, 'i': 90000 * i, 'o': 3000 * i}}}};
  d['galat'] = {for (var i = 0; i < 4; i++) 'g${i ~/ 2}_hp$i': {'pesan': i < 2 ? 'Bad state: No element' : 'RangeError (length): Invalid value: Not in inclusive range 0..3: 4', 'lokasi': '_kDartIsolateSnapshotInstructions+0x4a1c', 'stack': '#0', 'layar': 'tahfidz', 'versi': 'HP 1.0', 'jenis': 'staff', 'akun': 'khanza', 'hp': 'Android 16 · Samsung Contoh · Aplikasi HP', 'n': i + 1, 'ts': w - i * 50000000}};
  d['biaya'] = {b: {'ts': w, 'hari': {for (final (n, t) in hk.indexed) t: {'r': 21000 + 7000 * n, 'w': 900, 'd': 20}}, 'simpan': {'db': 73400320, 'berkas': 524288000}}};
  d['perangkat'] = {for (final (i, (k, _)) in orang.take(12).indexed) 'u$i': {'pelaku': k, 'hp': 'Android 16 · Samsung Contoh · Aplikasi HP', 'versi': 'HP 1.0', 'ts': w - i * 86400000}};
  return d;
}

Pengguna _staf(Map<String, Map<String, Dok>> d, String id) {
  final s = d['staffEdit']![id]!, r = [for (final x in s['roles'] as List) '$x'], ajar = [for (final a in (s['ajar'] as List?) ?? const []) ('${(a as List)[0]}', '${a[1]}')];
  return Pengguna(id: id, wali: false, nama: '${s['pendek'] ?? s['nama']}'.replaceAll(' (contoh)', ''), keterangan: '', menu: menuStaf(r, ajar.isNotEmpty, mapel: [for (final (m, _) in ajar) m]), tab: const ['Beranda', 'Cari', 'Kabar', 'Riwayat', 'Akun'], peran: r, ajar: ajar);
}

/// Potret [w]; [gulir] = jarak gulir untuk tiap gambar berikutnya, [siapkan] = ketukan sebelum dipotret.
/// Daftar panjang bertambah saat digulir, jadi diulang sampai benar-benar di ujung.
bool _belumHabis(WidgetTester t) => t.stateList<ScrollableState>(find.byType(Scrollable)).any((s) => s.position.axis == Axis.vertical && s.position.hasContentDimensions && s.position.maxScrollExtent.isFinite && s.position.pixels < s.position.maxScrollExtent - 1);

Future<void> potret(WidgetTester t, String nama, Widget w, {List<double> gulir = const [], bool gelap = false, Future<void> Function()? siapkan, bool hidup = false}) async {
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
        final g = await (kunci.currentContext!.findRenderObject()! as RenderRepaintBoundary).toImage(pixelRatio: double.parse(Platform.environment['SKALA'] ?? '1'));
        await File('$folder/$n.png').writeAsBytes((await g.toByteData(format: ui.ImageByteFormat.png))!.buffer.asUint8List());
      });

  try {
    await t.pumpWidget(RepaintBoundary(
      key: kunci,
      child: MaterialApp(debugShowCheckedModeBanner: false, theme: temaAplikasi(gelap), builder: (_, x) => MediaQuery(data: MediaQueryData(size: _ukuran, textScaler: TextScaler.linear(_huruf), devicePixelRatio: 2, disableAnimations: !hidup, padding: EdgeInsets.only(top: _atas, bottom: _bawah), viewPadding: EdgeInsets.only(top: _atas, bottom: _bawah)), child: x!), home: w),
    ));
    if (!hidup) await diam();
    await siapkan?.call();
    if (hidup) return await simpan(nama);
    // gambar dari aset baru tampil sesudah dibaca sungguhan
    for (final e in find.byType(Image).evaluate().toList()) {
      if ((e.widget as Image).image case final AssetImage a) await t.runAsync(() => precacheImage(a, e));
    }
    await diam();
    await simpan(nama);
    if (_bawah > 0) {
      for (var i = 0; i < 30 && _belumHabis(t); i++) {
        for (final s in t.stateList<ScrollableState>(find.byType(Scrollable)).toList()) {
          if (s.mounted && s.position.axis == Axis.vertical && s.position.hasContentDimensions && s.position.maxScrollExtent.isFinite) s.position.jumpTo(s.position.maxScrollExtent);
        }
        await diam(1);
      }
      await diam(2);
      await simpan('$nama-bawah');
      for (final e in find.byType(RichText).hitTestable().evaluate()) {
        final o = e.renderObject! as RenderBox, a = o.localToGlobal(Offset.zero), isi = (e.widget as RichText).text.toPlainText().trim();
        if (isi.isNotEmpty && a.dy + o.size.height > _ukuran.height - _bawah + 1) debugPrint('TERTUTUP $nama: ${isi.length > 50 ? isi.substring(0, 50) : isi}');
      }
      return;
    }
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

Widget _pendaftar(Widget w) {
  Toko.i.isiUji({..._contoh(), ...contohPendaftar()});
  return w;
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
  ('tema', () {
    Toko.i.isiUji(_dataJurnal());
    return const LayarAnanda();
  }),
  ('izin', () => const LayarIzinWali()),
  ('aju', () => const Scaffold(body: Align(alignment: Alignment.bottomCenter, child: LayarFormAju()))),
  ('ajupesan', () => Scaffold(body: Align(alignment: Alignment.bottomCenter, child: LayarFormAju(kes: L.daftarStaf.where((g) => L.peran(g).contains('wadir_kesantrian')).map((g) => {...g, 'hp': '081200000000'}).first)))),
  ('kontak', () => const LayarKontakUstadz()),
  ('biodata', () => const LayarBiodataAnanda()),
  ('ubahbio', () => const LayarUbahBiodata()),
  ('ringkas', () => const LayarRingkasBulan()),
  ('saran', () => const LayarSaran()),
  ('bagi', () => Scaffold(body: Align(alignment: Alignment.topCenter, child: GambarRingkas(s: ananda!, r: ringkasWali(ananda!, L.periodeRange('bulanan', bulanLalu())), bulan: 'November 2026')))),
];

/// Jurnal yang silabusnya sudah berisi, dan garis besar pekan itu untuk orang tua.
Map<String, Map<String, Dok>> _dataJurnal() {
  final j = L.jadwalSemua.firstWhere((j) => j['mapel'] == 'it' && j['kelas'] == '8'), t = pekanSelesai().dari;
  Dok b(String id, String bab, String m, [int jp = 1]) => {'id': id, 'bab': bab, 'materi': m, 'tujuan': '', 'jp': jp, 'pekan': ''};
  return {
    ..._contoh(),
    'silabus': {silabusId('it', '8', smtKode(t)): {'mapel': 'it', 'kelas': '8', 'tp': tpKode, 'smt': smtKode(t), 'v': 2, 'status': 'disetujui', 'butir': [b('a', 'Bab 1 Pengolah kata', 'Mengatur paragraf', 2), b('b', 'Bab 1 Pengolah kata', 'Menyisipkan tabel'), b('c', 'Bab 2 Pengolah angka', 'Rumus dasar', 2), b('d', 'Bab 2 Pengolah angka', 'Grafik')]}},
    'absenKelas': {
      '${j['id']}_$t': {'jadwal': j['id'], 'mapel': 'it', 'kelas': '8', 'tanggal': t, 'guru': 'yudistira', 'status': {for (final s in L.santriKelas('8')) '${s['id']}': 'H'}, 'materi': 'Mengatur paragraf; Latihan soal', 'materiLain': 'Latihan soal', 'silabus': ['a'], 'capaiPer': {'a': 'sebagian'}, 'capai': 'sebagian', 'tema': ['Pengolah kata']},
      'z_$t': {'mapel': 'fiqih', 'kelas': '8', 'tanggal': t, 'status': {'t001': 'H'}, 'materi': 'x', 'tema': ['Thaharah', 'Shalat berjamaah']},
    },
    'kalender': {...?_contoh()['kalender'], 'setelan': {...?L.kalender['setelan'], 'temaWali': true}},
  };
}

Widget _jurnal() {
  final x = _dataJurnal(), d = x['absenKelas']!.values.first;
  Toko.i.isiUji(x);
  return LayarJurnal(mapel: 'it', jid: '${d['jadwal']}', kelas: '8', tanggal: '${d['tanggal']}');
}

/// Catat Kembali: satu tepat waktu tetapi belum dicatat, satu lewat sehari, satu belum sampai batas; [lembar] membuka lembarnya.
Widget _catatKembali({bool rinci = false, String? tambah}) {
  String w(int jam) => DateTime.fromMillisecondsSinceEpoch(L.kini() + jam * 3600000).toUtc().toIso8601String();
  Dok z(String id, String sid, int batas, [Dok o = const {}]) => {'id': id, 'santri': sid, 'jenis': 'Perpulangan', 'sebab': 'biasa', 'alasan': 'Acara keluarga', 'keluar': w(-60), 'kembali': w(batas), 'status': 'aktif', 'oleh': 'yudistira', 'ts': 1, ...o};
  Toko.i.isiUji({
    for (final k in ['santriEdit', 'staffEdit', 'bap']) k: {for (final x in L.all(k)) '${x['id']}': x},
    'izin': {'a': z('a', 't001', -5), 'b': z('b', 't002', -30), 'c': z('c', 't003', 20, {'perpanjang': [{'dari': w(-4), 'ke': w(20), 'alasan': 'kakek ananda wafat', 'oleh': 'yudistira', 'ts': 1}]})},
  });
  if (rinci) return const LayarIzinSantri(id: 'c');
  if (tambah == null) return const LayarCatatKembali();
  return Scaffold(body: Builder(builder: (c) {
    WidgetsBinding.instance.addPostFrameCallback((_) => lembarKembali(c, L.get('izin', tambah)!));
    return const SizedBox.expand();
  }));
}

/// Layar di dalam menu staf: formulir, rincian, dan daftar (akun, layar).
final _dalam = <(String, String, Widget Function())>[
  ('absen', 'yudistira', () => const LayarAbsen(idGuru: 'yudistira', namaGuru: 'Ust. Yudistira')),
  ('setor-ziyadah', 'yudistira', () => const DaftarSetor(jenis: 'ziyadah', idGuru: 'yudistira', namaGuru: 'Ust. Yudistira')),
  ('ziyadah', 'yudistira', () => const InputSetor(jenis: 'ziyadah', idGuru: 'yudistira', namaGuru: 'Ust. Yudistira', sid: 't001')),
  ('murojaah', 'yudistira', () => const InputSetor(jenis: 'murojaah', idGuru: 'yudistira', namaGuru: 'Ust. Yudistira', sid: 't001')),
  ('manzil', 'yudistira', () => const InputSetor(jenis: 'manzil', idGuru: 'yudistira', namaGuru: 'Ust. Yudistira', sid: 't001')),
  ('tasmi', 'yudistira', () => const InputSetor(jenis: 'tasmi', idGuru: 'yudistira', namaGuru: 'Ust. Yudistira', sid: 't001')),
  ('mutabaah', 'yudistira', () => const LayarMutabaah()),
  ('progres', 'yudistira', () => const LayarProgres()),
  ('santri', 'yudistira', () => const LayarSantri(sid: 't001')),
  ('suratIzin', 'yudistira', () => const LayarSuratIzin()),
  ('izinView', 'yudistira', () => const LayarIzinSantri(id: 'i2')),
  ('kembali', 'yudistira', () => const LayarCatatKembali()),
  ('formBap', 'yudistira', () => const LayarFormBap()),
  ('bapView', 'yudistira', () => const LayarBap(id: 'b1')),
  ('histori', 'yudistira', () => const LayarHistori()),
  ('rekapIzin', 'yudistira', () => const LayarRekapIzin()),
  ('rekapPelanggaran', 'yudistira', () => const LayarRekapPelanggaran()),
  ('cekSehat', 'yudistira', () => const LayarCekSehat()),
  ('isiSehat', 'yudistira', () => LayarIsiSehat(sid: 't001', bulan: L.today().substring(0, 7))),
  ('tahsin', 'yudistira', () => const LayarTahsin()),
  ('izinGuru', 'yudistira', () => const LayarIzinGuru()),
  ('mapel', 'yudistira', () => const LayarMapel(mapel: 'it')),
  ('absenKelasPilih', 'yudistira', () => const LayarPilihKelas(mapel: 'it')),
  ('jurnalPilih', 'yudistira', () => const LayarJurnalPilih(mapel: 'it')),
  ('nilaiPilih', 'yudistira', () => const LayarNilaiPilih(mapel: 'it')),
  ('nilaiMapel', 'yudistira', () => const LayarNilaiMapel(mapel: 'it', kelas: '8')),
  ('silabus', 'kaafi', () => const LayarSilabus()),
  ('silabusEdit', 'yudistira', () => const LayarSilabusEdit(mapel: 'it', kelas: '8')),
  for (final (n, f) in const [('k13', 'k13.docx'), ('kolom', 'kolom_asing.docx'), ('pdf', 'merdeka.pdf'), ('scan', 'scan.pdf')])
    ('unggah-$n', 'yudistira', () => LayarSilabusUnggah(mapel: 'it', kelas: '8', smt: 'genap', berkas: (nama: f, jalur: '', isi: File('../test/contoh/silabus/$f').readAsBytesSync()))),
  ('jurnal', 'yudistira', () => _jurnal()),
  ('kembali', 'yudistira', () => _catatKembali()),
  ('kembaliTepat', 'yudistira', () => _catatKembali(tambah: 'a')),
  ('kembaliTelat', 'yudistira', () => _catatKembali(tambah: 'b')),
  ('kembaliSurat', 'yudistira', () => _catatKembali(rinci: true)),
  ('raporView', 'kaafi', () => const LayarRaporSantri(sid: 't001')),
  ('kurikulum', 'kaafi', () => const LayarKurikulum()),
  ('jadwal', 'kaafi', () => const LayarJadwal()),
  ('papan', 'kaafi', () => const LayarPapan()),
  ('rekapNilai', 'kaafi', () => const LayarRekapNilai()),
  ('ranking', 'kaafi', () => const LayarRanking()),
  ('pengelolaan', 'hidayat', () => const LayarPengelolaan()),
  ('dataAwal', 'hidayat', () => const LayarDataAwal()),
  ('target', 'hidayat', () => const LayarTargetHafalan()),
  ('peringkat', 'hidayat', () => const LayarPeringkat()),
  ('bawahKkm', 'hidayat', () => const LayarBawahKkm()),
  ('rekapTahfidz', 'hidayat', () => const LayarRekapTahfidz()),
  ('rekapMapel', 'kaafi', () => const LayarRekapMapel()),
  ('rekapAsrama', 'yudistira', () => const LayarRekapAsrama()),
  ('rekapKesantrian', 'yudistira', () => const LayarRekapKesantrian()),
  ('kalender', 'yudistira', () => const LayarKalender()),
  ('master', 'khanza', () => const LayarMaster()),
  ('pendaftar', 'khanza', () => _pendaftar(const LayarPendaftar())),
  ('pendaftar-rinci', 'khanza', () => _pendaftar(const LayarRinciPendaftar(id: 'abcde12345abcde12345'))),
  ('poster-tamu', 'khanza', () => const LayarPosterTamu()),
  ('pantauan-pengguna', 'khanza', () => const LayarPantauPengguna()),
  ('pantauan-daftar', 'khanza', () => const LayarPantauServer()),
  ('pantauan-ustadz', 'khanza', () => const LayarPantauKelompok(jenis: 'staff')),
  ('pantauan-menu', 'khanza', () => const LayarPantauMenu()),
  ('pantauan-galat', 'khanza', () => const LayarPantauGalat()),
  ('pantauan-biaya', 'khanza', () => const LayarPantauBiaya()),
  ('pemakaian-akun', 'khanza', () => const LayarPemakaianAkun()),
  ('santriAdmin', 'khanza', () => const LayarSantriAdmin()),
  ('santriEdit', 'khanza', () => const LayarSantriEdit(id: 't001')),
  ('asramaAdmin', 'khanza', () => const LayarAsramaAdmin()),
  ('kelasAdmin', 'khanza', () => const LayarKelasAdmin()),
  ('akunAdmin', 'khanza', () => const LayarAkunAdmin()),
  ('akunEdit', 'khanza', () => const LayarAkunEdit(id: 'yudistira')),
  ('halaqahAdmin', 'khanza', () => const LayarHalaqah()),
  ('naikKelas', 'khanza', () => const LayarNaikKelas()),
  ('pengumuman', 'khanza', () => const LayarPengumuman()),
  ('saranPimpinan', 'khanza', () => const LayarSaranPimpinan()),
  ('profilSaya', 'yudistira', () => const LayarProfilSaya()),
  ('keamanan', 'yudistira', () => const LayarKeamanan()),
  ('kotak', 'yudistira', () => const LayarKotak()),
  ('hariIni', 'kaafi', () => const LayarHariIni()),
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

  // KECEPATAN=1: waktu buka dan waktu menggambar ulang tiap layar (mode uji lebih lambat dari HP; yang dibaca perbandingannya)
  if (Platform.environment['KECEPATAN'] != null) {
    for (final (n, id, w) in [for (final (n, i, w) in _layar) (n, i, w), for (final (n, i, w) in _dalam) (n, i as String?, w)]) {
      testWidgets('laju-$n', (t) async {
        t.view
          ..physicalSize = _ukuran * 2
          ..devicePixelRatio = 2;
        Data.aktif = id == null ? null : _staf(d, id);
        final buka = Stopwatch()..start();
        await t.pumpWidget(MaterialApp(theme: temaAplikasi(false), home: w()));
        var maks = 0;
        for (var i = 0; i < 12; i++) {
          await t.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 5)));
          final b = Stopwatch()..start();
          await t.pump(const Duration(milliseconds: 100));
          if (b.elapsedMilliseconds > maks) maks = b.elapsedMilliseconds;
        }
        final total = buka.elapsedMilliseconds;
        final gulir = <int>[];
        if (find.byType(Scrollable).evaluate().isNotEmpty) {
          final g = await t.startGesture(const Offset(200, 600));
          for (var i = 0; i < 40; i++) {
            await g.moveBy(const Offset(0, -40));
            final b = Stopwatch()..start();
            await t.pump(const Duration(milliseconds: 16));
            gulir.add(b.elapsedMicroseconds ~/ 100);
          }
          await g.up();
        }
        gulir.sort();
        t.takeException();
        debugPrint('LAJU $n terberat=$maks buka=$total gulir_maks=${gulir.isEmpty ? 0 : gulir.last / 10} unsur=${find.byType(Widget, skipOffstage: false).evaluate().length}');
        await t.pumpWidget(const SizedBox());
        await t.pump(const Duration(seconds: 10));
        t.view.reset();
      });
    }
    return;
  }

  for (final gelap in const [false, true]) {
    final g = gelap ? '-gelap' : '';
    testWidgets('simpan-tamu$g', (t) => potret(t, 'simpan-tamu$g', Scaffold(body: Center(child: Builder(builder: (c) => TextButton(onPressed: () => lembarSimpanTamu(c), child: const Text('buka'))))), gelap: gelap, siapkan: () async {
          await t.tap(find.text('buka'));
        }));
    for (final kirim in const [false, true]) {
      final n = 'lupa-sandi${kirim ? '-kirim' : ''}$g';
      testWidgets(n, (t) async {
        SandiEmail.serverUji = (_) async => {'ok': true};
        await SandiEmail.lupakan();
        await potret(t, n, LayarMasuk(sibuk: false, galat: '', kembali: () {}, masuk: (_, __) async {}), gelap: gelap, siapkan: () async {
          await t.pump(const Duration(milliseconds: 300));
          await t.tap(find.byKey(const Key('lupa-sandi')));
          await t.pump(const Duration(milliseconds: 100));
          await t.pump(const Duration(milliseconds: 600));
          if (!kirim) return;
          await t.enterText(find.byKey(const Key('lupa-email')), 'contoh@gmail.com');
          await t.tap(find.byKey(const Key('lupa-kirim')));
          await t.pump(const Duration(milliseconds: 600));
        });
        SandiEmail.serverUji = null;
      });
    }
    testWidgets('email-pemulihan$g', (t) {
      Data.aktif = _staf(d, 'yudistira');
      return potret(t, 'email-pemulihan$g', const LayarKeamanan(), gelap: gelap, siapkan: () async {
        await t.pump(const Duration(milliseconds: 400));
        await t.tap(find.text('Pasang email pemulihan'));
        await t.pump(const Duration(milliseconds: 600));
        await t.enterText(find.byType(EditableText).first, 'contoh@gmail.com');
        await t.enterText(find.byType(EditableText).last, 'sandi-email');
        await t.tap(find.text('Simpan email'));
      });
    });
    testWidgets('potong-video$g', (t) => potret(t, 'potong-video$g', LayarPotongVideo(berkas: File('x.mp4'), besar: 1000, durasi: 95), gelap: gelap));
    testWidgets('beranda-tamu$g', (t) => potret(t, 'beranda-tamu$g', LayarUtamaTamu(masuk: () {}), gelap: gelap, gulir: const [700, 700, 700]));
    testWidgets('jadwal-psb$g', (t) => potret(t, 'jadwal-psb$g', LayarUtamaTamu(masuk: () {}), gelap: gelap, siapkan: () async {
          await t.fling(find.byType(PosterGeser), const Offset(-200, 0), 900);
          await t.pump(const Duration(seconds: 2));
          await t.fling(find.byType(PosterGeser), const Offset(-200, 0), 900);
          for (var i = 0; i < 12; i++) {
            await t.pump(const Duration(milliseconds: 500));
          }
        }));
    for (final (tab, n) in const [("Al-Qur'an", 'quran'), ('Kabar', 'kabar'), ('Pondok', 'pondok'), ('Pengaturan', 'pengaturan')]) {
      testWidgets('tamu-$n$g', (t) => potret(t, 'tamu-$n$g', LayarUtamaTamu(masuk: () {}), gelap: gelap, gulir: const [600], siapkan: () => t.tap(find.byKey(Key('tab-$tab')))));
    }
    for (final (n, w) in [('tamu', () => LayarUtamaTamu(masuk: () {})), ('staf', () => LayarUtama(p: Data.aktif = _staf(d, 'yudistira'), keluar: () async {}))]) {
      testWidgets('kabar-infaq-$n$g', (t) async {
        KabarInfaq.sudah = false;
        await potret(t, 'kabar-infaq-$n$g', Builder(builder: (c) => MediaQuery(data: MediaQuery.of(c).copyWith(padding: const EdgeInsets.only(top: 36)), child: w())), gelap: gelap, siapkan: () async {
        for (var i = 0; i < 40 && find.byKey(const Key('kabar-infaq')).evaluate().isEmpty; i++) {
          await t.pump(const Duration(milliseconds: 100));
        }
      });
      });
    }
    testWidgets('asal-jawaban$g', (t) async {
      late SoalFiqih s;
      late JawabanFiqih j;
      await t.runAsync(() async {
        await Fiqih.muat();
        s = Fiqih.soal.firstWhere((x) => x.bab == 'puasa');
        j = await Fiqih.jawaban(s);
      });
      Data.aktif = _staf(d, 'yudistira');
      await potret(t, 'asal-jawaban$g', Scaffold(body: Builder(builder: (c) => ColoredBox(color: WarnaQuran.kini(c).kertas, child: ListView(padding: const EdgeInsets.fromLTRB(16, 50, 16, 16), children: [JawabanBertab(s: s, j: j, w: WarnaQuran.kini(c)), AsalJawaban(tanya: s.tanya, s: s, j: j, w: WarnaQuran.kini(c))])))), gelap: gelap, gulir: const [900], siapkan: () async {
        await t.scrollUntilVisible(find.byKey(const Key('asal-jawaban')), 200, scrollable: find.byType(Scrollable).first);
        await t.tap(find.byKey(const Key('asal-jawaban')));
        await t.pump(const Duration(milliseconds: 400));
      });
    });
    // jadwal dengan jam sendiri: tabel, tab Jam, lembar jam, dan lembar pelajaran (v29.7)
    for (final (n, tab, ketuk) in const [('tabel', 'jadwal', null), ('jam', 'jam', null), ('jam-atur', 'jam', Key('atur-jam')), ('kotak', 'jadwal', Key('slot-07.30–09.00-7'))]) {
      testWidgets('jadwal-$n$g', (t) async {
        Data.aktif = _staf(d, 'kaafi');
        final l = L.jadwalAll.where((x) => x['hari'] == 'Senin').toList();
        await Simpan.tulis('kalender', 'setelan', {'jamKbm': [for (final (a, b) in const [('07.30', '09.00'), ('09.15', '10.45'), ('11.00', '12.00'), ('13.00', '14.30')]) {'mulai': a, 'selesai': b}]}, gabung: true);
        for (final x in l.where((x) => x['jam'] == 'j1')) {
          await Simpan.tulis('jadwal', '${x['id']}', {for (final k in const ['hari', 'kelas', 'mapel', 'guru', 'jam']) k: x[k], 'mulai': '07.30', 'selesai': '09.00'});
        }
        await potret(t, 'jadwal-$n$g', LayarJadwal(tab: tab), gelap: gelap, siapkan: () async {
          if (tab == 'jadwal') await t.tap(find.text('Sen'));
          await t.pump(const Duration(milliseconds: 400));
          if (ketuk != null) await t.tap(find.byKey(ketuk));
          await t.pump(const Duration(milliseconds: 600));
        });
      });
    }
    testWidgets('lencana$g', (t) => t.runAsync(() async {
          final s = L.daftarSantri.first;
          for (final (i, x) in lencanaSantri(s).indexed) {
            if (i == 0 || i > 4) File('${Platform.environment['GAMBAR'] ?? '/tmp'}/lencana-$i.png').writeAsBytesSync(await gambarLencana(s, x));
          }
        }));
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
    for (final (n, id, w) in _dalam) {
      testWidgets('dalam-$n$g', (t) {
        Data.aktif = _staf(d, id);
        return potret(t, 'dalam-$n$g', w(), gelap: gelap, gulir: const [600]);
      });
    }
    for (final jawab in const [false, true]) {
      final n = 'asisten${jawab ? '-jawab' : ''}$g';
      testWidgets(n, (t) async {
        Pendaftaran.uji = (appIdAndroid: 'a', appIdIos: 'i', kunciAndroid: 'k', kunciIos: 'k', googleServer: 's', googleIos: 'g', pushIos: true, ai: true);
        Data.aktif = _staf(d, 'yudistira');
        Obrolan.i
          ..ulangUji()
          ..muat();
        if (jawab) {
          Obrolan.i.pesan.addAll([
            PesanAi(true, 'Siapa santri asrama saya yang ibadahnya paling perlu dibina?'),
            PesanAi(false, "Ada **tiga santri** yang mutaba'ahnya di bawah 80% pekan ini (28 Des s/d 30 Des).\n\n### Ringkasan\n| Santri | Ibadah | Adab |\n|---|---|---|\n| ${L.daftarSantri[0]['nama']} | 61% | 88% |\n| ${L.daftarSantri[1]['nama']} | 72% | 90% |\n\n### Saran tindak lanjut\n1. Dampingi sholat Shubuh selama sepekan.\n2. Hubungi walinya bila belum membaik:\n  - pakai **Ringkasan ke wali**\n\n_Dihitung dari hari yang diisi._"),
          ]);
        }
        await potret(t, n, const LayarAsisten(), gelap: gelap, gulir: const [600]);
        Obrolan.i.ulangUji();
        Pendaftaran.uji = null;
      });
    }
    testWidgets('lainnya$g', (t) async {
      await potret(t, 'lainnya-tamu$g', LayarUtamaTamu(masuk: () {}), gelap: gelap, siapkan: () async {
        await t.ensureVisible(find.byWidgetPredicate((w) => w is UbinMenu && w.m.label == 'Lainnya'));
        await t.drag(find.byType(Scrollable).first, const Offset(0, 160));
        await t.pump();
        await t.tap(find.byWidgetPredicate((w) => w is UbinMenu && w.m.label == 'Lainnya'));
        for (var i = 0; i < 8; i++) {
          await t.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 40)));
          await t.pump(const Duration(milliseconds: 100));
        }
      });
    });
    for (final (n, k, no, tr) in const [('syarah', 'fathulqarib', 3, false), ('syarah-tr', 'fathulqarib', 3, true), ('fasal', 'safinah', 2, true), ('bait', 'jazariyah', 3, false), ('matan', 'kasyifah', 4, false)]) {
      testWidgets('kitab-$n$g', (t) async {
        AturKitab.gantiTema(gelap ? 'gelap' : 'terang');
        await potret(t, 'kitab-$n$g', LayarBacaKitab(k: k, n: no, terbuka: [if (tr) for (var i = 1; i < 12; i++) i]), gelap: gelap, gulir: const [600, 600]);
      });
    }
    for (final n in const ['Dasar', 'Mad', 'Waqaf']) {
      testWidgets('panduan-$n$g', (t) async {
        await potret(t, 'panduan-$n$g', const LayarPanduanTajwid(), gelap: gelap, gulir: const [600, 500], siapkan: () async {
          await t.tap(find.text(n));
          for (var i = 0; i < 6; i++) {
            await t.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 60)));
            await t.pump(const Duration(milliseconds: 100));
          }
          final d = find.byIcon(Icons.menu_book_outlined);
          if (d.evaluate().isNotEmpty) await t.tap(d.first);
        });
      });
    }
    testWidgets('kembali$g', (t) async {
      await potret(t, 'kembali$g', Builder(builder: (c) => TextButton(onPressed: () => buka(c, const LayarBacaKitab(k: 'fathulqarib', n: 3)), child: const Text('masuk'))), gelap: gelap, siapkan: () => t.tap(find.text('masuk')));
    });
    testWidgets('jejak$g', (t) async {
      await Fiqih.muat();
      await Tanya.muat();
      final s = (await t.runAsync(() async {
        for (final s in Fiqih.soal.where((s) => s.bab == 'puasa')) {
          if ((await Fiqih.jawaban(s)).dasar.any((d) => d.ar.isNotEmpty)) return s;
        }
        return Fiqih.soal.first;
      }))!;
      for (final (n, ms) in const [(1, 450), (2, 1250), (3, 4400)]) {
        await potret(t, 'jejak$n$g', LayarTanyaKitab(key: ValueKey(n), awal: s.tanya), gelap: gelap, hidup: true, siapkan: () async {
          for (var i = 0; i < 30 && find.byKey(const Key('jejak-kitab')).evaluate().isEmpty; i++) {
            await t.pump(const Duration(milliseconds: 20));
          }
          await t.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 300)));
          for (var i = 0; i < 20; i++) {
            await t.pump(Duration(milliseconds: ms ~/ 20));
            await t.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 15)));
          }
        });
      }
    });
    testWidgets('stabilo$g', (t) => potret(t, 'stabilo$g', const LayarBacaKitab(k: 'hikam', n: 0, blok: 9, terbuka: [0], kutip: Kutipan(ar: 'الْأَعْمَالُ صُوَرٌ قَائِمَةٌ، وَأَرْوَاحُهَا وُجُوْدُ سِرِّ الْإِخْلَاصِ فِيْهَا.', tr: 'Amal adalah kerangka yang berdiri, sedangkan ruhnya ialah adanya rahasia keikhlasan di dalamnya.')), gelap: gelap));
    testWidgets('hidup$g', (t) async {
      for (final (n, w) in [('games', const LayarKuis() as Widget), ('sambung', const LayarSambung(k: '112.0', m: 0))]) {
        await potret(t, 'hidup-$n$g', w, gelap: gelap, hidup: true, siapkan: () async {
          for (var i = 0; i < 25; i++) {
            await t.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 30)));
            await t.pump(const Duration(milliseconds: 200));
          }
        });
        await t.pumpWidget(const SizedBox());
        await t.pump(const Duration(seconds: 3));
      }
    });
    testWidgets('ajakan$g', (t) => potret(t, 'ajakan$g', const LayarTajwid(), gelap: gelap, siapkan: () async {
      unawaited(ajakInfaq(t.element(find.byType(LayarTajwid)), wali: false));
      await t.pump();
      await t.pump(const Duration(seconds: 1));
    }));
    testWidgets('kitab-atur', (t) async {
      AturKitab.gantiTema('terang');
      await potret(t, 'kitab-atur$g', const LayarBacaKitab(k: 'safinah', n: 2), gelap: gelap, siapkan: () => t.tap(find.byKey(const Key('atur-kitab'))));
      await potret(t, 'kitab-pena$g', const LayarBacaKitab(k: 'safinah', n: 2), gelap: gelap, siapkan: () => t.tap(find.byKey(const Key('alat-pena'))));
    });
    testWidgets('lainnya-staf$g', (t) async {
      await potret(t, 'lainnya-staf$g', LayarUtama(p: Data.aktif = _staf(d, 'yudistira'), keluar: () async {}), gelap: gelap, siapkan: () async {
        await t.tap(find.byWidgetPredicate((w) => w is UbinMenu && w.m.label == 'Lainnya'));
        for (var i = 0; i < 8; i++) {
          await t.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 40)));
          await t.pump(const Duration(milliseconds: 100));
        }
      });
    });
    testWidgets('mushaf$g', (t) async {
      for (final h in const ['polos', 'warna']) {
        await AturQuran.tulis({'tema': gelap ? 'gelap' : 'terang', 'otomatis': false, 'tajwid': h == 'warna'});
        for (final (s, a, n) in const [(1, 1, 'awal'), (2, 6, 'hal3'), (2, 25, 'hal5'), (2, 62, 'hal10'), (4, 176, 'hal106'), (114, 1, 'akhir')]) {
          await potret(t, 'mushaf-$h-$n$g', LayarQuranHalaman(s: s, a: a), gelap: gelap);
        }
        await potret(t, 'ayat-$h$g', const LayarQuranAyat(s: 2, a: 1), gelap: gelap, gulir: const [500]);
      }
    });
    testWidgets('ebook$g', (t) async {
      final isi = '${((jsonDecode(File('test/acuan_ebook.json').readAsStringSync()) as Map)['pdf'] as Map)['teks']}';
      Toko.i.isiUji({'log': {}, 'dokumenFile': {}, 'dokumen': {'d1': {'judul': 'AD ART Contoh', 'kategori': 'AD/ART', 'untuk': 'semua', 'isi': isi, 'ts': 1798600000000}, 'd2': {'judul': 'Tata tertib contoh', 'kategori': 'Aturan santri', 'untuk': 'semua', 'isi': '# Tata tertib\n1. Rapi', 'ts': 1798500000000}}});
      Data.aktif = _staf(d, 'khanza');
      await potret(t, 'ebook-daftar$g', const LayarDokumen(), gelap: gelap);
      await potret(t, 'ebook-ubah$g', const LayarUbahDokumen(), gelap: gelap);
      await potret(t, 'ebook$g', const LayarBacaDokumen(id: 'd1'), gelap: gelap, gulir: const [600]);
      await potret(t, 'ebook-isi$g', const LayarBacaDokumen(id: 'd1'), gelap: gelap, siapkan: () => t.tap(find.byKey(const Key('ebook-isi'))));
      await potret(t, 'fiqih-kitab$g', const LayarFiqih(tab: 2), gelap: gelap, gulir: const [600, 600, 600, 600, 600, 600, 600, 600, 600, 600, 600, 600, 600]);
    });

    testWidgets('masuk-google$g', (t) async {
      Pendaftaran.uji = (appIdAndroid: 'a', appIdIos: 'i', kunciAndroid: 'k', kunciIos: 'k', googleServer: 's', googleIos: 'g', pushIos: true, ai: true);
      Data.aktif = _staf(d, 'yudistira');
      await potret(t, 'masuk-google$g', LayarMasuk(sibuk: false, galat: '', masuk: (u, s) async {}), gelap: gelap);
      await potret(t, 'akun-google$g', const LayarAkunGoogle(), gelap: gelap);
      await potret(t, 'impor-awal$g', const LayarImporAwal(), gelap: gelap);
      await potret(t, 'impor-jadwal$g', const LayarImporJadwal(), gelap: gelap);
      Adzan.uji = true;
      await potret(t, 'lonceng$g', const LayarKotak(), gelap: gelap);
      await potret(t, 'atur-notif$g', const LayarAturNotif(), gelap: gelap);
      await Hp.tulis('mq:adzan-pondok', {'biasa': {'versi': '1', 'nama': 'Ustadz Contoh', 'ukuran': 2400000}});
      await potret(t, 'notif-sholat$g', const LayarNotifSholat(), gelap: gelap);
      await Hp.tulis('mq:sholat-atur', {'otomatis': false});
      await potret(t, 'atur-sholat$g', const LayarAturSholat(), gelap: gelap);
      await Hp.tulis('mq:sholat-atur', null);
      pasangAturSholat();
      await Hp.tulis('mq:adzan-pondok', null);
      Adzan.uji = false;
      Pendaftaran.uji = null;
    });
    // data acuan hitungan (10 Feb 2027): terlambat, surat izin, dan rincian nilai
    testWidgets('nilai$g', (t) async {
      final j = jsonDecode(File('test/acuan_aturan.json').readAsStringSync()) as Map;
      final c = {for (final e in (j['data'] as Map).entries) '${e.key}': {for (final x in (e.value as Map).entries) '${x.key}': (x.value as Map).cast<String, dynamic>()}};
      L.tglUji = '2027-02-10';
      Data.jamUji = DateTime.utc(2027, 2, 10, 10);
      c['absenHalaqah']!.removeWhere((k, _) => k.contains('2027-02-10'));
      Toko.i.isiUji(c);
      final ids = c['santriEdit']!.keys.toList(), hq = '${c['santriEdit']!.values.first['halaqah']}', guru = '${L.halaqah(hq)!['guru']}';
      Data.aktif = _staf(c, guru);
      await potret(t, 'nilai-absen$g', LayarAbsen(idGuru: guru, namaGuru: 'Ustadz'), gelap: gelap);
      await potret(t, 'nilai-ubah$g', LayarUbahAbsen(col: 'absenHalaqah', id: c['absenHalaqah']!.keys.firstWhere((k) => k.contains('2027-02-08_Malam') && c['absenHalaqah']![k]!['halaqah'] == hq)), gelap: gelap);
      await potret(t, 'nilai-setor$g', DaftarSetor(jenis: 'ziyadah', idGuru: guru, namaGuru: 'Ustadz'), gelap: gelap);
      await potret(t, 'nilai-rekap$g', LayarRekapTahfidz(halaqah: hq), gelap: gelap, gulir: const [500]);
      await potret(t, 'nilai-asrama$g', const LayarAsrama(), gelap: gelap);
      Data.aktif = _staf(c, 'kaafi');
      for (final (n, x) in [('satu', AsalNilai('halaqah', L.periodeRange('bulanan', '2027-01-15'), sid: ids[1])), ('kelompok', AsalNilai('halaqah', L.periodeRange('bulanan', '2027-01-15'), list: L.daftarSantri)), ('mut', AsalNilai('mut', L.periodeRange('semester'), sid: ids[0]))]) {
        await potret(t, 'nilai-$n$g', Scaffold(body: Builder(builder: (c) => Center(child: TextButton(onPressed: () => bukaRincian(c, x), child: const Text('buka'))))), gelap: gelap, siapkan: () => t.tap(find.text('buka')));
      }
      await potret(t, 'nilai-cara$g', const LayarCaraNilai(), gelap: gelap, gulir: const [650]);
      await potret(t, 'nilai-surat$g', const LayarSuratIzin(edit: 'i3'), gelap: gelap);
      await potret(t, 'nilai-ranking$g', const LayarRanking(), gelap: gelap, gulir: const [600]);
      Data.aktif = _akunWali();
      await potret(t, 'nilai-cara-wali$g', const LayarCaraNilai(), gelap: gelap, gulir: const [650]);
      L.tglUji = null;
      Data.jamUji = null;
    });

    testWidgets('wali-home$g', (t) => potret(t, 'wali-home$g', LayarUtama(p: Data.aktif = _akunWali(), keluar: () async {}), gelap: gelap, gulir: const [700]));
    for (final (n, w) in _wali) {
      testWidgets('wali-$n$g', (t) {
        Data.aktif = _akunWali();
        return potret(t, 'wali-$n$g', w(), gelap: gelap, gulir: const [600], siapkan: n != 'ajupesan' ? null : () async {
          await t.enterText(find.descendant(of: find.byKey(const Key('alasan-izin')), matching: find.byType(EditableText)), 'demam sejak kemarin');
          await t.tap(find.text('Sakit'));
          await t.pump();
          await t.ensureVisible(find.byKey(const Key('lihat-pesan')));
          await t.tap(find.byKey(const Key('lihat-pesan')));
        });
      });
    }
    for (final (tab, n) in const [('Cari', 'cari'), ('Kabar', 'kabar'), ('Riwayat', 'riwayat'), ('Akun', 'akun')]) {
      testWidgets('staf-$n$g', (t) => potret(t, 'staf-$n$g', LayarUtama(p: Data.aktif = _staf(d, 'yudistira'), keluar: () async {}), gelap: gelap, gulir: const [600], siapkan: () => t.tap(find.byKey(Key('tab-$tab')))));
    }
  }
}
