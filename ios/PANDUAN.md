# MuawanahQu di App Store

Aplikasi iPhone & iPad `com.muawanahqu.app`: isinya login.muawanahqu.com, ditambah adzan yang berbunyi saat aplikasi ditutup. Isi web ikut rilis biasa tanpa pembaruan App Store.

## Yang disiapkan pemilik (sekali saja)
1. **Apple Developer Program** (99 USD per tahun): https://developer.apple.com/programs/. Perorangan memakai nama pribadi di App Store; atas nama yayasan/pondok perlu badan hukum dan nomor D-U-N-S. Lembaga pendidikan dan nirlaba bisa bertanya ke Apple tentang keringanan biaya.
2. App Store Connect → Apps → **+** → New App: iOS, nama `MuawanahQu`, bahasa Indonesia, bundle ID `com.muawanahqu.app`, SKU `muawanahqu`. Bundle ID didaftarkan dulu di Certificates, Identifiers & Profiles → Identifiers.
3. App Store Connect → Users and Access → Integrations → **App Store Connect API** → Team Keys → buat kunci dengan akses **Admin**. Berkas `.p8` hanya bisa diunduh sekali.
4. GitHub → Settings → Secrets and variables → Actions, isi empat rahasia (jangan pernah ditaruh di repo atau dikirim lewat chat):
   `APPLE_KUNCI_P8` (isi berkas .p8), `APPLE_KUNCI_ID`, `APPLE_PENERBIT_ID` (Issuer ID), `APPLE_TIM_ID` (Team ID).

Setelah itu alur **Aplikasi iPhone** → Run workflow mengirim aplikasinya ke App Store Connect (TestFlight dulu, lalu diajukan untuk diperiksa).

## Isian di App Store Connect
- Kebijakan privasi: https://login.muawanahqu.com/privasi.html
- Kategori: Education. Tidak ada iklan dan tidak ada pembelian.
- App Privacy: samakan dengan `MuawanahQu/PrivacyInfo.xcprivacy` (tanpa pelacakan). Catatan pemakaian (v9.48: waktu dan lama dibuka, menu, jumlah pertanyaan AI) = Product Interaction, terhubung ke pengguna, untuk fungsi aplikasi dan Analytics.
- Akun peninjau: dibuat Admin di aplikasi, username dan sandinya hanya ditulis di App Review Information.
- Catatan untuk peninjau: aplikasi internal pondok dengan bagian umum tanpa akun; adzan = notifikasi terjadwal; komentar bisa dilaporkan dan akun bisa disembunyikan.
- Usia: jawab "ya" untuk konten buatan pengguna (komentar dan story).

## Setelah punya Team ID
`aset_toko/.well-known/apple-app-site-association` berisi `{"webcredentials":{"apps":["<TEAMID>.com.muawanahqu.app"]}}` supaya masuk dengan Face ID berjalan di dalam aplikasi.

## Belum ada
Notifikasi pondok (izin, setoran, pengumuman) di dalam aplikasi iPhone perlu kunci APNs dari akun Apple Developer, jadi dikerjakan setelah akunnya ada. Adzan tidak memerlukannya.

## Uji
`node test/sholat_ios.mjs` dan `bash tools/ios/uji.sh iphone` atau `ipad` (Mac), atau otomatis di GitHub pada setiap PR yang mengubah folder ini.
