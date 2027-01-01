// v28.4 hemat bacaan tahap 3: penanda perubahan catatan LAMA.
// Akun ustadz menyimpan catatan yang lebih tua dari sepekan di HP (src/arsip_hp.js) dan tidak mengunduhnya ulang tiap aplikasi dibuka.
// Supaya simpanan itu tetap sama dengan database, setiap catatan lama yang ditambah, diubah, atau dihapus (dari versi aplikasi mana pun)
// ditandai di mk_ubahLama/<koleksi>~<id> {kol, id, ts}; HP lalu membaca ulang catatan itu saja. Isi catatannya tidak ikut disalin.
export const KOL_ARSIP = { setoran: "tanggal", absenHalaqah: "tanggal", absenKelas: "tanggal", motd: "tanggal", mutabaah: "tanggal", khidmah: "tanggal", izin: "ts" };
const ymd = ms => new Date(ms + 7 * 3600e3).toISOString().slice(0, 10);
const AKTIF = 6 * 3600e3; let aktifTerakhir = 0; // mk_ubahLama/_aktif: bukti pemicu ini berjalan; HP tidak menyimpan catatan lama sebelum dokumen ini ada
// batas 6 hari (HP menyimpan yang lebih tua dari 7 hari): lebih longgar sehari supaya tidak ada yang terlewat
export const catatanLama = (kol, d, now) => { if (!d) return false; const k = KOL_ARSIP[kol], v = d[k], b = now - 6 * 864e5;
  return k === "ts" ? !(typeof v === "number" && v >= b) : !(typeof v === "string" && v >= ymd(b)); };
export async function catatUbahLama({ db, kol, id, lama, baru, now = Date.now() }) {
  const c = db.collection("mk_ubahLama");
  if (now - aktifTerakhir > AKTIF) { await c.doc("_aktif").set({ ts: now }); aktifTerakhir = now; }
  if (!KOL_ARSIP[kol] || !(catatanLama(kol, lama, now) || catatanLama(kol, baru, now))) return false;
  await c.doc(`${kol}~${id}`).set({ kol, id, ts: now }); return true;
}
