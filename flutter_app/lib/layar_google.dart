// Layar "Akun Google" di menu Akun. Layar masuk hanya memakai username dan kata sandi (keputusan Kafi 31 Des 2026).
import 'package:flutter_svg/flutter_svg.dart';

import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'gaya.dart';
import 'google_masuk.dart';
import 'material.dart';
import 'tema.dart';

Widget logoGoogle([double u = 20]) => SvgPicture.string(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.2a5.3 5.3 0 0 1-2.3 3.5v2.9h3.7c2.2-2 3.4-5 3.4-8.5z"/><path fill="#34A853" d="M12 23.5c3.1 0 5.7-1 7.6-2.8l-3.7-2.9c-1 .7-2.3 1.1-3.9 1.1-3 0-5.500-2-6.400-4.700H1.800v3A11.500 11.500 0 0 0 12 23.500z"/><path fill="#FBBC05" d="M5.600 14.200a6.900 6.900 0 0 1 0-4.400v-3H1.800a11.500 11.500 0 0 0 0 10.400z"/><path fill="#EA4335" d="M12 5.100c1.700 0 3.200.6 4.400 1.700l3.300-3.300A11.500 11.500 0 0 0 1.800 6.800l3.800 3C6.500 7.100 9 5.100 12 5.100z"/></svg>',
      width: u, height: u, excludeFromSemantics: true);

Widget _tombol(String teks, VoidCallback? ketuk) => OutlinedButton(
      key: const Key('google'),
      onPressed: ketuk,
      style: OutlinedButton.styleFrom(minimumSize: const Size.fromHeight(50), foregroundColor: Warna.tinta, side: const BorderSide(color: Wg(0xFFDCE5DF)), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16))),
      child: Row(mainAxisSize: MainAxisSize.min, children: [logoGoogle(), const SizedBox(width: 10), Flexible(child: Text(teks, style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w600)))]),
    );

class LayarAkunGoogle extends StatefulWidget {
  const LayarAkunGoogle({super.key});

  @override
  State<LayarAkunGoogle> createState() => _LayarAkunGoogleState();
}

class _LayarAkunGoogleState extends State<LayarAkunGoogle> {
  late var _d = Data.dengar('google', Data.aktif!.id);
  bool sibuk = false;
  String galat = '';

  Future<void> _tautkan() async {
    setState(() {
      sibuk = true;
      galat = '';
    });
    try {
      await Google.tautkan(await Google.pilih());
      if (mounted) pesan(context, 'Akun Google sudah tertaut');
    } on BatalGoogle {
      // pengguna menutupnya sendiri
    } on GagalGoogle catch (e) {
      galat = e.pesan;
    } catch (e) {
      debugPrint('google: $e');
      galat = 'Belum berhasil dengan Google. Coba lagi.';
    }
    if (mounted) setState(() => sibuk = false);
  }

  Future<void> _lepas() async {
    if (!await tanya(context, 'Lepas akun Google?', 'Gmail ini tidak lagi tercatat untuk akun Anda. Kata sandi tetap berlaku.', 'Lepas')) return;
    try {
      await Google.lepas();
      if (mounted) pesan(context, 'Akun Google sudah dilepas');
    } catch (_) {
      if (mounted) pesan(context, 'Belum bisa dilepas. Periksa internet, lalu coba lagi.');
    }
  }

  @override
  Widget build(BuildContext context) => LayarData(
        judul: 'Akun Google',
        sub: () => 'Gmail yang tercatat untuk akun ini',
        kol: const [],
        isi: (context) => [
          StreamBuilder(
            stream: _d,
            builder: (context, s) {
              if (s.hasError) return Column(children: [const Perhatian('Akun Google belum bisa dimuat. Periksa internet.'), TextButton(onPressed: () => setState(() => _d = Data.dengar('google', Data.aktif!.id)), child: const Text('Coba lagi'))]);
              final email = '${s.data?['email'] ?? ''}', taut = email.isNotEmpty;
              return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                Kartu(anak: [
                  Row(children: [
                    logoGoogle(34),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Text(s.connectionState == ConnectionState.waiting ? 'Memeriksa…' : taut ? email : 'Belum tertaut', key: const Key('google-email'), style: const TextStyle(fontSize: 16.5, fontWeight: FontWeight.w700)),
                        Text(taut ? 'Tercatat untuk akun ini. Masuk tetap dengan kata sandi.' : 'Tidak wajib. Masuk tetap dengan kata sandi.', style: const TextStyle(fontSize: 13.5, height: 1.45, color: Warna.redup)),
                      ]),
                    ),
                  ]),
                ]),
                if (galat.isNotEmpty) Perhatian(galat),
                _tombol(sibuk ? 'Menunggu…' : taut ? 'Ganti akun Google' : 'Tautkan akun Google', sibuk ? null : _tautkan),
                if (taut) TextButton(key: const Key('google-lepas'), onPressed: sibuk ? null : _lepas, child: const Text('Lepas akun Google')),
                const SizedBox(height: 8),
                Petunjuk('Pondok hanya menyimpan nama dan email Google Anda, dan hanya Admin yang melihatnya.${Data.aktif!.wali ? ' Punya lebih dari satu ananda di pondok? Akun Google yang sama boleh ditautkan ke tiap akunnya.' : ''}'),
              ]);
            },
          ),
        ],
      );
}
