// Lokasi jadwal sholat: nama kecamatan, zona waktu, dan pencarian. Harus "WILAYAH SALAH 0". Jalankan: node test/wilayah.mjs
import { readFileSync } from "fs";
import { terdekat, cariWilayah } from "../src/wilayah.js";
const d = JSON.parse(readFileSync(new URL("../aset_wilayah/wilayah.json", import.meta.url), "utf8")); let salah = 0;
const cek = (ok, t, x) => { if (!ok) { salah++; console.log("SALAH", t, JSON.stringify(x)); } };
// [tempat, lintang, bujur, kota, zona]. Surabaya, Jember, Pontianak, dan Palangka Raya dulu keliru satu jam atau dekat batas zona.
for (const [t, lat, lng, kota, z] of [["Metro", -5.113, 105.307, "Kota Metro", 7], ["Monas", -6.1754, 106.8272, "Jakarta Pusat", 7], ["Surabaya", -7.2575, 112.7521, "Kota Surabaya", 7], ["Jember", -8.172, 113.7, "Kab. Jember", 7], ["Banyuwangi", -8.219, 114.369, "Kab. Banyuwangi", 7],
  ["Pontianak", -0.0263, 109.3425, "Kota Pontianak", 7], ["Palangka Raya", -2.21, 113.92, "Kota Palangkaraya", 7], ["Banjarmasin", -3.319, 114.592, "Kota Banjarmasin", 8], ["Denpasar", -8.6705, 115.2126, "Kota Denpasar", 8], ["Makassar", -5.1477, 119.4327, "Kota Makassar", 8], ["Ambon", -3.6954, 128.1814, "Kota Ambon", 9], ["Ternate", 0.79, 127.384, "Kota Ternate", 9], ["Jayapura", -2.5337, 140.7181, "Kota Jayapura", 9]]) { const h = terdekat(d, lat, lng); cek(h && h.nama.endsWith(kota) && h.zona === z, t, h); }
// dekat tepi kecamatan: desa terdekat, bukan titik tengah kecamatan (v29.3)
for (const [lat, lng, kec] of [[-5.0781, 105.1683, "Bekri"], [-5.1273, 105.1576, "Bekri"], [-5.1044, 105.188, "Bumi Ratu Nuban"], [-5.113, 105.307, "Metro"]]) { const h = terdekat(d, lat, lng); cek(h.nama.startsWith(kec), "kecamatan " + kec, h); }
cek(terdekat(d, 21.42, 39.82) === null, "Makkah di luar Indonesia");
cek(cariWilayah(d, "metro pusat")[0].nama === "Metro Pusat, Kota Metro", "cari kecamatan", cariWilayah(d, "metro pusat")); cek(cariWilayah(d, "kota metro").length >= 5, "cari kota"); cek(!cariWilayah(d, "me").length && !cariWilayah(d, "qwerty").length, "cari kosong");
console.log("WILAYAH SALAH", salah); process.exit(salah ? 1 : 0);
