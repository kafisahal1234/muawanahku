// v9.21 Penggabungan coretan kitab (murni hitungan, tanpa penyimpanan; diuji test/coretan_gabung.mjs).
// Isi satu kitab = { stb: {"halaman-paragraf": {kata: warna}}, pena: {halaman: [garis]}, tanda: {halaman: waktu}, catat: {halaman: teks},
//   belajar: kemajuan belajar kitab {kunci berhuruf: angka} (disiapkan untuk rilis berikutnya; tidak ikut geseran nomor halaman) }
export const BIDANG = ["stb", "pena", "tanda", "catat", "belajar"];
const objek = o => (o && typeof o === "object" && !Array.isArray(o) ? o : {});

// sidik pendek sebuah isi: dipakai mengingat "isi terakhir yang sudah sama dengan di akun" tanpa menyimpan salinannya
export function sidik(v) {
  if (v === undefined) return "";
  const s = JSON.stringify(v); let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  return ((a >>> 0).toString(36) + (b >>> 0).toString(36));
}
export function sidikSemua(isi) { const o = {}; BIDANG.forEach(f => { o[f] = {}; const x = objek(isi[f]); Object.keys(x).forEach(k => { o[f][k] = sidik(x[k]); }); }); return o; }

// halaman yang sama diubah di dua HP sejak terakhir sama → tidak ada yang dibuang
function keduanya(f, di, dariAkun) {
  if (di === undefined) return dariAkun; if (dariAkun === undefined) return di; // satu menghapus, satu mengubah → yang berisi dipertahankan
  if (f === "stb") return { ...dariAkun, ...di };
  if (f === "pena") { const ada = new Set(dariAkun.map(g => JSON.stringify(g))); return [...dariAkun, ...di.filter(g => !ada.has(JSON.stringify(g)))]; }
  if (f === "catat") return di.includes(dariAkun) ? di : dariAkun.includes(di) ? dariAkun : (di + "\n" + dariAkun).slice(0, 1000);
  return Math.max(di, dariAkun);
}
// di = isi di HP ini, dasar = sidik saat terakhir sama (kosong = belum pernah), akun = isi di akun
export function gabung(di, dasar, akun) {
  const h = {};
  BIDANG.forEach(f => {
    const a = objek(di[f]), b = objek(akun[f]), d = objek(dasar && dasar[f]), o = (h[f] = {});
    new Set([...Object.keys(a), ...Object.keys(b)]).forEach(k => {
      const sa = sidik(a[k]), sb = sidik(b[k]), sd = d[k] || "";
      const v = sa === sb ? a[k] : sa === sd ? b[k] : sb === sd ? a[k] : keduanya(f, a[k], b[k]);
      if (v !== undefined) o[k] = v;
    });
  });
  return h;
}
export const samaIsi = (a, b) => BIDANG.every(f => { const x = objek(a[f]), y = objek(b[f]), kx = Object.keys(x); return kx.length === Object.keys(y).length && kx.every(k => sidik(x[k]) === sidik(y[k])); });

// halaman baru yang disisipkan di tengah kitab menggeser nomor halaman (daftar `geser`: [kitab, tahap, mulai indeks lama, jumlah halaman])
export const tahapKitab = (geser, k) => geser.reduce((t, g) => (g[0] === k ? Math.max(t, g[1]) : t), 0);
// halaman lama dipecah: `lama` = jumlah paragraf tiap halaman lama, `baru` = paragraf pertama tiap halaman baru (nomor urut sekitab)
function pecahKunci(x, lama, baru) {
  const awal = lama.reduce((a, n) => [...a, a[a.length - 1] + n], [0]), y = {};
  Object.keys(x).forEach(key => {
    const [i, ...j] = key.split("-"); if (isNaN(+i) || awal[+i] === undefined) { y[key] = x[key]; return; }
    const p = awal[+i] + (j.length ? +j[0] : 0); let h = 0; while (h + 1 < baru.length && baru[h + 1] <= p) h++;
    y[j.length ? [h, p - baru[h], ...j.slice(1)].join("-") : h] = x[key];
  });
  return y;
}
// halaman mengikuti cetakan: `peta` per halaman lama = [halaman baru untuk tanda/catatan/coretan, [[halaman, paragraf] tiap paragraf lama]]
function petaKunci(x, peta) {
  const y = {};
  Object.keys(x).forEach(key => {
    const [i, j, ...sisa] = key.split("-"), p = isNaN(+i) ? null : peta[+i]; if (!p) { y[key] = x[key]; return; }
    y[j === undefined ? p[0] : [...(p[1][+j] || [p[0], j]), ...sisa].join("-")] = x[key];
  });
  return y;
}
export function geserKunci(geser, k, sejak, o) {
  let x = objek(o);
  geser.filter(g => g[0] === k && g[1] > sejak).forEach(([, , dari, n, baru]) => {
    if (dari === "pecah") { x = pecahKunci(x, n, baru); return; }
    if (dari === "peta") { x = petaKunci(x, n); return; }
    const y = {}; Object.keys(x).forEach(key => { const [i, ...j] = key.split("-"); if (isNaN(+i)) { y[key] = x[key]; return; } y[[+i >= dari ? +i + n : +i, ...j].join("-")] = x[key]; }); x = y;
  });
  return x;
}
