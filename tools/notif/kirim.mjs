// Pengirim notifikasi MuawanahQu — dijalankan GitHub Actions tiap 5 menit (04.00–22.00 WIB).
// Rahasia: FIREBASE_SA (isi JSON service account Firebase) di GitHub → Settings → Secrets → Actions.
// Mode uji (tanpa Firebase): node tools/notif/kirim.mjs --uji data.json "2026-11-30T05:16:00"
import { build } from "esbuild";
import { readFileSync, existsSync, writeFileSync } from "fs";
import { fileURLToPath, pathToFileURL } from "url";
import { dirname, join } from "path";

const DIR = dirname(fileURLToPath(import.meta.url)), BUNDEL = join(DIR, ".inti.mjs");
const SHIM = `globalThis.window ??= globalThis; globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
try { if (!globalThis.navigator) globalThis.navigator = { onLine: true, userAgent: "node" }; } catch (e) {}
globalThis.location ??= { hostname: "server", protocol: "https:", origin: "", pathname: "/" };`;
await build({ entryPoints: [join(DIR, "inti.js")], bundle: true, platform: "node", format: "esm", outfile: BUNDEL, banner: { js: SHIM }, logLevel: "error" });
const I = await import(pathToFileURL(BUNDEL).href + "?v=" + Date.now());

// dekode format penyimpanan aplikasi (array bersarang disimpan sebagai { _arr: [...] })
const dec = v => (Array.isArray(v) ? v.map(dec) : v && typeof v === "object" ? (Object.keys(v).length === 1 && Array.isArray(v._arr) ? dec(v._arr) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, dec(x)]))) : v);
const KECIL = ["staffEdit", "asramaEdit", "halaqahEdit", "jadwal", "kalender", "mutLibur"];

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
const ambil = async (col, q) => { const snap = await (q ? q(db.collection("mk_" + col)) : db.collection("mk_" + col)).get(); const o = {}; snap.forEach(d => (o[d.id] = dec(d.data()))); return o; };

// 1) data: koleksi kecil penuh + data hari ini saja
const cols = {};
// v5.91 hemat kuota: data master yang jarang berubah (ustadz, asrama, halaqah, jadwal) dibaca ulang paling cepat tiap 30 menit
// (disimpan sementara di mesin pengirim selama satu putaran); kalender & libur tetap dibaca setiap 5 menit.
const SIMPAN_KECIL = "/tmp/mq_kecil.json", JEDA_KECIL = 30 * 60e3;
try { let lama = null; try { lama = JSON.parse(readFileSync(SIMPAN_KECIL, "utf8")); } catch (e) { }
  const pakaiLama = lama && Date.now() - lama.ts < JEDA_KECIL && !process.argv.includes("--segar");
  for (const c of KECIL) cols[c] = pakaiLama && c !== "kalender" && c !== "mutLibur" && lama.cols[c] ? lama.cols[c] : await ambil(c);
  if (!pakaiLama) try { writeFileSync(SIMPAN_KECIL, JSON.stringify({ ts: Date.now(), cols })); } catch (e) { } }
catch (e) { console.log("Belum bisa membaca database:", String(e.message || e).slice(0, 300)); process.exit(0); }
I.isiData(cols);
const T = I.hariIni();
try { const jml = (await db.collection("mk_pushToken").count().get()).data().count; console.log(`Terhubung ke database. HP terdaftar: ${jml}. Kunci Web Push: ${(cols.kalender.setelan || {}).vapid ? "sudah diisi" : "BELUM diisi"}. Hari ${T}.`); } catch (e) { console.log("Cek pendaftaran HP gagal:", e.message); }
for (const c of ["absenHalaqah", "absenKelas", "izinGuru"]) cols[c] = await ambil(c, r => r.where("tanggal", "==", T));
cols.izin = await ambil("izin", r => r.where("status", "==", "aktif"));
// kejadian baru 20 menit terakhir (izin, santri kembali, BAP, izin guru, setoran tasmi')
const sejak = now.getTime() - 20 * 60e3, sejakIso = new Date(sejak).toISOString();
const baruIzin = await ambil("izin", r => r.where("ts", ">=", sejak)), kembali = await ambil("izin", r => r.where("kembaliAktual", ">=", sejakIso));
cols.izin = { ...cols.izin, ...baruIzin, ...kembali };
cols.bap = await ambil("bap", r => r.where("ts", ">=", sejak));
try { cols.izinAju = { ...(await ambil("izinAju", r => r.where("ts", ">=", sejak))), ...(await ambil("izinAju", r => r.where("putusan.ts", ">=", sejak))) }; } catch (e) { console.warn("Lewati izinAju:", e.code || e.message); cols.izinAju = {}; }
cols.izinGuru = { ...cols.izinGuru, ...(await ambil("izinGuru", r => r.where("ts", ">=", sejak))) };
cols.setoran = await ambil("setoran", r => r.where("ts", ">=", sejak));
try { cols.dm = await ambil("dm", r => r.where("ts", ">=", sejak)); } catch (e) { console.warn("Lewati pesan (dm):", e.code || e.message); cols.dm = {}; }
// v5.63 Kabar Pondok: album, story, komentar, ❤ komentar, Barakallah baru (+ dokumen rujukannya: komentar induk, setoran kabar)
// galat tetap dicatat di log Actions agar notifikasi yang terlewat bisa ditelusuri (indeks belum dibuat, izin, dll.)
const coba = async (c, q) => { try { return await ambil(c, q); } catch (e) { console.warn("Lewati " + c + ":", e.code || e.message); return {}; } };
cols.simakRumah = await coba("simakRumah", r => r.where("ts", ">=", sejak)); cols.album = await coba("album", r => r.where("ts", ">=", sejak)); cols.story = await coba("story", r => r.where("ts", ">=", sejak));
cols.kabarKomen = await coba("kabarKomen", r => r.where("ts", ">=", sejak)); cols.komenSuka = await coba("komenSuka", r => r.where("ts", ">=", sejak)); cols.kabarReaksi = await coba("kabarReaksi", r => r.where("ts", ">=", sejak));
{ const perlu = new Set([...Object.values(cols.kabarKomen).map(c => c.balas), ...Object.values(cols.komenSuka).map(x => x.komen)].filter(id => id && !cols.kabarKomen[id]));
  if (perlu.size) (await db.getAll(...[...perlu].slice(0, 200).map(id => db.collection("mk_kabarKomen").doc(id)))).forEach(d => { if (d.exists) cols.kabarKomen[d.id] = dec(d.data()); });
  const rujuk = new Set([...Object.values(cols.kabarReaksi).map(x => x.kabar), ...Object.values(cols.kabarKomen).map(x => x.kabar)].map(k => (String(k || "").match(/^(?:tasmi|khatam)-(.+)$/) || [])[1]).filter(id => id && !cols.setoran[id]));
  if (rujuk.size) (await db.getAll(...[...rujuk].slice(0, 200).map(id => db.collection("mk_setoran").doc(id)))).forEach(d => { if (d.exists) cols.setoran[d.id] = dec(d.data()); }); }
const adaKabar = ["album", "story", "kabarKomen", "komenSuka", "kabarReaksi"].some(c => Object.keys(cols[c]).length);
const adaBaru = Object.keys(baruIzin).length + Object.keys(kembali).length + Object.keys(cols.bap).length + Object.keys(cols.setoran).length + Object.keys(cols.dm).length + Object.keys(cols.izinAju).length + Object.keys(cols.simakRumah || {}).length > 0 || adaKabar;
cols.pengumuman = await ambil("pengumuman", r => r.orderBy("ts", "desc").limit(5));
const uji = await ambil("ujiNotif");
I.isiData(cols);
if (adaBaru || I.perluSantri(now)) { cols.santriEdit = await ambil("santriEdit"); cols.mutabaah = await ambil("mutabaah", r => r.where("tanggal", "==", T)); }
// milad: sekali sehari begitu jendela 06.00–21.59 terbuka; penanda mk_notifLog/milad_<T> mencegah membaca profil tiap 5 menit
const miladRef = db.collection("mk_notifLog").doc("milad_" + T), cekMilad = I.perluProfil(now) && !(await miladRef.get()).exists;
if (cekMilad) { cols.profil = {}; (await db.collection("mk_profil").select("tglLahir").get()).forEach(d => (cols.profil[d.id] = d.data())); if (!cols.santriEdit) cols.santriEdit = await ambil("santriEdit"); }
if (I.perluSetoran(now)) cols.setoran = { ...cols.setoran, ...(await ambil("setoran", r => r.where("tanggal", "==", T))) };
I.isiData(cols);

// 2) notifikasi yang seharusnya terkirim, dikurangi yang sudah pernah terkirim
let ev = I.acara(now);
// permintaan uji dari layar Notifikasi: kirim langsung ke akun peminta, lalu hapus permintaannya
Object.entries(uji).forEach(([id, u]) => ev.push({ kunci: `uji:${id}`, kat: "info", penerima: [{ jenis: u.jenis, uid: u.uid }], judul: "Uji dari server berhasil ✓", isi: `Notifikasi MuawanahQu sampai ke HP ini (${now.toLocaleTimeString("id-ID", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit" })}). Pengingat & info akan muncul seperti ini.`, buka: { s: "kotakNotif" } }));
// v5.75 (keputusan pengguna): SEMUA posting Kabar (album foto, Barakallah, komentar, ❤ komentar, bagikan/simpan) dihapus setelah 2,5 tahun (913 hari);
// Pesan (DM) & pengajuan izin lama tetap 60 hari. Sekali sehari, pukul 03.00–03.04 WIB.
const SIMPAN_KABAR = 913;
if (now.getHours() === 3 && now.getMinutes() < 5) {
  for (const col of ["mk_kabarReaksi", "mk_kabarKomen", "mk_komenSuka", "mk_kabarAksi", "mk_album", "mk_albumFoto", "mk_izinAju", "mk_dm"]) { // sorotan TIDAK dihapus (permanen)
    const hari = ["mk_izinAju", "mk_dm"].includes(col) ? 60 : SIMPAN_KABAR;
    try { const lama = (await db.collection(col).where("ts", "<", now.getTime() - hari * 864e5).limit(450).get()).docs;
      if (lama.length) { const bk = db.batch(); lama.forEach(d => bk.delete(d.ref)); await bk.commit(); console.log(`Data lama dihapus dari ${col}: ${lama.length}`); } }
    catch (e) { console.log("Gagal membersihkan " + col + ":", String(e.message || e).slice(0, 160)); }
  }
}
// v5.97 hemat kuota tahap 2: titik awal hafalan per santri (mk_hafalanTitik) — dibaca aplikasi agar cukup mengunduh setoran sejak awal semester lalu.
// Sekali sehari 03.00 WIB: dihitung penuh (membaca setoran lama) hanya bila ada santri/tanggal titik yang belum punya titik, atau tiap Ahad (menangkap koreksi data lama).
if ((now.getHours() === 3 && now.getMinutes() < 5) || process.argv.includes("--titik")) {
  try {
    const tg = I.tanggalTitik();
    if (tg.length) {
      const ada = await ambil("hafalanTitik"), santri = cols.santriEdit || (await ambil("santriEdit"));
      I.isiData({ santriEdit: santri });
      const ids = I.idSantri(), kurang = ids.some(id => !ada[id] || !ada[id].titik || tg.some(b => !ada[id].titik[b]));
      if (kurang || now.getDay() === 0 || process.argv.includes("--titik")) {
        I.isiData({ setoran: await ambil("setoran", r => r.where("tanggal", "<", tg[tg.length - 1])), dataAwal: await ambil("dataAwal") });
        const hasil = I.titikSemua(tg), daftar = Object.entries(hasil), buang = Object.keys(ada).filter(id => !hasil[id]);
        for (let i = 0; i < daftar.length; i += 400) { const bt = db.batch(); daftar.slice(i, i + 400).forEach(([id, titik]) => bt.set(db.collection("mk_hafalanTitik").doc(id), { titik, ts: now.getTime() })); await bt.commit(); }
        if (buang.length) { const bt = db.batch(); buang.slice(0, 400).forEach(id => bt.delete(db.collection("mk_hafalanTitik").doc(id))); await bt.commit(); }
        console.log(`Titik awal hafalan diperbarui: ${daftar.length} santri, tanggal ${tg.join(", ")}${buang.length ? `, dihapus ${buang.length}` : ""}.`);
        I.isiData({ setoran: cols.setoran || {}, dataAwal: cols.dataAwal || {} });
      }
      I.isiData({ santriEdit: cols.santriEdit || {} });
    }
  } catch (e) { console.log("Gagal menyiapkan titik awal hafalan:", String(e.message || e).slice(0, 200)); }
}
// Story Pondok kedaluwarsa (24 jam) dihapus setiap putaran, beserta catatan "dilihat"-nya (umur > 2 hari)
try {
  const habis = await db.collection("mk_story").where("exp", "<", now.getTime()).limit(200).get();
  const lihat = await db.collection("mk_storyLihat").where("ts", "<", now.getTime() - 2 * 864e5).limit(400).get();
  if (!habis.empty || !lihat.empty) { const bk = db.batch(); habis.forEach(d => bk.delete(d.ref)); lihat.forEach(d => bk.delete(d.ref)); await bk.commit(); console.log(`Story kedaluwarsa dihapus: ${habis.size}, catatan dilihat: ${lihat.size}`); }
} catch (e) { console.log("Gagal membersihkan story:", String(e.message || e).slice(0, 160)); }
if (Object.keys(uji).length) { const bu = db.batch(); Object.keys(uji).forEach(id => bu.delete(db.collection("mk_ujiNotif").doc(id))); await bu.commit(); }
const tandaiMilad = async () => { if (cekMilad) await miladRef.set({ ts: now.getTime(), kat: "milad" }); };
if (!ev.length) { await tandaiMilad(); console.log("Tidak ada notifikasi saat ini."); process.exit(0); }
const idLog = k => k.replace(/[\/]/g, "_");
const sudah = await db.getAll(...ev.map(e => db.collection("mk_notifLog").doc(idLog(e.kunci))));
ev = ev.filter((e, i) => !sudah[i].exists);
if (!ev.length) { await tandaiMilad(); console.log("Semua sudah terkirim sebelumnya."); process.exit(0); }

// 3) alamat HP + pilihan kategori
const tok = []; (await db.collection("mk_pushToken").get()).forEach(d => tok.push({ id: d.id, ...d.data() }));
const cocok = (t, p) => (p.semua ? t.jenis === p.semua : t.jenis === p.jenis && t.uid === p.uid);
const pesan = [];
// semua notifikasi dikirim (tanpa pilihan kategori). Satu HP bisa terdaftar untuk beberapa akun:
// tiap notifikasi dikirim SEKALI per HP; bila HP memegang >1 akun, judul diberi nama akun tujuannya.
const akunPerToken = new Map(); tok.forEach(t => { if (!akunPerToken.has(t.token)) akunPerToken.set(t.token, new Set()); akunPerToken.get(t.token).add(t.jenis + ":" + t.uid); });
ev.forEach(e => { const per = new Map(); tok.filter(t => e.penerima.some(p => cocok(t, p))).forEach(t => { if (!per.has(t.token)) per.set(t.token, []); per.get(t.token).push(t); });
  per.forEach((ts, token) => { const banyak = akunPerToken.get(token).size > 1, umum = e.penerima.some(p => p.semua);
    const label = banyak && !umum ? ts.map(t => I.namaAkun(t.jenis, t.uid)).join(", ") : "";
    pesan.push({ e: label ? { ...e, judul: `${e.judul} · ${label}` } : e, t: ts[0] }); }); });
console.log(`${ev.length} notifikasi baru, ${pesan.length} kiriman ke HP.`);

// 4) kirim (data saja: tampilan diatur service worker aplikasi)
const gagalHapus = new Set();
for (let i = 0; i < pesan.length; i += 400) {
  const potong = pesan.slice(i, i + 400);
  const r = await fcm.sendEach(potong.map(({ e, t }) => ({ token: t.token,
    data: { judul: e.judul, isi: e.isi, tag: e.kunci, c: e.kat, buka: e.buka ? JSON.stringify(e.buka) : "" },
    webpush: { headers: { Urgency: "high", TTL: String(e.kat === "sholat" ? 1800 : e.kat === "kbm" ? 3 * 3600 : 24 * 3600) } } })));
  r.responses.forEach((x, j) => { if (!x.success) { const kode = (x.error && x.error.code) || ""; console.log("gagal:", kode); if (/registration-token-not-registered|invalid-registration-token|invalid-argument/.test(kode)) tok.filter(x => x.token === potong[j].t.token).forEach(x => gagalHapus.add(x.id)); } });
}
// 5a) kotak notifikasi di aplikasi (riwayat seperti aplikasi asli): satu dokumen per akun, 60 terbaru
try {
  if (!cols.santriEdit) { cols.santriEdit = await ambil("santriEdit"); I.isiData(cols); }
  const akun = I.semuaAkun(), perUid = new Map();
  ev.forEach(e => { const item = { k: e.kunci, j: e.judul, i: e.isi, b: e.buka ? JSON.stringify(e.buka) : "", c: e.kat, t: now.getTime() };
    const uids = new Set(); e.penerima.forEach(p => { if (p.semua === "staff") akun.staff.forEach(u => uids.add(u)); else if (p.semua === "wali") akun.wali.forEach(u => uids.add(u)); else if (p.jenis === "staff") uids.add(p.uid); else if (p.jenis === "wali") uids.add("w_" + p.uid); });
    uids.forEach(u => { if (!perUid.has(u)) perUid.set(u, []); perUid.get(u).push(item); }); });
  const uids = [...perUid.keys()];
  for (let i = 0; i < uids.length; i += 300) {
    const pot = uids.slice(i, i + 300), refs = pot.map(u => db.collection("mk_kotak").doc(u)), snaps = await db.getAll(...refs), bt = db.batch();
    snaps.forEach((s, j) => { const lama = (s.exists && s.data().item) || [], baru = perUid.get(pot[j]); bt.set(refs[j], { item: [...baru.reverse(), ...lama.filter(x => !baru.some(y => y.k === x.k))].slice(0, 60), ts: now.getTime() }); });
    await bt.commit();
  }
  console.log(`Kotak notifikasi diperbarui untuk ${uids.length} akun.`);
} catch (e) { console.log("Kotak notifikasi gagal:", e.message); }
// 5) catat terkirim (anti dobel) + bersihkan alamat HP yang sudah tidak berlaku
const b = db.batch(); if (cekMilad) b.set(miladRef, { ts: now.getTime(), kat: "milad" }); ev.forEach(e => b.set(db.collection("mk_notifLog").doc(idLog(e.kunci)), { ts: now.getTime(), kat: e.kat }));
gagalHapus.forEach(id => b.delete(db.collection("mk_pushToken").doc(id)));
await b.commit();
// bersihkan catatan lama (> 3 hari) sesekali
if (now.getMinutes() < 5 && now.getHours() === 4) { const lama = await db.collection("mk_notifLog").where("ts", "<", now.getTime() - 3 * 864e5).limit(400).get(); const bb = db.batch(); lama.forEach(d => bb.delete(d.ref)); if (!lama.empty) await bb.commit(); }
console.log("Selesai.", gagalHapus.size ? `${gagalHapus.size} alamat HP lama dihapus.` : "");
process.exit(0);
