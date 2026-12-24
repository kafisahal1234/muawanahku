// Situs dibuka lewat aplikasi toko MuawanahQu (Android: folder android/, iPhone: folder ios/)? Di sana adzan dibunyikan oleh aplikasinya,
// jadi bunyi dan notifikasi waktu sholat dari web dimatikan supaya tidak dobel, dan ajakan memasang aplikasi tidak ditampilkan.
// Tandanya: Android = referrer android-app:// saat pertama dibuka, iPhone = nama di user agent.
const PAKET = "com.muawanahqu.app", K = "mq:android";
export function diAndroid() {
  try { if (String(document.referrer).startsWith("android-app://" + PAKET)) sessionStorage.setItem(K, "1"); return sessionStorage.getItem(K) === "1"; } catch (e) { return false; }
}
export const diIos = () => typeof navigator !== "undefined" && /MuawanahQuiOS/.test(navigator.userAgent);
export const dariToko = () => diIos() || diAndroid();
// Aplikasi iPhone: poster Beranda tamu sedang di belakang jam? → tulisan jam mengikuti warna posternya
export const posterDiAtas = ya => { try { if (diIos()) window.webkit.messageHandlers.poster.postMessage(ya); } catch (e) { } };
export const TAUTAN_ADZAN = diIos() ? "muawanahqu://adzan" : `intent://adzan#Intent;scheme=muawanahqu;package=${PAKET};end`;
diAndroid(); // dibaca sekali saat aplikasi dimuat, sebelum alamat berubah
