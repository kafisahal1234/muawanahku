// Berapa data yang dibaca pengirim notifikasi dalam sehari (database tiruan di memori, tanpa jaringan). Harus "BACAAN SALAH 0".
// Kueri kosong tetap dihitung 1, sama dengan tagihan Firestore.
process.env.TZ = "Asia/Jakarta"; globalThis.window ??= globalThis; globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} }; globalThis.location ??= { hostname: "server", protocol: "https:", origin: "", pathname: "/" };
import { build } from "esbuild"; import { mkdtempSync, rmSync } from "fs"; import { tmpdir } from "os"; import { join } from "path"; import { pathToFileURL } from "url";
const D = mkdtempSync(join(tmpdir(), "mq-baca-")), bersih = () => ["/tmp/mq_kecil.json", "/tmp/mq_santri.json"].forEach(f => rmSync(f, { force: true }));
await build({ entryPoints: ["tools/notif/inti.js"], bundle: true, platform: "node", format: "esm", outfile: join(D, "inti.mjs"), logLevel: "error" });
const I = await import(pathToFileURL(join(D, "inti.mjs")).href), M = await import("../tools/notif/mesin.mjs");
const N = { mk_staffEdit: 16, mk_asramaEdit: 8, mk_halaqahEdit: 10, mk_jadwal: 15, mk_kalender: 10, mk_santriEdit: 104, mk_profil: 20, mk_pushToken: 8 };
const CONTOH = { mk_kalender: { nama: "x", mulai: "2026-12-20", selesai: "2026-12-21", pondok: "semua" }, mk_pushToken: { token: "t", jenis: "staff", uid: "x" } };
let telat = false, total = 0, rinci = {}; const isi = {}; const catat = (c, n) => { total += n; rinci[c] = (rinci[c] || 0) + n; };
const hasil = l => ({ docs: l, empty: !l.length, size: l.length, forEach: f => l.forEach(f) });
const kol = c => ({
  where(w) { return { ...this, f: true, w }; }, orderBy() { return { ...this, f: true }; }, limit() { return this; }, select() { return this; },
  count: () => ({ get: async () => { catat(c, 1); return { data: () => ({ count: 0 }) }; } }),
  async get() {
    if (this.f) { catat(c, 1); return hasil(telat && c === "mk_izin" && this.w === "status" ? [{ id: "iz1", ref: {}, data: () => ({ santri: "x1", status: "aktif", jenis: "Pulang", keluar: "2026-12-20T08:00", kembali: "2026-12-30T17:00", ts: 1 }) }] : []); }
    const n = N[c] || 0; catat(c, Math.max(1, n)); return hasil(Array.from({ length: n }, (_, i) => ({ id: "x" + i, ref: {}, data: () => ({ ...CONTOH[c] }) })));
  },
  doc: id => ({ id, get: async () => { catat(c, 1); const d = (isi[c] || {})[id]; return { exists: !!d, data: () => d, id }; }, set: async v => { (isi[c] ??= {})[id] = v; } }),
});
const db = { collection: kol, getAll: async (...r) => { catat("getAll", r.length); return r.map(x => ({ exists: false, id: x.id })); }, batch: () => ({ set(r, v) { if (r.set) r.set(v); }, delete() {}, async commit() {} }) };
const fcm = { sendEach: async l => ({ responses: l.map(() => ({ success: true })) }) }, Asli = Date;
let salah = 0; const cek = (n, ok) => { if (!ok) { salah++; console.log("SALAH:", n); } };
async function sehari(t) {
  bersih(); telat = t; total = 0; rinci = {}; Object.keys(isi).forEach(k => delete isi[k]); const awal = new Asli("2027-01-01T00:00:00+07:00").getTime();
  for (let m = 0; m < 1440; m += 5) { const kini = awal + m * 6e4 + 5e3; globalThis.Date = class extends Asli { constructor(...a) { super(...(a.length ? a : [kini])); } static now() { return kini; } };
    await M.putaran({ db, fcm, I, now: new Date(), log: (...a) => { if (/Lewati|[Gg]agal/.test(a.join(" "))) { salah++; console.log("SALAH:", a.join(" ")); } } }); }
  globalThis.Date = Asli; console.log(t ? "Ada izin lewat batas:" : "Hari biasa:", total, "bacaan, data santri", rinci.mk_santriEdit); return total;
}
cek("hari tanpa kegiatan di bawah 25 ribu", await sehari(false) < 25000);
cek("izin yang lewat batas tidak menggandakan bacaan", await sehari(true) < 28000);
// simpanan: dipakai 30 menit, dibaca ulang untuk santri yang belum dikenal, dan santri yang sudah tiada tidak dicari terus
{ bersih(); rinci = {}; const t = Date.now(), b = (o, mnt = 0) => M.bacaSantri(db, { now: new Date(t + mnt * 6e4), ...o }), n = () => rinci.mk_santriEdit / 104;
  await b({}); await b({}, 29); cek("dipakai lagi dalam 30 menit", n() === 1); await b({}, 31); cek("dibaca ulang sesudah 30 menit", n() === 2);
  await b({ perlu: ["x5"] }, 32); cek("santri dikenal: tidak dibaca ulang", n() === 2); await b({ perlu: ["baru"] }, 33); cek("santri belum dikenal: dibaca ulang", n() === 3);
  await b({ perlu: ["baru"] }, 34); cek("yang memang tiada tidak dicari terus", n() === 3); await b({ segar: true }, 35); cek("segar selalu membaca", n() === 4); }
bersih(); rmSync(D, { recursive: true }); console.log("BACAAN SALAH", salah); process.exit(salah ? 1 : 0);
