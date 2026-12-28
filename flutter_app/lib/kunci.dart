// Kunci aplikasi dengan wajah atau sidik jari HP, dan ukuran huruf aplikasi. Keduanya hanya berlaku di HP ini.
import 'package:flutter/material.dart';
import 'package:local_auth/local_auth.dart';

import 'data.dart';
import 'hp.dart';
import 'tema.dart';

const ukuranHuruf = [('normal', 'Normal', 'Ukuran bawaan', 1.0), ('besar', 'Besar', 'Huruf sedikit lebih besar', 1.1), ('sangat', 'Sangat besar', 'Paling mudah dibaca', 1.2)];

abstract final class AturHuruf {
  static final nilai = ValueNotifier('normal');
  static double get kali => ukuranHuruf.firstWhere((u) => u.$1 == nilai.value, orElse: () => ukuranHuruf.first).$4;

  static Future<void> muat() async {
    await Hp.siap();
    nilai.value = Hp.teks('mq:ukuran') ?? 'normal';
  }

  static void atur(String v) {
    nilai.value = v;
    Hp.tulis('mq:ukuran', v);
  }
}

abstract final class Kunci {
  static const _k = 'mq:sidik-kunci', jeda = Duration(minutes: 5);
  static final tertutup = ValueNotifier(false);
  static DateTime? _pergi;

  /// Dipakai uji: pengganti pemeriksaan wajah atau sidik jari.
  @visibleForTesting
  static Future<bool> Function()? ujiPeriksa;

  static bool aktif([String? id]) => Hp.peta(_k)[id ?? Data.aktif?.id] == 1;

  static Future<bool> didukung() async {
    if (ujiPeriksa != null) return true;
    try {
      final a = LocalAuthentication();
      return await a.isDeviceSupported() && await a.canCheckBiometrics;
    } catch (e) {
      debugPrint('kunci: $e');
      return false;
    }
  }

  static Future<bool> periksa() async {
    if (ujiPeriksa case final f?) return f();
    try {
      return await LocalAuthentication().authenticate(localizedReason: 'Buka MuawanahQu', options: const AuthenticationOptions(stickyAuth: true));
    } catch (e) {
      debugPrint('kunci: $e');
      return false;
    }
  }

  static Future<void> atur(bool ya) => Hp.tulis(_k, {...Hp.peta(_k)..remove(Data.aktif!.id), if (ya) Data.aktif!.id: 1});

  /// Dipanggil setelah sesi dilanjutkan (bukan setelah mengetik kata sandi).
  static void saatDibuka() => tertutup.value = Data.aktif != null && aktif();
  static void lepas() => tertutup.value = false;

  static void daur(AppLifecycleState s) {
    if (s == AppLifecycleState.paused || s == AppLifecycleState.hidden) {
      _pergi ??= DateTime.now();
    } else if (s == AppLifecycleState.resumed) {
      final p = _pergi;
      _pergi = null;
      if (p != null && DateTime.now().difference(p) > jeda && Data.aktif != null && aktif()) tertutup.value = true;
    }
  }
}

/// Penutup layar saat aplikasi terkunci. Dipasang di atas semua layar.
class LapisKunci extends StatefulWidget {
  const LapisKunci({super.key, required this.child, required this.keluar});
  final Widget child;
  final Future<void> Function() keluar;
  @override
  State<LapisKunci> createState() => _LapisKunciState();
}

class _LapisKunciState extends State<LapisKunci> with WidgetsBindingObserver {
  bool sibuk = false, gagal = false, tanya = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    Kunci.tertutup.addListener(_berubah);
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    Kunci.tertutup.removeListener(_berubah);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) => Kunci.daur(state);

  void _berubah() {
    if (!mounted) return;
    setState(() => gagal = tanya = false);
    if (Kunci.tertutup.value) _buka(sendiri: true);
  }

  Future<void> _buka({bool sendiri = false}) async {
    if (sibuk) return;
    setState(() {
      sibuk = true;
      gagal = false;
    });
    final ok = await Kunci.periksa();
    if (!mounted) return;
    setState(() {
      sibuk = false;
      gagal = !ok && !sendiri;
    });
    if (ok) Kunci.lepas();
  }

  @override
  Widget build(BuildContext context) => Stack(children: [
        ExcludeFocus(excluding: Kunci.tertutup.value, child: ExcludeSemantics(excluding: Kunci.tertutup.value, child: widget.child)),
        if (Kunci.tertutup.value)
          Positioned.fill(
            child: Material(
              key: const Key('layar-kunci'),
              color: WarnaDasar.kepala,
              child: SafeArea(
                child: Center(
                  child: SingleChildScrollView(
                    padding: const EdgeInsets.all(28),
                    child: Column(mainAxisSize: MainAxisSize.min, children: [
                      const Icon(Icons.fingerprint, size: 62, color: Warna.teksEmas),
                      const SizedBox(height: 16),
                      const Text('MuawanahQu terkunci', textAlign: TextAlign.center, style: TextStyle(fontSize: 22, fontWeight: FontWeight.w700, color: Colors.white)),
                      const SizedBox(height: 6),
                      Text(Data.aktif?.nama ?? '', textAlign: TextAlign.center, style: const TextStyle(fontSize: 15, color: Colors.white)),
                      if (gagal) const Padding(padding: EdgeInsets.only(top: 14), child: Text('Belum cocok. Coba lagi, atau keluar lalu masuk dengan kata sandi.', textAlign: TextAlign.center, style: TextStyle(fontSize: 14, height: 1.45, color: Color(0xFFFFD9D2)))),
                      const SizedBox(height: 26),
                      FilledButton(key: const Key('buka-kunci'), style: FilledButton.styleFrom(backgroundColor: Warna.kartu, foregroundColor: Warna.hijau, minimumSize: const Size(240, 52)), onPressed: sibuk ? null : _buka, child: Text(sibuk ? 'Memeriksa' : 'Buka dengan wajah atau sidik jari', textAlign: TextAlign.center)),
                      const SizedBox(height: 10),
                      TextButton(
                        style: TextButton.styleFrom(foregroundColor: Colors.white),
                        onPressed: () async {
                          if (!tanya) return setState(() => tanya = true);
                          await widget.keluar();
                          Kunci.lepas();
                        },
                        child: Text(tanya ? 'Ketuk sekali lagi untuk keluar' : 'Keluar, masuk dengan kata sandi', textAlign: TextAlign.center),
                      ),
                    ]),
                  ),
                ),
              ),
            ),
          ),
      ]);
}
