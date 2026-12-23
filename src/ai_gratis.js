// Proyek Firebase KEDUA (tanpa penagihan) untuk jawaban AI di Tanya Kitab, supaya memakai jatah gratis Google.
// Dipakai HANYA oleh Tanya Kitab. Asisten AI, ringkasan, dan input data tetap di proyek utama karena memuat data santri.
// Selama dua isian di bawah masih kosong, Tanya Kitab memakai proyek utama seperti biasa.
//
// 1. KONFIG_GRATIS: Firebase Console (proyek kedua) → Project settings → aplikasi web → firebaseConfig.
//    Salin HANYA baris-baris di dalam kurung kurawal, lalu tempel di antara { dan } di bawah.
//    Ini konfigurasi web yang memang boleh ada di kode. Jangan pernah menaruh "Gemini API key" atau kunci rahasia di sini.
export const KONFIG_GRATIS = {
  apiKey: "AIzaSyA62ADFWQmY5tcrBCeyt3X3sEsd3rMdDaw",
  authDomain: "muawanahqu-ai.firebaseapp.com",
  projectId: "muawanahqu-ai",
  storageBucket: "muawanahqu-ai.firebasestorage.app",
  messagingSenderId: "433030381789",
  appId: "1:433030381789:web:a8285ba410cc357fab5b34"
};

// 2. Kunci situs reCAPTCHA Enterprise milik proyek kedua (diawali 6L), di antara tanda kutip.
//    Daftarkan juga di App Check proyek kedua; Firebase AI Logic menolak permintaan tanpa App Check.
export const KUNCI_SITUS_GRATIS = "6Lf2BE8uAAAAAAr4ktdpur0G3MHrZeaCXmmOEGq0";
