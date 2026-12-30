// Animasi sambutan: satu gerakan sampai layar di belakangnya siap, bisa dilewati, dan tidak bergerak bila HP meminta "kurangi animasi".
// FILM=/tmp/f flutter test --no-pub test/sambutan_test.dart --name film  → satu gambar tiap 100 ms.
import 'dart:io';
import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:muawanahqu/sambutan.dart';
import 'package:muawanahqu/tema.dart';

void main() {
  Future<void> tampil(WidgetTester t, {bool siap = true, bool masuk = false, bool diam = false, VoidCallback? gerakHabis, VoidCallback? habis, Key? kunci, Widget? latar, Size ukuran = const Size(360, 780)}) async {
    t.view
      ..physicalSize = ukuran * 2
      ..devicePixelRatio = 2;
    addTearDown(t.view.reset);
    await t.pumpWidget(RepaintBoundary(
      key: kunci,
      child: MaterialApp(
        debugShowCheckedModeBanner: false,
        theme: temaAplikasi(),
        builder: (_, x) => MediaQuery(data: MediaQueryData(size: ukuran, disableAnimations: diam), child: x!),
        home: Stack(children: [latar ?? Container(color: const Color(0xFFF3F6F4)), Sambutan(siap: siap, masuk: masuk, gerakHabis: gerakHabis ?? () {}, habis: habis ?? () {})]),
      ),
    ));
  }

  testWidgets('selesai sendiri di bawah tiga detik, dan layar berat dibangun saat gerakannya sudah diam', (t) async {
    for (final masuk in [false, true]) {
      final urut = <String>[];
      await t.pumpWidget(const SizedBox());
      await tampil(t, masuk: masuk, gerakHabis: () => urut.add('gerak'), habis: () => urut.add('habis'));
      var ms = 0;
      for (; ms < 4000 && !urut.contains('habis'); ms += 50) {
        await t.pump(const Duration(milliseconds: 50));
      }
      expect(urut, ['gerak', 'habis']);
      expect(ms, lessThan(3000));
      expect(t.takeException(), isNull);
    }
  });

  testWidgets('menunggu data, lalu keluar begitu siap', (t) async {
    var habis = 0;
    await tampil(t, siap: false, habis: () => habis++);
    for (var i = 0; i < 60; i++) {
      await t.pump(const Duration(milliseconds: 100));
    }
    expect(habis, 0);
    expect(find.text('Menyambungkan…'), findsOneWidget);
    await tampil(t, habis: () => habis++);
    await t.pump();
    for (var i = 0; i < 5; i++) {
      await t.pump(const Duration(milliseconds: 100));
    }
    expect(habis, 1);
  });

  testWidgets('diketuk = dilewati; tanpa animasi = langsung', (t) async {
    var habis = 0;
    await tampil(t, habis: () => habis++);
    await t.pump(const Duration(milliseconds: 300));
    await t.tapAt(const Offset(100, 100));
    for (var i = 0; i < 5; i++) {
      await t.pump(const Duration(milliseconds: 100));
    }
    expect(habis, 1);
    await t.pumpWidget(const SizedBox());
    await tampil(t, diam: true, habis: () => habis++);
    await t.pump();
    expect(habis, 2);
  });

  testWidgets('film', skip: !Platform.environment.containsKey('FILM'), (t) async {
    final dir = Platform.environment['FILM']!;
    for (final (k, f) in [('Montserrat', 'montserrat-800'), ('Inter', 'inter-500')]) {
      await t.runAsync((FontLoader(k)..addFont(Future.value(ByteData.sublistView(File('assets/huruf/$f.ttf').readAsBytesSync())))).load);
    }
    final g = Platform.environment['LATAR'];
    final langkah = int.parse(Platform.environment['LANGKAH'] ?? '100');
    Future<Widget?> latar(String n) async => g == null ? null : RawImage(image: await decodeImageFromList(File('$g/$n.png').readAsBytesSync()), fit: BoxFit.cover, width: 360, height: 780);
    for (final masuk in [false, true]) {
      final kunci = GlobalKey();
      await t.pumpWidget(const SizedBox());
      final l = await t.runAsync(() => latar(masuk ? 'beranda-staf' : 'beranda-tamu'));
      await tampil(t, masuk: masuk, kunci: kunci, latar: l);
      await t.runAsync(() => precacheImage(const AssetImage('assets/logo.png'), t.element(find.byType(Sambutan))));
      for (var i = 0; i < 3200 ~/ langkah; i++) {
        await t.pump(i == 0 ? Duration.zero : Duration(milliseconds: langkah));
        await t.runAsync(() async {
          final g = await (kunci.currentContext!.findRenderObject()! as RenderRepaintBoundary).toImage();
          await File('$dir/${masuk ? 'masuk' : 'buka'}-${'$i'.padLeft(langkah < 100 ? 3 : 2, '0')}.png').writeAsBytes((await g.toByteData(format: ui.ImageByteFormat.png))!.buffer.asUint8List());
        });
      }
    }
  });
}
