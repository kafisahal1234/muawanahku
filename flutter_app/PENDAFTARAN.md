# Mendaftarkan aplikasi HP di Firebase

Kode notifikasi saat aplikasi tertutup, masuk dengan Google, dan Asisten AI **sudah ditulis tetapi mati**. Selama `lib/pendaftaran.dart` kosong, tidak ada satu pun yang tampak di aplikasi. Kafi memilih "Tulis dulu, daftar nanti" (30 Des 2026). Jangan menyentuh Firebase sebelum Kafi berkata mulai.

## Bagian Kafi (sekali saja, ±15 menit)
Sebelum mulai, minta Claude menyiapkan **kunci tetap** (lihat bagian bawah). Claude akan memberi dua baris angka: SHA-1 dan SHA-256.

1. Buka [Firebase Console](https://console.firebase.google.com/project/muawanahku-15687/settings/general), bagian **Your apps**, tekan **Add app**, pilih **Android**.
2. Isi nama paket persis: `com.muawanahqu.app.asli`. Tambahkan SHA-1 dan SHA-256 dari Claude.
3. Unduh `google-services.json`, lalu lampirkan di obrolan.
4. Untuk iPhone: **Add app**, pilih **iOS**, bundle ID yang sama, unduh `GoogleService-Info.plist`, lampirkan.
5. Untuk Asisten AI: buka **App Check**, tab **Apps**, daftarkan aplikasi Android (Play Integrity, isi SHA-256) dan iPhone (App Attest).

Notifikasi iPhone juga butuh akun Apple Developer berbayar: kunci APNs (.p8) dari Apple diunggah di Firebase, **Cloud Messaging**. Kunci .p8 **jangan** dikirim lewat obrolan atau repo.

## Keadaan 30 Des 2026
- Android sudah didaftarkan Kafi dan `google-services.json` sudah dipasang. iPhone dan App Check belum.
- Rahasia `KUNCI_ANDROID` di GitHub ternyata kosong. Kunci baru sudah dibuat dengan izin Kafi dan diserahkan kepadanya; ia menempelnya sendiri di GitHub dan memasang SHA di Firebase, lalu mengirim ulang `google-services.json`.
- 22.08 WIB: **kunci tetap aktif.** Kedua rahasia GitHub benar dan APK di `flutter-uji` (`93034ca`) ditandatangani kunci itu; SHA-1 dan SHA-256-nya sudah dicocokkan.
- 21.55 WIB: berkas barunya sudah dipasang; SHA-1 di dalamnya sama dengan kunci tetap (SHA-256 tidak tertulis di berkas itu). Masuk dengan Google **siap tetapi sengaja belum dinyalakan** karena belum diminta: jalankan `uji/daftarkan.py` dengan `--google`.

## Bagian Claude
1. **Kunci tetap.** (Selesai 30 Des 2026.) Dulu APK uji ditandatangani kunci acak setiap build, jadi sidiknya berubah terus (Google login dan App Check menolak, dan APK baru harus dipasang ulang). Dengan izin Kafi, `flutter.yml` memakai rahasia `KUNCI_ANDROID` dan `KUNCI_ANDROID_SANDI` yang sudah dipakai `android.yml`, disalurkan sebagai `KUNCI_BERKAS`, `KUNCI_SANDI`, `KUNCI_NAMA`; `uji/siapkan.sh` menambah `signingConfigs` ke `android/app/build.gradle.kts`. Sidiknya dari `keytool -list -v`. Aplikasi yang nanti lewat Play Store ditandatangani ulang Google: SHA dari Play Console ikut ditambahkan.
2. `python3 uji/daftarkan.py google-services.json GoogleService-Info.plist` menulis `lib/pendaftaran.dart` dan `uji/pendaftaran.json` (keduanya masuk repo; isinya bukan rahasia). Tambah `--push-ios` sesudah kunci APNs dipasang, `--ai` sesudah App Check terdaftar, dan `--google` bila Kafi meminta masuk dengan Google dinyalakan. Berkas unduhannya sendiri tidak disimpan di repo.
3. **App Check.** Play Integrity menolak APK di luar Play Store secara bawaan. Selama belum di toko, setelan lanjutannya: PLAY_RECOGNIZED dan LICENSED dimatikan, minta integritas perangkat ([dokumentasi](https://firebase.google.com/docs/app-check/android/play-integrity-provider)). Emulator dan Appetize tidak akan lolos: Asisten AI dicoba di HP sungguhan.
4. **Pengirim notifikasi** (`tools/notif/mesin.mjs` di `main`, sekarang hanya `data` + `webpush`). Untuk alamat yang `perangkat`-nya berawalan `Aplikasi HP`, tambahkan supaya HP menggambarnya sendiri:
   ```js
   ...(String(t.perangkat || "").startsWith("Aplikasi HP") ? {
     notification: { title: e.judul, body: e.isi },
     android: { priority: "high", notification: { tag: e.kunci, icon: "ic_notif" } },
     apns: { headers: { "apns-collapse-id": String(e.kunci).slice(0, 64) }, payload: { aps: { sound: "default" } } },
   } : {})
   ```
   Alamat web **tidak** boleh ikut mendapat `notification`, karena akan muncul dua kali. Periksa juga bahwa `perangkat` ikut terbaca saat menyusun daftar alamat. Ini mengubah `main`, jadi lewat PR sendiri.
5. `firestore.rules` tidak perlu diubah: `mk_pushToken`, `mk_google*`, `mk_aiJatah`, dan `mk_umpanAI` sudah dipakai web.
6. Uji: `flutter test test/daftar_test.dart test/ai_test.dart`, uji penuh, lalu coba di HP sungguhan: notifikasi saat aplikasi tertutup, tautkan Google, satu pertanyaan ke Asisten AI.

## Yang belum pernah diuji
Ketiganya baru diuji dengan server tiruan. Kiriman notifikasi, layar pilih akun Google, dan jawaban Gemini yang sebenarnya baru bisa dicoba sesudah pendaftaran.
