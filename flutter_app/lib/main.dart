import 'package:flutter/material.dart';

import 'data.dart';
import 'gaya.dart';
import 'layar.dart';
import 'kunci.dart';
import 'kinerja.dart' show pasangKinerja;
import 'layar_kesantrian.dart' show daftarkanLayarUbah;
import 'layar_sholat.dart';
import 'layar_video.dart';
import 'pemutar_video.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Data.mulai();
  daftarkanLayarUbah();
  pasangKinerja();
  await pasangLokasi();
  await AturHuruf.muat();
  runApp(const Aplikasi());
}

final _navigasi = GlobalKey<NavigatorState>();

class Aplikasi extends StatefulWidget {
  const Aplikasi({super.key});

  @override
  State<Aplikasi> createState() => _AplikasiState();
}

class _AplikasiState extends State<Aplikasi> {
  bool memuat = true, sibuk = false;
  Pengguna? pengguna;
  String galat = '';

  @override
  void initState() {
    super.initState();
    _lanjutkan();
  }

  Future<void> _lanjutkan() async {
    try {
      pengguna = await Data.lanjutkan();
      Kunci.saatDibuka();
    } catch (_) {
      galat = 'Belum tersambung ke database pondok. Periksa internet lalu masuk lagi.';
    }
    if (mounted) setState(() => memuat = false);
  }

  Future<void> _masuk(String u, String s) async {
    setState(() {
      sibuk = true;
      galat = '';
    });
    try {
      pengguna = await Data.masuk(u, s);
    } on GagalMasuk catch (e) {
      galat = e.pesan;
    } catch (e) {
      debugPrint('$e');
      galat = 'Gagal masuk. Coba lagi.';
    }
    if (mounted) setState(() => sibuk = false);
  }

  Future<void> _keluar() async {
    PemutarVideo.tutup();
    await Data.keluar();
    _navigasi.currentState?.popUntil((r) => r.isFirst);
    if (mounted) setState(() => pengguna = null);
  }

  @override
  Widget build(BuildContext context) {
    final p = pengguna;
    return MaterialApp(
      navigatorKey: _navigasi,
      builder: (context, anak) => ValueListenableBuilder(
        valueListenable: AturHuruf.nilai,
        builder: (context, _, __) => MediaQuery(
          data: MediaQuery.of(context).copyWith(textScaler: TextScaler.linear(MediaQuery.textScalerOf(context).scale(1) * AturHuruf.kali)),
          child: LapisKunci(keluar: _keluar, child: LapisVideo(child: anak!, buka: (v) => _navigasi.currentState?.push(MaterialPageRoute<void>(builder: (_) => LayarTonton(v: v))))),
        ),
      ),
      title: 'MuawanahQu',
      debugShowCheckedModeBanner: false,
      theme: tema,
      home: memuat
          ? const Scaffold(backgroundColor: hijau, body: Center(child: CircularProgressIndicator(color: emas)))
          : p == null
              ? LayarMasuk(sibuk: sibuk, galat: galat, masuk: _masuk)
              : PengingatSholat(child: LayarUtama(key: ValueKey(p), p: p, keluar: _keluar)),
    );
  }
}
