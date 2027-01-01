// Uji storage.rules (Cloud Storage, paket Blaze) di emulator: hanya sesi sah; story oleh staf atas nama sendiri; album/slide/sorotan hanya Admin
import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { readFileSync } from "fs";
import { createHash } from "crypto";
import { doc, setDoc } from "firebase/firestore";
import { ref, uploadBytes, getBytes, deleteObject } from "firebase/storage";
const H = (u, p) => createHash("sha256").update(u + ":" + p).digest("hex");
const baca = f => readFileSync(new URL("../../" + f, import.meta.url), "utf8");
const env = await initializeTestEnvironment({ projectId: "demo-mq",
  firestore: { rules: baca("firestore.rules"), host: "127.0.0.1", port: 8085 },
  storage: { rules: baca("storage.rules"), host: "127.0.0.1", port: 9199 } });
await env.clearFirestore(); await env.clearStorage();
await env.withSecurityRulesDisabled(async c => { const d = c.firestore();
  await setDoc(doc(d, "mk_akun/kafi"), { hash: H("kafi", "kafi123") });
  await setDoc(doc(d, "mk_akun/admin123"), { hash: H("admin123", "contoh123"), tk: "admin" });
  await setDoc(doc(d, "mk_staffEdit/kaafi"), { username: "kafi", roles: ["guru_tahfidz"] });
  await setDoc(doc(d, "mk_staffEdit/admin"), { username: "admin123", roles: ["admin"] });
  await setDoc(doc(d, "mk_kodeWali/fulan010112384"), { santri: "s001" });
  await setDoc(doc(d, "mk_sesi/staf1"), { jenis: "staff", u: "kafi", h: H("kafi", "kafi123"), sid: "kaafi" });
  await setDoc(doc(d, "mk_sesi/adm1"), { jenis: "staff", u: "admin123", h: H("admin123", "contoh123"), sid: "admin" });
  await setDoc(doc(d, "mk_sesi/wali1"), { jenis: "wali", kode: "fulan010112384" });
});
await env.withSecurityRulesDisabled(async c => { const d = c.firestore(), h = H("mqserver", "rahasia1234"); await setDoc(doc(d, "mk_akun/mqserver"), { hash: createHash("sha256").update(h).digest("hex"), kuat: true, tk: "server" });
  await setDoc(doc(d, "mk_staffEdit/srv"), { username: "mqserver", roles: ["server"] }); await setDoc(doc(d, "mk_sesi/srv1"), { jenis: "staff", u: "mqserver", h, sid: "srv" }); });
let lulus = 0, gagal = 0;
const cek = async (nama, p) => { try { await p; lulus++; } catch (e) { gagal++; console.log("GAGAL:", nama, String(e.message).slice(0, 160)); } };
const st = env.authenticatedContext("staf1").storage(), ad = env.authenticatedContext("adm1").storage(), wl = env.authenticatedContext("wali1").storage(), anon = env.authenticatedContext("anon").storage(), sv = env.authenticatedContext("srv1").storage();
const jpg = new Uint8Array([255, 216, 255, 224, 0, 16]), m = (oleh, t = "image/jpeg", untuk = "semua") => ({ contentType: t, customMetadata: oleh ? { oleh, untuk } : {} });
import { listAll } from "firebase/storage";
await cek("staf unggah story atas nama sendiri", assertSucceeds(uploadBytes(ref(st, "story/a.jpg"), jpg, m("kaafi"))));
await cek("story atas nama orang lain ditolak", assertFails(uploadBytes(ref(st, "story/b.jpg"), jpg, m("admin"))));
await cek("story bukan JPEG ditolak", assertFails(uploadBytes(ref(st, "story/c.html"), jpg, m("kaafi", "text/html"))));
await cek("wali unggah story ditolak", assertFails(uploadBytes(ref(wl, "story/d.jpg"), jpg, m("w_s001"))));
await cek("tanpa sesi unggah ditolak", assertFails(uploadBytes(ref(anon, "story/e.jpg"), jpg, m("kaafi"))));
await cek("wali baca story", assertSucceeds(getBytes(ref(wl, "story/a.jpg"))));
await cek("staf unggah story hanya ustadz", assertSucceeds(uploadBytes(ref(st, "story/u.jpg"), jpg, m("kaafi", "image/jpeg", "staf"))));
await cek("story tanpa sasaran ditolak", assertFails(uploadBytes(ref(st, "story/v.jpg"), jpg, { contentType: "image/jpeg", customMetadata: { oleh: "kaafi" } })));
await cek("wali baca story hanya ustadz ditolak", assertFails(getBytes(ref(wl, "story/u.jpg"))));
await cek("staf baca story hanya ustadz", assertSucceeds(getBytes(ref(st, "story/u.jpg"))));
await cek("wali menelusuri folder story ditolak", assertFails(listAll(ref(wl, "story"))));
await cek("staf menelusuri folder story", assertSucceeds(listAll(ref(st, "story"))));
await cek("tanpa sesi baca ditolak", assertFails(getBytes(ref(anon, "story/a.jpg"))));
await cek("staf unggah album ditolak", assertFails(uploadBytes(ref(st, "album/x_0.jpg"), jpg, m())));
await cek("admin unggah album", assertSucceeds(uploadBytes(ref(ad, "album/x_0.jpg"), jpg, m())));
await cek("Server unggah video Beranda", assertSucceeds(uploadBytes(ref(sv, "slide/s_1.mp4"), jpg, m(null, "video/mp4"))));
await cek("staf unggah video Beranda ditolak", assertFails(uploadBytes(ref(st, "slide/s_2.mp4"), jpg, m(null, "video/mp4"))));
await cek("folder lain ditolak", assertFails(uploadBytes(ref(ad, "lain/x.jpg"), jpg, m())));
const mp3 = { contentType: "audio/mpeg", customMetadata: { nama: "Contoh", oleh: "admin" } }, luar = env.unauthenticatedContext().storage();
await cek("Server memilih adzan", assertSucceeds(uploadBytes(ref(sv, "adzan/subuh"), jpg, mp3)));
await cek("Server mengganti adzan", assertSucceeds(uploadBytes(ref(sv, "adzan/subuh"), jpg, mp3)));
await cek("tamu mendengar adzan tanpa akun", assertSucceeds(getBytes(ref(luar, "adzan/subuh"))));
await cek("staf mengganti adzan ditolak", assertFails(uploadBytes(ref(st, "adzan/subuh"), jpg, mp3)));
await cek("tamu mengganti adzan ditolak", assertFails(uploadBytes(ref(luar, "adzan/biasa"), jpg, mp3)));
await cek("adzan bukan suara ditolak", assertFails(uploadBytes(ref(sv, "adzan/biasa"), jpg, m())));
await cek("nama lain di folder adzan ditolak", assertFails(uploadBytes(ref(sv, "adzan/lain"), jpg, mp3)));
await cek("staf mengosongkan adzan ditolak", assertFails(deleteObject(ref(st, "adzan/subuh"))));
await cek("Server mengosongkan adzan", assertSucceeds(deleteObject(ref(sv, "adzan/subuh"))));
await cek("wali hapus story ditolak", assertFails(deleteObject(ref(wl, "story/a.jpg"))));
await cek("admin hapus story orang lain", assertSucceeds(deleteObject(ref(ad, "story/a.jpg"))));
// Suara adzan dan poster hanya Server; foto album tetap Admin
{
  await cek("Server mengganti adzan", assertSucceeds(uploadBytes(ref(sv, "adzan/subuh"), jpg, mp3))); await cek("Admin mengganti adzan ditolak", assertFails(uploadBytes(ref(ad, "adzan/biasa"), jpg, mp3)));
  await cek("Server mengunggah poster", assertSucceeds(uploadBytes(ref(sv, "slide/p.jpg"), jpg, m("srv")))); await cek("Admin mengunggah poster ditolak", assertFails(uploadBytes(ref(ad, "slide/q.jpg"), jpg, m("admin"))));
  await cek("Admin tetap mengunggah album", assertSucceeds(uploadBytes(ref(ad, "album/z.jpg"), jpg, m("admin")))); }
// Server asli menolak bila satu pemeriksaan membaca lebih dari 2 dokumen Firestore, tetapi emulator meloloskannya (penyebab adzan ditolak, v27.10).
// staf memakai mk_sesi + mk_akun, wali memakai mk_sesi + mk_kodeWali: dokumen lain tidak boleh muncul di storage.rules.
{ const lain = [...new Set([...baca("storage.rules").matchAll(/documents\/(mk_\w+)/g)].map(x => x[1]))].filter(k => !["mk_sesi", "mk_akun", "mk_kodeWali"].includes(k));
  await cek("storage.rules paling banyak 2 dokumen", lain.length ? Promise.reject(new Error(lain.join(", "))) : Promise.resolve()); }
console.log(`lulus ${lulus}, gagal ${gagal}`);
await env.cleanup();
