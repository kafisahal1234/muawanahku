import { DATA } from "./data.js";
import { LIBUR_NASIONAL, SETELAN_DEFAULT } from "./libur.js";
import { S, all, get, put, subscribe, segarkanTampilan, ONLINE, masukSesi, keluarSesi, perbaruiSesi, dengarUlang, mintaLama, dengarAkunPenuh } from "./store.js";
import { fbSiap, fbMasuk, salahSandi, santriDariKode } from "./cloud.js";
import { kini, wib, ymdWib, sekarangWib, hijriah, fmtHijriah, fmtMasehi } from "./waktu.js";
export { kini, wib, sekarangWib, hijriah, fmtHijriah, fmtMasehi };

// ---------------- tanggal ----------------
export const pad = n => String(n).padStart(2, "0");
export const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
// Tanggal operasional pondok selalu memakai jam server dalam zona WIB (Asia/Jakarta) — sama di semua akun (lihat waktu.js).
export const today = () => ymdWib();
export const HARI_ID = ["Ahad", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
export const BULAN = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
export function parseYmd(s) { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); }
// v8.24: hari (0 = Ahad … 6 = Sabtu) dari "YYYY-MM-DD", disimpan sementara — dipanggil ribuan kali saat menghitung rekap/kinerja
const _hari = new Map();
export function hariDari(s) { let d = _hari.get(s); if (d === undefined) { d = parseYmd(s).getDay(); if (_hari.size > 4000) _hari.clear(); _hari.set(s, d); } return d; }
export function fmtTgl(s, withDay = true) { const d = parseYmd(s); return (withDay ? HARI_ID[d.getDay()] + ", " : "") + d.getDate() + " " + BULAN[d.getMonth()] + " " + d.getFullYear(); }
export function fmtShort(s) { const d = parseYmd(s); return d.getDate() + " " + BULAN[d.getMonth()]; }
export function fmtJam(ts) { const w = wib(new Date(ts).getTime()); return pad(w.j) + "." + pad(w.mn); }
export function fmtDT(iso) { if (!iso) return "—"; const t = new Date(iso).getTime(); if (!Number.isFinite(t)) return "—"; const w = wib(t); return w.d + " " + BULAN[w.m - 1] + " · " + pad(w.j) + "." + pad(w.mn); }
export function weekStart(s) { const d = parseYmd(s); const k = (d.getDay() + 6) % 7; d.setDate(d.getDate() - k); return ymd(d); }
const _tambah = new Map();
export function addDays(s, n) { const k = s + "|" + n; let r = _tambah.get(k); if (r === undefined) { const d = parseYmd(s); d.setDate(d.getDate() + n); r = ymd(d); if (_tambah.size > 8000) _tambah.clear(); _tambah.set(k, r); } return r; }
export const hariIni = () => HARI_ID[hariDari(today())];

// ---------------- master ----------------
// Data guru & asrama bisa diubah Admin (staffEdit, asramaEdit); array diperbarui di tempat setiap data berubah
export const STAFF = [...DATA.staff];
export const ASRAMA = DATA.asrama.map(a => ({ ...a }));
export const HALAQAH = DATA.halaqah.map(h => ({ ...h }));
let _verMaster = 0, _asal = [];
function segarkanMaster() {
  const asal = [S.data.staffEdit, S.data.asramaEdit, S.data.halaqahEdit]; if (_verMaster && asal.every((x, i) => x === _asal[i])) return; // v26.3 tidak berubah: tidak disusun ulang
  _asal = asal; _verMaster++;
  const ed = S.data.staffEdit || {}, ae = S.data.asramaEdit || {};
  const base = DATA.staff.map(s => (ed[s.id] ? { ...s, ...ed[s.id] } : s));
  const extra = Object.entries(ed).filter(([id]) => !DATA.staff.find(s => s.id === id)).map(([id, v]) => ({ id, ajar: [], roles: [], ...v }));
  // satu username = satu akun: bila ada username kembar, yang pertama yang dipakai (mencegah akun tampil dobel)
  const dipakai = new Set(), unik = [...base, ...extra].filter(s => { const u = String(s.username || "").toLowerCase(); if (!u) return true; if (dipakai.has(u)) return false; dipakai.add(u); return true; });
  STAFF.splice(0, STAFF.length, ...unik);
  ASRAMA.splice(0, ASRAMA.length, ...DATA.asrama.map(a => (ae[a.id] ? { ...a, ...ae[a.id] } : { ...a })));
  const he = S.data.halaqahEdit || {};
  // nama halaqah bawaan mengikuti nama guru terkini (bila Admin mengganti nama akun), kecuali bernama khusus
  const namaIkut = h => { if (h.namaTetap) return h; const g = STAFF.find(s => s.id === h.guru); return g ? { ...h, nama: "Halaqah " + g.pendek } : h; };
  const hb = DATA.halaqah.map(h => (he[h.id] ? { ...namaIkut(h), ...he[h.id] } : namaIkut(h))), hx = Object.entries(he).filter(([id]) => !DATA.halaqah.find(h => h.id === id)).map(([id, v]) => ({ id, ...v }));
  HALAQAH.splice(0, HALAQAH.length, ...hb.concat(hx).filter(h => !h.hapus));
}
subscribe(segarkanMaster, true); segarkanMaster();
export const staffById = id => STAFF.find(s => s.id === id);
export const staffAman = id => STAFF.find(s => s.id === id) || { id, nama: "(akun tidak ditemukan)", pendek: "(akun tidak ditemukan)", roles: [], ajar: [] };
export const asramaById = id => ASRAMA.find(a => a.id === id);
// Versi aman: tidak pernah undefined (santri dengan asrama kosong/tidak dikenal)
export const asramaAman = id => ASRAMA.find(a => a.id === id) || { id: id || "", nama: "Belum ada asrama", musyrif: null, pondok: "" };
export const santriAman = id => santriById(id) || { id, nama: "(santri sudah dihapus)", kelas: "", asrama: "", awal: { selesai: [], aktif: 30, baris: 0 } };
export const KELAS = DATA.kelas;
export const MAPEL = DATA.mapel;
export const mapelById = id => MAPEL.find(m => m.id === id);
export const JAM = DATA.jam;
export const jamById = id => JAM.find(j => j.id === id);
export const asramaOf = staffId => ASRAMA.find(a => a.musyrif === staffId);
// Halaqah (kelompok tahfidz) terpisah dari asrama: anggota bisa dari asrama mana pun
export const halaqahById = id => HALAQAH.find(h => h.id === id);
export const halaqahOf = staffId => HALAQAH.find(h => h.guru === staffId);
export const halaqahSantri = s => halaqahById(s.halaqah) || null;
export const namaHalaqah = s => { const h = halaqahSantri(s); return h ? h.nama : "Belum ada halaqah"; };
export const guruHalaqah = s => { const h = halaqahSantri(s); return h ? staffById(h.guru) : null; };
export const ROLE_LABEL = { yayasan: "Yayasan", mudir: "Mudir", wadir_tahfidz: "Wadir Tahfidz", wadir_kurikulum: "Wadir Kurikulum", wadir_kesantrian: "Wadir Kesantrian",
  guru_tahfidz: "Guru Tahfidz", musyrif: "Wali Asrama", guru_mapel: "Guru Mapel", admin: "Admin", petugas_kesehatan: "Petugas Kesehatan", server: "Akun Server", wali: "Wali Santri" };
// Akun Server (31 Des 2026): memegang aplikasinya (konten, pantauan, akun Admin, infaq); Admin memegang data pondok.
// Pembagiannya baru berlaku sesudah Akun Server pertama kali masuk (mk_server/aktif). Sebelum itu Admin tetap memegang semuanya. Sama dengan konten() di firestore.rules.
export const serverAktif = () => !!get("server", "aktif");
const berperan = (st, r) => !!st && (st.roles || []).includes(r);
export const bolehKonten = st => berperan(st, "server") || (berperan(st, "admin") && !serverAktif());
export const akunTinggi = st => berperan(st, "admin") || berperan(st, "server"); // sesudah Server aktif, username, sandi, dan status akun ini hanya diatur Server
export const akunSistem = st => !!st && (st.roles || []).length > 0 && st.roles.every(r => r === "server"); // tidak ikut daftar ustadz, kinerja, dan laporan
// Admin pondok sesudah Server aktif: hanya akun dan data santri. Kalender, halaqah, pengumuman, saran, dan Info Pondok dipegang Mudir dan Wadir.
export const adminAkunSaja = st => serverAktif() && berperan(st, "admin") && hanyaPengurus(st);
// Server atau Admin yang tidak merangkap tugas lain: tanpa menu umum (Al-Qur'an, kitab, games, dan sejenisnya)
export const hanyaPengurus = st => !!st && (st.roles || []).length > 0 && st.roles.every(r => r === "server" || r === "admin") && !(st.ajar || []).length && !halaqahOf(st.id) && !asramaOf(st.id);

// v5.93 akun wali hanya membaca biodata ananda; santri lain dari data ringkas (mk_santriRingkas: nama, kelas, asrama, halaqah, ayah, milad)
let _rk = { src: null, ed: null, out: null };
function santriEditGabung() {
  const ed = S.data.santriEdit || {}, rk = S.data.santriRingkas || {};
  if (!Object.keys(rk).length) return ed;
  if (_rk.src === rk && _rk.ed === ed) return _rk.out;
  const out = {}; Object.entries(rk).forEach(([id, r]) => { const { ts, ...v } = r || {}; out[id] = v; }); Object.assign(out, ed);
  _rk = { src: rk, ed, out }; return out;
}
// v6.31 daftar santri disimpan sementara: dulu disusun ulang (gabung, saring, urut nama) SETIAP kali dipanggil —
// santriById memanggilnya untuk tiap pencarian sehingga layar rekap berat. Kini disusun sekali per perubahan data.
let _sl = { k: null, list: [], peta: new Map() };
function daftarSantri() {
  const ed = santriEditGabung(), k = [ed, DATA.santri, _verMaster];
  if (_sl.k && k.every((x, i) => x === _sl.k[i])) return _sl;
  const list = susunSantri(ed); _sl = { k, list, peta: new Map(list.map(s => [s.id, s])) }; return _sl;
}
export function santriList() { return daftarSantri().list.slice(); }
function susunSantri(ed) {
  const isi = o => Object.fromEntries(Object.entries(o || {}).filter(([k, v]) => !(["kelas", "asrama", "halaqah", "nama", "wali"].includes(k) && (v == null || v === ""))));
  const base = DATA.santri.map(s => (ed[s.id] ? { ...s, ...isi(ed[s.id]) } : s));
  const extra = Object.entries(ed).filter(([id]) => !DATA.santri.find(s => s.id === id)).map(([id, v]) => ({ id, awal: { selesai: [], aktif: 30, baris: 0 }, ...v }));
  return base.concat(extra).filter(s => !s.hapus).map(s => (s.halaqah && HALAQAH.some(h => h.id === s.halaqah) ? s : { ...s, halaqah: halaqahAsramaId(s.asrama) })).map(s => (typeof s.nama === "string" ? s : { ...s, nama: String(s.nama || "(tanpa nama)") })).sort((a, b) => a.nama.localeCompare(b.nama));
}
// v9.44 Arsip: santri yang sudah dikeluarkan (atau sudah naik kelas) tetap bisa dihitung memakai data `ubah` sementara, tanpa mengubah daftar santri.
export const santriDari = (id, ubah) => { const d = { ...((S.data.santriEdit || {})[id] || {}), ...(ubah || {}) }; delete d.hapus; return susunSantri({ [id]: d }).find(s => s.id === id); };
export function intipSantri(s, fn) { const p = daftarSantri().peta, ada = p.has(s.id), lama = p.get(s.id); p.set(s.id, s); try { return fn(s); } finally { if (ada) p.set(s.id, lama); else p.delete(s.id); } }
function halaqahAsramaId(aid) { const a = ASRAMA.find(x => x.id === aid), h = a && HALAQAH.find(x => x.guru === a.musyrif); return h ? h.id : null; }
export const santriById = id => daftarSantri().peta.get(id);
export const santriAsrama = aid => daftarSantri().list.filter(s => s.asrama === aid);
export const santriHalaqah = hid => daftarSantri().list.filter(s => s.halaqah === hid);
export const santriKelas = k => daftarSantri().list.filter(s => s.kelas === k);
export const pondokOfSantri = s => (s && (s.kelas === "7" || s.kelas === "8") ? "29" : "21");
export const initials = n => String(n || "?").replace(/^(M\.?|Muhammad|Muhamad)\s+/i, "").split(/\s+/).filter(w => /^\p{L}/u.test(w)).slice(0, 2).map(w => w[0]).join("").toUpperCase() || "?";

// ---------------- akun ----------------
export async function sha(t) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
}
export const akunOv = u => (S.data.akun || {})[u] || null;
// Kata sandi tidak pernah disimpan apa adanya: yang disimpan hanya sidik acak (hash). Akun tanpa hash tidak bisa masuk.
// st = data akun (memakai st.sandiHash bawaan bila belum ada hash di database) atau string sandi bawaan lama.
export async function cekSandi(u, p, st) { const ov = akunOv(u), h = ov && ov.hash ? ov.hash : st && typeof st === "object" ? st.sandiHash : null; if (h) { const x = await sha(u + ":" + p); return (ov && ov.kuat ? await sha(x) : x) === h; } return typeof st === "string" && !!st && p === st; }
// Akun Server: yang tersimpan sidik dari sidiknya (`kuat`), jadi Admin yang membaca daftar akun tidak bisa memakainya untuk masuk
export const sidikSimpan = async (h, kuat) => (kuat ? { hash: await sha(h), kuat: true } : { hash: h });
// Sandi bawaan saat Admin mereset: nama panggilan (tanpa gelar Ust./Miss) + 123, contoh Ust. Kafi → kafi123
export const sandiReset = st => { const w = String((st && (st.pendek || st.nama)) || "").replace(/^\s*(ust(adz|adzah|dzh|dz)?|ustazah|miss|mr|mrs|bu|pak)\.?\s+/i, "").trim().split(/\s+/)[0]; return (hurufKode(w) || (st && st.username) || "guru") + "123"; };
export const sandiAcak = () => { const a = "abcdefghjkmnpqrstuvwxyz", b = new Uint32Array(8); crypto.getRandomValues(b); return [...b].map((x, i) => (i < 4 ? a[x % a.length] : String(x % 10))).join(""); };
// hasil: {kind,id} | {err}
// Akun guru/pengurus: username + kata sandi. Akun yang dihapus Admin tidak bisa masuk.
export const staffAktif = () => STAFF.filter(s => !akunDihapus(s) && !akunSistem(s));
// Bisa masuk dengan username atau email pemulihan. Bila akun memasang email, sandi diperiksa ke Firebase (agar reset lewat email berlaku);
// saat tidak tersambung internet, dipakai salinan sandi di perangkat.
export const staffDariEmail = e => { const x = String(e || "").trim().toLowerCase(); return x.includes("@") ? STAFF.find(s => ((akunOv(s.username) || {}).email || "") === x) : null; };
// Versi online: sandi diperiksa server lewat sesi (lihat firestore.rules); data pondok baru dimuat setelah sesi diterima.
const pesanMasuk = e => (/permission/i.test(String(e && (e.code || e.message))) ? null : (e && e.message) || "Gagal tersambung. Coba lagi.");
async function loginOnline(masuk, p) {
  if (masuk.includes("@")) return { err: "Masuk memakai username, bukan email." };
  const h = await sha(masuk + ":" + p);
  try { await masukSesi({ jenis: "staff", u: masuk, h }); }
  catch (e) { const m = pesanMasuk(e); return { err: m || "Username atau kata sandi salah." }; }
  // pemeriksaan kedua di perangkat (juga melindungi selama aturan database lama masih terbuka)
  const st = STAFF.find(s => s.username === masuk), ov = akunOv(masuk) || {};
  if (!st || ov.hapus || ov.nonaktif || !(await cekSandi(masuk, p, st))) { await keluarSesi(); return { err: "Username atau kata sandi salah." }; }
  try { await perbaruiSesi({ sid: st.id }); if (akunTinggi(st)) dengarAkunPenuh(); } catch (e) { }
  // akun bawaan (admin) perlu sidik sandi & profil di database agar dikenali aturan server
  if (!(ov.hash) && st.sandiHash === h) { await put("akun", masuk, { ...ov, hash: h }); }
  if (st.id === "admin" && !(get("staffEdit", "admin"))) await put("staffEdit", "admin", { nama: st.nama, pendek: st.pendek, roles: st.roles, ajar: [], username: st.username });
  return { kind: "staff", id: st.id };
}
export async function login(username, password) {
  const masuk = (username || "").trim().toLowerCase(), p = password || "";
  if (ONLINE()) return loginOnline(masuk, p);
  // data akun guru ada di database: tunggu sinkron selesai dulu (maks. 25 detik) agar tidak salah dikira sandi keliru
  for (let i = 0; i < 100 && ONLINE() && !S.ready; i++) await new Promise(r => setTimeout(r, 250));
  const st = STAFF.find(s => s.username === masuk) || staffDariEmail(masuk);
  if (!st && ONLINE() && !S.ready) return { err: "Data akun belum termuat. Periksa internet lalu coba lagi." };
  const u = st ? st.username : masuk, ov = akunOv(u) || {};
  if (!st || ov.hapus || ov.nonaktif) return { err: "Username atau kata sandi salah." };
  if (ov.email && fbSiap()) {
    try {
      await fbMasuk(ov.email, p);
      const h = await sha(u + ":" + p);
      if (ov.hash !== h || ov.menungguReset) { const o = { ...ov, hash: h }; delete o.menungguReset; await put("akun", u, o); }
      return { kind: "staff", id: st.id };
    } catch (e) {
      if (salahSandi(e) && !(ov.menungguReset && (await cekSandi(u, p, st)))) return { err: "Username atau kata sandi salah." };
      if (salahSandi(e)) return { kind: "staff", id: st.id };
    }
  }
  if (!(await cekSandi(u, p, st))) return { err: "Username atau kata sandi salah." };
  return { kind: "staff", id: st.id };
}
// Wali santri: satu kotak kode akses = nama panggilan santri + tanggal lahir (DDMMYY) + 3 angka acak, huruf kecil semua.
// Contoh: panggilan Fulan, lahir 1 Januari 2012 → fulan010112384. (v5.93: 3 angka acak agar kode tidak bisa ditebak dari
// nama & tanggal lahir; kode lama tanpa angka acak masih diterima sampai BATAS_KODE_LAMA.)
// Akun wali melekat pada data santri: santri dihapus → kode akses otomatis tidak berlaku.
export function lahirSantri(s) {
  if (s.lahir) return { tgl: s.lahir, contoh: false };
  const n = parseInt(String(s.id).replace(/\D/g, ""), 10) || 1, th = s.kelas === "7" ? 2013 : s.kelas === "8" ? 2012 : 2011;
  return { tgl: `${th}-${pad(((n * 5) % 12) + 1)}-${pad(((n * 7) % 28) + 1)}`, contoh: true };
}
// Kode akses dikunci (s.kode) begitu biodata diubah wali, agar kode tidak ikut berubah saat nama/tanggal lahir diperbaiki
export const hurufKode = x => String(x || "").toLowerCase().normalize("NFD").replace(/[^a-z]/g, "");
export const tebakPanggilan = nama => String(nama || "").trim().split(/\s+/).find(x => !/^(m\.?|muh\.?|moh\.?|muhammad|muhamad|mohammad|ahmad)$/i.test(x)) || "";
export const dasarKode = s => hurufKode(s.panggilan) || hurufKode(tebakPanggilan(s.nama)) || hurufKode(s.wali) || "santri";
export const kodeHitung = s => { const [y, m, d] = lahirSantri(s).tgl.split("-"); return `${dasarKode(s)}${d}${m}${y.slice(-2)}`; };
// kode terkunci format lama (tahun 4 digit) diganti format baru; kode lama tetap diterima saat masuk agar wali tidak terkunci
const kodeFormatLama = k => /(^|\D)\d{8}$/.test(k || "");
export const kodeFormatBaru = k => /[a-z]\d{9}$/.test(k || "");
export const acak3 = () => { const b = new Uint32Array(1); crypto.getRandomValues(b); return String(b[0] % 1000).padStart(3, "0"); };
export const BATAS_KODE_LAMA = "2026-12-31"; // setelah tanggal ini kode tanpa 3 angka acak tidak berlaku lagi
export const kodeAkses = s => (kodeFormatBaru(s.kode) ? s.kode : s.kode && !kodeFormatLama(s.kode) ? s.kode : kodeHitung(s));
const kodeLama = s => { if (kodeFormatLama(s.kode)) return s.kode; if (kodeFormatBaru(s.kode)) return ""; const [y, m, d] = lahirSantri(s).tgl.split("-"); return `${s.wali}${d}${m}${y}`; };
const normKode = k => (k || "").toLowerCase().replace(/[^a-z0-9]/g, "");
// v6.7 (keputusan pengguna): masuk wali/santri = NIS + kata sandi (nama panggilan + tanggal lahir DDMMYY, mis. fulan010112)
// Di server terdaftar sebagai kunci mk_kodeWali "<nis><sandi>". Kode akses lama (dengan 3 angka acak) tetap berlaku.
export const sandiWali = s => kodeHitung(s);
export const nisBersih = n => String(n || "").replace(/\D/g, "");
export const kodeNis = s => (nisBersih(s.nis) ? nisBersih(s.nis) + kodeHitung(s) : "");
// sandi yang diketik: huruf kecil, tanpa spasi/tanda; tahun 4 angka (DDMMYYYY) diterima → DDMMYY
export const normSandi = p => { const k = normKode(p), m = k.match(/^(.*[a-z])(\d{2})(\d{2})(\d{4})$/); return m ? m[1] + m[2] + m[3] + m[4].slice(2) : k; };
export const cocokNis = (s, nis, p) => !!nisBersih(s.nis) && nisBersih(s.nis) === nisBersih(nis) && kodeHitung(s) === normSandi(p);
const PESAN_KODE = "Kode akses tidak dikenal. Periksa kembali kode dari wali asrama atau Admin pondok.";
const PESAN_KODE_LAMA = "Kode lama tidak dipakai lagi. Tanyakan username dan kata sandi ke wali asrama.";
export async function loginNis(nis, sandi) {
  const n = nisBersih(nis), p = normSandi(sandi); if (!n || !p) return { err: "Isi username dan kata sandi." };
  return loginWali(n + p, "Username atau kata sandi salah.");
}
export async function loginWali(kode, pesanSalah = PESAN_KODE) {
  const PESAN_KODE_ = pesanSalah;
  const k = normKode(kode); if (!k) return { err: "Isi kode akses." };
  if (ONLINE()) {
    try { await masukSesi({ jenis: "wali", kode: k }); }
    catch (e) { const m = pesanMasuk(e); return { err: m || (/^[a-z]+\d{6,8}$/.test(k) ? PESAN_KODE_LAMA : PESAN_KODE_) }; }
    let sid = ""; try { sid = await santriDariKode(k); } catch (e) { }
    if (!sid) { const sa = santriList().find(s => kodeAkses(s) === k || kodeNis(s) === k) || santriList().find(s => normKode(kodeLama(s)) === k); sid = sa ? sa.id : ""; }
    if (!sid) { await keluarSesi(); return { err: PESAN_KODE_ }; }
    return { kind: "wali", id: sid };
  }
  const sa = santriList().find(s => kodeAkses(s) === k || kodeNis(s) === k) || santriList().find(s => normKode(kodeLama(s)) === k);
  return sa ? { kind: "wali", id: sa.id } : { err: PESAN_KODE_ };
}
export const usernameOf = user => (user.kind === "staff" ? staffAman(user.id).username : santriAman(user.id).wali);

// ---------------- mushaf ----------------
export const juzLines = j => (j === 30 ? 345 : 300);
export const juzPages = j => (j === 30 ? 23 : 20);
export function pageOf(juz, hal) { return juz === 30 ? 581 + hal : 20 * (juz - 1) + 1 + hal; }
export function posLabel(juz, baris) {
  // v5.76 (keputusan pengguna): satu halaman penuh (15 baris) = pindah ke halaman berikutnya baris 0 (mis. 150 baris → hal. 11 · baris 0)
  if (!baris) return `Juz ${juz} · belum mulai`;
  if (baris >= juzLines(juz)) return `Juz ${juz} · selesai`;
  return `Juz ${juz} · hal. ${Math.floor(baris / 15) + 1} · baris ${baris % 15}`;
}
function ayahAt(page, line) {
  const p = DATA.pages[Math.max(0, Math.min(603, page - 1))];
  const [fs, fa, ls, la] = p; const seq = [];
  for (let s = fs; s <= ls; s++) { const a0 = s === fs ? fa : 1, a1 = s === ls ? la : DATA.ayah[s - 1]; for (let a = a0; a <= a1; a++) seq.push([s, a]); }
  const i = Math.min(seq.length - 1, Math.floor(((line - 1) / 15) * seq.length));
  return seq[Math.max(0, i)];
}
export function ayahAtBaris(juz, baris) { const hal = Math.ceil(baris / 15), b = ((baris - 1) % 15) + 1; return ayahAt(pageOf(juz, hal), b); }
export function rangeLabel(juz, dari, sampai) {
  if (!sampai || sampai < dari) return "—";
  const [s1, a1] = ayahAtBaris(juz, dari), [s2, a2] = ayahAtBaris(juz, sampai);
  const n = x => DATA.surah[x - 1];
  return s1 === s2 ? `${n(s1)} ${a1}–${a2}` : `${n(s1)} ${a1} – ${n(s2)} ${a2}`;
}
export const surahName = i => DATA.surah[i - 1];
export const JUZ29 = Array.from({ length: 11 }, (_, i) => 67 + i);
export const JUZ30 = Array.from({ length: 37 }, (_, i) => 78 + i);

// ---------------- nilai ----------------
export const KKM = 65; // v6.24 (keputusan pengguna): KKM 65 untuk semua bidang (mapel, setoran tahfidz, ujian)
export const nilaiDari = salah => Math.max(0, 100 - 3 * (Number(salah) || 0));
// v6.59 (keputusan pengguna): nilai tahfidz tetap diisi angka 1–100, di rapor tampil predikat istilah pesantren
// (batas sama dengan predikat mapel: 90 / 80 / KKM), huruf latin tanpa singkatan; a = artinya.
export function predikatTahfidz(v) {
  if (v == null || v === "" || isNaN(v)) return { t: "", a: "" };
  const p = predikat(Number(v));
  return { t: p.h, a: p.t }; // v6.62 (keputusan pengguna): cukup huruf A–D + artinya, tanpa istilah Arab
}
export function predikat(v) {
  if (v == null || isNaN(v)) return { h: "—", t: "Belum ada nilai", c: "muted" };
  if (v >= 90) return { h: "A", t: "Istimewa", c: "green" };
  if (v >= 80) return { h: "B", t: "Baik", c: "blue" };
  if (v >= KKM) return { h: "C", t: "Cukup", c: "gold" };
  return { h: "D", t: "Perlu bimbingan", c: "red" };
}


// ---------------- kalender & hari aktif ----------------
// Tanda tangan tersimpan (PNG transparan) milik pejabat/ustadz; dipakai otomatis di surat, rapor, dan rekap PDF
export const TTD_ROLES = ["mudir", "wadir_tahfidz", "wadir_kurikulum", "wadir_kesantrian", "musyrif"];
// v6.25 (keputusan pengguna): tanda tangan selalu HITAM. Tanda tangan lama berwarna (biru/asli) dihitamkan di HP
// (warna diganti hitam, tingkat transparan tetap) lalu disimpan sementara; pemiliknya menyimpan versi hitam ke database (migrasiTtd).
const _ttdHitam = new Map(), _ttdProses = new Set();
// v6.48 (keputusan pengguna): semua tanda tangan TEBAL seragam (contoh = tanda tangan Mudir). Tinta dihitamkan lalu goresan
// yang tipis ditebalkan sampai ±5% tinggi coretan (lebar goresan diperkirakan dari luas tinta ÷ keliling). Hanya tampilan —
// gambar tersimpan tidak diubah.
export const TTD_TEBAL = 0.034; // v6.54: dikurangi (dulu 0.05), tetap lebih tebal dari aslinya
// v6.49: cepat (jarak chamfer 2 lintasan, O(piksel)) — v6.48 memakai cakram per piksel sehingga HP nge-hang.
export function tebalkanAlfa(a, W, H) {
  let A = 0, E = 0, y0 = H, y1 = -1;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (a[i] < 128) continue; A++; if (y < y0) y0 = y; if (y > y1) y1 = y;
    if (x === 0 || y === 0 || x === W - 1 || y === H - 1 || a[i - 1] < 128 || a[i + 1] < 128 || a[i - W] < 128 || a[i + W] < 128) E++; }
  if (!A || !E || y1 <= y0) return a;
  const lebar = 2 * A / E, target = (y1 - y0 + 1) * TTD_TEBAL, r = Math.min((target - lebar) / 2, (y1 - y0 + 1) * 0.02);
  if (r < 0.75) return a;
  const N = W * H, d = new Float32Array(N), INF = 1e9, D1 = 1, D2 = 1.4142;
  for (let i = 0; i < N; i++) d[i] = a[i] >= 128 ? 0 : INF;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; let v = d[i]; if (!v) continue;
    if (x > 0) v = Math.min(v, d[i - 1] + D1); if (y > 0) { v = Math.min(v, d[i - W] + D1); if (x > 0) v = Math.min(v, d[i - W - 1] + D2); if (x < W - 1) v = Math.min(v, d[i - W + 1] + D2); } d[i] = v; }
  for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; let v = d[i]; if (!v) continue;
    if (x < W - 1) v = Math.min(v, d[i + 1] + D1); if (y < H - 1) { v = Math.min(v, d[i + W] + D1); if (x < W - 1) v = Math.min(v, d[i + W + 1] + D2); if (x > 0) v = Math.min(v, d[i + W - 1] + D2); } d[i] = v; }
  const b = new Uint8ClampedArray(N);
  for (let i = 0; i < N; i++) { const t = r + 0.5 - d[i]; b[i] = Math.max(a[i], t >= 1 ? 255 : t <= 0 ? 0 : Math.round(t * 255)); }
  return b;
}
export function hitamkanGambar(img) {
  return new Promise(res => {
    if (typeof document === "undefined" || !img) return res(null);
    const im = new Image(); im.onerror = () => res(null);
    im.onload = () => { try { const c = document.createElement("canvas"), k = Math.min(1, 900 / Math.max(1, im.naturalWidth)); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); const g = c.getContext("2d"); g.drawImage(im, 0, 0, c.width, c.height);
      const W = c.width, H = c.height, d = g.getImageData(0, 0, W, H), p = d.data, a = new Uint8ClampedArray(W * H);
      for (let i = 0, j = 0; i < p.length; i += 4, j++) a[j] = p[i + 3];
      const b = tebalkanAlfa(a, W, H);
      for (let i = 0, j = 0; i < p.length; i += 4, j++) { p[i] = p[i + 1] = p[i + 2] = 0; p[i + 3] = b[j]; }
      g.putImageData(d, 0, 0); res(c.toDataURL("image/png")); } catch (e) { res(null); } };
    im.src = img;
  });
}
let _ttdAntre = Promise.resolve();
const luang = () => new Promise(r => (typeof requestIdleCallback === "function" ? requestIdleCallback(r, { timeout: 1500 }) : setTimeout(r, 60)));
const siapkanHitam = img => { if (_ttdHitam.has(img) || _ttdProses.has(img)) return; _ttdProses.add(img); _ttdAntre = _ttdAntre.then(luang).then(() => hitamkanGambar(img)).then(h => { _ttdProses.delete(img); if (h) { _ttdHitam.set(img, h); segarkanTampilan(); } }, () => _ttdProses.delete(img)); };
export const ttdOf = id => { const t = id && get("ttd", id); if (!t || !t.img) return null; const h = _ttdHitam.get(t.img); if (h) return h; siapkanHitam(t.img); return t.img; };
export const ttdData = id => { const img = ttdOf(id), t = img && get("ttd", id); return img ? { img, w: t.w || 600, h: t.h || 220 } : null; };
export const panaskanTtd = () => { (all("ttd") || []).forEach(t => t && t.id && ttdOf(t.id)); };
export const mudirStaff = () => STAFF.find(s => (s.roles || []).includes("mudir") && !s.mudirPondok) || STAFF.find(s => (s.roles || []).includes("mudir")) || null;
// Mudir bisa umum (semua pondok) atau khusus satu pondok (field mudirPondok diisi Admin, mis. "21").
// Hasil: daftar pondok yang dipantau, atau null bila bukan mudir.
export const mudirPondok = st => (st && (st.roles || []).includes("mudir") ? (st.mudirPondok ? [st.mudirPondok] : ["29", "21"]) : null);
// Mudir yang menandatangani dokumen santri sebuah pondok: mudir khusus pondok itu, bila ada; kalau tidak, mudir umum
export const mudirUntuk = p => STAFF.find(s => (s.roles || []).includes("mudir") && s.mudirPondok === p) || mudirStaff();
export const pondokKelas = k => { const x = DATA.kelas.find(c => c.id === k); return x ? x.pondok : String(k)[0] === "7" || String(k)[0] === "8" ? "29" : "21"; };
// Nomor WhatsApp resmi pondok → tautan wa.me (0812… / +62 812… → 62812…)
export const waNomor = n => { let d = String(n || "").replace(/\D/g, ""); if (d.startsWith("0")) d = "62" + d.slice(1); else if (d.startsWith("8")) d = "62" + d; return d.length >= 10 ? d : ""; };
export const waLink = (n, teks) => { const d = waNomor(n); return d ? `https://wa.me/${d}${teks ? "?text=" + encodeURIComponent(teks) : ""}` : ""; };
export const setelan = () => { const st = (S.data.kalender || {}).setelan || {}; const th = Number(String(st.ganjilMulai || "").slice(0, 4)); return { ...SETELAN_DEFAULT, ...st, ...(th ? { tp: `${th}/${th + 1}` } : {}), waPondok: st.waPondok || SETELAN_DEFAULT.waPondok, jamHalaqah: { ...SETELAN_DEFAULT.jamHalaqah, ...(st.jamHalaqah || {}) } }; };
// v5.95 Paket Blaze: foto ke Cloud Storage & field hapusPada (TTL) baru dipakai setelah Admin menyalakan sakelar di
// Notifikasi → Pengaturan Admin (sesudah firestore.rules terbaru di-Publish). Sebelum itu aplikasi bekerja seperti dulu.
export const blazeAktif = () => !!((S.data.kalender || {}).setelan || {}).blaze;
export const liburPondok = () => Object.entries(S.data.kalender || {}).filter(([id]) => id !== "setelan").map(([id, v]) => ({ id, ...v })).sort((a, b) => a.mulai.localeCompare(b.mulai));
// Libur per tanggal (disimpan sementara selama data kalender tidak berubah).
// jenis: nasional | cuti | pondok (semua libur) | kbm (KBM saja) | atur (libur sebagian: hari tertentu, sesi halaqah, jam KBM, mutaba'ah)
let _lbr = { kal: undefined, map: new Map() };
// v5.86: libur boleh khusus satu pondok (field pondok "29"/"21"; kosong = semua pondok).
// p = pondok yang ditanya; tanpa p hanya libur yang berlaku untuk semua pondok (+ libur nasional). p = "*" = semua libur apa pun pondoknya.
export const liburKena = (l, p) => !l.pondok || p === "*" || (!!p && l.pondok === p);
// v6.74 (keputusan pengguna), DIPERKETAT v6.96: "Semua libur" (jenis pondok, dari Kalender) mengunci SEMUA isian harian — absen
// halaqah/kelas/MOTD, jurnal, mutaba'ah, ceklis, murojaah, manzil, tasmi', tahsin, DAN ziyadah (tambah hafalan). Yang tetap boleh: nilai, izin, rapor.
export const liburTotal = (tgl, p) => liburPada(tgl, p).find(l => l.jenis === "pondok") || null;
// KBM tidak berjalan (Semua libur, libur nasional/cuti, atau KBM libur) → absen kelas & jurnal baru tidak bisa diisi
export const liburKbm = (tgl, p) => liburPada(tgl, p).find(l => ["pondok", "nasional", "cuti", "kbm"].includes(l.jenis)) || null;
export function liburPada(tgl, p) {
  if (_lbr.kal !== S.data.kalender) _lbr = { kal: S.data.kalender, map: new Map() };
  const kk = tgl + "|" + (p || ""); let r = _lbr.map.get(kk); if (r) return r;
  const st = setelan(), out = [], dw = hariDari(tgl);
  LIBUR_NASIONAL.forEach(l => { if (l.tgl === tgl && !(st.abaikan || []).includes(tgl)) out.push({ nama: l.nama, jenis: l.jenis }); });
  liburPondok().forEach(l => { if (liburKena(l, p) && tgl >= l.mulai && tgl <= l.selesai && (l.jenis !== "atur" || !(l.hari || []).length || l.hari.includes(dw))) out.push({ id: l.id, nama: l.nama, jenis: l.jenis || "pondok", ...(l.pondok ? { pondok: l.pondok } : {}), ...(l.jenis === "atur" ? { halaqah: l.halaqah || [], jam: l.jam || [], mutabaah: !!l.mutabaah } : {}) }); });
  _lbr.map.set(kk, out); return out;
}
// Ringkasan libur sebagian pada satu tanggal: sesi halaqah, jam KBM, mutaba'ah
let _lbs = { kal: null, map: new Map() };
export function liburSebagian(tgl, p) {
  if (_lbs.kal !== S.data.kalender) _lbs = { kal: S.data.kalender, map: new Map() }; // v8.24: disimpan sementara (dipanggil ribuan kali di rekap/kinerja)
  const kk = tgl + "|" + (p || ""), ada = _lbs.map.get(kk); if (ada) return ada;
  const a = liburPada(tgl, p).filter(l => l.jenis === "atur");
  const r = { sesi: new Set(a.flatMap(l => l.halaqah)), jam: new Set(a.flatMap(l => l.jam)), mutabaah: a.some(l => l.mutabaah), nama: a.map(l => l.nama) };
  _lbs.map.set(kk, r); return r;
}
export function teksLiburSebagian(l) {
  const b = [];
  if ((l.halaqah || []).length) b.push(l.halaqah.length === 3 ? "semua halaqah" : "halaqah " + l.halaqah.join(" & "));
  if ((l.jam || []).length) b.push(l.jam.length >= JAM.length ? "KBM mapel" : "KBM " + l.jam.map(j => (jamById(j) || { nama: j }).nama).join(" & "));
  if (l.mutabaah) b.push("mutaba'ah & ceklis musyrif");
  return b.length ? "Libur " + b.join(", ") : "Belum dipilih";
}
// jenis: "kbm" (Sen–Jum), "halaqah" (Sen–Sab, Sabtu hanya Shubuh), "asrama" (MOTD & mutaba'ah, setiap hari)
export function hariAktif(tgl, jenis, p) {
  const d = hariDari(tgl), lb = liburPada(tgl, p);
  if (lb.some(l => l.jenis === "pondok")) return false;
  if (jenis === "asrama") return true;
  if (jenis === "mutabaah") return d >= 1 && d <= 5 && !lb.some(l => l.jenis === "atur" && l.mutabaah); // Sabtu & Ahad libur mutaba'ah
  if (lb.some(l => l.jenis === "nasional" || l.jenis === "cuti")) return false;
  if (jenis === "kbm") return d >= 1 && d <= 5 && !lb.some(l => l.jenis === "kbm") && (() => { const js = new Set(lb.filter(l => l.jenis === "atur").flatMap(l => l.jam)); return !JAM.every(j => js.has(j.id)); })();
  if (jenis === "halaqah" && d >= 1 && d <= 6) { const ss = new Set(lb.filter(l => l.jenis === "atur").flatMap(l => l.halaqah)); return (d === 6 ? ["Shubuh"] : SESI).some(se => !ss.has(se)); }
  return d >= 1 && d <= 6;
}
// Sabtu: halaqah Shubuh khusus manzil (tanpa ziyadah & murojaah); Ahad libur
export const khususManzil = (tgl = today()) => hariDari(tgl) === 6;
export const liburMutabaah = (tgl = today(), p) => !hariAktif(tgl, "mutabaah", p);
export function hariRentang(dari, sampai) { const o = []; for (let t = dari; t <= sampai; t = addDays(t, 1)) o.push(t); return o; }
// rentang hitung: dipotong ke tanggal mulai pakai aplikasi dan hari ini
export function rentangHitung(rg) { const st = setelan(), t = today(); const dari = rg.dari < st.mulaiPakai ? st.mulaiPakai : rg.dari, sampai = rg.sampai > t ? t : rg.sampai;
  if (dari <= sampai) mintaLama(dari); // v5.97: periode lebih tua dari data yang diunduh → dimuat sekali di latar (tampilan menyegar sendiri)
  return { dari, sampai, kosong: dari > sampai }; }
// ---------------- v5.97 hemat kuota tahap 2 ----------------
// Akun di situs pondok hanya mengunduh catatan harian sejak awal SEMESTER LALU. "" = tanpa batas (belum ada data setua itu).
// Semester genap → batas = awal semester ganjil; semester ganjil → 1 Januari tahun itu (awal semester genap tahun pelajaran lalu).
export function batasUnduh(t = today()) {
  const s = setelan(); if (!s.ganjilMulai) return "";
  let b = s.genapMulai && t >= s.genapMulai ? s.ganjilMulai : s.ganjilMulai.slice(0, 4) + "-01-01";
  const aman = addDays(t, -183); if (b > aman) b = aman; // pengaman bila tanggal semester salah isi: minimal ±6 bulan terakhir selalu diunduh
  return b > (s.mulaiPakai || "") ? b : "";
}
// bulan yang bisa dipilih di laporan (datanya terunduh di HP), terbaru di atas
export function bulanPilihan(n = 7) {
  const batas = [setelan().mulaiPakai || "", batasUnduh()].sort().pop(), out = []; let t = today().slice(0, 7) + "-01";
  for (let i = 0; i < n; i++) { if (i && periodeRange("bulanan", t).sampai < batas) break; out.push(t); t = addDays(t, -1).slice(0, 7) + "-01"; }
  return out;
}
// laporan dibuka di bulan terakhir yang sudah ada isiannya (awal bulan atau masa libur tidak tampil kosong)
const KOL_ISI = { halaqah: ["absenHalaqah"], kbm: ["absenKelas"], asrama: ["mutabaah"] };
let _bt = { t: "", m: new Map() };
export function bulanTerisi(fokus) {
  const kol = KOL_ISI[fokus] || ["absenHalaqah", "absenKelas", "mutabaah"], src = kol.map(c => S.data[c]), kini = today();
  if (_bt.t !== kini) _bt = { t: kini, m: new Map() };
  const k = kol.join(), c = _bt.m.get(k); if (c && c.src.every((x, i) => x === src[i])) return c.v;
  const ada = new Set(); kol.forEach(n => all(n).forEach(d => { if (d && d.tanggal) ada.add(d.tanggal.slice(0, 7)); }));
  const v = bulanPilihan().find(b => ada.has(b.slice(0, 7))) || kini; _bt.m.set(k, { src, v }); return v === kini ? kini : v;
}
S.hitungBatas = batasUnduh; // dipakai store.js (store tidak mengimpor logic.js)
// v19.8 peran akun staf yang sedang masuk, langsung dari data (belum menunggu STAFF diperbarui) — dipakai store.js untuk
// memasang pendengar koleksi khusus peran (PERAN_KOL, mis. mk_cekSehat). null = akunnya belum terbaca.
S.peranStaf = () => {
  const ed = S.data.staffEdit || {}, ses = S.sesi || {};
  let id = ses.sid || "";
  if (!id) { try { const u = JSON.parse(localStorage.getItem("mk_user") || "null"); if (u && u.kind === "staff") id = u.id; } catch (e) { } }
  if (!id && ses.u) { const un = String(ses.u).toLowerCase(), cocok = x => String((x && x.username) || "").toLowerCase() === un;
    id = (Object.entries(ed).find(([, v]) => cocok(v)) || [])[0] || (DATA.staff.find(cocok) || {}).id || ""; }
  if (!id) return null;
  const st = ed[id] ? { ...(DATA.staff.find(x => x.id === id) || {}), ...ed[id] } : DATA.staff.find(x => x.id === id);
  return st ? st.roles || [] : null;
};
// Tanggal titik awal hafalan yang disiapkan server: batas sekarang + awal semester berjalan (= batas semester depan)
export function tanggalTitik(t = today()) { const s = setelan(); return [...new Set([batasUnduh(t), semesterKini(t).mulai])].filter(b => b && b > (s.mulaiPakai || "") && b <= t).sort(); }
export function hariAktifDalam(rg, jenis, p) { const r = rentangHitung(rg); return r.kosong ? [] : hariRentang(r.dari, r.sampai).filter(t => hariAktif(t, jenis, p)); }
// v9.7 Nilai dipisah per semester. Nilai mapel, nilai ujian tahfidz, dan catatan rapor disimpan di dokumen semesternya:
// Ganjil 2026/2027 memakai id lama (data lama tidak dipindah), semester sesudahnya diberi akhiran "~20262" (tahun mulai TP + 1 ganjil / 2 genap).
let _refSem = null; // tanggal acuan sementara (membuka rapor semester lalu)
const refSem = () => _refSem || today();
export function denganSemester(ref, fn) { const l = _refSem; _refSem = ref || null; try { return fn(); } finally { _refSem = l; } }
export const kodeSemester = tgl => { const y = String(setelan().ganjilMulai || "").slice(0, 4); return y + (semesterKini(tgl).nama === "Genap" ? "2" : "1"); };
export const akhiranSemester = tgl => { const k = kodeSemester(tgl); return k === "20261" ? "" : "~" + k; };
export const idUjian = sid => sid + akhiranSemester(), idCatatan = (sid, periode) => `${sid}_${periode}${akhiranSemester()}`;
export const nilaiUjian = sid => get("nilaiTahfidz", idUjian(sid)) || {};
export const labelSemester = tgl => `${semesterKini(tgl).nama} ${setelan().tp}`;
export function semesterKini(tgl = refSem()) { const s = setelan(); return tgl >= s.genapMulai ? { nama: "Genap", mulai: s.genapMulai, mid: s.genapMid, selesai: s.genapSelesai } : { nama: "Ganjil", mulai: s.ganjilMulai, mid: s.ganjilMid, selesai: s.ganjilSelesai }; }
const BLN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
export const PERIODE = [["harian", "Hari ini"], ["pekanan", "Pekanan"], ["bulanan", "Bulanan"], ["mid", "Mid"], ["semester", "Semester"], ["tahunan", "Tahunan"]];
export function periodeRange(jenis, ref = refSem()) {
  const s = setelan(), sm = semesterKini(ref), d = parseYmd(ref);
  if (jenis === "harian") return { dari: ref, sampai: ref, label: fmtTgl(ref) };
  if (jenis === "pekanan") { const w = weekStart(ref), e = addDays(w, 6); return { dari: w, sampai: e, label: `Pekan ${fmtShort(w)} – ${fmtShort(e)}` }; }
  if (jenis === "bulanan") { const a = ymd(new Date(d.getFullYear(), d.getMonth(), 1)), b = ymd(new Date(d.getFullYear(), d.getMonth() + 1, 0)); return { dari: a, sampai: b, label: `${BLN[d.getMonth()]} ${d.getFullYear()}` }; }
  if (jenis === "mid") return { dari: sm.mulai, sampai: sm.mid, label: `Tengah semester ${sm.nama.toLowerCase()}` };
  if (jenis === "semester") return { dari: sm.mulai, sampai: sm.selesai, label: `Semester ${sm.nama.toLowerCase()} ${s.tp}` };
  return { dari: s.ganjilMulai, sampai: s.genapSelesai, label: `Tahun pelajaran ${s.tp}` };
}
export function geserPeriode(jenis, ref, n) {
  if (jenis === "harian") return addDays(ref, n);
  if (jenis === "pekanan") return addDays(ref, 7 * n);
  if (jenis === "bulanan") { const d = parseYmd(ref); return ymd(new Date(d.getFullYear(), d.getMonth() + n, 1)); }
  return ref;
}
export const rgSemester = () => periodeRange("semester");
const pct = (a, b) => (b ? Math.round((a / b) * 100) : null);

// ---------------- hafalan ----------------
export function dataAwal(s) { const o = (S.data.dataAwal || {})[s.id]; return o ? o : s.awal; }
let _idxSet = { ref: null, map: null };
function indeksSetoran() {
  const ref = S.data.setoran;
  if (_idxSet.ref !== ref) { const m = new Map(); all("setoran").forEach(r => { let l = m.get(r.santri); if (!l) m.set(r.santri, (l = [])); l.push(r); }); m.forEach(l => l.sort((a, b) => a.ts - b.ts)); _idxSet = { ref, map: m }; }
  return _idxSet.map;
}
// ---------------- Tahsin (Iqro' KH. As'ad Humam: jilid 1–6, lalu Al-Qur'an) ----------------
export const IQRA_HAL = 32; // tiap jilid ±32 halaman
export const TAHSIN_NILAI = { L: "Lancar", KL: "Kurang lancar", U: "Ulang" };
export function tahsinAwal(s) { const o = (S.data.tahsinAwal || {})[s.id]; if (o) return o.hapus ? null : o; return s.tahsin || null; }
export function tahsinRiwayat(sid) { return all("tahsin").filter(r => r.santri === sid).sort((a, b) => a.ts - b.ts); }
// Posisi tahsin terkini = data awal + seluruh catatan bacaan & ujian
export function tahsinStatus(s) {
  if (!s) return null;
  const aw = tahsinAwal(s), rec = tahsinRiwayat(s.id);
  if (!aw && !rec.length) return null;
  const st = { tingkat: (aw && aw.tingkat) || "iqra", jilid: aw ? aw.jilid || null : 1, hal: (aw && aw.hal) || 0, siapUjian: !!(aw && aw.ujian), ket: (aw && aw.ket) || "", gagal: false, terakhir: null };
  let lantai = 0; // jilid terendah setelah lulus ujian: bacaan jilid lama yang tercatat sesudahnya tidak menurunkan posisi
  for (const r of rec) {
    if (aw && aw.ts && r.ts && r.ts < aw.ts) continue; // posisi yang diatur/diimpor sudah mencakup catatan sebelumnya (catatan lebih lama tidak dihitung)
    st.terakhir = r;
    if (r.jenis === "baca") {
      if (r.tingkat === "quran") { st.tingkat = "quran"; if (r.posisi) st.ket = r.posisi; continue; }
      if (r.jilid && r.jilid < lantai) continue;
      st.tingkat = "iqra"; st.jilid = r.jilid || st.jilid;
      if (r.nilai !== "U") st.hal = Math.max(r.jilid === st.jilid ? st.hal : 0, Number(r.sampai) || 0);
      if (r.siap || st.hal >= IQRA_HAL) st.siapUjian = true;
    } else if (r.jenis === "ajukan") { if (!st.quran) { st.siapUjian = true; st.gagal = false; }
    } else if (r.jenis === "ujian") {
      if (r.lulus) { st.gagal = false; st.siapUjian = false; lantai = Math.max(lantai, (r.jilid || st.jilid) + 1); if ((r.jilid || st.jilid) >= 6) { st.tingkat = "quran"; st.ket = ""; } else { st.jilid = (r.jilid || st.jilid) + 1; st.hal = 0; } }
      else { st.gagal = true; st.siapUjian = true; } // belum lulus: tetap terkunci & tetap di antrean ujian ulang
    }
  }
  st.quran = st.tingkat === "quran";
  st.label = st.quran ? "Al-Qur'an" + (st.ket ? " · " + st.ket : "") : st.jilid ? `Iqro' ${st.jilid}` + (st.hal ? ` · hal. ${st.hal}` : "") : "Tingkat belum diatur";
  st.pendek = st.quran ? "Lulus Iqro'" : st.jilid ? `Iqro' ${st.jilid}` : "Belum diatur";
  // kemajuan Iqro' semester ini (halaman) dari posisi awal semester bila tercatat
  const posIq = (j, hl) => (Math.max(1, j) - 1) * IQRA_HAL + Math.min(hl || 0, IQRA_HAL);
  st.awalSem = aw && aw.awalSem ? aw.awalSem : null; st.lulus = (aw && aw.lulus) || [];
  st.halSemester = st.awalSem && st.awalSem.jilid ? Math.max(0, (st.quran ? 6 * IQRA_HAL : posIq(st.jilid, st.hal)) - posIq(st.awalSem.jilid, st.awalSem.hal)) : null;
  st.pct = st.quran ? 100 : st.jilid ? Math.min(100, Math.round((((st.jilid - 1) * IQRA_HAL + Math.min(st.hal, IQRA_HAL)) / (6 * IQRA_HAL)) * 100)) : 0;
  return st;
}
export const santriIqra = s => { const t = tahsinStatus(s); return !!t && !t.quran; };
export function setoranSantri(sid, kecuali) { const l = indeksSetoran().get(sid) || []; return kecuali ? l.filter(r => r.id !== kecuali) : l.slice(); }
// Hasil hafalan disimpan sementara; dihitung ulang hanya bila data setoran / data awal / santri berubah
let _hafCache = { set: null, awal: null, santri: null, map: new Map() };
export function hafalan(s, kecuali) {
  if (kecuali) return hitungHafalan(s, kecuali);
  if (_refSem && semesterKini().selesai < today()) return hafalanSampai(s, semesterKini().selesai); // rapor semester lalu
  const c = _hafCache;
  if (c.set !== S.data.setoran || c.awal !== S.data.dataAwal || c.santri !== santriEditGabung() || c.titik !== S.data.hafalanTitik || c.b !== S.batasSetoran) { c.set = S.data.setoran; c.awal = S.data.dataAwal; c.santri = santriEditGabung(); c.titik = S.data.hafalanTitik; c.b = S.batasSetoran; c.map = new Map(); }
  let r = c.map.get(s.id); if (!r) { r = hitungHafalan(s); c.map.set(s.id, r); }
  return r;
}
let _hsCache = { set: null, map: new Map() }; // hafalan per akhir tanggal tertentu
function hafalanSampai(s, tgl) {
  const c = _hsCache, src = [S.data.setoran, S.data.dataAwal, S.data.hafalanTitik, S.batasSetoran];
  if (!c.set || src.some((x, i) => x !== c.set[i])) { c.set = src; c.map = new Map(); }
  const k = s.id + tgl; let r = c.map.get(k); if (!r) c.map.set(k, (r = hitungHafalan(s, null, tgl))); return r;
}
// posisi hafalan di awal semester: semester pertama = data awal; semester berikutnya = posisi sehari sebelum semester mulai
// (kecuali data awal diisi ulang pada semester itu)
function posisiAwalSemester(s) {
  const aw = dataAwal(s) || {}, sm = semesterKini();
  if (kodeSemester() === "20261" || (aw.awalSemHal != null && aw.tgl && aw.tgl >= sm.mulai)) return { ...aw, dataAwal: true };
  return hafalanSampai(s, addDays(sm.mulai, -1));
}
// v5.97 titik awal hafalan (ditulis server tiap hari di mk_hafalanTitik/<santri>): posisi hafalan dari seluruh setoran
// SEBELUM tanggal titik. Dipakai hanya bila setoran yang diunduh dibatasi tanggal (S.batasSetoran); titik dipilih yang ≥ batas itu.
export function titikHafalan(s, sampai) {
  const B = S.batasSetoran; if (!B || !s) return null;
  const d = (S.data.hafalanTitik || {})[s.id]; if (!d || !d.titik) return null;
  const k = Object.keys(d.titik).filter(x => x >= B).sort()[0]; if (!k) return null;
  const t = { batas: k, ...d.titik[k] }, aw = dataAwal(s);
  if (aw && aw.ts && t.dibuat && aw.ts > t.dibuat) return null; // data awal diisi ulang setelah titik dibuat → data awal yang berlaku
  if (sampai && sampai < k) return null;
  return t;
}
function hitungHafalan(s, kecuali, sampai) {
  const aw = dataAwal(s), tt = titikHafalan(s, sampai);
  let selesai = [...((tt || aw).selesai || [])], aktif = tt ? tt.aktif : aw.aktif, baris = (tt || aw).baris || 0, khatam = !!(tt && tt.khatam);
  // v5.24: tasmi' boleh dilewati (jenis "lewatiTasmi") → juz tetap dihitung hafal, tercatat di belumTasmi sampai tasmi'-nya lulus
  const belumTasmi = tt ? [...(tt.belumTasmi || [])] : [];
  const maju = () => { const nx = DATA.urutanJuz.find(j => !selesai.includes(j)); if (nx) { aktif = nx; baris = 0; } else { khatam = true; } };
  for (const r of setoranSantri(s.id, kecuali)) {
    if (tt && r.tanggal && r.tanggal < tt.batas) continue; // sudah tercakup titik awal
    if (aw.ts && r.ts && r.ts < aw.ts) continue; // data awal yang diisi belakangan sudah mencakup setoran sebelumnya
    if (sampai && r.tanggal && r.tanggal > sampai) continue; // hafalan per tanggal tertentu (nilai mid: sampai tanggal mid)
    if (r.jenis === "ziyadah" && r.lulus && r.juz === aktif) baris = Math.min(juzLines(aktif), r.sesudah);
    if (r.jenis === "tasmi" && r.lulus && belumTasmi.includes(r.juz)) { belumTasmi.splice(belumTasmi.indexOf(r.juz), 1); continue; }
    if (r.jenis === "tasmi" && r.lulus && r.juz === aktif) { if (!selesai.includes(aktif)) selesai.push(aktif); maju(); }
    if (r.jenis === "lewatiTasmi" && r.juz === aktif && !khatam && baris >= juzLines(aktif)) { if (!selesai.includes(aktif)) selesai.push(aktif); belumTasmi.push(aktif); maju(); }
  }
  const total = juzLines(aktif), siapTasmi = !khatam && baris >= total;
  return { selesai, aktif, baris, total, siapTasmi, khatam, belumTasmi, jumlah: selesai.length + (khatam ? 0 : baris / total) };
}
// v5.97 ringkasan hafalan sebelum tanggal `batas` untuk mk_hafalanTitik (dihitung server dari SELURUH setoran)
const selesaiJuzRec = r => r.jenis === "ziyadah" && r.juz && Number(r.sesudah) >= juzLines(r.juz) && Number(r.sebelum) < juzLines(r.juz);
export function hitungTitik(s, batas, simpanHari = 913) {
  const h = hitungHafalan(s, null, addDays(batas, -1)), l = setoranSantri(s.id).filter(r => r.tanggal && r.tanggal < batas);
  const zAll = l.filter(r => r.jenis === "ziyadah"), zl = zAll.filter(r => r.lulus), tsMin = Date.now() - simpanHari * 864e5;
  const ambil = r => { const o = {}; ["id", "santri", "jenis", "juz", "tanggal", "ts", "nilai", "penguji", "catatan", "sebelum", "sesudah"].forEach(k => { if (r[k] != null && r[k] !== "") o[k] = r[k]; }); o.lulus = true; return o; };
  const prestasi = l.filter(r => r.lulus === true && (r.jenis === "tasmi" || selesaiJuzRec(r)) && (Number(r.ts) || 0) >= tsMin).map(ambil);
  return { selesai: h.selesai, aktif: h.aktif ?? null, baris: h.baris || 0, khatam: !!h.khatam, belumTasmi: h.belumTasmi || [], nZiyadah: zl.length,
    zAkhir: zAll.map(r => r.tanggal).sort().pop() || null, ist: istiqamahDari([...new Set(zl.map(r => r.tanggal))].sort(), null, pondokOfSantri(s)), prestasi, dibuat: Date.now() };
}
// hari setor ziyadah berturut-turut (Sabtu, Ahad, dan hari tanpa halaqah — libur Kalender pondok `p` — tidak memutus); `awal` = lanjutan dari titik awal hafalan
export function istiqamahDari(tg, awal, p) {
  let best = (awal && awal.best) || 0, cur = (awal && awal.cur) || 0, prev = (awal && awal.akhir) || null;
  tg.forEach(t => { if (prev) { let ok = true; const d = new Date(prev + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + 1);
      while (d.toISOString().slice(0, 10) < t) { const w = d.getUTCDay(); if (w !== 0 && w !== 6 && adaHalaqah(d.toISOString().slice(0, 10), p)) { ok = false; break; } d.setUTCDate(d.getUTCDate() + 1); }
      cur = ok ? cur + 1 : 1; } else cur = 1; best = Math.max(best, cur); prev = t; });
  return { best, cur, akhir: prev };
}
// setoran milik santri yang belum tercakup titik awal (dipakai hitungan sepanjang masa: lencana, jumlah setoran)
const setoranSesudahTitik = (s, tt) => setoranSantri(s.id).filter(r => !(tt && r.tanggal && r.tanggal < tt.batas));
export function jumlahZiyadahLulus(s) { const tt = titikHafalan(s); return setoranSesudahTitik(s, tt).filter(r => r.jenis === "ziyadah" && r.lulus).length + ((tt && tt.nZiyadah) || 0); }
export function istiqamahSantri(s) { const tt = titikHafalan(s); return istiqamahDari([...new Set(setoranSesudahTitik(s, tt).filter(r => r.jenis === "ziyadah" && r.lulus && r.tanggal).map(r => r.tanggal))].sort(), tt && tt.ist, pondokOfSantri(s)).best; }
export function ziyadahTerakhir(s) { const z = setoranSantri(s.id).filter(r => r.jenis === "ziyadah" && r.tanggal).map(r => r.tanggal).sort(); if (z.length) return z[z.length - 1]; const tt = titikHafalan(s); return (tt && tt.zAkhir) || null; }
// Tasmi' lulus & selesai juz yang lebih tua dari setoran yang diunduh (dari titik awal) — untuk Kabar & daftar tasmi'
export function prestasiLama() {
  if (!S.batasSetoran) return [];
  const ada = S.data.setoran || {}, out = [];
  santriList().forEach(s => { const tt = titikHafalan(s); if (tt && tt.prestasi) tt.prestasi.forEach(r => { if (r.id && !ada[r.id]) out.push({ ...r, santri: s.id }); }); });
  return out;
}
// Baris ke berapa (dihitung dari awal juz, mushaf 15 baris, termasuk kepala surah & basmalah) tiap surah Juz 29–30 selesai.
// Dihitung dari aset_quran/baris.json (jumlah = juzLines: 300 & 345). Hafalan Juz 29/30 urut mushaf (Al-Mulk→, An-Naba'→).
export const SURAH_AKHIR_BARIS = {
  29: { 67: 35, 68: 68, 69: 98, 70: 124, 71: 150, 72: 180, 73: 202, 74: 230, 75: 248, 76: 276, 77: 300 },
  30: { 78: 22, 79: 44, 80: 60, 81: 74, 82: 85, 83: 106, 84: 120, 85: 134, 86: 142, 87: 152, 88: 165, 89: 183, 90: 194, 91: 203, 92: 213, 93: 220, 94: 225, 95: 231, 96: 240, 97: 245, 98: 257, 99: 264, 100: 271, 101: 279, 102: 285, 103: 289, 104: 295, 105: 300, 106: 305, 107: 311, 108: 315, 109: 320, 110: 325, 111: 330, 112: 334, 113: 339, 114: 345 } };
// Surah Juz 29/30 yang sudah utuh dihafal pada posisi `baris`
export const surahUtuh = (j, baris) => Object.entries(SURAH_AKHIR_BARIS[j] || {}).filter(([, b]) => b <= baris).map(([n]) => Number(n));
// Materi nilai Mid/Semester: semua hafalan sampai tanggal mid (mid) / akhir semester (smt), sudah tasmi' atau belum.
// Juz 29–30 per surah yang sudah utuh; juz lain per juz (juz yang sedang dihafal ikut, dengan jumlah halamannya).
export function materiUjian(s, jenis) {
  const sem = semesterKini(), batas = jenis === "mid" ? sem.mid : sem.selesai, t = today();
  const h = hitungHafalan(s, null, batas && batas < t ? batas : null), out = [];
  for (const j of DATA.urutanJuz) {
    const penuh = h.selesai.includes(j), b = penuh ? juzLines(j) : (!h.khatam && j === h.aktif ? h.baris : 0);
    if (!b) continue;
    if (j >= 29) { const su = surahUtuh(j, b); if (su.length) out.push({ juz: j, items: su.map(n => [`${j}:${n}`, surahName(n)]) }); }
    else out.push({ juz: j, items: [[`j${j}`, penuh ? `Juz ${j} (1 juz penuh)` : `Juz ${j} (${fmtHal(b / 15)})`]] });
  }
  return out;
}
export const hafalanPada = (s, tgl) => (tgl < today() ? hitungHafalan(s, null, tgl) : hafalan(s)); // hafalan pada akhir suatu tanggal
export const juzTasmiLulus = h => h.selesai.filter(j => !(h.belumTasmi || []).includes(j));
export const barisTotal = h => h.selesai.reduce((a, j) => a + juzLines(j), 0) + (h.khatam ? 0 : h.baris || 0);
// v19.8 satuan seragam (Juz 30 = 345 baris = 23 halaman): halaman = jumlah baris ÷ 15; juz = per juz dibagi juzLines(juz).
// Halaman hafalan dari sebuah posisi = seluruh baris yang sudah dihafal ÷ 15
export const halPosisi = h => barisTotal(h) / 15;
// Jumlah juz dari sebuah posisi: juz selesai + bagian juz yang sedang dihafal (dibagi panjang juz itu)
export const juzPosisi = h => (h.selesai || []).length + (h.khatam || !h.aktif ? 0 : Math.min(1, (h.baris || 0) / juzLines(h.aktif)));
// "Hafalan awal semester" diisi sebagai juz + halaman (mis. "7 juz 5 hal" = 145). Diubah menjadi posisi menurut urutan hafalan
// (Juz 30, 29, 1, 2, …) supaya bisa dibandingkan dengan posisi sekarang dalam baris & juz yang sama.
export function posisiDariHal(n) {
  const v = Math.max(0, Number(n) || 0), u = DATA.urutanJuz, penuh = Math.min(u.length, Math.floor(v / 20));
  if (penuh >= u.length) return { selesai: [...u], aktif: null, baris: 0, khatam: true };
  const aktif = u[penuh]; return { selesai: u.slice(0, penuh), aktif, baris: Math.min(juzLines(aktif), Math.round((v - penuh * 20) * 15)), khatam: false };
}
// Hafalan baru semester ini dalam halaman. Bila data awal mencatat "hafalan awal semester" (awalSemHal),
// hitungan = posisi sekarang − awal semester (termasuk hafalan sebelum aplikasi dipakai). Bila tidak, = setoran sejak data awal.
const adaAwalSem = aw => aw.dataAwal && aw.awalSemHal != null && !isNaN(aw.awalSemHal);
export function halSemester(s) {
  const aw = posisiAwalSemester(s), h = hafalan(s);
  if (adaAwalSem(aw)) return Math.max(0, barisTotal(h) - barisTotal(posisiDariHal(aw.awalSemHal))) / 15;
  return Math.max(0, barisTotal(h) - barisTotal({ selesai: aw.selesai || [], baris: aw.baris || 0, khatam: !!aw.khatam })) / 15;
}
export function capaianSemester(s) {
  const aw = posisiAwalSemester(s), h = hafalan(s), sm = semesterKini();
  const n = Math.round(halSemester(s) * 15);
  const juzBaru = h.selesai.filter(j => !(aw.selesai || []).includes(j));
  const zi = setoranSantri(s.id).filter(r => r.jenis === "ziyadah" && r.lulus && (aw.dataAwal || (r.tanggal >= sm.mulai && r.tanggal <= sm.selesai))).length;
  return { baris: n, juzBaru, setor: zi, h };
}
// Capaian juz semester ini (hafalan baru sejak data awal semester), dalam satuan juz
// Target hafalan baru: 2 juz/semester (5 bulan aktif × 4 pekan) = 8 hal/bulan = 2 hal/pekan.
// Pengaturan lama (tanpa v2) diabaikan agar aturan baru berlaku.
export const BULAN_AKTIF = 5, PEKAN_PER_BULAN = 4;
export const targetSemester = () => { const t = (S.data.target || {}).semester; return (t && t.v2 && Number(t.juz)) || 2; };
// target halaman per periode (berdasarkan target semester)
export function targetHal(jenis) { const halSem = targetSemester() * 20, bln = halSem / BULAN_AKTIF, pk = bln / PEKAN_PER_BULAN;
  return { harian: pk / 5, pekanan: pk, bulanan: bln, mid: halSem / 2, semester: halSem, tahunan: halSem * 2 }[jenis] ?? pk; }
// v19.8 SATU aturan target ziyadah (Laporan Ziyadah, Perolehan Hafalan, Laporan Berkala/Evaluasi, Rekap Tahfidz, Pantau Hafalan, AI):
// target semester (setelan Target) dibagi rata ke hari halaqah aktif Senin–Jumat semester itu (libur Kalender per pondok tidak dihitung),
// lalu dijumlah untuk hari aktif dalam rentang yang sudah berjalan (dipotong sampai hari ini). Hasil: { baris, hal, hari }.
const hariZiyadah = (t, p) => { const d = hariDari(t); return d >= 1 && d <= 5 && hariAktif(t, "halaqah", p); };
let _hzs = { kal: null, map: new Map() };
function hariZiyadahSemester(sm, p) {
  if (_hzs.kal !== S.data.kalender) _hzs = { kal: S.data.kalender, map: new Map() };
  const k = sm.mulai + "|" + sm.selesai + "|" + (p || ""); let n = _hzs.map.get(k);
  if (n == null) { n = 0; if (sm.mulai && sm.selesai) for (let t = sm.mulai; t <= sm.selesai; t = addDays(t, 1)) if (hariZiyadah(t, p)) n++; _hzs.map.set(k, n); }
  return n;
}
// target satu hari ziyadah (baris) pada tanggal tgl untuk pondok p
export function targetHarian(p, tgl = today()) { const sm = semesterKini(tgl), n = sm.mulai && tgl >= sm.mulai && tgl <= sm.selesai ? hariZiyadahSemester(sm, p) : 0; return n ? (targetSemester() * 20 * 15) / n : 0; }
export function targetBaris(rg, p) {
  const r = rentangHitung(rg); if (r.kosong) return { baris: 0, hal: 0, hari: 0 };
  let b = 0, hari = 0;
  for (let t = r.dari; t <= r.sampai; t = addDays(t, 1)) { if (!hariZiyadah(t, p)) continue; const x = targetHarian(p, t); if (!x) continue; hari++; b += x; }
  return { baris: Math.round(b), hal: Math.round(b / 15 * 10) / 10, hari };
}
export const teksTarget = tg => `target ${(tg.hal || 0).toLocaleString("id-ID")} halaman (${tg.hari} hari aktif)`;
export const fmtHal = h => { const r = Math.round(h * 10) / 10; return r >= 20 ? `${(r / 20).toLocaleString("id-ID", { maximumFractionDigits: 2 })} juz` : `${r.toLocaleString("id-ID")} hal`; };
export function capaianJuz(s) {
  const aw = posisiAwalSemester(s), h = hafalan(s), prog = (sel, akt, br) => j => (sel.includes(j) ? 1 : j === akt ? Math.min(1, (br || 0) / juzLines(j)) : 0);
  const a = prog(aw.selesai || [], aw.khatam ? null : aw.aktif, aw.baris), b = prog(h.selesai, h.khatam ? null : h.aktif, h.baris);
  const juz = adaAwalSem(aw) ? Math.max(0, juzPosisi(h) - juzPosisi(posisiDariHal(aw.awalSemHal))) : DATA.urutanJuz.reduce((x, j) => x + Math.max(0, b(j) - a(j)), 0), t = targetSemester();
  return { juz: Math.round(juz * 100) / 100, target: t, pct: Math.min(100, Math.round((juz / t) * 100)), tercapai: juz >= t, kurang: Math.max(0, Math.round((t - juz) * 10) / 10) };
}
// v19.8 hafalan baru dihitung dari KEMAJUAN POSISI: setoran ziyadah lulus santri diputar ulang menurut urutan input (ts);
// baris yang sudah pernah tercapai tidak dihitung lagi (setoran ganda dari dua HP / antrean luring / susulan). Satu-satunya
// cara menjumlah hafalan baru dalam periode (rekap, laporan bulanan, Hari Ini, wali).
let _bb = { ref: null, map: new Map() };
export function barisBaru(r) {
  if (!r || r.jenis !== "ziyadah" || !r.lulus) return 0;
  if (_bb.ref !== S.data.setoran) _bb = { ref: S.data.setoran, map: new Map() };
  let m = _bb.map.get(r.santri);
  if (!m) { m = new Map(); const maks = {};
    setoranSantri(r.santri).forEach(x => { if (x.jenis !== "ziyadah" || !x.lulus || !x.juz) return;
      const atas = Math.min(juzLines(x.juz), Number(x.sesudah) || 0), dari = Math.max(maks[x.juz] || 0, Number(x.sebelum) || 0);
      m.set(x.id, Math.max(0, atas - dari)); maks[x.juz] = Math.max(maks[x.juz] || 0, atas); });
    _bb.map.set(r.santri, m); }
  return m.has(r.id) ? m.get(r.id) : Math.max(0, (Number(r.sesudah) || 0) - (Number(r.sebelum) || 0));
}
export const jumlahBarisBaru = l => l.reduce((n, r) => n + barisBaru(r), 0);
// Perkembangan hafalan dalam periode: dari setoran ziyadah lulus & tasmi' lulus bertanggal dalam rentang
export function hafalanDalam(sid, rg) {
  const r = rentangHitung(rg); if (r.kosong) return { baris: 0, setor: 0, tasmi: [], hari: 0 };
  const l = setoranSantri(sid).filter(x => x.tanggal >= r.dari && x.tanggal <= r.sampai);
  const z = l.filter(x => x.jenis === "ziyadah" && x.lulus), hariSetor = new Set(z.map(x => x.tanggal)).size;
  return { baris: jumlahBarisBaru(z), setor: z.length, hari: hariSetor, tasmi: l.filter(x => x.jenis === "tasmi" && x.lulus).map(x => x.juz) };
}
// Kesantrian dalam periode: izin, terlambat kembali, BAP, poin MOTD
export function kesantrianDalam(sid, rg) {
  const r = rentangHitung(rg), inR = t => t && t.slice(0, 10) >= r.dari && t.slice(0, 10) <= r.sampai;
  if (r.kosong) return { izin: 0, telat: 0, bap: 0, poinBap: 0, poinMotd: 0 };
  const iz = all("izin").filter(i => i.santri === sid && i.jenis !== "Skorsing" && i.keluar && inR(tglWib(i.keluar))), bap = all("bap").filter(b => b.santri === sid && inR(b.tanggal));
  const pm = motdCatatan(sid).filter(c => inR(c.tanggal)).reduce((n, c) => n + c.poin, 0);
  return { izin: iz.length, telat: iz.filter(i => i.telat || terlambat(i)).length, bap: bap.length, poinBap: bap.reduce((n, b) => n + (b.poin || 0), 0), poinMotd: pm };
}
export function fmtBaris(n) {
  if (!n) return "0 baris";
  const hal = Math.floor(n / 15), sisa = n % 15, juz = Math.floor(hal / 20), h2 = hal % 20, out = [];
  if (juz) out.push(juz + " juz"); if (h2) out.push(h2 + " hal."); if (sisa && !juz) out.push(sisa + " baris");
  return out.join(" ") || n + " baris";
}
export function fmtJumlah(h) {
  const j = h.selesai.length, hal = Math.floor(h.baris / 15);
  if (h.khatam) return "30 juz (khatam)";
  return hal ? `${j} juz ${hal} hal.` : `${j} juz`;
}
// v24.3: setoran yang nilainya belum mencapai KKM. Tasmi' yang dilewati bukan ujian, jadi tidak dihitung.
export const dibawahKkm = r => !r.lulus && r.jenis !== "lewatiTasmi";
export function ziyadahHari(sid, tgl) { return all("setoran").filter(r => r.santri === sid && r.jenis === "ziyadah" && r.tanggal === tgl); }
export function manzilWeek(s, wk) {
  // rentang ziyadah lulus Senin-Jumat pekan wk
  const end = addDays(wk, 4);
  const z = setoranSantri(s.id).filter(r => r.jenis === "ziyadah" && r.lulus && r.tanggal >= wk && r.tanggal <= end);
  if (!z.length) return null;
  const juz = z[0].juz;
  const zj = z.filter(r => r.juz === juz);
  const dari = zj[0].sebelum + 1, sampai = zj[zj.length - 1].sesudah;
  const done = setoranSantri(s.id).filter(r => r.jenis === "manzil" && r.pekan === wk); // sudah urut ts
  const lulus = done.find(r => r.lulus);
  return { juz, dari, sampai, baris: sampai - dari + 1, hari: z.length, setor: done, lulus: !!lulus, nilai: done.length ? done[done.length - 1].nilai : null };
}
export function kunci(s, tgl = today()) {
  const h = hafalan(s);
  if (h.khatam) return { kunci: true, alasan: "Sudah khatam 30 juz" };
  if (h.siapTasmi) return { kunci: true, alasan: `Tasmi' Juz ${h.aktif} dulu` };
  const prev = addDays(weekStart(tgl), -7), m = manzilWeek(s, prev);
  if (m && !m.lulus) return { kunci: true, alasan: "Manzil pekan lalu belum lulus" };
  if (ziyadahHari(s.id, tgl).some(r => r.lulus)) return { kunci: true, sudah: true, alasan: tgl === today() ? "Sudah setor ziyadah hari ini" : `Sudah setor ziyadah untuk ${fmtTgl(tgl)}` };
  return { kunci: false };
}
// v19.8 ziyadah susulan: kemarin dan dua hari lalu (H-2) yang ada halaqah-nya, bukan Sabtu (khusus manzil), sejak aplikasi dipakai
export const SUSULAN_ZIYADAH_HARI = 2;
export function tglSusulanZiyadah(p, tgl = today()) { const o = []; for (let i = 1; i <= SUSULAN_ZIYADAH_HARI; i++) { const t = addDays(tgl, -i); if (t >= (setelan().mulaiPakai || "") && !khususManzil(t) && adaHalaqah(t, p)) o.push(t); } return o; }

// ---------------- izin ----------------
export function izinAktif(sid) {
  return all("izin").filter(i => (!sid || i.santri === sid) && i.status === "aktif");
}
export function sedangIzin(sid) { return izinAktif(sid).length > 0; }
// v19.8 satu arti "sedang sakit": catatan Kesehatan yang mencakup tanggal itu (mulai ≤ tgl, belum sembuh atau sembuh sesudah tgl).
// Dipakai absen (otomatis S), mutaba'ah (hari kosong tidak dinilai), Hari Ini, Kesantrian, dan wali. Tidak lagi hilang sendiri
// sesudah 7 hari: catatan > 7 hari tanpa tanda sembuh menjadi "perlu konfirmasi" (masih sakit atau sudah sembuh?) bagi pengurus.
export const SAKIT_KONFIRMASI_HARI = 7;
let _idxSakit = { ref: null, map: null }; const KOSONG_SAKIT = new Map();
export const CATATAN_SAKIT = false; // v19.9 menu Kesehatan Santri dihapus atas permintaan pengguna: sakit dicatat langsung di absen (S), kesehatan lewat Cek Kesehatan Bulanan
function indeksSakit() {
  if (!CATATAN_SAKIT) return KOSONG_SAKIT;
  // v19.8 guru tanpa akses catatan sakit lengkap membaca cerminnya (mk_sakit: santri, mulai, sembuh, tanpa keluhan/obat)
  const ref = S.data.kesehatan, ref2 = S.data.sakit; if (_idxSakit.ref !== ref || _idxSakit.ref2 !== ref2 || !_idxSakit.map) { const m = new Map(), kes = S.data.kesehatan || {};
    [...all("kesehatan"), ...all("sakit").filter(r => !kes[r.id])].forEach(r => { if (!r.santri || !r.mulai) return; let l = m.get(r.santri); if (!l) m.set(r.santri, (l = [])); l.push(r); });
    m.forEach(l => l.sort((a, b) => b.mulai.localeCompare(a.mulai) || (b.ts || 0) - (a.ts || 0))); _idxSakit = { ref, ref2, map: m }; }
  return _idxSakit.map;
}
export const sakitAktif = (sid, tgl = today()) => (indeksSakit().get(sid) || []).find(r => r.mulai <= tgl && (!r.sembuh || r.sembuh > tgl)) || null;
// belum ditandai sembuh dan sudah lebih dari 7 hari sejak mulai (atau sejak terakhir dikonfirmasi "masih sakit")
export const hariSakit = r => Math.round((parseYmd(today()) - parseYmd(r.dicek && r.dicek > r.mulai ? r.dicek : r.mulai)) / 864e5);
export const sakitPerluKonfirmasi = r => !!r && !r.sembuh && hariSakit(r) > SAKIT_KONFIRMASI_HARI;
export const sedangSakit = (sid, tgl) => !!sakitAktif(sid, tgl);
// v19.8 izin pada tanggal absen: hari ini = izin yang masih berlaku & sudah dimulai; tanggal lampau = izin yang mencakup tanggal itu
const izinUntukAbsen = (sid, tgl) => (!tgl || tgl >= today() ? izinAktif(sid).some(i => !i.keluar || ymd(new Date(i.keluar)) <= (tgl || today())) : izinPadaTgl(sid, tgl));
export const absenAwal = (sid, tgl, jam) => (tgl >= ABSEN_MULAI ? statusSurat(suratPada(sid, tgl, jam || jamKini())) || (sakitAktif(sid, tgl) ? "S" : "H") : izinUntukAbsen(sid, tgl) ? "I" : sakitAktif(sid, tgl || today()) ? "S" : "H");
export const absenKet = (sid, tgl, jam) => { const i = suratPada(sid, tgl || today(), jam || jamKini()); if (i) return `${ketSurat(i)} · terkunci`; if ((tgl || today()) < ABSEN_MULAI && izinUntukAbsen(sid, tgl)) return "Sedang izin · otomatis"; const r = sakitAktif(sid, tgl || today());
  return r ? (sakitPerluKonfirmasi(r) ? `Tercatat sakit sejak ${fmtShort(r.mulai)} · perlu dicek` : "Tercatat sakit · otomatis") : null; };
// v9.4 guru pengganti: izin ustadz lain pada tanggal itu yang ditugaskan ke akun ini (izinGuru.pengganti)
export const isiPengganti = (lama, id) => (id ? { pengganti: id, penggantiTs: lama && lama.pengganti === id ? lama.penggantiTs || kini() : kini() } : { pengganti: "" });
export const izinGuruPada = tgl => all("izinGuru").filter(i => i.tanggal === tgl).map(i => i.guru);
export const absenHalaqahAda = (hid, tgl, sesi) => get("absenHalaqah", halaqahKey(hid, tgl, sesi));
// ustadz yang izin hari itu, punya halaqah/jadwal mengajar, dan belum ada penggantinya
export const izinTanpaPengganti = tgl => { const jd = new Set(jadwalHari(tgl).map(j => j.guru)); return all("izinGuru").filter(i => i.tanggal === tgl && !i.pengganti && (jd.has(i.guru) || (halaqahOf(i.guru) && sesiAktif(tgl, halaqahOf(i.guru).pondok).length))); };
export const digantikan = (stId, tgl = today()) => all("izinGuru").filter(i => i.pengganti === stId && i.guru !== stId && i.tanggal === tgl);
// Kesantrian sering baru sempat menekan Sudah kembali beberapa jam kemudian (pemilik 31 Des 2026: "biar santri nggak ... tercatat terlambat datang", "Pakai yang 1 hari").
// Lewat batas tetapi belum LONGGAR_KEMBALI = "belum dicatat kembali", belum terlambat. Yang sudah dicatat dinilai dari jam tibanya (telatTiba), bukan dari jam menekan.
export const LONGGAR_KEMBALI = 24 * 36e5;
export const teksLonggar = () => (LONGGAR_KEMBALI % 864e5 ? `${LONGGAR_KEMBALI / 36e5} jam` : `${LONGGAR_KEMBALI / 864e5} hari`);
export const lewatBatas = i => !!(i && i.status === "aktif" && i.kembali && new Date(i.kembali).getTime() < kini());
export function terlambat(i) { return lewatBatas(i) && new Date(i.kembali).getTime() + LONGGAR_KEMBALI < kini(); }
export const belumDicatat = i => lewatBatas(i) && !terlambat(i);

// ---------------- absen ----------------
export const SESI = ["Shubuh", "Dhuha", "Malam"];
// Halaqah Senin–Sabtu; hari Sabtu hanya Halaqah Shubuh; Ahad libur
export function sesiHari(tgl = today(), p) { const d = hariDari(tgl), dasar = d === 0 ? [] : d === 6 ? ["Shubuh"] : SESI; if (!dasar.length) return dasar; const lb = liburSebagian(tgl, p).sesi; return lb.size ? dasar.filter(se => !lb.has(se)) : dasar; }
// v6.74: "Semua libur" & libur nasional ikut dihitung (dulu hanya libur sebagian → absen halaqah masih terbuka saat libur penuh)
export const adaHalaqah = (tgl = today(), p) => hariAktif(tgl, "halaqah", p) && sesiHari(tgl, p).length > 0;
// sesi halaqah yang benar-benar berjalan untuk satu pondok (libur penuh/nasional ikut dihitung)
export const sesiAktif = (tgl, p) => (hariAktif(tgl, "halaqah", p) ? sesiHari(tgl, p) : []);
export const sesiHariNama = hari => (hari === "Sabtu" ? ["Shubuh"] : hari === "Minggu" || hari === "Ahad" ? [] : SESI);
export const sesiNow = () => { const ss = sesiHari(); if (ss.length <= 1) return "Shubuh"; const h = wib().j; return h < 7 ? "Shubuh" : h < 15 ? "Dhuha" : "Malam"; };
export const halaqahKey = (hid, tgl, sesi) => `${hid}_${tgl}_${sesi}`;
// v6.27 (keputusan pengguna): data santri IKUT PINDAH saat Admin memindah kelas/asrama/halaqah (sengaja atau salah input).
// Catatan yang disimpan per halaqah/kelas (absen, nilai mapel) dicari juga di halaqah/kelas lama lewat id santri.
let _ihq = { src: null, m: null };
function indeksHalaqah() { const src = S.data.absenHalaqah; if (_ihq.src === src && _ihq.m) return _ihq.m; const m = new Map();
  Object.entries(src || {}).forEach(([id, d]) => { if (!d || !d.status) return; const p = id.split("_"), se = d.sesi || p[p.length - 1], t = d.tanggal || p[p.length - 2], k = t + "|" + se; let a = m.get(k); if (!a) m.set(k, (a = [])); a.push(d); });
  _ihq = { src, m }; return m; }
// v25.3 (permintaan pengguna 31 Des 2026) status "T" = Terlambat, untuk absen halaqah dan absen kelas. Disimpan sebagai status "H" ditambah `telat: { <santri>: true }`
// di dokumen yang sama, supaya aplikasi yang belum diperbarui tetap membacanya hadir (bukan alpa). Semua layar membaca lewat statusAbsen / statusHalaqah.
const statusMentah = (d, sid) => { const v = d && d.status && d.status[sid]; return v === "H" && d.telat && d.telat[sid] === true ? "T" : v || null; };
// Isian yang ditulis dari surat izin (bukan oleh ustadz) ditandai `surat: { <santri>: <id surat> }`. Bila surat itu dihapus, jamnya diubah, atau santri dicatat kembali lebih awal,
// isian otomatisnya gugur: sesi itu menjadi "belum diabsen" untuk santri itu (tidak dihitung) sampai ustadz mengoreksinya. Isian ustadz sendiri tidak pernah gugur.
function suratGugur(d, sid) { const id = d && d.surat && d.surat[sid], z = S.data.izin; if (!id || !z || !Object.keys(z).length) return false; if (z[id]) return true;
  const b = batasUnduh(); return !b || String(d.tanggal || "") > addDays(b, 45); } // surat yang tidak diunduh karena terlalu lama: isian tersimpan tetap dipakai
export const statusAbsen = (d, sid) => (suratGugur(d, sid) ? null : statusMentah(d, sid)); // dipanggil sesudah suratPada diperiksa
export const tandaSurat = (d, sid, v, tgl, jam) => { const i = suratPada(sid, tgl, jam); return i && v === statusSurat(i) && (!statusMentah(d, sid) || (d.surat && d.surat[sid])) ? i.id : null; };
export const semuaStatus = d => Object.fromEntries(Object.keys((d && d.status) || {}).map(sid => [sid, statusAbsen(d, sid)]).filter(([, v]) => v));
// Bobot absen sejak ABSEN_MULAI: SATU tempat untuk kehadiran halaqah, kehadiran kelas, dan butir halaqah di Mutaba'ah. Izin cukup lisan,
// tanpa surat, dan tetap mengurangi nilai (pengguna 31 Des: "kalau izin tetap ada pengurangan bobot"). null = tidak dihitung sama sekali. Mengganti angka cukup di sini. Tanggal sebelumnya memakai hitungan lama, jadi nilai lama tidak berubah.
export const ABSEN_MULAI = "2027-01-04", BOBOT_ABSEN = { H: 1, T: 0.8, I: 0.5, S: null, A: 0 };
export const ketBobot = () => [["H", "hadir"], ["T", "terlambat"], ["I", "izin"], ["S", "sakit"], ["A", "alpa"]].map(([k, t]) => (BOBOT_ABSEN[k] == null ? `${t} tidak dihitung` : `${t} ${Math.round(BOBOT_ABSEN[k] * 100)}`)).join(", ");
export const bobotAbsen = (v, tgl) => (tgl < ABSEN_MULAI ? (v === "H" || v === "T" ? 1 : 0) : BOBOT_ABSEN[v] ?? null);
// Surat izin dari Kesantrian (mk_izin) mengisi dan mengunci absen halaqah, absen kelas, dan Mutaba'ah sendiri (pengguna 31 Des 2026). Berlaku dari jam keluar
// sampai DICATAT KEMBALI (lewat batas kembali tetap izin, tidak menjadi alpa). `sebab: "sakit"` = tercatat Sakit; selain itu Izin. Absen yang sudah tersimpan
// tidak ditimpa: surat hanya menang saat dibaca, jadi bila surat diubah atau dihapus isian ustadz berlaku lagi. Sebelum ABSEN_MULAI tidak dipakai.
const tsWib = (tgl, jam) => Date.parse(`${tgl}T${String(jam || "12.00").replace(".", ":").padStart(5, "0")}:00+07:00`);
let _srt = { src: null, m: null };
function indeksSurat() { const src = S.data.izin; if (_srt.src === src && _srt.m) return _srt.m; const m = new Map();
  Object.entries(src || {}).forEach(([id, i]) => { if (!i || !i.santri || !i.keluar) return; const x = { i: { ...i, id }, a: Date.parse(i.keluar), b: i.kembaliAktual ? Date.parse(i.kembaliAktual) : i.status === "aktif" ? Infinity : Date.parse(i.kembali || i.keluar) };
    let l = m.get(i.santri); if (!l) m.set(i.santri, (l = [])); if (i.sebab === "sakit") l.unshift(x); else l.push(x); });
  _srt = { src, m }; return m; }
export function suratPada(sid, tgl, jam) { if (tgl < ABSEN_MULAI) return null; const l = indeksSurat().get(sid); if (!l) return null; const t = tsWib(tgl, jam), x = l.find(y => y.a <= t && t < y.b); return x ? x.i : null; }
export const statusSurat = i => (!i ? null : i.sebab === "sakit" ? "S" : "I");
export const ketSurat = i => (!i ? "" : i.jenis === "Skorsing" ? "Skorsing" : i.sebab === "sakit" ? (i.jenis === "Keluar" ? "Sakit, izin keluar" : "Sakit, izin pulang") : i.jenis === "Keluar" ? "Izin keluar" : "Izin pulang");
// "Sakit apa" pada surat izin sakit (pengguna 31 Des 2026) hanya terbaca wali asrama santri itu, Kesantrian, Mudir, Admin, penulisnya, dan orang tuanya.
// Akun lain cukup "Sakit" (null). u = akun yang membuka (nav.user).
export function alasanSurat(i, u) { if (!i) return ""; if (i.sebab !== "sakit") return i.alasan || ""; if (!u) return null; if (u.kind === "wali") return i.santri === u.id ? i.alasan || "" : null;
  const s = santriById(i.santri), a = s && asramaById(s.asrama), r = (staffById(u.id) || {}).roles || [];
  return i.oleh === u.id || (a && a.musyrif === u.id) || r.some(x => ["admin", "mudir", "wadir_kesantrian"].includes(x)) ? i.alasan || "" : null; }
export const karenaSurat = (i, u) => { if (i.jenis === "Skorsing") return i.alasan || "Skorsing"; const al = alasanSurat(i, u); return (i.sebab === "sakit" ? "Sakit" : i.sebab ? "Izin biasa" : "") + (al ? (i.sebab ? ": " : "") + al : "") || "Izin"; };
export const jamSesi = se => setelan().jamHalaqah[se];
export const jamJadwal = (jid, tgl) => { const j = jadwalAll().find(x => x.id === jid), m = j && jamById(j.jam); return m ? m.mulai : tgl >= today() ? jamKini() : "10.15"; };
export const jamKini = () => { const w = wib(); return `${String(w.j).padStart(2, "0")}.${String(w.mn).padStart(2, "0")}`; };
export const suratKini = sid => suratPada(sid, today(), jamKini());
// status yang tampil untuk satu absen: surat izin menang atas isian yang tersimpan
export const statusTampil = (d, l, tgl, jam) => { const o = semuaStatus(d); l.forEach(s => { const i = suratPada(s.id, tgl, jam); if (i) o[s.id] = statusSurat(i); }); return o; };
// satu rumus untuk pekan, bulan, dan semester: jumlah bobot dibagi pertemuan yang diabsen pada rentang itu, langsung dari catatan harian (bukan rata-rata pekan/bulan)
export function hitungAbsen(l) { // l = [[status, tanggal]]
  const c = { H: 0, T: 0, S: 0, I: 0, A: 0 }; let tot = 0, dapat = 0, bagi = 0, lama = 0;
  l.forEach(([v, t]) => { if (!v || c[v] == null) return; c[v]++; tot++; if (t < ABSEN_MULAI) lama++; const b = bobotAbsen(v, t); if (b != null) { dapat += b; bagi++; } });
  return { ...c, tot, bagi, dapat, lama, pct: bagi ? pct(dapat, bagi) : null }; // tot = pertemuan yang diabsen; bagi = yang masuk hitungan
}
// periode yang memakai hitungan baru untuk cara merata-rata dan nilai mapel (bobot tiap hari sendiri menurut tanggalnya). Semester ganjil 2026/2027 dan sebelumnya tetap.
export const hitunganBaru = rg => rg.sampai >= ABSEN_MULAI;
// kehadiran kelas dari beberapa mapel sekaligus: semua pertemuan dijumlah dulu, baru dibagi (sama dengan kehadiranKelas tanpa mapel). Periode lama: rata-rata persen tiap mapel.
export function pctGabung(l, rg) { if (hitunganBaru(rg)) { const b = l.reduce((n, k) => n + (k.bagi || 0), 0); return b ? pct(l.reduce((n, k) => n + (k.dapat || 0), 0), b) : null; }
  const v = l.map(k => k.pct).filter(x => x != null); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; }
export const hadirMapel = (sid, ids, rg) => pctGabung(ids.map(id => kehadiranKelas(sid, id, rg)), rg);
// halaqah yang sesinya berjalan (tidak libur untuk pondoknya) dan belum diabsen gurunya
export const halaqahBerjalan = (tgl, sesi, l = HALAQAH) => l.filter(h => sesiAktif(tgl, pondokHalaqah(h) || undefined).includes(sesi));
export const halaqahBelum = (tgl, sesi, l) => halaqahBerjalan(tgl, sesi, l).filter(h => !get("absenHalaqah", halaqahKey(h.id, tgl, sesi)));
// keterangan di samping nilai: "dari 20 halaqah, 1 terlambat, 1 izin, 1 alpa"; dataCukup = lebih dari separuh pertemuan yang diabsen ikut dihitung (sakit lama = belum cukup)
export const dataCukup = k => !k || !k.tot || k.bagi * 2 >= k.tot;
export const teksAbsen = (k, sat = "sesi") => (!k || !k.tot ? "" : [`dari ${k.tot} ${sat}`, ...[["T", "terlambat"], ["I", "izin"], ["S", "sakit"], ["A", "alpa"]].filter(([x]) => k[x]).map(([x, t]) => `${k[x]} ${t}`)].join(", ") + (dataCukup(k) ? "" : " · data belum cukup"));
export const statusSimpan = st => ({ status: Object.fromEntries(Object.entries(st).map(([k, v]) => [k, v === "T" ? "H" : v])), telat: Object.fromEntries(Object.entries(st).filter(([, v]) => v === "T").map(([k]) => [k, true])) });
export const opsiAbsen = tgl => (tgl < ABSEN_MULAI ? ["H", "S", "I", "A"] : ["H", "T", "S", "I", "A"]);
// status absen halaqah santri pada tanggal & sesi: halaqah sekarang dulu, lalu halaqah lain (sebelum pindah)
export function statusHalaqah(s, t, se) { if (!s) return null; const d = absenSesi(s, t, se), i = d && suratPada(s.id, t, jamSesi(se)); return i ? statusSurat(i) : statusAbsen(d, s.id); }
// pertemuan kelas: j = jadwal
export function statusKelas(sid, j, t) { const d = get("absenKelas", absenKelasKey(j.id, t)), i = d && suratPada(sid, t, (jamById(j.jam) || {}).mulai); return i ? statusSurat(i) : statusAbsen(d, sid); }
// dokumen absen yang memuat santri itu: halaqahnya sekarang, halaqah lamanya, atau (bila belum ada isiannya) dokumen halaqahnya sekarang
function absenSesi(s, t, se) { const d = get("absenHalaqah", halaqahKey(s.halaqah, t, se)); if (d && d.status && d.status[s.id]) return d;
  const a = indeksHalaqah().get(t + "|" + se); if (a) for (const x of a) if (x.status[s.id]) return x; return d; }
let _ikl = { src: null, m: null };
function indeksKelas() { const src = S.data.absenKelas; if (_ikl.src === src && _ikl.m) return _ikl.m; const m = new Map();
  Object.entries(src || {}).forEach(([id, d]) => { if (!d || !d.status) return; const t = d.tanggal || id.slice(-10), jid = d.jadwal || id.slice(0, -11); Object.keys(d.status).forEach(sid => { let a = m.get(sid); if (!a) m.set(sid, (a = [])); a.push([jid, t, d]); }); });
  _ikl = { src, m }; return m; }
let _inm = { src: null, m: null };
function nilaiMapelLain(mapel, kelas) { const src = S.data.nilaiMapel; if (_inm.src !== src || !_inm.m) { const m = new Map();
    Object.entries(src || {}).forEach(([idp, d]) => { if (!d) return; const [id, sem = ""] = idp.split("~"), k = d.kelas || id.slice(id.lastIndexOf("_") + 1), mp = (d.mapel || id.slice(0, id.lastIndexOf("_"))) + (sem && "~" + sem); let a = m.get(mp); if (!a) m.set(mp, (a = [])); a.push({ ...d, kelas: k }); });
    m.forEach(a => a.sort((x, y) => (y.ts || 0) - (x.ts || 0))); _inm = { src, m }; }
  return (_inm.m.get(mapel + akhiranSemester()) || []).filter(d => d.kelas !== kelas); }
// nilai mapel santri dari kelas lama (dipakai bila di kelas sekarang belum ada): projek, UTS (pts), UAS (pas), aspek
export function nilaiMapelLama(sid, mapel, kelasKini) { const o = {};
  nilaiMapelLain(mapel, kelasKini).forEach(d => { ["projek", "pts", "pas"].forEach(f => { const v = d[f] && d[f][sid]; if (o[f] == null && v !== "" && v != null) o[f] = v; });
    // v6.30: aspek digabung per aspek (yang terbaru dulu), tidak semua-atau-tidak-sama-sekali
    const a = d.aspek && d.aspek[sid]; if (a) Object.entries(a).forEach(([i, x]) => { if (x === "" || x == null) return; o.aspek = o.aspek || {}; if (o.aspek[i] == null) o.aspek[i] = x; }); });
  return o; }
export function kehadiranHalaqah(sid, rg = rgSemester()) {
  const s = santriById(sid), ps = s ? pondokOfSantri(s) : undefined, hari = hariAktifDalam(rg, "halaqah", ps), l = [];
  hari.forEach(t => sesiHari(t, ps).forEach(se => l.push([statusHalaqah(s, t, se), t])));
  const k = hitungAbsen(l); return { ...k, sesi: l.length, kosong: l.length - k.tot, hari: hari.length };
}
// kehadiran halaqah satu hari untuk sekelompok santri (kartu "hari ini" pimpinan): bobot, surat izin, dan libur yang sama dengan rekap
export const hadirHari = (tgl, cocok = () => true) => hitungAbsen(santriList().filter(cocok).flatMap(s => sesiAktif(tgl, pondokOfSantri(s)).map(se => [statusHalaqah(s, tgl, se), tgl])));
// santri halaqah yang masih ditagih setoran hari ini: halaqahnya tidak libur, bukan hari khusus manzil, dan santrinya tidak sedang pulang
export const belumZiyadah = h => (!h || khususManzil() || !adaHalaqah(today(), pondokHalaqah(h) || undefined) ? [] : santriHalaqah(h.id).filter(s => !kunci(s).sudah && !suratKini(s.id)));
// kinerja input guru tahfidz: sesi halaqah yang diabsen / sesi aktif
export function kinerjaHalaqah(hid, rg) {
  const ph = pondokHalaqah(halaqahById(hid)) || undefined;
  let sesi = 0, isi = 0; hariAktifDalam(rg, "halaqah", ph).forEach(t => sesiHari(t, ph).forEach(se => { sesi++; if (get("absenHalaqah", halaqahKey(hid, t, se))) isi++; }));
  return { sesi, isi, pct: pct(isi, sesi) };
}
// ---------------- jadwal & mapel ----------------
export const WAKTU = [["tahajud", "Tahajud"], ["subuh", "Shubuh"], ["apel", "Apel Pagi"], ["dhuha", "Dhuha"], ["dzuhur", "Dhuhur"], ["ashar", "Ashar"], ["maghrib", "Maghrib"], ["isya", "Isya"]];
export const JAMAAH = ["subuh", "dzuhur", "ashar", "maghrib", "isya"];
export const motdKey = (aid, tgl, w) => `${aid}_${tgl}_${w}`;
export function poinMotd(waktu, st) { if (st === "A") return JAMAAH.includes(waktu) ? 3 : 2; if (st === "M") return 1; return 0; }
// MOTD dinonaktifkan (menu dihapus): data lama tidak lagi dihitung sebagai pelanggaran/poin
export const MOTD_AKTIF = false;
export function motdCatatan(sid) {
  if (!MOTD_AKTIF) return [];
  const out = [];
  all("motd").forEach(d => { const v = d.status && d.status[sid]; if (v === "A" || v === "M") out.push({ tanggal: d.tanggal, waktu: d.waktu, st: v, poin: poinMotd(d.waktu, v), ts: d.ts }); });
  return out.sort((a, b) => (b.tanggal + b.waktu).localeCompare(a.tanggal + a.waktu));
}
export function poinSantri(sid) {
  const bap = all("bap").filter(b => b.santri === sid).reduce((n, b) => n + (b.poin || 0), 0), motd = motdCatatan(sid).reduce((n, x) => n + x.poin, 0);
  return { bap, motd, total: bap + motd };
}
// Disimpan sementara selama data jadwal tidak berubah (put() mengganti objek koleksi). Hasil dibekukan agar tidak diubah di tempat.
let _jdw = { ov: undefined, l: null, hari: new Map() };
export function jadwalAll() {
  const ov0 = S.data.jadwal;
  if (_jdw.l && _jdw.ov === ov0) return _jdw.l;
  _jdw = { ov: ov0, l: Object.freeze(hitungJadwal()), hari: new Map() };
  return _jdw.l;
}
function hitungJadwal() {
  const ov = S.data.jadwal || {};
  const base = DATA.jadwal.filter(j => !(ov[j.id] && ov[j.id].hapus)).map(j => (ov[j.id] ? { ...j, ...ov[j.id] } : j));
  const extra = Object.entries(ov).filter(([id, v]) => !DATA.jadwal.find(j => j.id === id) && !v.hapus).map(([id, v]) => ({ id, ...v }));
  return base.concat(extra).filter(j => DATA.jam.some(x => x.id === j.jam) && DATA.hari.includes(j.hari));
}
export function bentrok(slot, exceptId) {
  return jadwalAll().filter(j => j.id !== exceptId && j.hari === slot.hari && j.jam === slot.jam && (j.kelas === slot.kelas || j.guru === slot.guru));
}
export const pengampu = (mapel, kelas) => STAFF.find(s => s.ajar.some(([m, k]) => m === mapel && k === kelas));
export const absenKelasKey = (jid, tgl) => `${jid}_${tgl}`;
// v8.68: hasil per tanggal disimpan sementara (rekap satu semester memanggilnya ribuan kali); basi otomatis bila jadwal/kalender berubah
let _jh = { j: null, k: null, map: new Map() };
export function jadwalHari(tgl) {
  const j = jadwalAll(), k = S.data.kalender; if (_jh.j !== j || _jh.k !== k) _jh = { j, k, map: new Map() };
  let r = _jh.map.get(tgl); if (!r) { r = susunJadwalHari(tgl); _jh.map.set(tgl, r); }
  return r.slice(); // salinan: pemanggil boleh mengurutkan
}
function susunJadwalHari(tgl) { if (liburPada(tgl).some(l => ["pondok", "nasional", "cuti", "kbm"].includes(l.jenis))) return []; const h = HARI_ID[hariDari(tgl)], l = jadwalAll(); let r = _jdw.hari.get(h); if (!r) { r = l.filter(j => j.hari === h); _jdw.hari.set(h, r); } // v5.86: libur khusus satu pondok hanya menghapus jadwal kelas pondok itu
  const lj = liburSebagian(tgl).jam, kh = liburPada(tgl, "*").some(l => l.pondok);
  if (!kh) return lj.size ? r.filter(j => !lj.has(j.jam)) : r.slice();
  const umum = hariAktif(tgl, "kbm"), cek = {}; ["29", "21"].forEach(q => { cek[q] = { off: umum && !hariAktif(tgl, "kbm", q), jam: liburSebagian(tgl, q).jam }; });
  return r.filter(j => { const c = cek[pondokKelas(j.kelas)]; return !lj.has(j.jam) && !(c && (c.off || c.jam.has(j.jam))); }); }
export function kehadiranKelas(sid, mapel, rg = rgSemester()) {
  const s = santriById(sid); if (!s) return { pct: null, tot: 0, sesi: 0 };
  const l = [];
  hariAktifDalam(rg, "kbm").forEach(t => jadwalHari(t).filter(j => j.kelas === s.kelas && (!mapel || j.mapel === mapel)).forEach(j => l.push([statusKelas(sid, j, t), t])));
  // v6.27: pertemuan di kelas lama (sebelum santri dipindah kelas) ikut dihitung
  const lama = (indeksKelas().get(sid) || []); if (lama.length) { const r = rentangHitung(rg), jd = new Map(jadwalAll().map(j => [j.id, j]));
    lama.forEach(([jid, t, d]) => { const j = jd.get(jid); if (!j || j.kelas === s.kelas || (mapel && j.mapel !== mapel) || r.kosong || t < r.dari || t > r.sampai || !hariAktif(t, "kbm")) return; const i = suratPada(sid, t, (jamById(j.jam) || {}).mulai); l.push([i ? statusSurat(i) : statusAbsen(d, sid), t]); }); }
  // hanya pertemuan yang absennya terisi yang dihitung (absen kosong ≠ alpa)
  const k = hitungAbsen(l); return { ...k, sesi: l.length, kosong: l.length - k.tot };
}
// v19.8 kelengkapan absen untuk staf. Rumus kehadiran TETAP = hadir ÷ sesi yang sudah diabsen; di sampingnya ditulis
// berapa sesi yang sudah diabsen dari seluruh sesi, dan "data belum lengkap" bila kurang dari 80%. Tidak untuk tampilan wali.
// xs = satu atau beberapa hasil kehadiranHalaqah / kehadiranKelas (tot), kinerjaHalaqah (isi), atau kinerjaMapel (absen) — dijumlah.
export const BATAS_LENGKAP = 0.8;
const nAbsen = k => (k.tot != null ? k.tot : k.isi != null ? k.isi : k.absen || 0);
export function lengkapAbsen(xs, sat = "sesi") {
  const a = [].concat(xs).filter(Boolean), isi = a.reduce((n, k) => n + nAbsen(k), 0), sesi = a.reduce((n, k) => n + (k.sesi || 0), 0), kurang = sesi > 0 && isi / sesi < BATAS_LENGKAP;
  return { isi, sesi, kurang, teks: sesi ? `${isi} dari ${sesi} ${sat} diabsen${kurang ? " · data belum lengkap" : ""}` : "", pendek: sesi ? `${isi}/${sesi} diabsen${kurang ? ", belum lengkap" : ""}` : "" };
}
// "Hadir 92% · 96 dari 120 sesi diabsen" (+ " · data belum lengkap")
export const teksHadir = (xs, sat = "sesi", p) => { const l = lengkapAbsen(xs, sat), v = p !== undefined ? p : [].concat(xs)[0] && [].concat(xs)[0].pct; return `Hadir ${v == null ? "—" : v + "%"}${l.teks ? " · " + l.teks : ""}`; };
// kinerja guru mapel: pertemuan terlaksana (absen) & jurnal / jadwal pada hari aktif KBM
export function kinerjaMapel(guruId, rg, kelas) {
  let sesi = 0, absen = 0, jurnal = 0;
  hariAktifDalam(rg, "kbm").forEach(t => jadwalHari(t).filter(j => (!guruId || j.guru === guruId) && (!kelas || j.kelas === kelas)).forEach(j => { sesi++; const d = get("absenKelas", absenKelasKey(j.id, t)); if (d) { absen++; if (d.materi) jurnal++; } }));
  return { sesi, absen, jurnal, pct: pct(absen, sesi), pctJ: pct(jurnal, sesi) };
}
export const nilaiKey = (mapel, kelas) => `${mapel}_${kelas}${akhiranSemester()}`;
// Rumus nilai mapel (rapor akhir semester):
//   PAS (Penilaian Akhir Semester) = 30% rata-rata projek + 30% UTS + 40% UAS
//   Nilai akhir = 50% PAS + 35% rata-rata aspek rapor + 15% kehadiran kelas
// Data lama: field "pts" = UTS, field "pas" = UAS (nama field tidak diubah agar data tersimpan tetap terbaca).
export const BOBOT_PAS = { projek: 0.3, uts: 0.3, uas: 0.4 }, BOBOT_AKHIR = { pas: 0.5, aspek: 0.35, hadir: 0.15 };
const adaNilai = x => x !== "" && x != null && !isNaN(Number(x));
export function rumusNilai({ pj, uts, uas, aspek = [], hadir }) {
  // v6.37 (keputusan pengguna): komponen PAS yang tidak diisi guru = 0 (tidak mengerjakan = 0). PAS kosong hanya bila ketiganya belum diisi sama sekali.
  const pas = [pj, uts, uas].some(adaNilai) ? Math.round([pj, uts, uas].map(v => (adaNilai(v) ? Number(v) : 0)).reduce((a, v, i) => a + v * [BOBOT_PAS.projek, BOBOT_PAS.uts, BOBOT_PAS.uas][i], 0)) : null;
  const as = aspek.filter(adaNilai).map(Number), rataAspek = as.length ? Math.round(as.reduce((a, b) => a + b, 0) / as.length) : null;
  // v25.3 kelas yang belum pernah diabsen: bagian kehadiran tidak dihitung (50% dan 35% dibagi 85%), tidak lagi dianggap hadir 100. Semester lama tetap.
  const tanpa = hadir == null && hitunganBaru(rgSemester()), h = tanpa ? 0 : hadir == null ? 100 : hadir;
  const akhir = pas != null && rataAspek != null ? Math.round((pas * BOBOT_AKHIR.pas + rataAspek * BOBOT_AKHIR.aspek + h * BOBOT_AKHIR.hadir) / (tanpa ? 1 - BOBOT_AKHIR.hadir : 1)) : null;
  return { pas, rataAspek, akhir };
}
// nilai tersimpan santri di satu mapel (kelas sekarang, kosong → kelas lama), tanpa hitungan — hanya membaca
export function nilaiMentah(sid, mapel) {
  const s = santriById(sid); if (!s) return null;
  const n = get("nilaiMapel", nilaiKey(mapel, s.kelas)) || {}, m = mapelById(mapel) || { aspek: [] }, ada = x => x !== "" && x != null;
  let pj = n.projek && n.projek[sid], pts = n.pts && n.pts[sid], uas = n.pas && n.pas[sid], asp = { ...((n.aspek || {})[sid] || {}) };
  if (!ada(pj) || !ada(pts) || !ada(uas) || m.aspek.some((_, i) => !ada(asp[i]))) { const o = nilaiMapelLama(sid, mapel, s.kelas); // v6.27: nilai dari kelas lama
    if (!ada(pj) && ada(o.projek)) pj = o.projek; if (!ada(pts) && ada(o.pts)) pts = o.pts; if (!ada(uas) && ada(o.pas)) uas = o.pas;
    if (o.aspek) Object.entries(o.aspek).forEach(([i, x]) => { if (!ada(asp[i])) asp[i] = x; }); } // v6.30: per aspek
  return { m, pj, pts, uas, asp };
}
export function nilaiAkhir(sid, mapel) {
  const x = nilaiMentah(sid, mapel); if (!x) return null; const { m, pj, pts, uas, asp } = x;
  const kh = kehadiranKelas(sid, mapel).pct;
  const r = rumusNilai({ pj, uts: pts, uas, aspek: m.aspek.map((_, i) => asp[i]), hadir: kh });
  // pas = nilai PAS gabungan; uas = nilai ujian akhir semester
  return { pj, pts, uts: pts, uas, pas: r.pas, rataAspek: r.rataAspek, hadir: kh, akhir: r.akhir, aspek: asp };
}

// v6.37 kelengkapan nilai mapel (untuk tanda "belum diisi" di Input Nilai & Rapor). Hanya MEMBACA data, tidak mengubah.
export const namaAspekPendek = t => String(t || "").split(/ \(| \/ | dan /)[0].trim();
export function mapelKelas(kelas) { const ids = [...new Set(jadwalAll().filter(j => j.kelas === kelas).map(j => j.mapel))]; return ids.filter(id => mapelById(id)); }
export function kurangNilai(sid, mapel, periode = "smt") {
  const x = nilaiMentah(sid, mapel); if (!x) return []; const m = x.m, n = { pj: x.pj, pts: x.pts, uas: x.uas, aspek: x.asp }, ada = v => v !== "" && v != null, out = [];
  if (periode === "mid") return ada(n.pts) ? [] : ["UTS"];
  if (!ada(n.pj)) out.push("projek"); if (!ada(n.pts)) out.push("UTS"); if (!ada(n.uas)) out.push("UAS");
  const ka = m.aspek.filter((_, i) => !ada((n.aspek || {})[i])).map(namaAspekPendek); if (ka.length) out.push(ka.length === m.aspek.length ? "aspek" : ka.join(", "));
  // v19.8 "belum dinilai sama sekali" hanya bila projek, UTS, UAS, dan SEMUA aspek kosong (dulu: asal 4 butir kurang, walau sebagian aspek sudah diisi)
  return !ada(n.pj) && !ada(n.pts) && !ada(n.uas) && ka.length === m.aspek.length ? ["belum dinilai sama sekali"] : out;
}
export const nilaiKosong = (sid, mapel) => { const k = kurangNilai(sid, mapel); return k.length === 1 && k[0] === "belum dinilai sama sekali"; };
// v19.8 nilai dianggap lengkap bila projek, UTS, UAS, dan minimal satu aspek sudah diisi (hanya nilai lengkap yang dihitung "di bawah KKM")
export function nilaiLengkap(sid, mapel) { const k = kurangNilai(sid, mapel, "smt"); return !k.some(x => ["projek", "UTS", "UAS", "aspek", "belum dinilai sama sekali"].includes(x)); }
export function kurangRapor(sid, periode = "smt") { const s = santriById(sid); if (!s) return [];
  return mapelKelas(s.kelas).map(id => ({ id, nama: mapelById(id).nama, kurang: kurangNilai(sid, id, periode) })).filter(x => x.kurang.length); }

// ---------------- mutabaah ----------------
export const mutKey = (sid, tgl) => `${sid}_${tgl}`;
export function mutAuto(s, tgl) {
  // butir yang terisi otomatis dari MOTD/absen halaqah
  const res = {};
  Object.entries(DATA.auto).forEach(([idx, [src, key]]) => {
    if (src === "motd") { if (!MOTD_AKTIF) return; const d = get("motd", motdKey(s.asrama, tgl, key)); res[idx] = d ? (d.status[s.id] === "H" || d.status[s.id] === "M") : null; }
    else { const v = statusHalaqah(s, tgl, key); res[idx] = v ? v === "H" || v === "T" : (get("absenHalaqah", halaqahKey(s.halaqah, tgl, key)) ? false : null); }
  });
  return res;
}
// ---- Mutaba'ah yang adil ----
// (A) Rapel: hari aktif yang terlewat boleh diisi menyusul paling lambat RAPEL_HARI hari kemudian (ditandai "menyusul").
// (B) Hari tidak dinilai: wali asrama izin (dari Izin Guru) atau ditandai manual dengan alasan; hari itu tidak dihitung bila kosong.
// (C) Santri sedang izin pada hari itu: tidak dihitung bila kosong.
// Hari yang sudah diisi selalu dihitung. Hari aktif lain yang kosong tetap bernilai 0.
export const RAPEL_HARI = 7;
export const mutLiburKey = (aid, tgl) => `${aid}_${tgl}`;
export const ALASAN_TIDAK_DINILAI = ["Wali asrama sakit", "Wali asrama izin/pulang", "Kegiatan pondok", "Lainnya"];
export function mutTidakDinilai(aid, tgl) {
  const m = get("mutLibur", mutLiburKey(aid, tgl)); if (m) return { manual: true, alasan: m.alasan, ket: m.ket || "", oleh: m.oleh, ts: m.ts };
  const a = asramaById(aid); if (!a || !a.musyrif) return null;
  const iz = all("izinGuru").find(i => i.guru === a.musyrif && i.tanggal === tgl);
  return iz ? { otomatis: true, alasan: `Wali asrama ${String(iz.jenis || "izin").toLowerCase()} (Izin Guru)` } : null;
}
let _idxIzin = { v: -1, map: null };
function indeksIzin() {
  if (_idxIzin.v !== S.ver || !_idxIzin.map) { const m = new Map(), kiniD = new Date(kini());
    all("izin").forEach(i => { if (!i.keluar) return; const sampai = i.kembaliAktual ? new Date(i.kembaliAktual) : i.status === "aktif" ? new Date(Math.max(new Date(i.kembali || i.keluar).getTime(), kiniD.getTime())) : new Date(i.kembali || i.keluar);
      let l = m.get(i.santri); if (!l) m.set(i.santri, (l = [])); l.push([ymd(new Date(i.keluar)), ymd(sampai)]); });
    _idxIzin = { v: S.ver, map: m }; }
  return _idxIzin.map;
}
export const izinPadaTgl = (sid, tgl) => (indeksIzin().get(sid) || []).some(([a, b]) => a <= tgl && tgl <= b);
// alasan sah sebuah hari kosong tidak dihitung untuk santri (null = tetap dihitung)
export function alasanTidakDinilai(sid, tgl) {
  const s = santriById(sid); const b = s && mutTidakDinilai(s.asrama, tgl); if (b) return b.alasan;
  const i = tgl >= ABSEN_MULAI && suratPenuh(s, tgl); if (i) return ketSurat(i);
  return izinPadaTgl(sid, tgl) ? "Santri sedang izin" : sakitAktif(sid, tgl) ? "Santri sakit" : null;
}
export function hariMutSantri(sid, rg) {
  const sn = santriById(sid), semua = hariAktifDalam(rg, "mutabaah", sn ? pondokOfSantri(sn) : undefined), dinilai = semua.filter(t => get("mutabaah", mutKey(sid, t)) || !alasanTidakDinilai(sid, t));
  return { semua, dinilai };
}
// tanggal yang masih boleh diisi menyusul (hari aktif mutaba'ah, sebelum hari ini, dalam batas rapel)
export function tglRapel(tgl = today(), p) { const o = []; for (let i = 1; i <= RAPEL_HARI; i++) { const t = addDays(tgl, -i); if (t >= setelan().mulaiPakai && hariAktif(t, "mutabaah", p)) o.push(t); } return o; }
export const bisaRapel = (tgl, p) => tglRapel(today(), p).includes(tgl);
// Butir ibadah yang berlaku pada tanggal itu. "Puasa sunnah" hanya muncul hari Senin (Puasa sunnah Senin)
// dan Kamis (Puasa sunnah Kamis); hari lain tidak dinilai. Indeks butir tetap sama dengan DATA.ibadah.
export const IB_PUASA = DATA.ibadah.findIndex(t => /^puasa sunnah/i.test(t));
// v25.3 "Halaqah Malam" (indeks 20) ditambahkan 31 Des 2026. Indeks tersimpan di catatan, jadi butir baru selalu di ujung DATA.ibadah;
// di layar ia tampil sesudah Ba'diyah Isya (URUT_IB). Berlaku sejak MALAM_MULAI, dan hanya pada catatan yang formulirnya sudah memuat butir
// ini (`butir` = jumlah butir ibadah di formulir pengisi): catatan lama atau dari aplikasi yang belum diperbarui tidak turun nilainya.
export const IB_MALAM = DATA.ibadah.indexOf("Halaqah Malam"), MALAM_MULAI = "2026-12-31";
const URUT_IB = (() => { const u = DATA.ibadah.map((_, i) => i).filter(i => i !== IB_MALAM); u.splice(DATA.ibadah.indexOf("Sholat Ba'diyah Isya") + 1, 0, IB_MALAM); return u; })();
const malamBerlaku = (tgl, d) => tgl >= MALAM_MULAI && (!d || Number(d.butir) > IB_MALAM || (d.ibadah || []).includes(IB_MALAM));
// d = catatan mutaba'ah hari itu (kosong = formulir yang belum diisi)
export function ibadahHari(tgl, p, d) {
  const wd = hariDari(tgl);
  return URUT_IB.filter(i => ibadahBerlaku(tgl, i, p, d)).map(i => [DATA.ibadah[i], i])
    .map(([t, i]) => [i === IB_PUASA ? (wd === 1 ? "Puasa sunnah Senin" : "Puasa sunnah Kamis") : t, i]);
}
// v5.87: butir mutaba'ah yang terikat sesi halaqah ikut libur — bila sesinya libur (Kalender, per pondok), butir tidak tampil
// dan tidak masuk pembagi (sama seperti puasa sunnah di luar Senin/Kamis). Satu aturan untuk form, rekap, rapor, evaluasi, AI.
const IB_HQ = [["Shubuh", /^halaqah ba'?da shubuh/i], ["Dhuha", /^halaqah dhuha/i], ["Malam", /^halaqah (malam|ba'?da maghrib|ba'?da isya)/i]].map(([se, re]) => [se, DATA.ibadah.findIndex(t => re.test(t))]).filter(([, i]) => i >= 0);
export function ibadahLibur(tgl, p) { const ss = sesiAktif(tgl, p); return new Set(IB_HQ.filter(([se]) => !ss.includes(se)).map(([, i]) => i)); }
export const ibadahBerlaku = (tgl, i, p, d) => (i !== IB_PUASA || [1, 4].includes(hariDari(tgl))) && (i !== IB_MALAM || malamBerlaku(tgl, d)) && !ibadahLibur(tgl, p).has(i);
// v25.3 nilai tiap butir ibadah satu catatan: [[nama, indeks, nilai 0..1, status absen halaqah atau null]]. Butir halaqah sejak ABSEN_MULAI dibaca langsung dari absen halaqah (absen yang
// menyusul atau dikoreksi ikut terbaca): nilainya BOBOT_ABSEN; yang berbobot null dan sesi yang lupa diabsen (dan tidak dicentang) tidak masuk daftar.
// Butir yang jamnya tercakup surat izin: butir halaqah mengikuti absen (izin berbobot, sakit tidak dihitung), butir lain tidak dihitung karena musyrif tidak
// melihatnya. d kosong = hari pulang yang tidak diisi musyrif: hanya butir halaqah yang masuk.
const IB_JAM = { 0: "03.30", 1: "04.30", 2: "04.45", 4: "07.00", 5: "08.00", 7: "12.00", 8: "12.10", 9: "12.20", 10: "15.30", 11: "18.15", 12: "18.30", 13: "19.30", 14: "19.45", 15: "20.00", 16: "05.30", 17: "17.00", 18: "20.00", 19: "12.00" }; // perkiraan jam, hanya untuk hari berangkat dan hari kembali
export const suratButir = (s, tgl, i) => { const h = IB_HQ.find(x => x[1] === i); return s ? suratPada(s.id, tgl, h ? jamSesi(h[0]) : IB_JAM[i]) : null; };
export const suratPenuh = (s, tgl) => { if (!s || tgl < ABSEN_MULAI) return null; const a = suratPada(s.id, tgl, "03.30"); return a && suratPada(s.id, tgl, "20.30") ? a : null; };
export function nilaiIbadah(s, tgl, d) {
  const ada = new Set((d && d.ibadah) || []), o = [];
  ibadahHari(tgl, s ? pondokOfSantri(s) : undefined, d).forEach(([n, i]) => {
    const hq = tgl >= ABSEN_MULAI && IB_HQ.find(x => x[1] === i), sr = suratButir(s, tgl, i); if ((sr || !d) && (!hq || !sr)) return; const v = hq ? statusHalaqah(s, tgl, hq[0]) : null, b = v ? bobotAbsen(v, tgl) : ada.has(i) && !sr ? 1 : hq ? null : 0;
    if (b != null) o.push([n, i, b, v]); });
  return o;
}
export const terlaksana = x => x[2] > 0 && x[3] !== "I" && x[3] !== "S"; // x = satu baris nilaiIbadah: benar-benar dikerjakan (izin punya bobot, tetapi tidak hadir)
// status absen halaqah per butir untuk formulir Mutaba'ah: { <indeks>: "H" | "T" | "I" | "S" | "A" | null }
export const ibadahAbsen = (s, tgl) => (tgl < ABSEN_MULAI ? {} : Object.fromEntries(IB_HQ.map(([se, i]) => [i, statusHalaqah(s, tgl, se)])));
// butir untuk rapor: [nama, nilai] menurut urutan tampil; Halaqah Malam baru muncul bila sudah ada catatannya di periode itu
export const butirRapor = nilai => URUT_IB.filter(i => i !== IB_MALAM || nilai[i] != null).map(i => [DATA.ibadah[i], nilai[i]]);
// v25.3 (pengguna 31 Des 2026: halaqah "nanti hanya sekali"): sejak ABSEN_MULAI persen Ibadah tidak memuat butir halaqah, karena halaqah sudah dinilai di Kehadiran
// halaqah. Butirnya tetap tampil dan punya nilai sendiri (mutPerButir).
const luarHalaqah = t => x => t < ABSEN_MULAI || !IB_HQ.some(h => h[1] === x[1]);
export function mutPersen(sid, rg = rgSemester()) {
  const { semua, dinilai: hari } = hariMutSantri(sid, rg); if (!hari.length) return { ibadah: null, adab: null, potong: 1, nIbadah: [0, 0], nAdab: [0, 0], hari: 0, isi: 0, kosong: 0, dikecualikan: semua.length, menyusul: 0 };
  let ib = 0, ad = 0, isi = 0, menyusul = 0, nIb = 0, nAd = 0;
  const sn = santriById(sid), tambah = (t, l) => l.filter(luarHalaqah(t)).forEach(x => { nIb++; ib += x[2]; });
  semua.forEach(t => { const d = get("mutabaah", mutKey(sid, t)); if (d) { isi++; if (d.menyusul) menyusul++; tambah(t, nilaiIbadah(sn, t, d)); if (!suratPenuh(sn, t)) { ad += (d.adab || []).length; nAd += DATA.adab.length; } }
    else if (suratPenuh(sn, t)) tambah(t, nilaiIbadah(sn, t, null)); }); // hari pulang: halaqah ikut absen, ibadah lain dan adab tidak dihitung
  let ibadah = isi ? pct(ib, nIb) : null, adab = isi ? pct(ad, nAd) : null;
  // v6.72 (keputusan pengguna): hari terisi < 80% dari hari yang seharusnya diisi → data kurang lengkap,
  // nilai ibadah & adab dipotong proporsional (rasio/0.8), potongan dibatasi maks. 40% (faktor tidak kurang dari 0.6). Sejak ABSEN_MULAI (pengguna 31 Des 2026) tidak dipotong lagi: cukup tanda "data belum lengkap" (mutKurang).
  const rasioIsi = hari.length ? isi / hari.length : 1;
  const f = rasioIsi < 0.8 && !hitunganBaru(rg) ? Math.max(0.6, rasioIsi / 0.8) : 1; if (f < 1) { const k = v => (v == null ? null : Math.round(v * f)); ibadah = k(ibadah); adab = k(adab); }
  return { ibadah, adab, potong: f, nIbadah: [ib, nIb], nAdab: [ad, nAd], hari: hari.length, isi, kosong: hari.length - isi, dikecualikan: semua.length - hari.length, menyusul };
}
// musyrif mengisi kurang dari 80% hari yang seharusnya: " · data belum lengkap" di samping nilai (nilainya sendiri tidak dikurangi)
export const mutKurang = m => (m && m.hari && m.isi / m.hari < BATAS_LENGKAP ? " · data belum lengkap" : "");
export const DATA_ADAB = DATA.adab;
export function predikatMut(v) {
  if (v == null || isNaN(v)) return { h: "—", t: "Belum ada data", c: "muted" };
  if (v >= 90) return { h: "A", t: "Istimewa", c: "green" };
  if (v >= 75) return { h: "B", t: "Baik", c: "blue" };
  if (v >= 60) return { h: "C", t: "Cukup", c: "gold" };
  return { h: "D", t: "Perlu bimbingan", c: "red" };
}
export function mutPerButir(sid, rg = rgSemester()) {
  // nilai dihitung dari hari yang mutaba'ahnya terisi saja (hari kosong tidak menurunkan nilai)
  const { semua, dinilai: hari } = hariMutSantri(sid, rg), docs = hari.map(t => [t, get("mutabaah", mutKey(sid, t))]).filter(([, d]) => d);
  // tiap butir dibagi jumlah hari butir itu berlaku (puasa sunnah: hanya Senin & Kamis)
  const sn = santriById(sid), jl = DATA.ibadah.map(() => [0, 0]); [...docs, ...(docs.length ? semua.filter(t => !get("mutabaah", mutKey(sid, t)) && suratPenuh(sn, t)).map(t => [t, null]) : [])].forEach(([t, d]) => nilaiIbadah(sn, t, d).forEach(([, i, b]) => { jl[i][0] += b; jl[i][1]++; }));
  const da = docs.filter(([t]) => !suratPenuh(sn, t)), n = da.length, adab = DATA.adab.map((_, i) => (n ? Math.round((da.filter(([, d]) => (d.adab || []).includes(i)).length / n) * 100) : null));
  return { hari: hari.length, isi: docs.length, ibadah: jl.map(([a, b]) => (b ? Math.round((a / b) * 100) : null)), adab };
}
// MOTD: waktu yang diabsen / (hari aktif × 8 waktu)
export function kinerjaMotd(aid, rg) {
  const hari = hariAktifDalam(rg, "asrama", pondokAsrama(aid) || undefined); let isi = 0, al = 0, mb = 0;
  const ids = new Set(santriAsrama(aid).map(s => s.id));
  hari.forEach(t => WAKTU.forEach(([w]) => { const d = get("motd", motdKey(aid, t, w)); if (d) { isi++; Object.entries(d.status || {}).forEach(([id, v]) => { if (ids.has(id)) { if (v === "A") al++; if (v === "M") mb++; } }); } }));
  return { slot: hari.length * WAKTU.length, isi, al, mb, pct: pct(isi, hari.length * WAKTU.length) };
}
export function kinerjaMut(aid, rg) {
  const list = santriAsrama(aid); let isi = 0, target = 0, menyusul = 0, dikecualikan = 0;
  list.forEach(s => { const { semua, dinilai } = hariMutSantri(s.id, rg); target += dinilai.length; dikecualikan += semua.length - dinilai.length;
    dinilai.forEach(t => { const d = get("mutabaah", mutKey(s.id, t)); if (d) { isi++; if (d.menyusul) menyusul++; } }); });
  const hariLibur = hariAktifDalam(rg, "mutabaah", pondokAsrama(aid) || undefined).filter(t => mutTidakDinilai(aid, t)).length;
  return { target, isi, pct: pct(isi, target), menyusul, dikecualikan, hariLibur };
}

// ---------------- scope ----------------
export function santriScope(user) {
  if (user.kind === "wali") return [santriById(user.id)];
  const st = staffById(user.id), r = st.roles;
  if (r.includes("wadir_tahfidz") || r.includes("wadir_kurikulum") || r.includes("admin")) return santriList();
  let out = [];
  const mp = mudirPondok(st); if (mp) out = out.concat(santriList().filter(s => mp.includes(pondokOfSantri(s))));
  if (r.includes("wadir_kesantrian")) out = out.concat(santriList().filter(s => pondokOfSantri(s) === st.pondok));
  if (r.includes("musyrif")) { const a = asramaOf(st.id); if (a) out = out.concat(santriAsrama(a.id)); }
  if (r.includes("guru_tahfidz")) { const h = halaqahOf(st.id); if (h) out = out.concat(santriHalaqah(h.id)); }
  if (r.includes("guru_mapel")) st.ajar.forEach(([m, k]) => (out = out.concat(santriKelas(k))));
  const seen = new Set(); return out.filter(s => (seen.has(s.id) ? false : seen.add(s.id)));
}

// ---------- rekap pelanggaran per periode ----------
// Ringan = dari MOTD (alpa/masbuq: teguran & hukuman ringan) + BAP bertingkat ringan; Sedang & Berat = dari BAP kesantrian.
export function pelanggaranDalam(sid, rg) {
  const r = rentangHitung(rg), out = { ringan: 0, sedang: 0, berat: 0, poinRingan: 0, poinSB: 0, alpa: 0, masbuq: 0, bap: [] };
  if (r.kosong) return out;
  motdCatatan(sid).filter(c => c.tanggal >= r.dari && c.tanggal <= r.sampai).forEach(c => { out.ringan++; out.poinRingan += c.poin; if (c.st === "A") out.alpa++; else out.masbuq++; });
  all("bap").filter(b => b.santri === sid && b.tanggal >= r.dari && b.tanggal <= r.sampai).forEach(b => {
    const t = String(b.tingkat || "Sedang").toLowerCase(); out.bap.push(b);
    if (t === "ringan") { out.ringan++; out.poinRingan += b.poin || 0; } else { out[t === "berat" ? "berat" : "sedang"]++; out.poinSB += b.poin || 0; }
  });
  return out;
}
// ---------- projek mapel per periode ----------
export function projekDalam(mapel, kelas, rg) {
  const d = get("nilaiMapel", nilaiKey(mapel, kelas)); if (!d || !d.projekList) return [];
  const r = rentangHitung(rg), tglDok = d.ts ? ymd(new Date(d.ts)) : null;
  return d.projekList.map(p => {
    const tgl = p.tgl || tglDok, nil = Object.values((d.projekNilai || {})[p.id] || {}).filter(x => x !== "" && x != null).map(Number);
    return { ...p, tgl, nilai: (d.projekNilai || {})[p.id] || {}, dinilai: nil.length, rata: nil.length ? Math.round(nil.reduce((a, b) => a + b, 0) / nil.length) : null };
  }).filter(p => !r.kosong && p.tgl && p.tgl >= r.dari && p.tgl <= r.sampai);
}

// ---------------- Rekap per modul ----------------
const rata0 = xs => { const v = xs.filter(x => x != null && !isNaN(x)).map(Number); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; };
// Tahfidz satu santri dalam periode: kehadiran, ziyadah, murojaah, manzil, tasmi', tahsin
export function tahfidzDalam(sid, rg) {
  const r = rentangHitung(rg), kh = kehadiranHalaqah(sid, rg);
  const o = { kh, zBaris: 0, zHari: 0, zSetor: 0, muro: 0, muroHal: 0, muroNilai: null, manzil: 0, manzilNilai: null, tasmiLulus: [], tasmiUji: 0, tahsin: 0, tahsinHal: 0 };
  if (r.kosong) return o;
  const dlm = x => x.tanggal >= r.dari && x.tanggal <= r.sampai, l = setoranSantri(sid).filter(dlm);
  const z = l.filter(x => x.jenis === "ziyadah" && x.lulus), m = l.filter(x => x.jenis === "murojaah"), n = l.filter(x => x.jenis === "manzil"), t = l.filter(x => x.jenis === "tasmi");
  o.zBaris = jumlahBarisBaru(z); o.zSetor = z.length; o.zHari = new Set(z.map(x => x.tanggal)).size;
  o.muro = m.length; o.muroHal = m.reduce((a, x) => a + Math.max(1, (Number(x.halSampai) || 0) - (Number(x.halDari) || 0) + 1), 0); o.muroNilai = rata0(m.map(x => x.nilai));
  o.manzil = n.length; o.manzilNilai = rata0(n.map(x => x.nilai));
  o.tasmiUji = t.length; o.tasmiLulus = t.filter(x => x.lulus).map(x => x.juz);
  const th = all("tahsin").filter(x => x.santri === sid && dlm(x) && x.jenis === "baca"); o.tahsin = th.length; o.tahsinHal = th.reduce((a, x) => a + (x.dari != null ? Math.max(1, x.sampai - x.dari + 1) : 0), 0);
  return o;
}
// Shalat berjamaah (MOTD) satu santri: dihitung dari waktu yang sudah diabsen
export function shalatDalam(sid, rg) {
  const s = santriById(sid), c = { H: 0, M: 0, S: 0, I: 0, A: 0 }; let isi = 0;
  if (!s) return { ...c, isi, pct: null };
  hariAktifDalam(rg, "asrama", pondokOfSantri(s)).forEach(t => WAKTU.forEach(([w]) => { const d = get("motd", motdKey(s.asrama, t, w)), v = d && d.status && d.status[sid]; if (v && c[v] != null) { c[v]++; isi++; } }));
  return { ...c, isi, pct: isi ? Math.round(((c.H + c.M) / isi) * 100) : null };
}
// v19.8 tanggal (WIB) dari waktu yang disimpan sebagai ISO/UTC, mis. izin.keluar "2026-12-01T18:30:00.000Z" = 2 Des WIB
export const tglWib = iso => { if (!iso) return null; const t = new Date(iso).getTime(); return Number.isFinite(t) ? ymdWib(t) : String(iso).slice(0, 10); };
export function izinDalam(sid, rg) {
  const r = rentangHitung(rg); if (r.kosong) return { n: 0, telat: 0, list: [] };
  // v19.8: skorsing (dari BAP) bukan izin keluar/pulang — sudah terhitung sebagai pelanggaran
  const list = all("izin").filter(i => i.santri === sid && i.jenis !== "Skorsing" && i.keluar && tglWib(i.keluar) >= r.dari && tglWib(i.keluar) <= r.sampai);
  return { n: list.length, telat: list.filter(i => i.telat || terlambat(i)).length, list };
}

// Sandi akun sendiri diganti: perbarui sesi agar tetap sah di server
export function mulaiGantiSandi(u) { if (S.sesi && S.sesi.u === u) S.jedaSesi = Date.now(); }
export async function sesiSandiBaru(u, h) { if (!(S.sesi && S.sesi.u === u)) return; S.jedaSesi = Date.now(); for (let i = 0; i < 6; i++) { try { await perbaruiSesi({ h }); dengarUlang(); return; } catch (e) { await new Promise(r => setTimeout(r, 1200)); } } }
export async function keluarAkun() { try { await keluarSesi(); } catch (e) { } }
// Peta kode akses wali → id santri (kode baru + kode lama yang masih diterima), untuk didaftarkan ke server
// v5.93: kode lama (tanpa 3 angka acak) hanya ikut didaftarkan sampai BATAS_KODE_LAMA, agar wali sempat menerima kode baru
export function petaKodeWali() { const lama = today() <= BATAS_KODE_LAMA, o = {}; santriList().forEach(s => { const a = kodeAkses(s); if (a) o[a] = s.id; const n = kodeNis(s); if (n && !(n in o)) o[n] = s.id;
  if (!lama) return; [kodeHitung(s), normKode(kodeLama(s))].forEach(b => { if (b && !(b in o)) o[b] = s.id; }); }); return o; }
// Santri yang belum punya kode baru (3 angka acak): {id: kode} untuk dipasang oleh akun staf
export function kodeBaruPerlu() { const o = {}, pakai = new Set(santriList().map(kodeAkses)); santriList().forEach(s => { if (kodeFormatBaru(s.kode) || !s.lahir) return;
  let k; for (let i = 0; i < 20 && (!k || pakai.has(k)); i++) k = kodeHitung(s) + acak3(); pakai.add(k); o[s.id] = k; }); return o; }
export const hashTeks = t => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36) + t.length.toString(36); };
// Data ringkas santri yang boleh dilihat semua akun (Kabar, Pesan, peringkat) — tanpa tanggal lahir lengkap, alamat, No. HP
export const RINGKAS_KOLOM = ["nama", "panggilan", "kelas", "asrama", "halaqah", "ayah"];
export function petaRingkas() { const o = {}; santriList().forEach(s => { const r = {}; RINGKAS_KOLOM.forEach(k => { if (s[k] != null && s[k] !== "") r[k] = String(s[k]); });
  const lh = lahirSantri(s); if (!lh.contoh) r.milad = String(lh.tgl).slice(5, 10); o[s.id] = r; }); return o; }
// Bulan-tanggal lahir santri ("MM-DD") untuk milad: dari tanggal lahir (staf/ananda) atau data ringkas (wali melihat santri lain)
export const miladSantri = s => { const lh = lahirSantri(s); return !lh.contoh ? String(lh.tgl).slice(5, 10) : /^\d{2}-\d{2}$/.test(s.milad || "") ? s.milad : ""; };
// Status akun ustadz: dari mk_akun (Admin & pemilik) atau salinannya di profil staf (dibaca semua akun, v5.93)
export const akunDihapus = s => !!(s && ((akunOv(s.username) || {}).hapus || s.hapus));
export const akunNonaktif = s => !!(s && ((akunOv(s.username) || {}).nonaktif || s.nonaktif));

// ---------- Dua pondok: 29 (kelas 7–8) & 21 (kelas 9) — dipakai untuk mengelompokkan tampilan ----------
export const PONDOK = (() => { const ids = [...new Set(DATA.kelas.map(k => k.pondok))]; return ids.map(id => { const ks = DATA.kelas.filter(k => k.pondok === id).map(k => k.id); return { id, nama: `Pondok ${id}`, ket: `Kelas ${ks.join(", ")}` }; }); })();
export const pondokAsrama = id => { const a = asramaById(id); return a ? a.pondok : null; };
export const pondokHalaqah = h => (h && h.pondok) || (h && h.guru && asramaOf(h.guru) ? asramaOf(h.guru).pondok : null);
// pondok tempat seorang guru bertugas (asrama, halaqah, kelas yang diajar, atau pondok Wadir Kesantrian)
export function pondokStaff(st) {
  const p = new Set(); if (!st) return [];
  const a = asramaOf(st.id); if (a) p.add(a.pondok);
  const h = halaqahOf(st.id); if (h && h.pondok) p.add(h.pondok);
  (st.ajar || []).forEach(([, k]) => { const kk = DATA.kelas.find(x => x.id === k); if (kk) p.add(kk.pondok); });
  if (st.pondok && st.roles && st.roles.includes("wadir_kesantrian")) p.add(st.pondok);
  if (st.mudirPondok && st.roles && st.roles.includes("mudir")) p.add(st.mudirPondok);
  return [...p];
}
// kelompokkan daftar per pondok (urutan Pondok 29 lalu 21); kunci "lain" untuk yang tidak terikat satu pondok
export function kelompokPondok(list, pondokDari) {
  const g = PONDOK.map(p => ({ ...p, isi: list.filter(x => pondokDari(x) === p.id) }));
  const lain = list.filter(x => !PONDOK.some(p => p.id === pondokDari(x)));
  return lain.length ? [...g, { id: "lain", nama: "Pimpinan & lintas pondok", ket: "", isi: lain }] : g;
}
// uji otomatis dengan Firebase Emulator saja (test/hemat_emu.mjs): baca hitungan dari luar
try { if (typeof self !== "undefined" && self.__MQ_EMU) self.__mqUji = { S, hafalan, santriById, prestasiLama, batasUnduh, jumlahZiyadahLulus, rentangHitung }; } catch (e) { }

// ---------------- v8.97 alpa berturut-turut, murojaah juz lama ----------------
// Hari alpa = semua sesi yang diabsen hari itu (halaqah & kelas) tidak ada yang hadir dan ada yang alpa. Hari tanpa absen dilewati; hadir, sakit, atau izin memutus hitungan.
export function alpaBeruntun(s, batasHari = 21) {
  const kelas = new Map(); (indeksKelas().get(s.id) || []).forEach(([jid, t, d]) => { let a = kelas.get(t); if (!a) kelas.set(t, (a = [])); const i = suratPada(s.id, t, jamJadwal(jid, t)); a.push(i ? statusSurat(i) : statusAbsen(d, s.id)); });
  let n = 0, dari = null; const mulai = setelan().mulaiPakai, ps = pondokOfSantri(s);
  for (let i = 0, t = today(); i < batasHari && t >= mulai; i++, t = addDays(t, -1)) {
    const v = [...sesiHari(t, ps).map(se => statusHalaqah(s, t, se)), ...(kelas.get(t) || [])].filter(Boolean);
    if (!v.length) continue;
    if (v.includes("A") && v.every(x => x === "A")) { n++; dari = t; } else break;
  }
  return { n, dari };
}
// Kapan tiap juz yang sudah hafal terakhir diulang (murojaah, manzil, atau tasmi'); `tgl` null = belum pernah tercatat sejak aplikasi dipakai.
export function murojaahJuz(s) {
  const h = hafalan(s), akhir = {};
  setoranSantri(s.id).forEach(r => { if (["murojaah", "manzil", "tasmi"].includes(r.jenis) && r.juz && r.tanggal && (!akhir[r.juz] || r.tanggal > akhir[r.juz])) akhir[r.juz] = r.tanggal; });
  const mulai = setelan().mulaiPakai, kini = today(), jeda = t => Math.round((parseYmd(kini) - parseYmd(t)) / 864e5);
  return h.selesai.map(j => ({ juz: j, tgl: akhir[j] || null, hari: jeda(akhir[j] || mulai) })).sort((a, b) => (!b.tgl - !a.tgl) || b.hari - a.hari);
}
// Jenis kesalahan setoran (dipilih guru, boleh lebih dari satu)
export const JENIS_SALAH = [["tajwid", "Tajwid"], ["makhraj", "Makhraj"], ["lupa", "Lupa ayat"], ["ragu", "Ragu / tersendat"]];
export const namaSalah = l => (l || []).map(k => (JENIS_SALAH.find(x => x[0] === k) || [0, k])[1]).join(", ");
// Berapa setoran yang memuat tiap jenis kesalahan sejak tanggal tertentu
export function salahSantri(sid, dari) {
  const o = {}; let n = 0; setoranSantri(sid).forEach(r => { if (!r.salahJenis || !r.salahJenis.length || (dari && r.tanggal < dari)) return; n++; r.salahJenis.forEach(k => (o[k] = (o[k] || 0) + 1)); });
  return { n, urut: JENIS_SALAH.map(([k, t]) => ({ k, t, n: o[k] || 0 })).filter(x => x.n).sort((a, b) => b.n - a.n) };
}
