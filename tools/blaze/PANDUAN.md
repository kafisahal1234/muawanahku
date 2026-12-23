# Paket Blaze MuawanahQu — panduan singkat

Perkiraan biaya untuk ±200 akun: **Rp0 – ±Rp15 ribu per bulan** (sebagian besar masuk jatah gratis).

| Fitur | Di mana | Perkiraan biaya |
|---|---|---|
| Notifikasi tiap 5 menit + pesan/balasan komentar langsung | Cloud Functions `functions/` (GitHub Actions jadi cadangan otomatis) | Rp0 – ±Rp10 rb |
| Foto story/album/sorotan & video Beranda | Cloud Storage (`storage.rules`), cadangan otomatis ke cara lama bila gagal | Rp0 (≤ 5 GB, unduhan disimpan di HP) |
| Cadangan database harian 7 hari + pekanan 14 pekan | Firestore backups (`siapkan.sh` langkah 4) | ±Rp500 – 2 rb |
| Hapus otomatis story, catatan dilihat, pesan 60 hari, catatan notifikasi | TTL field `hapusPada` | Rp0 |
| App Check (reCAPTCHA Enterprise) + batas 100/30 pertanyaan AI per hari (staf/wali) | `src/cloud.js`, `src/ai.js` | Rp0 |
| Anggaran + email peringatan | Billing → Budgets | Rp0 |

## Urutan menyalakan (sekali saja)
1. **Firestore rules**: tempel isi terbaru `firestore.rules` di Firebase Console → Firestore → Rules → Publish (WAJIB sebelum rilis).
2. **Storage**: Firebase Console → Storage → Mulai (bila belum). Aturan Storage dipasang otomatis saat deploy fungsi.
3. **Cloud Shell**: jalankan `tools/blaze/siapkan.sh` (lihat baris pertama skrip). Catat lokasi fungsi yang dicetak.
4. **GitHub → Settings → Secrets and variables → Actions → Variables**: `BLAZE = ya`, `WILAYAH_FIRESTORE = <lokasi>`.
   Lalu Actions → "Deploy Cloud Functions & Storage (Blaze)" → Run workflow.
5. **App Check**: Firebase Console → App Check → Apps → hapus token debug lama (pernah tertulis di repo publik),
   pastikan kunci reCAPTCHA Enterprise (menu Fraud Defense) mengizinkan domain `login.muawanahqu.com` (dan alamat lama `muawanahku.santripay.com`); setelah AI dicoba berjalan, **Enforce** untuk
   Firebase AI Logic (dan Firestore/Storage bila metriknya sudah ±100% permintaan sah).
6. **Nyalakan sakelar**: di aplikasi (akun Admin) → Akun → Notifikasi → Pengaturan Admin → centang **Fitur paket Blaze**.
   Sebelum dicentang, aplikasi menyimpan foto seperti dulu (aman walau rules belum di-Publish).
7. **AI Logic** (opsional): Firebase Console → AI Logic → Settings → batas permintaan per pengguna.

8. **Pantauan biaya di aplikasi** (Data Master → Pantauan Aplikasi → Biaya): jalankan `tools/blaze/pantau.sh` sekali di Cloud Shell.
   Skrip itu memberi akun layanan izin membaca angka pemakaian (`roles/monitoring.viewer`) dan menyambungkan anggaran yang ada ke topik `anggaran-mq`.

## Rem darurat (opsional, mati bawaan)
Fungsi `remAnggaran` mematikan penagihan bila biaya melewati anggaran. Akibatnya Functions/Storage berhenti sampai
penagihan disambungkan lagi (Firestore tetap jalan di jatah gratis). Menyalakan: sambungkan anggaran ke topik Pub/Sub
`anggaran-mq`, beri akun layanan `firebase-adminsdk-fbsvc@…` peran **Billing Account Administrator** di akun penagihan,
isi variabel GitHub `REM_AKTIF = ya`, lalu jalankan deploy lagi.

## Memeriksa
- Fungsi berjalan: Firebase Console → Functions → `notifPutaran` → Logs. GitHub Actions "Notifikasi HP" akan berhenti sendiri
  ("Cloud Functions sedang aktif…") dan mengambil alih otomatis bila fungsi berhenti > 12 menit.
- Uji lokal: `cd test/aturan && npm test` (aturan database), `npm run test:storage`, `npm run test:fungsi` (mesin notifikasi).
