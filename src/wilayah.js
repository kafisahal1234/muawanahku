// Nama tempat, zona waktu, dan ketinggian untuk jadwal sholat (v27.7). Datanya aset_wilayah/wilayah.json (tools/wilayah/buat.py), dimuat saat dibutuhkan.
// Dicari di HP ini; posisinya tidak dikirim ke mana pun. Aplikasi HP memakai berkas yang sama (flutter_app/lib/wilayah.dart).
let janji = null;
export const muatWilayah = () => (janji = janji || fetch("wilayah.json?v=2").then(r => { if (!r.ok) throw new Error("http " + r.status); return r.json(); }).catch(e => { janji = null; throw e; }));
const kmKuadrat = (a, b, c, d) => { const x = (b - d) * Math.cos((a + c) * Math.PI / 360), y = a - c; return (x * x + y * y) * 12392; };
const jadi = (kab, k) => ({ nama: `${k[0]}, ${kab[0]}`, pendek: `${k[0]}, ${kab[0]}`, lat: k[1] / 1000, lng: k[2] / 1000, zona: kab[1], tinggi: k[3] });
// kecamatan dari desa terdekat (v29.3; titik tengah kecamatan sering keliru di tepinya); null = lebih dari 150 km dari kecamatan mana pun (di luar Indonesia)
export function terdekat(data, lat, lng) {
  let m = 150 * 150, h = null;
  data.forEach(kab => kab[2].forEach(k => {
    const t = k[4] && k[4].length ? k[4] : [0, 0];
    for (let i = 0; i < t.length; i += 2) { const d = kmKuadrat(lat, lng, k[1] / 1000 + t[i] / 500, k[2] / 1000 + t[i + 1] / 500); if (d < m) { m = d; h = [kab, k]; } }
  }));
  return h && jadi(...h);
}
const rapi = t => String(t || "").toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\b(kecamatan|kec|kabupaten|kab|kota)\b/g, " ").replace(/\s+/g, " ").trim();
// semua kata yang diketik harus ada di nama kecamatan atau kabupatennya; yang namanya diawali ketikan tampil dulu
export function cariWilayah(data, teks, maks = 20) {
  const q = rapi(teks); if (q.length < 3) return [];
  const kata = q.split(" "), l = [];
  data.forEach(kab => { const nk = rapi(kab[0]); kab[2].forEach(k => { const nc = rapi(k[0]), s = nc + " " + nk; if (kata.every(x => s.includes(x))) l.push([nc === q ? 0 : nk === q ? 1 : nc.startsWith(q) ? 2 : nk.startsWith(q) ? 3 : 4, kab, k]); }); });
  return l.sort((a, b) => a[0] - b[0]).slice(0, maks).map(x => jadi(x[1], x[2]));
}
