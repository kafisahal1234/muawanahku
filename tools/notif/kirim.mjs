// Pengirim notifikasi MuawanahQu — CADANGAN lewat GitHub Actions tiap 5 menit. Isi kerjanya di mesin.mjs (dipakai juga
// oleh Cloud Functions paket Blaze, functions/src/index.js). Bila fungsi server aktif (penanda detak < 12 menit), keluar
// dengan kode 3 agar putaran Actions berhenti; cron per jam akan menyalakannya lagi bila fungsi berhenti.
// Rahasia: FIREBASE_SA (isi JSON service account Firebase) di GitHub → Settings → Secrets → Actions.
// Mode uji (tanpa Firebase): node tools/notif/kirim.mjs --uji data.json "2026-11-30T05:16:00"
import { build } from "esbuild";
import { readFileSync } from "fs";
import { putaran, fungsiAktif } from "./mesin.mjs";
import { fileURLToPath, pathToFileURL } from "url";
import { dirname, join } from "path";

const DIR = dirname(fileURLToPath(import.meta.url)), BUNDEL = join(DIR, ".inti.mjs");
const SHIM = `globalThis.window ??= globalThis; globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
try { if (!globalThis.navigator) globalThis.navigator = { onLine: true, userAgent: "node" }; } catch (e) {}
globalThis.location ??= { hostname: "server", protocol: "https:", origin: "", pathname: "/" };`;
await build({ entryPoints: [join(DIR, "inti.js")], bundle: true, platform: "node", format: "esm", outfile: BUNDEL, banner: { js: SHIM }, logLevel: "error" });
const I = await import(pathToFileURL(BUNDEL).href + "?v=" + Date.now());


const args = process.argv.slice(2);
if (args[0] === "--uji") {
  // uji lokal: data JSON (format S.data aplikasi) + waktu; cetak notifikasi yang akan dikirim
  const data = JSON.parse(readFileSync(args[1], "utf8")), now = args[2] ? new Date(args[2]) : new Date();
  const FIX = now.getTime(), D = Date; globalThis.Date = class extends D { constructor(...a) { super(...(a.length ? a : [FIX])); } static now() { return FIX; } };
  I.isiData(data);
  const ev = I.acara(now);
  console.log(JSON.stringify({ waktu: now.toString(), hariIni: I.hariIni(), jumlah: ev.length, acara: ev }, null, 1));
  process.exit(0);
}

// Kredensial: (1) tanpa kunci — Workload Identity Federation GitHub → Google (GOOGLE_APPLICATION_CREDENTIALS dari langkah auth), atau (2) secret FIREBASE_SA berisi JSON kunci
let SA = null; try { const s = (process.env.FIREBASE_SA || "").trim(); if (s) { SA = JSON.parse(s); if (SA.type !== "service_account" || !SA.private_key) SA = null; } } catch (e) { SA = null; }
if (!SA && !process.env.GOOGLE_APPLICATION_CREDENTIALS) { console.log("Belum ada akses ke Firebase (Workload Identity belum disiapkan dan FIREBASE_SA tidak berisi kunci JSON). Notifikasi dilewati."); process.exit(0); }
const { initializeApp, cert, applicationDefault } = await import("firebase-admin/app");
const { getFirestore } = await import("firebase-admin/firestore");
const { getMessaging } = await import("firebase-admin/messaging");
initializeApp({ credential: SA ? cert(SA) : applicationDefault(), projectId: "muawanahku-15687" });
console.log(SA ? "Masuk dengan kunci FIREBASE_SA." : "Masuk tanpa kunci (Workload Identity).");
const db = getFirestore(), fcm = getMessaging(), now = new Date();
if (process.env.CADANGAN && !process.argv.includes("--paksa") && await fungsiAktif(db)) { console.log("Cloud Functions sedang aktif mengirim notifikasi — cadangan GitHub Actions berhenti."); process.exit(3); }
const hasil = await putaran({ db, fcm, I, now, segar: process.argv.includes("--segar"), titik: process.argv.includes("--titik") });
console.log("Hasil:", JSON.stringify(hasil));
process.exit(0);
