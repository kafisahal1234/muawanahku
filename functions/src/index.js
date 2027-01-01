// Cloud Functions MuawanahQu (paket Blaze). Dibundel functions/bangun.mjs → functions/lib/index.js, dideploy oleh
// .github/workflows/fungsi.yml (hanya bila variabel repo BLAZE = "ya").
//   notifPutaran  — tiap 5 menit tepat (Cloud Scheduler), menggantikan putaran GitHub Actions (Actions tetap jadi cadangan)
//   notifPesan    — pesan (DM) baru → notifikasi ke penerima saat itu juga
//   notifBalasan  — balasan komentar Kabar → notifikasi ke pemilik komentar saat itu juga
//   ubahLama…     — catatan yang lebih tua dari sepekan berubah → ditandai di mk_ubahLama supaya HP ustadz membaca ulang catatan itu saja
//   rawatHarian   — 03.10 WIB: pindahkan foto lama (data URL) ke Cloud Storage sedikit demi sedikit
//   sidikJari     — masuk dengan Face ID / sidik jari (lihat sidik.mjs)
//   masukGoogle   — masuk dengan akun Google yang sudah ditautkan ke akun pondok (lihat google.mjs)
//   sandiEmail    — lupa kata sandi lewat email pemulihan (lihat sandi.mjs)
//   remAnggaran   — pesan dari Budget (Pub/Sub "anggaran-mq"): tagihan dicatat ke mk_biaya dan Admin diberi tahu; bila biaya melewati anggaran DAN REM_AKTIF=ya, penagihan dimatikan
import { onSchedule } from "firebase-functions/v2/scheduler";
import { onDocumentCreated, onDocumentWritten } from "firebase-functions/v2/firestore";
import { onMessagePublished } from "firebase-functions/v2/pubsub";
import { setGlobalOptions, logger } from "firebase-functions/v2";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";
import { getMessaging } from "firebase-admin/messaging";
import { getStorage } from "firebase-admin/storage";
import * as I from "../../tools/notif/inti.js";
import { catatPakaiGoogle, catatTagihan, pembacaMonitoring } from "../../tools/pantau/biaya.mjs";
import { putaran, kirimEv, pembaca, dec, KECIL, DETAK, pindahkanFoto } from "../../tools/notif/mesin.mjs";
import { catatUbahLama } from "../../tools/notif/ubah_lama.mjs";
import { olahSidik } from "./sidik.mjs";
import { olahGoogle } from "./google.mjs";
import { olahSandi, pengirimFirebase } from "./sandi.mjs";
import { FIREBASE_CONFIG } from "../../src/cloud.js";

// Lokasi fungsi HARUS sama dengan lokasi database Firestore (pemicu dokumen). Diisi dari functions/.env (WILAYAH),
// yang ditulis alur kerja deploy dari variabel repo WILAYAH_FIRESTORE.
const WILAYAH = process.env.WILAYAH || "asia-southeast2";
// Fungsi berjalan sebagai akun layanan Firebase Admin (sudah dipakai pengirim notifikasi; punya akses Firestore & FCM)
setGlobalOptions({ region: WILAYAH, memory: "512MiB", maxInstances: 2, concurrency: 1, serviceAccount: "firebase-adminsdk-fbsvc@muawanahku-15687.iam.gserviceaccount.com" });
const PROYEK = process.env.GCLOUD_PROJECT || "muawanahku-15687";
initializeApp();
const db = getFirestore(), fcm = getMessaging();
const log = (...a) => logger.info(a.map(x => (typeof x === "string" ? x : JSON.stringify(x))).join(" "));

// Kewajiban Google (v22.9) dibatalkan pengguna 29 Des 2026. Aturan database v22.9 dan HP yang belum memuat versi baru menganggap dokumen ini kosong = wajib,
// jadi ditulis "tidak wajib" sekali tiap fungsi menyala. Boleh dihapus setelah aturan v22.10 dipasang dan HP lama habis.
let bebas = false;
const bebaskanGoogle = async () => { if (bebas) return; try { await db.doc("mk_setelanMasuk/google").set({ wajib: false, mulai: 0, ts: Date.now() }); bebas = true; } catch (e) { log("Setelan Google gagal:", String(e.message || e).slice(0, 200)); } };

export const notifPutaran = onSchedule({ schedule: "every 5 minutes", timeZone: "Asia/Jakarta", timeoutSeconds: 330, retryCount: 0 }, async () => {
  const now = new Date();
  await bebaskanGoogle();
  await db.collection("mk_notifLog").doc(DETAK).set({ ts: now.getTime(), kat: "detak" });
  const hasil = await putaran({ db, fcm, I, now, log });
  log("Hasil putaran:", hasil);
  // v9.48 pemakaian database untuk Pantauan Aplikasi (Admin): tiap 3 jam, tidak mengganggu pengiriman notifikasi bila gagal
  if (now.getMinutes() < 5 && now.getHours() % 3 === 0) try {
    const { GoogleAuth } = await import("google-auth-library"), klien = await new GoogleAuth({ scopes: ["https://www.googleapis.com/auth/monitoring.read"] }).getClient();
    await catatPakaiGoogle({ db, now, log, ambil: pembacaMonitoring({ proyek: PROYEK, minta: async url => (await klien.request({ url })).data }) });
  } catch (e) { log("Pantauan biaya gagal:", String(e.message || e).slice(0, 200)); }
  // v27.7 pengingat sholat dikirim tepat 15 menit sebelumnya, bukan menunggu putaran berikutnya
  const t = I.tungguJelang(now);
  if (t) { await new Promise(ok => setTimeout(ok, Math.max(0, t + 1000 - Date.now()))); const kini = new Date(); await kirimEv({ db, fcm, I, ev: I.acaraJelang(kini), cols: { santriEdit: {} }, now: kini, log }); }
});

// Data master (ustadz, santri, asrama, …) untuk nama pengirim & penerima — disimpan di memori instans 30 menit
let master = null;
async function muatMaster() {
  if (master && Date.now() - master.ts < 30 * 60e3) return master.cols;
  const ambil = pembaca(db), cols = {};
  for (const c of [...KECIL, "santriEdit"]) cols[c] = await ambil(c);
  master = { ts: Date.now(), cols };
  return cols;
}
// Hitung notifikasi dengan aturan yang sama (inti.js), lalu ambil hanya yang berawalan `awalan` (kejadian ini saja).
async function kirimSegera(tambahan, awalan) {
  const now = new Date(), cols = { ...(await muatMaster()), ...tambahan };
  I.isiData(cols);
  const ev = I.acara(now).filter(e => e.kunci.startsWith(awalan));
  if (!ev.length) return;
  const n = await kirimEv({ db, fcm, I, ev, cols, now, log });
  log(`Segera (${awalan}): ${n} terkirim`);
}

export const notifPesan = onDocumentCreated({ document: "mk_dm/{id}", retry: false }, async ev => {
  const d = ev.data; if (!d) return;
  await kirimSegera({ dm: { [d.id]: dec(d.data()) } }, `dm:${d.id}`);
});

export const notifBalasan = onDocumentCreated({ document: "mk_kabarKomen/{id}", retry: false }, async ev => {
  const d = ev.data; if (!d) return; const c = dec(d.data());
  if (!c.balas) return; // komentar biasa tetap lewat putaran 5 menit (digabung per jam)
  const induk = await db.collection("mk_kabarKomen").doc(c.balas).get();
  await kirimSegera({ kabarKomen: { [d.id]: c, ...(induk.exists ? { [induk.id]: dec(induk.data()) } : {}) } }, `kabar-balas:${d.id}`);
});

// v9.45 permintaan daftar/masuk dengan Face ID atau sidik jari; jawabannya ditunggu HP, jadi boleh beberapa sekaligus
export const sidikJari = onDocumentCreated({ document: "mk_sidikMinta/{uid}/m/{id}", retry: false, concurrency: 20, maxInstances: 3, timeoutSeconds: 30 }, async ev => {
  await olahSidik({ db, uid: ev.params.uid, id: ev.params.id, log });
});

export const masukGoogle = onDocumentCreated({ document: "mk_googleMinta/{uid}/m/{id}", retry: false, concurrency: 20, maxInstances: 3, timeoutSeconds: 30 }, async ev => {
  await olahGoogle({ db, uid: ev.params.uid, id: ev.params.id, periksaToken: t => getAuth().verifyIdToken(t), log });
});

const kirimEmailSandi = pengirimFirebase({ proyek: PROYEK, kunci: FIREBASE_CONFIG.apiKey, minta: async o => { const { GoogleAuth } = await import("google-auth-library"); return (await new GoogleAuth({ scopes: ["https://www.googleapis.com/auth/cloud-platform"] }).getClient()).request(o); } });
export const sandiEmail = onDocumentCreated({ document: "mk_sandiMinta/{uid}/m/{id}", retry: false, concurrency: 20, maxInstances: 3, timeoutSeconds: 60 }, async ev => {
  await olahSandi({ db, auth: getAuth(), kirimEmail: kirimEmailSandi, uid: ev.params.uid, id: ev.params.id, log });
});

// v28.7 satu pemicu per koleksi (KOL_ARSIP di tools/notif/ubah_lama.mjs). Catatan yang masih baru tidak menulis apa-apa. Dicoba ulang bila gagal: penandanya tidak boleh hilang.
const pemicuLama = kol => onDocumentWritten({ document: `mk_${kol}/{id}`, retry: true, concurrency: 20, maxInstances: 2, timeoutSeconds: 30 }, ev =>
  catatUbahLama({ db, kol, id: ev.params.id, lama: ev.data && ev.data.before.exists ? ev.data.before.data() : null, baru: ev.data && ev.data.after.exists ? ev.data.after.data() : null }));
export const ubahLamaSetoran = pemicuLama("setoran"), ubahLamaAbsenHalaqah = pemicuLama("absenHalaqah"), ubahLamaAbsenKelas = pemicuLama("absenKelas"), ubahLamaMotd = pemicuLama("motd"),
  ubahLamaMutabaah = pemicuLama("mutabaah"), ubahLamaKhidmah = pemicuLama("khidmah"), ubahLamaIzin = pemicuLama("izin");

export const rawatHarian = onSchedule({ schedule: "10 3 * * *", timeZone: "Asia/Jakarta", timeoutSeconds: 300, retryCount: 0 }, async () => {
  await pindahkanFoto({ db, bucket: getStorage().bucket(), log });
});

// Rem darurat anggaran. Budget di Google Cloud Billing mengirim pesan ke topik Pub/Sub "anggaran-mq".
// Penagihan proyek HANYA dimatikan bila REM_AKTIF=ya (functions/.env) dan biaya ≥ jumlah anggaran.
// Akibatnya: fitur Blaze (Functions, Storage, AI berbayar) berhenti; aplikasi tetap jalan memakai jatah gratis Firestore.
export const remAnggaran = onMessagePublished({ topic: "anggaran-mq", retry: false }, async ev => {
  const d = ev.data.message.json || {}, biaya = Number(d.costAmount || 0), batas = Number(d.budgetAmount || 0);
  log(`Anggaran: biaya ${biaya} dari ${batas} ${d.currencyCode || ""}`);
  // v9.48 tagihan dicatat untuk Pantauan Aplikasi; Admin diberi tahu saat melewati 50, 80, dan 100 persen anggaran
  try { const now = new Date(), lewat = await catatTagihan({ db, d, now });
    if (lewat) { const cols = { ...(await muatMaster()) }; I.isiData(cols); await kirimEv({ db, fcm, I, ev: I.acaraBiaya(lewat, biaya, batas, d.currencyCode, now), cols, now, log }); } }
  catch (e) { log("Tagihan belum tercatat:", String(e.message || e).slice(0, 200)); }
  if (process.env.REM_AKTIF !== "ya" || !batas || biaya < batas) return;
  const { GoogleAuth } = await import("google-auth-library");
  const proyek = PROYEK, klien = await new GoogleAuth({ scopes: ["https://www.googleapis.com/auth/cloud-billing"] }).getClient();
  const info = await klien.request({ url: `https://cloudbilling.googleapis.com/v1/projects/${proyek}/billingInfo` });
  if (!info.data.billingEnabled) return log("Penagihan sudah mati.");
  await klien.request({ url: `https://cloudbilling.googleapis.com/v1/projects/${proyek}/billingInfo`, method: "PUT", data: { billingAccountName: "" } });
  logger.warn("REM DARURAT: penagihan proyek dimatikan karena biaya melewati anggaran.");
});
