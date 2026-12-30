// Menjalankan aturan web (src/logic.js, src/evaluasi.js, src/kinerja.js) di Node dengan data karangan, lalu menulis masukan dan
// hasilnya ke test/acuan_aturan.json. Uji Flutter membandingkan lib/aturan.dart dengan berkas itu.
// Jalankan: node flutter_app/uji/acuan_aturan.mjs
import { register } from "node:module";
import fs from "node:fs";
const R = new URL("../..", import.meta.url).pathname;
// berkas web dipakai apa adanya; paket luar (preact, htm, firebase) diganti kosong karena hitungan tidak memakainya
register("data:text/javascript," + encodeURIComponent(`
export async function resolve(s, c, n) { if (!/^(\\.|\\/|file:|node:|data:)/.test(s)) return { url: "kosong:" + s, shortCircuit: true }; return n(s, c); }
export async function load(u, c, n) {
  if (u.startsWith("kosong:")) return { format: "module", shortCircuit: true, source: "const f = () => f; export default f; export const useState = f, useEffect = f, useLayoutEffect = f, useRef = f, useMemo = f, useReducer = f, useCallback = f, h = f, render = f, Component = class {}, Fragment = f, createElement = f, options = {}, cloneElement = f, createContext = f, useContext = f, createPortal = f, html = f;" };
  if (u.startsWith("file:") && /\\/src\\/[^/]+\\.js$/.test(u)) { const { readFileSync } = await import("node:fs"); return { format: "module", shortCircuit: true, source: readFileSync(new URL(u), "utf8") }; }
  return n(u, c); }`));
process.env.TZ = "Asia/Jakarta";
const KINI = new Date("2027-02-10T10:00:00+07:00").getTime(), D0 = Date;
globalThis.Date = class extends D0 { constructor(...a) { super(...(a.length ? a : [KINI])); } static now() { return KINI; } };
globalThis.window ??= globalThis; globalThis.self ??= globalThis; globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.location = { hostname: "server", protocol: "https:", origin: "", pathname: "/", search: "", hash: "" };
const L = await import(R + "src/logic.js"), { S, segarkanTampilan } = await import(R + "src/store.js");

const { nav } = await import(R + "src/ui.js"), E = await import(R + "src/evaluasi.js"), Kj = await import(R + "src/kinerja.js"), Kh = await import(R + "src/s_khidmah.js"), T = await import(R + "src/terbit.js"), Ph = await import(R + "src/pantau_hafalan.js"), Lc = await import(R + "src/lencana.js"), Rk = await import(R + "src/ranking.js"), Rn = await import(R + "src/rincian_nilai.js"), An = await import(R + "src/aturan_nilai.js"), { LAYAR_CARA } = await import(R + "src/bantuan_layar.js");

const seed = JSON.parse(fs.readFileSync(R + "test/contoh/seed.json", "utf8"));
let a = 7; const r = () => ((a = (a * 1103515245 + 12345) % 2147483648) / 2147483648), n = (x, y) => x + Math.floor(r() * (y - x + 1)), pil = l => l[Math.floor(r() * l.length)];
const d = { staffEdit: seed.staffEdit, santriEdit: {}, kalender: { setelan: { mulaiPakai: "2026-11-16", ganjilMulai: "2026-07-13", ganjilMid: "2026-09-26", ganjilSelesai: "2026-12-19", genapMulai: "2027-01-04", genapMid: "2027-03-27", genapSelesai: "2027-06-19" },
  l1: { nama: "Rihlah", mulai: "2027-01-20", selesai: "2027-01-21", jenis: "pondok", pondok: "29" }, l2: { nama: "Ujian", mulai: "2027-02-01", selesai: "2027-02-05", jenis: "kbm" }, l3: { nama: "Haul", mulai: "2027-01-25", selesai: "2027-01-29", jenis: "atur", hari: [3], halaqah: ["Malam"], jam: ["j1"], mutabaah: true },
  l4: { nama: "Cuti", mulai: "2027-01-12", selesai: "2027-01-13", jenis: "cuti" }, l5: { nama: "Halaqah libur", mulai: "2027-01-15", selesai: "2027-01-15", jenis: "atur", pondok: "21", halaqah: ["Shubuh", "Dhuha", "Malam"] }, l6: { nama: "Dhuha libur", mulai: "2027-01-18", selesai: "2027-01-19", jenis: "atur", halaqah: ["Dhuha"] } },
  absenHalaqah: {}, absenKelas: {}, setoran: {}, tahsin: {}, tahsinAwal: {}, dataAwal: {}, nilaiMapel: {}, mutabaah: {}, izin: {}, bap: {}, izinGuru: {}, khidmah: {}, kesehatan: {}, target: { semester: { v2: true, juz: 2 } } };
const set = () => { Object.assign(S.data, JSON.parse(JSON.stringify(d))); S.ver = (S.ver || 0) + 1; segarkanTampilan(); };
// santri contoh: 3 kelas 8 satu halaqah, 1 dari kelas 7, 1 dari kelas 9A
const semua = Object.entries(seed.santriEdit), ambil = (k, j) => semua.filter(([, v]) => v.kelas === k && !v.hapus).slice(0, j);
[...ambil("8", 3), ...ambil("7", 1), ...ambil("9A", 1)].forEach(([id, v]) => (d.santriEdit[id] = v));
set();
const ss = L.santriList(), kini = L.today(); let ts = D0.UTC(2026, 10, 16);
ss.forEach((s, i) => { d.dataAwal[s.id] = { selesai: i === 1 ? [30, 29] : i === 4 ? [30, 29, 1, 2, 3] : [], aktif: i === 1 ? 1 : i === 4 ? 4 : 30, baris: [100, 40, 0, 290, 12][i], ...(i === 1 ? { awalSemHal: 45, tgl: "2027-01-05" } : i === 2 ? { awalSemHal: 0 } : {}), ts: ts - 1000 }; });
d.tahsinAwal[ss[0].id] = { tingkat: "iqra", jilid: 3, hal: 10, awalSem: { jilid: 2, hal: 5 }, ts: ts - 1000 };
for (let t = "2026-11-16"; t <= kini; t = L.addDays(t, 1)) {
  for (const s of ss) {
    const p = L.pondokOfSantri(s);
    L.sesiAktif(t, p).forEach(se => { if (r() < 0.85) { const k = L.halaqahKey(s.halaqah, t, se); (d.absenHalaqah[k] ??= { halaqah: s.halaqah, tanggal: t, sesi: se, status: {}, ts: ts++ }).status[s.id] = r() < 0.8 ? "H" : pil(["S", "I", "A"]); } });
    if (L.hariAktif(t, "mutabaah", p) && r() < 0.75) d.mutabaah[s.id + "_" + t] = { santri: s.id, tanggal: t, ibadah: [...Array(t >= "2026-12-31" ? 21 : 15).keys()].filter(i => r() < 0.8 && (i < 20 || t.slice(-1) % 2)), ...(t >= "2026-12-31" && t.slice(-1) % 2 ? { butir: 21 } : {}), adab: [0, 1, 2].filter(() => r() < 0.7), ...(r() < 0.1 ? { menyusul: true } : {}), ts: ts++ };
  }
  L.jadwalHari(t).filter(j => ["7", "8", "9A"].includes(j.kelas)).forEach(j => { if (r() < 0.9) { const st = {}; ss.filter(s => s.kelas === j.kelas).forEach(s => (st[s.id] = r() < 0.85 ? "H" : pil(["S", "I", "A"]))); if (Object.keys(st).length) d.absenKelas[L.absenKelasKey(j.id, t)] = { jadwal: j.id, kelas: j.kelas, mapel: j.mapel, guru: j.guru, tanggal: t, status: st, materi: r() < 0.7 ? "Materi" : "", ts: ts++ }; } });
  set();
  for (const s of ss) {
    if (!L.adaHalaqah(t, L.pondokOfSantri(s)) || r() < 0.3) continue;
    const h = L.hafalan(s), id = x => x + ts, tambah = (x, o) => { d.setoran[id(x)] = { santri: s.id, tanggal: t, guru: "g1", ts: ts++, ...o }; };
    if (h.siapTasmi) { if (r() < 0.6) tambah("t", { jenis: "tasmi", juz: h.aktif, nilai: n(60, 99), lulus: r() < 0.7 }); else tambah("lt", { jenis: "lewatiTasmi", juz: h.aktif }); }
    else { const b = n(8, 45); tambah("z", { jenis: "ziyadah", juz: h.aktif, sebelum: h.baris, sesudah: Math.min(h.total, h.baris + b), nilai: n(60, 100), lulus: r() < 0.9, ...(r() < 0.4 ? { salahJenis: [pil(["tajwid", "makhraj", "lupa", "ragu"])] } : {}) }); }
    if (h.selesai.length && r() < 0.5) tambah("m", { jenis: "murojaah", juz: pil(h.selesai), halDari: 1, halSampai: n(1, 5), nilai: n(60, 100), lulus: true });
    set();
  }
  if (r() < 0.4) { const s = ss[0]; const x = L.tahsinStatus(s); if (x && !x.quran) { const dr = x.hal >= 32 ? 1 : x.hal + 1; if (x.siapUjian && r() < 0.7) d.tahsin["u" + ts] = { santri: s.id, tanggal: t, jenis: "ujian", tingkat: "iqra", jilid: x.jilid, lulus: r() < 0.7, skor: n(50, 100), penguji: "g1", ts: ts++ }; else d.tahsin["b" + ts] = { santri: s.id, tanggal: t, jenis: "baca", tingkat: "iqra", jilid: x.jilid, dari: dr, sampai: Math.min(32, dr + n(1, 6)), nilai: pil(["L", "L", "KL", "U"]), ts: ts++ }; set(); } }
}
const m = pil(L.mapelKelas("8")), mk = L.mapelById(m), k1 = ss.filter(s => s.kelas === "8");
d.nilaiMapel[L.nilaiKey(m, "8")] = { mapel: m, kelas: "8", sem: L.kodeSemester(), projekList: [{ id: "p1", nama: "Projek 1", tgl: "2027-01-15" }], projekNilai: { p1: { [k1[0].id]: 80, [k1[1].id]: 91 } }, projek: { [k1[0].id]: 80, [k1[1].id]: 91 }, pts: { [k1[0].id]: 77 }, pas: { [k1[0].id]: 84, [k1[1].id]: "" }, aspek: { [k1[0].id]: Object.fromEntries(mk.aspek.map((_, i) => [i, 78 + i * 3])), [k1[1].id]: { 0: 70 } }, ts: 5 };
d.nilaiMapel[L.nilaiKey(m, "7")] = { mapel: m, kelas: "7", pts: { [k1[2].id]: 66 }, aspek: { [k1[2].id]: { 1: 88 } }, ts: 4 };
d.izin = { i1: { santri: ss[0].id, jenis: "Pulang", keluar: "2027-01-12T18:30:00.000Z", kembali: "2027-01-14T03:00:00.000Z", kembaliAktual: "2027-01-14T09:00:00.000Z", telat: true, status: "kembali", ts: 1 }, i2: { santri: ss[1].id, jenis: "Keluar", keluar: "2027-02-08T03:00:00.000Z", kembali: "2027-02-09T03:00:00.000Z", status: "aktif", ts: 2 } };
d.bap = { b1: { santri: ss[1].id, tanggal: "2027-01-18", tingkat: "Berat", poin: 30, ts: 1 }, b2: { santri: ss[1].id, tanggal: "2027-02-02", tingkat: "Ringan", poin: 5, ts: 2 } };
const mus = [...new Set(ss.map(s => (L.asramaById(s.asrama) || {}).musyrif).filter(Boolean))];
for (let t = "2026-11-16"; t <= kini; t = L.addDays(t, 1)) mus.forEach(g => { const p = L.asramaOf(g).pondok; if (!L.hariAktif(t, "mutabaah", p) || r() < 0.2) return; d.khidmah[g + "_" + t] = { musyrif: g, asrama: L.asramaOf(g).id, tanggal: t, cek: Kh.unitKhidmah(t, p).map(u => u.id).filter(() => r() < 0.8), ts: ts++ }; });
d.izinGuru = { g1: { guru: mus[0], tanggal: "2027-01-19", jenis: "Sakit", ts: 1 }, g2: { guru: mus[0], tanggal: "2027-02-09", jenis: "Izin", pengganti: "rangga", ts: 2 } };
d.kesehatan = { k1: { santri: ss[2].id, mulai: "2027-01-28", ts: 1 }, k2: { santri: ss[3].id, mulai: "2027-01-11", sembuh: "2027-01-13", ts: 2 } };
set();
// v25.3 Terlambat (status H + telat), surat izin yang mengisi absen, tanda surat yang gugur, dan koreksi ustadz sesudahnya
Object.assign(d.izin, { i3: { santri: ss[2].id, jenis: "Perpulangan", sebab: "sakit", keluar: "2027-01-19T00:30:00.000Z", kembali: "2027-01-22T03:00:00.000Z", kembaliAktual: "2027-01-22T01:15:00.000Z", status: "kembali", ts: 3 },
  i4: { santri: ss[3].id, jenis: "Perpulangan", sebab: "biasa", keluar: "2027-02-04T09:00:00.000Z", kembali: "2027-02-07T09:00:00.000Z", status: "aktif", ts: 4 }, // lewat batas, belum dicatat kembali
  i5: { santri: ss[4].id, jenis: "Keluar", sebab: "biasa", keluar: "2027-01-11T00:50:00.000Z", kembali: "2027-01-11T04:00:00.000Z", kembaliAktual: "2027-01-11T04:10:00.000Z", status: "kembali", ts: 5 },
  i6: { santri: ss[4].id, jenis: "Perpulangan", sebab: "sakit", keluar: "2027-01-11T01:30:00.000Z", kembali: "2027-01-12T01:00:00.000Z", kembaliAktual: "2027-01-12T01:00:00.000Z", status: "kembali", ts: 6 },
  i7: { santri: ss[1].id, jenis: "Skorsing", keluar: "2027-01-25T01:00:00.000Z", kembali: "2027-01-27T01:00:00.000Z", status: "kembali", ts: 7 } });
{ let q = 0; for (const [kol, tiap] of [["absenHalaqah", 9], ["absenKelas", 7]]) for (const x of Object.values(d[kol])) for (const sid in x.status) { q++;
  if (q % tiap === 0) (x.telat ??= {})[sid] = true; // juga pada status selain H dan sebelum 4 Januari: harus diabaikan
  if (q % 31 === 0 && x.tanggal >= "2027-01-04") { (x.surat ??= {})[sid] = "suratDihapus"; x.status[sid] = "I"; }
  if (q % 47 === 0) (x.surat ??= {})[sid] = false; } }
// satu santri sakit lama: "data belum cukup"
for (const kol of ["absenHalaqah", "absenKelas"]) for (const x of Object.values(d[kol])) if (x.tanggal >= "2027-01-10" && x.status[ss[3].id]) x.status[ss[3].id] = "S";
d.nilaiTahfidz = Object.fromEntries(ss.map((s, i) => [L.idUjian(s.id), { santri: s.id, mid: { a: 70 + i, b: 81 }, smt: i === 1 ? {} : { a: 66 + i * 5 }, ts: 9 }]));
set();
const hasil = { hari: kini, santri: {}, rentang: {}, halaqah: {}, kelas: {} }, rgs = { pekanan: 0, bulanan: 0, semester: 0, lalu: 0 };
const rg = { pekanan: L.periodeRange("pekanan"), bulanan: L.periodeRange("bulanan"), semester: L.periodeRange("semester"), lalu: L.periodeRange("semester", "2026-12-01") };
const bul = x => Math.round(x * 1e6) / 1e6, mapkh = c => [c.H, c.T, c.S, c.I, c.A, c.sesi, c.bagi, bul(c.dapat), c.pct, L.dataCukup(c), L.teksAbsen(c, "halaqah")];
for (const k in rg) hasil.rentang[k] = [rg[k].dari, rg[k].sampai, rg[k].label, ...["29", "21"].flatMap(p => ["halaqah", "kbm", "mutabaah"].map(j => L.hariAktifDalam(rg[k], j, p).length)), L.targetBaris(rg[k], "29").baris, L.targetBaris(rg[k], "21").hari];
for (const s of L.santriList()) { const h = L.hafalan(s), c = L.capaianJuz(s), cs = L.capaianSemester(s), t = L.tahsinStatus(s), na = L.nilaiAkhir(s.id, m), al = L.alpaBeruntun(s), o = {};
  o.hafalan = [h.selesai, h.aktif, h.baris, h.khatam, h.belumTasmi]; o.capaian = [c.juz, c.pct, c.tercapai, c.kurang]; o.semester = [cs.baris, cs.juzBaru, cs.setor]; o.jumlah = L.fmtJumlah(h);
  o.tahsin = t && [t.label, t.pct, t.siapUjian, t.gagal, t.halSemester]; o.nilai = [na.pj, na.uts, na.uas, na.pas, na.rataAspek, na.hadir, na.akhir].map(x => (x === "" || x == null ? null : Number(x))); o.kurang = L.kurangNilai(s.id, m); o.kurangRapor = L.kurangRapor(s.id).map(x => [x.id, x.kurang]);
  o.alpa = [al.n, al.dari]; o.murojaah = L.murojaahJuz(s).map(x => [x.juz, x.tgl, x.hari]); o.salah = L.salahSantri(s.id).urut.map(x => [x.t, x.n]); o.ujian = ["mid", "smt"].map(j => L.materiUjian(s, j).map(x => [x.juz, x.items]));
  o.rg = {}; for (const k in rg) { const td = L.tahfidzDalam(s.id, rg[k]), mp = L.mutPersen(s.id, rg[k]), iz = L.izinDalam(s.id, rg[k]), pl = L.pelanggaranDalam(s.id, rg[k]), hd = L.hafalanDalam(s.id, rg[k]);
    o.rg[k] = { hq: mapkh(td.kh), kl: mapkh(L.kehadiranKelas(s.id, null, rg[k])), td: [td.zBaris, td.zHari, td.zSetor, td.muro, td.muroHal, td.muroNilai, td.manzil, td.tasmiLulus, td.tasmiUji, td.tahsin, td.tahsinHal], hd: [hd.baris, hd.setor, hd.hari], mp: [mp.ibadah, mp.adab, mp.hari, mp.isi, mp.dikecualikan, mp.menyusul, bul(mp.potong), [bul(mp.nIbadah[0]), mp.nIbadah[1]], mp.nAdab, L.mutKurang(mp)], pb: (x => [x.hari, x.isi, x.ibadah, x.adab])(L.mutPerButir(s.id, rg[k])), hm: L.hadirMapel(s.id, L.mapelKelas(s.kelas), rg[k]), iz: [iz.n, iz.telat], pl: [pl.ringan, pl.sedang, pl.berat, pl.poinRingan, pl.poinSB] }; }
  const tt = Ph.tertinggal(s), rp = Ph.rencanaPekan(s); o.tertinggal = tt && [tt.pct, tt.dapat, tt.target, tt.targetHari, tt.turun, tt.kurang, tt.sebab, tt.skor]; o.rencana = rp && rp.hari ? [rp.baris, rp.murojaah, rp.dapat, [...rp.sudah].sort((x, y) => x - y)] : null;
  o.lencana = Lc.lencanaSantri(s).map(x => [x.judul, x.dapat, x.dapat ? "" : x.prog]); o.wali = Object.fromEntries(Object.keys(rg).map(k => [k, ["halaqah", "kbm", "asrama"].map(j => L.hariAktifDalam(rg[k], j, L.pondokOfSantri(s)).length > 0)]));
  hasil.santri[s.id] = o; }
for (const h of new Set(ss.map(s => s.halaqah))) hasil.halaqah[h] = Object.keys(rg).map(k => { const x = L.kinerjaHalaqah(h, rg[k]); return [x.sesi, x.isi, x.pct]; });
for (const k of ["7", "8", "9A"]) hasil.kelas[k] = Object.keys(rg).map(q => { const x = L.kinerjaMapel(null, rg[q], k); return [x.sesi, x.absen, x.jurnal, x.pct, x.pctJ]; });
hasil.mapel = m; hasil.kunciNilai = L.nilaiKey(m, "8"); hasil.kode = [L.kodeSemester(), L.akhiranSemester(), L.labelSemester()];
// evaluasi: angka, kesimpulan, butir tindak lanjut, dan rincian tiap bidang
S.peranStaf = () => ["wadir_kesantrian"];
const ringkasEv = e => ({ kosong: e.kosong, angka: e.ringkas.map(x => [x.k, x.label, x.v ?? null, x.teks, x.ket || "", x.nada || "", x.lalu ?? null, x.laluLabel || null, E.selisihTeks(x, e.laluLabel)]), kesimpulan: e.kesimpulan, perhatian: e.perhatian.map(x => [x.id || null, x.nama, x.sub, x.isu, x.pj || null, x.pondok || null]), baik: e.baik.map(x => [x.id || null, x.nama, x.t]), kol: e.rinci ? e.rinci.kol : [], baris: e.rinci ? e.rinci.rows : [], catatan: e.catatan, lalu: e.perhatianLalu ? [e.perhatianLalu.kunci, e.perhatianLalu.items.length] : null });
const semuaS = L.santriList(), pasang = [...new Map(L.jadwalAll().filter(j => ["7", "8", "9A"].includes(j.kelas)).map(j => [`${j.mapel}|${j.kelas}`, [j.mapel, j.kelas]])).values()], stafE = ["yudistira", "izzudin", "kaafi", "rangga"].map(L.staffById).filter(Boolean);
hasil.pasang = pasang; hasil.evaluasi = {};
for (const k of ["pekanan", "bulanan", "semester"]) hasil.evaluasi[k] = { tahfidz: ringkasEv(E.denganLalu(x => E.evTahfidz(semuaS, x, { jenis: k }), k, rg[k])), asrama: ringkasEv(E.denganLalu(x => E.evAsrama(semuaS, x), k, rg[k])), kesantrian: ringkasEv(E.denganLalu(x => E.evKesantrian(semuaS, x), k, rg[k])),
  mapel: ringkasEv(E.denganLalu(x => E.evMapel(pasang, x, { nilai: k === "semester" }), k, rg[k])), kinerja: ringkasEv(E.denganLalu(x => E.evKinerja(stafE, x), k, rg[k])), ananda: ringkasEv(E.denganLalu(x => E.evAnanda(semuaS[1], x, { jenis: k }), k, rg[k])) };
hasil.kinerja = {}; for (const g of ["yudistira", "kaafi", "syamsul", "hidayat"].map(L.staffById).filter(Boolean)) for (const ym of ["2027-01", "2027-02"]) { const x = Kj.nilai(g, ym); hasil.kinerja[g.id + "|" + ym] = x && { total: x.total, dasar: x.dasar, lalu: x.laluDasar, poros: x.poros, otomatis: x.otomatis, hasil: Object.fromEntries(Object.entries(x.hasil).map(([k, v]) => [k, v && [v.s, v.src]])) }; }
hasil.khidmah = Object.fromEntries(mus.map(g => { const x = Kh.rekapKhidmah(g, rg.bulanan); return [g, [x.hari, x.hariIsi, x.dikecualikan, x.pct, Object.fromEntries(Object.entries(x.perButir).map(([k, v]) => [k, [v.n, v.ok]]))]]; }));
// tiap tanggal dan pondok: sesi yang jalan, butir mutaba'ah, dan butir ceklis musyrif
hasil.harian = {}; for (let t = "2026-12-28"; t <= kini; t = L.addDays(t, 1)) for (const p of ["29", "21"]) hasil.harian[t + "|" + p] = [L.sesiAktif(t, p), L.hariAktif(t, "mutabaah", p), L.hariAktif(t, "kbm", p), L.ibadahHari(t, p), L.ibadahHari(t, p, { ibadah: [] }).length, Kh.unitKhidmah(t, p).map(u => u.id).sort()];
// mulai tertinggal: setoran dua pekan terakhir dihilangkan, sebagian sesi diabsen alpa
const potong = "2027-01-28", asli = JSON.stringify(d); hasil.potong = potong; for (const k in d.setoran) if (d.setoran[k].tanggal >= potong) delete d.setoran[k];
for (const x of Object.values(d.absenHalaqah)) if (x.tanggal >= "2027-02-08") for (const k in x.status) x.status[k] = "A";
set(); hasil.tertinggal = Object.fromEntries(L.santriList().map(s => { const x = Ph.tertinggal(s); return [s.id, x && [x.pct, x.dapat, x.target, x.targetHari, x.turun, x.kurang, x.sebab, x.skor]]; })); Object.assign(d, JSON.parse(asli)); set();
hasil.ranking = Object.fromEntries(["mid", "smt"].map(j => { const x = Rk.hitungRanking(j), b = y => [y.s.id, Object.values(y.k).map(v => (v == null ? null : bul(v))), y.mtIsi, y.poin, y.kurang, y.belum, y.total, y.no ?? null]; return [j, [x.ok.map(b), x.belum.map(b)]]; }));
hasil.hadirHari = {}; hasil.status = {}; for (let t = "2026-12-28"; t <= kini; t = L.addDays(t, 1)) { hasil.hadirHari[t] = mapkh({ ...L.hadirHari(t), sesi: 0 });
  hasil.status[t] = ss.map(s => [L.statusHalaqah(s, t, "Shubuh"), L.statusHalaqah(s, t, "Dhuha"), L.statusHalaqah(s, t, "Malam"), L.jadwalHari(t).filter(j => j.kelas === s.kelas).map(j => L.statusKelas(s.id, j, t)), !!L.suratPenuh(s, t), L.nilaiIbadah(s, t, d.mutabaah[s.id + "_" + t] || null).map(x => [x[0], x[1], x[2]])]); }
hasil.rincian = Object.fromEntries(ss.map(s => [s.id, Object.fromEntries(Object.keys(rg).map(k => { const { m: _, ...mt } = Rn.isiMut(s.id, rg[k]), t = x => ({ ...x, baris: x.baris.map(b => b.map(String)) }); return [k, [t(Rn.isiHadir(L.kehadiranHalaqah(s.id, rg[k]), "halaqah")), t(Rn.isiHadir(L.kehadiranKelas(s.id, null, rg[k]), "pertemuan")), t(mt)]]; }))]));
// teks halaman "Cara nilai dihitung", sama persis dengan web
{ const q = x => JSON.stringify(x).replace(/\$/g, "\\$"), ls = l => `[${l.map(q).join(", ")}]`, bt = ([j, l, c]) => `(${q(j)}, ${ls(l)}, ${c ? q(c) : "null"})`, dua = f => `const ${f}Cara = {true: ${f === "umum" ? bt(An.umum(true)) : f === "pembuka" ? ls(An.pembuka(true)) : q(An.penutup(true))}, false: ${f === "umum" ? bt(An.umum(false)) : f === "pembuka" ? ls(An.pembuka(false)) : q(An.penutup(false))}};\n`;
  fs.writeFileSync(R + "flutter_app/lib/cara_nilai_web.dart", "// DIBUAT OTOMATIS oleh uji/acuan_aturan.mjs dari src/aturan_nilai.js dan src/bantuan_layar.js. Jangan diubah dengan tangan.\n// Kunci true = orang tua. Butir: (judul, kalimat, contoh).\n\n"
    + `const daftarNilaiCara = <(String, String, String)>[${An.daftarNilai().map(x => `(${x.map(q).join(", ")})`).join(", ")}];\n` + ["pembuka", "umum", "penutup"].map(dua).join("")
    + `const bagianCara = <String, (String, List<(String, List<String>, String?)>)>{\n${Object.entries(An.BAGIAN).map(([k, f]) => { const b = f(); return `  ${q(k)}: (${q(b.t)}, [\n${b.l.map(x => `    ${bt(x)},\n`).join("")}  ]),\n`; }).join("")}};\n`
    + `const layarCara = ${JSON.stringify([...LAYAR_CARA]).replace("[", "{").replace("]", "}").replace(/,/g, ", ")};\n`); }
hasil.terbit = T.daftarTerbit().map(x => [x.id, x.judul, x.label, L.ymd(x.terbit)]);
fs.writeFileSync(R + "flutter_app/test/acuan_aturan.json", JSON.stringify({ data: d, hasil }));
console.log("santri", ss.length, "setoran", Object.keys(d.setoran).length, "ukuran", fs.statSync(R + "flutter_app/test/acuan_aturan.json").size); process.exit(0);
