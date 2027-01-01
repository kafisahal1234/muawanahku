# Peta: mau mengubah apa, buka berkas mana

| Bagian | Alamat | Tempat kode |
|---|---|---|
| Website pondok | https://muawanahqu.com | repo lain: https://github.com/kafisahal1234/muawanahqu-web (petunjuk di README-nya) |
| Aplikasi web | https://login.muawanahqu.com | repo ini, `src/` |
| Formulir pendaftaran SMP dan SMA | daftarsmp-muawanahqu.web.app, daftarsma-muawanahqu.web.app | repo ini, `src/daftar/` dan `src/psb_data.js` |
| Server, notifikasi, aturan database | | repo ini, `functions/`, `tools/notif/`, `firestore.rules`, `storage.rules` |
| Aplikasi HP (Flutter) | rilis `flutter-uji` | repo ini, cabang `claude/android-asli`, `flutter_app/` |

`android/` dan `ios/` hanya pembungkus aplikasi web untuk toko aplikasi, bukan aplikasi Flutter.

## Aplikasi web dan formulir

| Yang diubah | Berkas |
|---|---|
| Tahun ajaran, gelombang, biaya pendaftaran, rekening, WhatsApp, tautan formulir | `PSB` di [src/psb_data.js](../src/psb_data.js) |
| Pertanyaan di formulir | `BAGIAN` di [src/psb_data.js](../src/psb_data.js) |
| Doa di poster milad | `DOA_MILAD` di [src/poster.js](../src/poster.js) |
| Tab bawah tiap peran | [src/tab_peran.js](../src/tab_peran.js) |
| Menu tamu | [src/publik.js](../src/publik.js) |
| Tampilan | bagian akhir [src/polish.css](../src/polish.css) |
| "Yang baru" | [src/yangbaru.js](../src/yangbaru.js) |
| Hak akses data | [firestore.rules](../firestore.rules), lalu tempel dan Publish di Firebase Console |

Letak kode lainnya: `CLAUDE.md` bagian 4.

## Harus diubah di lebih dari satu tempat

| Yang diubah | Semua tempatnya |
|---|---|
| Gelombang pendaftaran, tautan formulir | `src/psb_data.js`, `flutter_app/lib/poster_tamu.dart`, dan `src/build.py` di repo website |
| Nomor WhatsApp | `src/psb_data.js`, lalu `src/build.py` dan `src/kerangka.html` di repo website |
| Doa di poster milad | `src/poster.js` dan `flutter_app/lib/kabar.dart` |
