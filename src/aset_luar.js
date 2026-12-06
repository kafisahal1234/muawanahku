// v5.96: data besar dimuat hanya saat dibutuhkan (lihat tools/aset/luar.mjs). Berkas bertanda ?v=<hash> → disimpan permanen di HP.
import { useEffect, useState } from "preact/hooks";
/* global __ASET_LUAR__ */
const V = typeof __ASET_LUAR__ === "object" && __ASET_LUAR__ ? __ASET_LUAR__ : {};
const D = {}, P = {};
export const ASET_LUAR = Object.keys(V);
export const asetSiap = n => D[n];
export function muatAset(n) {
  if (D[n]) return Promise.resolve(D[n]);
  return P[n] || (P[n] = fetch(urlAset(n))
    .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
    .then(d => (D[n] = d))
    .catch(() => { delete P[n]; throw new Error(navigator.onLine === false ? "Belum tersimpan di HP ini. Sambungkan internet sekali, lalu coba lagi." : "Berkas tampilan belum bisa dimuat. Coba lagi sebentar."); }));
}
// komponen: kembalikan data bila sudah siap; bila belum, muat lalu gambar ulang. Galat → { galat, ulang }.
export function useAset(n) {
  const [, ubah] = useState(0), [galat, setGalat] = useState(null);
  useEffect(() => { if (!D[n]) muatAset(n).then(() => ubah(x => x + 1), e => setGalat(e)); }, [n, galat === null]);
  return D[n] || (galat ? { galat, ulang: () => setGalat(null) } : null);
}
export const urlAset = n => `aset/${n}.json?v=${V[n] || "0"}`;
