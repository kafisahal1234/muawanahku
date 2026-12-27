// Tabel kecil menu Artikel & Video untuk HP: kredit foto sampul (foto asli berlisensi bebas di aset_artikel) dan soal Fiqih yang cocok dengan judul kajian.
export async function isiKajian({ muat, tulis }) {
  const { FOTO } = await muat("artikel_foto"), { MASALAH } = await muat("fiqih_peta");
  return tulis("kajian", { foto: FOTO, fiqih: MASALAH.filter(m => m.cari).map(m => [m.id, m.t, m.cari]) });
}
