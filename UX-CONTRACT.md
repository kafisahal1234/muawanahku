# UX Contract — MuawanahKu / MuawanahQu

## Scope

This contract records the behavior introduced for Kabar Pondok and its connection to the existing notification and installable-web-app systems. It does not redefine unrelated operational modules.

## Beranda placement

- Staff Beranda (v5.21): header (sholat ramping + siluet kubah) → ringkasan → Laporan → Menu → **Story Pondok** → info/tugas → **Kabar Pondok** (linimasa vertikal gaya Instagram, 5 posting terbaru, lalu "Lihat kabar sebelumnya"). Never place Kabar Pondok above Menu.
- Wali Beranda: preserve the existing child summary/header; Story Pondok near the top, Kabar Pondok linimasa at the end of the page.
- Menu Beranda (v5.21, keputusan pengguna): **urutan tetap** (tidak berubah menurut pemakaian). Pengguna memilih maks. **7 menu utama** (tombol "Atur" → layar `semuaMenu`, disimpan di HP per akun); sisanya di tile **Lainnya** (lencananya = jumlah lencana menu tersembunyi).
- Story Pondok (v5.21): hanya akun ustadz/staf mengunggah **foto** (video menunggu Firebase Blaze), tampil 24 jam, pilihan "Semua akun" / "Hanya ustadz"; semua akun boleh melihat & memberi ❤; pemilik melihat jumlah dilihat; pemilik + Admin/Mudir boleh menghapus. `mk_story` + `mk_storyLihat`; server menghapus story kedaluwarsa.

## Public editorial content

- v5.21: **tanpa kategori dan tanpa arsip** — satu linimasa, terbaru paling atas (keputusan pengguna: "seperti Instagram").
- "Milad" includes santri and active staff only on the exact birthday date. Never publish a five-day-ahead birthday teaser.
- "Tasmi' & Selesai Juz" includes only Tasmi' records with `jenis === "tasmi"` and `lulus === true`.
- "Pengumuman Pondok" includes published, non-deleted announcements.
- Do not synthesize routine setoran, murojaah, ziyadah, manzil, attendance, or coaching activity as public news.
- Cards open a full-screen article reading surface, not a small tooltip. The article includes a source, publication date, hero poster, content, and structured verified details where available.
- Tasmi' detail may display the student name/photo, class, dormitory, halaqah, juz, examiner, current total memorization, score, and examiner note. Missing fields must be labeled as unavailable rather than fabricated.
- Admin-authored announcements may include an HTTPS poster URL and an HTTPS destination URL. Unsafe schemes (javascript:, data:, file:) are rejected at display time.

## Retention and performance

- Public Tasmi' records and official announcements remain in their original source collections and are not copied into a second news collection.
- Masa simpan: terbaru paling atas; kabar tampil 2 bulan, setelah itu tidak tampil. Barakallah & komentar > 60 hari dihapus server setiap hari. Data sumber tidak dihapus.
- Beranda: 5 posting terbaru; halaman `kabarSemua` memuat 10 per muat.
- No automatic deletion is performed as part of news expiry. Existing source records remain under their current retention policy.
- Poster otomatis = gambar vektor 1080×1350 dari `src/poster.js` (aset tertanam di aplikasi, bukan di Firestore); poster unggahan Admin (tautan https) tetap didukung. Kaki poster tanpa nomor WA.

## Privacy boundary

- Kabar Pondok is for public, positive milestones and official information only.
- Individual routine setoran, murojaah, ziyadah, manzil, attendance, and coaching records stay in their existing role-specific screens and notifications.
- A public Tasmi' success is a verified milestone; its notification can be broadcast to registered staff and wali accounts. Do not broadcast routine activity.
- This feature does not loosen Firestore rules or grant new access to source collections. Existing database authorization remains authoritative.

## Push notifications and installability

- Reuse the existing Firebase Cloud Messaging, push-token registration, service worker, VAPID setting, scheduled GitHub Actions sender, manifest, and app icons. Do not introduce a parallel push stack.
- Public Tasmi' success is sent once to all staff and wali recipients, deduplicated by the existing notification log.
- Birthday push notices are sent only on the exact day.
- Routine and role-specific reminders retain their existing recipient rules.
- Browser/OS permission is required. On iOS, the web app must be installed from Safari using Share → Add to Home Screen (iOS/iPadOS 16.4+ for web push). On Android, use Chrome's install/add-to-home-screen flow. The user must enable notifications on each device/account as needed.
- The app icon and badge continue to use the existing PWA manifest and service worker assets. Do not claim push delivery until a real device test confirms it.

## Accessibility and interaction

- Category controls are real buttons with `aria-pressed`, visible focus, and touch-friendly height.
- Horizontal scrolling uses native overflow and scroll snapping; it must not create page-wide horizontal overflow.
- Respect `prefers-reduced-motion`.
- Article reading surfaces must remain scrollable on narrow screens and respect safe-area insets.
- Archive pagination must preserve the active category and avoid duplicate rows.


## Jadwal Sholat

- Kepala Beranda semua akun (staf & wali) menampilkan lokasi, sholat wajib berikutnya + hitung mundur per detik, tanggal Masehi • Hijriah, dan pita 5 waktu; ketuk → layar Jadwal Sholat. Kotak ringkasan (mis. Kurikulum hari ini) tetap di bawahnya.
- Juga dibuka dari menu staf, baris menu wali, atau navigasi desktop.
- Jadwal dihitung di perangkat berdasarkan koordinat lokasi. Pengguna dapat memakai lokasi perangkat atau memilih kota secara manual.
- Pilihan lokasi disimpan hanya di penyimpanan lokal perangkat dan tidak ditulis ke Firestore.
- Hitungan `src/sholat.js` = standar Kemenag RI (Subuh −20°, Isya −18°, Asar bayangan 1×, ihtiyath +2 menit dibulatkan ke atas, Zuhur +3, Terbit −2, Maghrib + kerendahan ufuk sesuai ketinggian), cocok ke menit dengan jadwal resmi Bimas Islam (Metro & Jakarta). Pengumuman masjid tetap menjadi acuan.

## Barakallah, komentar, bagikan (v5.19)

- Setiap kabar punya tombol Barakallah (suka, satu per akun), Komentar, dan Bagikan. Ketuk dua kali poster di halaman berita = Barakallah.
- Semua akun (ustadz, staf, wali) boleh berkomentar; komentar langsung tampil, maks. 300 huruf, tanpa tautan. Admin & Mudir dapat menyematkan dan menghapus komentar siapa pun; pemilik dapat menghapus komentarnya sendiri.
- Bagikan mengirim judul, isi, dan tautan aplikasi; tautan hanya terbuka untuk akun yang sudah masuk.
