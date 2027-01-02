// Membuka bagian dalam modul web (tabel ejaan, kosa kata, indeks soal, tabel tajwid) untuk penyusun isi HP, tanpa mengubah berkas web.
const TAMBAH = {
  "/src/paham.js": "\nexport { _kenal, _nama, GAUL, EJAAN, TETAP, AWAL_P, AWAL_T, AWAL_K, _ungkap, ASPEK };",
  "/src/tanya_kitab.js": "\nexport { _sin, indeksTanya };",
  "/src/tajwid_app.js": "\nexport { KELOMPOK_BAB, TUHFAH_BAB, TOPIK, KATA_VIDEO, KATA_MATERI };",
  "/src/tajwid_gambar.js": "\nexport { LIDAH, LABEL, BENTUK };",
  "/src/tajwid_peta.js": "\nexport { NAMA_WARNA };",
  "/src/tajwid_cari.js": "\nexport { BUANG };",
};
// layar web memuat preact dan tampilan; yang dipakai di sini hanya tabelnya, jadi impornya dibuang kecuali dari berkas data
const DATA = /\/(buku_peta|tajwid_kurikulum|tajwid_contoh|tajwid_soal|peta_makhraj)\.js"/;
const TANPA_LAYAR = /\/src\/tajwid_(app|gambar|peta)\.js$/;
const tanpaLayar = t => "const pasangPembukaTajwid = () => {};\n" + t.replace(/^import [^;]*?from "[^"]+";/gm, x => (DATA.test(x) ? x : ""));
export async function load(url, konteks, lanjut) {
  const h = await lanjut(url, konteks), k = Object.keys(TAMBAH).find(x => url.endsWith(x));
  if (!k) return h;
  const t = String(h.source);
  return { ...h, source: (TANPA_LAYAR.test(url) ? tanpaLayar(t) : t) + TAMBAH[k] };
}
