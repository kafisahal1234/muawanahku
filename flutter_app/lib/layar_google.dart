// Tampilan masuk dengan Google: tombol dan lembarnya di layar masuk, dan layar "Akun Google" di menu Akun (src/google_akun.js).
import 'package:flutter_svg/flutter_svg.dart';

import 'alat_layar.dart';
import 'bagian.dart';
import 'data.dart';
import 'gaya.dart';
import 'google_masuk.dart';
import 'material.dart';
import 'tamu_simpan.dart' show GagalSimpanTamu, SimpanTamu;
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

/// Tombol "Masuk dengan Google" beserta pilihan akunnya. [masuk] dipanggil sesudah server menulis sesinya.
class MasukGoogle extends StatefulWidget {
  const MasukGoogle({super.key, required this.masuk, required this.galat, this.mati = false, this.tamu});
  final Future<void> Function() masuk;
  final ValueChanged<String> galat;
  final bool mati;

  /// Kembali ke tampilan tamu, bila akun Google-nya bukan akun pondok dan orangnya memilih lanjut sebagai tamu.
  final VoidCallback? tamu;

  @override
  State<MasukGoogle> createState() => _MasukGoogleState();
}

class _MasukGoogleState extends State<MasukGoogle> {
  bool sibuk = false;

  Future<void> _mulai() async {
    widget.galat('');
    setState(() => sibuk = true);
    AkunGoogle? g;
    try {
      g = await Google.pilih();
      final pilihan = await Google.masuk(g);
      if (pilihan != null) {
        if (!mounted) return;
        final id = await lembar<String>(context, 'Pilih akun', (c, _) => [
              Text('${g!.email} tertaut ke beberapa akun pondok.', style: const TextStyle(fontSize: 15, height: 1.5)),
              const SizedBox(height: 10),
              for (final x in pilihan) BarisDaftar(key: Key('pilih-${x.pemilik}'), ikon: Icons.person_outline, judul: x.nama, ketuk: () => Navigator.pop(c, x.pemilik)),
            ]);
        if (id == null) return;
        await Google.masuk(g, pemilik: id);
      }
      await widget.masuk();
    } on BatalGoogle {
      // pengguna menutupnya sendiri
    } on GagalGoogle catch (e) {
      if (!mounted) return;
      e.kode == 'asing' && g != null ? await _belumTertaut(g) : widget.galat(e.pesan);
    } catch (e) {
      debugPrint('google: $e');
      if (mounted) widget.galat('Belum berhasil dengan Google. Coba lagi, atau masuk dengan kata sandi.');
    } finally {
      if (mounted) setState(() => sibuk = false);
    }
  }

  Future<void> _belumTertaut(AkunGoogle g) => lembar<void>(context, 'Akun Google belum tertaut', (c, _) => [
        Text('${g.email} belum tertaut ke akun pondok mana pun.', style: const TextStyle(fontSize: 15, height: 1.5)),
        const SizedBox(height: 10),
        const Catatan('Masuk sekali dengan username dan kata sandi dari pondok. Setelah itu cukup dengan Google.'),
        TombolUtama(key: const Key('google-nanti'), teks: 'Masuk dengan akun pondok', ketuk: () async {
          Google.tunda = g;
          Navigator.pop(c);
          if (mounted) setState(() {});
        }),
        if (widget.tamu != null) ...[
          const SizedBox(height: 14),
          OutlinedButton(
            key: const Key('google-tamu'),
            onPressed: () {
              Navigator.pop(c);
              _sebagaiTamu();
            },
            style: OutlinedButton.styleFrom(minimumSize: const Size.fromHeight(50), foregroundColor: Warna.tinta, shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16))),
            child: const Text('Lanjut sebagai tamu', style: TextStyle(fontSize: 15.5, fontWeight: FontWeight.w600)),
          ),
          const SizedBox(height: 8),
          const Catatan('Nama dan email Google Anda tercatat di Daftar Tamu, yang hanya dilihat Admin pondok.'),
        ],
      ]);

  Future<void> _sebagaiTamu() async {
    setState(() => sibuk = true);
    try {
      await SimpanTamu.masuk(bukti: await Google.bukti(terakhir: true));
      if (!mounted) return;
      pesan(context, 'Masuk sebagai tamu');
      widget.tamu!();
    } on BatalGoogle {
      // pengguna menutupnya sendiri
    } on GagalGoogle catch (e) {
      if (mounted) widget.galat(e.pesan);
    } on GagalSimpanTamu catch (e) {
      if (mounted) widget.galat(e.pesan);
    } finally {
      if (mounted) setState(() => sibuk = false);
    }
  }

  @override
  Widget build(BuildContext context) => !Google.ada
      ? const SizedBox.shrink()
      : Padding(
          padding: const EdgeInsets.only(top: 10),
          child: Column(children: [
            _tombol(sibuk ? 'Memeriksa…' : 'Masuk dengan Google', sibuk || widget.mati ? null : _mulai),
            if (Google.tunda case final g?) Padding(padding: const EdgeInsets.only(top: 8), child: Text('${g.email} akan ditautkan setelah Anda masuk.', textAlign: TextAlign.center, style: const TextStyle(fontSize: 13, color: Warna.redup))),
          ]),
        );
}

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
    if (!await tanya(context, 'Lepas akun Google?', 'Masuk dengan Google tidak bisa dipakai lagi sampai ditautkan kembali.', 'Lepas')) return;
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
        sub: () => 'Masuk tanpa mengetik kata sandi',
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
                        Text(taut ? 'Lain kali, ketuk "Masuk dengan Google" di halaman masuk.' : 'Tautkan sekali, lalu masuk tanpa mengetik kata sandi.', style: const TextStyle(fontSize: 13.5, height: 1.45, color: Warna.redup)),
                      ]),
                    ),
                  ]),
                ]),
                if (galat.isNotEmpty) Perhatian(galat),
                _tombol(sibuk ? 'Menunggu…' : taut ? 'Ganti akun Google' : 'Tautkan akun Google', sibuk ? null : _tautkan),
                if (taut) TextButton(key: const Key('google-lepas'), onPressed: sibuk ? null : _lepas, child: const Text('Lepas akun Google')),
                const SizedBox(height: 8),
                Petunjuk('Username dan kata sandi dari pondok tetap bisa dipakai. Pondok hanya menyimpan nama dan email Google Anda, dan hanya Admin yang melihatnya. ${Data.aktif!.wali ? 'Punya lebih dari satu ananda di pondok? Akun Google yang sama boleh ditautkan ke tiap akunnya.' : 'Bila Admin mengganti kata sandi Anda, tautkan lagi setelah masuk dengan sandi baru.'}'),
              ]);
            },
          ),
        ],
      );
}
