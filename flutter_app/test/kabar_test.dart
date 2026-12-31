// Kabar: susunan posting dari data, saringan kata, hak lihat story, komentar, dan semua layarnya rapi.
import 'dart:convert';
import 'dart:io';
import 'dart:math';
import 'dart:typed_data';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/data.dart';
import 'package:muawanahqu/hp.dart';
import 'package:muawanahqu/jpeg.dart';
import 'package:muawanahqu/kabar.dart';
import 'package:muawanahqu/layar_buat_story.dart';
import 'package:muawanahqu/layar_kabar.dart';
import 'package:muawanahqu/layar_story.dart';
import 'package:muawanahqu/poster.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'quran_test.dart' show jalan, tampil;

void main() {
  final foto = File('assets/logo.png').readAsBytesSync(), gambar = 'data:image/png;base64,${base64Encode(foto)}';
  late int kini;
  void masuk(String id, List<String> peran) => Data.aktif = Pengguna(id: id, wali: id.startsWith('w_'), nama: 'Contoh', keterangan: '', menu: const [], tab: const [], peran: peran);

  setUp(() async {
    SharedPreferences.setMockInitialValues({});
    await Hp.siap();
    await siapkanPoster();
    L.tglUji = '2027-01-15'; // Jum'at, pukul 10.00
    kini = L.kini();
    int lalu(int jam) => kini - jam * 3600000;
    Map<String, dynamic> st(String o, String untuk, int jam) => {'oleh': o, 'foto': gambar, 'teks': 'Story contoh', 'untuk': untuk, 'ts': lalu(jam), 'exp': lalu(jam) + 86400000, 'santri': ['s1']};
    Toko.i.isiUji({
      for (final k in kolKabar) k: <String, Map<String, dynamic>>{},
      'santriEdit': {
        's1': {'nama': 'Santri Contoh Satu', 'panggilan': 'Satu', 'ayah': 'Bapak Contoh', 'kelas': '8', 'lahir': '2012-01-15'},
        's2': {'nama': 'Santri Contoh Dua Dengan Nama Yang Panjang Sekali', 'kelas': '7'},
      },
      'staffEdit': {
        'admin1': {'nama': 'Ust. Admin Contoh', 'pendek': 'Ust. Admin', 'roles': ['admin']},
        'guru': {'nama': 'Ust. Guru Contoh', 'pendek': 'Ust. Guru', 'roles': ['musyrif']},
        'tutup': {'nama': 'Ust. Tertutup', 'pendek': 'Ust. Tertutup', 'roles': ['guru_mapel']},
      },
      'profil': {'guru': {'tglLahir': '1995-11-02'}, 'tutup': {'privatKabar': true}},
      'setoran': {
        'a': {'santri': 's1', 'jenis': 'tasmi', 'juz': 30, 'lulus': true, 'nilai': 95, 'penguji': 'Ust. Guru', 'tanggal': '2027-01-10', 'ts': lalu(120)},
        'b': {'santri': 's2', 'jenis': 'ziyadah', 'juz': 30, 'sebelum': 340, 'sesudah': 345, 'lulus': true, 'tanggal': '2027-01-09', 'ts': lalu(140)},
        'c': {'santri': 's2', 'jenis': 'ziyadah', 'juz': 30, 'sebelum': 344, 'sesudah': 345, 'lulus': true, 'tanggal': '2027-01-10', 'ts': lalu(130)},
        'd': {'santri': 's2', 'jenis': 'ziyadah', 'juz': 30, 'sebelum': 300, 'sesudah': 340, 'lulus': true, 'tanggal': '2027-01-08', 'ts': lalu(160)},
        'e': {'santri': 's2', 'jenis': 'tasmi', 'juz': 29, 'lulus': false, 'tanggal': '2027-01-08', 'ts': lalu(160)},
        'f': {'santri': 's2', 'jenis': 'tasmi', 'juz': 29, 'lulus': true, 'tanggal': '2026-09-01', 'ts': DateTime.parse('2026-09-01T05:00:00Z').millisecondsSinceEpoch},
      },
      'pengumuman': {'p': {'judul': 'Jadwal perpulangan akhir semester', 'isi': 'Perpulangan dimulai pukul delapan pagi di halaman pondok. Bawa kartu wali.', 'link': 'https://example.org/x', 'oleh': 'admin1', 'ts': lalu(30)}},
      'album': {'al': {'oleh': 'admin1', 'teks': 'Kerja bakti\nSantri membersihkan halaman.', 'n': 2, 'ts': lalu(20), 'santri': ['s1']}},
      'albumFoto': {'al_1': {'album': 'al', 'i': 1, 'foto': gambar}, 'al_0': {'album': 'al', 'i': 0, 'foto': gambar}},
      'alumniKabar': {'k': {'judul': 'Alumni diterima kuliah', 'isi': 'Alhamdulillah.', 'lulus': '2025', 'ts': lalu(50)}},
      'kabarKomen': {
        'k1': {'kabar': 'album-al', 'oleh': 'w_s1', 'teks': 'Barakallah semuanya', 'ts': lalu(10)},
        'k2': {'kabar': 'album-al', 'oleh': 'guru', 'teks': 'Aamiin', 'ts': lalu(9), 'balas': 'k1'},
        'k3': {'kabar': 'album-al', 'oleh': 'w_s2', 'teks': 'Terima kasih ustadz', 'ts': lalu(8)},
      },
      'komenSuka': {'k1__guru': {'komen': 'k1', 'oleh': 'guru', 'ts': lalu(7)}},
      'kabarReaksi': {'album-al__w_s2': {'kabar': 'album-al', 'oleh': 'w_s2', 'ts': lalu(6)}},
      'story': {'t1': st('guru', 'semua', 3), 't2': st('guru', 'staf', 2), 't3': st('tutup', 'semua', 1), 't4': st('admin1', 'semua', 25)},
      'sorotan': {'so': {'foto': gambar, 'teks': 'Khataman', 'judul': 'Khataman', 'oleh': 'admin1', 'ts': lalu(200)}},
    });
    masuk('guru', ['musyrif']);
    await KabarData.muat(ulang: true);
  });

  test('posting disusun dari data seperti di web', () {
    final id = [for (final x in KabarData.semua) x.id];
    // tasmi' tidak lulus, ziyadah belum ujung juz, dan yang sebelum 1 Oktober 2026 tidak tampil; ujung juz ganda hanya sekali
    expect(id, containsAll(['tasmi-a', 'khatam-b', 'peng-p', 'album-al', 'alumni-k', 'milad-santri-s1-2027-01-15', 'milad-staff-guru-2026-11-02', 'kahfi-2027-01-15']));
    expect(id, hasLength(8));
    expect(KabarData.cari('khatam-c')!.id, 'khatam-b');
    expect(KabarData.cari('album-al')!.judul, 'Kerja bakti');
    expect([for (final x in KabarData.semua) x.waktu], [for (final x in KabarData.semua) x.waktu]..sort((a, b) => b - a));
    expect(KabarData.cari('milad-santri-s1-2027-01-15')!.judul, 'Hari ini milad Santri Contoh Satu');
  });

  test('saringan kata dan tautan', () {
    expect(kataKasar('Barakallah ustadz, juara 1 lomba tahfidz'), isFalse);
    expect(kataKasar('dasar b0d0h t0l0l'), isTrue);
    expect(kataKasar('Kastaicha'), isFalse);
    expect(KabarData.tolakKomentar('lihat www.contoh.com'), contains('tautan'));
    expect(KabarData.tolakKomentar('Semoga berkah'), isNull);
  });

  test('story: wali hanya melihat yang untuk semua dan bukan dari akun tertutup', () {
    expect([for (final g in KabarData.story) (g.oleh, g.l.length)], [('guru', 2), ('tutup', 1)]);
    masuk('w_s1', const []);
    L.segarkan();
    expect([for (final g in KabarData.story) (g.oleh, g.l.length)], [('guru', 1)]);
    expect([for (final m in KabarData.momen('s1')) m.id], containsAll(['t1', 'al']));
    expect(KabarData.momen('s2'), isEmpty);
    expect([for (final a in KabarData.aktivitasSaya()) a.teks], ['menyukai komentar Anda: Barakallah semuanya', 'membalas komentar Anda: Aamiin']);
  });

  testWidgets('JPEG buatan sendiri terbaca dan warnanya benar', (t) async {
    await t.runAsync(() async {
      const w = 37, h = 21;
      final p = Uint8List(w * h * 4);
      for (var i = 0; i < w * h; i++) {
        p.setAll(i * 4, [(i % w) * 6, (i ~/ w) * 11, 120, 255]);
      }
      final j = tulisJpeg((p, w, h, 92)), g = (await (await ui.instantiateImageCodec(j)).getNextFrame()).image, b = (await g.toByteData())!;
      expect((g.width, g.height), (w, h));
      var beda = 0;
      for (var i = 0; i < p.length; i++) {
        beda = max(beda, (p[i] - b.getUint8(i)).abs());
      }
      expect(beda, lessThan(24));
      expect(await fotoUntukSimpan(foto), startsWith('data:image/jpeg;base64,/9j/'));
    });
  });

  testWidgets('semua layar Kabar rapi untuk staf, admin, dan wali', (t) async {
    for (final (id, peran) in const [('guru', ['musyrif']), ('admin1', ['admin']), ('w_s1', <String>[])]) {
      masuk(id, peran);
      L.segarkan();
      for (final h in const [1.5, 1.0]) {
        for (final (nama, w) in <(String, Widget)>[
          ('tab', const LayarKabar()),
          ('profil', const LayarProfilKabar()),
          ('satu', const LayarKabarSatu(id: 'tasmi-a')),
          ('hilang', const LayarKabarSatu(id: 'tidak-ada')),
          ('jelajah', const LayarJelajahKabar()),
          ('aktivitas', const LayarAktivitasKabar()),
          ('sembunyi', const LayarAkunSembunyi()),
          ('sorotan', const LayarSorotan(judul: 'Khataman')),
          ('momen', const Scaffold(body: SingleChildScrollView(child: MomenAnanda(sid: 's1', nama: 'Satu')))),
        ]) {
          await tampil(t, w, huruf: h, ukuran: const Size(360, 1600));
          expect(t.takeException(), isNull, reason: '$id $nama $h');
          await t.pumpWidget(const SizedBox());
        }
      }
    }
  });

  testWidgets('poster tiap jenis tergambar', (t) async {
    for (final x in KabarData.semua) {
      await tampil(t, Scaffold(body: SampulKabar(x: x)));
      await t.runAsync(() => Future<void>.delayed(const Duration(milliseconds: 60)));
      await jalan(t);
      expect(t.takeException(), isNull, reason: x.id);
      await t.pumpWidget(const SizedBox());
    }
    await t.runAsync(() async {
      for (final (n, b) in const [('Anton', 'anton'), ('PosterMiring', 'poster-miring'), ('PosterIsi', 'poster-sans')]) {
        await (FontLoader(n)..addFont(Future.value(ByteData.sublistView(File('assets/huruf/$b.ttf').readAsBytesSync())))).load();
      }
      await siapkanPoster();
      final b = await gambarPoster(KabarData.cari('tasmi-a')!), g = (await (await ui.instantiateImageCodec(b)).getNextFrame()).image;
      expect((g.width, g.height), (1080, 1350));
      for (final (i, x) in KabarData.semua.where((x) => x.tipe == 'milad').indexed) {
        final m = await gambarPoster(x);
        expect(m.length, greaterThan(20000));
        if (Platform.environment['GAMBAR_MILAD'] case final ke?) File('$ke/milad-$i.jpg').writeAsBytesSync(m);
      }
    });
    expect(barisRata('satu dua tiga empat lima enam', 20), ['satu dua tiga', 'empat lima enam']);
    expect(inisialMilad('Ust. Contoh Satu, S.Pd'), 'CS');
    expect(pecahBaris('satu dua tiga empat lima', 9, 2), ['satu dua', '…']);
    expect(singkatNama('Muhammad Contoh Nama Panjang'), 'Muhammad Contoh Nama P.');
  });

  testWidgets('Barakallah, simpan, komentar, balas, hapus, dan lapor', (t) async {
    await tampil(t, const LayarKabarSatu(id: 'album-al'), ukuran: const Size(400, 1400));
    await t.tap(find.byKey(const Key('suka-album-al')));
    await jalan(t);
    expect(L.get('kabarReaksi', 'album-al__guru')!.keys.toSet(), {'kabar', 'oleh', 'ts', 'id'});
    await t.tap(find.byKey(const Key('suka-album-al')));
    await jalan(t);
    expect(L.get('kabarReaksi', 'album-al__guru'), isNull);
    await t.tap(find.byKey(const Key('simpan-album-al')));
    await jalan(t);
    expect([for (final x in KabarData.daftarSimpan) x.id], ['album-al']);

    await t.tap(find.byKey(const Key('komen-album-al')));
    await jalan(t);
    expect(t.takeException(), isNull);
    await t.enterText(find.byKey(const Key('tulis-komentar')), 'dasar goblok');
    await t.tap(find.byKey(const Key('kirim-komentar')));
    await jalan(t);
    expect(find.textContaining('tidak pantas'), findsOneWidget);
    await t.tap(find.text('Mengerti'));
    await jalan(t);
    await t.enterText(find.byKey(const Key('tulis-komentar')), 'Semoga berkah');
    await t.tap(find.byKey(const Key('kirim-komentar')));
    await jalan(t);
    final baru = L.all('kabarKomen').firstWhere((c) => c['teks'] == 'Semoga berkah');
    expect(baru.keys.toSet(), {'kabar', 'oleh', 'teks', 'ts', 'id'});
    await t.ensureVisible(find.byKey(const Key('lapor-k3')));
    await t.tap(find.byKey(const Key('lapor-k3')));
    await jalan(t);
    await t.tap(find.byKey(const Key('alasan-Lainnya')));
    await jalan(t);
    await t.ensureVisible(find.byKey(const Key('kirim-lapor')));
    await t.tap(find.byKey(const Key('kirim-lapor')));
    await jalan(t);
    expect(L.get('laporIsi', 'komentar_k3__guru')!['alasan'], 'Lainnya');
    expect([for (final c in KabarData.komentar('album-al')) c['id']], isNot(contains('k3')));
    await t.ensureVisible(find.byKey(Key('hapus-${baru['id']}')));
    await t.tap(find.byKey(Key('hapus-${baru['id']}')));
    await jalan(t);
    await t.tap(find.byKey(const Key('ya')));
    await jalan(t);
    expect(L.get('kabarKomen', '${baru['id']}'), isNull);
    await t.pumpWidget(const SizedBox());
  });

  testWidgets('menonton story, memberi Barakallah, dan pindah ke orang berikutnya', (t) async {
    masuk('w_s1', const []);
    L.segarkan();
    await tampil(t, const LayarStory(oleh: 'guru'));
    expect(t.takeException(), isNull);
    expect(L.get('storyLihat', 't1__w_s1')!['suka'], false);
    await t.tap(find.byKey(const Key('suka-story')));
    await jalan(t);
    expect(L.get('storyLihat', 't1__w_s1')!['suka'], true);
    expect(find.byKey(const Key('lapor-story')), findsOneWidget);
    expect(find.byKey(const Key('hapus-story')), findsNothing);
    await t.pumpWidget(const SizedBox());
    masuk('guru', ['musyrif']);
    L.segarkan();
    await tampil(t, const LayarStory(oleh: 'guru'));
    await t.tap(find.byKey(const Key('penonton')));
    await jalan(t);
    expect(find.text('Wali Santri Contoh Satu'), findsOneWidget);
    expect(t.takeException(), isNull);
    await t.pumpWidget(const SizedBox());
  });

  testWidgets('menulis story dengan teks dan stiker, lalu album Admin', (t) async {
    await t.runAsync(() async {
      await tampil(t, LayarEditStory(foto: foto));
      for (var i = 0; i < 20 && find.byKey(const Key('kanvas-story')).evaluate().isEmpty; i++) {
        await Future<void>.delayed(const Duration(milliseconds: 50));
        await t.pump();
      }
      await t.tap(find.byKey(const Key('alat-stiker')));
      await jalan(t);
      await t.tap(find.byKey(const Key('stiker-Barakallah')));
      await jalan(t);
      await t.tap(find.byKey(const Key('alat-teks')));
      await jalan(t);
      await t.enterText(find.byKey(const Key('teks-story')), 'Halo');
      await t.tap(find.byKey(const Key('teks-selesai')));
      await jalan(t);
      await t.tap(find.byKey(const Key('alat-filter')));
      await jalan(t);
      expect(t.takeException(), isNull);
      await t.tap(find.byKey(const Key('kirim-staf')));
      for (var i = 0; i < 100 && !L.all('story').any((s) => s['teks'] == 'Barakallah · Halo'); i++) {
        await Future<void>.delayed(const Duration(milliseconds: 50));
        await t.pump();
      }
      await jalan(t);
    });
    final s = L.all('story').firstWhere((s) => s['teks'] == 'Barakallah · Halo');
    expect(s.keys.toSet(), {'oleh', 'foto', 'teks', 'untuk', 'ts', 'exp', 'id'});
    expect('${s['foto']}', startsWith('data:image/jpeg;base64,'));
    expect((s['exp'] as int) - (s['ts'] as int), 86400000);
    await t.pumpWidget(const SizedBox());

    masuk('admin1', ['admin']);
    L.segarkan();
    await tampil(t, LayarAlbumBaru(awal: [gambar]), huruf: 1.5, ukuran: const Size(360, 1600));
    expect(t.takeException(), isNull);
    await t.tap(find.byKey(const Key('kirim-album')));
    await jalan(t);
    final a = L.all('album').firstWhere((x) => x['id'] != 'al');
    expect((a['n'], L.get('albumFoto', '${a['id']}_0')!['i']), (1, 0));
    await t.pumpWidget(const SizedBox());
    await tampil(t, const LayarTandai(awal: []), huruf: 1.5);
    expect(t.takeException(), isNull);
  });
}
