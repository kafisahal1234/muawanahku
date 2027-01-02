// Pilihan waktu sholat tiap orang (v29.10): cara menghitung, koreksi, dan yang ditulis untuk pengirim notifikasi. Harus "ATUR SHOLAT SALAH 0".
import { jadwalMenit, LOKASI_PONDOK, URUTAN, WAJIB } from "../src/sholat.js";
import { rapikan, hitungan, untukServer } from "../src/sholat_atur.js";
let salah = 0; const cek = (ok, t, x) => { if (!ok) { salah++; console.log("SALAH", t, JSON.stringify(x)); } };
const T = "2027-01-04", dasar = jadwalMenit(T), a = rapikan({}), pakai = d => jadwalMenit(T, { ...LOKASI_PONDOK, hit: hitungan(rapikan(d)) });
cek(URUTAN.every(k => a.waktu[k] === (WAJIB.includes(k) ? 2 : 0)) && a.jelang && a.ikut && a.otomatis && hitungan(a) === null, "bawaan sama dengan sebelumnya", a);
cek(JSON.stringify(pakai({})) === JSON.stringify(dasar) && JSON.stringify(pakai({ otomatis: false })) === JSON.stringify(dasar), "otomatis dan Kemenag sama");
cek(JSON.stringify(pakai({ metode: "mwl", koreksi: { Subuh: 5 } })) === JSON.stringify(dasar), "otomatis menyala: pilihan sendiri tidak dipakai");
const t = pakai({ otomatis: false, metode: "tarjih" }); cek(t.Subuh - dasar.Subuh >= 7 && t.Subuh - dasar.Subuh <= 10 && t.Imsak === t.Subuh - 10 && t.Isya === dasar.Isya && t.Maghrib === dasar.Maghrib, "Subuh 18 derajat", [dasar, t]);
const m = pakai({ otomatis: false, metode: "mwl" }); cek(m.Subuh === t.Subuh && m.Isya < dasar.Isya, "Isya 17 derajat", m);
const k = pakai({ otomatis: false, koreksi: { Subuh: 3, Isya: -99, Terbit: 5 } }); cek(k.Subuh === dasar.Subuh + 3 && k.Imsak === dasar.Imsak + 3 && k.Isya === dasar.Isya - 10 && k.Terbit === dasar.Terbit, "koreksi", k);
const r = rapikan({ waktu: { Imsak: 2, Dhuha: 1, Zuhur: 0, Isya: "x" }, metode: "abc" }); cek(r.waktu.Imsak === 0 && r.waktu.Dhuha === 1 && r.waktu.Zuhur === 0 && r.waktu.Isya === 2 && r.metode === "kemenag", "isi keliru dirapikan", r);
cek(JSON.stringify(untukServer(a, true)) === '{"lepas":[],"tambah":[]}', "bawaan ke server"); cek(JSON.stringify(untukServer(rapikan({ ...r, jelang: false }), true)) === '{"lepas":["jelang","Zuhur"],"tambah":["Dhuha"]}', "pilihan ke server"); cek(untukServer(r, false).lepas.length === 6 && !untukServer(r, false).tambah.length, "dimatikan semua");
console.log("ATUR SHOLAT SALAH", salah);
