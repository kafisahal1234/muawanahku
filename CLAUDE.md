# MuawanahQu — panduan kerja untuk Claude

Aplikasi internal **Pondok Tahfidz Modern Kampung Qur'an Al Muawanah** (Metro, Lampung). Pemilik & pengambil keputusan: **Ust. M. Kafi Sahal Muhtar, S.Pd** (Wadir Kurikulum, "Tim IT Pondok"). Selalu jawab dalam **Bahasa Indonesia**, singkat dan jelas; pengguna bukan programmer.

- Produksi: https://muawanahku.santripay.com (GitHub Pages, `CNAME`). Rencana pindah ke `login.muawanahqu.com` akhir Des 2026 — jangan ubah domain sebelum diminta.
- Database: Firebase Firestore proyek `muawanahku-15687` (koleksi berawalan `mk_`). Kunci localStorage `muawanahku_demo_v1` sengaja tidak diganti.
- Aplikasi **internal**: tidak ada pendaftaran; semua akun dibuat Admin.

## Build, uji, rilis

```bash
npm ci                      # sekali
python3 build.py            # hasil: dist/index.html + dist/vendor/*
# uji (Playwright + Chromium; data CONTOH fiktif dari test/contoh/seed.json)
PYTHONPATH=test/pwseed python3 test/flow.py           # alur utama, akhirnya harus "ERR []"
PYTHONPATH=test/pwseed python3 test/sweep.py          # semua layar semua akun guru × 4 lebar
PYTHONPATH=test/pwseed python3 test/rekap_layar.py    # tangkapan layar rekap  → test/out/rekap/
PYTHONPATH=test/pwseed python3 test/wali_layar.py     # tangkapan layar wali   → test/out/wali/
PYTHONPATH=test/pwseed python3 test/laporan_ziyadah.py
PYTHONPATH=test/pwseed python3 test/puasa_sunnah.py     # butir puasa hanya Senin & Kamis
PYTHONPATH=test/pwseed python3 test/rapor_layar.py      # rapor: gambar + PDF + Word → test/out/rapor/
PYTHONPATH=test/pwseed python3 test/pantauan_layar.py   # Pantauan Santri: Mudir umum vs Mudir Pondok 21
PYTHONPATH=test/pwseed python3 test/cari_layar.py       # menu Cari: daftar santri + rincian (kartu hafalan, peringkat) → test/out/cari/
PYTHONPATH=test/pwseed python3 test/modul_mudir.py      # menu Mudir: isi Tahfidz/Kurikulum/Kesantrian + halaman gabungan → test/out/modul/
PYTHONPATH=test/pwseed python3 test/profil_layar.py     # menu Tim + profil layar penuh ustadz & santri → test/out/profil/
PYTHONPATH=test/pwseed python3 test/yayasan_layar.py    # akun Yayasan + tab bawah per peran → test/out/yayasan/
PYTHONPATH=test/pwseed python3 test/laporan_layar.py    # Laporan Berkala per peran (guru, Wadir, Mudir, wali) → test/out/laporan/
PYTHONPATH=test/pwseed python3 test/ai_alat.py          # alat database Asisten AI + batas hak akses (AI tiruan)
cd test/aturan && npm install && npm test             # uji firestore.rules di emulator (harus "gagal 0")
```

- Akun uji lokal: guru `<username>` / `<username>-uji` (mis. `syamsul` / `syamsul-uji`), admin `admin123` / `contoh123`, wali lewat "Lihat semua akun demo" di layar masuk.
- **Rilis** = push ke `main` → GitHub Actions "Deploy ke GitHub Pages" (`.github/workflows/deploy.yml`). Cek dengan `gh run list --limit 2`.
- Setiap rilis: naikkan `VERSI` di `src/s_system.js` (format pendek `v3.0`, `v3.1`, …) dan perbarui `TGL_PEMBARUAN` bila ada.
- Bila `firestore.rules` berubah, **ingatkan pengguna** untuk menempel isi terbaru di Firebase Console → Firestore Database → Rules → **Publish** (tidak otomatis ikut deploy).
- Lihat hasil secara visual (tangkapan layar) sebelum melapor; pengguna sangat memperhatikan tampilan.

## Struktur kode

Preact + htm, dibundel esbuild; CSS = `theme.css + skin.css + dark.css + dark_manual.css + polish.css` (perubahan tampilan baru → `polish.css`, sertakan versi gelap `html[data-tema=gelap]`). Font Inter (rapor tetap Montserrat).

| File | Isi |
|---|---|
| `src/main.js` | rute layar (`SCREENS`), tab bawah, sesi |
| `src/logic.js` | aturan inti: hafalan, kalender & hari aktif, rekap, kode akses, pondok 21/29 (`kelompokPondok`, `pondokStaff`) |
| `src/store.js`, `src/cloud.js` | data (`S.data.<koleksi>`, `put/del/get/all`), Firestore, sesi `mk_sesi` |
| `src/data.js` | data master (asrama, halaqah, kelas, mapel, jadwal). **Tanpa** data santri/guru asli (semua di database) |
| `src/s_*.js` | layar per modul (tahfidz, asrama, mapel, kurikulum, kesantrian, wadir, admin, rapor, wali, dll.) |
| `src/s_rekapmodul.js` | semua rekap modul — komponen `Panel` (satu aspek = satu kartu) |
| `src/s_rekap.js` | `usePeriode` (pemilih periode: Bulanan / Tengah semester / Semester) |
| `src/evaluasi.js` | **satu sumber angka evaluasi**: `evTahfidz`, `evAsrama`, `evKesantrian`, `evMapel`, `evKinerja`, `evAnanda` + `denganLalu` (banding periode lalu) — dipakai Laporan, Rekap, dan AI |
| `src/laporan.js`, `src/s_laporan.js` | Laporan Berkala (jadwal terbit, isi per peran, layar daftar/baca, PDF) + komponen `Evaluasi` / `EvaluasiTunda` |
| `src/ai_alat.js` | alat database Asisten AI (function calling Gemini) + hak baca |
| `src/s_wali.js` | tampilan akun wali (bahasa orang tua) |
| `src/s_wa.js` | WhatsApp: kontak ustadz untuk wali (`TUPOKSI`), pesan ke wali |
| `src/biodata.js` | kamus kolom biodata + pembaca impor (tabel/teks berlabel) |
| `src/pdf.js`, `src/word.js` | PDF (jsPDF) & Word (docx) — rapor, laporan |
| `firestore.rules` | aturan keamanan (sesi wajib; wali hanya data anaknya) |

## Keputusan yang sudah tetap (jangan diubah tanpa diminta)

**Akun & keamanan**
- Login guru: username + sandi (hash `sha256("u:p")`). Reset Admin = nama panggilan + `123`.
- Kode akses wali = nama panggilan + tanggal lahir `DDMMYY`, huruf kecil (mis. `fulan010112`). Contoh di aplikasi harus **nama fiktif**.
- Form santri di Admin hanya: nama lengkap, panggilan, NIS, tanggal lahir, No. WA wali, kelas/asrama/halaqah. Data ini **terkunci** untuk wali (juga di rules). Biodata lain diisi wali sendiri.
- Jangan pernah menaruh data santri/guru asli, sandi, atau nomor HP pribadi di kode/repo (repo **publik**). Uji memakai `test/contoh/seed.json` (fiktif).
- Jangan menulis ke Firebase produksi saat menguji.

**Peran**: Admin (data master saja, tanpa rekap), Mudir (umum = semua pondok; atau khusus satu pondok lewat field `mudirPondok`, mis. Mudir Pondok 21 — hanya rekap/santri pondoknya; `L.mudirPondok(st)`, penanda tangan rapor/surat per pondok `L.mudirUntuk(p)`; menu **Pantauan Santri** `src/s_pantauan.js`, lalu menu Tahfidz/Kurikulum/Kesantrian terpisah; di dalamnya versi Mudir (`ro`) = daftar **Evaluasi** `MenuEvaluasi` (4 baris: nama + keterangan isi + angka), rekap yang mirip digabung bertab lewat `src/s_gabung.js`. Satu pintu "Rekap Modul" sudah dicoba dan DITOLAK pengguna), Wadir Tahfidz/Kurikulum/Kesantrian (Kesantrian per pondok 21/29), Wali Asrama (=musyrif), Guru Halaqah, Guru Mapel, Wali santri. Satu akun bisa banyak peran.

**Pondok**: Pondok 29 = kelas 7–8 (asrama a1–a6), Pondok 21 = kelas 9A–9B (a7–a11). Tampilan dikelompokkan per pondok (29 dulu).

**Tahfidz**: 15 baris = 1 halaman, 20 halaman = 1 juz; target 2 juz/semester. Urutan: Juz 30, 29, lalu 1, 2, … Santri Iqro' → Tahsin; ujian kenaikan jilid hanya Wadir Tahfidz (Lulus / Belum lulus).

**Libur & jadwal khusus** (Kalender → Tambah libur): jenis **Sebagian** (`jenis: "atur"`: rentang tanggal + hari tertentu (`hari` = angka getDay, kosong = semua) + sesi halaqah libur (`halaqah`), jam KBM libur (`jam`), `mutabaah` (+ceklis musyrif)), **KBM saja**, **Semua libur**. Diterapkan global lewat `L.liburPada`/`liburSebagian` → `sesiHari`, `jadwalHari`, `hariAktif` (absen, rekap, laporan, notifikasi ikut). Info libur hari ini/besok tampil di Beranda; simpan libur → notifikasi "Pemberitahuan: …" ke semua HP (+ pengingat "Besok: …" 19.00).

**Jadwal**: KBM Senin–Jumat; halaqah Senin–Sabtu (Sabtu hanya Shubuh, manzil); mutaba'ah libur Sabtu & Ahad; butir "Puasa sunnah" hanya muncul & dinilai Senin (Puasa sunnah Senin) dan Kamis (Puasa sunnah Kamis) — `L.ibadahHari(tgl)`. Pakai "Ahad", bukan "Minggu".

**Rekap**: hanya **Bulanan, Tengah semester, Semester**. Paling atas tiap rekap = blok **Evaluasi** (angka + naik/turun dibanding periode lalu → Kesimpulan → Perlu tindak lanjut → Kabar baik → Rincian lengkap), lalu "Rincian per aspek" (kartu `Panel`). Satu halaman per rekap, tiap aspek kartu sendiri (angka besar + daftar berperingkat + bar), kehadiran **selalu persen**, **tanpa link** ke halaman lain, sederhana per peran. Data kosong = "Belum ada data".

**Laporan Berkala** (`laporan.js`): terbit otomatis, dihitung di perangkat dari data terbaru (tanpa server): **Pekanan Sabtu 10.00**, **Bulanan tgl 29 10.00** (Feb: tgl terakhir), Mid, Semester, Tahunan (tanggal dari setelan Kalender). Semua akun kecuali Admin-saja; isi per peran: guru halaqah (halaqahnya), wali asrama (mutaba'ah + izin/pelanggaran asramanya), guru mapel (kelasnya), Wadir (bidangnya + kinerja guru bidangnya), Mudir (per pondok: tahfidz, KBM, mutaba'ah, kesantrian, kinerja ustadz), Yayasan (Pondok 29 vs 21 tanpa nama), wali santri (perkembangan ananda, bahasa orang tua). Kartu "sudah terbit" di Beranda + menu Laporan. Tampilan laporan = **blok per bidang** (dikelompokkan Tahfidz, Mutaba'ah asrama, Kesantrian, Kurikulum & mapel, Kinerja ustadz) berisi 2 angka utama + jumlah tindak lanjut/kabar baik; ketuk blok → layar `laporanBagian` bertab (Ringkasan · Tindak lanjut · Kabar baik · Rincian) dengan Sebelumnya/Berikutnya. **Unduh PDF per bagian** (lengkap dengan tabel rincian per santri) atau gabungan semua bagian (ringkas). Satu bagian saja (wali) langsung tampil utuh. "Tidak setor" = hari halaqah Senin–Jumat santri hadir tapi tanpa ziyadah/murojaah; target ziyadah dibagi rata sesuai hari aktif berjalan.

**Asisten AI** (`ai_alat.js`): model berurutan `gemini-3.6-flash` → `gemini-3.5-flash-lite` → `gemini-3.8-flash` → `gemini-2.5-flash` dengan pikir **MINIMAL** (cepat); di mode Gemini konteks akun **ringkas** (`konteksAkun(true)`) karena rincian diambil lewat alat. Selain konteks akun, Gemini memakai **alat** (function calling) untuk membaca database sendiri: cari_santri, rincian_santri, evaluasi, riwayat_setoran, absensi, data_guru, jadwal, nilai, izin_pelanggaran, laporan_berkala, ulang_tahun, **cari_data** (pencarian bebas santri: saringan apa saja + urut + kolom biodata), peringkat, biodata_santri, mutabaah_harian, tahsin, ringkasan_pondok, struktur_pondok, kalender, pengumuman, izin_ustadz, ceklis_musyrif, riwayat_perubahan (pimpinan), pengetahuan_pondok (periode apa pun). **Wali** hanya: rincian/evaluasi/setoran/absensi/nilai/izin/laporan/biodata/mutaba'ah/tahsin ananda sendiri + jadwal kelas ananda, kalender, pengumuman, pengetahuan umum (alat lain mengembalikan galat untuk wali). **Pengetahuan AI** (`src/s_pengetahuan.js`, layar `pengetahuanAI`, tombol buku di kepala Asisten, khusus pimpinan/Admin): teks pengetahuan pondok di `kalender/setelan.pengetahuan` {umum (semua akun), staf (tidak untuk wali)} + daftar **umpan balik 👍/👎** jawaban AI (`mk_umpanAI`; semua akun boleh kirim, hanya staf membaca). Hak baca (keputusan pengguna): semua ustadz boleh data santri mana pun lintas modul; **kinerja guru lain & rincian BAP hanya pimpinan** (Wadir, Mudir, Yayasan, Admin; wali asrama boleh BAP santri asramanya); wali santri hanya ananda. Bila server menolak alat, otomatis diulang tanpa alat.

**Notifikasi HP** (v5.5): FCM web push. App (`src/notif.js`): Akun → Notifikasi (aktifkan, daftar jenis yang diterima — **tanpa pilihan, semua notifikasi dikirim**, coba notifikasi), ajakan di Beranda, alamat HP di `mk_pushToken` (rules: hanya untuk akun sendiri, tidak bisa dibaca app; **satu HP bisa terdaftar untuk beberapa akun seperti IG** (doc id = sha(token)_uid; keluar/ganti akun TIDAK melepas; akun yang masuk otomatis didaftarkan selama izin HP ada — `otomatisPush`; lepas per akun / matikan semua di layar Notifikasi; pengirim mengirim sekali per HP dan menambahkan nama akun di judul bila HP memegang >1 akun). **Rincian notifikasi** (v5.16, `src/notif_rinci.js`, layar `notifRinci`): ketuk notifikasi HP (atau tombol "Lihat rincian") / baris di lonceng → layar rincian yang dihitung di perangkat dari kunci notifikasi (milad: kelas, pondok, asrama, wali asrama, halaqah, tanggal lahir, milad ke-, hafalan; izin, BAP (rincian hanya pimpinan/wali asrama/wali sendiri), halaqah, KBM, tasmi', pengumuman, libur, kabar harian) + tombol ke layar terkait; tombol "Isi sekarang" di notifikasi pengingat langsung ke layar isian. SW mengirim `#notif=` / pesan `{rinci}`. Manifest: shortcuts (tekan lama ikon: Notifikasi, Asisten AI, Cari santri, Laporan), `launch_handler`. **Kotak notifikasi** (riwayat 60 terbaru per akun) di `mk_kotak/<staffId | w_santriId>` ditulis server, dibuka dari lonceng Beranda (`kotakNotif`), lencana angka di lonceng & ikon aplikasi (`setAppBadge`); notifikasi Android memakai ikon kecil monokrom `badge-96.png`, tombol aksi, getar; Milad: santri pada harinya, ustadz/guru/admin 5 hari sebelum + pada harinya, ke semua akun (tanggal lahir staf dari `mk_profil.tglLahir`). Kunci Web Push (VAPID, publik) diisi Admin di layar Notifikasi → `kalender/setelan.vapid`. Pengirim: `.github/workflows/notif.yml` = satu tugas ±5,5 jam (`tools/notif/putaran.mjs`) yang memeriksa **tepat tiap 5 menit, 24 jam non-stop** (v5.16; pengingat tugas tetap mengikuti jamnya, milad 06.00–21.59) lalu menyambung dirinya sendiri (workflow_dispatch via GITHUB_TOKEN; cron per jam hanya cadangan, karena jadwal GitHub sering terlewat), menjalankan `tools/notif/kirim.mjs`; masuk ke Google **tanpa kunci** lewat Workload Identity Federation (pool `github`, provider `muawanahku`, akun `firebase-adminsdk-fbsvc@…`; pembuatan kunci JSON diblokir kebijakan organisasi — sudah disiapkan 28 Nov 2026 lewat Cloud Shell; `FIREBASE_SA` hanya cadangan) yang memakai aturan aplikasi (`tools/notif/inti.js` dibundel dengan `logic.js`); anti dobel lewat `mk_notifLog`. Jam pengingat di Kalender (`setelan.jamHalaqah` Shubuh 05.15 / Dhuha 08.45 / Malam 20.15, `jamMutabaah` 20.30, `kbmTunda` 15 menit): halaqah saat mulai + 75 menit kemudian bila belum absen; KBM 15 menit setelah masuk bila belum absen, jurnal setelah selesai; mutaba'ah 20.30 + 90 menit kemudian; izin terlambat (wali asrama, Wadir Kesantrian, Mudir); santri belum setor ziyadah (setelah Dhuha); kejadian baru tiap 5 menit: izin keluar & kembali (wali + pengurus), BAP (pengurus + wali), izin guru (Wadir terkait + Mudir), lulus tasmi' (wali + Wadir Tahfidz/Mudir); pengumuman baru; libur besok (19.00); laporan terbit; ringkasan harian pimpinan 21.30 (Senin–Jumat); milad 06.00 (bila putaran 06.00 terlewat menyusul sampai 21.59; profil dibaca sekali sehari, penanda `mk_notifLog/milad_<tgl>`) + kartu **Milad** di Beranda semua akun (santri & ustadz hari ini, ustadz 5 hari lagi); kabar harian wali 20.45. **Sabtu setelah 10.00 & Ahad bebas tugas** (Sabtu pagi hanya halaqah Shubuh/manzil): tanpa mutaba'ah, ceklis musyrif, KBM, pengingat tugas. Uji tanpa Firebase: `TZ=Asia/Jakarta node tools/notif/kirim.mjs --uji data.json "2026-11-27T05:16:00+07:00"`. iPhone: hanya bila aplikasi dipasang ke Layar Utama (iOS 16.4+).

**Menu**: Tahfidz guru = Absen, Ziyadah, Murojaah, Tahsin, Manzil, Tasmi', Nilai Mid/Smt, Rekap Halaqah, Izin Guru, Riwayat. Mutaba'ah & Ceklis Musyrif hanya di dalam **Asrama Saya**, keduanya hanya Senin–Jumat. **Asisten AI** = menu (tile) di Beranda, bukan tombol di samping foto/atas. Mapel: Absen Kelas dan Jurnal Mengajar menu terpisah. Menu "Pesan ke Wali" sudah dihapus di semua akun (chat wali lewat rincian santri). Menu Cari = daftar SEMUA santri untuk semua akun staf. Menu **Tim** (semua akun staf) = daftar ustadz per jabatan tertinggi (Yayasan, Mudir, Wakil Mudir (Wadir = wakil Mudir, BUKAN wakil direktur), Admin, Wali Asrama, Guru Halaqah, Guru Mapel). Ketuk akun di Tim / Cari / Daftar Akun → **layar penuh** `profilAkun` (`src/s_akun.js`): kartu hijau berfoto paling atas, info di kartu tidak diulang di bawah; santri: tombol bawah hanya "Buka catatan lengkap santri"; bagian khusus Admin (kode akses, username, status) hanya tampil untuk Admin. Peran `yayasan` (Pengurus Yayasan) dipilih Admin di form akun; Akun Yayasan (`src/s_yayasan.js`): Beranda ringkas + menu Tahfidz, Kurikulum, Kesantrian, Ustadz & Guru; tiap halaman membandingkan **Pondok 29 vs Pondok 21** (bar berdampingan), Bulan ini / Semester ini, tanpa nama santri/guru.

**Tab bawah per peran** (`src/tab_peran.js`): Beranda–Cari–Akun tetap; posisi 2 & 4: Mudir = Pantauan + Jadwal/Tim; Admin = Data Master + Daftar Akun; guru = Jadwal + Riwayat; Yayasan = Tim + Kalender. Menu beranda yang sudah ada di tab bawah disembunyikan. Riwayat untuk Mudir ada di Akun → Riwayat input saya.

**Bahasa (English / العربية)**: seperti pengaturan bahasa di HP — hanya sistem (menu, tombol, judul, label, pesan) yang berganti; **isi tetap Bahasa Indonesia** (nama, catatan, pengumuman, jenis pelanggaran, nama mapel/aspek, rapor & surat). Kamus: `src/kamus.js` (lama) + `src/kamus2.js` (hasil pindai, Arab kosong = tetap Indonesia); pola angka/nama di `POLA`/`SATUAN` `src/i18n.js`; area `data-asli` tidak diterjemahkan (pratinjau rapor). **Semua keluaran (rapor, surat, PDF, Word, rekap unduhan, pesan WA) selalu Bahasa Indonesia**, tidak ikut ganti bahasa; hanya penilaian mapel Bahasa Inggris yang memang berbahasa Inggris. Teks antarmuka baru → tambahkan terjemahannya ke `kamus2.js`. Wadir = Vice Mudir (bukan Director).

**Wali**: bahasa orang tua (tanpa "baris/sesi/H S I A"), kontak ustadz hanya lewat menu Akun → Hubungi ustadz (Wali Asrama, para Wadir, Mudir, Admin — guru mapel tidak tampil). Halaman detail santri tetap bertab.

**Dokumen**: rapor & surat memakai kop/kaki pondok (`src/rapor_assets.js`, `src/surat_assets.js`). Rapor bisa PDF dan Word (Word tanpa proteksi, cukup page break per halaman). Rapor: nilai identitas tebal, keterangan di bawah tabel, kehadiran halaqah hanya persen, nama tanda tangan bergaris bawah tanpa kurung & tanpa "Ust." (`namaTtd`). Nilai mapel (`L.rumusNilai`): **PAS = 30% projek + 30% UTS + 40% UAS**; **Nilai akhir = 50% PAS + 35% rata-rata aspek + 15% kehadiran**; tabel mapel rapor: aspek → Kehadiran → PAS (Projek, UTS, UAS) → Nilai Akhir. Field data lama: `pts` = UTS, `pas` = UAS. Keterangan di rapor secukupnya (satu baris rumus + KKM).

**Waktu & tanggal** (v5.17, `src/waktu.js`): satu jam untuk semua akun — jam server (header `Date` dari hosting lewat HEAD `manifest.webmanifest`, dipakai bila HP meleset > 1 menit) dibaca dalam **WIB** (UTC+7) di mana pun HP berada; `L.today()`, `L.sesiNow()`, `L.fmtJam/fmtDT`, `L.terlambat` memakainya; kode lama yang butuh `getHours()` pakai `L.sekarangWib()`. Tampilan dan tanggal berganti otomatis saat ganti hari/jam (jam global di `main.js` → `segarkanTampilan`). **Hijriah** dihitung aplikasi sendiri dari tabel Ummul Qura tertanam (1440–1469 H, cocok 100% dengan kalender resmi), bukan dari HP; awal bulan bisa dikoreksi ±2 hari sesuai sidang isbat Kemenag di **Kalender → Tanggal Hijriah** (`kalender/setelan.hijriAwal`, mis. `{"1447-9": "2026-02-19"}`), langsung berlaku di semua akun. Kepala Beranda semua akun: `Kamis, 3 Desember 2026 • 23 Jumadil Akhir 1448 H` (`TglHariIni`). **Jadwal sholat** (v5.18, `src/sholat.js` hitungan + `src/s_sholat.js` tampilan): standar Kemenag RI, dicocokkan ke menit dengan jadwal resmi Bimas Islam; lokasi bawaan pondok (Metro), bisa GPS/kota (disimpan di HP saja). Kepala Beranda semua akun = `SholatHeader` (lokasi, sholat berikutnya + hitung mundur, tanggal Masehi • Hijriah, pita 5 waktu) → layar `sholat`. Uji: `test/tanggal_layar.py`. Catatan: `build.py` menulis ulang `src/dark.css` — jangan heran bila file itu ikut berubah setelah build.

**Kabar Pondok** (v5.19, `src/kabar.js`): kabar dihitung dari data sumber (tasmi' lulus, selesai juz dari ziyadah, milad hari ini, pengumuman, pengingat Jumat) — tidak disalin ke koleksi lain. Beranda: kartu lebar geser ke samping (maks. 8, prestasi 7 hari) → layar `kabar` (artikel gaya portal berita) / `kabarSemua` (daftar gulir). **Barakallah** = suka (`mk_kabarReaksi`, id `<idKabar>__<pelaku>`, ketuk tombol atau ketuk dua kali poster), **komentar** (`mk_kabarKomen`, maks. 300 huruf, tanpa tautan, semua akun termasuk wali, langsung tampil), **bagikan** (WhatsApp / aplikasi lain / salin teks + tautan `#buka=`). Pelaku: staf = id staf, wali = `w_<idSantri>`. Admin & Mudir: sematkan + hapus komentar siapa pun; pemilik hapus komentarnya sendiri (rules + `test/aturan`). Uji: `test/kabar_layar.py`.

**Gerak & kinerja (v5.2, target 120 Hz)**: animasi hanya `transform`/`opacity` (jangan animasikan width, background-position, box-shadow terus-menerus); lapis gerak ada di blok "v5.2 Gerak halus" di `polish.css` (tekan membal, lembar naik, bilah isi dengan scaleX, `content-visibility` di daftar panjang, hormati `prefers-reduced-motion`). Listener sentuh di dokumen harus pasif; yang perlu `preventDefault` dipasang hanya saat gestur berlangsung (lihat `tarik.js`, `zoom.js`). Hitungan berat disimpan sementara dengan kunci identitas objek data (`L.hafalan`, indeks di `s_khidmah.js`) — `put()` mengganti objek koleksi sehingga cache otomatis basi. Cek dengan CPU diperlambat 4x: tiap pindah layar < 200 ms.

## Cara kerja dengan pengguna
- Permintaan revisi teks/format = ubah teks saja, bukan sistem.
- Kerjakan permintaan berurutan dari atas.
- Bila ragu soal tampilan besar, tunjukkan dulu gambaran/mockup singkat.
- Setelah selesai: laporkan singkat apa yang berubah + versi, tanpa jargon teknis.
