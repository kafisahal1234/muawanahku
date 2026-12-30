// Bentuk kiriman notifikasi: web tetap data saja (persis seperti sebelumnya), aplikasi HP mendapat `notification` agar tampil walau aplikasinya ditutup.
// Tidak mengirim apa pun. Jalankan: node test/notif_kiriman.mjs
import assert from "node:assert/strict";
import { isiKiriman } from "../tools/notif/mesin.mjs";
const e = (kat, isi = "Isi contoh") => ({ kunci: "halaqah:h1:2027-01-11", kat, judul: "Judul contoh", isi, buka: { s: "absenHalaqah" } });
const lama = (e, t) => ({ token: t.token, data: { judul: e.judul, isi: e.isi, tag: e.kunci, c: e.kat, buka: e.buka ? JSON.stringify(e.buka) : "" }, webpush: { headers: { Urgency: "high", TTL: String(e.kat === "sholat" ? 1800 : e.kat === "kbm" ? 3 * 3600 : 24 * 3600) } } });
for (const perangkat of ["Android", "iPhone/iPad", "Windows", "Aplikasi Android", "Aplikasi iPhone", "", undefined])
  for (const kat of ["sholat", "kbm", "info"]) assert.deepEqual(isiKiriman(e(kat), { token: "T", perangkat }), lama(e(kat), { token: "T" }), `${perangkat} ${kat}`);
for (const [kat, detik] of [["sholat", 1800], ["kbm", 10800], ["info", 86400]]) {
  const k = isiKiriman(e(kat), { token: "T", perangkat: "Aplikasi HP Android" });
  assert.deepEqual(k.data, lama(e(kat), {}).data); assert.equal(k.webpush, undefined);
  assert.deepEqual(k.notification, { title: "Judul contoh", body: "Isi contoh" });
  assert.deepEqual(k.android, { priority: "high", ttl: detik * 1000, notification: { tag: "halaqah:h1:2027-01-11" } });
}
const p = isiKiriman(e("info", "a".repeat(1500)), { token: "T".repeat(180), perangkat: "Aplikasi HP Android" });
assert.ok(p.notification.body.length <= 401 && Buffer.byteLength(JSON.stringify(p)) < 4096);
console.log("KIRIMAN NOTIFIKASI SALAH 0");
