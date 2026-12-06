# Kebijakan Keamanan

MuawanahQu adalah aplikasi internal Pondok Tahfidz Modern Kampung Qur'an Al Muawanah (Metro, Lampung).

## Melaporkan celah keamanan

Mohon **jangan** membuka *issue* publik untuk celah keamanan. Laporkan secara pribadi lewat
[GitHub Security Advisories](https://github.com/kafisahal1234/muawanahku/security/advisories/new)
di repositori ini. Laporan akan ditanggapi Tim IT Pondok secepatnya (biasanya dalam 7 hari).

## Yang tidak boleh ada di repositori ini

Repositori ini **publik**. Jangan pernah menaruh:

- data santri, wali, atau ustadz asli (nama, tanggal lahir, alamat, nomor HP, foto, nilai, catatan pelanggaran);
- kata sandi, sidik sandi (hash) akun asli, kode akses wali, atau berkas ekspor dari database;
- kunci rahasia (kunci akun layanan Google/Firebase, token GitHub, kunci VAPID privat).

Pengujian memakai data contoh fiktif di `test/contoh/seed.json`. Konfigurasi web Firebase di `src/cloud.js`
memang publik menurut desain Firebase; keamanan data dijaga oleh `firestore.rules`.
