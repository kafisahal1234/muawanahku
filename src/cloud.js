// Sinkron antarperangkat di luar Claude (misal GitHub Pages) lewat Firebase Firestore.
// Isi FIREBASE_CONFIG dengan konfigurasi proyek Firebase pondok (Project settings → Your apps → Web app).
// Bila kosong, aplikasi memakai penyimpanan browser (tidak sinkron antarperangkat).
export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyAlbrPGcntByPXrXrT9IYZNs58R3p61bZ8",
  authDomain: "muawanahku-15687.firebaseapp.com",
  projectId: "muawanahku-15687",
  storageBucket: "muawanahku-15687.firebasestorage.app",
  messagingSenderId: "520791575014",
  appId: "1:520791575014:web:a051c5bc28993ebb9dae27",
};
/* contoh:
export const FIREBASE_CONFIG = { apiKey: "…", authDomain: "muawanahku.firebaseapp.com", projectId: "muawanahku", appId: "…" };
*/
// Kunci situs reCAPTCHA Enterprise (Google Cloud: Fraud Defense) untuk App Check (kunci publik, aman ditaruh di kode).
// Kosong = App Check tidak dipakai. Di Firebase Console → App Check, aplikasi web didaftarkan dengan penyedia yang sama.
export const RECAPTCHA_SITE_KEY = "6Lf_niouAAAAAKFfLbbhqqlEmbb_8rvdO5eSYM4K";
// Token debug App Check HANYA untuk uji di komputer sendiri (localhost). Jangan pernah dipakai di situs pondok:
// repo ini publik, jadi token debug yang dipakai di produksi = siapa pun bisa melewati App Check.
const LOKAL = typeof location !== "undefined" && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
export const APPCHECK_TOKEN = LOKAL ? (typeof localStorage !== "undefined" && localStorage.getItem("mq:appcheck-debug")) || "" : "";
export const V = "13.4.0", imp = new Function("u", "return import(u)");
let APP = null, FS = null, DB = null, AUTH = null, BERSIHKAN = null;
// ---- Sesi masuk (mk_sesi/{uid}) ----
// Aturan database hanya membuka data pondok untuk perangkat yang punya sesi sah: dibuat saat ustadz/wali masuk dan
// diperiksa di server (sidik kata sandi / kode akses). Penulisan sesi menunggu konfirmasi server, bukan antrean HP.
const batasWaktu = (p, ms, pesan) => Promise.race([p, new Promise((_, r) => setTimeout(() => r(Object.assign(new Error(pesan), { code: "timeout" })), ms))]);
export const uidKu = () => (AUTH && AUTH.currentUser ? AUTH.currentUser.uid : null);
async function pastikanAuth() {
  for (let i = 0; i < 40 && AUTH && !AUTH.currentUser; i++) await new Promise(r => setTimeout(r, 250));
  if (!uidKu()) throw Object.assign(new Error("Belum tersambung ke database pondok. Periksa internet lalu coba lagi."), { code: "offline" });
}
// v26.3 `nanti` diisi = sesi yang tersimpan di HP langsung dipakai (data tampil tanpa menunggu server), lalu dicocokkan dengan server di
// belakang layar dan hasilnya diberikan ke nanti(sesi server, atau null bila sudah tidak sah). Aturan database tetap memeriksa sesi di server.
export async function bacaSesi(nanti) {
  if (!DB) return null; await pastikanAuth();
  const ref = FS.doc(DB, "mk_sesi", uidKu());
  const dariHP = async () => { try { const s = await FS.getDocFromCache(ref); return s.exists() ? s.data() : null; } catch (e2) { return null; } };
  // v5.60: tanpa sinyal → langsung pakai sesi yang tersimpan di HP (tidak menunggu 9 detik)
  if (typeof navigator !== "undefined" && navigator.onLine === false) { const s = await dariHP(); if (s) return s; }
  if (nanti) { const s = await dariHP(); if (s) { FS.getDocFromServer(ref).then(x => nanti(x.exists() ? x.data() : null), e => { if (/permission/i.test(String(e && e.code))) nanti(null); }); return s; } }
  try { const s = await batasWaktu(FS.getDocFromServer(ref), 6000, "timeout"); return s.exists() ? s.data() : null; }
  catch (e) { if (/permission/i.test(String(e && e.code))) return null; return dariHP(); }
}
export async function tulisSesi(data) {
  if (!DB) throw Object.assign(new Error("Belum tersambung ke database pondok."), { code: "offline" });
  await pastikanAuth();
  await batasWaktu(FS.setDoc(FS.doc(DB, "mk_sesi", uidKu()), { ...data, ts: Date.now() }), 15000, "Koneksi lambat. Coba lagi saat sinyal lebih baik.");
}
// v9.30 penanda "hapus salinan data di perangkat ini" (dipasang saat keluar akun, dilepas bila masuk lagi)
const BERSIH = "mq:bersih-simpanan";
const perluBersih = () => { try { const u = JSON.parse(localStorage.getItem("mk_user") || "null"); return localStorage.getItem(BERSIH) === "1" && (!u || u.kind === "tamu"); } catch (e) { return false; } };
export function tandaiBersih(ya) { try { ya ? localStorage.setItem(BERSIH, "1") : localStorage.removeItem(BERSIH); } catch (e) { } }
export const bersihkanSimpanan = async () => { try { return BERSIHKAN ? await BERSIHKAN() : false; } catch (e) { return false; } };
export const tertundaBersih = () => { try { return localStorage.getItem(BERSIH) === "tunda"; } catch (e) { return false; } };
export function tundaBersih() { try { localStorage.setItem(BERSIH, "tunda"); } catch (e) { } } // keluar saat luring: menunggu tulisan terkirim
// semua tulisan yang disimpan di HP sudah sampai di server? (bila belum, simpanan tidak boleh dihapus)
export async function sudahTerkirim() { try { if (!DB || navigator.onLine === false) return false; await batasWaktu(FS.waitForPendingWrites(DB), 2500, "timeout"); return true; } catch (e) { return false; } }
export const uidPerangkat = () => uidKu();
export async function hapusSesi() { try { if (DB && uidKu()) await batasWaktu(FS.deleteDoc(FS.doc(DB, "mk_sesi", uidKu())), 6000, "timeout"); } catch (e) { } }
// Daftar kode akses wali di server (mk_kodeWali/{kode} = {santri}); diselaraskan dari akun staf
export async function selaraskanKodeWali(peta) {
  if (!DB) return 0;
  const snap = await FS.getDocsFromServer(FS.collection(DB, "mk_kodeWali")), ada = {};
  snap.docs.forEach(x => { ada[x.id] = (x.data() || {}).santri; });
  let n = 0;
  for (const [k, sid] of Object.entries(peta)) if (ada[k] !== sid) { await FS.setDoc(FS.doc(DB, "mk_kodeWali", k), { santri: sid }); n++; }
  for (const k of Object.keys(ada)) if (!(k in peta)) { await FS.deleteDoc(FS.doc(DB, "mk_kodeWali", k)); n++; }
  return n;
}
// v5.93 wali: id santri dibaca dari dokumen kode akses sendiri (aturan hanya membuka dokumen kode sesi ini)
export async function santriDariKode(k) {
  if (!DB || !k) return "";
  const x = await batasWaktu(FS.getDoc(FS.doc(DB, "mk_kodeWali", k)), 8000, "timeout");
  return x && x.exists() ? String((x.data() || {}).santri || "") : "";
}
// v5.93 data ringkas santri (mk_santriRingkas) untuk akun wali: diselaraskan dari akun staf, hanya dokumen yang berubah
export async function selaraskanRingkas(peta) {
  if (!DB) return 0;
  const snap = await FS.getDocsFromServer(FS.collection(DB, "mk_santriRingkas")), ada = {};
  snap.docs.forEach(x => { const { ts, ...r } = x.data() || {}; ada[x.id] = JSON.stringify(Object.keys(r).sort().map(k => [k, r[k]])); });
  let n = 0;
  for (const [id, r] of Object.entries(peta)) if (ada[id] !== JSON.stringify(Object.keys(r).sort().map(k => [k, r[k]]))) { await FS.setDoc(FS.doc(DB, "mk_santriRingkas", id), { ...r, ts: Date.now() }); n++; }
  for (const id of Object.keys(ada)) if (!(id in peta)) { await FS.deleteDoc(FS.doc(DB, "mk_santriRingkas", id)); n++; }
  return n;
}
// v5.93 salinan status akun (dihapus/nonaktif) di profil staf agar akun lain tahu tanpa membaca mk_akun (sidik sandi)
export async function tandaiStatusStaf(id, st) { if (!DB) return; await FS.setDoc(FS.doc(DB, "mk_staffEdit", id), { hapus: st.hapus ? true : FS.deleteField(), nonaktif: st.nonaktif ? true : FS.deleteField() }, { merge: true }); }
// v5.93 pasang kode akses baru (3 angka acak) tanpa menimpa kolom lain dokumen santri
export async function pasangKodeSantri(id, kode) { if (!DB) return; await FS.setDoc(FS.doc(DB, "mk_santriEdit", id), { kode }, { merge: true }); }
export const firebaseApp = () => APP;
// ---- Cloud Storage (paket Blaze): foto story/album/sorotan & video Beranda disimpan sebagai berkas, dokumen hanya memuat alamatnya ----
// Bila Storage belum aktif / gagal (mis. masih paket Spark), kembalikan null → pemanggil memakai cara lama (data URL di dokumen).
export const ALAMAT_STORAGE = "https://firebasestorage.googleapis.com/v0/b/";
let ST = null;
async function storage() {
  if (!APP || !FIREBASE_CONFIG.storageBucket || (typeof self !== "undefined" && self.__MQ_EMU)) return null;
  if (!ST) ST = imp(`https://www.gstatic.com/firebasejs/${V}/firebase-storage.js`).then(m => ({ m, s: m.getStorage(APP) })).catch(e => { ST = null; throw e; });
  return ST;
}
const keBlob = async src => (src instanceof Blob ? src : await (await fetch(src)).blob());
export async function unggahBerkas(jalur, src, jenis, meta) {
  try {
    if (typeof navigator !== "undefined" && navigator.onLine === false) return null;
    const st = await storage(); if (!st || !uidKu()) return null;
    const blob = await keBlob(src), ref = st.m.ref(st.s, jalur);
    await batasWaktu(st.m.uploadBytes(ref, blob, { contentType: jenis || blob.type || "image/jpeg", cacheControl: "public, max-age=31536000, immutable", ...(meta ? { customMetadata: meta } : {}) }), 60000, "timeout");
    return await st.m.getDownloadURL(ref);
  } catch (e) { console.warn("Unggah ke Storage gagal, memakai cara lama", e && (e.code || e.message)); return null; }
}
// v6.80 berkas besar (PDF Buku Iqra/Tajwid): unggah bertahap dengan kemajuan; gagal → lempar galat (pemanggil memberi tahu pengguna)
export async function unggahBesar(jalur, blob, jenis, kemajuan, meta) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) throw Object.assign(new Error("offline"), { code: "offline" });
  const st = await storage(); if (!st || !uidKu()) throw Object.assign(new Error("storage"), { code: "storage" });
  const ref = st.m.ref(st.s, jalur), tugas = st.m.uploadBytesResumable(ref, blob, { contentType: jenis, cacheControl: "public, max-age=31536000, immutable", ...(meta ? { customMetadata: meta } : {}) });
  await new Promise((ok, no) => tugas.on("state_changed", s => kemajuan && kemajuan(s.totalBytes ? s.bytesTransferred / s.totalBytes : 0), no, ok));
  return await st.m.getDownloadURL(ref);
}
export async function hapusBerkas(url) {
  try { if (!url || !String(url).startsWith(ALAMAT_STORAGE)) return; const st = await storage(); if (st) await st.m.deleteObject(st.m.ref(st.s, url)); } catch (e) { }
}
// berkas beralamat tetap (mis. adzan/subuh); gagal → lempar galat
export async function hapusJalur(jalur) { const st = await storage(); if (!st || !uidKu()) throw Object.assign(new Error("storage"), { code: "storage" }); await st.m.deleteObject(st.m.ref(st.s, jalur)); }
export const diStorage = url => typeof url === "string" && url.startsWith(ALAMAT_STORAGE);
// Firestore tidak menerima array di dalam array (misal ajar: [["it","9A"]]): dibungkus saat simpan, dibuka saat baca
const enc = v => (v instanceof Date ? v : Array.isArray(v) ? v.map(x => (Array.isArray(x) ? { _arr: enc(x) } : enc(x))) : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === "hapusPada" && typeof x === "number" ? new Date(x) : enc(x)])) : v);
// "hapusPada" (angka ms di aplikasi) disimpan sebagai Timestamp agar dihapus otomatis oleh kebijakan TTL Firestore
const dec = v => (Array.isArray(v) ? v.map(dec) : v && typeof v === "object" ? (typeof v.toMillis === "function" ? v.toMillis() : Object.keys(v).length === 1 && Array.isArray(v._arr) ? dec(v._arr) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, dec(x)]))) : v);
// v19.8 penanda "hapus kolom ini" untuk tulisan sebagian (put … {gabung: true}); di Firestore menjadi deleteField()
export const HAPUS = "__mq_hapus__";
// v26.3 hasil pendengar: dokumen yang tidak berubah tidak dibaca ulang (dulu satu simpanan membuat ribuan catatan diolah lagi).
// berubah = false: hanya keterangan kirim/simpan yang berganti, isinya sama.
export function pembaca() {
  const isi = new Map(); let pertama = true;
  return snap => {
    const ub = snap.docChanges(), berubah = pertama || ub.length > 0; pertama = false;
    ub.forEach(x => isi.delete(x.doc.id));
    const baca = x => { let v = isi.get(x.id); if (!v) { v = dec(x.data()); isi.set(x.id, v); } return v; };
    let docs = null;
    return { berubah, metadata: { fromCache: snap.metadata.fromCache }, get docs() { return docs || (docs = snap.docs.map(x => ({ id: x.id, data: () => baca(x) }))); } };
  };
}
// v26.3 sinyal lemah: saat dibuka, Firebase memeriksa akun ke internet dan menahan semua data (juga yang sudah ada di HP) sampai terjawab.
// Pemeriksaan itu dibatasi 3 detik; lewat dari itu dianggap tanpa sinyal, akun di HP tetap dipakai, dan diperiksa lagi kemudian.
export async function batasiPeriksaAkun(kerja, ms = 3000) {
  const asli = self.fetch, habis = Date.now() + ms;
  const ganti = function (u, o) {
    const p = asli.call(self, u, o); if (!/accounts:lookup|securetoken\.googleapis\.com/.test(String((u && u.url) || u))) return p;
    return Promise.race([p, new Promise((_, no) => setTimeout(() => no(new TypeError("sinyal lemah")), Math.max(0, habis - Date.now())))]);
  };
  self.fetch = ganti; try { return await kerja(); } finally { if (self.fetch === ganti) self.fetch = asli; }
}
// Adaptor berbentuk sama dengan db Claude: collection(n).doc(id).set/delete, collection(n).onSnapshot(cb, err)
export async function connectFirestore(cfg) {
  const pakaiAC = RECAPTCHA_SITE_KEY && !(typeof self !== "undefined" && self.__MQ_EMU), muatAC = pakaiAC ? imp(`https://www.gstatic.com/firebasejs/${V}/firebase-app-check.js`) : null; if (muatAC) muatAC.catch(() => { });
  const [{ initializeApp }, fs, au] = await Promise.all([
    imp(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`), imp(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`), imp(`https://www.gstatic.com/firebasejs/${V}/firebase-auth.js`)]);
  // uji otomatis dengan Firebase Emulator: proyek "demo-…" agar tidak pernah menyentuh data asli
  const app = initializeApp(typeof self !== "undefined" && self.__MQ_EMU && self.__MQ_EMU.project ? { ...cfg, projectId: self.__MQ_EMU.project } : cfg);
  if (pakaiAC) {
    // Token debug hanya di localhost (lihat APPCHECK_TOKEN); situs pondok memakai reCAPTCHA Enterprise
    if (APPCHECK_TOKEN) self.FIREBASE_APPCHECK_DEBUG_TOKEN = APPCHECK_TOKEN;
    try { const ac = await muatAC;
      ac.initializeAppCheck(app, { provider: new ac.ReCaptchaEnterpriseProvider(RECAPTCHA_SITE_KEY), isTokenAutoRefreshEnabled: true }); }
    catch (e) { console.warn("App Check gagal dimuat", e); }
  }
  const auth = await batasiPeriksaAkun(async () => { const a = au.getAuth(app);
    if (typeof self !== "undefined" && self.__MQ_EMU) au.connectAuthEmulator(a, "http://" + self.__MQ_EMU.auth, { disableWarnings: true });
    try { await Promise.race([a.authStateReady(), new Promise(r => setTimeout(r, 4000))]); } catch (e) { } return a; });
  const EMU = typeof self !== "undefined" && self.__MQ_EMU; // hanya untuk uji otomatis dengan Firebase Emulator
  if (!auth.currentUser) {
    const masuk = () => au.signInAnonymously(auth);
    try { await masuk(); }
    catch (e) {
      // sinyal lemah/putus: tetap jalan memakai data tersimpan di HP; masuk ulang otomatis begitu sinyal kembali
      if (!/network|unavailable|timeout|internal/i.test(String(e && (e.code || e.message)))) { console.warn("Login anonim gagal", e); throw new Error("Login Anonymous belum aktif (" + (e.code || e.message) + ")"); }
      const ulang = () => { if (auth.currentUser) return; masuk().catch(() => setTimeout(ulang, 15000)); };
      addEventListener("online", ulang); setTimeout(ulang, 8000);
    }
  }
  // v5.60: simpanan data di HP dipakai bersama bila aplikasi terbuka di beberapa tab (sebelumnya tab kedua kehilangan mode luring)
  let d; const bukaSimpanan = () => { try { return fs.initializeFirestore(app, EMU ? { experimentalForceLongPolling: true } : { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) }); }
    catch (e) { return fs.initializeFirestore(app, EMU ? { experimentalForceLongPolling: true } : { localCache: fs.persistentLocalCache() }); } };
  d = bukaSimpanan();
  // v9.30: sesudah keluar akun, salinan data pondok di perangkat ini dihapus saat aplikasi dibuka lagi (HP pinjaman/dipakai bersama)
  if (!EMU && perluBersih()) { try { await batasWaktu(fs.clearIndexedDbPersistence(d), 3000, "timeout"); tandaiBersih(false); } catch (e) { console.warn("Simpanan lama belum terhapus", e && e.code); } }
  if (EMU) fs.connectFirestoreEmulator(d, EMU.fsHost, EMU.fsPort);
  APP = app; FS = fs; DB = d; AUTH = auth;
  // v24.7 komputer yang dipakai bersama: salinan data (termasuk BAP dan cek kesehatan) dihapus TEPAT saat keluar akun, bukan menunggu aplikasi dibuka lagi.
  // Dipanggil setelah semua pendengar dilepas dan semua tulisan terkirim. false = belum bisa (mis. terbuka di tab lain) → dihapus saat dibuka lagi.
  BERSIHKAN = async () => {
    if (EMU) return true; let ok = false; const lama = d;
    try { await batasWaktu(fs.terminate(lama), 4000, "timeout"); } catch (e) { return false; }
    try { await batasWaktu(fs.clearIndexedDbPersistence(lama), 4000, "timeout"); ok = true; } catch (e) { console.warn("Simpanan belum terhapus", e && e.code); }
    d = bukaSimpanan(); DB = d; return ok;
  };
  const encG = v => (v === HAPUS ? fs.deleteField() : v && typeof v === "object" && !Array.isArray(v) && !(v instanceof Date) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === "hapusPada" && typeof x === "number" ? new Date(x) : encG(x)])) : enc(v));
  const tulisCepat = (p, col) => { let lewat = false;
    p.catch(e => { if (lewat && e && e.code !== "unavailable") try { window.dispatchEvent(Object.assign(new CustomEvent("mq-gagal-tulis", { detail: e.code || "" }), { koleksi: col })); } catch (x) { } });
    return Promise.race([p, new Promise(r => setTimeout(() => { lewat = true; r(); }, typeof navigator !== "undefined" && navigator.onLine === false ? 0 : 700))]); };
  return {
    collection: name => ({
      // saat offline, tulisan diantre di perangkat dan dikirim otomatis begitu online; jangan menunggu server terlalu lama
      // v5.92 tombol simpan terasa ringan: tanpa sinyal langsung lanjut (tulisan sudah tersimpan di HP & dikirim otomatis saat online);
      // bersinyal tunggu konfirmasi server maks. 0,7 dtk (dulu 2,5 dtk). Penolakan server yang datang belakangan tetap diberitahukan.
      // set(obj, {merge: true}) = hanya kolom yang dikirim yang berubah (peta digabung per kunci, HAPUS → deleteField)
      doc: id => ({ set: (obj, o) => tulisCepat(o && o.merge ? fs.setDoc(fs.doc(d, name, id), encG(obj), { merge: true }) : fs.setDoc(fs.doc(d, name, id), enc(obj)), name), setPasti: obj => fs.setDoc(fs.doc(d, name, id), enc(obj)), delete: () => tulisCepat(fs.deleteDoc(fs.doc(d, name, id)), name),
        // satu dokumen (v5.93: akun sendiri, biodata ananda) — bentuk hasil sama dengan kueri: {docs, metadata}
        onSnapshot: (cb, err) => fs.onSnapshot(fs.doc(d, name, id), { includeMetadataChanges: true }, x => cb({ docs: x.exists() ? [{ id: x.id, data: () => dec(x.data()) }] : [], metadata: { fromCache: x.metadata.fromCache } }), err) }),
      onSnapshot: (cb, err) => { const baca = pembaca(); return fs.onSnapshot(fs.collection(d, name), { includeMetadataChanges: true }, snap => cb(baca(snap)), err); },
      // v5.97 baca sekali (data lama): conds = [[field, op, nilai], …]. Hanya dari server: simpanan HP bisa tidak lengkap
      // (dulu hanya kueri terbatas yang tersimpan), jadi bila gagal dilempar agar bisa dicoba lagi — jangan dianggap sudah termuat.
      cari: async conds => { const q = fs.query(fs.collection(d, name), ...conds.map(([f, op, v]) => fs.where(f, op, v)));
        const snap = await fs.getDocsFromServer(q);
        const o = {}; snap.docs.forEach(x => { o[x.id] = dec(x.data()); }); return o; },
      // kueri tersaring (mis. wali hanya story untuk "semua")
      where: (f, op, v) => ({ onSnapshot: (cb, err) => { const baca = pembaca(); return fs.onSnapshot(fs.query(fs.collection(d, name), fs.where(f, op, v)), { includeMetadataChanges: true }, snap => cb(baca(snap)), err); } }),
    }),
  };
}

// v6.16 Kabar untuk tamu (tanpa akun): mk_publik = salinan kabar siap tampil (disusun akun staf), dibaca tanpa sesi.
// Kueri terbaru (urut waktu, dibatasi n) + baca/tulis satu dokumen langsung (tidak ikut data aplikasi).
// sejak (pilihan): hanya dokumen yang field-nya mulai dari nilai itu, supaya yang lama tidak ikut dibaca
export function dengarTerbaru(col, field, n, cb, sejak) {
  if (!FS || !DB) return () => {};
  try { return FS.onSnapshot(FS.query(FS.collection(DB, "mk_" + col), ...(sejak ? [FS.where(field, ">=", sejak)] : []), FS.orderBy(field, "desc"), FS.limit(n)), snap => cb(snap.docs.map(x => ({ id: x.id, ...dec(x.data()) })), null), e => cb(null, e || true)); }
  catch (e) { return () => {}; }
}
export async function bacaDoc(col, id, server) {
  if (!FS || !DB) return null; const ref = FS.doc(DB, "mk_" + col, id);
  const x = await batasWaktu(server ? FS.getDocFromServer(ref) : FS.getDoc(ref), 15000, "timeout"); return x.exists() ? dec(x.data()) : null;
}
export async function tulisDoc(col, id, obj) { if (!FS || !DB) return; await batasWaktu(FS.setDoc(FS.doc(DB, "mk_" + col, id), enc(obj)), 20000, "timeout"); }
// v9.48 tambahkan angka ke dokumen (dibuat bila belum ada): `tetap` ditulis apa adanya, semua angka di `angka` dijumlahkan di server
export async function tambahDoc(col, id, tetap, angka) {
  if (!FS || !DB) throw new Error("belum tersambung"); const naik = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === "number" ? FS.increment(v) : naik(v)]));
  await FS.setDoc(FS.doc(DB, "mk_" + col, id), { ...tetap, ...naik(angka) }, { merge: true });
}
// baca sekali dari server: conds = [[kolom, op, nilai], …]
export async function cariDoc(col, conds) {
  if (!FS || !DB) return []; const s = await batasWaktu(FS.getDocsFromServer(FS.query(FS.collection(DB, "mk_" + col), ...conds.map(([f, op, v]) => FS.where(f, op, v)))), 20000, "timeout");
  return s.docs.map(x => ({ id: x.id, ...dec(x.data()) }));
}
// v9.21 baca lalu tulis satu dokumen sebagai satu kesatuan (dua HP tidak saling menimpa): fn(isi lama | null) → isi baru | null (tidak ditulis)
export async function transaksiDoc(col, id, fn) {
  if (!FS || !DB) throw new Error("belum tersambung"); const ref = FS.doc(DB, "mk_" + col, id);
  await batasWaktu(FS.runTransaction(DB, async t => { const x = await t.get(ref), o = fn(x.exists() ? dec(x.data()) : null); if (o) t.set(ref, enc(o)); }), 20000, "timeout");
}
export async function hapusDoc(col, id) { if (!FS || !DB) return; await batasWaktu(FS.deleteDoc(FS.doc(DB, "mk_" + col, id)), 20000, "timeout"); }
// v8.91 suka dari tamu: satu per HP (mk_sukaTamu/<kabar>__<uid>), jumlahnya di mk_publik.nTamu — keduanya ditulis bersamaan (rules menolak bila tidak sepasang)
export async function sukaTamu(kabar, tambah) {
  if (!FS || !DB || !uidKu()) throw new Error("belum tersambung");
  const b = FS.writeBatch(DB), ref = FS.doc(DB, "mk_sukaTamu", kabar + "__" + uidKu());
  if (tambah) b.set(ref, { kabar, uid: uidKu(), ts: Date.now() }); else b.delete(ref);
  b.update(FS.doc(DB, "mk_publik", kabar), { nTamu: FS.increment(tambah ? 1 : -1) }); await b.commit();
}
export async function sudahSukaTamu(kabar) { if (!uidKu()) return false; const x = await FS.getDocFromServer(FS.doc(DB, "mk_sukaTamu", kabar + "__" + uidKu())); return x.exists(); }
// v8.93 penilaian aplikasi: satu per HP (mk_ulasan/<uid>); `ubah` memakai jam server supaya ringkasan server tidak terlewat
export const uidSaya = () => uidKu();
export async function tulisUlasan(d) { if (!uidKu()) throw new Error("Belum tersambung. Periksa internet lalu coba lagi."); await batasWaktu(FS.setDoc(FS.doc(DB, "mk_ulasan", uidKu()), { ...d, ubah: FS.serverTimestamp() }), 15000, "Internet lambat. Coba lagi sebentar."); }
export async function aturUlasan(id, d) { await batasWaktu(FS.updateDoc(FS.doc(DB, "mk_ulasan", id), { ...d, ubah: FS.serverTimestamp() }), 15000, "timeout"); }
// v9.30 akun "Simpan permanen" milik tamu: instans Firebase terpisah supaya sesi anonim database (dan sesi ustadz/wali di HP yang sama) tidak berubah
let TM = null;
export function akunTamu() {
  if (!APP) return Promise.reject(Object.assign(new Error("Belum tersambung. Periksa internet lalu coba lagi."), { code: "offline" }));
  if (!TM) TM = (async () => {
    const [{ initializeApp }, fs, au] = await Promise.all(["app", "firestore", "auth"].map(m => imp(`https://www.gstatic.com/firebasejs/${V}/firebase-${m}.js`)));
    const app = initializeApp(APP.options, "tamu"), EMU = typeof self !== "undefined" && self.__MQ_EMU;
    if (RECAPTCHA_SITE_KEY && !EMU) try { const ac = await imp(`https://www.gstatic.com/firebasejs/${V}/firebase-app-check.js`); ac.initializeAppCheck(app, { provider: new ac.ReCaptchaEnterpriseProvider(RECAPTCHA_SITE_KEY), isTokenAutoRefreshEnabled: true }); } catch (e) { }
    const a = au.initializeAuth(app, { persistence: [au.indexedDBLocalPersistence, au.browserLocalPersistence], popupRedirectResolver: au.browserPopupRedirectResolver }); a.languageCode = "id";
    if (EMU) au.connectAuthEmulator(a, "http://" + EMU.auth, { disableWarnings: true });
    const d = fs.initializeFirestore(app, EMU ? { experimentalForceLongPolling: true } : {}); if (EMU) fs.connectFirestoreEmulator(d, EMU.fsHost, EMU.fsPort);
    await batasWaktu(a.authStateReady(), 8000, "timeout");
    const ref = () => fs.doc(d, "mk_tamuSimpan", a.currentUser.uid);
    return {
      get saya() { return a.currentUser; },
      google: () => { if (EMU) return au.signInWithCredential(a, au.GoogleAuthProvider.credential(self.__MQ_GOOGLE)); const p = new au.GoogleAuthProvider(); p.setCustomParameters({ prompt: "select_account" }); return au.signInWithPopup(a, p); }, googleDari: k => au.signInWithCredential(a, au.GoogleAuthProvider.credential(k.i, k.a)),
      daftar: (e, s) => au.createUserWithEmailAndPassword(a, e, s), masuk: (e, s) => au.signInWithEmailAndPassword(a, e, s), lupa: e => au.sendPasswordResetEmail(a, e), keluar: () => au.signOut(a),
      baca: async () => { const x = await batasWaktu(fs.getDocFromServer(ref()), 15000, "timeout"); return x.exists() ? x.data() : null; },
      tulis: o => batasWaktu(fs.setDoc(ref(), o), 20000, "timeout"), hapus: async () => { await batasWaktu(fs.deleteDoc(ref()), 15000, "timeout"); await batasWaktu(au.deleteUser(a.currentUser), 15000, "timeout"); }, // simpanan + akunnya; perlu baru saja masuk
    };
  })().catch(e => { TM = null; throw e; });
  return TM;
}
// Akun Google untuk ustadz & wali (dan tamu dari layar masuk): hanya mengambil bukti (token) dari Google, tidak menyimpan sesi apa pun di HP
let GG = null;
export function akunGoogle() {
  if (!APP) return Promise.reject(Object.assign(new Error("Belum tersambung."), { code: "offline" }));
  if (!GG) GG = (async () => {
    const [{ initializeApp }, au] = await Promise.all(["app", "auth"].map(m => imp(`https://www.gstatic.com/firebasejs/${V}/firebase-${m}.js`)));
    const app = initializeApp(APP.options, "google"), EMU = typeof self !== "undefined" && self.__MQ_EMU;
    if (RECAPTCHA_SITE_KEY && !EMU) try { const ac = await imp(`https://www.gstatic.com/firebasejs/${V}/firebase-app-check.js`); ac.initializeAppCheck(app, { provider: new ac.ReCaptchaEnterpriseProvider(RECAPTCHA_SITE_KEY), isTokenAutoRefreshEnabled: false }); } catch (e) { }
    const a = au.initializeAuth(app, { persistence: au.inMemoryPersistence, popupRedirectResolver: au.browserPopupRedirectResolver }); a.languageCode = "id";
    if (EMU) au.connectAuthEmulator(a, "http://" + EMU.auth, { disableWarnings: true });
    return async () => { // jendela Google harus terbuka langsung dari ketukan: jangan menunggu apa pun sebelum signInWithPopup
      const p = new au.GoogleAuthProvider(); p.setCustomParameters({ prompt: "select_account" });
      const r = await (EMU ? au.signInWithCredential(a, au.GoogleAuthProvider.credential(self.__MQ_GOOGLE)) : au.signInWithPopup(a, p)), k = au.GoogleAuthProvider.credentialFromResult(r);
      const o = { token: await r.user.getIdToken(), email: r.user.email || "", kredensial: EMU ? { i: self.__MQ_GOOGLE } : { i: (k && k.idToken) || null, a: (k && k.accessToken) || null } }; await au.signOut(a).catch(() => { }); return o;
    };
  })().catch(e => { GG = null; throw e; });
  return GG;
}
// cara masuk yang sudah dinyalakan pondok di Firebase Console (Authentication); yang belum menyala tidak ditawarkan.
// Setelan umum Firebase tidak menyebut cara masuk yang menyala, jadi Google ditanyakan langsung (tidak membuat akun). Email untuk tamu sengaja belum dibuka.
export async function caraMasukTamu() {
  if (typeof self !== "undefined" && self.__MQ_EMU) return { google: !!self.__MQ_GOOGLE, email: true };
  if (/MuawanahQuiOS/.test(navigator.userAgent)) return { google: false, email: false }; // Google menolak masuk dari dalam aplikasi iPhone
  const tanya = async (url, isi) => { const r = await batasWaktu(fetch(url + "?key=" + FIREBASE_CONFIG.apiKey, isi ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(isi) } : {}), 10000, "timeout"), d = await r.json();
    if (!r.ok && !/OPERATION_NOT_ALLOWED/.test((d.error && d.error.message) || "")) throw new Error("setelan"); return d; };
  const [s, g] = await Promise.all([tanya("https://www.googleapis.com/identitytoolkit/v3/relyingparty/getProjectConfig"), tanya("https://identitytoolkit.googleapis.com/v1/accounts:createAuthUri", { providerId: "google.com", continueUri: location.origin + "/" })]);
  return { google: !!g.authUri && (s.authorizedDomains || []).includes(location.hostname), email: false };
}
// salinan kabar disusun ulang oleh akun staf: jumlah suka tamu yang sudah ada tidak boleh hilang
export async function tulisPublik(id, obj) {
  if (!FS || !DB) return; const ref = FS.doc(DB, "mk_publik", id);
  await batasWaktu(FS.runTransaction(DB, async t => { const x = await t.get(ref), n = x.exists() ? x.data().nTamu : 0; t.set(ref, enc(n ? { ...obj, nTamu: n } : obj)); }), 20000, "timeout");
}
// Dengarkan satu dokumen (mis. kotak notifikasi akun ini) tanpa ikut data aplikasi
export function dengarDoc(col, id, cb) {
  if (!FS || !DB) return () => {};
  try { return FS.onSnapshot(FS.doc(DB, "mk_" + col, id), s => cb(s.exists() ? dec(s.data()) : null), e => cb(null, e || true)); } catch (e) { return () => {}; }
}
// ---- Email pemulihan (Firebase Authentication email/sandi) ----
// Dipakai di instans terpisah agar sesi anonim database tidak terganggu.
let AUTH2 = null;
async function authSandi() {
  if (!APP) throw Object.assign(new Error("Butuh koneksi internet dan database tersambung."), { code: "offline" });
  if (!AUTH2) AUTH2 = (async () => {
    const [{ initializeApp }, au] = await Promise.all([imp(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`), imp(`https://www.gstatic.com/firebasejs/${V}/firebase-auth.js`)]);
    const a = au.initializeAuth(initializeApp(APP.options, "sandi"), { persistence: au.inMemoryPersistence }); a.languageCode = "id";
    if (typeof self !== "undefined" && self.__MQ_EMU) au.connectAuthEmulator(a, "http://" + self.__MQ_EMU.auth, { disableWarnings: true }); // hanya uji otomatis
    return { au, a };
  })().catch(e => { AUTH2 = null; throw e; });
  return AUTH2;
}
export const fbSiap = () => !!APP;
export async function fbMasuk(email, pw) { const { au, a } = await authSandi(); const c = await au.signInWithEmailAndPassword(a, email, pw); return c.user; }
// v28.9 email yang sama dipasang lagi: email verifikasinya dikirim ulang bila belum dibuka
export async function fbVerifikasi(user) { try { if (user && !user.emailVerified) await (await authSandi()).au.sendEmailVerification(user); } catch (e) { } }
export async function fbDaftar(email, pw) { const { au, a } = await authSandi(); const c = await au.createUserWithEmailAndPassword(a, email, pw); try { await au.sendEmailVerification(c.user); } catch (e) { } return c.user; }
export async function fbLupa(email) {
  const { au, a } = await authSandi();
  try { await au.sendPasswordResetEmail(a, email, { url: location.origin + location.pathname }); }
  catch (e) { if (/continue-uri|unauthorized-domain/.test(e.code || "")) await au.sendPasswordResetEmail(a, email); else throw e; }
}
export function pesanAuth(e) {
  const c = (e && (e.code || e.message)) || "";
  if (/invalid-credential|wrong-password|invalid-login|user-not-found/.test(c)) return "Kata sandi salah.";
  if (/email-already-in-use/.test(c)) return "Email ini sudah dipakai.";
  if (/invalid-email/.test(c)) return "Format email tidak benar.";
  if (/weak-password/.test(c)) return "Kata sandi terlalu lemah (minimal 8 karakter, huruf dan angka).";
  if (/operation-not-allowed|configuration-not-found/.test(c)) return "Login Email/Password belum diaktifkan di Firebase (Authentication → Sign-in method).";
  if (/too-many-requests/.test(c)) return "Terlalu banyak percobaan. Tunggu beberapa menit.";
  if (/network|offline/.test(c)) return "Butuh koneksi internet.";
  if (/requires-recent-login/.test(c)) return "Silakan keluar lalu masuk lagi, kemudian ulangi.";
  return "Gagal: " + String(c).replace(/^auth\//, "");
}
const salahSandi = e => /invalid-credential|wrong-password|invalid-login|user-not-found|user-disabled/.test((e && e.code) || "");
export { salahSandi };
