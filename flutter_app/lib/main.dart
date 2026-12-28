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
import 'tema.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Data.mulai();
  daftarkanLayarUbah();
  pasangKinerja();
  await pasangLokasi();
  await AturHuruf.muat();
  await Tema.muat();
  runApp(const Aplikasi());
}

GlobalKey<NavigatorState> _navigasi = GlobalKey();

class Aplikasi extends StatefulWidget {
  const Aplikasi({super.key});

  @override
  State<Aplikasi> createState() => _AplikasiState();
}

class _AplikasiState extends State<Aplikasi> with WidgetsBindingObserver {
  bool memuat = true, sibuk = false;
  Pengguna? pengguna;
  String galat = '';

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    Tema.pilihan.addListener(_tema);
    Tema.gelap = Tema.hitung(WidgetsBinding.instance.platformDispatcher.platformBrightness);
    _lanjutkan();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    Tema.pilihan.removeListener(_tema);
    super.dispose();
  }

  @override
  void didChangePlatformBrightness() => _tema();

  /// Warna tetapan baru terbaca bila layarnya dibuat ulang, jadi seluruh pohon diganti (kunci MaterialApp).
  void _tema() {
    final g = Tema.hitung(WidgetsBinding.instance.platformDispatcher.platformBrightness);
    if (!mounted || g == Tema.gelap) return;
    setState(() {
      Tema.gelap = g;
      _navigasi = GlobalKey();
    });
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
      key: ValueKey(Tema.gelap),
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
      theme: temaAplikasi(Tema.gelap),
      home: memuat
          ? const Scaffold(backgroundColor: hijau, body: Center(child: CircularProgressIndicator(color: emas)))
          : p == null
              ? LayarMasuk(sibuk: sibuk, galat: galat, masuk: _masuk)
              : PengingatSholat(child: LayarUtama(key: ValueKey(p), p: p, keluar: _keluar)),
    );
  }
}
