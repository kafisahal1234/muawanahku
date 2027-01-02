// Pilihan bahasa di Akun dan Pengaturan tamu (BAHASA di src/i18n.js, lembarnya di src/s_home.js).
import 'alat_layar.dart';
import 'bagian.dart';
import 'bahasa.dart' show Bahasa, pilihanBahasa;
import 'berkas.dart' show GagalMuat;
import 'material.dart';
import 'tema.dart';

const _ket = {'id': 'Tampilan aplikasi dalam Bahasa Indonesia', 'en': 'Menus and buttons in English', 'ar': 'القوائم والأزرار باللغة العربية'};

String namaBahasa() => pilihanBahasa.firstWhere((x) => x.$1 == Bahasa.kini.value).$2;

/// [tab] = tab yang dibuka lagi sesudah seluruh layar dibuat ulang.
Future<void> lembarBahasa(BuildContext context, String tab) {
  String? sibuk;
  return lembar<void>(context, 'Bahasa', (c, set) => [
        for (final (k, t) in pilihanBahasa)
          BarisDaftar(
            key: Key('bahasa-$k'),
            ikon: Icons.language,
            judul: t,
            ket: _ket[k],
            kanan: sibuk == k
                ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2.4))
                : Bahasa.kini.value == k
                    ? const Icon(Icons.check, color: Warna.selesai)
                    : null,
            ketuk: sibuk != null
                ? null
                : () async {
                    if (Bahasa.kini.value == k) return Navigator.pop(c);
                    set(() => sibuk = k);
                    try {
                      Tema.tabAwal = tab;
                      await Bahasa.atur(k); // seluruh layar dibuat ulang, lembar ini ikut tertutup
                    } catch (e) {
                      debugPrint('bahasa: $e');
                      Tema.tabAwal = 'Beranda';
                      if (!c.mounted) return;
                      set(() => sibuk = null);
                      Navigator.pop(c);
                      if (context.mounted) pesan(context, e is GagalMuat ? 'Bahasa ini perlu diunduh sekali. Periksa internet lalu coba lagi.' : 'Bahasa belum bisa diganti. Coba lagi.');
                    }
                  },
          ),
        const Catatan('Seperti pengaturan bahasa di HP: menu, tombol, judul, dan pesan aplikasi berganti bahasa. Isi data (nama, catatan, pengumuman, rapor, dan surat resmi) tetap Bahasa Indonesia.'),
      ]);
}
