// v9.45 Masuk dengan Face ID / sidik jari (passkey, standar WebAuthn). Wajah & sidik jari tidak pernah keluar dari HP: HP hanya
// menandatangani tantangan dengan kunci rahasianya, server memeriksa tanda tangan itu dengan kunci umum yang tersimpan.
//   mk_sidikMinta/<uid HP>/m/<id>  permintaan dari HP (panas | daftar | masuk | ikat); server menulis `hasil`
//   mk_sidik/<pemilik>/kunci/<id kunci>  kunci umum per akun (pemilik = id staf | w_<santri>), hanya ditulis server
// Kedua tempat itu sengaja subkoleksi: aturan database lama tidak membukanya untuk siapa pun (gagal = tertutup).
import { createHash, createPublicKey, verify } from "node:crypto";
export const ASAL = "https://login.muawanahqu.com";
const TOLERANSI = 10 * 60e3, SIMPAN = 60 * 60e3, MAKS_KUNCI = 10;
const sha = x => createHash("sha256").update(x).digest(), b64 = s => Buffer.from(String(s || ""), "base64url");
export const tantangan = (aksi, uid, id, ts) => sha(`mq-sidik|${aksi}|${uid}|${id}|${ts}`).toString("base64url");
// kunci terikat pada sidik kata sandi saat didaftarkan: kata sandi diganti/direset Admin → harus diaktifkan lagi
export const ikat = (h, kunci) => sha(`${h}|${kunci}`).toString("hex");
export const tolak = kode => Object.assign(new Error(kode), { tolak: kode });

async function akunSah(db, u) {
  const a = u ? (await db.doc("mk_akun/" + u).get()).data() : null;
  return a && a.hash && !a.kuat /* Akun Server hanya masuk dengan kata sandi */ && a.hapus !== true && a.nonaktif !== true ? a : null;
}
// siapa yang sedang masuk di HP ini (syarat sama dengan staf()/wali() di firestore.rules)
export async function pemilikSesi(db, uid) {
  const s = (await db.doc("mk_sesi/" + uid).get()).data(); if (!s) return null;
  if (s.jenis === "staff") {
    const a = await akunSah(db, s.u); if (!a || a.hash !== s.h || !s.sid) return null;
    const p = (await db.doc("mk_staffEdit/" + s.sid).get()).data(); return p && p.username === s.u ? { pemilik: s.sid, h: s.h } : null;
  }
  const k = s.jenis === "wali" && s.kode ? (await db.doc("mk_kodeWali/" + s.kode).get()).data() : null;
  return k && k.santri ? { pemilik: "w_" + k.santri } : null;
}
// bagian yang sama untuk daftar & masuk: jawaban dibuat untuk permintaan INI, oleh HP INI, di alamat aplikasi, setelah wajah/sidik jari dikenali
function periksa(d, uid, id, asal, jenis, now) {
  if (!Number.isInteger(d.ts) || Math.abs(now - d.ts) > TOLERANSI) throw tolak("basi");
  let c; try { c = JSON.parse(b64(d.cd).toString("utf8")); } catch (e) { throw tolak("rusak"); }
  if (c.type !== jenis || c.origin !== asal || c.crossOrigin === true || c.challenge !== tantangan(d.aksi, uid, id, d.ts)) throw tolak("rusak");
  const ad = b64(d.ad); if (ad.length < 37 || !ad.subarray(0, 32).equals(sha(new URL(asal).hostname))) throw tolak("rusak");
  if ((ad[32] & 5) !== 5) throw tolak("rusak"); // bit 1 = ada orangnya, bit 4 = wajah/sidik jari/PIN HP diperiksa
  return ad;
}
async function daftar({ db, d, uid, id, asal, now }) {
  const ad = periksa(d, uid, id, asal, "webauthn.create", now), siapa = await pemilikSesi(db, uid); if (!siapa) throw tolak("sesi");
  if (!(ad[32] & 0x40) || ad.length < 55) throw tolak("rusak");
  const n = ad.readUInt16BE(53), kunci = ad.subarray(55, 55 + n).toString("base64url"); if (n < 1 || n > 1023 || ad.length < 55 + n) throw tolak("rusak");
  let k; try { k = createPublicKey({ key: b64(d.pub), format: "der", type: "spki" }); } catch (e) { throw tolak("rusak"); }
  if (!((k.asymmetricKeyType === "ec" && k.asymmetricKeyDetails.namedCurve === "prime256v1") || (k.asymmetricKeyType === "rsa" && k.asymmetricKeyDetails.modulusLength >= 2048))) throw tolak("rusak");
  const kol = db.collection(`mk_sidik/${siapa.pemilik}/kunci`), lama = (await kol.get()).docs.filter(x => x.id !== kunci).sort((a, b) => b.data().ts - a.data().ts), bk = db.batch();
  lama.filter((x, i) => x.data().uid === uid || i >= MAKS_KUNCI - 1).forEach(x => bk.delete(x.ref)); // satu kunci per HP
  bk.set(kol.doc(kunci), { pub: d.pub, hp: String(d.hp || "").slice(0, 80), uid, ts: now, pakai: now, ...(siapa.h ? { ikat: ikat(siapa.h, kunci) } : {}) });
  await bk.commit(); return { ok: true, pemilik: siapa.pemilik, kunci };
}
// isi sesi untuk akun `pemilik` (id staf | w_<santri>); h = sidik kata sandi yang berlaku (staf). Dipakai juga oleh google.mjs
export async function sesiUntuk(db, pemilik) {
  if (pemilik.startsWith("w_")) {
    const kode = (await db.collection("mk_kodeWali").where("santri", "==", pemilik.slice(2)).get()).docs.map(x => x.id);
    if (!kode.length) throw tolak("akun"); // santri sudah dihapus
    return { sesi: { jenis: "wali", kode: kode.find(x => /^\d+[a-z]/.test(x)) || kode.find(x => /[a-z]\d{9}$/.test(x)) || kode[0] } };
  }
  const p = (await db.doc("mk_staffEdit/" + pemilik).get()).data(), a = p && (await akunSah(db, p.username)); if (!a) throw tolak("akun");
  return { sesi: { jenis: "staff", u: p.username, h: a.hash, sid: pemilik }, h: a.hash, nama: p.nama };
}
async function masuk({ db, d, uid, id, asal, now }) {
  const ad = periksa(d, uid, id, asal, "webauthn.get", now);
  if (!/^[\w-]{1,1400}$/.test(d.id || "") || !/^[\w.-]{1,64}$/.test(d.pemilik || "")) throw tolak("rusak");
  const ref = db.doc(`mk_sidik/${d.pemilik}/kunci/${d.id}`), k = (await ref.get()).data(); if (!k) throw tolak("asing");
  let sah = false; try { sah = verify("sha256", Buffer.concat([ad, sha(b64(d.cd))]), createPublicKey({ key: b64(k.pub), format: "der", type: "spki" }), b64(d.sig)); } catch (e) { }
  if (!sah) throw tolak("rusak");
  const { sesi, h } = await sesiUntuk(db, d.pemilik); if (h && k.ikat !== ikat(h, d.id)) throw tolak("sandi");
  await db.doc("mk_sesi/" + uid).set({ ...sesi, ts: now }); await ref.update({ pakai: now });
  return { ok: true, pemilik: d.pemilik, kunci: d.id };
}
// kata sandi sendiri diganti, atau masuk lagi dengan kata sandi baru di HP yang sama: kunci HP ITU diikat ke kata sandi yang berlaku
async function ikatUlang({ db, d, uid }) {
  const siapa = await pemilikSesi(db, uid); if (!siapa) throw tolak("sesi"); if (!siapa.h) return { ok: true, n: 0 };
  const l = (await db.collection(`mk_sidik/${siapa.pemilik}/kunci`).get()).docs.filter(x => x.data().uid === uid || x.id === d.id), bk = db.batch();
  l.forEach(x => bk.update(x.ref, { ikat: ikat(siapa.h, x.id) })); if (l.length) await bk.commit(); return { ok: true, n: l.length };
}
export async function olahSidik({ db, uid, id, log = () => { }, asal = ASAL, now = Date.now() }) {
  const kol = db.collection(`mk_sidikMinta/${uid}/m`), ref = kol.doc(id), d = (await ref.get()).data(); if (!d || d.hasil) return null;
  let hasil;
  try { hasil = d.aksi === "daftar" ? await daftar({ db, d, uid, id, asal, now }) : d.aksi === "masuk" ? await masuk({ db, d, uid, id, asal, now }) : d.aksi === "ikat" ? await ikatUlang({ db, d, uid }) : { ok: true }; }
  catch (e) { hasil = { ok: false, kode: e.tolak || "server" }; if (!e.tolak) log("Sidik gagal:", String((e && e.message) || e).slice(0, 200)); }
  await ref.update({ hasil });
  if (d.aksi !== "panas") { const lama = (await kol.where("ts", "<", now - SIMPAN).limit(50).get()).docs; if (lama.length) { const bk = db.batch(); lama.forEach(x => bk.delete(x.ref)); await bk.commit(); } }
  return hasil;
}
