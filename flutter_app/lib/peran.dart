// Pembagian Akun Server dan Admin (src/logic.js, web v25.9). Akun Server memegang isi aplikasi, infaq, pantauan, dan akun Admin;
// Admin memegang akun dan data santri. Berlaku sejak Akun Server pertama kali masuk (mk_server/aktif); sebelum itu Admin memegang semuanya.
// Layar hanya mengikuti: haknya tetap diputuskan firestore.rules (konten()).

/// mk_server/aktif sudah ada. Dibaca saat akun Admin atau Server dibuka dan tiap sambungan pulih (Data).
bool serverAktif = false;

/// Boleh mengatur isi aplikasi: poster, slogan, adzan, artikel, video, tamu, ulasan, infaq, dan pantauan.
bool bolehKonten(Iterable<String> r) => r.contains('server') || (r.contains('admin') && !serverAktif);

/// Sesudah Server aktif, username, sandi, dan status akun ini hanya diatur Server.
bool akunTinggi(Iterable<String> r) => r.contains('admin') || r.contains('server');

/// Hanya Akun Server: tidak ikut daftar ustadz, kinerja, dan laporan.
bool akunSistem(Iterable<String> r) => r.isNotEmpty && r.every((x) => x == 'server');

/// Server atau Admin yang tidak merangkap tugas lain: tanpa menu umum (Al-Qur'an, kitab, games, dan sejenisnya).
bool hanyaPengurus(Iterable<String> r, {bool mengajar = false}) => r.isNotEmpty && !mengajar && r.every((x) => x == 'server' || x == 'admin');

/// Admin sesudah Server aktif: Kalender dan pengaturan halaqah dipegang Mudir dan Wadir.
bool adminAkunSaja(Iterable<String> r, {bool mengajar = false}) => serverAktif && r.contains('admin') && hanyaPengurus(r, mengajar: mengajar);
