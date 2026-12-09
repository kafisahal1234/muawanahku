// v6.43 Paket aset besar dimuat hanya saat dibutuhkan (dulu ikut berkas utama ±2 MB → aplikasi lambat dibuka):
//  dok    = latar rapor + kop/kaki surat (±260 KB)   → saat membuka/mengunduh rapor & surat
//  kamus  = kamus English/العربية (±280 KB)          → hanya bila bahasa bukan Indonesia
//  poster = gambar & huruf poster Kabar + stempel (±290 KB) → saat poster/stempel pertama kali tampil
// Berkas berhash (dok.<hash>.js …) disimpan permanen di HP oleh service worker → setelah sekali termuat bisa luring.
const PAKET = typeof __PAKET__ !== "undefined" ? __PAKET__ : {};
const janji = {}, isi = {};
export const paket = nama => isi[nama] || (typeof window !== "undefined" && window["__P_" + nama]) || null;
export function muatPaket(nama) {
  const ada = paket(nama); if (ada) { isi[nama] = ada; return Promise.resolve(ada); }
  if (janji[nama]) return janji[nama];
  return (janji[nama] = new Promise((ok, no) => {
    const f = PAKET[nama]; if (!f || typeof document === "undefined") return no(new Error("Paket " + nama + " tidak ada."));
    const s = document.createElement("script"); s.src = f; s.async = true;
    s.onload = () => { const v = window["__P_" + nama]; if (v) { isi[nama] = v; ok(v); } else no(new Error("Paket " + nama + " kosong.")); };
    s.onerror = () => { janji[nama] = null; s.remove(); no(new Error("Berkas belum bisa dimuat. Periksa internet lalu coba lagi.")); };
    document.head.appendChild(s);
  }));
}
export const daftarPaket = () => Object.values(PAKET);
