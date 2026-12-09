// Foto poster: setengah badan + latar dihapus, dikerjakan di HP (tanpa server) dengan MediaPipe Selfie Segmentation
// (Google, Apache-2.0; berkas di dist/seg/, dimuat hanya saat mengunggah foto). Hasil disimpan di profil:
//   fotoBadan  = JPEG 600×750 (potongan setengah badan, kepala ±6% dari atas)
//   fotoMasker = PNG 300×375 abu-abu (putih = badan, hitam = latar) → dipakai <mask> SVG di poster.
const OW = 600, OH = 750, MW = 300, MH = 375;
let _muat = null;
function muatSeg() {
  if (window.SelfieSegmentation) return Promise.resolve();
  if (_muat) return _muat;
  _muat = new Promise((res, rej) => { const s = document.createElement("script"); s.src = "seg/selfie_segmentation.js"; s.onload = () => res(); s.onerror = () => { _muat = null; rej(new Error("Model foto belum bisa dimuat (periksa internet).")); }; document.head.appendChild(s); });
  return _muat;
}
const kanvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
async function bacaGambar(file) {
  if (typeof file === "string") file = await (await fetch(file)).blob(); // v6.47: juga dari foto profil tersimpan (data URL)
  const url = URL.createObjectURL(file);
  try { const im = new Image(); im.src = url; await im.decode(); return im; } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
}
// file → { fotoBadan, fotoMasker } atau melempar galat bila badan tidak terdeteksi
export async function fotoPoster(file) {
  const im = await bacaGambar(file), k = Math.min(1, 1280 / Math.max(im.naturalWidth, im.naturalHeight));
  const w = Math.round(im.naturalWidth * k), h = Math.round(im.naturalHeight * k), c0 = kanvas(w, h);
  c0.getContext("2d").drawImage(im, 0, 0, w, h);
  await muatSeg();
  const ss = new window.SelfieSegmentation({ locateFile: f => "seg/" + f }); ss.setOptions({ modelSelection: 0 });
  let hasil;
  try {
    hasil = await new Promise((res, rej) => { const t = setTimeout(() => rej(new Error("Penghapus latar terlalu lama.")), 45000); ss.onResults(r => { clearTimeout(t); res(r); }); Promise.resolve(ss.send({ image: c0 })).catch(rej); });
  } finally { try { ss.close(); } catch (e) { } }
  // masker seukuran foto (alfa = keyakinan badan)
  const m = kanvas(w, h), gm = m.getContext("2d"); gm.drawImage(hasil.segmentationMask, 0, 0, w, h);
  // kotak badan dari masker kecil
  const sw = 160, sh = Math.max(1, Math.round(h * sw / w)), kc = kanvas(sw, sh), gk = kc.getContext("2d"); gk.drawImage(m, 0, 0, sw, sh);
  const d = gk.getImageData(0, 0, sw, sh).data; let x0 = sw, y0 = sh, x1 = -1, y1 = -1, n = 0;
  for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) if (d[(y * sw + x) * 4 + 3] > 128) { n++; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (n < sw * sh * 0.03) throw new Error("Badan santri tidak terdeteksi. Pakai foto setengah badan yang jelas.");
  const s = w / sw, bx0 = x0 * s, bx1 = (x1 + 1) * s, by0 = y0 * s, by1 = (y1 + 1) * s;
  // potongan 4:5: kepala ±6% dari atas, sampai bawah badan; lebar cukup untuk bahu
  let tinggi = (by1 - by0) / 0.94, lebar = tinggi * OW / OH;
  if (lebar < (bx1 - bx0) * 1.08) { lebar = (bx1 - bx0) * 1.08; tinggi = lebar * OH / OW; }
  const cx = (bx0 + bx1) / 2, px = cx - lebar / 2, py = by0 - tinggi * 0.06;
  const f = kanvas(OW, OH), gf = f.getContext("2d"); gf.fillStyle = "#DCE6E2"; gf.fillRect(0, 0, OW, OH);
  gf.drawImage(c0, px, py, lebar, tinggi, 0, 0, OW, OH);
  const mk = kanvas(MW, MH), g2 = mk.getContext("2d"); g2.drawImage(m, px, py, lebar, tinggi, 0, 0, MW, MH);
  const id = g2.getImageData(0, 0, MW, MH), p = id.data;
  // alfa → abu-abu; tepi dipertegas sedikit (0,2–0,8 → 0–1) agar tidak berbayang
  for (let i = 0; i < p.length; i += 4) { const a = Math.max(0, Math.min(1, (p[i + 3] / 255 - 0.2) / 0.6)), v = Math.round(a * 255); p[i] = p[i + 1] = p[i + 2] = v; p[i + 3] = 255; }
  g2.putImageData(id, 0, 0);
  return { fotoBadan: f.toDataURL("image/jpeg", 0.82), fotoMasker: mk.toDataURL("image/png") };
}
import { fotoPersegi } from "./common.js";
// foto profil (avatar) persegi + foto poster dari berkas yang sama
export async function siapkanFoto(file, n = 480) {
  const foto = await fotoPersegi(file, n);
  try { return { foto, ...(await fotoPoster(file)) }; } catch (e) { console.warn("Foto poster:", e && e.message); return { foto, gagalPoster: (e && e.message) || "Latar foto belum bisa dihapus." }; }
}

// v6.47 (laporan pengguna: poster masih memakai latar foto) — foto profil yang diunggah sebelum v5.35, atau saat penghapus latar
// gagal, belum punya fotoBadan/fotoMasker sehingga poster memakai lingkaran memudar. HP akun staf melengkapinya sendiri dari
// foto profil yang tersimpan (foto profil TIDAK diubah; hanya fotoBadan & fotoMasker ditambahkan). Satu foto sekali dicoba
// (gagal → posterGagal = sidik foto, tidak diulang sampai foto diganti).
import { S, all, get, put } from "./store.js";
import * as L from "./logic.js";
const sidikFoto = f => String(f || "").length + ":" + String(f || "").slice(-24);
let _jalan = false, _sentuh = 0;
try { addEventListener("pointerdown", () => { _sentuh = Date.now(); }, { passive: true, capture: true }); addEventListener("scroll", () => { _sentuh = Date.now(); }, { passive: true, capture: true }); } catch (e) { }
// v6.49 (laporan pengguna: aplikasi nge-lag): hanya saat HP benar-benar diam (tidak disentuh/digulir ≥ 6 dtk), jeda 10 dtk antar-foto
const tungguDiam = async () => { for (let i = 0; i < 60; i++) { if (!document.hidden && Date.now() - _sentuh > 6000) return true; await new Promise(r => setTimeout(r, 2000)); } return false; };
export async function lengkapiFotoPoster(st) {
  if (_jalan || !st || navigator.onLine === false) return; const cn = navigator.connection; if (cn && (cn.saveData || /2g/.test(cn.effectiveType || ""))) return;
  _jalan = true;
  try {
    const r = st.roles || [], semua = r.some(x => ["admin", "mudir", "wadir_kesantrian", "wadir_tahfidz", "wadir_kurikulum", "yayasan"].includes(x));
    const asr = new Set(L.ASRAMA.filter(a => a.musyrif === st.id).map(a => a.id)), santri = new Map(L.santriList().map(s => [s.id, s]));
    const boleh = id => id === st.id || semua || (id.startsWith("s_") && santri.has(id.slice(2)) && asr.has(santri.get(id.slice(2)).asrama));
    const antre = all("profil").filter(p => p && p.id && p.foto && !(p.fotoBadan && p.fotoMasker) && p.posterGagal !== sidikFoto(p.foto) && boleh(p.id)).slice(0, 3);
    for (const p of antre) {
      if (navigator.onLine === false || !(await tungguDiam())) break;
      await new Promise(r => setTimeout(r, 10000)); if (Date.now() - _sentuh < 6000 || document.hidden) continue;
      const kini = get("profil", p.id); if (!kini || kini.foto !== p.foto || (kini.fotoBadan && kini.fotoMasker)) continue;
      let tambah;
      try { tambah = await fotoPoster(p.foto); } catch (e) { tambah = { posterGagal: sidikFoto(p.foto) }; if (/dimuat/.test((e && e.message) || "")) break; }
      const baru = get("profil", p.id); if (!baru || baru.foto !== p.foto) continue;
      await put("profil", p.id, { ...baru, ...tambah });
    }
  } catch (e) { console.warn("Foto poster otomatis:", e && e.message); } finally { _jalan = false; }
}
