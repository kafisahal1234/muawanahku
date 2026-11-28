// Putaran pengirim: satu tugas GitHub berjalan ±5,5 jam dan memeriksa notifikasi TEPAT tiap 5 menit
// (jadwal "schedule" GitHub sering terlambat/terlewat). Di akhir, alur kerja menyambung dirinya sendiri.
import { execFileSync } from "child_process";
const MENIT = Number(process.env.MENIT || 335), AKHIR = Date.now() + MENIT * 60e3;
const tidur = ms => new Promise(r => setTimeout(r, Math.max(0, ms)));
const jamWIB = () => Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: "Asia/Jakarta" }).format(new Date()));
let pertama = true;
while (Date.now() < AKHIR - 6 * 60e3) {
  if (!pertama) { const berikut = Math.ceil((Date.now() + 1000) / 300e3) * 300e3 + 20e3; await tidur(berikut - Date.now()); }
  pertama = false;
  const j = jamWIB();
  if (j < 4 || j >= 22) continue; // malam: tidak ada notifikasi
  console.log("\n=== Periksa", new Date().toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }));
  try { execFileSync("node", ["tools/notif/kirim.mjs"], { stdio: "inherit", timeout: 240e3 }); } catch (e) { console.log("Putaran gagal:", e.message); }
}
console.log("Putaran selesai, disambung tugas berikutnya.");
