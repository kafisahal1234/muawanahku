// Masuk dengan akun Google untuk ustadz & wali. Akun Google hanya kunci tambahan: harus ditautkan dulu dari akun pondok yang sedang masuk.
//   mk_googleMinta/<uid HP>/m/<id>  permintaan dari HP (panas | masuk | tautkan | ikat) berisi token Google; token dihapus setelah diperiksa
//   mk_google/<pemilik>  { sub, email, nama, uid, ts, pakai, ikat? } (pemilik = id staf | w_<santri>), hanya ditulis server
//   mk_googleAkun/<username>  { p: id staf }: dibaca aturan database saat Google diwajibkan (sandi saja ditolak bila sudah tertaut)
// Satu akun Google boleh ditautkan ke beberapa akun pondok (dua anak, atau ustadz yang juga wali): saat masuk HP diminta memilih.
import { FieldValue } from "firebase-admin/firestore";
import { ikat, tolak, pemilikSesi, sesiUntuk } from "./sidik.mjs";
const BARU = 15 * 60, SIMPAN = 60 * 60e3;

async function kenali(d, periksaToken, now) {
  let t; try { t = await periksaToken(String(d.token || "")); } catch (e) { throw tolak("rusak"); }
  const f = t.firebase || {}, sub = ((f.identities || {})["google.com"] || [])[0];
  if (f.sign_in_provider !== "google.com" || !sub || !t.email || t.email_verified !== true) throw tolak("rusak");
  if (!(now / 1000 - t.auth_time < BARU)) throw tolak("basi"); // harus baru saja memilih akun Google
  return { sub: String(sub), email: String(t.email).slice(0, 120), nama: String(t.name || "").slice(0, 80) };
}
const catatUsername = (db, u, p) => db.doc("mk_googleAkun/" + u).set({ p });
async function tautkan({ db, uid, now, siapaGoogle }) {
  const siapa = await pemilikSesi(db, uid); if (!siapa) throw tolak("sesi"); const g = siapaGoogle;
  await db.doc("mk_google/" + siapa.pemilik).set({ ...g, uid, ts: now, pakai: now, ...(siapa.h ? { ikat: ikat(siapa.h, g.sub) } : {}) });
  if (!siapa.pemilik.startsWith("w_")) await catatUsername(db, (await db.doc("mk_sesi/" + uid).get()).data().u, siapa.pemilik);
  return { ok: true, pemilik: siapa.pemilik, email: g.email };
}
async function masuk({ db, d, uid, now, siapaGoogle }) {
  const l = (await db.collection("mk_google").where("sub", "==", siapaGoogle.sub).limit(12).get()).docs; if (!l.length) throw tolak("asing");
  const sah = []; let salah;
  for (const x of l) try {
    const s = await sesiUntuk(db, x.id); if (s.h && x.data().ikat !== ikat(s.h, siapaGoogle.sub)) throw tolak("sandi"); sah.push({ x, ...s });
  } catch (e) { if (!e.tolak) throw e; salah = salah || e; }
  if (!sah.length) throw salah;
  const pilih = d.pemilik ? sah.find(s => s.x.id === d.pemilik) : sah.length === 1 ? sah[0] : null;
  if (d.pemilik && !pilih) throw tolak("asing");
  if (!pilih) {
    const nama = async s => { if (s.nama) return s.nama; const r = (await db.doc("mk_santriRingkas/" + s.x.id.slice(2)).get()).data() || (await db.doc("mk_santriEdit/" + s.x.id.slice(2)).get()).data(); return "Wali " + ((r && r.nama) || "santri"); };
    return { ok: true, pilih: await Promise.all(sah.map(async s => ({ pemilik: s.x.id, nama: await nama(s) }))) };
  }
  await db.doc("mk_sesi/" + uid).set({ ...pilih.sesi, ts: now }); await pilih.x.ref.update({ pakai: now, email: siapaGoogle.email });
  if (pilih.sesi.u) await catatUsername(db, pilih.sesi.u, pilih.x.id); // username bisa berganti
  return { ok: true, pemilik: pilih.x.id };
}
// kata sandi diganti lalu masuk lagi di HP yang menautkan: tautannya disambungkan ke kata sandi yang berlaku
async function ikatUlang({ db, uid }) {
  const siapa = await pemilikSesi(db, uid); if (!siapa) throw tolak("sesi"); if (!siapa.h) return { ok: true };
  const ref = db.doc("mk_google/" + siapa.pemilik), g = (await ref.get()).data(); if (g && g.uid === uid) await ref.update({ ikat: ikat(siapa.h, g.sub) });
  return { ok: true };
}
export async function olahGoogle({ db, uid, id, periksaToken, log = () => { }, now = Date.now() }) {
  const kol = db.collection(`mk_googleMinta/${uid}/m`), ref = kol.doc(id), d = (await ref.get()).data(); if (!d || d.hasil) return null;
  let hasil;
  try {
    const a = { db, d, uid, now };
    if (d.aksi === "masuk" || d.aksi === "tautkan") a.siapaGoogle = await kenali(d, periksaToken, now);
    hasil = d.aksi === "masuk" ? await masuk(a) : d.aksi === "tautkan" ? await tautkan(a) : d.aksi === "ikat" ? await ikatUlang(a) : { ok: true };
  } catch (e) { hasil = { ok: false, kode: e.tolak || "server" }; if (!e.tolak) log("Google gagal:", String((e && e.message) || e).slice(0, 200)); }
  await ref.update({ hasil, token: FieldValue.delete() });
  if (d.aksi !== "panas") { const lama = (await kol.where("ts", "<", now - SIMPAN).limit(50).get()).docs; if (lama.length) { const bk = db.batch(); lama.forEach(x => bk.delete(x.ref)); await bk.commit(); } }
  return hasil;
}
