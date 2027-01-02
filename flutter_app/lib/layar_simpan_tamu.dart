// Tamu masuk dengan akun Google supaya nama dan kemajuannya tersimpan (src/tamu_id.js). Selalu pilihan, tidak pernah wajib.
import 'alat_layar.dart';
import 'bagian.dart';
import 'google_masuk.dart' show BatalGoogle;
import 'hp.dart';
import 'layar_google.dart' show logoGoogle;
import 'material.dart';
import 'tamu_simpan.dart';
import 'tema.dart';

const _p = TextStyle(fontSize: 15, height: 1.5);

/// true bila sudah tersimpan.
Future<bool> lembarSimpanTamu(BuildContext context) async {
  var sibuk = false, galat = '';
  final kabar = await lembar<String>(context, 'Masuk dengan Google', (c, set) => [
        const Text('Penanda, catatan, dan kemajuan belajar Anda tetap ada saat ganti HP. Untuk anak, minta bantuan orang tua.', style: _p),
        const SizedBox(height: 10),
        const Catatan('Nama dan email Anda tercatat di Daftar Tamu, yang hanya dilihat pengelola aplikasi.'),
        if (galat.isNotEmpty) Semantics(liveRegion: true, child: Padding(padding: const EdgeInsets.only(bottom: 10), child: Text(galat, style: const TextStyle(fontSize: 14, height: 1.4, color: Warna.merah)))),
        OutlinedButton(
          key: const Key('simpan-google'),
          style: OutlinedButton.styleFrom(minimumSize: const Size.fromHeight(50), foregroundColor: Warna.tinta, shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16))),
          onPressed: sibuk
              ? null
              : () async {
                  set(() {
                    sibuk = true;
                    galat = '';
                  });
                  try {
                    final k = await SimpanTamu.masuk();
                    if (c.mounted) Navigator.pop(c, k);
                  } on BatalGoogle {
                    if (c.mounted) set(() => sibuk = false);
                  } on GagalSimpanTamu catch (e) {
                    if (c.mounted) {
                      set(() {
                        sibuk = false;
                        galat = e.pesan;
                      });
                    }
                  }
                },
          child: Row(mainAxisSize: MainAxisSize.min, children: [
            logoGoogle(),
            const SizedBox(width: 10),
            Flexible(child: Text(sibuk ? 'Menyimpan…' : 'Pakai akun Google', style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w600))),
          ]),
        ),
      ]);
  if (kabar != null && context.mounted) pesan(context, kabar);
  return kabar != null;
}

/// true bila datanya sudah dihapus dari server.
Future<bool> hapusDataTamu(BuildContext context) async {
  final taut = SimpanTamu.tertaut;
  if (!await tanya(
    context,
    'Hapus data Anda?',
    taut
        ? 'Akun tamu Anda beserta nama dan simpanannya dihapus dari server. Catatan di HP ini tetap ada. Untuk memastikan, pilih sekali lagi akun Google ${SimpanTamu.email}.'
        : 'Nama Anda di server dihapus. Catatan di HP ini tetap ada.',
    'Hapus',
  )) {
    return false;
  }
  try {
    await SimpanTamu.hapusSemua();
    if (context.mounted) pesan(context, 'Data Anda sudah dihapus');
    return true;
  } on BatalGoogle {
    return false;
  } on GagalSimpanTamu catch (e) {
    if (context.mounted) pesan(context, e.pesan);
    return false;
  }
}

/// Ajakan kecil di Beranda tamu (AjakSimpan di web; tetap ada menurut pemilik 31 Des 2026). Ditutup = diam 30 hari.
class AjakSimpanTamu extends StatefulWidget {
  const AjakSimpanTamu({super.key});

  @override
  State<AjakSimpanTamu> createState() => _AjakSimpanTamuState();
}

class _AjakSimpanTamuState extends State<AjakSimpanTamu> {
  static const _k = 'mq:tamu-tutup';

  @override
  Widget build(BuildContext context) => ValueListenableBuilder(
        valueListenable: SimpanTamu.berubah,
        builder: (context, _, __) {
          final kini = DateTime.now().millisecondsSinceEpoch;
          if (!SimpanTamu.ada || SimpanTamu.tertaut || (int.tryParse(Hp.teks(_k) ?? '') ?? 0) > kini - 30 * 864e5) return const SizedBox.shrink();
          return ColoredBox(
            color: WarnaTamu.muda,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
              child: Material(
                key: const Key('ajak-simpan'),
                color: WarnaTamu.kartu,
                borderRadius: BorderRadius.circular(20),
                child: Stack(children: [
                  Padding(
                    padding: const EdgeInsets.fromLTRB(14, 14, 14, 14),
                    child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Container(width: 44, height: 44, alignment: Alignment.center, decoration: BoxDecoration(color: WarnaTamu.dasar, borderRadius: BorderRadius.circular(13)), child: logoGoogle(23)),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                          Padding(padding: const EdgeInsets.only(right: 28), child: Text('Masuk dengan Google', style: TextStyle(fontSize: 15.5, height: 1.3, letterSpacing: 0, fontWeight: FontWeight.w700, color: WarnaTamu.tinta))),
                          const SizedBox(height: 1),
                          Text('Kemajuan Anda tetap ada saat ganti HP', style: TextStyle(fontSize: 13, height: 1.4, letterSpacing: 0, color: WarnaTamu.redup)),
                          const SizedBox(height: 10),
                          FilledButton(
                            key: const Key('ajak-simpan-masuk'),
                            style: FilledButton.styleFrom(minimumSize: const Size(0, 44), tapTargetSize: MaterialTapTargetSize.shrinkWrap, padding: const EdgeInsets.symmetric(horizontal: 22), backgroundColor: WarnaTamu.tombol, foregroundColor: Colors.white, shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14))),
                            onPressed: () => lembarSimpanTamu(context),
                            child: const Text('Masuk', style: TextStyle(fontSize: 15, fontWeight: FontWeight.w700)),
                          ),
                        ]),
                      ),
                    ]),
                  ),
                  Positioned(
                    top: 0,
                    right: 0,
                    child: IconButton(
                      key: const Key('ajak-simpan-tutup'),
                      tooltip: 'Tutup',
                      icon: Icon(Icons.close, size: 18, color: WarnaTamu.redup),
                      onPressed: () async {
                        await Hp.tulis(_k, '$kini');
                        if (mounted) setState(() {});
                      },
                    ),
                  ),
                ]),
              ),
            ),
          );
        },
      );
}
