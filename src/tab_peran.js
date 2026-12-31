import * as L from "./logic.js";
// Tab bawah menyesuaikan peran: Beranda – Kabar (tengah) – Akun selalu ada, Cari selalu ada di posisi 2 atau 4.
export function tabStaf(st) {
  const r = (st && st.roles) || [], tim = ["tim", "Tim", "users"], kal = ["kalender", "Kalender", "cal2"];
  const mengajar = !!L.halaqahOf(st.id) || (st.ajar || []).length > 0;
  const penginput = r.some(x => ["guru_tahfidz", "guru_mapel", "musyrif", "wadir_tahfidz", "wadir_kurikulum", "wadir_kesantrian"].includes(x));
  const jadwal = ["jadwal", "Jadwal", "calendar"];
  let dua, empat;
  if (L.akunSistem(st)) { dua = ["pantauServer", "Pantauan", "eye"]; empat = kal; }
  else if (r.includes("mudir")) { dua = ["pantauan", "Pantauan", "eye"]; empat = mengajar ? jadwal : tim; }
  else if (r.includes("admin") && !mengajar) { dua = ["dataMaster", "Data Master", "grid"]; empat = ["daftarAkun", "Daftar Akun", "users"]; }
  else if (mengajar) { dua = jadwal; empat = penginput ? ["riwayat", "Riwayat", "clock"] : tim; }
  else { dua = tim; empat = penginput ? ["riwayat", "Riwayat", "clock"] : kal; }
  // v5.22 (keputusan pengguna): tombol tengah = Kabar (gaya Instagram); Cari menempati posisi Jadwal (atau posisi 4)
  const cari = ["cari", "Cari", "search"];
  if (dua[0] === "jadwal") dua = cari; else empat = cari;
  return [["home", "Beranda", "home"], dua, ["kabarTab", "Kabar", "kabar"], empat, ["akun", "Akun", "user"]];
}
