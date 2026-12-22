// v8.97 simpanan petunjuk pengguna baru (di HP saja): mq:petunjuk:<akun> = { mulai, aktif, lihat: [layar] }.
// Tanpa impor dari ui.js supaya bisa dipakai SubHeader.
const LAMA = 14 * 864e5;
let akun = "", sim = null;
const kunci = () => "mq:petunjuk:" + akun;
export const akunPetunjuk = () => akun;
export function bacaPetunjuk() {
  if (sim) return sim;
  try { sim = JSON.parse(localStorage.getItem(kunci()) || "null"); } catch (e) { }
  return sim || (sim = { mulai: 0, aktif: 0, lihat: [] });
}
const tulis = () => { try { localStorage.setItem(kunci(), JSON.stringify(sim)); } catch (e) { } };
// dipanggil saat akun dikenali. `lama` = akun ini sudah pernah dipakai di perangkat ini sebelum fitur ada → petunjuk tidak dinyalakan
export function pakaiAkun(u, lama) {
  const id = u && u.kind !== "tamu" ? u.kind + ":" + u.id : ""; if (id === akun) return;
  akun = id; sim = null; if (!id) return;
  let ada = null; try { ada = localStorage.getItem(kunci()); } catch (e) { }
  if (!ada) { sim = { mulai: Date.now(), aktif: lama ? 0 : 1, lihat: [] }; tulis(); }
}
export function baruDisini(layar) {
  if (!akun) return false; try { if (localStorage.getItem("mq:panduan-lewati") && !localStorage.getItem("mq:petunjuk-uji")) return false; } catch (e) { return false; }
  const s = bacaPetunjuk(); return !!s.aktif && Date.now() - s.mulai < LAMA && !s.lihat.includes(layar);
}
export function simpanPetunjuk(layar) { if (!akun) return; const s = bacaPetunjuk(); if (layar === "*") s.aktif = 0; else if (!s.lihat.includes(layar)) s.lihat.push(layar); tulis(); }
export function nyalakanPetunjuk() { if (!akun) return; sim = { mulai: Date.now(), aktif: 1, lihat: [] }; tulis(); }
