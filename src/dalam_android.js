// Situs dibuka lewat aplikasi Android MuawanahQu (folder android/)? Di sana adzan dibunyikan oleh aplikasinya, jadi bunyi dan
// notifikasi waktu sholat dari web dimatikan supaya tidak dobel. Tandanya: referrer android-app:// saat pertama dibuka.
const PAKET = "com.muawanahqu.app", K = "mq:android";
export const TAUTAN_ADZAN = `intent://adzan#Intent;scheme=muawanahqu;package=${PAKET};end`;
export function diAndroid() {
  try { if (String(document.referrer).startsWith("android-app://" + PAKET)) sessionStorage.setItem(K, "1"); return sessionStorage.getItem(K) === "1"; } catch (e) { return false; }
}
diAndroid(); // dibaca sekali saat aplikasi dimuat, sebelum alamat berubah
