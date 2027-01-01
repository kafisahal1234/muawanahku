// v28.9 Lupa kata sandi lewat email pemulihan (permintaan pemilik 1 Jan 2027). Kata sandi masuk aplikasi = sidik di mk_akun, bukan sandi Firebase,
// jadi penggantiannya dilakukan di sini sesudah orangnya terbukti memegang emailnya.
//   mk_sandiMinta/<uid HP>/m/<id>  permintaan dari HP (panas | minta | cari | ganti | status); server menulis `hasil`, bukti dan sidik langsung dihapus
//   mk_sandiLupa/<sidik email>/c/kini  { ts, hari, n, pasti, dipakai }  catatan server; subkoleksi = tertutup untuk semua orang di aturan database
// Urutannya: minta → sandi Firebase email itu DIACAK dan tanda verifikasinya dilepas → Firebase mengirim tautan. Sesudah itu satu-satunya cara masuk
// dengan email itu adalah membuka tautannya (Firebase menandai email terverifikasi lagi). Orang yang dulu mendaftarkan email milik orang lain tidak bisa apa-apa.
import { createHash, randomBytes } from "node:crypto";
import { FieldValue } from "firebase-admin/firestore";
import { tolak } from "./sidik.mjs";
const sha = x => createHash("sha256").update(x).digest("hex");
export const JEDA = 60e3, MAKS_HARI = 5, BERLAKU = 2 * 60 * 60e3, BARU = 15 * 60e3, SIMPAN = 60 * 60e3, MAKS_HP = 40;
const rapi = e => String(e || "").trim().toLowerCase(), hariKe = t => Math.floor((t + 7 * 3600e3) / 864e5);
const catatan = (db, email) => db.doc(`mk_sandiLupa/${sha(email)}/c/kini`);
const orang = async (auth, email) => { try { return await auth.getUserByEmail(email); } catch (e) { if (e && e.code === "auth/user-not-found") return null; throw e; } };

// akun pondok yang memasang email ini dan masih aktif
async function akunEmail(db, email) {
  const l = (await db.collection("mk_akun").where("email", "==", email).limit(10).get()).docs.filter(x => { const a = x.data(); return a.hapus !== true && a.nonaktif !== true; }), hasil = [];
  for (const x of l) {
    const p = (await db.collection("mk_staffEdit").where("username", "==", x.id).limit(1).get()).docs[0];
    if (p) hasil.push({ u: x.id, sid: p.id, nama: String(p.data().nama || x.id), min: x.data().kuat === true ? 10 : 8 });
  }
  return hasil;
}
// dijawab "ok" lebih dulu dan selalu sama: dari jawaban maupun lamanya tidak ketahuan apakah email itu terpasang di sebuah akun
async function kirimTautan({ db, auth, kirimEmail, email, now, log }) {
  if (!(await akunEmail(db, email)).length) return "tanpa akun";
  const u = await orang(auth, email); if (!u) return "belum terdaftar";
  const ref = catatan(db, email), h = hariKe(now);
  const boleh = await db.runTransaction(async t => {
    const c = (await t.get(ref)).data() || {}, n = c.hari === h ? c.n || 0 : 0, pasti = c.pasti === true || u.emailVerified === true;
    if (!pasti) return "belum diverifikasi"; if (now - (c.ts || 0) < JEDA) return "terlalu cepat"; if (n >= MAKS_HARI) return "jatah habis";
    t.set(ref, { ts: now, hari: h, n: n + 1, pasti: true, dipakai: false }); return "";
  });
  if (boleh) return boleh;
  await auth.updateUser(u.uid, { password: randomBytes(32).toString("base64url"), emailVerified: false });
  await kirimEmail(email); return "terkirim";
}
// bukti dari HP: token Firebase sesudah masuk dengan email dan sandi yang dibuat lewat tautan
async function buktikan({ db, auth, d, now }) {
  let t; try { t = await auth.verifyIdToken(String(d.token || ""), true); } catch (e) { throw tolak("rusak"); }
  const email = rapi(t.email); if (!email || (t.firebase || {}).sign_in_provider !== "password" || t.email_verified !== true) throw tolak("rusak");
  const ref = catatan(db, email), c = (await ref.get()).data(), masuk = Number(t.auth_time) * 1000;
  if (!c || c.dipakai !== false || now - c.ts > BERLAKU || now - masuk > BARU || masuk + 1000 <= c.ts) throw tolak("basi");
  const akun = await akunEmail(db, email); if (!akun.length) throw tolak("akun");
  return { ref, ts: c.ts, email, akun };
}
async function ganti({ db, d, now, bukti }) {
  const a = bukti.akun.find(x => x.u === d.u); if (!a || !/^[0-9a-f]{64}$/.test(d.h || "")) throw tolak("rusak");
  const ref = db.doc("mk_akun/" + a.u);
  await db.runTransaction(async t => {
    const c = (await t.get(bukti.ref)).data(), k = (await t.get(ref)).data();
    if (!c || c.dipakai !== false || c.ts !== bukti.ts) throw tolak("basi"); // satu tautan hanya untuk satu kali ganti
    if (!k || rapi(k.email) !== bukti.email || k.hapus === true || k.nonaktif === true) throw tolak("akun");
    t.update(ref, { hash: k.kuat === true ? sha(d.h) : d.h, diubah: now, menungguReset: FieldValue.delete() }); // Akun Server menyimpan sidik dari sidiknya
    t.update(bukti.ref, { dipakai: true });
  });
  // semua HP yang masih masuk dengan sandi lama dikeluarkan (aturan database juga sudah menolaknya karena sidiknya berbeda)
  const sesi = (await db.collection("mk_sesi").where("u", "==", a.u).get()).docs; for (let i = 0; i < sesi.length; i += 400) { const bk = db.batch(); sesi.slice(i, i + 400).forEach(x => bk.delete(x.ref)); await bk.commit(); }
  await db.collection("mk_log").add({ aksi: "ubah", col: "akun", id: a.u, ket: "Kata sandi diganti lewat email pemulihan", pemilik: a.sid, santri: "", pondok: "", oleh: a.sid, ts: now });
  return { ok: true, u: a.u };
}
// untuk layar Keamanan: email akun yang sedang masuk sudah dibuktikan atau belum
async function status({ db, auth, uid }) {
  const s = (await db.doc("mk_sesi/" + uid).get()).data(), a = s && s.jenis === "staff" && s.u ? (await db.doc("mk_akun/" + s.u).get()).data() : null;
  if (!a || a.hapus === true || a.nonaktif === true || !s.h || a.hash !== (a.kuat === true ? sha(s.h) : s.h)) throw tolak("sesi");
  const email = rapi(a.email); if (!email) return { ok: true, pasti: false };
  const ref = catatan(db, email); if (((await ref.get()).data() || {}).pasti === true) return { ok: true, pasti: true };
  const u = await orang(auth, email), pasti = !!u && u.emailVerified === true; if (pasti) await ref.set({ pasti: true }, { merge: true });
  return { ok: true, pasti };
}
export async function olahSandi({ db, auth, kirimEmail, uid, id, log = () => { }, now = Date.now() }) {
  const kol = db.collection(`mk_sandiMinta/${uid}/m`), ref = kol.doc(id), d = (await ref.get()).data(); if (!d || d.hasil) return null;
  let hasil, tautan = "";
  try {
    if (d.aksi !== "panas" && (await kol.count().get()).data().count > MAKS_HP) throw tolak("sering");
    if (d.aksi === "minta") { const e = rapi(d.email); if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) throw tolak("email"); tautan = e; hasil = { ok: true }; }
    else if (d.aksi === "cari") hasil = { ok: true, akun: (await buktikan({ db, auth, d, now })).akun.map(({ u, nama, min }) => ({ u, nama, min })) };
    else if (d.aksi === "ganti") hasil = await ganti({ db, d, now, bukti: await buktikan({ db, auth, d, now }) });
    else hasil = d.aksi === "status" ? await status({ db, auth, uid }) : { ok: true };
  } catch (e) { hasil = { ok: false, kode: e.tolak || "server" }; if (!e.tolak) log("Sandi gagal:", String((e && e.message) || e).slice(0, 200)); }
  await ref.update({ hasil, token: FieldValue.delete(), h: FieldValue.delete(), email: FieldValue.delete() });
  if (tautan) try { log("Lupa sandi:", await kirimTautan({ db, auth, kirimEmail, email: tautan, now, log })); } catch (e) { log("Tautan sandi gagal:", String((e && e.message) || e).slice(0, 200)); }
  if (d.aksi !== "panas") { const lama = (await kol.where("ts", "<", now - SIMPAN).limit(50).get()).docs; if (lama.length) { const bk = db.batch(); lama.forEach(x => bk.delete(x.ref)); await bk.commit(); } }
  return hasil;
}
// email dikirim Firebase Authentication sendiri (gratis, templat "Password reset" di Firebase Console); tanpa layanan email lain
// akun layanan tanpa izin mengirim → lewat kunci web yang memang publik, sama seperti tombol bawaan Firebase
export const pengirimFirebase = ({ proyek, kunci, minta, ambil = fetch }) => async email => {
  const isi = lanjut => ({ requestType: "PASSWORD_RESET", email, ...lanjut }), lewatKunci = async lanjut => { const r = await ambil(`https://identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=${kunci}`, { method: "POST", headers: { "content-type": "application/json", "X-Firebase-Locale": "id" }, body: JSON.stringify(isi(lanjut)) }); if (!r.ok) throw new Error("kunci web: " + (await r.text()).slice(0, 150)); };
  const kirim = lanjut => minta({ url: `https://identitytoolkit.googleapis.com/v1/projects/${proyek}/accounts:sendOobCode`, method: "POST", headers: { "X-Firebase-Locale": "id" }, data: isi(lanjut) }).catch(e => { if (kunci && /^40[13]$/.test(String((e && e.response && e.response.status) || ""))) return lewatKunci(lanjut); throw e; });
  try { await kirim({ continueUrl: "https://login.muawanahqu.com/" }); } catch (e) { if (/CONTINUE_URI|UNAUTHORIZED_DOMAIN/i.test(JSON.stringify((e && e.response && e.response.data) || "") + String(e && e.message))) await kirim({}); else throw e; }
};
