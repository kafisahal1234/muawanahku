// Akun Server (31 Des 2026, permintaan pemilik): pemegang aplikasi, terpisah dari Admin pondok. Dibuat Admin sekali di Data Master → Akun.
// mk_server/aktif ditulis Akun Server saat pertama kali masuk. Sejak itu konten, pantauan, infaq, dan akun Admin hanya diatur Server.
// Sandi Server hilang: pemilik proyek menghapus mk_server/aktif di Firebase Console, lalu Admin bisa mengganti sandinya lagi.
import { S, put } from "./store.js";
import * as L from "./logic.js";
import { bacaDoc } from "./cloud.js";

// Aturan database baru menutup mk_serverUji untuk siapa pun; aturan lama membukanya untuk staf. Selama masih lama, Akun Server jangan dibuat.
export async function aturanServerSiap() {
  if (!S.cloud) return "siap";
  try { await bacaDoc("serverUji", "x", true); return "lama"; } catch (e) { return /permission/i.test(String(e && (e.code || e.message))) ? "siap" : "putus"; }
}
let _jalan = false;
export async function aktifkanServer(st) {
  if (_jalan || !S.ready || S.terputus || !st || !(st.roles || []).includes("server") || L.serverAktif()) return;
  _jalan = true;
  try {
    if ((await aturanServerSiap()) !== "siap") throw new Error("aturan");
    // akun Admin yang sudah ada ditandai lebih dulu, supaya sandinya hanya bisa diganti Server
    for (const g of L.STAFF.filter(x => x.id !== st.id && x.username && L.akunTinggi(x) && L.akunOv(x.username)))
      if (!(await put("akun", g.username, { tk: g.roles.includes("server") ? "server" : "admin" }, { gabung: true }))) throw new Error("tanda");
    await put("server", "aktif", { oleh: st.id, ts: Date.now() });
  } catch (e) { console.warn("Akun Server belum aktif:", e && e.message); setTimeout(() => { _jalan = false; }, 60000); return; }
  _jalan = false;
}
