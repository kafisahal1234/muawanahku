// Putaran pengirim CADANGAN: satu tugas GitHub berjalan ±5,5 jam dan memeriksa notifikasi TEPAT tiap 5 menit
// (jadwal "schedule" GitHub sering terlambat/terlewat). Di akhir, alur kerja menyambung dirinya sendiri.
// Paket Blaze: bila Cloud Functions aktif (kirim.mjs keluar dengan kode 3), putaran berhenti dan TIDAK menyambung;
// cron per jam di notif.yml memeriksa lagi dan otomatis mengambil alih bila fungsi server berhenti.
import { execFileSync } from "child_process";
import { appendFileSync } from "fs";
const MENIT = Number(process.env.MENIT || 335), AKHIR = Date.now() + MENIT * 60e3;
const tidur = ms => new Promise(r => setTimeout(r, Math.max(0, ms)));
let pertama = true, berhenti = false;
while (Date.now() < AKHIR - 6 * 60e3) {
  if (!pertama) { const berikut = Math.ceil((Date.now() + 1000) / 300e3) * 300e3 + 20e3; await tidur(berikut - Date.now()); }
  pertama = false;
  // 24 jam non-stop: kejadian baru (izin, BAP, pengumuman, libur, tasmi') dikirim kapan pun; pengingat tugas tetap mengikuti jamnya
  console.log("\n=== Periksa", new Date().toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }));
  try { execFileSync("node", ["tools/notif/kirim.mjs"], { stdio: "inherit", timeout: 240e3, env: { ...process.env, CADANGAN: "1" } }); }
  catch (e) { if (e.status === 3) { berhenti = true; break; } console.log("Putaran gagal:", e.message); }
}
if (process.env.GITHUB_OUTPUT) try { appendFileSync(process.env.GITHUB_OUTPUT, `sambung=${berhenti ? "tidak" : "ya"}\n`); } catch (e) { }
console.log(berhenti ? "Cloud Functions aktif — cadangan berhenti tanpa menyambung." : "Putaran selesai, disambung tugas berikutnya.");
