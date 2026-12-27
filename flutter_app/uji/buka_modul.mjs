// Membuka bagian dalam dua modul web (tabel ejaan, kosa kata, indeks soal) untuk penyusun isi HP, tanpa mengubah berkas web.
const TAMBAH = {
  "/src/paham.js": "\nexport { _kenal, _nama, GAUL, EJAAN, TETAP, AWAL_P, AWAL_T, AWAL_K, _ungkap, ASPEK };",
  "/src/tanya_kitab.js": "\nexport { _sin, indeksTanya };",
  "/src/fiqih.js": "",
};
export async function load(url, konteks, lanjut) {
  const h = await lanjut(url, konteks), k = Object.keys(TAMBAH).find(x => url.endsWith(x));
  return k && TAMBAH[k] ? { ...h, source: String(h.source) + TAMBAH[k] } : h;
}
