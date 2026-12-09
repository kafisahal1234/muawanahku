// v6.42 Stempel pondok otomatis (keputusan pengguna): LOGO ASLI pondok berwarna dipasang aplikasi sendiri,
// tidak lagi menjadi bagian gambar tanda tangan ustadz. Dibuat sekali di HP (PNG tembus pandang — Word tidak
// menerima webp), lalu dipakai rapor, surat, PDF & Word.
// Dipasang hanya pada tanda tangan pejabat yang mengesahkan dokumen keluar: Mudir (rapor, surat pemberitahuan, SP,
// skorsing, pengembalian) dan Wadir Kesantrian pemberi izin (surat izin keluar/pulang). BAP & laporan internal tanpa stempel.
import { muatPaket } from "./paket.js";

let _url = null, _janji = null;
const dengar = new Set();

function muatGambar(src) { return new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; }); }

async function buat() {
  const im = await muatGambar((await muatPaket("poster")).ASET.pondok), k = 2, c = document.createElement("canvas");
  c.width = im.naturalWidth * k; c.height = im.naturalHeight * k; const g = c.getContext("2d");
  g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(im, 0, 0, c.width, c.height);
  return c.toDataURL("image/png");
}

// siapkan sekali; panggil fungsi `segar` setelah stempel jadi agar tampilan digambar ulang
export function siapkanStempel(segar) {
  if (_url) return Promise.resolve(_url);
  if (segar) dengar.add(segar);
  if (!_janji && typeof document !== "undefined") _janji = buat().then(u => { _url = u; dengar.forEach(f => { try { f(); } catch (e) { } }); dengar.clear(); return u; }).catch(() => null);
  return _janji || Promise.resolve(null);
}
export const stempelUrl = () => _url;

// <img> stempel untuk HTML rapor/surat: menimpa ±1/3 kiri tanda tangan
export const stempelImg = (cls = "stempel") => (_url ? `<img class="${cls}" src="${_url}" alt="">` : "");
