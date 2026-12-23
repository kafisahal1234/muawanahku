// Diagnosa notifikasi: daftar HP terdaftar (tanpa menampilkan token) + kirim uji langsung ke semua HP, laporkan hasil FCM.
import { initializeApp, applicationDefault } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getMessaging } from "firebase-admin/messaging";
initializeApp({ credential: applicationDefault(), projectId: "muawanahku-15687" });
const db = getFirestore(), fcm = getMessaging();
const tok = []; (await db.collection("mk_pushToken").get()).forEach(d => tok.push({ id: d.id, ...d.data() }));
console.log(`HP terdaftar: ${tok.length}`);
const unik = new Map(); tok.forEach(t => { const k = t.token; if (!unik.has(k)) unik.set(k, []); unik.get(k).push(t); });
let n = 0; unik.forEach((ts, token) => { n++; console.log(`#${n} · ${ts.length} akun (${ts.map(t => t.jenis).join(", ")})`); // log tugas ini bisa dibaca umum: tanpa id akun, token, atau nama HP
  console.log(`   jenis endpoint: ${/^[A-Za-z0-9_-]+:APA91/.test(token) ? "FCM standar" : "lain"}`); });
const kini = new Date().toLocaleTimeString("id-ID", { timeZone: "Asia/Jakarta" });
const r = await fcm.sendEach([...unik.keys()].map(token => ({ token, data: { judul: "Uji dari server", isi: `Notifikasi MuawanahQu berhasil sampai (${kini}).`, tag: "uji-" + Date.now(), c: "info", buka: JSON.stringify({ s: "kotakNotif" }) },
  webpush: { headers: { Urgency: "high", TTL: "3600" } } })));
r.responses.forEach((x, i) => console.log(`kirim #${i + 1}:`, x.success ? "BERHASIL" : "GAGAL " + (x.error && x.error.code) + " " + (x.error && x.error.message)));
const kot = await db.collection("mk_kotak").limit(3).get(); console.log("Kotak notifikasi (contoh):", kot.docs.map(d => (d.data().item || []).length).join(", ") || "kosong");
const log = await db.collection("mk_notifLog").orderBy("ts", "desc").limit(10).get(); console.log("Log terkirim terakhir:", log.docs.map(d => `${d.id.split(/[_:|-]/)[0]}@${new Date(d.data().ts).toLocaleTimeString("id-ID", { timeZone: "Asia/Jakarta" })}`).join(", ") || "kosong");
process.exit(0);
