# MuawanahQu

Aplikasi **Pondok Tahfidz Modern Kampung Qur'an Al Muawanah** (Metro, Lampung): tahfidz, halaqah, mutaba'ah, KBM, kesantrian, rapor, rekap, portal wali santri, Al-Qur'an, serta kitab dan fiqih.

Alamat: https://login.muawanahqu.com

| Berkas | Isi |
|---|---|
| [docs/PETA.md](docs/PETA.md) | **Mau mengubah apa, buka berkas mana**, termasuk website dan aplikasi HP |
| `CLAUDE.md` | Aturan yang berlaku, struktur kode, cara uji dan rilis. **Baca ini dulu.** |
| `docs/RIWAYAT.md` | Riwayat keputusan tiap versi (arsip, cari dengan `grep`) |
| `src/`, `build.py` | Kode aplikasi dan pembangunnya |
| `tools/` | Alat bantu: kitab, bank tanya jawab, notifikasi, uji |
| `test/` | Uji, dengan data contoh fiktif |
| `functions/`, `firestore.rules`, `storage.rules` | Fungsi server dan aturan keamanan |
| `android/`, `ios/` | Pembungkus aplikasi untuk toko aplikasi |

```bash
npm ci
python3 build.py     # hasil: dist/
```

Setiap perubahan yang masuk `main` diuji lalu diterbitkan otomatis ke Firebase Hosting dan GitHub Pages.

Repo ini publik. Jangan menaruh data santri, wali, atau ustadz asli, kata sandi, nomor HP, maupun kunci rahasia di sini.
