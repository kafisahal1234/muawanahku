// v5.96: logo aplikasi & foto gedung Beranda sebagai berkas gambar (dist/aset/*?v=hash), bukan teks base64 di dalam kode
/* global __ASET_URL__ */
const U = typeof __ASET_URL__ === "object" && __ASET_URL__ ? __ASET_URL__ : {};
export const APP_LOGO = U.logo || "icon-192.png";
export const HERO_GEDUNG = U.hero || "";
