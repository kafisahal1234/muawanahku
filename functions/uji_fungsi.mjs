// Uji mesin notifikasi Cloud Functions di Firestore Emulator (tanpa Firebase asli, FCM tiruan).
// Jalankan: cd test/aturan && npm run test:fungsi
import { build } from "esbuild";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { fileURLToPath, pathToFileURL } from "url";
import { dirname, join } from "path";
process.env.TZ = "Asia/Jakarta";
const DIR = dirname(fileURLToPath(import.meta.url)), OUT = join(DIR, "lib/.uji_inti.mjs");
const SHIM = `globalThis.window ??= globalThis; globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
try { if (!globalThis.navigator) globalThis.navigator = { onLine: true, userAgent: "node" }; } catch (e) {}
globalThis.location ??= { hostname: "server", protocol: "https:", origin: "", pathname: "/" };`;
await build({ entryPoints: [join(DIR, "../tools/notif/inti.js")], bundle: true, platform: "node", format: "esm", outfile: OUT, banner: { js: SHIM }, logLevel: "error" });
const I = await import(pathToFileURL(OUT).href);
const M = await import("../tools/notif/mesin.mjs");
initializeApp({ projectId: "demo-mq" });
const db = getFirestore(), now = new Date(), t = now.getTime();
const kirim = []; const fcm = { sendEach: async l => { kirim.push(...l); return { responses: l.map(() => ({ success: true })) }; } };
const log = () => {};
// data contoh fiktif
const set = (p, d) => db.doc(p).set(d);
await set("mk_kalender/setelan", { vapid: "x" });
await set("mk_staffEdit/kaafi", { nama: "Ust. Contoh", username: "contoh", roles: ["guru_tahfidz"] });
await set("mk_staffEdit/admin", { nama: "Admin Contoh", username: "admin123", roles: ["admin"] });
await set("mk_santriEdit/s001", { nama: "Fulan Contoh", panggilan: "Fulan", kelas: "7A", asrama: "a1" });
await set("mk_pushToken/t1_kaafi", { token: "TOKEN-A", jenis: "staff", uid: "kaafi" });
await set("mk_pushToken/t2_w", { token: "TOKEN-W", jenis: "wali", uid: "s001" });
await set("mk_albumFoto/al1_0", { album: "al1", i: 0, foto: "data:image/jpeg;base64,/9j/AAAA", ts: 1 });
await set("mk_albumFoto/al2_0", { album: "al2", i: 0, foto: "https://firebasestorage.googleapis.com/v0/b/x/o/album%2Fa.jpg?alt=media&token=1", ts: 1 });
let lulus = 0, gagal = 0; const cek = (n, ok) => { if (ok) lulus++; else { gagal++; console.log("GAGAL:", n); } };

// 1) HP yang sama jenis akunnya tetapi memakai aplikasi HP: ditambah notification; web tetap data saja
{ await set("mk_pushToken/t3_kaafi", { token: "TOKEN-HP", jenis: "staff", uid: "kaafi", perangkat: "Aplikasi HP Android" }); const awal = kirim.length;
  await M.kirimEv({ db, fcm, I, ev: [{ kunci: "coba:1", kat: "info", penerima: [{ jenis: "staff", uid: "kaafi" }], judul: "Coba", isi: "Isi" }], cols: { santriEdit: {} }, now, log });
  const l = kirim.slice(awal), hp = l.find(k => k.token === "TOKEN-HP"), web = l.find(k => k.token === "TOKEN-A");
  cek("aplikasi HP mendapat notification", l.length === 2 && hp.notification.title === "Coba" && hp.android.priority === "high");
  cek("web tetap data saja", web.data.judul === "Coba" && !web.notification && web.webpush.headers.TTL === "86400"); }
// 2) putaran 5 menit berjalan tanpa galat dan tidak mengirim ulang
{ const n = await M.kirimEv({ db, fcm, I, ev: [{ kunci: "coba:1", kat: "info", penerima: [{ jenis: "staff", uid: "kaafi" }], judul: "Coba", isi: "Isi" }], cols: { santriEdit: {} }, now, log });
  cek("yang sudah terkirim tidak dikirim lagi", n === 0 && kirim.filter(k => k.data.tag === "coba:1").length === 2);
  cek("catatan anti dobel + hapusPada (TTL) berupa Timestamp", (await db.doc("mk_notifLog/coba:1").get()).data().hapusPada instanceof Timestamp);
  cek("kotak notifikasi ustadz terisi", (await db.doc("mk_kotak/kaafi").get()).data().item.length === 1);
  const sebelum = kirim.length; await M.putaran({ db, fcm, I, now, log, segar: true }); cek("putaran berjalan tanpa galat", kirim.length >= sebelum); }
// 3) penanda detak: cadangan Actions berhenti bila fungsi aktif
await set("mk_notifLog/" + M.DETAK, { ts: t - 60e3 });
cek("detak segar → fungsi aktif", await M.fungsiAktif(db, t));
cek("detak basi → cadangan mengambil alih", !(await M.fungsiAktif(db, t + 20 * 60e3)));
// 4) pindahkan foto lama ke Storage (bucket tiruan)
{ const simpan = []; const bucket = { name: "muawanahku-15687.firebasestorage.app", file: p => ({ save: async (buf, o) => simpan.push({ p, n: buf.length, o }) }) };
  const n = await M.pindahkanFoto({ db, bucket, log });
  const d = (await db.doc("mk_albumFoto/al1_0").get()).data();
  cek("hanya foto data URL yang dipindah", n === 1 && simpan.length === 1 && simpan[0].p === "album/al1_0_pindah.jpg");
  cek("dokumen memuat alamat Storage bertoken", /^https:\/\/firebasestorage\.googleapis\.com\/v0\/b\/muawanahku-15687\.firebasestorage\.app\/o\/album%2Fal1_0_pindah\.jpg\?alt=media&token=[-0-9a-f]+$/.test(d.foto));
  cek("diulang: tidak ada yang dipindah lagi", (await M.pindahkanFoto({ db, bucket, log })) === 0); }
console.log(`lulus ${lulus}, gagal ${gagal}`);
process.exit(gagal ? 1 : 0);
